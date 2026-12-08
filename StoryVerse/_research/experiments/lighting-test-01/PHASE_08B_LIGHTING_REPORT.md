# PHASE 8B - Lighting development (lighting-test-01)

## STATUS (2026-12-02): rounds 1-8 rendered natively on the Windows PC; awaiting your visual review
- Baseline reproducibility: PASS on all 8 test frames (table in section 7.1).
- Recommended candidate: **P3_premium** (section 12). Nothing has been integrated into V1. V1, its backup, the installed skills and Emu War were not touched.
- The pre-round-2 version of this report is preserved at `measurements\PHASE_08B_LIGHTING_REPORT_before_round2.md`. Sections 1-6 below are unchanged from it apart from small factual corrections, which are marked.
- Resume point and next steps: `CHECKPOINT_08B.md`. Change log: `REVISIONS.md`.

## 1. Selected frames (30 fps; V1 = 2085 frames)
| id | frame | timestamp | shot / camera | why |
|---|---|---|---|---|
| wide | 345 | 11.500 s | shot 3, campus, day, S3b aerial wide (fov 42) | outdoor wide: terrain, buildings, far haze, sun shadows |
| closeup | 450 | 15.000 s | shot 4, campus, day, S4a brothers' faces (fov 38, ~3 m) | character cards close to the lens |
| complex | 1990 | 66.333 s | shot 14, golden, S14b Huang Hall | low backlit sun, hall geometry, golden grade |
| porch (round 2+) | 480 | 16.0 s | shot 4, day, full-body characters on the porch deck | card shadows, contact, AO in creases |
| bath (round 2+) | 45 | 1.5 s | shot 1, day interior, wide | indoor preset, corners |
| room (round 2+) | 945 | 31.5 s | shot 8, day interior, close | indoor face lighting |
| daywide (round 2+) | 1455 | 48.5 s | shot 11, day, fence, car and characters | outdoor wide with characters on the ground |
| golden (round 2+) | 1875 | 62.5 s | shot 14, golden campus wide, walking kids | golden-hour wide |

Round 1 used only the first three frames. The five extra frames were added because those three never showed a character's feet on the ground by day, or an interior. The V1 reference frames come from the V1 MP4 using the same ffmpeg command as setup.ps1. All stills are 720x1280 (scale 2/3). The final-quality checks are at 1440x2560 (scale 4/3, the same as V1's final).

## 2-6. Architecture, candidates, metrics, commands
Unchanged from the round-1 report (see the preserved copy). Two corrections:
- The note "I cannot execute on the Windows PC" is obsolete. Everything has now run natively.
- The risk listed under (1), "three 0.187 may ignore shadow.radius", is **disproven**. See section 2 below.

---
## 2. Root cause: why A_shadow had a negligible effect
Controlled experiments (round 2): the same session and bundle, renders interleaved, one switch changed at a time. I also read three 0.187's actual shader source (`node_modules/three/src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js`) and `WebGLShadowMap`.

1. **shadow.radius is NOT ignored.** R3F's `shadows` asks for PCFSoftShadowMap, which three 0.187 removed and silently replaced with PCFShadowMap (that is the console warning). PCFShadowMap *does* use `shadowRadius`: it takes 5 Vogel-disc taps × hardware 2×2 compare, rotated per pixel by interleaved gradient noise.
   - Measured MAE vs base: radius 4 = 0.001, radius 16 = 0.004 (wide).
   - Visible softening: `comparisons\round2\zoom_wide_houseshadow.png`.
2. **The radius is in shadow-map texels, so 4 texels is almost nothing on screen.**
   - The 4096 map spans 2·Rr metres, and Rr is 12–95 m depending on framing.
   - So radius 4 gives a penumbra of 2–19 cm, which is 1–3 px at 720p.
   - The width is also constant, with no hardening near the contact point.
3. **Raising the radius is not a fix.** At radius 16 the 5-tap pattern visibly dithers: dotted shadow edges and speckles on the wall under the eaves (same zoom). Without temporal AA, that grain would crawl in motion.
4. **`actorShadowDay` could hardly show, for three separate reasons:**
   - The cards face the camera, and the day sun sits about 75° off the camera axis. Each card's silhouette therefore projects almost edge-on, as a thin sliver.
   - V1 already draws a fake soft day "tail" blob in the same place.
   - Three of the round-1 frames never show a character's ground by day.
5. **The 2.1× render-time increase was a measurement artifact.** It was not caused by the shadow settings.
   - Round 1 rendered base and A_shadow in separate sessions under different machine load. Each still is a cold browser start.
   - In the interleaved round-2 test, the means were: base 13.7 s, radius 4 13.4 s, radius 16 13.4 s, card day shadows 14.9 s (`measurements\timings_round2.csv`). The radius costs nothing measurable.
   - The absolute times also drift with machine load: 4 s in round 1, 13 s in round 2. That is why the real performance numbers come from clip renders (section 10).

A_shadow is preserved unchanged: stills in `stills\round1`, the switch in `variants\round1.json`, and the code paths `shadowRadius` / `actorShadowDay`.

## 3. Corrected shadow implementation (A2: `softshadow.ts`, new; plus `world.ts`, `cast.ts`, `cardshade.ts`)
- **Contact-hardening soft shadows (PCSS-style, written from scratch).**
  - The renderer switches to BasicShadowMap, whose raw depth is readable. Three's BASIC `getShadow` is replaced in `ShaderChunk`, so every receiver gets the new shadows: the two-tone world, character cards and water.
  - Algorithm:
    1. Blocker search: a centre tap plus 16 taps.
    2. Penumbra = (receiver depth − mean blocker depth) × k, where k = tan(sunDeg/2) × light depth range / 2Rr. This is set per frame through `shadow.radius`, and capped at 36 texels.
    3. A 16-tap Vogel filter with manual bilinear compares.
    4. A receiver-plane depth bias from screen derivatives.
  - The pattern is fixed, not per-pixel noise, so there is no grain.
  - Shadows are crisp where the occluder meets the ground (porch posts, fence feet) and soft far from it.
- **Texel-snapped shadow camera** (`shadowSnap`): stops shadow edges crawling while the camera moves.
- **Sun-facing card shadow proxies** (`cardProxy`, optional).
  - Each character card gets an invisible copy turned toward the sun that writes only into the shadow map.
  - Card shadow lookups are moved 0.6 m toward the sun so a card does not self-shadow from its own proxy.
  - The V1 day tail blob is dropped when this is on.
  - A three.js detail found while building it: `WebGLShadowMap.getDepthMaterial` copies the *object* material's map, alphaTest and side into even a custom depth material. A proxy therefore needs its own textured, double-sided, invisible material, otherwise it casts nothing. Round 3 showed exactly that: zero change.
- **Results** (`comparisons\round3\*`, `round4\*`). The gate-beam shadow across the wide frame (luma column, 0-255):

  | variant | profile across the shadow |
  |---|---|
  | base | 207 → 190 / 141 / 140 / 140 / 146 → 206 (a hard 4 px band) |
  | sunDeg 6 | 199 / 185 / 166 / 149 / 159 / 177 / 193 (about 7 px soft) |
  | sunDeg 10 | the thin shadow almost washes out (min 172) |

  - Chosen setting: **sunDeg 6**.
  - The reference analysis puts edge blur at 0.3–0.9 % of frame height (4–12 px at 1280). Measured shadow-edge widths: base 0.22–0.46 %, P3 0.27–0.52 %.

## 4. Ambient occlusion (B_ao → B2)
- **B_ao (round 1 parameters), rendered on all 8 frames** (`comparisons\round5\B_ao_*`).
  - It works and is clean: no halos around characters, because AO is applied only where the world is the nearest surface.
  - But it is too weak: the strongest crease darkening is only ×0.82–0.89.
  - Its occlusion tint is blue (0.6/0.62/0.8), which pushes the frame the wrong way, because V1 shadows are already too blue.
- **B2: occlusion gain 2.2 → 3.6, plum-neutral tint (0.62/0.56/0.66), strength 1.0.**
  - Crease darkening (p0.5 of the per-pixel luma ratio): bath 0.72, room 0.68, porch 0.74, complex 0.65, golden 0.78. That is inside the reference range of 0.65–0.80.
  - Visual checks:
    - Step risers, sills, lintels, the ceiling line and toilet/stall bases are now grounded.
    - No dirty flat surfaces. At 1440x2560 there is no grain on open ground (`comparisons\final\zoom_f540_steps.png`).
    - No dark halos around character cards.
  - Accepted.

## 5. Directional lighting and exposure (C_sunpatch_exposure → C2) - rejected
- **C (cookie 0.35, scale 0.11, exposure 0.94).** The sun patches are effectively invisible at these frame scales. What remains is a 5–7 % darkening of the world only, with brightness −0.02 to −0.05 (`comparisons\round5\C_*`). That is a disguised global darkening, which the brief rules out, so it is rejected.
- **C2 (cookie 0.55, scale 0.045 = cloud-sized patches).** Whole frames fall inside one "cloud shadow" (porch: brightness −0.09, saturation −0.08). It reads as overcast and dull, and it changes randomly from shot to shot. Rejected.
- **Directional depth is provided instead by:** soft directional shadows (A2), AO (B2), coloured haze (H) and the per-environment looks (G).
- **Exposure is handled per environment** in the look presets, not by darkening everything.

## 6. Reference lighting analysis (`analysis\reference_lighting\REFERENCE_LIGHTING_ANALYSIS.md`)
A specialised analyst agent did this work.
- It measured 37 reference frames, 11 V1 frames, the base stills, and every frame of all six videos at low resolution.
- Side-by-side sheets: `analysis\reference_lighting\sheets\sbs_1..4`.
- Face crops: `analysis\reference_lighting\sheets\face_crops.jpg`.

Its key evidence, and what I did with each point:
- **Midtones and darks are the gap, not highlights.** Refs p5 0.12 / p50 0.38, V1 0.25 / 0.64; p95 is similar. Used for a moderate tone floor, *not* to match the 0.41 mean.
- **V1 has no vignette.** Corner/centre ratio is 0.97 in V1 vs about 0.68 in the refs. Used.
- **V1 shadows are about 2.7× bluer.** Shadow-edge Δb* is −13.3 in V1 vs −5.0 in the refs. Used: `shadeNeutral` and the plum AO tint.
- **V1 surfaces are flat.** Local contrast is lower, and V1 has no AO. Used: AO.
- **V1 golden is oversaturated** (about 0.84 vs about 0.5) and 10–19 % of pixels clip a single channel. Used: golden look and highlight roll-off.
- **V1 fog is too white:** far saturation drops to 0.24. Used: haze.
- **Not adopted.** The analysis also said "faces are flat", but on the close-up frame I measured the base face's dark/light side at 172/221 (22 % darker), which already meets the reference's 10–20 %. F1 (gradient ×1.6) made the cheek dirty (34 %), so it was rejected (`comparisons\round6\zoom_face_F1.png`).
- **Techniques the references do not use (avoided):**
  - rim lights
  - blue/violet cast shadows
  - flicker
  - crushed blacks outside low-key scenes
  - uniform orange golden floods

## 7. Results by round
### 7.1 Baseline reproducibility (sandbox base vs V1 video frame), all PASS
| frame | base Y | V1 Y | MAE |
|---|---|---|---|
| bath f45 | 0.8017 | 0.8047 | 0.0057 |
| closeup f450 | 0.5942 | 0.5961 | 0.0044 |
| complex f1990 | 0.4576 | 0.4608 | 0.0099 |
| daywide f1455 | 0.6433 | 0.6445 | 0.0100 |
| golden f1875 | 0.4265 | 0.4271 | 0.0130 |
| porch f480 | 0.6740 | 0.6776 | 0.0075 |
| room f945 | 0.6836 | 0.6851 | 0.0081 |
| wide f345 | 0.6974 | 0.6988 | 0.0097 |
(thresholds: |ΔY| < 0.015 and MAE < 0.03; `measurements\round4_summary.md`, images `comparisons\round4\REPRO_*.png`)

### 7.2 Rounds
| round | content | outcome |
|---|---|---|
| 1 | base, A_shadow | A negligible (root cause: section 2) |
| 2 | radius 4 / radius 16 / card day shadows, interleaved | radius works but is in texels and dithers; the timing artifact explained |
| 3 | PCSS sunDeg 4 / 4+noise / 8, card proxies | PCSS works without grain; proxies cast nothing (three depth-material behaviour) → fixed |
| 4 | +5 frames; PCSS 6 and 10 + proxies + snap | sunDeg 6 chosen; proxies now cast |
| 5 | B_ao, C_sunpatch_exposure (original) | B too weak and too blue; C rejected |
| 6 | B2_ao, C2_cloud, G1_look, F1_face, P1_combined | B2 accepted; C2 and F1 rejected; G1 too strong (mean −0.13…−0.15, room ceiling looks dirty, the roll-off greyed lit skin) |
| 7 | N1_neutral, H1_haze, G2_look (milder), P2_combined | G2 accepted; haze 1.3/0.35 accepted; full neutral shade made the interior ceiling brown-grey → reduced to 0.5 |
| 8 | P3_premium, P3b_premium_cards | P3 recommended; P3b (with card proxies) kept as an alternative |

Each round's `measurements\round<N>_summary.md` and `comparisons\round<N>\` hold the evidence. Rounds 7 and 8 also have `round<N>_refmetrics.md` (reference-oriented metrics). The "render x base" column in rounds 5–8 is **not valid**: those rounds reuse the round-4 base stills and timings. Use section 10 instead.

## 8. The combined system: P3_premium (`variants\round8.json`)
`{pcss:true, sunDeg:6, shadowSnap:true, ao:1.0, aoGain:3.6, aoTint:[0.62,0.56,0.66], look:2, shadeNeutral:0.5, fogFarK:1.3, fogSat:0.35}`

| technique | status | why |
|---|---|---|
| Contact-hardening soft sun shadows (sunDeg 6) | ACCEPTED | penumbra 4–12 px like the refs; crisp at contacts; no grain; no flicker |
| Texel-snapped shadow camera | ACCEPTED | no edge crawl; temporal d2 not worse than base |
| Screen-space AO, B2 settings, plum tint | ACCEPTED | creases ×0.65–0.78 (ref range); no halos; no grain at final resolution |
| Per-environment looks (LOOKS2: day / golden / interior) | ACCEPTED | vignette, moderate tone floor, plum shadow tint, highlight roll-off (single-channel clipping 0.19 → 0, golden saturation 0.83 → 0.73) |
| Neutral shade 0.5 | ACCEPTED | shadow-edge Δb* toward the refs: porch −16 → −13, bath −14 → −10, room −31 → −9 |
| Coloured haze (fog far ×1.3, 35 % toward the sky colour) | ACCEPTED | far hills keep colour; wide-frame saturation 0.35 → 0.42 |
| Card shadow proxies (P3b) | OPTIONAL, not in P3 | correct on walls and steps, but heavy dark blobs in the close-up and on the porch steps; the refs use soft contact ellipses, so V1's contact pool + day tail stays |
| A_shadow (radius 4 + card day shadow) | REJECTED | negligible (section 2) |
| B_ao original settings | SUPERSEDED by B2 | too weak, blue tint |
| C sun patches + exposure 0.94 | REJECTED | patches invisible; amounts to global darkening |
| C2 cloud-scale patches | REJECTED | overcast and dull; inconsistent between shots |
| G1 looks (round 6) | SUPERSEDED by G2 | too dark (mean −0.13…−0.15); greyed skin |
| F1 face gradient ×1.6 | REJECTED | faces already have 22 % side shading; ×1.6 looks dirty |
| Rim light, bloom changes, flicker, god-rays | NOT ADDED | the refs do not use them (bloom is unchanged from V1) |

## 9. Before/after measurements, base → P3 (720p; `measurements\round8_P3_vs_base.txt`, `round8_refmetrics.md`)
| frame | mean Y | p5 | p50 | saturation | 1-channel clip | vignette | shadow Δb* |
|---|---|---|---|---|---|---|---|
| wide | .713 → .637 | .399 → .327 | .762 → .680 | .354 → .416 | 0 → 0 | .84 → .78 | −10.2 → −12.2 |
| closeup | .594 → .553 | .024 → .021 | .705 → .616 | .533 → .555 | 0 → 0 | 1.27 → 1.11 | −14.0 → −13.7 |
| porch | .702 → .652 | .239 → .212 | .766 → .689 | .351 → .372 | 0 → 0 | 1.31 → 1.20 | −16.1 → −12.8 |
| daywide | .623 → .570 | .324 → .273 | .620 → .572 | .623 → .652 | 0 → 0 | 1.02 → .93 | −10.6 → −12.8 |
| bath | .785 → .696 | .475 → .395 | .863 → .748 | .129 → .132 | 0 → 0 | .89 → .75 | −14.2 → −9.7 |
| room | .692 → .615 | .297 → .236 | .742 → .605 | .368 → .398 | 0 → 0 | .96 → .75 | −31.5 → −9.3 |
| complex (golden) | .461 → .411 | .164 → .121 | .475 → .409 | .834 → .729 | .191 → 0 | .69 → .57 | −13.7 → −9.8 |
| golden wide | .440 → .399 | .223 → .199 | .410 → .382 | .754 → .630 | .069 → 0 | 1.00 → .85 | −12.9 → −9.9 |

Reference medians, outdoor day: mean .50, p5 .13, p50 .50, saturation .48. P3 moves toward them without matching them on purpose: day frames stay at a mean of .55–.65.

Grass shadows stay bluish (Δb* −12). Their colour is set by the grass albedo × shade and the sky-blue AO surroundings. Further neutralising would need per-material shade colours (section 11).

## 10. Animated validation, performance and RAM
**Clips (720x1280, 120 frames each).** Base and P3 render the same frame ranges:
- f300-419: shot 3, aerial camera move
- f480-599: shot 4/5, porch with characters
- f945-1064: room interior
- f1440-1531: shot 11, car and characters, crossfade into shot 12
- f1875-1994: golden, walking kids

Side-by-sides (base left, P3 right): `comparisons\clips\sbs_base_LEFT_vs_P3_RIGHT_f*.mp4`. Raw clips: `out\clips\`.

**Final quality (1440x2560 = V1's final scale).** Clips f480-599 and f1875-1994 for base and P3 are in `out\clips_final\`. Detail crops: `comparisons\final\zoom_*.png`.

**Temporal stability** (`scripts\temporal.py`; `measurements\temporal_round8.csv`, `temporal_final_clips.csv`). P3 is equal to or better than base on every clip, so P3 adds no flicker, shimmer or popping:
- d2 (frame-to-frame acceleration; flicker raises it): golden 0.0219 → 0.0198, porch 0.0247 → 0.0239, aerial 0.0140 → 0.0136, room 0.00551 → 0.00549, car 0.0168 → 0.0167.
- d2_p99: lower on every clip.
- Popping events: unchanged.
- At 1440x2560: d2 golden 0.0194 → 0.0175, porch 0.0231 → 0.0222.

**Render cost** (`measurements\clip_timings.csv`; concurrency 1, Intel UHD 620, i7-8665U):

| resolution | base | P3 | difference |
|---|---|---|---|
| 720p | 181–234 ms/frame | 201–283 ms/frame | about +12 % |
| 1440x2560 | 430–441 ms/frame | 518–524 ms/frame | about +20 % |

A full 2085-frame P3 render at final quality takes about 18–20 min.

**RAM.** Free RAM was 1.9–3.9 GB of 7.8 GB during the session; the largest consumers were Memory Compression, the Claude app and Chrome. Every render ran sequentially at concurrency 1. No process was closed and no setting was changed.

**Full experimental video.** `out\full\P3_premium_f0-2084_s1333.mp4` (1440x2560, 2085 frames, 69.5 s, with audio). Rendered in 15.6 min, an average of 449 ms/frame.

## 11. Remaining limitations
- **Grass shadows stay cool-blue.** World shade is a single global colour. Per-material shade colours would need changes to shade.ts and the materials, which is an architectural step.
- **Contact pools are V1's.** One blob per character, and during a walk it does not follow both feet (`comparisons\final\zoom_f540_steps.png`). Unchanged.
- **AO is screen-space.** Occluders outside the frame do not contribute, and its radius is capped at 80 px (at 1080p).
- **Card proxies are not in P3.** Their full-figure shadows look heavy by day. A softer or lighter character shadow would need a second shadow-casting light or a dedicated card-shadow pass (another architectural option).
- **The looks are hand-set presets,** moderated after visual review, not fitted. Night has no preset (the story has no night shots).
- **Ink outlines, textures and painted detail are the larger remaining gap to the references** (local contrast and texture richness). Lighting alone cannot close it.
- **Some metrics are frame-specific.** The automatic shadow-edge width is noisy where AO or depth of field blurs the edges (room 1.8 %). The close-up edges are character ink, not shadows.

## 12. Recommendation
**P3_premium** is the candidate for your review.
- It consistently removes the flat, washed look while keeping the bright cartoon palette:
  - soft contact-hardening sun shadows
  - grounded creases
  - natural golden hour without the orange flood or clipping
  - colour that stays in the distant haze
  - gentle vignette and tone floor
- It is stable in motion and costs about +20 % render time at final resolution.

P3b (with character shadow proxies) is there if you prefer full character shadows, though I do not recommend it for close-ups. Rejected variants are kept for comparison.

To review first:
1. `comparisons\round8\grid_all_1.png` and `grid_all_2.png` (8 frames × base / P3 / P3b)
2. `comparisons\clips\sbs_base_LEFT_vs_P3_RIGHT_f*.mp4`
3. the full video in `out\full\`

Integration into V1 waits for your approval.

## 13. Integration (2026-12-02, after approval)
- You approved P3_premium for integration into **`C:\StoryVerse\jensen-short\project-v2` only**.
- **The original V1 is unchanged.** It verifies 130/130 against the Phase-1 SHA-256 manifest and its MP4 hash is identical.
  - An accidental first copy into V1 was preserved, then reverted. Details: `integration\v1_accidental_edits_2026-12-02\README.md`.
- **What project-v2 is:**
  - a copy of the restored V1 with the P3 source
  - P3 is the default (`lighttest.ts` `LT_P3`), and `{lt:"v1"}` reproduces the old look
  - render.bat writes `out\the-wrong-school-v2.mp4`
- **Verification:** all 8 test stills from project-v2 are bit-identical (MAE 0.00000) to the sandbox P3 stills, and with `lt:"v1"` to the sandbox base stills (`measurements\integration_v2_check.txt`).
