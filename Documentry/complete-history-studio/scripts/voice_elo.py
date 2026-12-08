"""Generate documentary voiceover via ElevenLabsOfficial API:
  python scripts/voice_elo.py script.txt vo.wav --voice-id <id> [--engine elpro] [--speed 0.95]

Splits on [CHAPTER: PART X | TITLE], synthesizes each segment with async TTS + polling,
inserts 2.2s chapter pauses, writes chapters.json, and decodes to 24 kHz mono vo.wav.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.request
import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from elevenlabsofficial_client import ElevenLabsOfficialClient

SR = 24000
_BIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bin")
FFMPEG = shutil.which("ffmpeg") or next(
    (os.path.join(_BIN, n) for n in ("ffmpeg", "ffmpeg.exe") if os.path.exists(os.path.join(_BIN, n))),
    "ffmpeg",
)


def _decode_audio(url: str) -> np.ndarray:
    req = urllib.request.Request(url, headers={"User-Agent": "complete-history-studio/1.0"})
    with urllib.request.urlopen(req, timeout=120) as resp:
        audio_bytes = resp.read()
    pcm = subprocess.run(
        [FFMPEG, "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        input=audio_bytes,
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(pcm, dtype=np.float32)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("src", help="Path to script.txt")
    ap.add_argument("out", help="Output WAV path (e.g. vo.wav)")
    ap.add_argument("--voice-id", required=True, help="Opaque voice_id from /v1/library or /v1/voices")
    ap.add_argument("--engine", default="elpro", choices=("el", "elpro", "hailuo", "cartesia"))
    ap.add_argument("--speed", type=float, default=0.95)
    args = ap.parse_args()

    client = ElevenLabsOfficialClient()
    raw = open(args.src, encoding="utf-8").read().strip()
    parts = re.split(r"(\[CHAPTER:[^\]]+\])", raw)

    segments: list[np.ndarray] = []
    chapters: list[list[object]] = []
    offset = 0.0

    for part in parts:
        part = part.strip()
        if not part:
            continue
        m = re.match(r"\[CHAPTER:\s*([^\|\]]+?)(?:\s*\|\s*([^\]]+))?\]", part)
        if m:
            part_label = m.group(1).strip()
            title = (m.group(2) or part_label).strip()
            chapters.append([round(offset, 2), part_label, title, 2.2])
            segments.append(np.zeros(int(2.2 * SR), dtype=np.float32))
            offset += 2.2
        else:
            res = client.tts(part, voice_id=args.voice_id, engine=args.engine, speed=args.speed, async_mode=True)
            task_id = res.get("task_id")
            if res.get("direct_url"):
                audio_url = res["direct_url"]
            elif task_id:
                done = client.poll_tts(task_id)
                audio_url = done.get("audio_url") or done.get("direct_url")
                if not audio_url:
                    raise RuntimeError(f"TTS task {task_id} did not return audio_url: {done}")
            else:
                raise RuntimeError(f"Unexpected TTS response: {res}")
            pcm = _decode_audio(audio_url)
            segments.append(pcm)
            offset += len(pcm) / SR

    final_audio = np.concatenate(segments) if segments else np.zeros(0, dtype=np.float32)
    sf.write(args.out, final_audio, SR)
    chap_path = os.path.join(os.path.dirname(os.path.abspath(args.out)), "chapters.json")
    with open(chap_path, "w", encoding="utf-8") as fh:
        json.dump(chapters, fh, ensure_ascii=False, indent=2)
    print(f"wrote {args.out} ({offset:.2f}s), {len(chapters)} chapters -> {chap_path}")


if __name__ == "__main__":
    main()
