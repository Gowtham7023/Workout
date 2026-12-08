# Environment development guide (Phase 11): shared rules for every development agent

Workspace: `C:\StoryVerse\_research\experiments\environment-test-01`, a copy of the accepted project-v3.
- Environment code lives in `src/env/`. Everything else (`src/videos/school/**`, the characters, the lighting) is **frozen**: import it, never edit it.
- Never touch `C:\StoryVerse\jensen-short\**`, `C:\StoryVerse\_backups\**`, `C:\StoryVerse\_research\references\**`, any checkpoint, or any read-only video.

## File ownership (no two agents edit the same file)
| Area | Owner | Files |
|---|---|---|
| core, materials, scene, assembly, scenes, locations, validator, render scripts | lead | `src/env/core/*`, `src/env/materials/*`, `src/env/scene/*`, `src/env/assembly/*`, `src/env/scenes/*`, `src/env/locations/*`, `scripts/*` |
| terrain, landscape formations, roads | terrain agent | `src/env/terrain/**` |
| water bodies, sky and weather presets | water/atmosphere agent | `src/env/water/**`, `src/env/atmos/**` (the lead owns `atmos/weatherfx.ts`; the agent may extend it) |
| buildings, architectural components | architecture agent | `src/env/architecture/**` |
| interiors, furniture | interior agent | `src/env/interiors/**` |
| trees, vegetation | vegetation agent | `src/env/vegetation/**` |
| props, vehicles | props agent | `src/env/props/**` |

- Each area's `index.ts` is that area's registry module: import your files there. `src/env/assets/index.ts` already imports every area.
- Need something in a lead-owned file (a new geometry helper, material or shared type)? Put a local helper in your own folder and mention it in your notes. Do not edit lead files.
- Review outputs go in `review/<area>/`. Agent notes go in `docs/agents/<area>.md`.

## Contracts (read the source: `src/env/core/types.ts`, `registry.ts`, `geom.ts`, `rand.ts`, `uniforms.ts`, `materials/library.ts`)
- **Register entries** with `register({ kind: "mesh", id, category, name, tags, periods, regions, settings, size, materials, anchors, source: "original", prototype: true, build })`.
  - ids are `snake_case` with a category prefix, e.g. `bld_`, `int_`, `tree_`, `veg_`, `ter_`, `land_`, `road_`, `wat_`, `fur_`, `veh_`, `prop_`, `sky_`, `wx_`.
- **`build(ctx)`** returns a `THREE.Object3D` and must be **deterministic**: use `rng(ctx.seed)` / `seedOf(...)`, never `Math.random`.
  - Honour `ctx.lod` (0 hero, 1 mid, 2 far) where triangle counts matter.
  - Read `ctx.params` for options: colours, material ids, dimensions, `ground(x,z)` for terrain height.
- **Units and orientation:**
  - metres, +y up; the asset's front faces **+z**;
  - origin = centre of the footprint at ground level (base at y = 0, or the validator flags it as floating or sunken); set `floats: true` only for things meant to hang or float.
- **Every mesh** casts and receives shadows (use `M(geo, mat)` from `core/geom.ts`). UVs are in **metres** (`box`, `bbox`, `cyl`, `lathe`, `extrude`, `tube`, `taper` already do this), so library materials tile at true scale.
- **Materials:** only `mat("mat_…")` (64 original procedural materials; `variants/material_ids.json` lists them) and `colorMat(hex, finish)` (finishes: paint, matte, plastic, enamel, metal, fabric, leaf, glass, emissive, rubber, ceramic).
  - Both go through shade.ts `twoTone`, so the **P3_premium lighting applies**.
  - Never use MeshStandardMaterial or MeshBasicMaterial for scenery.
  - Don't create raw Lambert materials without `twoTone`.
  - Vegetation wind: wrap a material with `withWind(mat, amp, baseY)` (`core/uniforms.ts`); animated water and weather read `ENVU.uTime`.
- **Animated parts** (doors, flags, water): set `obj.userData.update = (t) => …` (t in seconds, deterministic) and `obj.userData.keep = true` so the assembler doesn't merge them.
- **Interaction anchors** (`Anchor` in types.ts), in the asset's local frame:
  - seats: `{ kind: "sit", pos: [x, seatH, z], dir: facing, data: { seatH } }`;
  - beds: `"lie"`;
  - doors: `"door"` with `data: { width, swing: "in" | "out", hinge: "left" | "right" }`;
  - stairs: `"climb"` with `data: { stepH, stepD, steps }`;
  - tables and counters: `"place"` with `data: { w, d }`;
  - grips on carryable props: `"grip"`.
  - Furniture and interiors **must** have anchors.

## Character scale (approved V3 characters; measured standing heights)
| Character | Top of head | Shoulder | Hip | Head width |
|---|---|---|---|---|
| Kid (Jensen) | 1.19 m | 0.69 | 0.35 | 0.57 |
| Adults | 1.54–1.62 m | 1.01 | 0.51 | 0.55–0.72 |
| Tall teen (Roomie) | 1.83 m | 1.25 | 0.66 | 0.57 |

The heads are huge, so design around the characters, not real-world catalogues:
- seat height 0.42–0.45 m;
- table 0.70–0.74 m; counter 0.88 m;
- **door openings ≥ 0.95 m wide × 2.1 m tall** (a 0.72 m head must pass);
- ceilings 2.7–3.2 m; stair risers 0.17 m;
- desks for kids 0.60 m.

Always check scale with a V3 character next to the asset (`scaleChar` in previews).

## Visual quality bar (summary; full text in ENVIRONMENT_VISUAL_STANDARD.md)
- **Goal:** stylised but believable, matching the five reference videos — hand-finished, illustrated 3D with readable shapes, rich but controlled colour and real detail density — while complementing the flat-shaded ink-outlined cartoon characters, never overpowering them.
- **Structure over texture:** real geometry for the things that read at a glance (roof overhangs, window reveals and sills, door frames, trims, steps, beams, mullions, gutters, chimneys, fence posts, table legs, drawer fronts). Texture alone is not detail.
- **Bevel edges** (`bbox` bevel 0.01–0.04 m): crisp ink silhouettes and light-catching edges. Avoid perfectly sharp CG boxes everywhere.
- **Natural variation:** seeded jitter of proportions, small rotations (0.5–2°), colour jitter, wear. No two scattered instances identical (seed variants + scale/yaw jitter). Nothing perfectly grid-aligned unless it is man-made and meant to be.
- **Calibrated colour:** mid-value, moderately saturated albedos. The P3 sun multiplies albedo by ~1.5; library textures are already calibrated (saturation ×0.86, value ×0.95). For `colorMat`, prefer muted, slightly warm colours (paint `#c9b48a`, not `#ffd000`); never pure white or black (whites ~`#ece6d8`, darks ~`#2e2a2c`).
- **Silhouettes and readability:** characters must stay readable in front of the asset. Avoid high-frequency, high-contrast detail at character-head height in the busiest areas, and keep big flat surfaces calm.
- **No floating, no sinking, no unintended intersections.** Objects meet the ground with a base, foot or plinth; doors sit in their frames.
- **Budgets:** see `TRI_BUDGET` in `scripts/env_validate.ts`. Use `lod` and instancing for anything repeated.

## Previews and checks (an 8 GB RAM laptop: be frugal)
1. Type check: `node scripts/check.mjs`. This serialises tsc across agents; never run several tsc at once.
2. Headless validation: `npx tsx scripts/env_validate.ts <category or id prefix>`. It must pass with **0 failures** for your entries.
3. Renders: write a job file `variants/<area>_*.json` and run `node scripts/envrender.mjs variants/<area>_x.json`.
   - The script holds a machine-wide **render lock**, so renders from all agents run one at a time; it waits automatically.
   - Neutral asset sheet: `{ "name": "bld_a", "comp": "EnvSheet", "scene": "assets", "args": { "ids": ["bld_…", …], "scaleChar": "dad", "az": 32, "el": 14 }, "frames": [0, 1, 2], "scale": "1/2", "out": "review/architecture" }`. Frame i shows ids[i] on a studio floor at a 3/4 view, through the full P3 post chain (ink, AO, grade).
   - Optional args: `az` / `el` / `fov`, `seed`.
   - Materials: `{ "comp": "EnvSheet", "scene": "materials", "args": { "ids": [...] } }`.
   - Use scale 1/2 for iteration and 2/3 for final sheets. Look at the PNGs with the Read tool and judge them honestly.
   - Combine tiles into contact sheets with Python PIL (labels with `ImageFont.truetype("arial.ttf", 20)`).
4. Don't start more than one render job at a time yourself.
   - Keep jobs under ~40 frames.
   - Never delete files you didn't create.
   - Don't kill processes you didn't start; a render that seems stuck may be another agent's.

## Definition of done for a prototype asset
- Registered with `prototype: true` and complete metadata (tags, periods, regions, settings, size, materials, anchors).
- The validator passes and the type check is clean.
- Previewed at a 3/4 view, next to a V3 character where scale matters, and visually reviewed by you:
  - shape language;
  - variation between seeds;
  - believable proportions;
  - no floating parts;
  - reads well under P3 lighting with ink.
- `docs/agents/<area>.md` separates **implemented** from **planned**, records known weaknesses honestly, and outlines how the area will scale to the final mandatory counts (expansion plan, parameter axes that create *meaningful* variants, not recolours).
