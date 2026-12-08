# Environment architecture (Phase 11B investigation and decision)

Workspace: `C:\StoryVerse\_research\experiments\environment-test-01`. Accepted project-v3, V1 and V2 are untouched.

## 1. Constraints that decide the architecture
- **Look:**
  - The characters are flat-shaded, ink-outlined 2D cards (frozen).
  - The world is lit by the approved **P3_premium** model: two-tone sun/shade bands injected into Lambert/Phong (`shade.ts twoTone`), PCSS soft sun shadows, SSAO, a world-only ink pass, lens blur, and a Neutral tone map with per-environment grade looks.
  - The environment system must render through this chain unchanged.
- **Renderer:** three.js inside Remotion. The same frame must render identically in any order, so everything is deterministic and seeded.
- **Hardware:** a Windows laptop with 8 GB RAM (1.0–2.0 GB free while working) and an integrated GPU shared with system memory. Renders run sequentially.
- **Licensing:** original assets, or properly licensed ones. No paid packs.

## 2. Options investigated
| Technique | Quality for our style | Flexibility (new stories, periods) | Speed / memory here | Verdict |
|---|---|---|---|---|
| Hand-built three.js geometry per scene (what V1–V3 did) | good where effort was spent, otherwise boxes | low: every place is rebuilt by hand | cheap | replaced by modular components |
| **Parametric modular components** (walls with real openings, windows, doors, roofs, trims, stairs, furniture parts), assembled from specs | high: real structure catches P3 light, ink outlines follow real edges | **high**: periods and regions become parameter sets and component choices | merged per material → few draw calls | **chosen (core)** |
| Procedural terrain (heightfield + multi-layer splat blending in the two-tone shader) | high with blending and macro-variation | high: terrain types are configurations | one mesh, a few textures | **chosen** |
| Instanced vegetation (seed variants × instancing, Poisson-disc scatter) | high if variants differ and dense ground cover skips ink | high | measured below: instancing avoids a draw-call explosion | **chosen** |
| Procedural **painted** textures (canvas, original), metre-based UVs, height → normal maps | stylised, matches the illustrated look; texel scale identical everywhere | high: 64 materials from 12 painter families with parameters | startup cost (see §3); GPU memory managed by lazy creation and 512/1024 sizes | **chosen** |
| Photographic or PBR texture sets (e.g. CC0 libraries) | photoreal; clashes with flat characters | medium | larger files, downloads | **rejected for the base look**. Permitted for future reference work only, with license records |
| PBR `MeshStandardMaterial` | bypasses the approved two-tone light (§3: darker, flat, wrong shadow colour) | n/a | similar speed | **rejected** (would break P3) |
| Stylised custom shaders (wind, water, terrain splat, rain wetness) | needed for motion and blending | high | negligible cost | **chosen, always layered on twoTone** |
| Layered illustrated backdrops (2D cards for very far hills/skylines) | flatter but convincing beyond ~150 m with haze | high | cheapest | **chosen as a far-LOD option only** |
| Hybrid 2D/3D (2D cards for characters and effects, 3D world) | already the V3 approach | — | — | kept (characters frozen) |
| External 3D model packs (glTF) | style mismatch, licensing overhead | low | loader + memory | not used. The registry supports `source: {name, url, license}` if ever needed |

## 3. Measured benchmark (same test street, same camera, full P3 chain, 540×960, this laptop)
`src/env/scenes/bench.ts`; images in `review/bench/bench_compare.png`; raw data in `measurements/env_perf.jsonl` and `measurements/env_render.csv`.

| Variant | Median frame | First frame (startup incl. texture painting) | Draw calls (all passes) | Triangles | Textures | JS heap | Min free RAM |
|---|---|---|---|---|---|---|---|
| flat colours | 220 ms | 3.3 s | 420 | 122.5 k | 33 | 179 MB | 1529 MB |
| painted albedo, no relief (V3 approach) | 202 ms | 15.4 s | 420 | 122.5 k | 40 | 190 MB | 1496 MB |
| **library: albedo + normal maps (chosen)** | 233 ms | 16.7 s | 420 | 122.5 k | 46 | 190 MB | 1576 MB |
| PBR standard material | 212 ms | 15.8 s | 420 | 122.5 k | 47 | 190 MB | 1668 MB |
| library, 2400 grass tufts NOT instanced | 253 ms | 15.5 s | **696** | 89 k* | 46 | 202 MB | 1662 MB |
| library + 2D backdrop card for far hills | 199 ms | 15.5 s | 422 | 122.5 k | 47 | 190 MB | 1773 MB |

\* Individual tufts are frustum-culled separately, so fewer triangles but far more calls. The instanced variants draw all tufts in one call per pass.

**Findings**
1. **Texture detail is almost free per frame.** Normal maps cost about +15 % frame time over flat colours. Frame time is dominated by the post chain (ink, AO, lens) and the 4096² PCSS shadow map, not by scenery materials.
2. **Startup is the real cost of procedural textures:** about 1.7 s per 1024² material painted in the browser (12–13 s for 7 materials).
   - Mitigations, implemented: lazy creation (only materials a scene uses are painted), 512² for props and 1024² only for hero surfaces, and per-session caching.
   - Planned: a disk cache that bakes the canvases to PNG once and loads them from `public/`. It is identical output, about 10× faster startup.
3. **Instancing matters for vegetation:** draw calls grow with every non-instanced object and every pass (main, shadow, ink). Scatter uses instancing by default.
4. **PBR breaks the approved look:** darker, colder shading and no two-tone banding. Never used for scenery.
5. **Ink on dense ground cover is a visual bug:** each grass tuft gets an outline and the meadow reads as black stubs. Dense small vegetation goes on the `NOINK` layer. Trees and large plants keep their silhouette lines.
6. **2D backdrop cards** are slightly cheaper but visibly flatter. Use them only beyond about 150 m inside haze (far LOD).
7. **RAM:** a full-quality render session keeps about 1.5 GB free with the user's other applications open. Heavy jobs stay sequential (a machine-wide render lock).

## 4. Chosen architecture (implemented in `src/env/`)
```
core/        types (registry metadata, anchors, minimums), registry (index + queries), rand (seeded PRNG, noise, fbm,
             ridged, domain warp, Poisson-disc), geom (metre-UV box/bevel box/cyl/lathe/extrude/tube/taper/blob,
             vertex colours, merge-by-material), tex (procedural painting toolkit + normal maps + P3 albedo calibration),
             uniforms (ENVU time/wind/wet/snow + withWind vertex patch)
materials/   painters (wood, brick, stone, plaster, concrete, asphalt, metal, glass, fabric, leather, paper, ground,
             roof, tiles, marble, bark) + library (64 registered materials, colorMat finishes) — all through twoTone
terrain/ water/ atmos/ architecture/ interiors/ vegetation/ props/   category modules (development agents)
assembly/    schema (LocationConfig) + assemble (terrain-aware placement, scatter with instancing, collision
             footprints, world anchors, walkability, animated updates, deterministic continuity)
scene/       EnvWorld (P3 lighting host, sky, fog, clouds, weather, characters) + EnvView (same post chain as V3)
             + cast (approved characters: stand/walk/sit/climb on terrain via motion.ts onSurface)
scenes/      preview scenes (asset sheets, material swatches, benchmark, named test scenes)
agent/       Environment Agent interface (brief -> requirements -> selection -> plan -> validation -> report)
scripts/     envrender.mjs (render lock, RAM/disk preflight per job, timings), env_validate.ts, check.mjs
```
**Data flow:**
1. A story need becomes a `SceneBrief`.
2. The brief yields `LocationConfig` data.
3. `assemble()` turns it into a three.js scene plus height, footprints, anchors and walkability.
4. `EnvWorld` renders it through the P3 chain (`EnvView`), with V3 characters placed by `scene/cast.ts`.

**Lighting boundary:**
- The environment system never edits `src/videos/school/*`.
- Sky and weather presets only use compatible multipliers: sky stops, cloud palette, camera-relative sun az/el inside the day or golden preset, fog distance and colour, and `tone.lit/shade/sat/lambert` multipliers.

## 5. Implemented vs planned
**Implemented:**
- core modules;
- 64 materials and 11 colour finishes;
- registry and validator;
- assembly and scatter;
- P3 scene host and compositions;
- render harness with lock, preflight and perf probes;
- agent interface;
- benchmark.

Category systems are reported by each development agent in `docs/agents/*.md`.

**Planned:**
- a baked texture disk cache;
- distance-based LOD switching inside one location;
- navmesh pathfinding;
- impostors for very dense forests;
- a lighting phase for night and interior practical lights (not allowed in Phase 11).
