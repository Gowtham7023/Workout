# ElevenLabsOfficial API Integration

`complete-history-studio` includes a local, single-owner Python client for the ElevenLabsOfficial Developer API (`/v1`).

## Environment Variables (Private)
Set both variables in your OS User environment or private `.env` (never commit secrets or paste keys into client code/logs):
- `ELEVENLABSOFFICIAL_BASE_URL` (e.g. `https://elevenlabsofficial.com`)
- `ELEVENLABSOFFICIAL_API_KEY` (Bearer token)

On Windows PowerShell:
```powershell
[Environment]::SetEnvironmentVariable("ELEVENLABSOFFICIAL_BASE_URL", "https://elevenlabsofficial.com", "User")
[Environment]::SetEnvironmentVariable("ELEVENLABSOFFICIAL_API_KEY", "<YOUR_KEY>", "User")
```

## Supported Features
- **Account & Limits (`GET /v1/me`)**: Live plan, `credits` (numeric or `"unlimited"`), `chars_per_generation`, `concurrent_jobs`, `rate_limit_per_min`, `history_kept`, and `unlocked` engines (`el`, `elpro`, `hailuo`, `cartesia`).
- **Voice Discovery (`GET /v1/library`, `GET /v1/voices?type=my_all`)**: Search shared voices (`per <= 100`) and personal clones while preserving every `voice_id` byte-for-byte.
- **Text to Speech (`POST /v1/tts`, `GET /v1/tts/result/{task_id}`)**: Sync and async generation, `speed` (`0.5–2.0`), optional `advanced=1` parameters, `chars_per_generation` check, Cartesia Latin-script validation, bounded rate-aware polling.
- **Voice Cloning (`POST /v1/upload`, `POST /v1/clone`, `GET /v1/clone/status/{task_id}`)**: Audio-only (`mp3, wav, m4a, ogg, opus, flac, aac`) <= 100 MB multipart upload (`file`) and async clone status polling.
- **Voice Management & History**: `POST /v1/carry`, `POST /v1/voices/rename`, `DELETE /v1/voices/{voice_id}` (explicit `confirm=True` required), `GET /v1/history`.

## Key Rotation
1. Generate a new key in your ElevenLabsOfficial dashboard.
2. Update `ELEVENLABSOFFICIAL_API_KEY` in your private environment variables.
3. Verify with `GET /v1/me` and revoke the old key in the dashboard.
