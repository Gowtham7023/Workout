# StoryVerse Kit — character architecture (Phase 9H)

Workspace: `C:\StoryVerse\_research\experiments\modular-character-system-01`. It is a copy of character-test-01, which itself came from project-v2, so P3_premium lighting and the R1 rig are intact. V1 and V2 were not modified.

## 1. Approaches investigated

| Approach | Verdict | Why |
|---|---|---|
| Static layered SVG files per view | Partly adopted | Excellent drawing quality, but there is no in-between for turns and no live expressions. The registry still exports per-view SVG previews of every part. |
| High-resolution transparent textures per view | Rejected | Blurry under camera zoom, heavy, and hard to recolour (skin and hair need runtime colour). Faces still need code. |
| Pure procedural geometry (R1/R2) | Rejected as the main approach | Consistent turns, but the shapes looked mechanical ("helmet" hair). That is the user's main complaint. |
| **Hybrid: authored vector parts per view + view morphing + R1 rig** | **Selected** | See below. |

## 2. The selected architecture

1. **Authored vector parts.** Every component is authored as control-point outlines for four views (front, three-quarter, side, back), in a normalised space:
   - head units: the head's half-width = 1;
   - torso units: torso half-widths, with y running 0 to 1 from the shoulders to the hem.

   Outlines are smoothed with Catmull-Rom splines, and corners can be marked sharp (`kit/shape.ts`). Drawing is done with `Path2D` on the character card, so quality holds at any resolution, including the 1440x2560 final.
2. **View morphing.** Each view is resampled by arc length to 72 points:
   - every shape starts at its topmost point;
   - every closed shape has the same winding.

   A head yaw of, say, 63° then blends the three-quarter and side drawings point by point. This gives continuous turns with no pops. The left-facing views are mirrored, with the winding preserved.
3. **Surface wrapping.** Flat details on the torso are authored once on the front and wrapped around a cylinder for the other views. This covers buttons, belts, lapels, ties, pockets, stripes and straps. They stay attached and move consistently while turning, so there is no floating clothing.
4. **Silhouette extensions** are authored per view: skirts, coat tails, tunics, robes. They are drawn over the torso, with the outline drawn only outside the torso silhouette, so the garment reads as one piece.
5. **Head group with z-order and occlusion rules.** Back hair is drawn behind the head, then skin, face, facial hair, cap hair, glasses, hat. The back view has its own z overrides; for example, a bun is drawn in front.
   - Hats declare a `covers` region; hair layers marked `mask: "hat"` are clipped there, so hair never intersects a hat.
   - The face is clipped to the head, so features never float outside it.
   - The face fades out between side and back, so features never appear on the back of the head.
6. **Part fitting.** Head parts are authored on the reference head H01 and refitted to every head shape: crown, jaw and width scaling per view.
7. **Rendering style**, from measurements of the reference video (`analysis/reference_kit/REFERENCE_KIT_ANALYSIS.md`):
   - a plum-brown ink outline weighted toward the shadow side, using a light-offset ink underlay;
   - soft dimensional shading that falls off toward the shadow (blurred shifted fill plus a faint reflected rim);
   - thin ink limbs about 0.04 head widths thick, with tiny ink hands and feet;
   - a lid-and-pupil eye design with short tapered brows.
8. **Rig.** The proven R1 rig (`char/rig.ts`, `char/motion.ts`) is reused unchanged:
   - two-bone IK with world-locked feet;
   - gestures, look-at, talking, blinks, sit, turn, push-up;
   - plus a new jump.

   The kit renderer (`kit/render.ts`) consumes the same solved skeleton and plugs into the existing in-engine card (`char/actor.ts`), so P3 lighting, contact shadows and depth sorting all work unchanged.

## 3. Files

| File | Role |
|---|---|
| `kit/shape.ts` | Vector core: splines, resampling, view sampling and morphing, mirroring, SVG export |
| `kit/paint.ts` | Ink, shading, light-weighted outline, the skin tone system (12 presets plus custom colour and undertone), 22 hair colours |
| `kit/types.ts` | `Part`, `PartLayer` and `CharacterDef`: the contract shared by assets, registry, renderer and the future Character Agent |
| `kit/assets/heads.ts` | 6 head shapes, each with per-view contours and face anchors |
| `kit/assets/bodies.ts` | 8 body types: torso contours plus proportions |
| `kit/assets/hair.ts` | 100 hairstyles × 4 views (cap, back, extra masses, shaved tint, clipped detail strokes) |
| `kit/assets/accessories.ts` | 90 accessories: glasses, face, ear, hair, neck and torso families (torso pieces can sit behind the body) |
| `kit/assets/wardrobe.ts` | Outfit garment-template system: 34 bases x 17 patterns x details -> 502 outfits, all wrapped to 4 views |
| `kit/assets/hats.ts` | 68 hats built in a small 3D space (crowns, brims, bands, features, tubes, balls, wraps) and projected into the four views |
| `kit/assets/facial.ts` | 33 facial-hair designs authored in the front view and wrapped to 3/4 and profile |
| `kit/assets/footwear.ts` | 30 footwear designs in foot-local space (work in every view and pose; boot shafts follow the shin) |
| `kit/assets/headwear.ts` | 11 hats, 7 facial-hair designs, 3 glasses, 4 head accessories |
| `kit/assets/outfits.ts` | 14 outfits (plus the blank base), 4 body accessories |
| `kit/registry.ts` | Index of all parts |
| `kit/characters.ts` | 3 base candidates plus 19 prototype characters |
| `kit/render.ts` | The renderer |
| `kit/sheet.tsx` | Preview sheets |
| `kit/kitlab.ts` | Motion tests in the story sets |
| `scripts/kit_validate.ts` | Counts, duplicates, missing views, reference checks |

The validator also writes `assets/registry.json`, `assets/svg/*.svg` and `characters/*.json`.

## 4. What is implemented vs planned
- **Implemented:** all of the above.
- **Planned:** see `ASSET_LIBRARY_EXPANSION_PLAN.md`. Library counts are far below the mandatory minimums by design; this is the approval gate before mass production.
