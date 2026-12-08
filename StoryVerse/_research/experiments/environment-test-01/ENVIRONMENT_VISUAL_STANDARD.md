# Environment visual standard (Phase 11C)

This is the unified art direction for every StoryVerse environment.
- It is derived from `PHASE_11_ENVIRONMENT_REFERENCE_ANALYSIS.md`: 108 reference frames compared with 35 V3 frames.
- It is constrained by the frozen characters and the approved P3_premium lighting.
- Measurable targets can be checked with `analysis/reference/tools/` on new renders. They are **gates, not proof of quality**: final judgement is visual, side by side with the references.

## 1. One-sentence direction
> Stylised but believable, illustrated 3D worlds: real structure and chunky, hand-finished surface detail; calm mid-values and muted, deliberate palettes; layered depth with haze. Everything serves readable flat cartoon characters in front.

## 2. What we keep from V3 (measured at or near reference level)
- P3 soft shadows and the golden-hour grade.
- Aerial haze: the far/near saturation ratio is already as strong as REF-04's.
- World ink lines.
- Depth of field in close-ups.
- Brick and shutter façade texturing, wood planks and tiles.

## 3. Rules and targets

| # | Rule | Measurable target (reference median) | V3 baseline |
|---|---|---|---|
| 1 | **Ground is drawn, not flat**: mixed hues, blades or tufts, flower specks, pebbles, ruts | ground hf ≥ 1.5 (2.42), colours ≥ 60 (97), saturation 0.40–0.60 (0.48) | 0.31 / 16 / 0.89 |
| 2 | **Soft surface transitions**: verges, worn edges, ruts, wet bands; no hard ribbon edges | no straight hard edge > 1 m between two ground surfaces | many |
| 3 | **Openings have depth**: reveals, sills, lintels, frames on every window and door; no painted windows | 3D reveal on every window | painted |
| 4 | **Broken rooflines and clustered buildings**: chimneys, dormers, towers, neighbours; never one box alone in a field | ≥ 2 roofline breaks per building | few |
| 5 | **Dressed spaces**: props tell the story | outdoor ≥ 8 prop types per wide (8–14); rooms ≥ 8 (6–10) | 0–3 / 2–5 |
| 6 | **No dead ceilings or walls**: trims, beams, fixtures, shelves, a light gradient or pool | interior top third ≤ 55 % featureless (48 %) | 78 % |
| 7 | **Practical lights in interiors**, built as environment meshes (emissive fixture plus a soft pool decal); P3 itself is not modified | ≥ 1 visible lamp and pool per interior shot | 0 |
| 8 | **Characters separate by value and hue**: no cream/peach walls at head height behind faces | face/background ΔE76 ≥ 25 (40) | 13 |
| 9 | **Controlled colour**: a 2–3 hue scheme per environment, monochrome-plus-accent allowed; nothing oversaturated, the foreground ground plane especially | frame saturation 0.40–0.55; near-band saturation ≤ 0.65 (0.50) | 0.85 near band |
| 10 | **Depth planes**: foreground framing element (branch, rail, doorframe, banister), character midground, set background, hazed far background | 3–4 planes in wides | 2 |
| 11 | **Natural variation**: no repeated silhouette within a frame; jitter in proportion, rotation, colour and wear; crops not on a strict grid | no identical tree or building silhouette in one frame | repeated |
| 12 | **Ink**: world silhouettes and major creases inked. Dense ground cover (grass, flowers, small leaves) on the NOINK layer, otherwise it reads as black stubs. Bevelled edges below ~50° don't ink, so use bevels where a soft highlight is better than a line. | ink on ground regions 1–3 % (2.1 %) | 0 % |
| 13 | **Material scale**: metre-based UVs everywhere. Stylised units slightly chunkier than real (bricks, cobbles, planks) near the camera. No stretched textures, no visible repetition. | — | — |
| 14 | **Darks**: allow deeper darks in interiors and shadowed set pieces | black point p5 ≈ 0.12 | 0.20 |
| 15 | **Scale**: designed around characters with large heads (adult top of head 1.6 m, head 0.55–0.72 m wide) | doors ≥ 0.95 × 2.1 m, seats 0.42–0.45 m, tables 0.70–0.74 m | — |

## 4. Materials (implemented in `materials/`)
- **All materials are original procedural paintings** with height → normal maps, rendered through twoTone (P3).
- **Albedo calibration:** saturation ×0.74, value ×0.94 on every painted texture (`core/tex.ts CALIB`). The P3 sun multiplies albedo by about 1.5, and the analysis found V3's ground saturation at 0.89 against 0.48 in the references.
- **Colour materials** (`colorMat`) always carry a subtle painted texture. A flat untextured colour reads as CG plastic.
- **Metal** has specular highlights; **glass** shows a reflection or what lies behind it; **fabric** shows weave, folds or tufting; **wood** has inked seams and streaky grain.

## 5. Avoid
- Empty backgrounds and dead planes.
- Identical repeats and grid placement of natural things.
- Perfect CG geometry everywhere.
- Plastic sheen.
- Oversaturation, especially the ground near the camera.
- Photorealism and photographic textures.
- High-contrast busy detail at head height.
- Floating, sunken or intersecting objects.
- Stretched or tiling textures.
- Copying any reference design or text (see the analysis, §9).
- REF-05's un-inked game-engine look.
- Near-black frames outside mood or night scenes.
