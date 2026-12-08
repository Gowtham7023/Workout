# CHECKPOINT - Phase 8B lighting (resume here)

Last update: 2026-12-02.

## Done
- [x] Setup, plus baseline reproducibility on 8 frames: all PASS.
- [x] Task 1: A_shadow root cause found (section 2 of the report); corrected shadows built (`softshadow.ts`, PCSS + snap + optional card proxies).
- [x] Task 2: B_ao rendered and evaluated; B2 accepted (gain 3.6, plum tint).
- [x] Task 3: C and C2 rendered and evaluated; both rejected (they amount to global darkening, or a random overcast look).
- [x] Task 4: reference lighting analysis (analyst agent): `analysis\reference_lighting\REFERENCE_LIGHTING_ANALYSIS.md`.
- [x] Task 5/7: combined system iterated over rounds 6-8. **P3_premium recommended**; P3b is the alternative with card proxies.
- [x] Task 8: animated validation. 5 clips at 720p and 2 at 1440x2560, base vs P3; temporal metrics are not worse than base.
- [x] Full P3 video at 1440x2560 with audio: `out\full\P3_premium_f0-2084_s1333.mp4` (2085 frames, 69.5 s; rendered in 15.6 min = 449 ms/frame). The V1 MP4's SHA-256 was re-checked afterwards and is unchanged.
- [x] Report, REVISIONS and this checkpoint.
- [x] **2026-12-02: you approved P3_premium**, with the correction that it goes into project-v2 only.
  - Accidental V1 edits were preserved, then reverted. Details: `integration\v1_accidental_edits_2026-12-02\README.md`.
  - V1 re-verification: 130/130 files of the Phase-1 manifest OK, no extra files, and the MP4 SHA-256 is unchanged.
- [x] **project-v2 created** at `C:\StoryVerse\jensen-short\project-v2`. It is a copy of the restored V1, plus the P3 source. P3 is the default; inputProps `{lt:"v1"}` gives the old look. render.bat writes `out\the-wrong-school-v2.mp4`.
- [x] **project-v2 verified bit-exact against the experiment.** All 8 stills match: default vs sandbox P3 MAE 0.00000, and `lt:"v1"` vs sandbox base MAE 0.00000 (`measurements\integration_v2_check.txt`).
- [x] **project-v2 full video** `jensen-short\project-v2\out\the-wrong-school-v2.mp4`: 1440x2560, 2085 frames, 69.5 s, with audio, CRF 16 (the same settings as V1's render.bat), rendered in 17.7 min.
  - Frame MAE vs the sandbox P3 full render: 0.002-0.005. This difference is H.264 encoding only (CRF 16 vs 14).
  - V1 was re-checked afterwards: 130/130 OK.

## Accepted implementation (exact switch set)
`variants\round8.json` → `P3_premium`:
`{pcss:true, sunDeg:6, shadowSnap:true, ao:1.0, aoGain:3.6, aoTint:[0.62,0.56,0.66], look:2, shadeNeutral:0.5, fogFarK:1.3, fogSat:0.35}`

## Exact next steps
1. If the full video is missing, run from the sandbox root in PowerShell:
   ```
   $env:NODE_OPTIONS="--use-system-ca"; $env:MUTED="0"; node scripts\clip.mjs variants\round8.json P3_premium 0-2084 4/3 out\full
   ```
2. DONE: you approved P3.
3. DONE: integrated into project-v2 ONLY. The original V1 (`jensen-short\project`) must stay unchanged; never integrate there.
3b. NEXT: your review of `project-v2\out\the-wrong-school-v2.mp4`. Phase 8B is then complete. Do not start character development or other phases until you say so.
4. Optional future work (architectural; see report section 11):
   - per-material shade colours, for neutral grass shadows
   - per-foot contact pools
   - a lighter dedicated character-shadow pass

## How to rerun anything
- **Stills.** Set `$env:NODE_OPTIONS="--use-system-ca"` and `$env:REPEATS="1"`, set `$env:VARIANTS` to the variants you want, then run:
  ```
  node scripts\stills.mjs <round>
  ```
- **Metrics.** With `<venv python>` = `C:\StoryVerse\_research\skills\reverse-video-repo\.venv\Scripts\python.exe`:
  ```
  <venv python> -I scripts\measure.py <round>
  <venv python> -I scripts\ref_compare.py <round>
  ```
- **Clips:**
  ```
  node scripts\clip.mjs variants\round8.json <variant> a-b[,a-b] [2/3|4/3] [outDir]
  ```
- **Temporal metrics:**
  ```
  <venv python> -I scripts\temporal.py <out.csv> <clips...>
  ```
- Check free RAM first (about 2-4 GB free is typical). Keep concurrency at 1 and run renders one after another.
