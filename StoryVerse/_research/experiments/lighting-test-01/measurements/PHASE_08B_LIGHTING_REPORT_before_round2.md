# PHASE 8B - Isolated lighting and depth test (lighting-test-01)

## STATUS: PREPARED, NOT YET RENDERED
I cannot execute on the Windows PC (device_bash is a Linux VM, and the PC's Chrome/Remotion render needs PowerShell). Per your rule I did NOT substitute cloud rendering. Everything below the "Results" heading is empty until you run the commands in section 6. No numbers in this file are invented.
Location: C:\StoryVerse\_research\experiments\lighting-test-01 (C:\StoryVerse_research cannot be granted to the assistant session; if your C:\StoryVerse_research is a different folder, move/copy this directory there).
Not touched: V1 project, its backup (130/130 files re-verified against the SHA-256 manifest, 0 failed), installed skills, Emu War. No dependency installed (setup copies V1's existing node_modules). No video rendered.

## 1. Selected frames (30 fps; V1 = 2085 frames)
| id | frame | timestamp | shot / camera | why |
|---|---|---|---|---|
| wide | 345 | 11.500 s | shot 3 campus, day, S3b aerial wide (fov 42) | outdoor wide: terrain, buildings, far haze, sun shadows |
| closeup | 450 | 15.000 s | shot 4 campus, day, S4a brothers' faces (fov 38, ~3 m) | character cards close to lens (after the frame-436 kick has decayed) |
| complex | 1990 | 66.333 s | shot 14 golden, S14b Huang Hall (fov 42) | low backlit sun, hall geometry, long shadows, golden grade |
Same frame numbers, camera keys, poses and render settings are used for every variant; only the `lt` input prop differs. Resolution: 720x1280 = scale 2/3 of 1080x1920 (note: "0.5 scale" would be 540x960, so I used the 720x1280 you specified; V1's final is 1440x2560).

## 2. Architecture findings (read before choosing)
- Post chain: RenderPass -> InkPass (re-renders world-only depth + view-space normals) -> lens pre/main -> bloom + NEUTRAL tone map + grade. Characters/effect cards are camera-facing cards on layer NOINK.
- World materials: Lambert patched by shade.ts into a two-tone model, albedo x mix(shadeCol, litCol, sunTerm), sunTerm = real shadow-map visibility x soft N.L. No ambient occlusion. One shadow-casting sun, 4096 map, hemisphere fill unused by the two-tone path.
- Contact shadows for cards exist (blob under feet); card ground shadows are enabled only at golden hour (`actorShadow`).
- Consequence: AO should reuse InkPass's world depth/normal (no extra scene render) and must not touch NOINK cards.

## 3. Candidates (independent implementations; no Version Six code was copied)
| id | what | files | switch (`lt` input prop) |
|---|---|---|---|
| base | V1 look, all switches off (shader has the new uniforms at 0) | - | `{}` |
| A_shadow | sun shadow filter radius 4 (blurSamples 16) + character cards cast ground shadows by day | world.ts | `shadowRadius:4, actorShadowDay:true` |
| B_ao | normal-oriented 16-tap screen-space AO (radius 0.7 m, depth-aware 2-pass blur, cool tint 0.6/0.62/0.8, fades 60-160 m), applied only where the world is the nearest surface | ao.ts (new), ink.ts (2 getters), School.tsx | `ao:0.9, aoRadius:0.7` |
| C_sunpatch_exposure | soft broken sun patches (world-space fbm multiplies the sun term, outdoors only) + world lit/shade/lift exposure x0.94 (sky, fog, characters untouched; not a global darkening) | shade.ts, world.ts | `cookie:0.35, exposure:0.94` |
Code size: ao.ts 122 lines + lighttest.ts 15 lines new; changed lines vs V1: shade.ts 19, world.ts 7, School.tsx 5, ink.ts 3. All six files pass a TypeScript syntax parse; a full type-check and the shader compile are NOT verified (no node_modules in the cloud, no render yet). Known risks: (1) three 0.187 may ignore `shadow.radius` for the active shadow-map type, so A could show no softening; (2) AO strength and the cookie scale are first guesses.
Originals kept for diffing: variants\ORIGINAL_*.ts(x).

## 4. Metric definitions
In scripts\measure.py header: brightness = mean Rec.709 luma of the sRGB image; saturation = mean HSV S (V >= 0.05); contrast = RMS (std) and p95-p5 of luma; non-ink p5 and shadow metrics exclude ink pixels (luma < 0.06); crushed = share luma < 0.04; clip = share luma >= 0.98; darkened = share of pixels whose luma fell by > 0.10 vs the base still; MAE = mean absolute RGB difference. Reference brightness (about 0.41) is guidance only, not a target. Baseline reproduction passes when |brightness diff| < 0.015 and MAE < 0.03 vs the V1 video frame (heuristic, because the video is H.264 and resampled).
Self-test: measure.py was run on synthetic images in the cloud to confirm it works (this is not a lighting result).

## 5. Rounds
Max three. Round 1 = the four variants above (3 frames x 4 variants x 2 repeats = 24 renders, no full video). Rounds 2-3 will be tuned from your Round 1 results (variants\round2.json, round3.json).

## 6. Commands for you (PowerShell, from the sandbox folder)
```powershell
cd C:\StoryVerse\_research\experiments\lighting-test-01
# once: copies V1 node_modules (read-only source, no install), extracts the 3 reference frames from the V1 MP4 with ffmpeg
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
# Round 1: renders 12 stills (x2 repeats) at 720x1280 PNG, then measures. -Python must have numpy + Pillow (the reverse-video venv works)
powershell -ExecutionPolicy Bypass -File scripts\run_round.ps1 -Round 1 -Python "C:\StoryVerse\_research\skills\reverse-video-repo\.venv\Scripts\python.exe"
```
If the venv path does not exist, use any Python that already has numpy and Pillow (nothing is installed by these scripts).
Outputs: stills\round1\*.png, refs\*.png, measurements\timings_round1.csv, round1_metrics.json/csv, round1_summary.md, comparisons\round1\*_sbs.png (base | variant | |dY| x4) and REPRO_*.png (V1 frame | sandbox base | difference).
STOP CONDITION: if round1_summary.md shows FAIL in the reproducibility table, do not judge the variants; send me that table and the REPRO images.
Chrome: scripts\stills.mjs looks in Program Files and LocalAppData; set CHROME=... if it is elsewhere.

## 7. Results (fill after the run)
- Baseline reproducibility: PASS (verified 02-12-2026 by re-computing from saved images). closeup f450: dBrightness 0.0019, MAE 0.0044; complex f1990: 0.0032, 0.0099; wide f345: 0.0014, 0.0097. Thresholds: dBrightness < 0.015, MAE < 0.03. Log: measurements\render_base.log. Rendered: stills\round1\base_*.png (6 files, 720x1280; base was rendered 2x per frame, min times 3988-4665 ms).
- Before/after measurements: PENDING (round1_summary.md)
- Rendering performance: PENDING (timings_round1.csv; each still is a cold browser start, so compare ratios, not absolutes; AO adds 1 full-screen pass x 3 plus a half-cost re-read of the ink depth)
- Visual comparisons: PENDING (comparisons\round1)
- Problems encountered so far: C:\StoryVerse_research not grantable; no Windows execution available to the assistant; no render-time verification of shaders.
- Recommended candidate: PENDING (will be chosen from measurements AND your visual check; nothing is integrated into V1)
