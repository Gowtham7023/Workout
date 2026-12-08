# Reference lighting analysis: 5 reference Shorts vs StoryVerse V1 (Phase 8B)

Folder: `C:\StoryVerse\_research\experiments\lighting-test-01\analysis\reference_lighting\` (all paths below are relative to it).
Sources were read-only: `references\videos\REF-01..05.mp4`, `jensen-short\project\out\the-wrong-school.mp4` (V1), `stills\round1\base_*.png` (BASE).
Prior findings reused, not redone: whole-video brightness, warmth and palette from `references\reports\ALL_VIDEO_MEASUREMENTS.txt`. Lighting/AO component decisions are in `PHASE_08_COMPONENT_SELECTION.md` section 2: adapt the V6 AO, sun cookie and face light, and use the SS grade as the reference.

**How to read the numbers.** They are evidence of *how* the references light their scenes. They are not targets to copy. The references average a luma of ~0.40 because REF-01 is a low-key story (0.21). A bright school-day story can sit higher on purpose. The useful signals are the *structure* numbers: tonal floor, vignette, shadow tint, penumbra width, local contrast, saturation in golden light and clipping type. These hold across all five references, whatever the story's key.

## 1. What was measured and how

- **Frames.** 59 frames in `frames\`, each 720 px tall. There are 4–10 per reference and 13 from V1, plus the 3 BASE stills. They cover indoor, outdoor day, golden hour, night/storm, dark interiors, close-ups and wides. Five *move pairs* (0.5–1 s apart inside one camera move) test lighting consistency. Index: `frame_index.json`.
- **Scripts.**
  - `extract_frames.py`: pulls the frames with ffmpeg.
  - `lighting_metrics.py`: per-frame metrics. Writes `ref_lighting_metrics.csv` and `.json`, including group means by source and by environment. Move-pair "b" frames are excluded from the group means.
  - `temporal_and_vignette.py`: streams every frame of every video at 90x160 and writes `temporal_vignette.json`.
  - `shadow_profiles.py`: hand-picked shadow-edge profiles. Writes `shadow_profiles.json`.
  - `face_crops.py` and `make_sheets.py`: build the sheets.
- **Metric definitions.** Full details are in the docstring of `lighting_metrics.py`.
  - **Luma.** Rec.709 weights applied to display RGB.
  - **Caption band.** Rows 0.62–0.78 of frame height are excluded from every metric, for V1 too. The references have burned-in captions there.
  - **Tonal bands.** Per-frame percentiles: shadows ≤ p25, highlights ≥ p75.
  - **Colour.** CIELAB a\*/b\*, where +b\* is warm/yellow and −b\* is cool/blue.
  - **Local contrast.** Standard deviation of luma in 16 px tiles.
  - **Foreground/background proxy.** Subject zone (x 0.2–0.8, y 0.38–0.92) vs top third (y < 0.33).
  - **Vignette.** Mean luma of the four 15%x10% corner boxes divided by the centre box. Measured per frame and also on the **content-averaged frame**: the mean of every frame of the video, which cancels the content.
  - **Shadow-edge softness.** The 10–90 transition width, estimated as step / peak gradient on non-max-suppressed edges. Ink lines are excluded (thin dark structures, dilated by 4 px). An edge counts as *shadow-like* when both sides have the same rg-chromaticity (distance < 0.035) and a luma ratio of 0.2–0.85, i.e. the same surface under different light.
  - **Shadow tint.** On the same edges (with the looser chroma distance < 0.07): median Lab of the dark side minus the lit side.
  - **Stability.** Consecutive-frame |Δ mean luma| inside shots, excluding ±3 frames around detected cuts.

## 2. Headline numbers (group means; per-frame values in the CSV)

| group | n | mean Y | p5 | p50 | p95 | RMS | local-con median | near-black | clipped | **saturated clip** | sat sh/mid/hi | dark-quartile a\*/b\* | hi b\* | **shadow-edge Δb\*** (ΔL) | shadow edge width px @720 (median/p75) | vignette (frame) | **vignette (content-avg)** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| REF-01 | 6 | 0.207 | 0.030 | 0.162 | 0.582 | 0.173 | 0.012 | 0.167 | 0.001 | 0.000 | .54/.48/.45 | +1.9/−0.2 | +9.1 | −4.4 (−14.9) | 6.6 / 9.7 | 0.42 | **0.36** |
| REF-02 | 7 | 0.348 | 0.072 | 0.306 | 0.804 | 0.232 | 0.041 | 0.059 | 0.088 | 0.015 | .80/.69/.40 | +21.1/−15.2 | −12.8 | −6.6 (−15.8) | 4.1 / 6.2 | 0.55 | **0.62** |
| REF-03 | 6 | 0.535 | 0.132 | 0.575 | 0.887 | 0.248 | 0.018 | 0.005 | 0.037 | 0.004 | .67/.41/.22 | +21.0/−33.3 | +12.1 | −5.0 (−17.7) | 3.8 / 5.6 | 0.74 | **0.78** |
| REF-04 | 10 | 0.456 | 0.179 | 0.446 | 0.810 | 0.191 | 0.050 | 0.012 | 0.066 | 0.024 | .53/.47/.39 | +10.1/−0.3 | +14.6 | −5.1 (−16.4) | 3.4 / 5.4 | 0.65 | **0.68** |
| REF-05 | 8 | 0.404 | 0.162 | 0.384 | 0.763 | 0.197 | 0.042 | 0.001 | 0.034 | 0.002 | .60/.56/.27 | +24.3/+2.3 | +1.1 | −3.9 (−18.0) | 3.4 / 5.6 | 0.77 | **0.81** |
| **REF all** | 37 | **0.397** | **0.123** | **0.381** | **0.774** | 0.206 | **0.035** | 0.042 | 0.048 | **0.010** | .62/.52/.35 | **+15.7/−7.9** | **+5.2** | **−5.0** (−16.6) | 4.1 / 6.4 | 0.63 | **0.36–0.81 (median 0.68)** |
| **V1** | 11 | **0.609** | **0.253** | **0.638** | **0.837** | 0.188 | **0.020** | 0.026 | 0.022 | **0.022** | .65/.51/.34 | **+1.5/+8.2** | **+23.6** | **−13.3** (−19.3) | 3.1 / 4.3 | 1.05 | **0.965** |
| BASE stills | 3 | 0.589 | 0.196 | 0.647 | 0.846 | 0.207 | 0.048 | 0.056 | 0.064 | 0.064 | .81/.58/.33 | −3.0/+19.8 | +20.8 | −12.6 (−17.2) | 3.7 / 5.9 | 0.93 | – |

By environment (references vs V1 vs BASE):

| env | mean Y | p5 | sat sh/mid/hi | hi b\* | shadow-edge Δb\* | local-con median | saturated clip | vignette | top-10% / bottom-10% sat |
|---|---|---|---|---|---|---|---|---|---|
| outdoor day REF (10) | 0.44 | 0.16 | .61/.56/.27 | +5.1 | −4.3 | 0.050 | 0.007 | 0.80 | 0.53 / 0.50 |
| outdoor day V1 (5) | 0.64 | 0.28 | .67/.55/.23 | +10.4 | −10.8 | 0.014 | 0.000 | 0.99 | 0.45 / 0.76 |
| outdoor day BASE (2) | 0.65 | 0.21 | .78/.43/.14 | +1.0 | −12.1 | 0.014 | 0.000 | 1.06 | 0.54 / 0.73 |
| indoor REF (10) | 0.49 | 0.14 | .57/.42/.28 | +19.4 | −5.7 | 0.041 | 0.008 | 0.64 | 0.36 / 0.57 |
| indoor V1 (4) | 0.64 | 0.24 | .54/.30/.34 | +29.0 | −15.5 | 0.010 | 0.008 | 1.14 | 0.29 / 0.32 |
| golden REF (4) | 0.51 | 0.20 | **.53/.46/.36** | +22.5 | −7.6 | 0.025 | 0.050 | 0.69 | 0.48 / 0.48 |
| golden V1 (2) | 0.46 | 0.20 | **.81/.82/.62** | +46.0 | −15.2 | 0.052 | **0.103** | 1.04 | 0.56 / 0.90 |
| golden BASE complex (1) | 0.46 | 0.16 | **.87/.87/.73** | +60.5 | −13.7 | 0.116 | **0.191** | 0.69 | 0.84 / 0.83 |
| night/storm REF (6) | 0.30 | 0.09 | .80/.69/.50 | −33.3 | −3.2 | 0.036 | 0.005 | 0.55 | 0.79 / 0.74 |
| dark interior REF (6) | 0.21 | 0.04 | .55/.49/.42 | +10.9 | −5.8 | 0.013 | 0.000 | 0.42 | 0.45 / 0.64 |

V1 has no night or dark-interior shots.

**Whole-video pass** (`temporal_vignette.json`, every frame):

| | REF-01 | REF-02 | REF-03 | REF-04 | REF-05 | V1 |
|---|---|---|---|---|---|---|
| content-avg vignette (corner/centre) | 0.36 | 0.62 | 0.78 | 0.68 | 0.81 | **0.97** |
| content-avg radial luma r=0.95 / r=0 | 0.30 | 0.62 | 0.77 | 0.60 | 0.80 | **1.06** |
| bottom-10% row / brightest row | 0.75 | 0.67 | 0.55 | 0.59 | 0.70 | 0.80 |
| top-10% row / brightest row | 0.50 | 0.65 | 0.91 | 0.80 | 0.92 | 0.85 |
| frame-to-frame Δluma inside shots (median) | 0.0007 | 0.0011 | 0.0013 | 0.0008 | 0.0012 | 0.0002 |
| per-shot luma std (median) | 0.090 | 0.046 | 0.078 | 0.103 | 0.045 | **0.004** |

**Hand-picked cast-shadow profiles** (`shadow_profiles.json`):

- **REF-02, sunlit deck (t = 22 s).** The 10–90% penumbra is **9–24 px** on horizontal cuts at 1080 px width. That is about 5–17 px perpendicular at 1920 px height, or **≈0.3–0.9% of frame height (≈2–6 px at 720p)**. The shadow/lit RGB ratio is **0.60 / 0.58 / 0.60**: a neutral, same-hue darkening to ~60%.
- **BASE wide (sun shadows of the house and tree).** The penumbra is **1–3 px at 1280 px height (≤0.25% of H)**, which is a hard step. One 9 px reading comes from two overlapping shadows. The shadow/lit RGB ratio is:
  - house shadow on grass: **0.80 / 0.73 / 1.28**. Blue *rises* in shadow.
  - tree shadow on path: **0.30 / 0.59 / 0.75**.
- **BASE complex (golden), side face of a pilaster vs its lit front:** RGB **0.38 / 0.46 / 1.38**. The shadow face turns saturated blue-violet.

## 3. Per-reference visual read

Sheets: `sheets\overview_REF-0N.jpg`, `sheets\face_crops.jpg`. Face crops show the colour image on top and a luma stretch underneath, which reveals faint gradients.

**REF-01 (low-key interior, one practical bulb)**
- *Example frames:* `frames\REF-01_t002.0_s1_bulb_mcu.jpg`, `_t022.0_s5_bar_wide.jpg`, `_t038.0_s9_close.jpg`.
- *Key light:* a single overhead bulb. It has a bloom halo and throws a soft radial pool of light on the floor and the character, with a very strong falloff to the corners. Content-averaged vignette is 0.36 and near-black share is 17%.
- *Shadows:* no crisp cast shadows; only soft occlusion under stools. Shadow-like edges are the widest of the set: 6.6–10.8 px at 720p, because the light pools are gradients.
- *Faces:* a soft top-down gradient. The forehead is brighter, the chin and lower-right darker, the terminator is very soft, and there is no rim light.
- *Grade:* warm, low-saturation amber, with green-grey walls in the background.
- *Variants:* the underwater shot is teal with god-rays. The "red room" is almost entirely low-key (p95 0.28).

**REF-02 (ship: day → dusk → storm night → galley)**
- *Day deck* (`_t001.0`, `_t010.0`): bright, high RMS contrast (0.28–0.32). The whites (chef hat) are allowed to clip: 15–21% of pixels clipped, mostly white rather than single-channel. Bean bodies have a soft shade gradient on the side away from the light.
- *Dusk deck* (`_t022.0_s5_dusk_deck.jpg`): the clearest sun-shadow evidence in the set. Rigging and wheel shadows on the deck have soft penumbras (see above) and are a neutral 60% darkening. A blue-grey haze on the horizon desaturates and lifts the distant island while the sky above goes dark: a dark top with a hazy horizon.
- *Storm/night* (`_t041.5`, `_t058.0`): monochrome saturated blue (b\* −33 in both bands; saturation 0.75–0.78), low contrast (RMS 0.09–0.10). Practical lanterns glow green and orange with bloom; there are god-rays and rain.
- *Galley* (`_t044.5_s16_galley.jpg`): a warm interior lit by a lantern. There is a cool blue night porthole, and corners darken (vignette 0.37).

**REF-03 (office: flattest and brightest reference, closest to V1)**
- *Example frames:* `_t023.5_s13_office_wide.jpg`, `_t007.0_s6_door.jpg`.
- *Overall look:* a high-key white ceiling (top 10% luma 0.86, saturation 0.02) over a saturated blue carpet (bottom 10% saturation 0.87). It still has a soft vignette (0.78 content-averaged) and darkens toward the bottom (bottom row 0.55 of the brightest row).
- *Sunbeam* (`_t011.5_s7_sunbeam.jpg`): a stylised yellow light patch on the wall, with soft-ish edges (4.6 px at 720p) and a mild glow.
- *Lamp shot* (`_t057.0_s23_lamp_dark.jpg`): the textbook practical treatment. A warm cone of light with bloom sits on a wall inside a cool blue room; the corners fall off to 0.37.
- *Faces* (`face_crops.jpg`, third crop): a clear soft gradient from the lit upper side to a darker lower edge, plus darkening just inside the outline. There is no hard two-tone face and no rim light.
- *Other cues:* soft AO under the desks, and depth of field on foreground props.

**REF-04 (castle: richest lighting; covers interior, day, golden and night)**
- *Hall* (`_t010.0_s6_hall_medium.jpg`): the vessel has continuous 3D shading, from a lit left side to a dark right side. AO pools at its base and among the frogs. Warm torches glow with bloom. Corners are strongly darkened (vignette 0.32), the floor darkens toward the camera, and the distant throne is lower in contrast.
- *Day exteriors:*
  - `_t028.0_s8_city_day.jpg`: soft, mostly ambient light with dust haze.
  - `_t046.8_s15_day_wide.jpg`: strong warm **aerial perspective**. The distant castle melts into a warm haze but keeps its colour: top-10% saturation 0.50 vs bottom-10% 0.51. Sun bloom sits at the top left.
- *Golden* (`_t030.8_s9_sunset.jpg`): backlit, with a large sun bloom and rays. The foreground hill drops to a deep plum (bottom 10% luma 0.05); clouds are two-tone, warm on top and violet underneath.
- *Golden farm* (`_t032.4_s10_golden_farm.jpg`): very soft shadows with almost no hard casts, a campfire glow and bottom darkening.
- *Night* (`_t036.0`, `_t041.2`): a blue-violet moonlit ambient (b\* −30 to −45), with a moon halo and warm torches as local accents. Values are lifted rather than crushed: p5 0.13 and near-black 0%.

**REF-05 (desert railway: most "3D render" look)**
- *Example frames:* `_t046.0_s4_canyon_faces.jpg`, `_t055.0_s5_canyon_rail.jpg`, `_t020.0_s3_canyon_pair.jpg`.
- *Shading and AO:* PBR-like sunlight on rock and pebbles, with strong AO between the pebbles and under the rail (a dark contact gap). The emissive rail glows with bloom.
- *Faces:* near-white with a soft grey falloff on the side away from the light and toward the outline (`face_crops.jpg`, fourth crop). There is no rim light.
- *Depth separation:* the background canyon is darker and redder than the characters, who stand out by value (fg−bg luma +0.13 in the faces shot).
- *Golden* (`_t064.9_s7_golden.jpg`): pink-orange haze with low contrast (RMS 0.17) and bloom on the explosion.

**V1 and BASE stills** (`sheets\overview_V1.jpg`, `sheets\overview_BASE.jpg`)
- *Exposure and darks:* uniformly high-key. The tonal floor is lifted (p5 0.25), there are almost no dark values, and the palette's darkest swatch is `#8A8A89` (prior measurement) vs plum or maroon darks in every reference.
- *Fog:* strong white-blue distance fog in the aerial wides (`V1_t011.6_s8_aerial_school.jpg`, `base_wide_f345`). Top-10% saturation is 0.24 against 0.89 at the bottom, so distant trees turn almost white.
- *Sun shadows:* present but hard-edged (≤3 px at 1280) and tinted saturated blue/violet. This shows on the porch wall (`V1_t016.0`), the golden brick wall (`V1_t067.8_s32_golden_close.jpg`) and the pilaster sides in `base_complex_f1990`.
- *Contact shadows:* a small dark ellipse under the feet (porch).
- *AO:* none visible at wall/floor or porch/wall junctions.
- *Faces:* flat one-tone. The luma stretch in `face_crops.jpg` is uniform on `V1_t031.5`; BASE close-up shows only a faint darkening at the edge. Faces show no sun direction and no warm key in golden light.
- *Golden preset:* floods everything orange. Saturation is 0.81–0.87 in every band, and 10–19% of pixels clip a single channel.
- *Vignette:* none in practice (content-averaged 0.97).
- *Depth of field:* heavy background blur on the close-ups.

## 4. Specific REF vs V1 differences (measured)

1. **Tonal floor and midtones.**
   - p5 is 0.123 in the references vs **0.253 in V1** (×2.1). p50 is 0.381 vs **0.638**.
   - p95 is almost the same (0.774 vs 0.837). The gap is in shadows and midtones, not highlights.
   - The references reach true darks in every environment: plum/maroon dark-quartile hue, a\* +15.7, b\* −7.9. V1's dark quartile is yellowish (a\* +1.5, b\* +8.2), because the global warm grade lifts and tints the shadows.
2. **Vignette and frame falloff.**
   - Content-averaged corner/centre is 0.36–0.81 in the references (median 0.68) vs **0.97 in V1**.
   - Every reference also darkens toward the bottom edge: the bottom row is 0.55–0.75 of the brightest row, against 0.80 for V1.
3. **Shadow colour.**
   - Across shadow-like edges, the shadow side shifts b\* by **−5.0** in the references vs **−13.3 in V1** (−12.6 in BASE), at a similar ΔL of −16 to −19. V1's shadows are about 2.7× bluer.
   - Hand-picked check: reference shadows are a neutral 0.60 multiply (REF-02 deck), while in V1 the blue channel *increases* in shadow (×1.28 and ×1.38).
4. **Penumbra.** Reference sun shadows have a 0.3–0.9% of frame-height penumbra; V1 has ≤0.25%, a hard step. The automatic estimator agrees in direction but only modestly (median 4.1 vs 3.1 px, p75 6.4 vs 4.3 px at 720p), because it mixes in other soft edges such as DOF and light pools. Treat the hand-picked numbers as the stronger evidence.
5. **Surface and shading variation.**
   - Median 16 px-tile luma std is 0.035 in the references vs **0.020 in V1**. Outdoor day is 0.050 vs **0.014** (×3.6); indoor 0.041 vs **0.010** (×4).
   - V1 has large uniform fields of grass, walls and floors. The references break these up with AO, shading gradients, light pools and texture.
6. **Golden hour.**
   - The references keep saturation moderate (bands .53/.46/.36) and put the drama in value: backlight, plum foreground, bloom.
   - V1 and BASE oversaturate (.81–.87 / .82–.87 / .62–.73) and clip single channels on 10–19% of pixels, against 5% in the references, mostly at the sun disc.
7. **Highlight clipping type.** The references clip *white* things (hats, sun, sky): 4.8% clipped, of which only 1.0% is single-channel. In V1, 2.2 of its 2.2% is single-channel, i.e. hue-skewing clips on orange, yellow and green.
8. **Highlight warmth.** Highlight b\* is +5.2 in the references vs **+23.6 in V1**; in golden light +22.5 vs +46. This agrees with the prior warmth measure (+0.214 vs −0.13 to +0.13).
9. **Atmospheric depth.**
   - The references haze toward the light or sky colour but keep saturation: day-wide top/bottom saturation 0.50/0.51, dusk 0.71/0.71.
   - V1's fog whitens and strips colour: aerial wide 0.24/0.89, luma 0.78/0.55.
   - Night references desaturate nothing; they push everything into blue.
10. **Practical lights.** The references use a warm practical light inside cool ambient in at least 6 of the 37 frames (bulb, lamp, lantern, torches, campfire), each with bloom and a radial pool. V1 has none.
11. **Lighting during camera moves.**
    - *Within a move:* lighting is world-anchored in both. Move pairs change mean luma by ≤0.03 in 0.5 s (V1 −0.007, REF −0.03 to +0.06); shadow b\* drift is ≤5.
    - *Across a shot:* reference shots vary in luma as the camera travels through lit and unlit areas (per-shot std 0.045–0.10). V1 shots are almost static (0.004).
    - *Flicker:* none in either set (frame-to-frame Δ ≈ 0.001).
12. **Face shading.** The references show a soft wrap gradient on 4 of 4 checked faces (`face_crops.jpg`). V1 faces are flat. No reference shows a rim light or a hard terminator.

## 5. Ranked techniques for the renderer (evidence → suggested range)

1. **Per-environment exposure and tonal floor (grade lift and gamma, not just exposure).**
   - *Evidence:* see §4.1.
   - *Suggested ranges:*
     - Lower p5 from 0.25 to about **0.10–0.16** and p50 to about **0.42–0.52** for day, using a lift of −0.03 to −0.06 and mid-gamma ×1.15–1.3.
     - Keep p95 at 0.80–0.90.
     - Plausible mean luma for a bright school-day story: 0.45–0.55. Mean 0.40 is not the goal.
     - Interiors 0.42–0.52, golden 0.42–0.50, night 0.25–0.35.
   - Cheapest and largest change. The prior phase already flagged it.
2. **Vignette plus bottom-weighted falloff.**
   - *Evidence:* content-averaged 0.62–0.81 for the non-low-key references vs 0.97 for V1. The bottom edge darkens in all five.
   - *Suggested ranges:*
     - Elliptical, matched to 9:16. Corner multiplier **0.75–0.85 for day**, **0.6–0.7 for interiors and night**, 0.4–0.5 only for low-key practical scenes.
     - Falloff starts at r ≈ 0.35–0.45 (r = 1 at the corner).
     - An extra bottom 15% gradient to ×0.85–0.9.
3. **Neutral, softer sun shadows (density, tint, penumbra).**
   - *Evidence:* §4.3–4.4.
   - *Suggested ranges:*
     - Shadow = lit × **0.55–0.70**. V1's grass shadow is ×0.75, which is too weak; tree-on-path ×0.30–0.59 is uneven.
     - Tint multiply about (1.0, 1.0, 1.04–1.10). Target an edge Δb\* of **−3 to −8**, not the current −13. Blue must never rise above 1.0× lit.
     - Penumbra **0.3–0.9% of frame height** (≈4–12 px at 1440×2560, 2–6 px at 720p) for near contacts, growing with occluder distance (PCSS/contact-hardening). A fixed PCF blur at the lower bound is an acceptable first step.
4. **Ambient occlusion and contact shadows.**
   - *Evidence:* §4.5. AO is visible at bases and creases in REF-04 and REF-05, under desks in REF-03, and under stools in REF-01. V1 has none.
   - *Suggested ranges:*
     - Screen-space AO: crease darkening ×**0.65–0.80**, radius ≈ **0.5–1.5% of frame height**.
     - Character contact shadow: a soft ellipse about 1.2–1.5× the foot span, core ×0.5–0.65, feathered over ~1% of H.
   - Matches the V6 AOPass/contact plan.
5. **Hue-preserving highlight rolloff and golden-preset saturation cap.**
   - *Evidence:* §4.6–4.7.
   - *Suggested ranges:*
     - A shoulder that desaturates toward white above ~0.85, rather than clipping one channel. Aim for single-channel clip under 1%.
     - Golden preset: cut saturation about **30–40%** to roughly .55/.50/.40 per band. Move the golden feel into value and backlight instead.
     - Reduce highlight b\* from +24 to about **+5 to +15** for day and **+20 to +30** for golden.
6. **Soft face shading on character cards (sun-aligned wrap ramp).**
   - *Evidence:* §4.12.
   - *Suggested ranges:*
     - Shadow-side darkening **10–20%**, gradient spanning 30–50% of head diameter, plus 5–10% darkening just inside the outline.
     - Direction follows the sun; tint toward the key colour in golden and practical light.
   - No hard two-tone terminator and no rim. Adapt V6 `chars_full/faceLight.ts`.
7. **Grade split-tone toward plum darks.**
   - *Evidence:* the references' dark-quartile hue is ≈335° (a\* +15.7, b\* −7.9), and their palettes' darkest swatches are `#3C2E3C`, `#3F2C3E`, `#312024` and `#383241`. V1's is yellow-grey.
   - *Suggested ranges:* shadow tint toward low-chroma plum (Lab a\* +3 to +8, b\* −3 to −8, applied below about 0.3 luma). Remove the global warm cast from the shadows.
8. **Atmospheric perspective as coloured haze, not white fog.**
   - *Evidence:* §4.9.
   - *Suggested ranges:*
     - Fog density about **40–60% lower** than V1, fog colour = horizon or sky colour (warm in golden).
     - Distant saturation ≥ 0.6–0.8× foreground. Distant luma lift ≤ +0.15.
     - Optionally a darker zenith, as REF-02 does at dusk.
9. **Practical-light presets for interiors, dusk and night.**
   - *Evidence:* §4.10.
   - *Suggested ranges:* a warm point or spot light with radial falloff (pool edge about 1–2% of H) plus bloom on the emitter only, inside a cooler ambient (b\* −10 to −30).
   - Bloom threshold high enough that only emitters, the sun and specular glints bloom.
10. **Spatially varied lighting so camera moves "travel through light."**
    - *Evidence:* per-shot luma std 0.045–0.10 in the references vs 0.004 in V1. This comes from items 2, 4, 8 and 9 plus a sun cookie (V6). Do not animate the light itself.
    - *Target:* per-shot luma std of roughly 0.02–0.06 during push-ins.

**Per-environment preset summary** (reference evidence; treat as starting ranges):

| preset | mean Y | p5 | corner vignette | shadow × lit | shadow Δb\* | sat (mid band) | haze | accents |
|---|---|---|---|---|---|---|---|---|
| day exterior | 0.45–0.55 | 0.12–0.18 | 0.75–0.85 | 0.55–0.70 | −3 to −6 | 0.50–0.56 | light, sky-coloured | sun bloom only |
| interior | 0.42–0.52 | 0.10–0.15 | 0.60–0.75 | 0.55–0.70 | −4 to −7 | 0.40–0.45 | none | 1 warm practical |
| golden | 0.42–0.52 | 0.15–0.20 | 0.65–0.75 | 0.50–0.65 | −6 to −9 | 0.45–0.50 | warm haze | backlight, sun bloom |
| night | 0.25–0.35 | 0.08–0.13 | 0.50–0.75 | 0.6–0.75 (soft) | ambient b\* −30 overall | 0.65–0.70 | blue | moon halo, warm torches |

## 6. Techniques the references do NOT use (avoid adding)

- **Saturated blue or violet cast shadows, or shadow faces where blue rises.** Reference shadows are neutral to slightly cool (edge Δb\* −4 to −7).
- **Hard rim lights or bright edge highlights on characters.** None appear in any face crop or close-up.
- **Hard two-tone cel terminators on faces.** None. Environments use continuous shading, gradients and textures, not banded two-tone posterisation.
- **White, colour-stripping distance fog.** The references' haze keeps hue and saturation.
- **Lighting flicker or animated light jitter.** Frame-to-frame Δ ≈ 0.001.
- **Crushed blacks.** Outside the low-key REF-01 story, the near-black share is ≤ 6% and night scenes keep p5 ≈ 0.09–0.13. Ink lines provide the blacks.
- **Single-channel highlight clipping on saturated surfaces.**
- **Uniform high-saturation colour floods for golden hour.**
- **Use sparingly:** god-rays and light shafts (3 of 37 frames: storm, underwater, sunset, all dramatic beats) and heavy depth of field (close-ups only, moderate).

## 7. Caveats

- **Sample size.** 37 reference frames and 11 V1 frames. JPEG at 720p limits edge-width precision to about ±1 px.
- **Albedo in band colours.** The colour-by-band numbers (b\*/a\*) mix albedo with light colour. For example, REF-03's blue carpet drives its shadow-band b\* of −33. The shadow-edge Δb\* and the hand-picked RGB ratios are the light-only measures.
- **Cut detection.** The whole-video pass misses slow transitions. That inflates the 1 s window statistics, so only the per-frame median and per-shot std are used above.
- **Vignette proxy.** The per-frame corner/centre ratio depends on content. The content-averaged figure is the reliable one.
- **Foreground/background proxy.** It is weak for V1 close-ups, where the dark hair sits in the subject zone.
