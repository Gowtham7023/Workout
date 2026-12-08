# REVISIONS - modular-character-system-01 (Phase 9H)

## Setup
- Base: copy of `character-test-01` (project-v2 + R1 rig + P3 lighting).
- Renders and analyses from that workspace were not copied; they remain there untouched.
- Inherited Phase 9 docs: `docs/inherited_phase9/`.

## New modules
- **`src/videos/school/kit/`:**
  - `shape.ts`, `paint.ts`, `types.ts`, `render.ts`, `registry.ts`, `characters.ts`, `sheet.tsx`, `kitlab.ts`
  - `assets/heads.ts`, `bodies.ts`, `hair.ts`, `headwear.ts`, `outfits.ts`
- **`char/motion.ts`:** new `jump()` primitive. All existing primitives are unchanged.
- **`char/rig.ts`:** `head.turn` (rotation about world up), `HandGoal.dir`. Both are inherited from character-test-01.
- **`char/actor.ts`:** `CharPlace.kit` routes the drawing to the kit renderer. Hand props are drawn through a kit pen adapter.
- **`char/lab.ts`:** merges the `kit/kitlab.ts` scenes.
- **`Root.tsx`:** new composition `KitSheet`.
- **`scripts/sheet.mjs`:** `kit` jobs.
- **`scripts/kit_validate.ts`:** registry, SVG export, counts, duplicates, missing views, reference checks.

## Iterations on the renders
1. **Base candidates.** Base candidates r1 was close to the primary reference. Per the reference-kit analysis, I then made the head 0.33 of total height, the head taller (H/W 0.85), the outline weighted toward the shadow side, and the head and torso shading stronger.
2. **Hair.** The arc direction was wrong and drew the hair upside down; fixed. Curl rings now sit along the silhouette. The balding band, ponytail and long curls were reworked.
3. **Clothing extensions.** Coat and skirt extensions are now drawn over the torso with the outline drawn outside only, and hems use hard corners.
4. **Turnarounds.** Morph winding is normalised, which fixes the collapse near 135°. The face is hidden from side to back.
5. **Facial hair.** Moved under the mouth layer. Stubble is lighter. Earrings are placed per view.

## Batch 1 (after "Approve K1", 2026-12-03)
- K1 approved as the base standard.
- Footwear rebuilt as foot-local designs (`kit/assets/footwear.ts`): 30 distinct shapes, all views and poses (shafts follow the shin).
- 17 new hairstyles (31 total); hair `extra` and `shave` layers; detail strokes clipped to the hair masses.
- Dress and tunic hem point counts equalised (the 135-degree hem kink).
- Validator: footwear duplicates judged by shape; wording "expanding in batches".
- Weak-spot pass: long-hair curtains (`drape`), fuller side shave, shod feet +15 %, visible cleat studs, wider grid close-ups.

## Batch 2 (2026-12-03)
- 30 hairstyles (61 total) incl. textured, period, kids and updo families; shared hair authoring helpers.
- Facial hair system `kit/assets/facial.ts`: front-authored designs wrapped to 3/4 and profile; 33 new designs (40 total).
- Stubble clipped to the head; lighter shaved tint.

## Batch 3 (2026-12-03)
- 3D hat construction toolkit (`kit/assets/hats.ts`): revolved crowns, brims, bands, surface features, loops, tubes, balls, per-view wraps; projected per view.
- 68 new hats / headwear (79 total). Far-side details hidden automatically.
- Hat weak-spot pass: `surf` pieces (hull silhouettes of curved surfaces) for the bicorne; nightcap tip, poke bonnet profile and cavalier plume redrawn; tubes densified with optional frond waves.

## Batch 4 (2026-12-03)
- 39 hairstyles (100 total, minimum met); `acc` hair layer for ribbons / ties / rollers.
- Hair weak-spot pass: shaved head stubble tint + hairline; long locs tied back and waist-length tucked redesigned as their own styles; pouf redrawn as a tapered curl tower with a bow.

## Batch 5 (2026-12-03)
- Garment template system `kit/assets/wardrobe.ts`: 34 bases x 17 patterns x details -> 502 outfits (516 total, minimum met). Aspect-corrected prints.
- Outfit weak-spot pass: cut variants (trim / longline / open) inside each garment base; new gown and robe silhouettes; readable contact sheets.
- Second outfit pass: wrap() band-visibility bug fixed (densify + horizon clamp); prints wrap front and back and continue onto skirts / hems / gowns; auto-contrast trim; fitted sheet labels.
- Third outfit pass: extension morph twist past 90 degrees fixed (`topC` centre top point); prints aligned across the waist seam (global lattice, graded skirt widening).
- Fourth outfit pass: coat hems redrawn (no centre notch), front opening lines, coat skirts start at the torso hem.
- Coat band fixed: same-fabric extensions are shaded together with the torso as one shape (no seam band); outline only on the outer edge.

## Batch 6 (2026-12-04)
- 90 accessories in `kit/assets/accessories.ts` (16 glasses, 12 face, 10 ear, 12 hair, 18 neck, 22 torso): 101 total, minimum met.
- `behind` torso accessory layers (drawn outside the torso silhouette).
- Accessory weak-spot pass: larger earrings; quiver arrows visible from the front.
- Second accessory pass: belts / straps continue round the back; quiver back view fixed; small details enlarged; audit on all head shapes and body types.
- Third accessory pass: combination and motion audits; quiver fletchings resized.
- Fourth accessory pass: hanging gear swings back when sitting; one-sided parts keep their body side in left-facing views (`kit/side.ts`, mirrorLayers; hats projected at -psi).

## Batch 7 (2026-12-04)
- 7 body types (15), 9 head shapes (15), 32 expressions (50): all three minimums met.

## Batch 8 (2026-12-04)
- 131 premade characters (150 total, minimum met); validator checks expressions, skins, hair colours, identical part sets and duplicate ids. All mandatory minimums met.
- Cast weak-spot pass: face-hiding helmets swapped, 30 hand-picked role colours, period print fix, label halo.

## Final premium polish (2026-12-04)
Checkpoint first: `checkpoints/phase9h_pre_polish_2026-12-04/` (kit source, face, actor, assets, characters, validation, docs; README has restore steps). V1, V2 and P3_premium untouched.
- **Occlusion (architecture level, `kit/render.ts`, `kit/types.ts`):**
  - parts carry an `anchor` (`ear` / `face`); ear items drop under the hair from ~100° onward (back three-quarter and back);
  - eye occluders (`occludesEyes`, e.g. eyepatch): covered eyes, tears and streams are not drawn, at every expression;
  - hat face clearance: the hat (and its hair mask) is lifted until its brim clears each eye column, at every angle;
  - hats are projected live per angle (`live(psi)`) instead of 4 fixed views: brims stay whole when turning, near-half outline only on the outer edge;
  - hat detail strokes (seams, folds) are clipped to the hat fabric; straps, stalks and tassels are not;
  - hood rebuilt: peaked back, crown seam, lining edge, cape back;
  - asymmetric hair keeps its parting side facing left (`leftFacingHair`, 17 styles).
- **Expressions (`char/face.ts`, `drawFace`):** 60 presets (10 new: laugh-cry, rage, gritted, panic, scream, dizzy, gloomy, flustered, wink, evil-grin); squeeze `> <`, spiral, heart, wink and pop-ring eyes; D-shaped / screaming mouths up to ~0.7 head-widths with top + bottom teeth; vein, steam, gloom lines, hatch blush, tear streams, zzz; longer brows; existing presets strengthened.
- **Garments (`assets/finish.ts`, `assets/premium.ts`, `assets/wardrobe.ts`):** finish toolkit (piping, frogging, epaulettes, lace collar, stomacher, lamellar, pleats, hem trims, panels, ...); 7 bases upgraded; 6 hand-made outfits upgraded; 8 premium costumes (royal gown, king robe, officer, knight, wizard robe, court robe, ringmaster, pirate coat) -> 524 outfits; fabric gloss streak; floor-length garments drawn over the legs and **rescaled so the hem lands at the soles on every body** (no hem below the floor).
- **Ornate hats:** tricorne and crown rebuilt in 3D (turned-up corners, gold piping, cockade; 7-point crown with pearls and gems).
- **Cast (`characters2.ts`):** curated 4-colour palettes by theme + ~45 hand-picked role palettes (ROLE overrides the "keep default colours" rule); hero costume swaps (queen, princess, admiral, pirate captain, knights, wizard, magician, jarl); individual fixes: Nova space helmet (face visible), Zorp antenna stalks drawn, witch star robe, troll plain tunic, Mrs Wren cardigan, Lady Ashcombe floral gown, sleepy dad plaid robe, 1940s private olive drab; admiral periwig rolls moved behind the face in turned views.
- **Review scenes (`kitlab.ts`):** `k_polish_faces` (close expression blends), `k_polish_turn`, `k_polish_turn2` (360° turns with blended expression changes), `k_polish_walk` (gowns, robes, capes walking + a run).
- **Lab renderer (`School.tsx`):** lab clips hold the borrowed shot's opening lens and focus on the lab camera target (long clips no longer drift into the next story shot's depth-of-field blur).

## Final corrections (2026-12-04, after the user approved the polished design)
Checkpoint first: `checkpoints/phase9h_pre_corrections_2026-12-04/`. No asset added or removed; counts unchanged; V1, V2, P3_premium untouched.
- **Feature readability on darker skins (`kit/paint.ts` `resolveSkin`, `kit/render.ts` `drawFace`):** a strength `k` from the skin colour's luminance (0 for light brown and lighter, ~0.1 medium brown, ~0.6 dark brown, 1 deep brown, works for custom colours too). Ink features (eyes, brows, mouth line, ring-eye outlines) get up to 22% fuller eyes, 30% heavier brows, 22% heavier ink strokes, a near-black feature ink, and a thin crisp rim of the skin's own lifted tint under them. Skin colour, shading and blush are unchanged; lid shading and blush get no rim. (A blurred halo and an offscreen dilation were tried first and rejected: the halo washed features out in P3's depth of field, the dilation outlined the lid shading.)
- **Walk postures (`char/motion.ts`):** `Gait.posture` takes a preset (`upright`, `proud`, `neutral`, `forward`, `slouch`) or a custom `{ lean, head, arms, bob, runLean }`; it drives spine lean, head pitch, arm swing, vertical bob and extra run lean. `neutral` is now a straighter everyday walk (5° instead of the old 9°); `forward` keeps the head up so eager walkers look ahead, `slouch` lets it drop.
- **Posture selection (`kit/gait.ts` `walkStyleOf`):** scene activity (hurry, march, parade, strut, chase, flee, sneak, trudge, mope, stroll, explore) > explicit `walk` > `personality` text > profession > mood of the default expression > age > neutral. Cast distribution: 57 neutral, 40 forward, 33 upright, 14 proud, 9 slouch. New optional `CharacterDef` fields: `personality`, `walk`.
- **Character Agent support (`kit/agent.ts`):** `checkDef` (now shared with `scripts/kit_validate.ts`; also checks wrong-slot assets, walk style, height) and `describeDef`. `scripts/agent_compat_check.ts` + `examples/new_story_lighthouse_bakery/` (4 valid new-story characters + 1 deliberately broken one).
- **Review tooling:** sheet kind `gaits` (`kit/sheet.tsx`); lab scenes `k_corr_postures`, `k_corr_castwalk`, `k_corr_darkskin` (`kit/kitlab.ts`); `k_polish_walk` now uses derived postures.
- Unchanged by request: the eyepatch stays hidden when its eye faces away from the camera.
