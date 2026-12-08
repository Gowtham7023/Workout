# Expressions: reference study and gap list (Phase 9H polish)

Sources:
* Zonked promo video `05_reference_video.mp4`. Frames are `nNNN`, the 0-based frame index at 30 fps.
* Ricks Clips `REF-01..05.mp4`. Frames are `fNNN`, the frame index in `references/analysis/REF-0N/frames/`, sampled at 4 fps. Full-resolution frames were re-extracted at t = (NNN-1)/4 + 0.10 s. That offset was checked by image matching (`scripts/match.py`).

Evidence tags: **[M]** measured by script (`scripts/feat.py`, `scripts/thick.py`), **[V]** read visually from the named crop.

Units: **HW** = head width (the white or skin fill, measured on the widest row). x and y are measured from the head's left and top edges, in HW.

Outputs:
* Crops: `crops/expr_*.png` (43 crops, enlarged 2-4x).
* Contact sheets: `sheets/expressions_ref_1.png` and `sheets/expressions_ref_2.png`.
* Side-by-side comparison: `sheets/expressions_compare_ours_vs_ref.png`.

The references are used only to extract principles and measurements. No artwork is to be traced into the kit.

---

## 1. Global findings (apply to every expression)

| Property | Zonked | Ricks Clips | Ours (expressions_50) | Verdict |
|---|---|---|---|---|
| Default open eye | Filled half-ellipse under a flat lid line, **0.20 x 0.09 HW** (n134) [M] | Filled half-disc or dot, 0.17-0.21 x 0.12-0.14 HW (f015, f087) [M] | 0.13 x 0.084 HW [M] | Ours is **~35 % too narrow** |
| Ring ("shock") eye | n/a (uses tall solid ovals) | Ring **0.245-0.257 HW** across. Stroke ≈0.035 HW. Centred pupil dot **0.044-0.075 HW** (f147, f235, f141) [M] | Ring 0.17-0.18 HW, pupil 0.024-0.06 HW [M] | Ours is **30 % too small**, and the pupil is too small in terrified |
| Brow | Tapered bar, **0.18-0.24 HW long**. Stroke 0.044-0.045 HW (n134, n148) [M]. Rotated up to ±25° | Bar 0.18-0.20 x 0.06-0.08 HW (f147, f235, f081) [M] | 0.11 x 0.036 HW, stroke ≈0.035 [M] | Ours is **~45 % too short**. Ours barely rotates |
| Feature line weight | Smile/arc lines 0.033-0.038 HW, mouth-corner ticks 0.015 HW [M] | Similar: arcs 0.034 HW (f095) [M] | Arcs 0.027 HW [M] | Ours is ~20 % thinner and greyer (#413539 vs #261C21) |
| Eye centre spacing | 0.375 HW (n134) | 0.28-0.30 HW | 0.29 HW | OK for the Ricks look |
| Eye centre height | 0.33 HW from the top | 0.31-0.33 HW (under the hair) | 0.42 HW | Ours sits low. That is acceptable, but big expressions need the room above |
| Biggest mouth / HW | Width up to **0.77**, height up to **0.59** (n136, n143) | Width up to 0.48, height up to 0.51 (f147, f059) | Max width **0.25**, max height **0.19** | **The main gap.** Our strongest mouths are 1/2 to 1/3 of the reference size |
| Head squash/stretch | Scream stretches the head to **H/W 1.17** (n143, rest 0.87). Rage squashes it to 0.79 (n137) [M] | Not used on the face | None | Missing |
| Extra marks | Anger veins, steam puffs, sweat, tears, hearts, $ signs, blush hatching, sparkles, stars, "AH AH" text | Sweat drop, double tears, Zzz, impact arcs, shake lines, radial speed burst, steam puffs, face recolour (purple rage) | Sweat drop, small tear, faint blush | Most marks are missing |

**Principle:** the references do not get their intensity from subtle parameter shifts. They swap to a different glyph. Examples: a ring eye becomes a tall oval or `> <`, a line mouth becomes a huge D or a teeth grid, and marks are added. The neutral set is small and calm. The extreme set is **2-3x larger** and changes shape.

---

## 2. Catalogue of expression types

Format: **eyes / brows / mouth / mouth size (W x H in HW) / marks**, followed by examples (crop file stems).

### 2.1 Open laugh (head tilted back)
* Eyes: closed **^ ^** arcs (upward convex). 0.18-0.21 x 0.08-0.09 HW. Stroke 0.034 HW. [M f095, f063]
* Brows: small arcs raised high, about 0.07 HW above the eye arc, or hidden under the hat.
* Mouth: **D-shape**: flat or slightly curved top edge and a deep round bottom. Dark plum interior (#330F1C). Pink tongue (#E06A8A) fills the bottom 30-40 %.
  * Ricks: **0.34-0.36 W x 0.13-0.17 H** (f095). 0.23 x 0.20 (f063, smaller head turn) [M].
  * Zonked: 0.55-0.62 W x 0.25-0.31 H, with a **top teeth band** of separated rectangles (n620 captain, n400) [V].
* Teeth band: about 22-28 % of the mouth height, split into 6-9 teeth by 0.012 HW gaps.
* Marks: tears bursting from the eye corners (two drops per side, 0.06 HW). "AH AH" text around the head. The head is tilted 10-15°.
* Examples: `expr_laugh_open_r02_f095`, `expr_laugh_open_r03_f063`, `expr_laugh_open_zonked_n620_captain`, `expr_laugh_open_r03_f127`.

### 2.2 Toothy grin (evil, manic or forced)
* Eyes:
  * Zonked n136: narrowed lids 0.23 x 0.09 HW with heavy angled brows, giving an evil look.
  * Ricks f147: **big rings 0.256 HW** with a pupil of 0.075.
  * Ricks f221: half-lid lens eyes 0.244 x 0.094 HW.
* Brows: n136 brows are V-tilted about 20°, 0.21-0.24 HW long. f147 brows are raised arcs 0.20 HW long.
* Mouth: a wide crescent, sometimes with a flat top.
  * Zonked n136: **0.77 W x 0.40 H**, **filled with a white tooth grid** (13-16 vertical gaps, one horizontal line).
  * f147: 0.48 x 0.16 with a single row of 6 square teeth along the bottom.
  * f221: 0.38 x 0.14 with 4 bottom teeth.
* Marks: none, or sparkles.
* Examples: `expr_toothy_grin_zonked_n136`, `expr_toothy_grin_r01_f147`, `expr_toothy_grin_r05_f221`.

### 2.3 Rage / yelling
* Eyes:
  * Zonked n137: **> <** squeezed chevrons, 0.20 x 0.13 HW each.
  * Ricks f059: ring eyes under brows that cut into the top of the ring.
* Brows: heavy, 0.18-0.24 HW. Inner ends pulled down hard (25-35°). They touch or overlap the eye.
* Mouth:
  * Zonked n137: a **trapezoid / rounded rectangle 0.62 x 0.31 HW**, with a **top AND bottom tooth band** (each about 20 % of the height) and a tongue in the middle.
  * Ricks f059: a wide open D, about 0.45 x 0.30 HW, partly hidden by the moustache.
* Marks:
  * Red **anger veins** (cross-hatch "#" shape, 0.04-0.08 HW, #D05557) at the upper temples.
  * **Steam puffs** (2-3 white cloud blobs 0.10-0.15 HW) at the sides of the head or above it (n137, f071).
  * In Ricks the face is **recoloured purple** (f071), and the teeth are gritted.
* Examples: `expr_rage_yell_zonked_n137`, `expr_rage_yell_r02_f059`, `expr_rage_steam_r05_f071`.

### 2.4 Gritted teeth (strain, fear-anger, cringe)
* Eyes: rings 0.245 HW (f235, fear), or angry half-lids with V brows (f083, anger).
* Mouth: a **rounded rectangle 0.25-0.26 W x 0.17-0.21 H** filled white, drawn as a **3x2 or 4x2 tooth grid**. Ink lines are 0.015 HW. [M f235, f083]
* Marks: an optional red alarm bulb, or nothing.
* Examples: `expr_gritted_teeth_r03_f235`, `expr_gritted_teeth_r05_f083`.

### 2.5 Scream / extreme shock "O"
* Eyes: **tall solid black ovals 0.13 x 0.28 HW** with a white catch-light, set close together. [M n143]
* Brows: small arcs (0.18 x 0.04-0.12 HW) lifted to the very top of the head (y 0.04).
* Mouth: a **tall O / teardrop**: 0.22 W x **0.59 H** HW. Dark interior with a pink tongue blob at the bottom (about 25 % of the height).
* Head: stretched vertically, H/W 0.87 → 1.17.
* Marks: none. The shape carries it.
* Examples: `expr_scream_O_zonked_n143`, `expr_scream_O_zonked_n400_r1c2`.

### 2.6 Alarmed / startled (ring eyes)
* Eyes: rings 0.25 HW with small centred dots. Brows are small and floating, 0.07-0.1 HW above the rings, often tilted.
* Mouth:
  * Wavy "moustache" squiggle `~v~`, 0.37 x 0.11 HW (f077, f141).
  * Small O (f021).
  * Flat wobble.
* Marks:
  * **Sweat drop** (light blue #9FD7F5, 0.06-0.09 HW teardrop at the upper-left temple).
  * **Shake / vibration lines** (2-3 concentric arcs beside the head, f083).
  * **Radial speed burst** behind the character (f021).
* Examples: `expr_shock_rings_r01_f077`, `expr_shock_rings_r04_f021`, `expr_shock_rings_r03_f007`.

### 2.7 Worried / nervous
* Eyes: rings (f141) or half-lids (f123).
* Brows: inner ends raised (sad tilt about 15-20°).
* Mouth: **wavy line** with 2-3 bumps, 0.30-0.37 HW wide, 0.1 HW amplitude.
* Marks: sweat drop on the side of the head away from the viewer, placed at y 0.05-0.20 HW.
* Examples: `expr_worried_sweat_r01_f141`, `expr_worried_sweat_r02_f055`, `expr_worried_sweat_r05_f123`.

### 2.8 Sad / dejected
* Eyes: small half-lid or dot eyes, 0.16-0.20 x 0.14-0.16 HW (f177, f087).
* Brows: **steep inner-up tilt (30-40°)**, 0.17-0.20 HW long.
* Mouth: a **wide wobbly frown "/\_/\"** with a down-turned ∩ shape. 0.31-0.36 W x 0.16-0.17 H HW [M]. Line weight about 0.04 HW, heavier than the smile.
* Marks: optional single tear.
* Examples: `expr_sad_frown_r04_f177`, `expr_sad_frown_r04_f087`.

### 2.9 Laugh-cry / sobbing
* Eyes: **^ ^ arcs** or `> <`, with **two to three teardrops streaming horizontally** from the outer corners (R4 f027 guards, Zonked n400 pirate). The tears are drawn as stacked teardrops with blue fill and a white rim (0.06-0.08 HW each).
* Mouth: wide open D with teeth (laugh-cry), or a zig-zag teeth grin.
* Examples: `expr_laugh_cry_r04_f027`, `expr_laugh_cry_zonked_n400_r4c1`.

### 2.10 Smug / content (closed eyes)
* Eyes: **downward-curving closed arcs ⌒** (upper-lid arcs). 0.21 x 0.08 HW. Stroke 0.033 HW. [M n148]
* Brows: 0.21 HW, sitting about 0.08 HW above the eye arcs, tilted slightly toward the smile side.
* Mouth: a **long one-sided curve 0.41 x 0.19 HW**, ending in a small 0.015 HW tick. A second short chin arc sits below it (0.24 x 0.065). [M n148]
* Head tilt: 8-12°. Sparkles (4-point stars, 0.06-0.12 HW, yellow #F6C945) at the upper corners.
* Ricks variant f015: open half-disc eyes, brow asymmetry, a small sideways smirk 0.17 HW wide.
* Examples: `expr_closed_smug_zonked_n148`, `expr_closed_smug_r01_f015`.

### 2.11 Suspicious / skeptical / unimpressed
* Eyes: **half-lid with a heavy flat upper lid** (filled lower half-disc 0.20 x 0.11 HW). One brow is flat and one is raised (f081: brows 0.19 HW; one tilts down at the inner end by 20°, the other is about 0.05 HW higher).
* Mouth: a short asymmetric line, 0.16 x 0.05 HW, offset to one side. Or a "~" moustache smirk (f107).
* Chef f059 variant: eyes become **flat dashes `= =`** (0.12-0.15 HW). This is the "unbothered" look.
* Examples: `expr_squint_suspicious_r01_f081`, `expr_squint_suspicious_r02_f107`, `expr_squint_suspicious_r02_f059_chef`.

### 2.12 Love / embarrassment
* Eyes:
  * **Pink hearts 0.24 x 0.20 HW** (#BB4966) (n140).
  * Big round eye with a large white catch-light (n257).
* Mouth:
  * Open D 0.30 x 0.20 with tongue and **drool drop** (n140).
  * **Small "o"** 0.06 x 0.08 (n257, flustered).
* Marks:
  * **Blush ovals 0.22 x 0.10 HW**, pink #ED97AD, with 3 short diagonal hatch strokes on each, set just under the outer eye corners.
  * Floating hearts (0.05-0.08 HW).
* Examples: `expr_love_blush_zonked_n140`, `expr_love_blush_zonked_n257`.

### 2.13 Wink
* One closed eye drawn as a **thick "<" or "-" with lashes** (0.25 x 0.12 HW). The other eye is a ring (0.21 x 0.22) with a pupil of 0.063 HW. The brow over the open eye is raised.
* Mouth: a one-sided smirk 0.22 x 0.05 with an end tick.
* Example: `expr_wink_zonked_n141`.

### 2.14 Gag / prop eyes (one glyph replaces the eye)
* **Money eyes**:
  * Green $ in rings 0.25 HW, with ring stroke ≈0.04 (n139).
  * Grin tooth grid 0.55 x 0.25.
  * Floating gold coins.
* **Cool shades**: a pixel-style black bar 0.88 x 0.23 HW across the face, with white pixel highlights (n144). Mouth is a smirk 0.31 W.
* **Stunned / star**: a yellow 5-point star replaces one eye (0.12 HW), with sparkles around the hat (n620).
* **Frazzled**: 6-8 short radial spikes sticking up from the head or hat (n606), plus blank white eyes with no pupils.
* **Sleep**:
  * Closed dash eyes `- -`, slightly drooped.
  * **Z z Z** letters rising diagonally, getting larger as they go (R4 f135).
  * Small "o" or dash mouth (R1 f003).
* **Manic**: one eye ring is larger than the other (0.30 vs 0.25), with crooked teeth (f157).
* Examples: `expr_money_eyes_zonked_n139`, `expr_cool_shades_zonked_n144`, `expr_stunned_star_frazzle_zonked_n620_pirate`, `expr_stunned_star_frazzle_zonked_n606_pirate`, `expr_sleep_zzz_r04_f135`, `expr_sleep_closed_r01_f003`, `expr_manic_r04_f157`.

### 2.15 Motion and comedic marks (non-face)
* **Impact arcs**: 2-3 white concentric arcs, stroke 0.02 HW, over a striking object (R1 f137).
* **Shake lines**: 2-3 parallel arcs on both sides of the head, ink colour at 40-60 % opacity (R1 f083).
* **Speed burst**: radial white lines from the screen edge toward the character (R4 f021).
* **Steam puffs**: white clouds with a grey bottom shade, 0.10-0.18 HW, in pairs (R5 f071, n137).
* Examples: `expr_motion_marks_r01_f137_arcs`, `expr_motion_marks_r01_f083_lines`, `expr_motion_marks_r04_f021_burst`.

### 2.16 Determined / serious (baseline Ricks look)
* Eyes: filled half-discs 0.20 x 0.13 HW.
* Brows: thick (0.06 HW) and flat or V-tilted 10°.
* Mouth: a tiny wedge or dash, 0.08-0.12 HW. The brows carry most of the expression. (f017)

---

## 3. Measurement table (selected frames) [M]

| Frame | Type | Eye W x H | Brow W x H | Mouth W x H | Notes |
|---|---|---|---|---|---|
| n134 | neutral half-lid | 0.20 x 0.09 | 0.18 x 0.05-0.06 | 0.12 x 0.04 | HW 364 px |
| n136 | evil grin | 0.23 x 0.09 | 0.21-0.24 x 0.09-0.13 | **0.77 x 0.40** | tooth grid |
| n137 | rage yell | 0.20 x 0.13 (> <) | 0.26 x 0.11 | **0.62 x 0.31** | veins 0.04-0.08 |
| n139 | money | 0.25 ring | 0.20 x 0.06 | 0.55 x 0.25 | |
| n140 | love | 0.24 x 0.20 heart | n/a | 0.30-0.59 x 0.40 (incl. drool) | blush 0.22 x 0.10 |
| n141 | wink | 0.25 x 0.12 / 0.21 ring | n/a | 0.22 x 0.05 | pupil 0.063 |
| n143 | scream | **0.13 x 0.28** | 0.18 x 0.12 | **0.22 x 0.59** | head H/W 1.17 |
| n148 | smug | 0.21 x 0.08 arc | 0.21 x 0.08 | 0.41 x 0.19 | |
| f095 R2 | laugh | 0.19 x 0.08 arc | n/a (hat) | 0.34 x 0.13 | HW 320 |
| f063 R3 | laugh | 0.19 x 0.09 arc | 0.19 x 0.07 | 0.23 x 0.19 | |
| f147 R1 | toothy grin | **0.256 ring**, pupil 0.075 | 0.20 x 0.07 | 0.48 x 0.16 | HW 533 |
| f221 R5 | manic grin | 0.24 x 0.09 | n/a | 0.38 x 0.14 | |
| f235 R3 | fear gritted | 0.245 ring, pupil 0.044 | 0.19 x 0.05 | 0.25 x 0.17 grid | |
| f177 R4 | sad | 0.16-0.20 x 0.14-0.16 | 0.17-0.18 x 0.10-0.12 (steep) | 0.31 x 0.16 frown | |
| f087 R4 | grumpy | 0.17-0.20 x 0.12-0.14 | 0.17-0.18 x 0.03-0.05 | 0.36 x 0.17 frown | |
| f081 R1 | suspicious | 0.20 x 0.11 | 0.19 x 0.07-0.08 | 0.16 x 0.05 | |
| ours laugh | | 0.13 x 0.05 arc | 0.11 x 0.036 | **0.25 x 0.19** | |
| ours grin | | 0.13 x 0.07 | 0.11 x 0.036 | 0.25 x 0.11 | no teeth |
| ours furious | | 0.13 x 0.075 | 0.12 x 0.054 | 0.23 x 0.09 | no veins/steam |
| ours terrified | | 0.18 ring, pupil 0.024 | 0.11 x 0.036 | 0.21 x 0.13 | |
| ours sobbing | | 0.13 x 0.05 | 0.11 x 0.054 | 0.23 x 0.12 | tear 0.03 x 0.06 |

---

## 4. Our expressions_50.png compared with the references

Visual comparison: `sheets/expressions_compare_ours_vs_ref.png`.

### 4.1 Too weak or subtle (fix the parameters or swap the glyph)

| Ours | Problem | Target |
|---|---|---|
| **laugh**, giggle, delighted, excited | The mouth is a small open smile (0.25 x 0.19). The ^ ^ arcs are thin and small (0.13 W). | See R1 in section 5. A D-mouth of 0.40-0.45 W with a teeth band and a tongue. Arcs 0.20 W, stroke 0.035. Head tilt 10°. Tear option for "laugh hard". |
| **grin** | An open crescent with no teeth, 0.25 W. Reads as "happy". | Crescent of 0.45-0.50 W x 0.16 H with a white tooth row (6 teeth). Optional evil variant at 0.70 W x 0.38 with a full tooth grid. |
| **furious**, angry, annoyed | Small brows (0.12 W) with a mild tilt. A small closed mouth. A blue sweat drop (wrong mark). | Brows 0.22 W x 0.06 stroke, tilted 30°, overlapping the eye top. Mouth: rect teeth grid 0.26 x 0.18 (angry) or yell trapezoid 0.60 x 0.30 with top and bottom teeth (furious). Red anger vein 0.07 HW plus 2 steam puffs. |
| **terrified**, scared, shocked, amazed, surprised | Ring eyes of 0.17-0.18 with tiny pupils (0.024-0.03). The mouth is a small rounded O (0.14-0.21). Shocked and surprised are almost identical. | Startled: rings 0.25 with pupil 0.05. Shocked: tall solid ovals 0.13 x 0.28 plus an O mouth 0.22 x 0.55 and a head stretch of 1.15. Gritted fear: rings plus a tooth grid 0.25 x 0.17. |
| **sobbing**, crying | Tears are 0.03 x 0.06 HW, nearly invisible. The mouth is a small open oval. | Tears 0.07-0.08 HW, 2-3 drops streaming outward, white-rimmed. Wobbly frown 0.32 W, or wide open wail 0.40 x 0.30. |
| **lovestruck** | Ring eyes and a smile. | Heart eyes 0.24 x 0.20 (#C84B6E), blush hatch ovals 0.22 x 0.10, floating hearts. |
| **sad**, guilty, pained | A short ∩ mouth (0.17 W). Brows barely tilt. | Brow inner tilt 30-40°. Frown 0.31-0.36 W with a slight wobble. Mouth stroke 0.04. |
| **suspicious**, skeptical, stern | Brows are level and similar on both sides. | Asymmetric brows (one 0.05 HW higher). Heavy lid (filled half-disc 0.20 x 0.11). Mouth offset 0.05 HW to one side. |
| **smug**, smirk, proud | The closed arcs are 0.13 W. The smile is small (0.18 W). | Arcs 0.21 W. One-sided smile curve 0.40 x 0.18 with an end tick and a chin arc. Head tilt 10°. Sparkles. |
| **nervous**, worried | A plain line mouth with a small drop. | Wavy 3-bump mouth 0.32 W. Raised inner brows. Sweat drop 0.08 HW at the upper temple. |
| **embarrassed**, sheepish | The blush is almost invisible. | Blush oval 0.22 x 0.10, #ED97AD at 85 % opacity, with 3 hatch strokes. Small "o" or wavy mouth. |
| **sleepy**, exhausted, bored | Looks very close to neutral. | Drooped `- -` dashes 0.18 W. Zzz option. Exhausted: half-lids with dark under-eye arcs, plus a sweat drop or a sigh puff. |

### 4.2 Missing types (no equivalent today)

1. **Scream / extreme shock** with tall oval eyes and a head stretch.
2. **Rage yell** with `> <` eyes, a big trapezoid mouth with two teeth bands, veins and steam.
3. **Gritted teeth** (tooth-grid mouth). Needed for fear, strain, anger and cringe.
4. **Toothy grin**, both the evil variant and the manic ring-eye variant.
5. **Laugh-cry** with streaming tears.
6. **Wink**.
7. **Heart eyes**.
8. **Dizzy / stunned**: spiral eyes or star-eye, with stars circling.
9. **Sleeping**: closed dashes plus a Zzz mark.
10. **Gag glyph eyes**: money $, sunglasses, blank white "frazzled" eyes.
11. **Face recolour** for rage (purple or red tint) or for sick (green).

### 4.3 Missing reusable marks (separate overlay layers)

| Mark | Size and placement | Colour |
|---|---|---|
| Anger vein | 0.05-0.08 HW, at the upper temple (x 0.15 or 0.80, y 0.05-0.15) | #D05557, ink stroke 0.012 |
| Steam puff pair | 0.10-0.18 HW blobs at the head sides or above. Animated rise | White plus grey #C9CCD6 under-shade |
| Sweat drop (big) | 0.07-0.09 HW teardrop at y 0.05-0.20 on the far temple | #9FD7F5 with an ink outline 0.012 and a white highlight |
| Tears stream | 2-3 teardrops of 0.06-0.08 HW flowing outward from the eye corners | Same blue, white rim |
| Blush hatch | Oval 0.22 x 0.10 under the outer eye corners, with 3 diagonal strokes | #ED97AD |
| Sparkle stars | 4-point, 0.06-0.12 HW, at the upper corners of the head | #F6C945 |
| Hearts | 0.05-0.08 HW floating | #E5577A |
| Zzz | Letters growing 0.08→0.16 HW diagonally up and away | Ink or white |
| Shake lines | 2-3 arcs per side, stroke 0.02, 50 % ink | Ink |
| Impact arcs / speed burst | Scene-level overlays | White |
| Frazzle spikes | 6-8 lines, 0.06-0.10 HW, radial from the crown | Ink |
| Drool drop | 0.03 x 0.10 HW at the mouth corner | Light blue |

---

## 5. Recommended parameter targets (copy these into the expression presets)

All values are in HW. The ink colour for all features is #261C21.

* **R1. Laugh mouth**:
  * D-shape. Width **0.42** (Ricks style) to 0.55 (Zonked), height **0.22-0.25**.
  * Top teeth band at **25 % of the height**, split into 7 teeth by 0.012 gaps.
  * Tongue fills the bottom **30-35 %** (#E06A8A). Interior #3A1420.
  * Outline 0.03.
* **R2. Laugh eyes**: ^ arcs, width **0.20**, rise **0.08**, stroke **0.035**. Brows lift 0.04.
* **R3. Toothy grin**: crescent width **0.48**, height **0.16**. Bottom teeth row of 6 white squares. Evil variant: **0.72 x 0.38** full tooth grid (14 verticals plus 1 horizontal).
* **R4. Yell / rage mouth**: rounded trapezoid, **0.60 x 0.30**, wider at the top. Top and bottom teeth bands at 20 % each. Tongue blob 0.20 W. Eyes `> <` chevrons 0.20 x 0.13, stroke 0.045.
* **R5. Gritted teeth**: rounded rectangle **0.26 x 0.18**, white fill, 4 x 2 grid, inner lines 0.015.
* **R6. Scream**: eyes are solid ovals **0.13 x 0.28** with a white catch-light 0.04. Mouth O **0.22 x 0.55**, with tongue in the bottom 25 %. Head scale Y **1.12-1.18**, X **0.95**.
* **R7. Shock ring eyes**: ring diameter **0.25**, stroke **0.035**, pupil **0.05**, centred. Brows float 0.08 above.
* **R8. Brows (all presets)**: length **0.20** (currently 0.11), stroke **0.045** with tapered ends. Rotation range **±35°**.
* **R9. Default open eye**: filled half-ellipse **0.20 x 0.10**, under a lid line extended 0.01 beyond each side.
* **R10. Sad frown**: width **0.32**, height **0.15**, stroke 0.04, slight wobble (2 bumps). Brows tilted 35° inner-up.
* **R11. Smug smile**: one-sided curve **0.40 x 0.18** with a 0.03 end tick and a chin arc 0.24 x 0.06. Closed arcs 0.21 x 0.08.
* **R12. Wavy worried mouth**: 3 bumps, width 0.32, amplitude 0.05, stroke 0.035.
* **R13. Tears**: 0.07 HW drops, 2-3 per side, flowing outward at 20° below horizontal. Sweat drop 0.08.
* **R14. Blush**: 0.22 x 0.10 ovals at (0.22, 0.45) and (0.78, 0.45), with 3 hatch strokes of 0.012.
* **R15. Intensity rule**: when intensity > 0.7, swap the glyph (eyes and mouth family) instead of scaling. Allow a mouth width up to 0.75 HW and a height up to 0.6 HW. Allow head squash or stretch of ±15 % on scream and rage.
