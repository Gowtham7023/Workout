# REVISIONS - lighting-test-01 (sandbox only; V1 untouched)

Every switch defaults to OFF (`src\videos\school\lighttest.ts`, `LT_OFF`). With no `lt` input prop, the sandbox renders the V1 look: 8/8 frames pass the repro check. Source snapshots: `variants\snapshots\round1_src` (round 1) and `round4_src` (before round 6).

## 2026-12-02 - Round 1 (prepared earlier, rendered today)
- Added: `ao.ts`, `lighttest.ts`.
- Edited: `shade.ts`, `world.ts`, `School.tsx`, `ink.ts`.
- Switches: `shadowRadius`, `actorShadowDay`, `ao`, `aoRadius`, `aoTint`, `cookie`, `cookieScale`, `exposure`.

## 2026-12-02 - Round 2 diagnostics
- No source change. Variants: `variants\round2.json` (radius 4, radius 16, card day shadows).

## 2026-12-02 - Rounds 3-4: corrected shadows
- **NEW `softshadow.ts`:** contact-hardening PCSS replacing three's BASIC `getShadow` (blocker search, penumbra from blocker distance, 16-tap filter with manual bilinear compares, receiver-plane bias). Also `penK()`.
- **`lighttest.ts`:** `pcss`, `sunDeg`, `pcssCap`, `pcssBS`, `pcssFT`, `pcssNoise`, `cardProxy`, `cardShOff`, `shadowSnap`.
- **`School.tsx`:** `shadows="basic"` when `pcss` is on.
- **`world.ts`:**
  - installs the soft shadows at module load
  - per-frame `shadow.radius = penK(...)`
  - texel snapping of the shadow camera
  - sun-facing card shadow proxies with their own textured, double-sided, invisible material (three copies the object material's map/alphaTest/side into the depth material)
  - `REAL_CARD_SHADOW` flag
  - `CARD_K.uShOff`
- **`cast.ts`:** `REAL_CARD_SHADOW`. The day tail blob is skipped when proxies cast.
- **`cardshade.ts`:** vertex shadow lookup offset `uShOff`, which is 0 by default, so V1 is unchanged.
- **`frames.json`:** 5 extra test frames. The round-1 list is kept as `frames_round1.json`. New V1 refs are in `refs\`.

## 2026-12-02 - Rounds 6-7: AO gain, looks, neutral shade, haze
- **`lighttest.ts`:** `aoGain`, `look`, `shadeNeutral`, `fogFarK`, `fogSat`, `faceGrad`.
- **`ao.ts`:** `gain` uniform. It was a hard-coded 2.2; the default stays 2.2.
- **`grade.ts`:**
  - `gradeX` uniform: highlight roll-off, bottom darkening and roll-off start. Its default is 0, so V1 is unchanged.
  - `LOOKS` (round 6, too strong; kept for reference).
  - `LOOKS2` (round 7, accepted).
- **`School.tsx`:** applies `LOOKS` or `LOOKS2` per environment (interior / day / golden) when `look` > 0.
- **`world.ts`:**
  - `shadeNeutral`: shade and lift move toward a neutral plum of the same luminance
  - outdoor fog far × `fogFarK`
  - fog colour mixed toward the sky colour 3 degrees up
  - `faceGrad` multiplier
- **Script:** `scripts\dev\patch_round6.py` (applied once).

## 2026-12-02 - Tooling
- **`scripts\crops.py`:** zoom strips.
- **`scripts\grid.py`:** frame × variant grids.
- **`scripts\edge_profile.py`:** shadow-edge probes.
- **`scripts\ref_compare.py`:** reference-oriented metrics. It reuses the analyst's `lighting_metrics.py`.
- **`scripts\clip.mjs`:** `renderMedia` clips. Scale can be given as "4/3"; `MUTED=0` includes audio.
- **`scripts\temporal.py`:** flicker and shimmer metrics.
- **`scripts\stills.mjs`:** unchanged. Use `REPEATS=1` for development rounds.

## Variant files
`variants\round1.json` … `round8.json`. All results are preserved under `stills\round<N>`, `comparisons\round<N>`, `measurements\`, `out\clips`, `out\clips_final` and `out\full`.

## 2026-12-02 - Integration (after approval of P3_premium)
- **Accidental V1 edit, reverted.** I first copied the P3 source into the original V1. Following your correction:
  - preserved those files in `integration\v1_accidental_edits_2026-12-02\` (with SHA256SUMS)
  - restored the 7 changed V1 files from the verified Phase-1 backup (each backup file hash-checked first)
  - removed the 3 added files
  - moved the webpack cache folder that the interrupted check had created inside V1 out to the same preservation folder
  - V1 now verifies 130/130 against the Phase-1 manifest, and its MP4 hash is unchanged.
  - The pre-integration V1 source snapshot is also at `C:\StoryVerse\_backups\v1-pre-lighting-p3-2026-12-02` (with a .sha256 file).
- **NEW project `C:\StoryVerse\jensen-short\project-v2`.**
  - It is a robocopy of the restored V1 (src, public, audio, voice and node_modules; no install), with the P3 source applied.
  - `lighttest.ts`: defaults to `LT_P3`; `{lt:"v1"}` = `LT_OFF`.
  - `softshadow.ts` and `grade.ts`: header comments updated.
  - `render.bat`: output is `out\the-wrong-school-v2.mp4`.
  - `README.md`: a note about V2.
- **Verification.** `scripts\v1_stills.mjs` (PROJ / OUTDIR env, default project-v2) renders `stills\integration_v2\`. Result: bit-exact against the sandbox P3 and base stills.
