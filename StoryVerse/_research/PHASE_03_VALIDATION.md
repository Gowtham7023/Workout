# PHASE 3 - Reverse-video setup and validation (2026-12-02)

## Status: BLOCKED ON WINDOWS EXECUTION AND APPROVALS
Nothing was run on the Windows PC. device_bash runs in a Linux VM, not Windows, so the Windows environment, the Python 3.12 venv and the V1 measurement must be run by the user in PowerShell. Nothing was substituted with cloud or VM execution. Scope kept: no install of reverse-video as a skill, no engine changes, no paid APIs, V1 and its backup untouched, partial clone folders kept, Mr. Omix installed SKILL.md used as the baseline (sha256 411dea30...4b; cloud-synced copy 9a179221...3e preserved).

## 1. Environment preflight
### Visible from here (Linux VM, NOT the Windows host, for reference only)
- 2 vCPU, 2.8 GiB RAM (2.6 GiB available), 9.3 GiB free on /sessions. Python 3.10.12 (no python3.12). uv, git, node, ffmpeg 4.4.2 and ffprobe present in the VM.
- No GPU information available. These values do not describe the PC.
- get_device_info reports the host as win32, x64, Node 24.22.3 (Electron), device "tony-stark".

### Needed from the Windows PC: run this in PowerShell and paste the output
```powershell
# RAM, disk, CPU, GPU
Get-CimInstance Win32_OperatingSystem | Select-Object @{n='TotalRAM_GB';e={[math]::Round($_.TotalVisibleMemorySize/1MB,1)}},@{n='FreeRAM_GB';e={[math]::Round($_.FreePhysicalMemory/1MB,1)}}
Get-PSDrive -PSProvider FileSystem | Select-Object Name,@{n='FreeGB';e={[math]::Round($_.Free/1GB,1)}}
Get-CimInstance Win32_Processor | Select-Object Name,NumberOfCores,NumberOfLogicalProcessors
Get-CimInstance Win32_VideoController | Select-Object Name,AdapterRAM,DriverVersion
if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) { nvidia-smi --query-gpu=name,memory.total --format=csv }

# Tools on PATH
foreach ($t in 'python','py','git','uv','node','ffmpeg','ffprobe') { $c = Get-Command $t -ErrorAction SilentlyContinue; if ($c) { "$t : $($c.Source)" } else { "$t : NOT ON PATH" } }
py -0p
python --version
git --version; uv --version; node --version
ffmpeg -version | Select-Object -First 1
ffprobe -version | Select-Object -First 1

# Installed by winget but maybe not on PATH
winget list --id Git.Git
winget list --id astral-sh.uv
winget list --id Gyan.FFmpeg
winget list --id OpenJS.NodeJS.LTS
Test-Path "$env:LOCALAPPDATA\Microsoft\WinGet\Links\ffmpeg.exe"
Test-Path "$env:LOCALAPPDATA\Microsoft\WinGet\Links\uv.exe"

# Existing reverse-video state (read-only checks)
Test-Path "C:\StoryVerse\_research\skills\reverse-video-repo\.venv"
Test-Path "$HOME\.claude\skills\reverse-video"
Test-Path "$HOME\.cache\reverse-video"
```

### Software requirements (from the repo README and code)
| Item | Needed for | Status |
|---|---|---|
| Python 3.12 (via uv) | venv | unknown (not checkable from here) |
| uv | venv, installs | unknown |
| git | cloning (done in cloud copy) | not required for measurement |
| node | yt-dlp YouTube only | not required for a local file |
| ffmpeg + ffprobe | every decode and probe (common.py) | unknown; must be on PATH |
| GPU | not used (CPU build) | not required |

## 2. reverse-video inspection (repo copy at commit 0b4e1b32, skills/reverse-video-repo)
- Required Python packages (lightweight path, from code imports): numpy, opencv-python-headless, pillow, faster-whisper (transcription), scipy (tempo step only).
- Full README set (requirements.txt): numpy, scipy, pillow, opencv-python-headless, onnxruntime, faster-whisper, yt-dlp, pyclipper, shapely, pyyaml, six, demucs, torch, transformers. Plus rapidocr_onnxruntime (no deps).
- Optional: demucs (music/SFX stems), rapidocr (on-screen text), transformers+torch (listen.py tagging via AST and CLAP).
- Supported measure.py options: workdir (positional), --stems auto|on|off, --ocr auto|off, --model (default medium), --lang, --vad, --force.
- fetch.py: <url or file> <workdir>. A local file is linked into the workdir (os.link, falls back to copy). meta.json holds source, platform "file", title and probe data.
- measure.py needs <workdir>/video.mp4 and meta.json. Outputs: measures.json, summary.md, transcript.txt (only where third-party text is kept), onscreen_text.txt, img/, cache/.
- Caches: YuNet face model in %USERPROFILE%\.cache\reverse-video\models (hard-coded location); Hugging Face models (AST, CLAP) and faster-whisper weights in the default Hugging Face cache (set HF_HOME to redirect).
- Model downloads: Whisper medium about 1.5 GB (default), AST + CLAP about 1.2 GB, Demucs htdemucs about 80 MB, YuNet 0.3 MB from GitHub (measure.py line 457).
- doctor.py checks Python version, ffmpeg, Node/Deno (YouTube only), listed packages, duplicate OpenCV builds, and all models (YuNet, Whisper medium, AST, CLAP, Demucs). It will flag the heavy models as missing until fetched; that is expected for a lightweight install.
- Windows compatibility: no POSIX-only calls found (no symlink, fork, signal, /tmp, chmod, fcntl). All 7 scripts parse. README includes PowerShell commands. Symlink warnings during model download are harmless (per README).
- Lightweight run possible without torch, AST, CLAP or Demucs: --stems off --ocr off --model tiny. Transcription still runs when the video has audio. Tiny Whisper weights are about 75 MB (estimate, to be confirmed by the download).
- compare.py needs two or more measured workdirs; not part of this validation.

## 3. Isolated environment (NOT YET CREATED)
Proposed (run in PowerShell, after approval):
```powershell
cd "C:\StoryVerse\_research\skills\reverse-video-repo"
uv venv --python 3.12 .venv
uv pip install numpy opencv-python-headless pillow faster-whisper scipy
# Full set later, only if wanted (includes torch CPU, about 3 GB models):
# uv pip install -r scripts\requirements.txt --torch-backend cpu
# uv pip install --no-deps rapidocr_onnxruntime
$env:HF_HOME = "C:\StoryVerse\_research\cache\hf"
.venv\Scripts\python.exe -I scripts\doctor.py
```
Reuse: the existing research copy is used directly (no second copy). It is not installed as a Claude skill.

## 4. Validation test (NOT YET RUN)
Input: C:\StoryVerse\jensen-short\project\out\the-wrong-school.mp4 (117,089,571 bytes; SHA-256 6d853e4dc5463aa9...).
Copy first, so the workdir holds a real copy and not a hard link to V1:
```powershell
$RR = "C:\StoryVerse\_research\skills\reverse-video-repo"
$WD = "C:\StoryVerse\_research\phase3\validation-v1"
New-Item -ItemType Directory -Force $WD | Out-Null
Copy-Item "C:\StoryVerse\jensen-short\project\out\the-wrong-school.mp4" "$WD\video.mp4"
cd $RR
.venv\Scripts\python.exe -I scripts\fetch.py "$WD\video.mp4" "$WD"
.venv\Scripts\python.exe -I scripts\measure.py "$WD" --stems off --ocr off --model tiny
Copy-Item "$WD\measures.json","$WD\summary.md" "C:\StoryVerse\_research\phase3\results\" 
Get-FileHash "$WD\video.mp4" -Algorithm SHA256
```
fetch.py: with video.mp4 already in the workdir and no meta.json, os.link raises FileExistsError, and fetch.py falls back to shutil.copy2 over the copy, so the workdir ends with a plain file (no link to V1). V1 is never linked or written.
Expected outputs: measures.json (raw numbers), summary.md (readable), img/ (boards, palette, pacing map), cache/ (intermediates).
Checks to do after the run: frame count 2085; duration about 69.5 s; 30 fps; 1440x2560; audio present; loudness near the V1 mix target (-15 LUFS integrated, from the Phase 1 record); cut count and shot lengths against the SHOTS table in story.ts (not analysed yet).

## 5. Metrics coverage (from measure.py code reading; not yet verified by running)
- Video metadata (format, fps, duration): implemented (line 1464 step).
- Brightness, contrast, saturation (colour): implemented (function colour(), palette).
- Motion and camera movement: implemented (camera()); method ECC-based (ecc function).
- Cuts and shots: implemented (detect_cuts, shots_from_cuts).
- Audio loudness: implemented (loudness()); uses the audio path.
- Speech and captions: implemented (transcribe, speech_metrics, captions_precise), but V1 has no captions by rule: expect empty caption metrics.
- Music/SFX separation: needs Demucs (disabled in this test).
- Faces: implemented with YuNet (download 0.3 MB).
- Unverified until run: all numeric outputs, the plausibility of the caption and face numbers, and the Whisper tiny transcript quality.

## 6. Unsupported or unreliable metrics (expected)
- Music and effect measurements: absent with --stems off (falls back to the mix; measure.py line 972).
- On-screen text and OCR: absent with --ocr off.
- Speech and word timing with Whisper tiny: lower accuracy than medium; word-level cut alignment may be less reliable.
- Caption metrics: not applicable to V1 (no captions by design).
- Face framing on stylised cartoons: YuNet is trained on photographs, so face sizes for cartoon characters are unreliable.
- Colour numbers on a toon look: measured as pixels, but not comparable to photographic references without context.

## 7. Required downloads and approvals (need your yes)
| Item | Size (estimate unless stated) | Where | Needed for |
|---|---|---|---|
| uv-managed Python 3.12 | about 30-50 MB | uv cache | venv |
| Lightweight packages (numpy, opencv-headless, pillow, faster-whisper, scipy) | about 0.4-0.8 GB | venv | lightweight test |
| Whisper tiny weights | about 75 MB | HF_HOME | test with --model tiny |
| YuNet face model | 0.3 MB (README) | %USERPROFILE%\.cache\reverse-video | face metrics |
| Full requirements (torch CPU, transformers, demucs) | about 1 GB+ for torch (estimate) plus about 3 GB models (README) | venv and caches | optional, later |
| winget installs (only if ffmpeg/uv missing) | a few hundred MB | system | only if missing |
Estimated total for the lightweight path: about 0.5-1 GB (estimate). The full path needs about 3-4 GB (README models plus torch).
Please confirm: (a) run the PowerShell preflight and paste output; (b) approve the lightweight venv and Whisper tiny download; (c) decide whether to install the full requirement set later.

## 7b. Preserved baseline
- Installed Mr. Omix SKILL.md: sha256 411dea3094044355c5023a7c97e178a0bd815051793f0e2cb3c6674999aeb34b (baseline).
- Cloud-synced SKILL.md: sha256 9a179221d9600337d6130d1bb9ebd35600434c6b64048da3564b54a86566d43e (kept).

## 8. Output and cache locations
- Validation workdir: C:\StoryVerse\_research\phase3\validation-v1 (video.mp4 copy, meta.json, measures.json, summary.md, img/, cache/)
- Raw results copy: C:\StoryVerse\_research\phase3\results\
- Shared model cache: C:\StoryVerse\_research\cache\hf (set HF_HOME); reverse-video face model stays in %USERPROFILE%\.cache\reverse-video (hard-coded)
- Research copy (not installed skill): C:\StoryVerse\_research\skills\reverse-video-repo
- Partial clones (kept, not deleted): C:\StoryVerse\_research\skills\reverse-video and style-short

## 9. Recommended next action
1. Run the preflight PowerShell block and paste the output.
2. Approve the lightweight venv and Whisper tiny download (about 0.5-1 GB).
3. Then run the validation block and paste measures.json summary and the Get-FileHash output for review.
