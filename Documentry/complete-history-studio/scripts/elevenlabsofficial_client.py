"""Central server-side/local client for the ElevenLabsOfficial Developer API (/v1).

Reads ELEVENLABSOFFICIAL_BASE_URL and ELEVENLABSOFFICIAL_API_KEY from environment
variables. Never logs or exposes Authorization headers or raw secrets.
"""
from __future__ import annotations

import json
import mimetypes
import os
import random
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from dataclasses import dataclass
from typing import Any, Callable

ALLOWED_AUDIO_EXTS = {".mp3", ".wav", ".m4a", ".ogg", ".opus", ".flac", ".aac"}
MAX_UPLOAD_BYTES = 100 * 1024 * 1024  # 100 MB
SUPPORTED_ENGINES = {"el", "elpro", "hailuo", "cartesia"}
TERMINAL_CLONE_STATES = {"completed", "failed", "cancelled"}
TERMINAL_TTS_STATES = {"completed", "failed", "cancelled"}
_NON_LATIN_RE = re.compile(r"[^\u0000-\u024F\u1E00-\u1EFF\s\d\W]")


@dataclass
class ApiError(Exception):
    """Normalized safe application error for upstream API failures."""
    status: int
    code: str
    message: str
    retryable: bool = False

    def __str__(self) -> str:
        return f"[{self.status} {self.code}] {self.message}"


def redact_headers(headers: dict[str, str]) -> dict[str, str]:
    """Return a copy of headers with Authorization and sensitive tokens redacted."""
    return {
        k: ("REDACTED" if k.lower() in {"authorization", "x-api-key", "xi-api-key"} else v)
        for k, v in headers.items()
    }


def is_unlimited(value: Any) -> bool:
    """Return True when credits or credits_left is the string 'unlimited' (any case)."""
    return isinstance(value, str) and value.strip().lower() == "unlimited"


def parse_credits(value: Any) -> int | str | None:
    """Normalize credits / credits_left as int, 'unlimited', or None."""
    if is_unlimited(value):
        return "unlimited"
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return int(value)
    if isinstance(value, str) and value.strip().isdigit():
        return int(value.strip())
    return None


def is_latin_script(text: str) -> bool:
    """Return True if text contains only Latin-script characters, digits, punctuation, and whitespace."""
    for ch in text:
        if ch.isalpha() and ord(ch) > 0x024F and not (0x1E00 <= ord(ch) <= 0x1EFF):
            return False
    return True


class ElevenLabsOfficialClient:
    """Reusable client for https://elevenlabsofficial.com /v1 endpoints."""

    def __init__(
        self,
        base_url: str | None = None,
        api_key: str | None = None,
        timeout: float = 30.0,
        cache_ttl: float = 30.0,
        max_get_retries: int = 3,
        opener: Callable[[urllib.request.Request, float], tuple[int, dict[str, str], bytes]] | None = None,
        sleep_fn: Callable[[float], None] = time.sleep,
        rng: random.Random | None = None,
    ) -> None:
        raw_url = (base_url if base_url is not None else os.environ.get("ELEVENLABSOFFICIAL_BASE_URL", "")).strip()
        self.base_url = raw_url.rstrip("/")
        self._api_key = (api_key if api_key is not None else os.environ.get("ELEVENLABSOFFICIAL_API_KEY", "")).strip()
        self.timeout = timeout
        self.cache_ttl = cache_ttl
        self.max_get_retries = max_get_retries
        self._opener = opener or self._default_open
        self._sleep = sleep_fn
        self._rng = rng or random.Random()
        self._me_cache: tuple[float, dict[str, Any]] | None = None
        self._library_cache: dict[tuple[tuple[str, Any], ...], tuple[float, dict[str, Any]]] = {}
        self._active_submissions: set[str] = set()
        self._last_poll_ts = 0.0

    def _require_config(self) -> None:
        if not self.base_url:
            raise ApiError(401, "missing_config", "ELEVENLABSOFFICIAL_BASE_URL is not configured.", False)
        if not self._api_key:
            raise ApiError(401, "missing_api_key", "ELEVENLABSOFFICIAL_API_KEY is not configured.", False)

    @staticmethod
    def _default_open(req: urllib.request.Request, timeout: float) -> tuple[int, dict[str, str], bytes]:
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                hdrs = {k.lower(): v for k, v in resp.headers.items()}
                return resp.status, hdrs, resp.read()
        except urllib.error.HTTPError as exc:
            hdrs = {k.lower(): v for k, v in (exc.headers.items() if exc.headers else [])}
            body = exc.read() if exc.fp else b""
            return exc.code, hdrs, body

    def _auth_headers(self, extra: dict[str, str] | None = None) -> dict[str, str]:
        self._require_config()
        h = {
            "Authorization": f"Bearer {self._api_key}",
            "Accept": "application/json",
            "User-Agent": "ElevenLabsOfficial-Python/1.0",
        }
        if extra:
            h.update(extra)
        return h

    def _normalize_http_error(self, status: int, body: bytes) -> ApiError:
        msg = f"Upstream request failed with HTTP {status}."
        try:
            parsed = json.loads(body.decode("utf-8"))
            if isinstance(parsed, dict) and isinstance(parsed.get("error"), str):
                msg = parsed["error"]
        except Exception:
            pass
        # Never leak secret tokens if echoed
        if self._api_key and self._api_key in msg:
            msg = msg.replace(self._api_key, "[REDACTED]")
        code_map = {
            400: ("bad_request", False),
            401: ("unauthorized", False),
            402: ("insufficient_credits", False),
            403: ("forbidden", False),
            404: ("not_found", False),
            409: ("conflict", False),
            413: ("payload_too_large", False),
            429: ("rate_limited", True),
            502: ("bad_gateway", True),
            503: ("service_unavailable", True),
        }
        code, retryable = code_map.get(status, ("upstream_error", False))
        if status == 401:
            msg = "API key is missing, invalid, or revoked."
        return ApiError(status=status, code=code, message=msg, retryable=retryable)

    def _request(
        self,
        method: str,
        path: str,
        params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
        multipart_file: tuple[str, bytes, str] | None = None,
        timeout: float | None = None,
    ) -> dict[str, Any]:
        self._require_config()
        url = f"{self.base_url}{path}"
        if params:
            clean = {k: v for k, v in params.items() if v is not None and v != ""}
            if clean:
                url += "?" + urllib.parse.urlencode(clean)

        headers = self._auth_headers()
        data: bytes | None = None
        if multipart_file is not None:
            filename, content, mime = multipart_file
            boundary = f"----elo-{uuid.uuid4().hex}"
            headers["Content-Type"] = f"multipart/form-data; boundary={boundary}"
            part_head = (
                f"--{boundary}\r\n"
                f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
                f"Content-Type: {mime}\r\n\r\n"
            ).encode("utf-8")
            part_tail = f"\r\n--{boundary}--\r\n".encode("utf-8")
            data = part_head + content + part_tail
        elif json_body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(json_body).encode("utf-8")

        is_idempotent_get = method.upper() == "GET"
        attempts = (self.max_get_retries + 1) if is_idempotent_get else 1
        req_timeout = timeout if timeout is not None else self.timeout
        started = time.monotonic()

        for attempt in range(attempts):
            if time.monotonic() - started > max(req_timeout * 3, 60.0):
                break
            req = urllib.request.Request(url, data=data, headers=headers, method=method.upper())
            try:
                status, resp_headers, raw = self._opener(req, req_timeout)
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                if is_idempotent_get and attempt < attempts - 1:
                    self._sleep(min(8.0, (0.5 * (2 ** attempt)) + self._rng.uniform(0.05, 0.35)))
                    continue
                raise ApiError(503, "network_error", "Network error communicating with upstream API.", is_idempotent_get) from exc

            if 200 <= status < 300:
                if not raw:
                    return {}
                try:
                    return json.loads(raw.decode("utf-8"))
                except Exception as exc:
                    raise ApiError(502, "invalid_json", "Upstream returned invalid JSON.", False) from exc

            err = self._normalize_http_error(status, raw)
            if is_idempotent_get and err.retryable and attempt < attempts - 1:
                lower_hdrs = {k.lower(): v for k, v in resp_headers.items()}
                ra = lower_hdrs.get("retry-after")
                if ra and ra.strip().isdigit():
                    delay = min(15.0, float(ra.strip()))
                else:
                    delay = min(10.0, (0.5 * (2 ** attempt)) + self._rng.uniform(0.05, 0.4))
                self._sleep(delay)
                continue
            raise err

        raise ApiError(503, "retry_exhausted", "Upstream GET retries exhausted.", True)

    # ------------------------------------------------------------------ Account & Limits
    def get_me(self, force_refresh: bool = False) -> dict[str, Any]:
        now = time.monotonic()
        if not force_refresh and self._me_cache and (now - self._me_cache[0]) < self.cache_ttl:
            return self._me_cache[1]
        data = self._request("GET", "/v1/me")
        if "credits" in data:
            data["credits"] = parse_credits(data["credits"])
        self._me_cache = (now, data)
        return data

    def unlocked_engines(self, force_refresh: bool = False) -> dict[str, dict[str, Any]]:
        me = self.get_me(force_refresh=force_refresh)
        return {
            e["engine"]: e
            for e in me.get("engines", [])
            if isinstance(e, dict) and e.get("unlocked") is True and e.get("engine")
        }

    def _poll_pace(self, rate_limit_per_min: int | None = None) -> None:
        rpm = max(1, int(rate_limit_per_min or 60))
        min_interval = max(2.0, 60.0 / max(1, rpm // 2))
        elapsed = time.monotonic() - self._last_poll_ts
        if elapsed < min_interval and self._last_poll_ts > 0:
            self._sleep(min(min_interval - elapsed, 3.0))
        self._last_poll_ts = time.monotonic()

    # ------------------------------------------------------------------ Voice Discovery
    def search_library(
        self,
        q: str | None = None,
        lang: str | None = None,
        gender: str | None = None,
        age: str | None = None,
        category: str | None = None,
        page: int = 1,
        per: int = 20,
    ) -> dict[str, Any]:
        if per < 1 or per > 100:
            raise ApiError(400, "invalid_per", "per must be between 1 and 100.", False)
        params = {"q": q, "lang": lang, "gender": gender, "age": age, "category": category, "page": page, "per": per}
        key = tuple(sorted((k, v) for k, v in params.items() if v is not None))
        now = time.monotonic()
        cached = self._library_cache.get(key)
        if cached and (now - cached[0]) < self.cache_ttl:
            return cached[1]
        res = self._request("GET", "/v1/library", params=params)
        self._library_cache[key] = (now, res)
        return res

    def list_personal_voices(self) -> dict[str, Any]:
        return self._request("GET", "/v1/voices", params={"type": "my_all"})

    # ------------------------------------------------------------------ Text to Speech
    def tts(
        self,
        text: str,
        voice_id: str,
        engine: str = "elpro",
        speed: float | None = None,
        async_mode: bool = False,
        stability: float | None = None,
        similarity: float | None = None,
        style: float | None = None,
        model: str | None = None,
    ) -> dict[str, Any]:
        if not text or not text.strip():
            raise ApiError(400, "empty_input", "TTS input text cannot be empty.", False)
        if engine not in SUPPORTED_ENGINES:
            raise ApiError(400, "invalid_engine", f"Unsupported engine '{engine}'.", False)
        if speed is not None and not (0.5 <= speed <= 2.0):
            raise ApiError(400, "invalid_speed", "speed must be between 0.5 and 2.0.", False)

        me = self.get_me()
        unlocked = {e["engine"] for e in me.get("engines", []) if e.get("unlocked") is True}
        if engine not in unlocked:
            raise ApiError(403, "engine_locked", f"Engine '{engine}' is not unlocked on your current plan.", False)

        max_chars = int(me.get("chars_per_generation") or 50000)
        if len(text) > max_chars:
            raise ApiError(400, "chars_limit_exceeded", f"Input length ({len(text)}) exceeds limit ({max_chars}).", False)

        if engine == "cartesia" and not is_latin_script(text):
            raise ApiError(400, "cartesia_latin_only", "Cartesia accepts Latin-script text only.", False)

        dedup_key = f"tts:{engine}:{voice_id}:{hash(text)}"
        if dedup_key in self._active_submissions:
            raise ApiError(409, "duplicate_submission", "Duplicate TTS submission in progress.", False)

        body: dict[str, Any] = {
            "input": text,
            "voice_id": voice_id,  # preserved byte-for-byte
            "engine": engine,
        }
        if speed is not None:
            body["speed"] = speed
        if async_mode:
            body["async"] = True
        has_adv = any(v is not None for v in (stability, similarity, style, model))
        if has_adv:
            body["advanced"] = 1
            if stability is not None:
                body["stability"] = stability
            if similarity is not None:
                body["similarity"] = similarity
            if style is not None:
                body["style"] = style
            if model is not None:
                body["model"] = model

        self._active_submissions.add(dedup_key)
        try:
            try:
                res = self._request("POST", "/v1/tts", json_body=body, timeout=120.0 if not async_mode else 30.0)
            except ApiError as exc:
                if exc.status == 402:
                    self.get_me(force_refresh=True)
                raise
            if "credits_left" in res:
                res["credits_left"] = parse_credits(res["credits_left"])
            if not async_mode and res.get("direct_url"):
                self.get_me(force_refresh=True)
            return res
        finally:
            self._active_submissions.discard(dedup_key)

    def get_tts_result(self, task_id: str) -> dict[str, Any]:
        tid = urllib.parse.quote(task_id, safe="")
        res = self._request("GET", f"/v1/tts/result/{tid}")
        if "credits_left" in res:
            res["credits_left"] = parse_credits(res["credits_left"])
        return res

    def poll_tts(self, task_id: str, max_wait_s: float = 180.0) -> dict[str, Any]:
        me = self.get_me()
        rpm = int(me.get("rate_limit_per_min") or 60)
        deadline = time.monotonic() + max_wait_s
        while time.monotonic() < deadline:
            res = self.get_tts_result(task_id)
            status = str(res.get("status", "")).lower()
            if status == "completed":
                self.get_me(force_refresh=True)
                return res
            if status in {"failed", "cancelled"}:
                raise ApiError(502, f"tts_{status}", res.get("error") or f"TTS task {status}.", False)
            self._poll_pace(rpm)
        return {"task_id": task_id, "status": "unknown", "resumable": True}

    # ------------------------------------------------------------------ Voice Cloning
    def upload_sample(self, file_path: str) -> dict[str, Any]:
        ext = os.path.splitext(file_path)[1].lower()
        if ext not in ALLOWED_AUDIO_EXTS:
            raise ApiError(400, "invalid_audio_type", f"Unsupported audio format '{ext}'. Allowed: {sorted(ALLOWED_AUDIO_EXTS)}", False)
        if not os.path.isfile(file_path):
            raise ApiError(400, "file_not_found", "Audio file not found.", False)
        size = os.path.getsize(file_path)
        if size > MAX_UPLOAD_BYTES:
            raise ApiError(413, "file_too_large", "Audio file exceeds 100 MB limit.", False)
        with open(file_path, "rb") as fh:
            raw = fh.read()
        mime = mimetypes.guess_type(file_path)[0] or "application/octet-stream"
        return self._request("POST", "/v1/upload", multipart_file=(os.path.basename(file_path), raw, mime), timeout=120.0)

    def start_clone(
        self,
        source_voice_file: str,
        name: str,
        engine: str = "el",
        gender: str | None = None,
        age: str | None = None,
        style: str | None = None,
        scenario: str | None = None,
    ) -> dict[str, Any]:
        if engine not in SUPPORTED_ENGINES:
            raise ApiError(400, "invalid_engine", f"Unsupported engine '{engine}'.", False)
        dedup_key = f"clone:{name}:{source_voice_file}"
        if dedup_key in self._active_submissions:
            raise ApiError(409, "duplicate_clone", "Duplicate clone submission in progress.", False)
        body: dict[str, Any] = {"source_voice_file": source_voice_file, "name": name, "engine": engine}
        for k, v in (("gender", gender), ("age", age), ("style", style), ("scenario", scenario)):
            if v:
                body[k] = v
        self._active_submissions.add(dedup_key)
        try:
            return self._request("POST", "/v1/clone", json_body=body)
        finally:
            self._active_submissions.discard(dedup_key)

    def get_clone_status(self, task_id: str) -> dict[str, Any]:
        tid = urllib.parse.quote(task_id, safe="")
        return self._request("GET", f"/v1/clone/status/{tid}")

    def poll_clone(self, task_id: str, max_wait_s: float = 180.0) -> dict[str, Any]:
        me = self.get_me()
        rpm = int(me.get("rate_limit_per_min") or 60)
        deadline = time.monotonic() + max_wait_s
        while time.monotonic() < deadline:
            res = self.get_clone_status(task_id)
            status = str(res.get("status", "")).lower()
            if status == "completed":
                return res
            if status in {"failed", "cancelled"}:
                raise ApiError(502, f"clone_{status}", res.get("error") or f"Clone task {status}.", False)
            self._poll_pace(rpm)
        return {"task_id": task_id, "status": "unknown", "resumable": True}

    # ------------------------------------------------------------------ History & Voice Management
    def get_history(self) -> dict[str, Any]:
        return self._request("GET", "/v1/history")

    def carry_voice(self, voice_id: str, target_engine: str) -> dict[str, Any]:
        if target_engine not in SUPPORTED_ENGINES:
            raise ApiError(400, "invalid_engine", f"Unsupported engine '{target_engine}'.", False)
        return self._request("POST", "/v1/carry", json_body={"voice": voice_id, "target": target_engine})

    def rename_voice(self, voice_id: str, name: str, engine: str) -> dict[str, Any]:
        return self._request("POST", "/v1/voices/rename", json_body={"voice_id": voice_id, "name": name, "engine": engine})

    def delete_voice(self, voice_id: str, confirm: bool = False) -> dict[str, Any]:
        if not confirm:
            raise ApiError(400, "confirmation_required", "Explicit confirmation is required before deleting a voice.", False)
        vid = urllib.parse.quote(voice_id, safe="")
        return self._request("DELETE", f"/v1/voices/{vid}")
