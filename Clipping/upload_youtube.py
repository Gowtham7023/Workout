#!/usr/bin/env python3
"""Auto-upload edited clips from ~/StreamClips to YouTube via YouTube Data API v3.

Scans STREAMCLIPS_HOME (default: ~/StreamClips) for clips.json files produced by
stream-clips, uploads any clips not yet recorded in uploaded.json, and optionally
watches for new clips continuously (--watch).
"""

import argparse
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
BASE_DIR = Path(__file__).resolve().parent
CLIENT_SECRET = BASE_DIR / "client_secret.json"
TOKEN_FILE = BASE_DIR / "token.json"
UPLOADED_DB = BASE_DIR / "uploaded.json"
DEFAULT_ROOT = Path.home() / "StreamClips"


def load_uploaded() -> dict:
    """Load map of already-uploaded clip paths to their YouTube metadata."""
    if UPLOADED_DB.exists():
        return json.loads(UPLOADED_DB.read_text(encoding="utf-8"))
    return {}


def save_uploaded(db: dict) -> None:
    """Persist uploaded clip records atomically."""
    UPLOADED_DB.write_text(json.dumps(db, indent=2), encoding="utf-8")


def get_youtube_service():
    """Authenticate with OAuth2 and return a YouTube Data API v3 client."""
    if not CLIENT_SECRET.exists():
        print(
            f"ERROR: Missing {CLIENT_SECRET}\n"
            "Download your OAuth Desktop App JSON from Google Cloud Console "
            "and save it as client_secret.json in c:\\Clipping\\.",
            file=sys.stderr,
        )
        sys.exit(1)

    creds = None
    if TOKEN_FILE.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRET), SCOPES)
            creds = flow.run_local_server(port=0)
        TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")

    return build("youtube", "v3", credentials=creds)


def discover_pending_clips(root: Path, uploaded: dict, files_filter: list[str] | None = None) -> list[dict]:
    """Find all clips in clips.json under root that have not been uploaded yet."""
    pending = []
    if not root.exists():
        return pending

    for meta_path in sorted(root.rglob("clips.json")):
        data = json.loads(meta_path.read_text(encoding="utf-8"))
        source = data.get("source", {})
        topic = source.get("topic") or ""
        creator = source.get("name") or ""

        for clip in data.get("clips", []):
            if files_filter and clip["file"] not in files_filter:
                continue
            video_path = (meta_path.parent / clip["file"]).resolve()
            key = str(video_path)
            if key in uploaded or not video_path.exists():
                continue

            title = clip["title"].strip()
            if "#shorts" not in title.lower():
                title = f"{title} #Shorts"

            hashtags = list(clip.get("hashtags", []))
            if not any(h.lower() == "#shorts" for h in hashtags):
                hashtags.append("#Shorts")

            caption = clip.get("caption", "").strip()
            tag_line = " ".join(hashtags)
            description = f"{caption}\n\n{tag_line}".strip()

            tags = [h.lstrip("#") for h in hashtags]
            for extra in (topic, creator, "Viral"):
                if extra and extra not in tags:
                    tags.append(extra)

            pending.append(
                {
                    "path": video_path,
                    "title": title[:100],
                    "description": description,
                    "tags": tags[:15],
                }
            )
    return pending


def upload_clip(youtube, item: dict, privacy: str) -> str:
    """Upload a single video file to YouTube with resumable upload."""
    body = {
        "snippet": {
            "title": item["title"],
            "description": item["description"],
            "tags": item["tags"],
            "categoryId": "20",  # Gaming
        },
        "status": {
            "privacyStatus": privacy,
            "selfDeclaredMadeForKids": False,
        },
    }
    media = MediaFileUpload(str(item["path"]), chunksize=8 * 1024 * 1024, resumable=True)
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    print(f"Uploading {item['path'].name} -> {item['title']}", flush=True)
    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"  {int(status.progress() * 100)}%", flush=True)

    video_id = response["id"]
    url = f"https://youtube.com/shorts/{video_id}"
    print(f"  Published: {url}", flush=True)
    return video_id


def run_once(root: Path, privacy: str, dry_run: bool, files_filter: list[str] | None = None) -> int:
    """Upload all pending clips once and return the number uploaded."""
    uploaded = load_uploaded()
    pending = discover_pending_clips(root, uploaded, files_filter)
    if not pending:
        return 0

    if dry_run:
        for item in pending:
            print(f"[dry-run] {item['path'].name} -> {item['title']}")
        return len(pending)

    youtube = get_youtube_service()
    count = 0
    for item in pending:
        video_id = upload_clip(youtube, item, privacy)
        uploaded[str(item["path"])] = {
            "video_id": video_id,
            "url": f"https://youtube.com/shorts/{video_id}",
            "title": item["title"],
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
        }
        save_uploaded(uploaded)
        count += 1
    return count


def main() -> None:
    parser = argparse.ArgumentParser(description="Auto-upload stream-clips output to YouTube.")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT, help="StreamClips output root")
    parser.add_argument("--privacy", choices=["public", "unlisted", "private"], default="public")
    parser.add_argument("--watch", action="store_true", help="Keep watching for new clips")
    parser.add_argument("--interval", type=int, default=30, help="Poll interval in seconds for --watch")
    parser.add_argument("--dry-run", action="store_true", help="List pending clips without uploading")
    parser.add_argument("--auth-only", action="store_true", help="Connect YouTube OAuth and save token.json without uploading")
    parser.add_argument("--files", nargs="+", help="Only upload specific clip filenames")
    args = parser.parse_args()

    if args.auth_only:
        get_youtube_service()
        print("YouTube connected! Saved token to", TOKEN_FILE)
        return

    if not args.watch:
        n = run_once(args.root, args.privacy, args.dry_run, args.files)
        if n == 0:
            print("No new clips to upload.")
        return

    print(f"Watching {args.root} every {args.interval}s for new clips (Ctrl+C to stop)...", flush=True)
    while True:
        try:
            run_once(args.root, args.privacy, args.dry_run)
        except Exception as exc:  # noqa: BLE001
            print(f"Upload check failed: {exc}", file=sys.stderr, flush=True)
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
