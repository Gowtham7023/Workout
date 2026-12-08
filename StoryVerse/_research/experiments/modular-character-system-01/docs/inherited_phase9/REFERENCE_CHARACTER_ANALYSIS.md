# Reference Character Analysis (Phase 9A)

Scope: the characters in the 5 reference Shorts (REF-01..05, 1080x1920, 30 fps) compared with our approved V2 (`the-wrong-school-v2.mp4`, 1440x2560, 30 fps). Goal: check the review claims and extract **recurring** design principles, so we can design **original** characters.

All evidence lives under `analysis/reference_characters/`. In this report that folder is shortened to `RC/`.

| Folder | Contents |
|---|---|
| `RC/frames/` | full-res frames named `<VIDEO>_f<frame#>.png`, where frame# = seconds x 30. `RC/frames/_grid/` holds the same frames with a grid in full-res pixel units, used to read landmarks. |
| `RC/seq/` | runs of consecutive native-rate frames (motion strips), each with a `.json` of per-frame motion energy |
| `RC/annotated/` | 11 annotated key frames |
| `RC/sheets/` | contact sheets: `faces_ref_vs_v2.jpg`, `bodies_ref_vs_v2.jpg`, `walks_ref_vs_v2.jpg`, plus `overview/overview_*.jpg` (1 fps, labelled) |
| `RC/metrics/` | `specs.json` (all seeds and landmarks), `char_measures.json`, `detail_metrics.json`, `character_metrics.csv`, `summary_stats.json`, `tracks/*.csv` (head tracking), `overlays/*.jpg` (mask check for every instance) |
| `RC/scripts/` | every script used (see section 9) |

Evidence labels used throughout: **[M]** = measured, with a number. **[V]** = visual observation. **[I]** = inferred technique, with a confidence level.

---

## 0. Executive summary

* **[M]** The proportions are already close. Our characters are not "stick figures" relative to the references: both use a round head, a bean torso and ink-line limbs.

  | Metric | References | V2 |
  |---|---|---|
  | Heads tall | 3.32 (IQR 3.20–3.47, n=11) | 3.15 (2.82–3.53, n=6) |
  | Leg stroke | 0.064 HW | 0.054 HW |
  | Outline | 0.060 HW | 0.062 HW |

  HW = head width.
* **[M/V]** The real gaps are elsewhere:
  1. **Costume detail.** Torso edge density is 0.062 for references (REF-01 excluded) against 0.038 for V2. Headwear: 65 % of reference instances against 14 % in V2.
  2. **Hair rendering.** The references draw strand and highlight lines; V2 hair is a flat mass.
  3. **Bendy limbs and depth cues on limbs.** The far leg is about 45 grey levels lighter in REF-03. V2 limbs are straight and uniform.
  4. **Acting.** Hand-on-hip and crouch poses, held props, physical contact between characters, frequent expression swaps.
  5. **Ground and light integration.** The references cast real silhouette shadows and add contact dust. V2 uses one shadow ellipse under the hips.
  6. **Light on faces.** Reference face shading is soft (L spread 9.4) and its direction matches the scene's key light. V2 face shading is stronger (16.1) and its direction is unrelated to the scene.
* **[I]** Construction approach of the references, **2.5D**, confidence medium-high:
  * The characters are 2D vector puppets with bendy limbs and swap-faces, animated on ones.
  * They are rendered as cards inside lit 3D sets: they cast silhouette shadows and are occluded by 3D props.
  * This is not frame-by-frame redraw, not a rigid cut-out, and not 3D characters.

---

## 1. Method and sample

| Item | Detail |
|---|---|
| Shot survey | 1-fps labelled overview sheets of all 5 references (39+65+61+65+65 = 295 samples) and of V2 (70 samples): `RC/sheets/overview/overview_REF-0N.jpg`, `overview_V2.jpg` |
| Frames measured | 53 full-res frames picked for full-body, face or walk content (`RC/frames/`). Landmarks were read off gridded crops in `RC/frames/_grid/`. |
| Character instances | **17 reference** (REF-01: 4, REF-02: 6, REF-03: 2, REF-04: 3, REF-05: 2) and **7 V2**. 11 reference and 6 V2 instances are full height. |
| Region measurement | Ink-barrier flood fill, run by `scripts/measure_chars.py`:<br>• The barrier is pixels with luminance < 55 or black-hat > 30, which is the ink line.<br>• From a human seed, a fixed-range (±40) fill runs on a median-5 image.<br>• Holes (the facial features) are then filled. |
| Head | Fill box of face plus hair, measured inside the ink. When a hat hides the skull, H = W is assumed (round head), flagged `round-head-assumed`. The 13 hatless heads (7 reference, 6 V2) measure H/W = 1.02 (IQR 0.98–1.03), which supports the assumption. |
| Total height (TH) | From skull top (hats excluded) to the sole line, read manually (±5 px). Torso box: read manually off the grid (`torso_box` in `specs.json`). |
| Limb thickness | Median of 5 parallel 1-px profiles across the limb. Width of the dark run at the half-depth threshold. |
| Outline thickness | 16 radial profiles outward from the face fill. Samples that ran into hair, hats or dark background are dropped. The value is the 30th percentile of the valid samples (n ≥ 6, HW ≥ 180 px). |
| Silhouette | Head, torso and hat masks plus the dark ink components touching them, inside a bbox. Each was checked visually on `RC/metrics/overlays/`. 7 of 13 attempts were rejected because background or props merged in. |
| Detail and shading | `scripts/detail_metrics.py`:<br>• Face luminance p5–p95 spread (L*).<br>• Plane-fit gradient direction: 0° = brighter to the right, −90° = brighter upward, ±180° = brighter left.<br>• Canny edge density inside the torso box after rescaling to HW = 200 px.<br>• Count of colour clusters at ≥ 3 %. |
| Motion | 9 consecutive-frame strips at native 30 fps (`RC/seq/`). Head tracking on 4 sequences (`RC/metrics/tracks/`). |
| Precision | About ±2–3 % on ratios for heads ≥ 180 px. Small background figures (HW ≈ 110 px) carry about ±6 %. |

---

## 2. Geometry

### 2.1 Per-instance table [M]

Source: `RC/metrics/character_metrics.csv`. Frames are in `RC/frames/`. TH = total height; "–" = not measurable (cropped, robe, or rejected).

| id | view | HW px | heads tall | head/TH | torso W/HW | torso H/HW | leg len/TH | leg stroke/HW | outline/HW (px) | face L spread | face grad dir |
|---|---|---|---|---|---|---|---|---|---|---|---|
| R1_f00270_boy | front | 415 | 3.24 | 0.31 | 0.68 | 0.98 | 0.39 | 0.065 | – (dark bg) | 13.7 | −55° |
| R1_f01140 / f00570 / f00090 (upper body) | front | 450–595 | – | – | 0.50–0.69 | 0.56–0.92 | – | – | – | 16.9–20.0 | −60/−65/+35° |
| R2_f00720_captain | front | 194 | 3.32 | 0.30 | 0.89 | 1.04 | 0.40 | 0.062 | 0.072 (14) | 9.8 | −152° |
| R2_f00720_brownvest | front | 112 | 4.02 | 0.25 | 0.99 | 1.48 | 0.38 | 0.080 | – | 8.2 | −138° |
| R2_f00690_captain_bg | front | 104 | 3.33 | 0.30 | – | – | – | 0.063 | – | 9.0 | −165° |
| R2_f00690_orange (upper) | 3/4 | 206 | – | – | 1.15 | 1.02 | – | 0.068 | 0.053 (11) | 8.2 | −138° |
| R2_f00690_blackcoat (upper) | 3/4 | 234 | – | – | – | – | – | 0.064 | 0.042 (10) | 9.8 | −121° |
| R2_f00510_chef (upper) | front | 262 | – | – | 0.76 | 0.94 | – | 0.063 | 0.034 (9) | 8.2 | −154° |
| R3_f00195_boss_walk | 3/4 | 203 | 3.22 | 0.31 | 0.83 | 1.04 | 0.36 | 0.064 | 0.062 (13) | 8.6 | −140° |
| R3_f00840_worker | 3/4 | 208 | 3.43 | 0.29 | 0.82 | 1.03 | 0.40 | 0.058 | 0.072 (15) | 7.1 | −123° |
| R4_f01320_walker (robe) | front | 226 | 3.11 | 0.32 | 0.74 | 2.00 (robe) | – | – | 0.078 (18) | 9.0 | 155° |
| R4_f00840_bluerobe (robe) | front | 113 | 3.18 | 0.32 | 0.90 | 2.17 (robe) | – | – | – | 32.2 (night tint) | 67° |
| R4_f01230_guard_bg | 3/4 | 125 | 3.54 | 0.28 | – | – | – | – | – | 9.4 | −143° |
| R5_f00480_vestboss | front | 263 | 3.51 | 0.29 | 1.07 | 0.89 | 0.46 | 0.080 | 0.047 (12) | 8.6 | −104° |
| R5_f01650_worker (low close camera) | front | 470 | 2.28* | 0.44* | 0.53 | 0.83 | 0.18* | 0.047 | 0.060 (28) | 9.8 | −94° |
| V2_f00285_boy | front | 287 | 2.82 | 0.36 | 0.87 | 0.94 | 0.32 | 0.045 | 0.062 (18) | 18.8 | 21° |
| V2_f01290_boy_dumbbell | front | 492 | 2.83 | 0.35 | 0.73 | 0.87 | 0.34 | 0.058 | 0.074 (37) | 7.8 | −67° |
| V2_f00870_boy_walk | front | 441 | 2.80 | 0.36 | 0.76 | 0.91 | 0.35 | 0.054 | 0.062 (27) | 16.5 | 27° |
| V2_f00510_greykid | front | 276 | 3.55 | 0.28 | 1.01 | 1.17 | 0.36 | 0.054 | 0.062 (17) | 17.3 | 4° |
| V2_f00510_greenkid_bg | front | 162 | 4.03 | 0.25 | 1.07 | 1.40 | 0.41 | 0.065 | – | 12.9 | 7° |
| V2_f00545_profile | side | 173 | 3.46 | 0.29 | 0.73 | 1.19 | 0.37 | 0.064 | – | 11.0 | −28° |
| V2_f01110_scarboy (upper) | front | 488 | – | – | 0.94 | 1.11 | – | 0.047 | 0.055 (27) | 16.1 | −52° |

\* R5_f01650 is shot from a low, close camera with strong perspective, so it is excluded from the "heads tall" target.

### 2.2 Group statistics [M] (`RC/metrics/summary_stats.json`)

| Metric | References: median (IQR) [range], n | V2: median (IQR) [range], n | Reading |
|---|---|---|---|
| Heads tall (TH / head H) | **3.32** (3.20–3.47) [2.28–4.02], 11; excluding the foreshortened instance: 3.33 (3.23–3.49), 10 | **3.15** (2.82–3.53) [2.80–4.03], 6 | V2 lead boy is 2.8 heads (big-headed); V2 extras are 3.5–4.0 |
| Head / total height | 0.30 (0.29–0.31) | 0.32 (0.28–0.35) | Same family |
| Head H/W | 1.00 (0.95–1.07) | 1.00 (0.94–1.05) | Circles in both |
| Torso max width / HW | **0.79** (0.68–0.90) [0.50–1.15], 14 | 0.87 (0.75–0.98) [0.73–1.07], 7 | References vary more: thin 0.50 to stout 1.15. Head is about 1.25x wider than the torso. |
| Torso height / HW (robes excluded) | 0.96 (0.88–1.03) | 1.11 (0.93–1.18) | V2 torsos slightly longer |
| Shoulder width / HW | Bean torsos have no shoulders. Width at 15 % of torso height ≈ 0.59–0.67 HW (R1 0.59–0.60, V2_f01290 0.67) | same | Rounded "shoulders" in both |
| Leg length (crotch→sole) / TH | **0.39** (0.37–0.40) [0.36–0.46], 6 (excluding foreshortened) | 0.36 (0.35–0.37), 6 | References' legs about 3 % TH longer |
| Leg stroke / HW | **0.064** (0.062–0.067), 11 | 0.054 (0.051–0.061), 7 | V2 limbs about 15 % thinner relative to the head |
| Arm stroke / HW | 0.068 (0.067–0.091), 3 | 0.064 (0.040–0.087), 2 | Small n |
| Head outline / HW | **0.060** (0.047–0.072), 9 | 0.062 (0.062–0.062), 5 | Identical. Absolute: references 9–28 px at 1080 width; V2 17–37 px at 1440 width (13–28 px at 1080 equivalent) |
| Height variation within the cast | 3.11–4.02 heads; torso width 0.50–1.15 HW | 2.80–4.03 heads; torso width 0.73–1.07 HW | References vary build (width) more than height |

### 2.3 Hands, feet, silhouettes, dimensionality

* **Hands**
  * [V] References: small dark mitts or ovals at the end of the arm stroke, often hidden by gesture: hand on hip (`RC/annotated/R2_f00720_captain.jpg`, `RC/annotated/R5_f00480_vestboss.jpg`), holding a mug, cane, lantern or newspaper.
  * [V] V2: black ball hands of about 0.10 HW (`RC/annotated/V2_f00285_boy.jpg`).
* **Feet**
  * [V] References: small dark L-shaped shoes pointing outward, showing which way the foot faces. REF-02 f720: `RC/frames/REF-02_f00720.png`, feet at y ≈ 1245.
  * [V] V2: white sneaker ovals, or small dark wedge feet in side view (`RC/annotated/V2_f00545_walk_stride_shadow.jpg`).
* **Silhouette metrics** [M]: inconclusive.
  * Only 4 reference and 2 V2 silhouettes survived the visual check.
  * References: solidity 0.54–0.73 and P²/A 58–155.
  * V2: solidity 0.73 / 0.38 and P²/A 49 / 443. The 443 is the profile walk, where long open stick legs dominate.
  * Stick limbs dominate both groups, so these numbers do not separate them.
* **Headwear** [M]: what does separate the silhouettes.
  * References: 11 of 17 instances (65 %) wear headwear or a hair ornament (toque, tricorne, bicorne with feather, bandana, bowler, striped cap, court hat, helmet, hair bun with pin), often 0.8–1.1 HW tall (chef toque = 1.05 HW).
  * V2: 1 of 7 (14 %).
  * References also add held props and akimbo arms. See `RC/sheets/bodies_ref_vs_v2.jpg`.
* **Visual dimensionality**
  * [M] **Far limb lighter:** REF-03 f195 profile at y = 1230: near leg L ≈ 20–34, far leg L ≈ 74–80. REF-03 f840: 33 against 77. V2: both legs 8–20 (f510, f870, f545), no depth tint.
  * [M] **Clothing shading:** garment luminance spread is 17.5 (references) against 21.2 (V2). V2 does not lack gradients.
  * [V] **Overlaps and foreshortening:** reference pairs overlap heads and bodies (REF-03 boss and worker f146–205; REF-05 pairs, 44–47 s).
  * [V] Bodies lean 10–20° when walking (REF-03 worker).
  * [V] Feet and shoes show perspective (REF-02 deck).
  * [V] V2 characters stand side by side without overlap in most shots.

---

## 3. Face

### 3.1 Feature sizes [M]

Features are the holes inside the face fill (`face_features` in `char_measures.json`), plus manual reads from gridded crops for V2 f1290 and f450. Sizes are relative to head width.

| Feature | References (instances) | V2 |
|---|---|---|
| Dot / oval eyes (neutral) | 0.105 W x 0.145 H (R1 f1140) | – (V2 neutral is half-lid) |
| Half-lid eyes (lid line + pupil) | 0.16–0.20 W x 0.11–0.13 H (R2 chef, R5 vestboss, R4 walker) | 0.21–0.22 W x 0.07 H (f1290, `RC/annotated/V2_f01290_boy_dumbbell.jpg`) |
| Closed "happy" arcs | 0.17–0.20 W x 0.08–0.09 H (R2 orange, R3 boss) | similar (f1800 laugh) |
| Shock ring eyes | **0.235–0.25** W x 0.25 H (R1 f570, R5 f1650; `RC/annotated/REF-05_f01650_face_body.jpg`) | **~0.30** W x 0.29 H (f450, `RC/annotated/V2_f00450_face.jpg`): oversized |
| Brows | 0.16–0.20 long x 0.05–0.08 thick (R1, R2 chef, R3 boss) | merged with the lid line at about 0.22 |
| Mouth: grin / laugh | 0.31–0.49 W (R1 grin 0.46, R2 captain 0.49, R5 worker 0.35, R1 smirk 0.37); teeth drawn as a grid | O-mouth 0.29 x 0.33; laugh about 0.3 |
| Mouth: small / neutral | 0.10–0.14 W (R2 chef 0.10, R5 vestboss 0.14) | frown 0.14 |
| Nose | none in any reference or V2 face. A moustache takes the nose position in R1 f570, R2 captain and R4 emperor. | none |

### 3.2 Expression catalogue [V]

Sources: `RC/sheets/faces_ref_vs_v2.jpg` and the overview sheets.

* **References** (17 distinct expressions):
  * Neutral, deadpan half-lid, smug smirk (one-side mouth), raised-brow scepticism, sleepy or closed eyes.
  * Toothy grid grin (closed-eye "evil" grin), open-mouth laugh, manic wide-eye grin.
  * Shock ring eyes plus small mouth, worried wavy mouth plus sweat drop, stern frown with moustache, furious (furrowed brow, bared teeth).
  * Anger with a colour shift: purple face plus steam puffs (REF-05 f540).
  * Wink, glowing hypnotised eyes (REF-01 27–28 s), dizzy, fear with ring eyes and grin (REF-01 36 s).
* **V2** (10 distinct expressions):
  * Grumpy half-lid, shock (ring eyes plus O mouth), laugh, smile, dizzy spiral eyes plus wavy mouth, gritted teeth plus squint, scowl, worried.
  * V2's vocabulary is the same kind. It lacks moustache, beard, blush and colour-shift variety, and expression changes are rarer (see 5.2).

### 3.3 Hair, rotation, facial shading

* **Hair** [V]
  * References: a cap-shaped mass that overhangs the face outline, with **2–6 strand or highlight lines** (REF-01 brown strands, REF-03 grey streaks), plus side tufts and buns.
  * V2: one flat dark mass with no internal lines (faces sheet bottom row; `RC/annotated/V2_f00450_face.jpg`).
  * This part of the review is confirmed.
* **Head rotation** [M, approximate visual count on the 1-fps overview sheets, ±2 per video]

  | | Front | 3/4 | Side | Back / turned away | Character-samples |
  |---|---|---|---|---|---|
  | References | ~78 % | ~19 % | ~1–3 % | ~2 % | ≈192 |
  | V2 | ~86 % | ~2 % | ~9 % | ~4 % | ≈57 |

  * [V] References turn heads to 3/4 by sliding the features toward one side of the disc: REF-02 orange pirate (`RC/frames/REF-02_f00690.png`), REF-03 boss (`RC/frames/REF-03_f00195.png`).
  * [V] A head turned away is shown as a blank disc under the hat (REF-02 f390, faces sheet "officer turned away").
* **Facial shading** [M]
  * References: soft face L spread of 9.4 (8.6–13.7, n=17). The gradient direction is consistent: −94° to −165° (brighter toward the upper left) in REF-02/03/05.
  * REF-01: −55° to −65°, brighter top-right under its overhead bulb, with a larger spread (13.7–20) from the spotlight falloff.
  * REF-04 night shots are tinted lilac (bluerobe spread 32.2).
  * So the reference characters take on the scene's light.
  * V2: spread 16.1 (12.0–16.9, n=7), with directions from −67° to +27°. Shading is stronger, and its direction is not tied to the set.

---

## 4. Clothing and materials

| Metric | References | V2 |
|---|---|---|
| [M] Torso edge density (HW normalised to 200 px; props in the box excluded) | **0.062** (0.043–0.074), n=10, REF-01 excluded. REF-01's plain shirt: 0.013–0.026 | **0.038** (0.015–0.041), n=5 |
| [M] Colour clusters ≥ 3 % in the torso box | 7 (6–8.75) | 6 (6–6.5) |
| [M] Garment luminance spread (shading) | 17.5 (14–20.8) | 21.2 (20.4–21.6) |

* **Garment types** [V]
  * Suits with lapels and tie; shirt with tie and lanyard badge (REF-03).
  * Chef jacket with apron; frock coat with gold trim and epaulettes; polka bandana plus shirt plus belt and buckle (REF-02).
  * Cross-collar court robes with sash; armour-scale vest over a skirt (REF-04).
  * Vest with buttons, watch chain and pocket welts; vest with suspenders, pockets, neckerchief and brown trousers band (REF-05).
  * The silhouette stays a bean in every case. Detail is **graphic, drawn on the bean**, not a change to the outline, except robes (2.0–2.2 HW long, flaring at the hem) and hats.
* **Folds** [V]: few. Mostly 1–3 crease lines at the waist or elbows, plus pocket and trim lines. Texture is a faint grain in REF-05 vests (`RC/annotated/R5_f00480_vestboss.jpg`).
* **Outline** [M]: 0.060 HW on heads, about 0.064 HW on limbs. The outline thickness grows with character size: 9–15 px at HW ≈ 200–260, 28 px at HW = 470. It is not a constant screen-space stroke.
* **Colour combinations** [V]
  * A base garment colour plus 1–2 accents plus metallic gold details plus black ink.
  * Examples: navy + red tie + white shirt; light blue + navy tie + blue lanyard; red coat + gold + purple hat; orange + black belt + gold buckle + blue polka; blue robe + orange sash; teal + red polka + brown; mustard + black bowler.
  * V2: one solid shirt colour plus same-tone buttons.
* **Response to light** [V]
  * References: soft gradient plus a specular streak on rounded garments (REF-02 orange shirt, REF-05 bowler sheen) and a scene tint (REF-04 night, REF-01 spotlight).
  * V2: a radial-style gradient that does not change with the set.

---

## 5. Movement

### 5.1 Walks [M]

| Sequence | Step period | Bob amplitude (pp, detrended) | Stride | Limbs | Head |
|---|---|---|---|---|---|
| REF-04 walker f1318–1377 (`RC/seq/REF-04_walk_f1318-1341.jpg`, `RC/metrics/tracks/REF-04_walker_f1320.csv`) | **≈16 frames** (head-y peaks at f1338 and f1354) | **0.083 HW** | robe hides the legs; hem swings side to side | lantern swings (secondary motion) | **Head w/h oscillates 1.17 ↔ 1.41 in anti-phase** (e.g. f1331 w250/h182, f1337 w238/h203): squash and stretch of about ±9 % |
| REF-03 walk f182–205 (`RC/seq/REF-03_walk_f182-205.jpg`, `RC/seq/REF-03_walk_legs_f184-197.jpg`) | not measurable (tracking camera, occlusion) | – | legs fully extended at contact | **legs are smooth curves: the knee bend is a continuous arc, no joint corner**; far leg lighter; **dust puff on foot contact** (f191–196) | body leans 10–20° forward; face redrawn 8 times in 24 frames (sweat drop, eyes, mouth) |
| V2 side walk f528–575 (`RC/seq/V2_sidewalk_f528-551.jpg`, `RC/seq/V2_sidewalk_feet_f538-553.jpg`, `RC/metrics/tracks/V2_sidewalk_f545.csv`) | **≈16–18 frames** (head-y minima at idx 8 and 24) | 0.043 HW (raw 0.10) | **stride 190 px = 0.86 leg length** (`RC/annotated/V2_f00545_walk_stride_shadow.jpg`) | straight legs that scissor from the hip; a 2-segment knee appears only on the trailing leg (f550–553); straight arms | head w/h constant to ±2 % (rigid) |
| V2 bridge walk f862–885 (`RC/seq/V2_bridgewalk_f862-885.jpg`) | – (railing occludes) | – | – | straight legs and arms, pendulum swing | one expression for all 24 frames |

* **Foot planting**
  * [V] REF-03: feet land with a puff and stay put while the camera tracks.
  * [M] V2 side walk: dark-blob columns were tracked in the strip y = 1690–1750, f538–553, static camera. The planted front foot drifts from x ≈ 606 to 621 during stance (f540–547): about 15 px, or 0.09 HW (7 % of leg length), with ±6 px jitter. That is mild foot sliding.
  * [M] The single shadow blob (115–155 px ≈ 0.7–0.9 HW wide) travels with the hips at about 11 px per frame, and so never sits under the planted foot.
* **Hips and weight** [V]: references lean the whole bean forward and sway the robe hem. V2 keeps the torso upright, with a slight bob.
* **Idle motion** [V]: reference holds still move, with small head or brow changes (REF-04 f1318–1329, REF-05 f1116–1134 camera drift). V2 holds are near-static: mean abs difference 1.1 per frame before the cut in `RC/seq/V2_dumbbell_f1262-1291.json`.

### 5.2 Gesture timing [M from strips]

| Gesture | Wind-up / anticipation | Move | Hold | Settle | Face |
|---|---|---|---|---|---|
| REF-05 arm to head, scratch (`RC/seq/REF-05_gesture_f1110-1139.jpg`) | none visible (enters on a whip-pan) | **3 frames** (f1113→1116), elbow bent as a curve | **≥18 frames** (f1116–1134) | – | **1-frame take** at f1134→1135 (half-lid → ring eyes plus sweat) |
| V2 dumbbell (`RC/seq/V2_dumbbell_f1262-1291.jpg`) | – | lowering **≈8 frames** (f1278–1286) at about constant speed (energy flat at 2.5–4.5 per frame, no ease) | 10 frames overhead (f1268–1278) | no overshoot | 1-frame swap at f1279 (gritted teeth → frown) |

* [M/V] Expression change rate:
  * REF-03 walk: 8 face changes in 24 frames (≈10 per second while acting).
  * REF-04 walker: brow and eye redraws every 2–6 frames.
  * V2 bridge walk: 0 in 24 frames.

### 5.3 Interaction [V]

* References:
  * Arm around a colleague while walking (REF-03 f195: the boss's arm passes behind the worker).
  * Grabbing a collar (REF-02 6 s).
  * Handing over a box (REF-03 14–15 s).
  * Toasting with mugs (REF-02 f690).
  * Leaning on a cane, carrying a lantern, holding up a newspaper (REF-05 31–33 s).
* V2: holds props (briefcase, broom, dumbbell, book) but has almost no character-to-character contact.

### 5.4 Rig type [I]

| Evidence | Points to |
|---|---|
| Limb curvature changes continuously and there is no fixed pivot (REF-03 legs, REF-05 arm and knees) | **bendy-stroke limbs**: rubber-hose / spline bones or mesh deform. **Not** rigid cut-out segments. Confidence high. |
| Head squash and stretch of ±9 % in anti-phase w/h during the walk (REF-04 track) | **mesh or scale deformation** on the head layer. Confidence medium: the hair cap could move instead. |
| Facial features change in a single frame with no in-betweens (REF-05 f1135; REF-04) | **swap / replacement drawings** (puppet face rig). Confidence high. |
| Torso graphics (tie, badge, buttons) stay undistorted while the body leans | rigid torso art layer. Confidence medium. |
| Head-y changes every frame (REF-04 track) and legs change every frame (REF-03) | **animated on ones** (interpolated), not frame-by-frame drawings on twos. Confidence medium-high. |

---

## 6. Staging

* **Placement** [V]
  * Characters stand inside 3D sets at mid-ground and are often framed waist-up by foreground set pieces: desks (REF-03), rail (REF-05), jar (REF-04), counter (REF-02 kitchen).
  * Background extras are scaled down with perspective, for example HW 104–125 px against 194–263 px foreground (REF-02 f690/f720, REF-04 f1230).
* **Views**: see 3.3. Front ≈ 78 %, 3/4 ≈ 19 % for the references, against 86 % front for V2.
* **Ground contact and shadows**
  * [V] REF-02 deck (`RC/annotated/REF-02_f00690_cast_shadows.jpg`): **projected silhouette shadows of every leg and body** fall diagonally across the planks, matching the low sun.
  * [V] REF-03 shows dust puffs at footfalls. REF-04 shows soft shadows under robes.
  * [M] V2 (`RC/annotated/V2_f00545_walk_stride_shadow.jpg`): **one ellipse about 0.7–0.9 HW wide centred under the hips, travelling with them at about 11 px per frame**. At maximum stride the front foot sits about 0.43 leg length ahead of the hips with **no shadow under it**.
* **Object interaction** [V]: props are held in the hand with an elbow bend (REF-02 mug, REF-05 cane, REF-04 lantern).
* **Occlusion and depth** [V]
  * References use foreground occluders (desks, chair backs, jail bars REF-04 37–40 s, rail), depth-of-field blur on characters (REF-03 0–2 s, REF-02 f390), overlapping characters, and the lighter far limb.
  * V2 also has occlusion (railing, corn, counter) and depth of field, but no overlap between characters and no limb depth cue.

---

## 7. Verdicts on the review claims

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | Characters still resemble simple stick figures | **Partly** | Both groups use stick-stroke limbs and bean torsos. Proportions match: 3.32 vs 3.15 heads; head/TH 0.30 vs 0.32; outline 0.060 vs 0.062 HW. The "stick figure" impression comes from straight, uniform, untinted limbs, bare heads and plain costumes, not from the figure type (`RC/sheets/bodies_ref_vs_v2.jpg`). |
| 2 | Proportions and silhouettes too simple | **Partly** | Proportions are not too simple, but V2 varies build less: torso 0.73–1.07 HW vs 0.50–1.15. The lead boy is 2.8 heads vs the reference median 3.3. Silhouettes: headwear on 65 % of references vs 14 % of V2; the references add props and akimbo arms. Silhouette solidity is inconclusive (n=4/2). |
| 3 | Limbs lack structure and dimensionality | **Confirmed in kind, not in thickness** | V2 legs are 0.054 HW vs 0.064 (15 % thinner). V2 limbs are straight with angular joints, while reference limbs bend as curves (`RC/seq/REF-03_walk_legs_f184-197.jpg`). References tint the far leg (L ≈ 77 vs 33) and give shoes a direction. |
| 4 | Clothing, hair and faces lack detail | **Clothing and hair confirmed; faces partly** | Torso edge density 0.038 vs 0.062. Reference costumes carry 3–6 graphic details each. Hair: flat masses vs strand-lined masses. Faces share a vocabulary (rings, half-lids, teeth grids), but V2 lacks moustaches, blush, colour-shift FX and frequent swaps, and its shock eyes are oversized (0.30 vs 0.24 HW). |
| 5 | Environment integration is weak | **Partly** | V2 has occlusion and depth of field. Missing: silhouette cast shadows, scene-matched face light direction (V2 face gradient −67° to +27°, unrelated to the set), scene tint, character overlap and contact FX. |
| 6 | Walking shadow patches don't follow both feet | **Confirmed** | One blob centred under the hips that moves with the body (about 11 px per frame) while the planted foot stays near x ≈ 606–621; the front foot is unshadowed at stride, and the planted foot slides about 0.09 HW (`RC/annotated/V2_f00545_walk_stride_shadow.jpg`). References project per-leg shadows (`RC/annotated/REF-02_f00690_cast_shadows.jpg`). |
| 7 | References have richer silhouettes, clothing, expressions and poses | **Confirmed** for clothing, poses and silhouettes; **partly** for expressions | Poses: akimbo, crouch, lean, prop handling, physical contact. Expressions: same vocabulary, but references swap about 10 times per second while acting vs 0 in a V2 walk shot. |

---

## 8. Design principles for StoryVerse

These are recurring principles across REF-01..05, not any one creator's designs.

### 8.1 Numeric targets

| Parameter | Target range | Basis |
|---|---|---|
| Heads tall (skull top → sole) | **3.1–3.6** for adults; 2.8–3.0 only for a child or lead "cute" role; up to 4.0 for a tall or lanky role | References 3.32 (3.20–3.47) |
| Head / total height | 0.28–0.33 | References 0.30 |
| Head shape | circle, H/W 0.95–1.05, inside the ink | both |
| Torso (bean) width | **0.65–0.95 HW**. Vary across the cast: thin 0.5, stout 1.15. Keep at least 3 distinct builds per cast. | References 0.79 (0.68–0.90) |
| Torso height | 0.9–1.05 HW (robes and coats may run to 2.0–2.2 HW) | References 0.96 |
| Leg length (crotch → sole) | **0.37–0.42 TH** | References 0.39 |
| Leg stroke | **0.060–0.075 HW** (V2 is 0.054 now) | References 0.064 |
| Arm stroke | 0.06–0.08 HW | References 0.068 |
| Head outline | **0.045–0.075 HW**, scaled with the character, not fixed screen px. That is about 10–16 px at 1080 width for HW ≈ 220 px. | References 0.060 |
| Far-side limbs | 35–45 grey levels lighter than the near limb (about 15–25 % L*) | REF-03 measured |
| Neutral eyes | dots 0.10 W x 0.14 H HW; half-lid 0.16–0.20 W | §3.1 |
| Shock ring eyes | **0.22–0.25 HW** (V2 0.30 is too big) | §3.1 |
| Brows | 0.16–0.20 HW long, 0.05–0.08 thick | §3.1 |
| Grin / laugh width | 0.35–0.49 HW; small mouth 0.10–0.14 | §3.1 |
| Face shading | L* spread **7–11** (V2 is 16), gradient pointing toward the scene key light | §3.3 |
| Costume detail | ≥ 3 graphic details per costume (collar or lapel, tie or scarf, buttons or badge, belt or buckle, pocket, trim). Edge density target 0.05–0.08. | §4 |
| Palette per character | 1 base + 1–2 accents + 1 metallic or neutral detail + ink | §4 |
| Headwear / hair accessory | on 50–65 % of the cast; 0.6–1.1 HW tall | §2.3 |
| Hair | a mass overhanging the outline, plus 2–6 strand or highlight lines | §3.3 |
| Walk | step ≈ 14–17 frames at 30 fps; head bob 0.06–0.09 HW peak-to-peak; forward lean 10–20° when hurrying; head squash and stretch ±5–9 % on contacts | §5.1 |
| Gestures | move 3–6 frames, then hold 12–20 frames; ease the end of the move. Takes are 1-frame expression swaps plus FX (sweat drop, steam, colour shift). | §5.2 |
| Expression swaps | at least one every 0.3–1.0 s while a character is acting | §5.2 |
| Views | front ≈ 75–80 %, 3/4 ≈ 15–20 % (features offset about 0.1–0.15 HW toward the turn), occasional back or turned-away views | §3.3 |
| Ground contact | **per-foot contact shadows, or a true projected silhouette shadow from the scene light**; optional dust puff on footfalls | §6 |

### 8.2 Construction recommendation [I]

* Keep the 2D card-in-3D approach: it is what the references most likely do.
* Upgrade the puppet:
  * Spline or bendy limbs with tapered strokes and a far-side tint.
  * Swap-face sets with more mouth and brow states.
  * A layered costume art pass.
  * A hair mass with strand lines.
  * Head squash and stretch.
* Let the card take scene lighting: key-light-oriented gradient, scene tint, and a silhouette shadow cast from the card instead of a fixed ellipse.

### 8.3 Things to avoid copying

These are identity elements of the reference creators. Design original equivalents instead.

* **REF-01:**
  * the brown side-parted hair cap on a skin-tone head with a long blue shirt;
  * the dark stage with a bare bulb and concentric-ring floor (hypnosis motif);
  * glowing blue hypnotised eyes.
* **REF-02:**
  * the chef with a tall toque and apron as a recurring hero;
  * the feathered tricorne captain with curled moustache;
  * the blue polka-dot bandana pirate with eyepatch and earring;
  * the orange-sail ship with the dog skull Jolly Roger.
* **REF-03:**
  * the grey slicked-hair boss in a navy suit and red tie with a permanent closed-eye teeth-grid grin;
  * the black swoop-hair worker in a light-blue shirt with lanyard;
  * the "Career Development Room" set dressing.
* **REF-04:**
  * the court robes with the white "X" cross collar and orange sash;
  * the emperor hat with dangling beads and the scale-armour guard helmets;
  * the dragon-jar prop.
* **REF-05:**
  * the blue-white striped railroad cap with teal vest, suspenders and red polka neckerchief;
  * the bowler, mustard vest, watch chain and cane;
  * the purple anger face with white steam puffs.
* **Shared house-style markers to vary rather than clone:**
  * pure-white disc heads with no nose and the specific rectangular teeth-grid mouth;
  * identical stroke weight on every element.
  * Pick our own skin tones, a mouth construction (for example, a rounded tooth band), and a signature accessory language.

---

## 9. Files, scripts, limitations

* **Scripts** (`RC/scripts/`):

  | Script | Purpose |
  |---|---|
  | `overview_sheets.py` | 1-fps sheets |
  | `extract_frames.py` | exact-frame PNGs plus grids |
  | `crop_grid.py`, `tile_grids.py`, `tile_h.py` | reading aids |
  | `measure_chars.py` | geometry |
  | `detail_metrics.py` | shading and detail |
  | `aggregate.py` | CSV and statistics |
  | `motion_strip.py` | consecutive-frame strips plus motion energy |
  | `track_head.py` | head bob and squash tracking |
  | `track_feet.py` | foot and shadow tracking on a ground strip |
  | `contact_sheets.py` | comparison sheets |
  | `annotate.py` | annotated frames |

  Python: `C:\StoryVerse\_research\skills\reverse-video-repo\.venv\Scripts\python.exe` with numpy, Pillow, OpenCV and scipy. All processing ran sequentially, one frame in memory at a time.
* **Limitations:**
  * The landmarks (seeds, sole line, torso box) are read by hand from grids (±5 px).
  * REF-03 has only 2 full measurements and REF-01's dark scenes defeat the outline and silhouette methods.
  * Silhouette metrics are underpowered.
  * The view counts are visual estimates on 1-fps samples.
  * Reference walk stride could not be measured because of tracking cameras and occlusion.
  * V1 was not measured: V2 supersedes it.
