# Phase 9H final review: StoryVerse modular character system

Workspace: `C:\StoryVerse\_research\experiments\modular-character-system-01`. This folder holds every review material.

> **Updated 2026-12-04 with the final premium polish.** Start with **"Final premium polish"** just below, then `12_polish_before_after/`. Sections further down describe the earlier package; where the polish changed a number or closed an issue, the text has been updated.

## Final corrections (2026-12-04): approved design, two fixes before integration

You approved the polished design. Two items were corrected without redesigning anything or adding assets. Evidence is in `13_final_corrections/`. A checkpoint was taken first: `checkpoints/phase9h_pre_corrections_2026-12-04/`. V1, V2 and P3_premium are untouched; all counts are unchanged.

**1. Facial features on darker skin tones** (`dark_skin/`):
- The strength is computed from the skin colour's brightness: none for light brown and lighter, slight for medium brown, strong for dark and deep brown. It works the same for custom skin colours and never depends on role.
- On those skins the ink features (eyes, brows, mouth line, ring-eye outlines) are drawn slightly fuller (eyes up to +22%, brows +30%), in a near-black ink, with a thin crisp rim of the skin's own lighter tint underneath.
- Skin colour, shading and blush are unchanged.
- Evidence: `ba_darkskin_closeups.png` (3 dark tones × 8 expressions × several angles), `ba_darkskin_wide_sheet.png` (12 premades at small scale), `ba_darkskin_in_engine_P3.png` (wide P3 shot), clip `clips/k_corr_darkskin`.
- **Honest note:** the gain is clear on sheets and close shots. In wide P3 shots it is modest: the P3 depth-of-field blur softens all small features on every skin tone, and that blur was kept as approved.

**2. Configurable walk postures** (`walk_posture/`):
- Five postures: `upright`, `proud`, `neutral`, `forward`, `slouch`, or custom values. Each sets spine lean, head pitch, arm swing, bounce and run lean.
- `neutral` is now a straighter everyday walk (5° lean instead of 9°), which fixes the stoop on tall-hatted characters.
- `forward` leads with the body but keeps the eyes up; `slouch` drops the head.
- **Selection rule:**
  - the scene's activity wins (hurry, march, parade, strut, chase, flee, sneak, trudge, mope, stroll, explore);
  - then an explicit `walk` field;
  - then `personality`;
  - then profession;
  - then the mood of the default expression;
  - then age.
- Across the cast that gives 57 neutral, 40 forward, 33 upright, 14 proud and 9 slouch.
- Evidence: `gaits_K1_styles.png` (the five postures on one body: 4 stride phases, 3/4 view, run), `gaits_cast_1/2.png` (10 premades with derived postures), clips `k_corr_postures`, `k_corr_castwalk` (derived postures, then everyone switches to "hurry"), `k_polish_walk`, `k_walk`.

**Eyepatch:** unchanged, as instructed. It stays hidden when its eye faces away from the camera.

**3. Reusable for future stories and the Character Agent** (`reuse_new_story/`):
- The kit core (renderer, assets, faces, motion, posture rules) contains nothing story-specific. Only the cast list and the lab test scenes reference stories.
- `kit/agent.ts` gives the agent `checkDef` (the same checks the cast validator now uses, plus wrong-slot assets, walk style and height) and `describeDef` (derived walk and feature strength, without rendering).
- Four new characters for an invented story (The Lighthouse Bakery) were written only from registry ids. They validate, turn cleanly and get sensible postures: `newstory_turns.png`, `newstory_gaits.png`, `compat_report.md`.
- A deliberately broken definition is caught with 7 specific errors.
- `docs/CHARACTER_AGENT_INTERFACE.md` was updated (new optional fields `personality` and `walk`, activity overrides, automatic skin-tone readability, validation API).

**Validation after the corrections:** all counts met; no duplicates, unknown references, identical part sets or duplicate ids; TypeScript check clean.

## Final premium polish (2026-12-04)

A checkpoint was taken first: `checkpoints/phase9h_pre_polish_2026-12-04/` (README inside explains how to restore). V1, V2 and P3_premium were not touched. Nothing was removed: every count went up or stayed the same.

**1. The five occlusion problems, fixed as general rules (not per character):**

| Problem | Fix (applies to every part of that kind) | Evidence |
|---|---|---|
| Earrings over long hair from behind | Parts now have an attachment point. Ear items move under the hair from about 100° onward. | `07_view_comparisons/polish/turn360_a.png` (pirate captain, every 30°, both directions) |
| Wide eyes around an eyepatch | Eye occluders: an eye covered by an eyepatch (or similar) is not drawn at all, nor its tears, whatever the expression. | `07_view_comparisons/polish/occ_eyepatch_*.png`, `turn360_a.png` |
| Wide brims over the eyes when turning | Hats are now projected live at every angle, and the hat is lifted until its brim clears each eye. | `occ_brims.png`, `turn360_a/c.png` (tricorne, bicorne, cowboy, top hat) |
| Featureless hood from behind | Hood rebuilt: peaked back, crown seam, lining edge, folds, cape back. | `occ_hood.png`, `turn360_b.png` |
| Asymmetric hair flips facing left | 17 asymmetric styles keep their parting side facing left (front/back flipped, 3/4 and profile corrected). | `hair_leftright_1/2.png` |

**2. Expressions: 60 presets (10 new).** New: laugh-cry, rage, gritted, panic, scream, dizzy, gloomy, flustered, wink, evil-grin. New features used across the library: squeezed `> <` eyes, spiral, heart and wink eyes, ring eyes with pin pupils, D-shaped and screaming mouths up to about 0.7 head-widths with top and bottom teeth, anger vein, steam puffs, gloom lines, hatched blush, tear streams, zzz. Older presets (laugh, shocked, crying, furious, terrified, ...) were pushed further. Changes blend smoothly (0.3 s in the review clips). Evidence: `05_faces_expressions/expressions_60.png`, `expr_closeup_*.png`, `expression_transitions_strip.png`, clips `k_polish_turn*`.

**3. Clothing and accessories.**
- A finish toolkit for garments: piping, frogging, epaulettes, lace collars, stomachers, lamellar, chest plates, sashes, pleats, hem trims, panels, watch chains and a soft fabric gloss.
- 7 garment bases and 6 hand-made outfits upgraded with it.
- 8 new premium costumes: royal gown, king's robe, officer, knight, wizard robe, court robe, ringmaster, pirate coat. Outfits: 516 → **524**.
- Gowns and robes are drawn over the legs and their hem now lands exactly at the soles on every body (before, long hems could hang below the floor on short-legged bodies).
- Ornate hats: tricorne (turned-up corners, gold piping, cockade) and crown (7 points, pearls, gems) rebuilt in 3D.
- Evidence: `06_libraries/polish/premium_costumes.png`, `upgraded_outfits.png`, `ornate_hats.png`.

**4. All 150 characters reviewed one by one.** The automatic colour rotation was replaced: each character now gets a curated 4-colour palette from its theme (school, casual, work, formal, period, fantasy, sport, retro), and about 45 role-critical characters have hand-picked palettes. Hero costumes were swapped to the new premium outfits (queen, princess, admiral, pirate captain, both knights, apprentice wizard, magician, jarl). Individual fixes found in the review: Space pilot Nova (full-face helmet → glass space helmet, face visible), Zorp (antenna stalks were missing), Witch Morrigan (striped robe → star-trimmed robe), Troll Grumbo (checker → plain tunic), Mrs Wren (dotted robe → cardigan), Lady Ashcombe (floral gown), Sleepy dad Rob (plaid dressing gown), Private Okoro (yellow camo → olive drab), Admiral Thorne (wig rolls moved so they no longer cover the face in 3/4). Evidence: `01_premade_cast/` (re-rendered), before/after in `12_polish_before_after/`.

**5. Validation (all re-run after the last change).** Counts all MET (table in section 10). Duplicates, missing views, unknown references, identical part sets, duplicate ids: none. TypeScript: clean. Continuous turns every 30° in both directions for 12 characters (`turn360_a/b/c`), 6 turnaround + expression sheets, 12 skin tones on a polished premade, P3 in-engine stills (`08_in_engine_P3/polish/`) and 12 motion clips (`09_motion_clips/polish/`, 4 new review scenes).

**6. Honest comparison with the references** is in section 12 (updated).

**Scope of this package:**
- No character, asset or rig was changed to make it.
- No full story video was rendered.
- Nothing was integrated into project-v3.
- No environment work was started.
- V1 and V2 are untouched.

**Sheets rendered for this package.** Some sheets were rendered fresh from the current assets, for two reasons:
- **Stale copies:** the older prototype and batch 1-4 sheets were rendered before later renderer fixes:
  - the torso-wrap band visibility fix;
  - same-fabric skirt and coat shading;
  - stubble and shave clipping;
  - one-sided items when facing left.

  Reusing them would show an out-of-date look.
- **Missing overviews:** a few overview sheets did not exist yet. These are the 15 bodies, the 15 heads, the 22 hair colours, dressed skin tones, the prototype body accessories, and the turnarounds and four-view comparisons of premade characters.

For the turnaround sheets, the sheet tool's framing was widened so tall hats and wide bodies are not cropped. This is a change to the sheet tool only; the characters are unchanged.

Sheets already rendered after the last relevant fix were copied unchanged: the 9 cast sheets, batch 5 outfits, batch 6 accessories, and batch 7 bodies, heads and expressions.

## Folder map

| # | Folder | Contents |
|---|---|---|
| 1 | `01_premade_cast/` | `cast_01..09.png`: the 131 batch-8 characters. `cast_00a/00b`: the 19 earlier prototypes, including The Wrong School cast. Total 150. |
| 2 | `02_hairstyles/` | All 100 hairstyles in front, 3/4, side and back views. `hair_001-007`, `hair_008-014` (prototypes), `hair_b1_1..3` (17), `hair_b2_1..5` (30), `hair_b4_1..5` (39). |
| 3 | `03_bodies_heads/` | `all_15_bodies`, `all_15_heads`. 4-view sheets of the new bodies and heads, dressed bodies, heads fitted with hair, hat and glasses, and the K1, K2 and K3 base candidates. |
| 4 | `04_skin_tones_hair_colours/` | `skin_tones_12` (blank base), `skin_tones_on_premade_style` (dressed), `hair_colours_22`. |
| 5 | `05_faces_expressions/` | `expressions_60` (polished), `expr_closeup_*`, `expression_transitions_strip`. Previous `expressions_50` kept for comparison. `poses_and_gestures`. |
| 6 | `06_libraries/` | `facial_hair/` (40), `hats/` (79), `outfits/` (524), `footwear/` (30), `accessories/` (101), `polish/` (premium costumes, upgraded outfits, ornate hats). See below. |
| 7 | `07_view_comparisons/` | `polish/`: continuous 30° turns (`turn360_a/b/c`), turnarounds with polished expressions, occlusion tests, left/right hair. Earlier: | Turnarounds of 10 premade characters and K1 (0-180°, mirrored, plus expressions). `four_views_8_characters`. `left_right_facing`. |
| 8 | `08_in_engine_P3/` | P3_premium in-engine stills, re-rendered now with the current renderer: two frames of each batch scene (`k_batch1..8`) and the accessory motion scene in the diner (`k_accmotion`). |
| 9 | `09_motion_clips/` | `polish/`: 12 clips with the polished kit (4 new review scenes). Earlier: | 11 motion clips (MP4, 720×1280, 4-8 s each, rendered now under P3, concurrency 1), plus 2 frame strips. See the clip list below. |
| 10 | `10_counts_validation/` | `kit_validation.md`, `validator_output.txt`, `registry.json` (867 parts), `distribution.json`. |
| 11 | `11_reference_comparison/` | Primary base vs K1, and reference video frames vs our system. `07..11_polish_*`: the same comparisons with the polished kit. |
| 13 | `13_final_corrections/` | Dark-skin feature readability (before/after), walk postures, correction clips, new-story reuse test. |
| 12 | `12_polish_before_after/` | Before (previous package) vs after (final polish): every cast sheet, expressions, turnarounds. |

**Library sheets in `06_libraries/`:**
- **`facial_hair/`:** `facial_hair_glasses_headacc_prototypes` (7 beards, 3 glasses, 4 head accessories) and `beards_1..3` (33).
- **`hats/`:** `hats_01-11` and `hats_b3_1..9` (68).
- **`outfits/`:**
  - `outfits_handmade_front` and `outfits_handmade_back34` (14 hand-made outfits);
  - `bases_1..3`: all 34 garment bases in 4 views;
  - `outfits_01..11`: all 502 generated outfits;
  - `outfit_weak_fix`, `outfit_fix4`: cut variants, gown and robe, and coats.
- **`footwear/`:** `fw_1..3`, all 30 designs in 4 views.
- **`accessories/`:**
  - `glasses_1..2`, `headacc_1..5`, `bodyacc_1..5`, `body_acc_prototypes`;
  - audits and fixes: `acc_audit_bodies`, `acc_combo_audit`, `acc_mirror_audit`, `acc_fix3`, `acc_weak`, `acc_fixes`, `mirror_hats_outfits`.

## 9. Motion clips

**Final polish clips (`09_motion_clips/polish/`, 12 clips, 720×1280, P3 lighting, rendered locally at concurrency 1):**

| Clip | What it shows |
|---|---|
| `k_polish_faces` | **New.** Pirate captain, K1 and the queen facing the camera, cycling through the new exaggerated expressions with 0.3 s blends (10 s). Frames in `05_faces_expressions/expression_transitions_strip.png`. |
| `k_polish_turn` | **New.** Pirate captain (eyepatch, hoops, long hair, tricorne), queen (crown, royal gown) and admiral (bicorne, periwig) turning a full 360° while expressions change (9 s). |
| `k_polish_turn2` | **New.** Witch (witch hat, very long hair), hooded figure and space pilot turning 360° with expression changes (9 s). |
| `k_polish_walk` | **New.** Queen, jarl (crown + king's robe), wizard, magician (ringmaster + cape) and bride walking; the knight (cape + sword belt) runs (6 s). |
| `k_walk`, `k_talk`, `k_object`, `k_door`, `k_sit`, `k_pushup`, `k_accmotion`, `k_turnjump` | The earlier motion tests, re-rendered with the polished renderer. |

The lab renderer now holds the borrowed story shot's opening lens for the whole lab clip. Before, clips longer than their story shot drifted into the next shot's depth-of-field blur after about 4 s.

The earlier clips below are kept for comparison.

All 11 clips are in `09_motion_clips/`.

| Clip | What it shows |
|---|---|
| `k_lineup` | 6 characters idling at the school gate |
| `k_walk` | Walk, diagonal walk, and a run on a curve |
| `k_turnjump` | A 360° turn on the spot, then a jump |
| `k_talk` | A conversation: look-at, talking, gestures, expression changes |
| `k_object` | Carrying a suitcase, reaching, setting it down, handing over a book |
| `k_door` | Walking up, knocking, turning, waving |
| `k_sit` | Walking in, turning, sitting at the diner counter |
| `k_pushup` | Push-ups |
| `k_accmotion` | Cape and sword belt walking and sitting; backpack and quiver running and sitting (gear swings back when seated) |
| `k_batch7` | New body types, heads and expressions turning |
| `k_batch8` | Six premade characters walking |

## 10. Asset counts against every mandatory minimum

Source: `scripts/kit_validate.ts` (`10_counts_validation/kit_validation.md`).

| Component | Implemented | Minimum | Status |
|---|---|---|---|
| Body types | 15 | 15 | MET |
| Head shapes | 15 | 15 | MET |
| Skin tone presets | 12 | 12 | MET. Custom colour plus undertone is also supported. |
| Hairstyles | 100 | 100 | MET |
| Hair colour presets | 22 | 20 | MET |
| Face / expression designs | 60 | 50 | MET. Continuous parameters, so any blend between presets also works. |
| Beards and moustaches | 40 | 40 | MET |
| Hats and headwear | 79 | 75 | MET |
| Outfits | 524 | 500 | MET: 22 hand-made (8 premium), plus 502 from 34 bases × 17 patterns × details × 4 cut variants. |
| Accessories (incl. glasses) | 101 | 100 | MET: 82 accessories and 19 glasses. |
| Footwear | 30 | 30 | MET |
| Premade characters | 150 | 150 | MET. The 3 base candidates K1, K2 and K3 are not counted. |
| Viewing angles | 4 | 4 | MET: front, 3/4, side and back. Left-facing views are derived, with one-sided items kept on their body side. |

**How the cast is spread:**
- **Skin tones:** 12-15 characters per preset across the 11 skin presets. Skin is assigned by rotation, never by role.
- **Ages:** 98 adults, 18 elders, 17 teens, 15 children, 2 toddlers.
- **Groups:**

  | Group | Characters |
  |---|---|
  | School life | 16 |
  | Family and neighbourhood | 16 |
  | Modern jobs | 26 |
  | History | 26 |
  | Fantasy and sci-fi | 16 |
  | Sports, hobbies and world | 21 |
  | Comedy and odd ones | 10 |
  | Earlier prototypes | 19 |

## 11. Automated validation results

From `validator_output.txt`:
- Duplicate part designs (geometry signature): **none**.
- Parts with fewer than 3 authored views: **none**.
- Character definitions with unknown references (parts, heads, bodies, expressions, skins, hair colours): **none**.
- Characters built from identical part sets: **none**.
- Duplicate character ids: **none**.
- TypeScript check of the whole project: **clean**.

**Rig and motion.** These numbers come from the R1 rig checks; the kit reuses that rig unchanged:
- 0 mm foot sliding, 0 mm ground penetration and 0 bone drift;
- push-up plank within 0.5°;
- kit temporal jitter at most 0.0017 (`measurements/temporal_kit.csv`).

**Reviews done during expansion.** Every batch was audited on sheets in 4 views and in-engine under P3, and its weak spots were fixed before moving on. The bugs found and fixed:
- the morph collapse from side to back;
- hem kinks;
- full-width bands invisible in front and back views (the torso-wrap bug);
- coat and skirt twist past 90°;
- the seam band between torso and skirt;
- items switching body side when a character faced left;
- the quiver hanging from the wrong shoulder;
- belts and straps missing from the back;
- hanging gear not responding when a character sits;
- helmets hiding faces on premade characters.

## Known limitations and unresolved issues (updated after the final polish)

**Closed by the polish:** asymmetric hair mirroring facing left; earrings over long hair from behind; wide eyes around an eyepatch; wide brims over the eyes; featureless hood from behind; automatic (unharmonised) cast colours; generic gowns and robes; long hems below the floor.

**Still open:**
1. **Eye readability on the darkest skin tones:** improved by the final corrections. In wide P3 shots, the depth-of-field blur still softens small features on every skin tone.
2. **Eyepatch hidden when its eye faces away:** confirmed as correct behaviour by the user.
3. **Some period wigs and very full hair** still sit close to the face in pure profile (periwig rolls, slicked hair under a top hat). The eyes stay visible but small.
4. **Hats mask the hair under them** by design. Very full styles such as the afro are trimmed by small hats; the space helmet shows a bare scalp from behind.
5. **Variety inside one garment base** comes from pattern, details and cut, not silhouette. Silhouette variety comes from the 34 bases and 22 hand-made outfits.
6. **Arms are lines.** Sleeves are implied by the torso colour, as in the reference.
7. **Small details at story scale.** Earrings, pins and badges only read in medium or close shots, as in the reference.
8. **Hanging gear** swings back when sitting but does not collide with seats.
9. **Simple profiles** for beards and for slim hats (bicorne, nightcap) edge-on.
10. **Walk posture:** closed by the final corrections (configurable postures).
11. **Not built yet:** the Character Agent is specified (`docs/CHARACTER_AGENT_INTERFACE.md`) but not built; the 150 characters follow its rules, applied by hand.
12. **Not done (needs your approval):** project-v3 integration, a full story video, environment development.

## 12. Comparison with the primary base image and the reference video

**Measured proportions** (reference numbers from `analysis/reference_kit/REFERENCE_KIT_ANALYSIS.md`; ours from the K1 definition, B01 + H01):

| Quantity | Reference | K1 (ours) |
|---|---|---|
| Total height / head width | 2.57 HW | 2.57 HW |
| Head height / width | 0.83-0.87 | 0.85 |
| Head share of total height | 0.339 | 0.33 |
| Torso / legs share | 0.34 / 0.32 | 0.35 / 0.31 |
| Limb stroke | 0.046 HW | 0.041 HW |
| Outline | Ink #29191F, weighted heavier on the shadow side | Ink #2A1C22, light-weighted (offset ink underlay) |
| Shading | Grey crescent on the head; torso ramp to the right | Same principle: blurred shifted fill toward the light, faint rim |

**Visual comparison sheets in `11_reference_comparison/`:**
- **`01_primary_base_vs_K1_vs_R1.png`:** the primary base reference next to K1 and the older R1 design.
- **`02_ref_four_angles_vs_ours.png`:** the reference pirate lineup (front, 3/4, side, back) next to our pirate captain's turnaround and the K1 base.
- **`03_ref_premade_grid_vs_ours.png`:** the reference's premade combination grid next to one of our cast sheets.
- **`04_ref_options_vs_ours.png`:** the reference's hairstyle and hat frames next to our libraries.
- **`05_ref_outfits_vs_ours.png`:** the reference's outfit frame next to our garment bases.
- **`06_ref_blank_base_side_vs_ours.png`:** the reference's blank base and side view next to our base candidates.

**Where we match or exceed the reference:**
- **Breadth of library:** the reference shows a few options per category on screen; ours meets every published minimum.
- **Turning:** we have a continuous 4-view turn by morphing, where the reference uses hard swaps.
- **Faces:** a continuous, blendable expression system.
- **Motion:** a full R1 rig (walk, run, sit, push-up, jump, gestures) under the P3 lighting.
- **3D-built hats:** they turn consistently.
- **Sides:** one-sided items keep their side when facing either way.

**Where the reference is still ahead (after the polish, judged honestly from `11_reference_comparison/07..11_polish_*`):**
- **Hand finish.** Every reference costume and hairstyle is a hand-drawn illustration: curly hair with highlights, folded fabric, skull badges, gold buttons that catch the light. Ours are now much richer (piping, frogging, lace, pleats, gloss, ornate 3D hats) but still read as cleaner, more geometric vector parts.
- **Faces in close-up.** Our expression range now matches the reference's categories (huge laughs with teeth, `> <` squeezes, ring-eyed shock, screams, steam, veins, tears). The reference still pushes single frames further in close-ups, with face distortion and bigger mouths that break the head outline. Ours stay inside the head.
- **Colour and light in the concept sheet.** The concept sheet's pirate has a warm rim glow and richer shading; our P3 lighting is close in-engine, but the flat review sheets look plainer.
- **Hair volume.** The reference's curly and wavy hair has more texture and highlight strokes than our hair masses.

**Where we now match or exceed it:** breadth (every minimum met and exceeded), consistent continuous turning with no part popping (12 characters checked every 30° in both directions), clean occlusion rules, 60 blendable expressions, a full R1 rig under P3 lighting, and individually coloured period, royal and military costumes.

No reference artwork was traced, extracted or copied. The reference frames appear here only as side-by-side review evidence.
