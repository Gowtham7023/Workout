"""Unit and OpenAPI contract tests for ElevenLabsOfficialClient."""
from __future__ import annotations

import json
import os
import random
import sys
import tempfile
import unittest
import urllib.error

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts"))

from elevenlabsofficial_client import (  # noqa: E402
    ApiError,
    ElevenLabsOfficialClient,
    MAX_UPLOAD_BYTES,
    parse_credits,
    redact_headers,
)

FIXTURE_PATH = os.path.join(os.path.dirname(__file__), "fixtures", "openapi.json")


def _me_payload(credits=1000, unlocked=None):
    if unlocked is None:
        unlocked = {"el": True, "elpro": True, "hailuo": True, "cartesia": False}
    return {
        "plan": "Pro",
        "credits": credits,
        "chars_per_generation": 50000,
        "concurrent_jobs": 4,
        "rate_limit_per_min": 60,
        "history_kept": 20,
        "engines": [
            {"engine": k, "name": k, "unlocked": v} for k, v in unlocked.items()
        ],
    }


class FakeOpener:
    """Deterministic HTTP transport mock recording requests without touching the network."""

    def __init__(self, handler):
        self.handler = handler
        self.calls: list[tuple[str, str, dict[str, str], bytes | None]] = []

    def __call__(self, req, timeout):
        hdrs = {k.lower(): v for k, v in req.header_items()}
        self.calls.append((req.get_method(), req.full_url, hdrs, req.data))
        return self.handler(req, len(self.calls))


def _json_resp(status: int, obj: dict, headers: dict[str, str] | None = None):
    return status, (headers or {}), json.dumps(obj).encode("utf-8")


class TestElevenLabsOfficialClient(unittest.TestCase):
    def setUp(self):
        self.sleeps: list[float] = []

    def _client(self, handler, retries=2):
        opener = FakeOpener(handler)
        client = ElevenLabsOfficialClient(
            base_url="https://elevenlabsofficial.com",
            api_key="test_secret_placeholder",
            cache_ttl=0.0,
            max_get_retries=retries,
            opener=opener,
            sleep_fn=self.sleeps.append,
            rng=random.Random(42),
        )
        return client, opener

    def test_headers_and_redaction(self):
        client, opener = self._client(lambda req, n: _json_resp(200, _me_payload()))
        client.get_me()
        _, _, hdrs, _ = opener.calls[0]
        self.assertEqual(hdrs.get("authorization"), "Bearer test_secret_placeholder")
        redacted = redact_headers(hdrs)
        self.assertEqual(redacted["authorization"], "REDACTED")

    def test_credits_numeric_and_unlimited_variants(self):
        self.assertEqual(parse_credits(500), 500)
        self.assertEqual(parse_credits("unlimited"), "unlimited")
        self.assertEqual(parse_credits("Unlimited"), "unlimited")
        for val in (1234, "unlimited", "Unlimited"):
            c, _ = self._client(lambda req, n, v=val: _json_resp(200, _me_payload(credits=v)))
            me = c.get_me()
            self.assertEqual(me["credits"], "unlimited" if isinstance(val, str) else 1234)

    def test_locked_engine_and_char_limit_and_cartesia_latin(self):
        c, _ = self._client(lambda req, n: _json_resp(200, _me_payload()))
        with self.assertRaises(ApiError) as ctx:
            c.tts("hello", "v1", engine="cartesia")
        self.assertEqual(ctx.exception.status, 403)

        c2, _ = self._client(
            lambda req, n: _json_resp(200, _me_payload(unlocked={"el": True, "cartesia": True}))
        )
        with self.assertRaises(ApiError) as ctx2:
            c2.tts("x" * 50001, "v1", engine="el")
        self.assertEqual(ctx2.exception.status, 400)

        with self.assertRaises(ApiError) as ctx3:
            c2.tts("నమస్కారం", "v1", engine="cartesia")
        self.assertEqual(ctx3.exception.code, "cartesia_latin_only")

    def test_library_pagination_and_voice_id_preserved_byte_for_byte(self):
        opaque_id = "elpro:lib_A9z-!_01.xyz"

        def h(req, n):
            return _json_resp(200, {"voices": [{"voice_id": opaque_id, "name": "Test"}], "page": 1, "per": 50})

        c, opener = self._client(h)
        res = c.search_library(q="telugu", lang="te", page=1, per=50)
        self.assertEqual(res["voices"][0]["voice_id"], opaque_id)
        self.assertIn("per=50", opener.calls[0][1])

        with self.assertRaises(ApiError):
            c.search_library(per=101)

    def test_sync_tts_and_credits_refresh(self):
        def h(req, n):
            if req.full_url.endswith("/v1/me"):
                return _json_resp(200, _me_payload(credits=900 if n == 1 else 895))
            return _json_resp(200, {"task_id": "t1", "direct_url": "https://cdn.example/a.mp3", "credits_left": 895})

        c, _ = self._client(h)
        out = c.tts("hello", "v_raw:123", engine="elpro", speed=1.0, stability=0.5)
        self.assertEqual(out["direct_url"], "https://cdn.example/a.mp3")
        self.assertEqual(out["credits_left"], 895)

    def test_async_tts_states_and_deadline_resume(self):
        seq = [
            _json_resp(200, _me_payload()),
            _json_resp(202, {"task_id": "t_async"}),
            _json_resp(200, {"status": "queued"}),
            _json_resp(200, {"status": "processing"}),
            _json_resp(200, {"status": "completed", "audio_url": "https://cdn.example/done.mp3", "credits_left": "Unlimited"}),
            _json_resp(200, _me_payload(credits="Unlimited")),
        ]
        c, _ = self._client(lambda req, n: seq[n - 1])
        start = c.tts("long text", "v1", engine="elpro", async_mode=True)
        done = c.poll_tts(start["task_id"], max_wait_s=10.0)
        self.assertEqual(done["status"], "completed")
        self.assertEqual(done["credits_left"], "unlimited")

        # Deadline reached -> unknown/resumable (never falsely failed)
        c2, _ = self._client(lambda req, n: _json_resp(200, _me_payload()) if req.full_url.endswith("/v1/me") else _json_resp(200, {"status": "processing"}))
        resumable = c2.poll_tts("t_slow", max_wait_s=0.0)
        self.assertEqual(resumable["status"], "unknown")
        self.assertTrue(resumable["resumable"])

        # Failed state
        c3, _ = self._client(lambda req, n: _json_resp(200, _me_payload()) if req.full_url.endswith("/v1/me") else _json_resp(200, {"status": "failed", "error": "bad"}))
        with self.assertRaises(ApiError):
            c3.poll_tts("t_fail", max_wait_s=5.0)

    def test_upload_validation_and_clone_flow(self):
        c, _ = self._client(lambda req, n: _json_resp(200, {}))
        with self.assertRaises(ApiError) as ctx_ext:
            c.upload_sample("bad.txt")
        self.assertEqual(ctx_ext.exception.status, 400)

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
            tf.write(b"RIFF0000WAVE")
            path = tf.name
        try:
            # Oversize check via mocked getsize
            orig_getsize = os.path.getsize
            os.path.getsize = lambda p: MAX_UPLOAD_BYTES + 1
            try:
                with self.assertRaises(ApiError) as ctx_big:
                    c.upload_sample(path)
                self.assertEqual(ctx_big.exception.status, 413)
            finally:
                os.path.getsize = orig_getsize

            # Successful upload -> clone -> poll (queued -> processing -> completed)
            seq = [
                _json_resp(200, {"r2_url": "https://r2.example/sample.wav"}),
                _json_resp(202, {"task_id": "clone_1"}),
                _json_resp(200, _me_payload()),
                _json_resp(200, {"status": "queued"}),
                _json_resp(200, {"status": "processing"}),
                _json_resp(200, {"status": "completed", "voice_id": "el:clone_99"}),
            ]
            c2, opener = self._client(lambda req, n: seq[n - 1])
            up = c2.upload_sample(path)
            self.assertIn(b'name="file"', opener.calls[0][3])
            st = c2.start_clone(up["r2_url"], "MyVoice", engine="el")
            done = c2.poll_clone(st["task_id"], max_wait_s=10.0)
            self.assertEqual(done["voice_id"], "el:clone_99")

            # Cancelled state is terminal failure
            c3, _ = self._client(lambda req, n: _json_resp(200, _me_payload()) if req.full_url.endswith("/v1/me") else _json_resp(200, {"status": "cancelled"}))
            with self.assertRaises(ApiError):
                c3.poll_clone("clone_cancel", max_wait_s=5.0)
        finally:
            os.remove(path)

    def test_error_codes_retries_and_no_post_retry(self):
        for status in (400, 401, 402, 403, 404, 409, 413, 429, 502, 503):
            c, opener = self._client(lambda req, n, s=status: _json_resp(s, {"error": f"err {s}"}), retries=0)
            with self.assertRaises(ApiError) as ctx:
                c._request("GET", "/v1/history")
            self.assertEqual(ctx.exception.status, status)

        # GET retries on 429 with Retry-After, then succeeds
        seq = [
            _json_resp(429, {"error": "slow down"}, {"Retry-After": "1"}),
            _json_resp(503, {"error": "busy"}),
            _json_resp(200, {"items": []}),
        ]
        c_get, opener_get = self._client(lambda req, n: seq[n - 1], retries=3)
        res = c_get.get_history()
        self.assertEqual(res, {"items": []})
        self.assertEqual(len(opener_get.calls), 3)
        self.assertEqual(self.sleeps[0], 1.0)

        # POST never retries after uncertain network error
        def fail_post(req, n):
            raise urllib.error.URLError("timeout")

        c_post, opener_post = self._client(lambda req, n: _json_resp(200, _me_payload()) if req.full_url.endswith("/v1/me") else fail_post(req, n), retries=3)
        with self.assertRaises(ApiError):
            c_post.tts("hi", "v1", engine="elpro")
        post_calls = [call for call in opener_post.calls if call[0] == "POST"]
        self.assertEqual(len(post_calls), 1)

    def test_delete_requires_confirmation_and_url_encodes_id(self):
        c, opener = self._client(lambda req, n: _json_resp(200, {"ok": True}))
        with self.assertRaises(ApiError):
            c.delete_voice("el:my/voice", confirm=False)
        c.delete_voice("el:my/voice", confirm=True)
        self.assertIn("/v1/voices/el%3Amy%2Fvoice", opener.calls[0][1])

    def test_openapi_contract_matches_pinned_fixture(self):
        spec = json.load(open(FIXTURE_PATH, encoding="utf-8-sig"))
        paths = set(spec["paths"].keys())
        used = {
            "/v1/me",
            "/v1/library",
            "/v1/voices",
            "/v1/tts",
            "/v1/tts/result/{task_id}",
            "/v1/upload",
            "/v1/clone",
            "/v1/clone/status/{task_id}",
            "/v1/history",
            "/v1/carry",
            "/v1/voices/rename",
            "/v1/voices/{voice_id}",
        }
        self.assertTrue(used.issubset(paths), f"Missing OpenAPI paths: {used - paths}")

    @unittest.skipUnless(os.environ.get("RUN_LIVE_ELO_TESTS") == "1", "Live smoke tests disabled by default")
    def test_live_readonly_me_smoke(self):
        c = ElevenLabsOfficialClient()
        me = c.get_me(force_refresh=True)
        self.assertIn("plan", me)
        self.assertIn("engines", me)


if __name__ == "__main__":
    unittest.main()
