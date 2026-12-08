# The Wrong School V2 — Remotion project (Phase 8B P3 lighting)

This is project-v2: a copy of the original V1 project (jensen-short/project, left unchanged) with the approved Phase 8B
"P3_premium" lighting integrated: soft contact-hardening sun shadows, screen-space ambient occlusion, per-environment
grade looks (day / golden / interior), half-neutral shadow colours and lighter coloured haze. Switches and defaults:
`src/videos/school/lighttest.ts` (inputProps `{ lt: "v1" }` renders the original V1 look). render.bat writes
`out\the-wrong-school-v2.mp4`. Evidence: _research/experiments/lighting-test-01/PHASE_08B_LIGHTING_REPORT.md

69.5 s vertical cartoon short (three.js inside Remotion), built with the cartoon-3d-short skill.

## Render the final video (Windows)
1. Install Node.js LTS from https://nodejs.org (once).
2. Double-click `render.bat`. The first run installs packages (a few minutes, needs internet).
3. Output: `out\the-wrong-school.mp4` — 1440x2560, 30 fps, H.264 CRF 16, sound mix included.

`preview.bat` opens Remotion Studio so you can scrub the short in your browser first.

## What's where
- `src/videos/school/story.ts` — shots, cameras, lens blur, all timed to `voice/words.json`
- `world.ts` — valley, dorm, chapel, barn, tobacco field, river + rope bridge, Huang Hall, bathroom, bedroom, diner, plane, car
- `cast.ts` / `toon.ts` — characters, props, expressions
- `public/school/mix.wav` — final mix (voice + original score + SFX, -15 LUFS, -1.2 dBTP)
- `audio/sound.py` — regenerates the mix (`python audio/sound.py`, needs numpy + scipy); rerun it if you change any timing
- `voice/` — narration (ElevenLabs, voice "Clark", +10 % tempo) and word timings

Note: the post chain uses postprocessing's EffectComposer directly (the @react-three/postprocessing wrapper rendered blank frames with these versions).
