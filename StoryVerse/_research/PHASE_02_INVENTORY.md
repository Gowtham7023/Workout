# PHASE 2 - Four-skill inventory (2026-12-02)

Scope: static review only. Nothing installed, executed, rendered, merged or analysed. Emu War untouched. V1 and its backup untouched.
Research root: C:\StoryVerse\_research (requested C:\StoryVerse_research did not exist and could not be granted; the downloads were found at C:\StoryVerse\_research\downloads).

## Collection status
| Skill | Location | Method | Status |
|---|---|---|---|
| 1 Mr. Omix (cartoon-3d-short) | skills/mr-omix | copy of installed skill | done, 98 files |
| 2 Version Six (animated-shorts-kit) | skills/version-six | ZIP copied, path-checked (88 entries, 0 unsafe), extracted | done, 66 files |
| 3 Reverse Video | skills/reverse-video-repo | cloned to local scratch, copied in | done, commit 0b4e1b32 |
| 4 Style Short | skills/style-short-repo | cloned to local scratch, copied in | done, commit 7b091fbd |

Notes:
- Cloning inside the mounted folder failed (locked .git/config). The failed partial clones remain at skills/reverse-video and skills/style-short. They could not be deleted without delete permission. Remove them manually.
- The MASTER_PROMPT is preserved as skills/version-six/MASTER_PROMPT_preserved.md; the ZIP as skills/version-six/source.zip.

## Hashes
- animated-shorts-kit (1).zip: bb8b242e08535759752110de72d0bc687802af0f7f7f789195ce5ef93a407d4f
- MASTER_PROMPT (3).md: 133c23936d8f16121ff40c4f7ac9bf7874faa19802d13eac952235d94ec0ee34
- Installed SKILL.md (= mr-omix copy): 411dea3094044355c5023a7c97e178a0bd815051793f0e2cb3c6674999aeb34b
- Cloud-synced SKILL.md: 9a179221d9600337d6130d1bb9ebd35600434c6b64048da3564b54a86566d43e

## File structure and source lines
| Skill | Files | Code lines | Doc lines (md) | Other |
|---|---|---|---|---|
| Mr. Omix | 98 | ts 4,667; tsx 123; mjs 21; py 2,630 | 5,066 | 58 images (frames, sheets) |
| Version Six | 66 | ts 4,121; tsx 1,979; mjs 15; py 118; sh 13; command 26 | 500 | json 194 |
| Reverse Video | 26 | py 2,888 | 985 | json 110; 8 images |
| Style Short | 62 | ts 9,213; tsx 243; mjs 97; py 961 | 942 | json 5,935; 3 fonts |

## Reference material
- Reference videos: none in any skill.
- Frames 38 and contact sheets 20: Mr. Omix only.
- Analysis reports: Mr. Omix has 8 (references/reports incl. CONTEXT.md) and a STYLE_BIBLE.md. Reverse Video has one sample teardown (examples/baptisteodonovan-5-repos).

## Capability matrix (status: implemented = code present and read; documented = instructions only; not executed for any skill)
Full matrix, with per-skill file paths, is in SKILL_COMPARISON.json (key capability_matrix, 16 rows). Summary:

| Capability | Mr. Omix | Version Six | Reverse Video | Style Short |
|---|---|---|---|---|
| Characters/rig | implemented: templates/bridge/toon.ts, cast.ts | implemented: engine/chars, rig.tsx, library (20) | n/a | implemented: kit/src/engine/cast.ts |
| Environments/textures | implemented: build.ts, paint.ts | implemented: kits/downtown, grocery | n/a | implemented: paint.ts, sky.ts |
| Camera | implemented: story.ts | implemented: camera/camera.ts, takes_api.ts | measure only | unverified: core.ts |
| Lighting/VFX | implemented: lights, shade, ink, lensblur, grade | implemented: look/*, premium Lite/Full | n/a | implemented: vfx.ts, fx2.ts |
| Agent config | none (instructions only) | none (prompts in 05_AGENT_TEAM.md) | none (SKILL.md) | none (loop.md, no runner) |
| Checkers | short_qa.py (frames, loudness) | check_logic.ts, check_framing.ts, gates.ts | none | none |
| Audio | implemented: templates/audio | none | listen.py (AST/CLAP) | voice.py (paid ElevenLabs), words.py, music, sfx, mix |
| Captions | none (rule: no captions) | documentation only | transcription + timing | Captions.tsx |
| Render | Remotion, V1 verified 1440x2560 30 fps | Remotion scripts, render.command | none | render.mjs |
| Examples | templates/bridge (source, no MP4) | 01_example (source) | teardown sample | films/mill (no MP4) |
| Licence | MIT | UNVERIFIED (no LICENSE) | MIT | MIT + OFL fonts |

## Overlaps
- Remotion + three.js scene pipeline: Mr. Omix, Version Six, Style Short.
- Side-by-side and contact sheets: sbs_sheet.py, sbs.py, side.py, sheet.py, strips.py.
- Camera rules and shot plans: story.ts, camera/, measure.py.
- Painted textures and sky: paint.ts (Mr. Omix, Style Short).
- Sound and mix: audio/ (Mr. Omix) and voice/music/sfx/mix (Style Short).

## Unique valuable components (candidates, not integrated)
- Version Six: automated logic and framing gates (check_logic.ts, check_framing.ts, gates.ts); premium light tiers and the measure-compare method (08_PREMIUM_LIGHT.md).
- Reverse Video: numeric reference measurement (measure.py, 43 functions) and local audio tagging (listen.py).
- Style Short: free local word timing (words.py), tighten.py, cutspots.py, Captions.tsx, SpeedLines.tsx; a cost-approval rule for paid voice.
- Mr. Omix: the verified V1 2K pipeline and the golden/day light presets in lights.ts; lensblur.ts depth of field.

## Compatibility concerns
- React: 19.x (Mr. Omix, Style Short) vs 18.x (Version Six).
- Remotion: 4.0.530 / 4.0.545 / 4.0.548.
- TypeScript: 5.8.2 (Style Short) vs 7.0.2 (Mr. Omix, Version Six).
- Captions are banned by Mr. Omix user rules but built into Style Short and Reverse Video.
- Render launchers differ: render.bat (Windows) vs render.command (macOS).
- Style Short voice needs a paid ElevenLabs account. Reverse Video needs a Python 3.12 venv and about 3 GB of models (Whisper medium about 1.5 GB, AST+CLAP about 1.2 GB, Demucs about 80 MB).
- Reverse Video and Style Short are coupled.

## SKILL.md discrepancy (installed vs cloud-synced)
- Installed: 15,131 bytes, SHA-256 411dea30...4b (also equal to the outputs copies).
- Cloud-synced: 15,155 bytes, SHA-256 9a179221...3e.
- Both preserved: skill-md-versions/installed-SKILL.md and skill-md-versions/cloud-synced-SKILL.md.
- Differences (diff of the two):
  1. Frontmatter name is quoted in the synced copy.
  2. Synced description is shorter. The installed description names the proven bridge example (2026-10-31).
  3. Synced copy adds "Source: github.com/mromidev/claude-animated-shorts (MIT)".
  4. Synced copy adds a paragraph saying every relative path lives under C:\StoryVerse\skills\cartoon-3d-short.
  5. Trailing newline differs (synced has none).
- The body is otherwise identical. Canonical version still needs a decision.

## Missing components and blockers
- No reference videos in any skill (analysis deferred by rule).
- No rendered example MP4 in any copy.
- No executed tests. All status is from static reading.
- Style Short's overnight loop is documentation only (no runner script).
- Version Six has no audio pipeline and no LICENSE file.
- Requested path C:\StoryVerse_research was not present; used C:\StoryVerse\_research.
- Failed partial clones in skills/reverse-video and skills/style-short need manual removal.

## Not done (by rule)
No installs, no dependency installs, no script execution, no renders, no engine merges, no reference video analysis, Emu War untouched.
