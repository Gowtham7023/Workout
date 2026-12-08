# Reference Kit Analysis (Phase 9H): modular 2D cartoon character kit

Scope: we studied a promotional video (`05_reference_video.mp4`, 1080x1920, 30 fps, 24.8 s, 744 frames) and the user's preferred base image (`01_primary_base_reference.png`). The goal is to record **visual principles and numbers** for our own modular character system. No artwork was traced, vectorised or exported. Only the measurements below (proportions, colour samples and timings) leave the source material.

All paths are relative to this folder:
`C:\StoryVerse\_research\experiments\modular-character-system-01\analysis\reference_kit\`

Frame naming: `nNNN` is the zero-based video frame index (t = NNN/30 s). `frames_every5/nNNN.jpg` holds every 5th frame. Per-frame extractions for 0–129, 129–300, 300–360 and 585–655 were kept in the session scratchpad and are referenced through the sheets built from them.

Evidence tags: **[M]** measured by script, **[V]** visual reading of the named frame or sheet, **[I]** inference.

---

## 0. Key numbers (blank base, front, n020)

Units: HW = outer head width, including the outline (366 px at n020). TOT = total height from head top to sole (939 px).

| Quantity | Value | Evidence |
|---|---|---|
| TOT | **2.57 HW** | [M] `metrics/reference_kit_metrics.json` |
| Head height / TOT | **0.339**: about 1/3 head, 1/3 torso, 1/3 legs | [M] `annotated/n020_measurements.png` |
| Head W : H (outer) | **1.00 : 0.87**. The head is wider than tall. The 01 image gives 1.00 : 0.83 (`measure/ref01_annotated.png`) | [M] |
| Widest row | 0.39–0.45 of head height from the top, so the head is slightly top-heavy | [M] `measure/n020_raw.json` row_profile |
| Torso (visible) / TOT | 0.340. Max fill width **0.79 HW**, at 74 % of torso height | [M] |
| Legs / TOT | 0.321. Stroke **0.046 HW** (0.018 TOT) | [M] |
| Arms | Stroke **0.046 HW**. Length 0.31 TOT. Hands end at the torso-bottom line | [M] |
| Outline | **Weighted**: 0.014–0.025 HW on the lit (upper-left) side, 0.06–0.086 HW on the shadow (right / lower-right) side. Colour ≈ #29191F | [M] |
| Head fill | #FFFFFF, with a soft grey crescent (#CBC7CD) on the lower right | [M] |
| Torso fill | #CBCFDA flat on the left half, ramping to #9095A8 at the right edge, with a #DCE0E9 rim highlight on the left edge | [M] |

---

## 1. Shot list and contact sheets

* Contact sheets (every 5th frame, labelled with frame number and time):
  * `sheets/contact_1_n000-n245.jpg`
  * `sheets/contact_2_n250-n495.jpg`
  * `sheets/contact_3_n500-n735.jpg`
* Full shot list with evidence paths: `shot_list.csv`.
* Detail sheets:
  * Every-frame or every-2-frame strips: `sheets/heads_n129-n228_every2.jpg`, `sheets/heads_n229-n300_every2.jpg`, `sheets/face_options_n134-n151_every1.jpg`, `sheets/turn_n280-n300_every1.jpg`, `sheets/seq_bodyswap_n119-n129_and_slide.jpg`, `sheets/anim_scene_n596-n655_every2.jpg`.
  * Option sheets: `sheets/hair_options_n153-n163.jpg`, `sheets/beard_options_n165-n179.jpg`, `sheets/hat_options_n181-n191.jpg`, `sheets/outfit_options_n197-n207.jpg`.

| Time | Frames | Content |
|---|---|---|
| 0.00–1.87 s | n000–n055 | Blank base alone, front, idle bob |
| 1.87–3.50 s | n056–n105 | Base slides left. Black "?" silhouette of the target pops in |
| 3.53–3.63 s | n106–n109 | Flash, "GO!", checklist UI with timer |
| 3.67–4.37 s | n110–n131 | **BODY**: thin, standard and wide body swaps |
| 4.40–5.03 s | n132–n151 | **FACE**: 7 faces cycle, landing on smug |
| 5.07–5.47 s | n152–n164 | **HAIR**: 5 styles |
| 5.50–5.97 s | n165–n179 | **BEARD**: 4 beards, plus eye patch |
| 6.00–6.43 s | n180–n193 | **HAT**: 5 hats |
| 6.50–7.50 s | n195–n225 | **OUTFIT**: 5 outfits |
| 7.60–9.23 s | n228–n277 | Done: expression swaps on the finished pirate |
| 9.23–10.0 s | n277–n300 | Turnaround by hard swaps (front, side, back, 3/4) |
| 10.0–11.6 s | n300–n349 | **Four-angle lineup**: FRONT / 3/4 / SIDE / BACK |
| 11.7–13.9 s | n350–n417 | Grid of premade combinations |
| 14.0–14.9 s | n420–n447 | Outfits counter |
| 15.0–16.5 s | n450–n494 | Hairstyles counter |
| 16.5–18.7 s | n495–n562 | Premade characters lineup |
| 18.8–21.8 s | n565–n654 | Prompt, then animated ship-deck scene with 2 characters |
| 21.8–24.8 s | n655–n744 | End card and lineup, fading to the blank base |

---

## 2. Blank base measurements

Sources:
* Frame `frames_every5/n020.jpg`, script `scripts/measure_base.py`.
* Annotated outputs: `measure/n020_annotated.png` (segmentation, ellipse fit, rays) and `annotated/n020_measurements.png` (spec overlay).
* Cross-check on the user's image: `measure/ref01_annotated.png`.
* Frames n000, n040, n125 and n135 were also run (`measure/*_raw.json`).

### 2.1 Head [M]

* **Size.** Outer 366 x 318 px = **1.00 x 0.869 HW**. Fill (inside the ink) = 0.929 x 0.803 HW.
  * The 01 image gives 1.00 x 0.83.
  * Use **H/W = 0.85 ± 0.02**.
* **Not a circle.** The fitted ellipse on the fill has axes 340 (horizontal) x 292 (vertical): a wide ellipse. The irregularity on top of that ellipse is about ±2 % HW (`measure/n020_raw.json`, `ellipse_deviation_by_angle_HW`). Angles are measured from the centre: 0° = screen right, 90° = down.

  | Type | Angle | Deviation | Location |
  |---|---|---|---|
  | Bump | 335–350° | +0.021 HW | upper-right "cheek/temple" |
  | Bump | 105–125° | +0.016 HW | lower-left jaw |
  | Bump | 200–240° | +0.013 HW | upper-left |
  | Flat spot | 285–300° | −0.020 HW | crown, slightly right of top |
  | Flat spot | 155–175° | −0.019 HW | left side just below the middle |
  | Flat spot | 20–55° | −0.008 HW | lower right |

  * Reading: a soft "potato" or rounded-trapezoid head. The top is a little flattened and broad, the widest band sits above the middle, and the jaw tapers more on the right than on the left.
  * Fourier description of the fill radius (`measure/n020_head_contour.json`): r0 = 0.428 HW, a2 = +0.078 (wide), b1 = −0.05 (top fuller than bottom), a3/b3 ≈ ±0.02 (the irregularity). RMS residual 0.002 HW.
* **Head over torso.** The head is drawn in front of the torso. Its bottom outline (≈0.05 HW thick) overlaps the torso top. There is **no neck and no gap**: the torso top is hidden behind the head (`crops/n020_torso.png`).

### 2.2 Torso [M]

* **Shape.** A bell or gumdrop: narrow under the head, widening steadily, rounded bottom corners, nearly flat bottom (`crops/n020_torso.png`).
* **Fill width by v** (v = 0 at the head bottom, 1 at the fill bottom):

  | v | 0.00 | 0.11 | 0.27 | 0.43 | 0.58 | 0.74 | 0.85 | 0.90 | 0.96 |
  |---|---|---|---|---|---|---|---|---|---|
  | Fill width (HW) | 0.52 | 0.62 | 0.68 | 0.73 | 0.77 | **0.79** | 0.75 | 0.71 | 0.60 |

* **Sides.** Convex. Each side flares about 10° from vertical at the top and is vertical at about v = 0.74.
* **Bottom corners.** Radius ≈ 0.17–0.20 HW. The flat bottom segment is ≈ 0.30 HW long.
* **Height.** Visible torso = 0.87 HW = 0.340 TOT (head bottom to outer bottom).
* **Outline.** Left 0.016 HW, right 0.041 HW, bottom 0.049 HW: the same weighting as on the head.

### 2.3 Limbs, hands and feet [M]

Data from outline-run tables (see `scripts/measure_base.py` output).

* **Arms**
  * Single ink strokes, **0.046 HW** wide, with round caps.
  * They start under the head at the torso's top corners (about ±0.28 HW, y = 0.84 HW).
  * Each arm bows outward like a parenthesis: it reaches ±0.50 HW at y ≈ 1.4–1.5 HW, then curves slightly back in to the hand.
  * A 4–8 px **gap of background** separates arm and torso from y ≈ 1.0 HW downward (`crops/n020_torso.png`).
  * Length ≈ 0.31 TOT.
* **Hands.** Filled ink ovals 0.128 x 0.115 HW, centred at (±0.48, 1.656) HW, which is level with the torso's bottom corners.
* **Legs**
  * Ink strokes **0.046 HW** wide (17 px; 15–20 px along the length).
  * Length 0.32 TOT. They start just inside the torso bottom.
  * Slight splay: centre spacing is 0.23 HW at the hip and 0.33 HW at the ankle.
* **Feet**
  * Ink wedges pointing **outward**, angled about 25° downward. Length 0.12 HW, thickness 0.055 HW (`crops/n020_feet_x4.png`).
  * There are no separate shoe shapes.
* **Line caps.** Rounded on arms and legs. The foot is a tapered wedge.

### 2.4 Outline [M]

* **Colour.** One ink colour for everything: head (39,26,35), torso (41,26,33), limbs (41,26,33). Use **#29191F** (dark plum-brown, not black). Facial features are the same ink, (36,25,29).
* **Thickness by angle** on the head (`measure/n020_raw.json`, `outline_thickness_by_angle_px`):

  | Angle | Thickness |
  |---|---|
  | 0–50° (right and lower right) | 22–31 px = 0.06–0.086 HW |
  | 150–300° (left and top) | 5–9 px = 0.014–0.025 HW |
  | 330–355° (upper right) | 13–21 px |

* **Model:** t(θ) ≈ 0.019 + 0.064 · max(0, cos(θ − 25°)) HW. This is a "shadow-weighted" outline that agrees with the light coming from the upper left.

### 2.5 Body variants [M]

Frames `crops/n122_thin_body_frame.jpg` and `crops/n125_wide_body_frame.jpg`. All values are relative to the standard base.

| Variant | Head width | Head H/W | Torso max width | Height |
|---|---|---|---|---|
| Thin | 0.86x | 0.93 (rounder) | 0.49 HW of the standard head (0.57 of its own HW) | 0.98x |
| Wide | 1.07x | 0.81 (flatter) | 1.04 HW (0.97 of its own HW) | 1.02x |

The head width scales with body build, while head height stays almost constant.

---

## 3. Shading and lighting

Script: `scripts/sample_colors.py`. Data: `measure/n020_colors.json`, `measure/n020_head_shade_band.json`, `measure/n280_pirate_colors.json`.

* **Head [M]**
  * Pure #FFFFFF over about 80 % of the area.
  * A soft grey **crescent** sits on the right and bottom:

    | Position | Crescent width |
    |---|---|
    | 0–15° | 0.165 HW |
    | 90° (bottom) | 0.117 HW |
    | 135° and 305° | 0 |

  * It equals the head shape minus a copy shifted by (−0.165, −0.117) HW, so the light comes from the upper left at about 35° above horizontal.
  * The ramp runs 255 → 204 over about 0.12 HW, then stays flat at **#CBC7CD** (203,199,205), a slightly warm grey, up to the ink.
  * There is no separate rim light. The thick ink on that side acts as the occlusion.
* **Torso [M]**
  * Flat **#CBCFDA** for u = 0.05–0.45 (u = 0 left fill edge, 1 right fill edge).
  * Linear ramp to **#9095A8** at u = 1.
  * A thin **#DCE0E9** highlight strip on the left edge (u < 0.04) and along the left side.
  * There is no vertical gradient.
* **Clothing [M/V]** (`crops/n280_pirate_front_overview.png`). Same rule: lit on the left, a horizontal ramp to shade on the right, and a light rim strip on the left.

  | Item | Lit | Mid | Shade |
  |---|---|---|---|
  | Red coat | #97393D | #8A2D35 | #742633 |
  | Coat hem band | #4F2929 | #7A2D33 | — |

  * Trims and buttons are gold (#D5B03D buckle).
  * Belt is #444049 with a lighter top edge.
* **Hair and beard [M/V]**
  * Curls hair is #413632 with lighter curl rings #8A7C7B.
  * Beard ramps left to right, #58453F → #3F2D23.
* **Hats [V].** The pirate hat crown runs #6C5962 (left) to #4F3A41 (right), with **white specular arc streaks** #E9DCE3 on the upper left of the crown and a gold edge stripe on the brim (`sheets/hat_options_n181-n191.jpg`). Glossy items get 1–2 white arcs. Fabric items (chef hat) get soft grey folds.
* **Ground [M]**
  * There is **no dark contact shadow**.
  * A soft warm glow ellipse (core about (97,93,84) over the navy) is centred about 0.05 TOT above the sole, behind the feet.
  * The core is ≈ 0.7 HW wide, the soft extent ≈ 1.6 HW, aspect ≈ 5:1 (n020 rows 1500–1540).
* **Background [M].** Navy vertical gradient, #2E3977 (upper middle) to #1E2144 (bottom), with a faint perspective floor grid and small stars.

---

## 4. Face

Script: `scripts/measure_face.py`, outputs `measure/n020_face.json` and `measure/n020_face.png`. Zooms: `crops/n020_eyes_brows_x4.png`, `crops/n020_mouth_x6.png`.

Positions are in HW from the body axis, with y from the head top. Head height = 0.869 HW.

* **Eyes [M]** (neutral, half-lid)
  * Centres at (−0.167, 0.324) and (+0.183, 0.324). Spacing **0.35 HW**. Eye line at **0.37 of head height**, above the middle.
  * Each eye has a **lid bar** and a **pupil**:
    * Lid bar: 0.18 HW wide, 0.016 HW thick at the tapered ends, with a slightly domed top (+0.011).
    * Pupil: a half-ellipse hanging below the lid, 0.093 HW wide and 0.057 HW deep, narrowing to a rounded point.
  * Total eye height 0.085 HW.
* **Brows [M]**
  * Tapered lenses, 0.167 HW long, max thickness 0.046 HW.
  * Screen-left brow centre y = 0.198. Screen-right brow raised to y = 0.163 and tilted, which gives the skeptical asymmetry.
  * Brow-to-lid gap is 0.063 HW (left) and 0.10 HW (right).
* **Mouth [M].** A small lens 0.109 x 0.030 HW at (0.008, 0.553): **0.64 of head height**. Flat bottom, convex top.
* **Nose [V].** None.
* **Face-plate placement [M].** The features occupy y = 0.16–0.57 HW. They sit in the upper-middle of a wide head, leaving a big empty lower face (chin area of about 0.3 HW).

### 4.1 Expression catalogue [V]

Sources: `sheets/face_options_n134-n151_every1.jpg` and `sheets/heads_n229-n300_every2.jpg`.

| # | Expression | Frames | Construction notes |
|---|---|---|---|
| 1 | Neutral / skeptical half-lid | n000–n135 | As measured above |
| 2 | Sly toothy grin | n136 | Narrow half-lids, brows slanted down to the centre, very wide grin (~0.75 HW) with vertical tooth lines |
| 3 | X-squint laugh, angry | n137–138 | ">" "<" eyes, red anger crosses, huge open mouth with teeth rows and pink tongue, white steam puffs at the sides |
| 4 | Dollar eyes | n139 | Round white eyes with green $, toothy grin, coins flying |
| 5 | Heart eyes | n140 | Pink hearts, pink blush ovals, open smile with tongue, drool drop, floating hearts |
| 6 | Wink | n141–142 | One closed lid stroke plus brow, one round ring eye with a dot pupil, small smirk; head tilted about +9° |
| 7 | Shocked | n143 | Tall oval eyes with highlights, raised brows, tall open oval mouth with tongue; head **stretched vertically** (H/W 1.16) |
| 8 | Cool shades | n144 | Black pixel sunglasses band, smirk |
| 9 | Smug (default after the face pick) | n145+ | Closed eyes as downward-bowed arcs under flat brows; long asymmetric smirk rising to the right with an end tick; separate short chin/lip arc below; head tilted −5 to −11°; sparkle stars |
| 10 | Shark-tooth grin | n241–253, n269–275 | Wide mouth filled with triangular teeth |
| 11 | Blush surprise | n255–267 | Round eyes with highlights, pink cheek ovals, small "o" mouth |
| 12 | Laugh (premade captain) | n630 | Squeezed "><" eyes, big open mouth with tongue, sweat drops, "AH AH" text |

* Expressions come with a **head pose change**: tilt (n141 +9°, n147 −6.5°, n165 −11°; ellipse angles in this report's measurement step) and squash/stretch (n143).
* Expressions also add **extras**: blush, sweat, sparkles, anger marks, steam, coins, hearts.

---

## 5. Hair, beard, hats, outfits, accessories

### 5.1 Hair [V]

Sources: `sheets/hair_options_n153-n163.jpg`, `03_video_evidence_sheet.jpg` (n453–n471), `crops/n153_curls_texture_x2.png`, `crops/n155_short_swept.png`.

* **Large curls**
  * A big mass behind the head, ≈ 1.5 HW wide, reaching shoulder level on both sides.
  * The silhouette edge is **scalloped**: one bump per curl.
  * Each bump carries a light open "C" ring (open at the bottom). Ring diameter is ~0.10–0.12 HW and its stroke ~0.012 HW. The rings sit ~0.04 HW inside the edge.
  * Fill is dark warm brown, lighter at the top.
  * The front hairline crosses the top of the head.
* **Compact curls.** The same idea at a smaller scale: a 1-curl-deep ring hugging the head top and sides, ending in curl clusters at ear level.
* **Short swept**
  * A dark cap over the top ~35 % of the head, overlapping the head outline with its own ink.
  * One white curved highlight streak on the upper left, plus 1–2 dark strand lines.
  * The hairline edge is a smooth arc.
* **Long layered**
  * Brown, wrapping the head.
  * Jagged saw-tooth ends at chest level, in front of the torso but behind the head.
  * Lighter strand strokes.
* **Mohawk.** A magenta spiky crest on a dark shaved cap.
* **Comb-over / balding.** Grey side patches plus a few strand lines on top.
* **Layering.** All hair masses go **behind** the head silhouette, except the fringe or cap part that overlaps the crown. Long hair and beards go **in front of** the torso. The outline is the same weighted ink.

### 5.2 Beards [V]

Source: `sheets/beard_options_n165-n179.jpg`.

* A beard is a shape hanging from the jaw that covers the lower ~35 % of the head and spills over the torso top.
* Its top edge is a smile-like curve just under the mouth, so the mouth stays visible.
* Bottom edge styles: a **saw-tooth** of 6–8 points, a single point, or a flat block.
* Interior texture is short tick or "v" marks, clustered.
* Colour variants: white with grey ticks, brown with dark ticks, and a braided version with gold beads.
* The beard is shaded left to right like everything else.

### 5.3 Hats [V]

Source: `sheets/hat_options_n181-n191.jpg`.

* Hats sit on the crown, roughly 0.25 HW down from the top. They are often tilted to follow the head tilt.
* Hats are wider than the head:
  * Pirate brim ≈ 1.5 HW, tilted ~10°.
  * Chef toque ≈ 1.1 HW wide x 0.7 HW tall.
  * Crown ≈ 0.95 HW.
* Hats carry the strongest gloss (white arcs) and metallic gold trims.

### 5.4 Outfits [V]

Sources: `sheets/outfit_options_n197-n207.jpg`, `crops/n280_pirate_front_overview.png`.

* An outfit **is the torso shape recoloured**: same bell silhouette, same left-lit ramp, same rim highlight.
* Detail is drawn on top: lapels, collar V with white shirt, buttons, belt with buckle, sash or strap, pockets, patterns (florals, lamellar armour rows).
* Long garments extend the silhouette below the torso bottom, flaring slightly. The coat or robe hem sits at mid-shin (+0.35–0.5 HW).
* Accessories include the eye patch, a white oval patch with tan straps that is applied over the eye (n177).

### 5.5 Angles: front, 3/4, side, back

Sources: `crops/n340_front_34.png`, `crops/n340_side_back.png`, `annotated/n340_four_angles_widths.png`, `sheets/turn_n280-n300_every1.jpg`.

| | Front | 3/4 | Side | Back |
|---|---|---|---|---|
| Hip width vs front [M] | 1.00 | **0.92** | **0.68** | **0.96** |
| Head silhouette [V] | Wide blob | Same blob | Same blob; no nose bump; face drawn at the leading edge | Same blob |
| Face [V] | Centred | Features slide ~0.05–0.1 HW toward the facing side; far eye nearer the rim | Closed eye, eye patch and smirk pushed to the front edge (≈ +0.36 HW from centre); beard hangs from the front-lower jaw and juts forward | No features; the hair mass covers the upper 2/3 of the head and a white nape crescent shows below it |
| Hair [V] | Curls frame both sides | Curls mostly on the far side | Curls bunch at the back of the head | Curls form a full scalloped dome |
| Hat [V] | Brim tilted | Brim tilted | Crown flatter, brim a thin line | Brim curves down at both sides |
| Body detail [V] | Symmetric buttons and buckle | Buttons and buckle shift toward the facing side | One arm hangs over the middle of the torso, hand at belt level | Back seam, strap and belt only |
| Arms and legs [V] | Arms either side, feet out | Both arms visible | Two legs close together, feet point the facing way | Arms at the sides behind, feet out |

* The turnaround uses **hard swaps with no tween**: front n280–287 → side n288–293 → back n294–298 → 3/4 n299–300 (`sheets/turn_n280-n300_every1.jpg`).

---

## 6. Motion

* **Idle bob [M]** (`measure/track_n000-n129.csv`)
  * The whole figure translates vertically, sinusoidally: 16 px peak-to-peak (**0.017 TOT**), period ≈ 37–38 frames (**1.25 s**).
  * Height stays constant within 0.6 %, so there is no squash in the idle.
* **Slide-in [M].** n056–n070: the base moves left about 230 px with ease-out and overshoot (x 66 → 117 → 109).
* **Option swaps [M/V].** Body, face, hair, beard, hat and outfit options replace each other on **every 1–2 frames** ("slot machine"), each with a small scale pop.
  * Example: the n125 wide body has head fill 366 vs 340 in the frame before.
  * Each stage lasts 0.4–0.7 s.
* **Expression swaps.**
  * On the finished pirate: every ~0.4–0.5 s (n241, n255, n269).
  * In the animated scene: about every 12 frames (diff spikes at n623, n635, n647; `sheets/anim_scene_n596-n655_every2.jpg`).
  * The second character sways continuously.
* **Blinks.** None were observed.
* **Turnaround.** Hard cuts held 5–7 frames each.

---

## 7. Comparison with our R1/R2 cast and the Ricks-Clips reference study

Sources:
* `..\..\..\character-test-01\sheets\R1_preview\R1_cast.png`
* `..\..\..\character-test-01\sheets\R2_preview\R2_cast.png`
* `..\..\..\character-test-01\sheets\R2_preview\hair_views_1.png`
* `..\..\..\character-test-01\REFERENCE_CHARACTER_ANALYSIS.md`, §2–4

| Aspect | Kit (this video) | Ricks-Clips references (Phase 9A) | Our R1/R2 |
|---|---|---|---|
| Head shape | **Wide, irregular blob**, H/W 0.85 | Circle, H/W 1.00 | Perfect circle, H/W 1.00 |
| Head / TOT | **0.34** (2.95 heads tall) | 0.30 (3.3 heads) | 0.28–0.36 (2.8–4.0) |
| Torso | Bell, max 0.79 HW at 74 % height, flat bottom; **pale grey blank** | Bean, 0.79 HW (0.50–1.15) | Bean/egg, strongly saturated colour from the start |
| Neck | Head overlaps the torso; no neck | Same | Same |
| Outline | **Weighted** 0.014–0.086 HW (thin upper left, thick lower right); plum-brown #29191F | Uniform ~0.060 HW | Uniform and heavy (~0.06 HW), near-black |
| Limbs | Thin 0.046 HW; arms bow outward with a gap from the torso; hands at the torso bottom | Legs 0.064 HW | Legs 0.054 HW; arms start inside the torso silhouette; far leg grey |
| Hands / feet | Small ink ovals 0.13 HW; ink wedge feet pointing outward | Mitts; L-shoes outward | Ball hands ~0.10 HW; separate rounded shoe ovals |
| Head shading | White with a crisp but soft-edged lower-right crescent (0.165 HW) | Soft, L spread 9.4 | Soft radial, pinkish white |
| Body shading | Horizontal left-lit ramp plus rim highlight | Gradient plus specular streak | Radial-ish gradient plus diagonal gloss tick |
| Eyes | Lid bar plus hanging half-ellipse pupil; brows as tapered lenses | Half-lid 0.16–0.20 W | Dot/ring eyes, brows as short bars |
| Mouth | Tiny 0.11 HW lens (neutral); huge grins 0.6–0.75 HW | 0.10–0.49 | Bar mouths 0.15–0.2 |
| Ground | Warm glow ellipse, no shadow | Silhouette shadow | Grey shadow ellipse |
| Hair | Detailed masses (curl rings, strand lines, gloss) | Strand/highlight lines | R2 improved: strand lines, curl hints |

**Concrete gaps to close:**

1. Replace the circle head with the irregular wide head (spec in §8).
2. Weighted, light-direction-dependent outline in plum-brown instead of a uniform near-black stroke.
3. Thinner limbs (0.046 HW instead of 0.054–0.064), bowed arms with a background gap, hands at the torso-bottom line.
4. A 1/3–1/3–1/3 vertical split; our torsos are longer and our heads smaller.
5. Crisp crescent head shading and a horizontal body ramp with a rim highlight.
6. Lid-plus-hanging-pupil eyes, lens brows and the raised-brow asymmetry.
7. Expressions that include head tilt and stretch.

---

## 8. Construction spec for our renderer

Coordinate system:
* Units are HW (outer head width).
* x = 0 on the body axis, +x to screen right.
* y = 0 at the head top, +y down.
* TOT = 2.566 HW.
* The full numbers, 16- and 32-point versions, are in `metrics/reference_kit_metrics.json`.

These are our **measured proportions**. They are meant to drive our own parametric drawing (smooth spline through the points plus our own noise or variation), not to reproduce the creator's artwork.

### 8.1 Head (front)

* Outer contour, 16 points, starting at 0° (screen right) and going clockwise in screen space (down first):

  ```
  ( 0.530,0.436) ( 0.480,0.622) ( 0.358,0.764) ( 0.198,0.842)
  ( 0.030,0.866) (-0.143,0.853) (-0.301,0.767) (-0.410,0.618)
  (-0.470,0.436) (-0.446,0.239) (-0.306,0.100) (-0.146,0.012)
  ( 0.030,0.003) ( 0.191,0.047) ( 0.351,0.115) ( 0.491,0.245)
  ```

* Fill contour, inside the ink, same order:

  ```
  ( 0.466,0.436) ( 0.406,0.592) ( 0.301,0.707) ( 0.172,0.778)
  ( 0.030,0.814) (-0.126,0.812) (-0.280,0.746) (-0.389,0.610)
  (-0.448,0.436) (-0.430,0.246) (-0.305,0.101) (-0.139,0.028)
  ( 0.030,0.028) ( 0.182,0.070) ( 0.331,0.135) ( 0.450,0.262)
  ```

* The outer-minus-fill difference is the weighted ink: t(θ) = 0.019 + 0.064·max(0, cos(θ−25°)) HW.
* Bottom ink is 0.05 HW and overlaps the torso.
* Parametric alternative: r(θ) = 0.428·(1 − 0.067cos θ − 0.051sin θ + 0.078cos2θ + 0.021cos3θ − 0.025sin3θ) HW, about the fill centre (0.0, 0.43).
* Body variants:
  * Thin: scale head width by 0.86 (height ×0.98).
  * Wide: scale head width by 1.07 (height ×0.99).

### 8.2 Torso

* **Front fill polygon**, right side top to bottom then left side bottom to top; to be smoothed:

  ```
  ( 0.27,0.87) ( 0.30,0.91) ( 0.32,0.99) ( 0.35,1.12) ( 0.37,1.24) ( 0.39,1.36) ( 0.39,1.46)
  ( 0.39,1.53) ( 0.36,1.59) ( 0.32,1.64) ( 0.25,1.675) ( 0.10,1.69)
  (-0.10,1.69) (-0.25,1.675) (-0.33,1.64) (-0.37,1.59) (-0.39,1.53) (-0.39,1.46) (-0.38,1.36)
  (-0.36,1.24) (-0.34,1.12) (-0.31,0.99) (-0.28,0.91) (-0.25,0.87)
  ```

  * Extend the top up to y ≈ 0.75 under the head, narrowing to ±0.22.
  * Ink: left 0.016, right 0.041, bottom 0.049 HW.
* **3/4.** Scale x by 0.92, shift details (buttons, buckle, collar V) +0.08 HW toward the facing side. Keep the silhouette symmetric, leaning the max width slightly toward the far side [M width / V detail].
* **Side.** Scale x by 0.68 [M]. Make the front edge straighter and the back edge carry the bell curvature [V]. One arm sits over the torso at x ≈ 0, with the hand at y ≈ 1.45. Legs are 0.08 HW apart, with feet pointing toward the facing side.
* **Back.** Scale x by 0.96 [M]. Remove front details and add back details (seam, strap). Draw arms at the sides behind the torso, with feet outward.

### 8.3 Limbs

* Arms and legs: stroke 0.046 HW, round caps, ink colour.
* Arm centreline, screen-left arm (mirror for the other):
  `(-0.28,0.84) (-0.31,0.90) (-0.38,1.01) (-0.44,1.14) (-0.48,1.28) (-0.50,1.42) (-0.50,1.50) (-0.49,1.58)`
* Hand: oval 0.128 x 0.115 HW at (±0.48, 1.656).
* Legs: from (±0.11, 1.75) to (±0.165, 2.49), slightly splayed. Length 0.32 TOT.
* Foot: outward wedge 0.12 x 0.055 HW, toe 25° down. Sole at y = 2.566.

### 8.4 Face (neutral)

* Eye centres: (−0.17, 0.324) and (+0.18, 0.324).
  * Lid bar 0.18 x 0.016 HW with a 0.011 dome.
  * Pupil: half-ellipse 0.093 wide x 0.057 deep below the lid.
* Brows: lenses 0.167 x 0.046 HW at y 0.198 (left) and 0.163 (right, tilted ~8°).
* Mouth: lens 0.109 x 0.030 HW at (0.01, 0.553).
* No nose.
* 3/4 view: shift all features toward the facing side by about 0.08 HW and compress the far eye by about 15 % [I].
* Side view: features at x ≈ +0.36 HW, with one eye only.

### 8.5 Colours

| Element | Colour |
|---|---|
| Ink | #29191F |
| Head | #FFFFFF, crescent #CBC7CD (offset (−0.165, −0.117) HW, ramp 0.12 HW) |
| Base torso | #CBCFDA → #9095A8 (from u = 0.45 to 1), rim #DCE0E9 (u < 0.04) |
| Clothing rule | Lit = base × 1.12; shade = base × 0.80 at the right edge; plus the left rim strip |
| Gloss | 1–2 white arcs (#E9DCE3) on hats and short hair |
| Ground glow | Warm yellow, alpha about 0.35, ellipse 1.6 x 0.3 HW centred 0.13 HW above the sole |

---

## 9. Creator-identity elements we must NOT copy [V]

Sources: `crops/n410_combo_grid.png`, `crops/n545_premade_lineup.png`, `crops/n630_animated_scene.png`, end card n665–n735.

* **Specific premade characters**
  * The **curly-haired pirate captain**: wide-brim plum hat with skull button and gold trim, eye patch with tan straps, jagged brown beard, red frock coat with diagonal strap and star buckle.
  * The **second pirate captain**: skull tricorn, parrot, hook hand.
  * Pharaoh with striped nemes, Roman legionary with red crest and shield, samurai with kabuto, Chinese emperor in dragon robe, armoured knight with plume, pink cone-hat princess, bicorne officer, crying old artist with beret and white beard, musketeer with feathered hat, dollar-eyed doctor with bill, firefighter "7" helmet with shades and hose.
  * Purple star wizard with staff and monocle, TV/robot box head, "GRRR" wolf, "DOOT" skull, lady with bun.
* **Branding and format**
  * The "BLANK GUY → PIRATE in 10 seconds" challenge format and checklist UI.
  * The "Ricks Clips skill" end card and caption typography.
  * The exact navy-grid backdrop with yellow pills.
* **Signature face designs**
  * The exact smug face (closed arcs plus long smirk with end tick plus chin arc).
  * The shark-tooth grin.
  * The angry X-laugh with steam.
* **Our approach.** Use the principles in this report (proportions, weighted ink, crescent shading, layering rules) and build our own cast, costumes and expression set.

---

## 10. Files

| File | Content |
|---|---|
| `scripts/contact_sheet.py` | Labelled contact sheets |
| `scripts/crop_sheet.py` | Fixed-box crop strips |
| `scripts/measure_base.py` | Segmentation, head/torso/limb rows, outline per angle, ellipse fit |
| `scripts/head_contour.py` | Normalised contour points and Fourier fit |
| `scripts/measure_face.py` | Feature bboxes in HW units |
| `scripts/sample_colors.py` | Shading samples |
| `scripts/track_base.py` | Bbox and head tracking (bob, swaps) |
| `scripts/build_spec.py` | Final metrics JSON and annotated overlay |
| `metrics/reference_kit_metrics.json` | All spec numbers |
| `measure/` | Raw JSON per frame, colour samples, tracking CSV, annotated segmentations |
| `annotated/` | `n020_measurements.png`, `n340_four_angles_widths.png` |
| `crops/`, `sheets/`, `frames_every5/` | Evidence crops and sheets (not assets) |
| `shot_list.csv` | Shot list |

**Limitations**
* The measurements come from a compressed 1080p video, so ratios carry about ±1–2 % error.
* Side, 3/4 and back proportions come from the costumed pirate, measured at the hip including the arms. No blank-base side view exists in the video.
* The eye patch and beard hide part of the face in those views.
* Pixel thresholds are specific to the navy background.
