# Terrain agent: terrain, landscape formations, roads (Phase 11D prototypes)

Owner files: `src/env/terrain/**`, `variants/terrain_*.json`, `review/terrain/**`, this file.

## 1. Architecture

```
src/env/terrain/
  blend.ts      surface-blend material (twoTone Lambert + wrapped onBeforeCompile), modes attr / auto / road
  relief.ts     elevation building blocks: plains, rolling, hummocks, micro, mountains, valley, dunes, terrace, escarp
  terrain.ts    heightfield builder: grid + skirt, exact height(), normals, splat rules, painted masks, macro tint
  protos.ts     10 terrain prototypes (ter_*) = recipe (relief x surface rule x 4 layers)
  rocks.ts      sculpted rock geometry (superellipsoid + chisel planes + strata + noise + sunk base) + rock materials
  landscape.ts  8 landscape formations (land_*)
  roads.ts      7 roads / pathways (road_*): ribbon cross-sections, deck / drape, kerbs, markings, edging, planks
  walk.ts       walkability + foot placement helpers for the assembler / Environment Agent
  preview.ts    "terrain_view" preview scene (registered in SCENES via ../scenes/registry)
```

### 1.1 Blend material (`blend.ts`)
- Built on `twoTone(new THREE.MeshLambertMaterial(...))`. twoTone's `onBeforeCompile` runs first; the wrapper then
  replaces only `<map_fragment>` (albedo blend) and appends to `<normal_fragment_maps>` (blended normal-map
  perturbation, world space -> view space). The P3 two-tone light, PCSS shadows, ink and AO are untouched.
  `customProgramCacheKey` = twoTone key + `tb1_<mode>_<layers>_<projections>`.
- Up to 4 layers, each a library material id (`mat_*`) sampled with its own metre tile (`tile x scale`), optional
  tint (hex or linear gains > 1 for brighter / olive-shifted grass), normal strength, height-blend bias.
- Projections: `xz` (world plan view), `uv` (mesh metre UVs, e.g. cobbles along a road), `tri` (world triplanar,
  rock on steep faces / boulders).
- Weight sources: `attr` (vertex attribute `aSplat`, CPU rules), `auto` (shader: base + up-facing dusting + optional
  snow line, merge- and instancing-safe for rocks), `road` (attribute `aRoad`: across coordinate + wear -> core /
  shoulder / ragged discard).
- Transitions: per-layer multi-scale fbm noise on the weights + height blend using each layer's albedo luminance as a
  height proxy (stones / blades poke through), then a narrow band -> ragged, material-aware edges, not linear smears.
- Anti-tiling: two samples per planar layer (second rotated 37 deg, x0.71, offset; normal rotated back) mixed by a
  low-frequency noise. Far falloff: beyond `far[0]` a x0.23 macro-scale sample is mixed in and normals fade.
- Texture contrast around the local mean (coarse-mip sample) for detail energy (P1 hf metric); albedo saturation
  control (`sat`, terrains 0.5, rocks 0.55); macro value / warm-cool variation (tens of metres) in the shader plus
  vertex colours (macro tint + cavity darkening) from the builder.
- Weather hooks: `ENVU.uWet` darkens, `ENVU.uSnow` settles snow on up-facing surfaces.

### 1.2 Heightfield builder (`terrain.ts`)
- `buildTerrain(spec, ctx)` -> Group (`userData.terrain = true`) with one mesh (flagged `keep`, added live by the
  assembler). Core spacing by lod 0.5 / 1.0 / 2.5 m (vertex cap 150k / 70k / 20k), `params.backdrop` forces far
  spacing and far falloff distances. `params.skirt` adds geometrically growing cells (x1.18) out to the horizon and
  `params.rim` lifts them so a ground-level camera never sees an edge (same mesh, no cracks).
- `userData.height(x,z)` is the EXACT piecewise-linear surface of the rendered triangles (alternating diagonals,
  same index buffer). `userData.heightFn` is the analytic field it was sampled from.
- Also `normal`, `slope` (deg), `weights`, `surface` (dominant layer name), `walkable(x,z,maxSlope)`, `layers`, `size`.
- Painted masks: `params.paths [{pts:[[x,z]..], width, layer, sink?, soft?}]` paint a layer with noisy edges and can
  sink the ground (worn tracks); `params.pads [{x,z,w,d,yaw?,layer?,flatten?,margin?,y?}]` flatten plots and paint
  them. `params.calm` (recipe) flattens relief around the centre (play area); `params.heightK` scales relief;
  `params.layers` swaps layer material ids (season / region variants).

### 1.3 Rocks (`rocks.ts`)
Superellipsoid (boxy) blob -> 10-14 random chisel planes (flat facets, crisp edges) -> optional strata ledges ->
two-scale 3D noise -> base sunk 12-45 % and flattened -> creased normals (40-50 deg) -> vertex colours (strata bands,
contact / underside darkening). Material: `rockMat(kind)` = auto blend, triplanar rock + up-facing dusting
(granite+grass, mossy, sandstone+sand, snowy, dry).

### 1.4 Roads (`roads.ts`)
Path resampled with a centripetal Catmull-Rom (0.33 / 0.5 / 1.0 m by lod). Cross-section columns are `drape`
(ground under each vertex + lift: soft paths) or `deck` (level cross-section at the smoothed highest ground: paved
roads, sidewalks, boardwalks). The outermost column is sunk 6 cm, so ribbons intersect the terrain (no depth step ->
no ink line along the ribbon edge), and the road material breaks core -> shoulder -> terrain with noise and discards
the shoulder in a ragged line. Hard edges only where they are real (kerbs, sidewalk faces, edging boards).
Ribbons carry `aRoad`, so they are flagged `userData.keep` (not merged by `mergeByMaterial`).

## 2. API for the location assembler / Environment Agent

```ts
terrain: { asset: "ter_rolling_valley_ky", size: [160, 160], params: { skirt: 250, rim: 12,
           pads: [{ x: 0, z: 0, w: 18, d: 12, layer: 2 }], paths: [{ pts: [[0, 8], [0, 40]], width: 2.4, layer: 2, sink: 0.05 }] } }
roads:   [{ asset: "road_dirt_footpath", path: [[0,0,8],[2,0,20],[0,0,40]], width: 1.4 }]   // ground is passed by assemble()
```
- Pass a road's polyline to BOTH the road and (optionally) the terrain `paths` (painted dirt under / around the road and
  a slight sink) for the most natural verge; the road alone already blends.
- Placement height: `assemble()` already uses `T.userData.height` (exact surface).
- Walkability (`walk.ts`): `surfaceOf(T)`, `isWalkable(S, x, z, { maxSlope: 32, noWalk: ["wet_mud"], waterY: 0 })`,
  `segmentWalkable(S, a, b)` (slope + max step 0.22 m), `sampleGround(S, x, z)` -> `{ y, normal, slope, surface, walkable }`,
  `footPlacement(S, x, z, yaw)` -> per-foot ground y / normal + pelvis drop, `walkGrid(...)` -> navigation mask.
  Characters: `standOn / walkOn(..., ground = S.height)` put each foot on the surface (motion.ts `onSurface`).
- Landscape formations are placed like any mesh (`pos` y added to terrain height); their bases are sunk, hills and the
  islet dip below y = 0 at their rims so they merge into any host terrain.

## 3. Registered entries (all `prototype: true`, `source: "original"`)

### Terrain (10; category minimum 6)
| id | relief | surface layers (rule) |
|---|---|---|
| ter_meadow_plains | plains + tussock hummocks + micro | meadow grass, dry-grass patches (20 m noise), bare soil (5 m noise + steep), lush lawn in hollows (curvature) |
| ter_rolling_valley_ky | wobbly valley floor (school / river flats) + rolling hills | lawn, meadow on the rising hills, dirt patches, triplanar rock on steep / outcrop noise |
| ter_forest_floor | gentle undulation + 3.5 m hummocks | leaf litter, moss on mounds, soil in hollows, grass in sunny gaps |
| ter_desert_dunes | asymmetric dunes (78 % windward, 22 % slip face), meandering crests | desert sand, pale wind-scoured crests (convexity), gravel pavement in troughs, rare red-rock outcrops |
| ter_beach_coast | shore profile (waterline y = 0 meandering), back dunes, swash ripples | dry sand, wet sand band (height), dune grass, shingle patches; seabed below 0 |
| ter_snow_field | rolling + soft drifts + mountains beyond 60 m | snow, blue snow in hollows, exposed dry grass on wind-scoured convex ridges, rock on steep |
| ter_farmland_patchwork | broad rolling | Voronoi fields (ploughed rows / stubble / pasture), noisy grass margins (hedgerow strips) of varying width |
| ter_rocky_upland | ridged hills + ESCARPMENT (cliff break with 3-5 ledged tiers) | grass, heath patches, scree on 16-26 deg, triplanar rock on steep / outcrops |
| ter_muddy_ground | plains + hummocks + puddle hollows | mud, wet mud in hollows, soil, grass tufts on high ground |
| ter_mountain_valley | 700 m: valley + ridged mountains (120 m) | grass floor, scrub band, rock slopes, snow above a noisy snow line (backdrop-capable) |

### Landscape formations (8; minimum 6)
| id | construction |
|---|---|
| land_boulder_cluster | 3-5 faceted boulders (one hero) + pebbles, mossy tops (`params.kind`) |
| land_cliff_escarpment | displaced profile grid: buried toe, leaning face with strata ledges + columnar breaks, lip, plateau sloping back; ends taper into the ground; talus blocks |
| land_mountain_range_backdrop | 4 ridge strips at increasing distance, higher and lighter / bluer per layer (aerial perspective), snow line per layer, no shadow casting |
| land_rock_arch | sculpted tube along an arch curve (thick legs, thin crown, strata, noise), talus |
| land_mesa_butte | flat-topped faceted block with strong strata bands, talus apron |
| land_cave_entrance | arched portal extruded 4.5 m deep and noise-sculpted, boulder mound over it, dark interior (2.6 x 3.4 m opening) |
| land_islet | heightfield island (terrain builder): wet sand edge, sand, grassy crown, rocks; waterline y = 0 |
| land_hill_outcrops | heightfield hill (rim below 0) + tilted strata slabs breaking through crest and flank, same dip |

### Roads / pathways (7; minimum 5)
| id | construction |
|---|---|
| road_dirt_footpath | drape ribbon: soil core -> dry-grass shoulder -> ragged discard into the terrain |
| road_farm_track | two wheel ruts (soil) with a raised grass median and grass margins (shoulder layer = grass) |
| road_gravel_path | gravel core, soil shoulder, timber edging boards in ~1.9 m segments (jittered) |
| road_cobble_street | deck ribbon (crowned), granite kerb stones ~1 m, raised flagstone sidewalks with skirt faces |
| road_asphalt_street | deck ribbon (crowned), dashed centre line (3 m / 3 m) + edge lines, concrete kerbs, concrete sidewalks |
| road_boardwalk | jittered planks (rare missing board) on stringers and posts sunk 25 cm, trodden mud ribbon below |
| road_stepping_stones | flat faceted slabs every ~0.72 m (jittered offset / yaw), sunk 45 %, on a worn soil trail |

## 4. Implemented vs planned

**Implemented (Phase 11D):** blend material (3 modes, 3 projections, noisy height blend, anti-tiling, far falloff,
texture contrast, saturation / gain, macro variation, wet / snow hooks); heightfield builder with lod, skirt + rim,
backdrop mode, exact `height()`, normals / slope / surface / weights / walkable, painted path + pad masks with
flatten / sink, `params.modify` hooks (added for the water module: `(x,z,h) => h'` or an array, applied after pads /
paths / rim and before grid sampling, so `userData.height` includes the carve); 10 terrains, 8 landscape formations,
7 roads; walkability helpers; `terrain_view` preview scene with terrain-aware characters.

**Planned (not built):** near-camera ground-cover (instanced grass clumps / tufts / flowers on NOINK, LOD by
distance; needed for the P1-1 hf >= 1.5 target on lawns, ideally shared with the vegetation agent); terrain-side
river / lake carving recipes (now possible through `modify`); hedgerow / fence lines along farmland cell borders
(P2-4, with the vegetation / props agents); road junctions and T-intersections; road-to-terrain flattening
(automatic pads under paved roads); per-layer seasonal palettes; texture arrays to go beyond 4 layers.

## 5. Measured performance
Validator (`npx tsx scripts/env_validate.ts terrain landscape road`, headless, lod 0, seed 1): **0 failures** for all
25 entries.

| id | tris (lod 0) | build ms |
|---|---|---|
| ter_meadow_plains | 115 200 | 644 |
| ter_rolling_valley_ky | 204 800 | 1 608 |
| ter_forest_floor | 80 000 | 481 |
| ter_desert_dunes | 156 800 | 1 554 |
| ter_beach_coast | 80 000 | 525 |
| ter_snow_field | 156 800 | 1 070 |
| ter_farmland_patchwork | 204 800 | 1 498 |
| ter_rocky_upland | 156 800 | 1 837 |
| ter_muddy_ground | 51 200 | 276 |
| ter_mountain_valley | 299 538 | 2 785 |
| land_boulder_cluster | 2 080 | 508 |
| land_cliff_escarpment | 8 240 | 277 |
| land_mountain_range_backdrop | 8 960 | 80 |
| land_rock_arch | 3 760 | 187 |
| land_mesa_butte | 4 680 | 197 |
| land_cave_entrance | 5 226 | 286 |
| land_islet | 3 282 | 55 |
| land_hill_outcrops | 5 618 | 92 |
| road_dirt_footpath | 2 156 | 9 |
| road_farm_track | 2 156 | 11 |
| road_gravel_path | 3 300 | 34 |
| road_cobble_street | 2 992 | 32 |
| road_asphalt_street | 3 364 | 24 |
| road_boardwalk | 7 876 | 95 |
| road_stepping_stones | 6 836 | 169 |

Terrains are built at lod 1 by the assembler (about a quarter of the lod-0 triangles). Builds are CPU-bound by the
per-vertex splat rule and cavity sampling (about 1-3 s at lod 0, 0.3-0.8 s at lod 1).

Renders (`measurements/env_render.csv`, 540 x 540, full P3 post chain): terrain_cmp 14 frames 17.5 s
(1 251 ms/frame median-incl., ~150 ms steady state after the first frame, 210k tris, 57 textures);
road_sheet 7 frames 2 648 ms/frame; land_sheet 8 frames 1 245 ms/frame; chars_blend 8 frames 1 759 ms/frame.
First frame of a session pays texture painting (~5-13 s). Min free RAM during my renders 330-580 MB (other agents
running in parallel).

Final sheet (terrain_cmp2, ground at NOINK) ground metrics (review/terrain/measure.py = analysis/reference/tools/metrics.py on the lower 45 % of ground-level
frames): hf 0.6-2.4 (meadow 1.77, beach 1.84, farmland 1.96, upland 2.36; forest 1.05, mud 0.63, snow 0.80),
saturation 0.39-0.73 (meadow 0.56, beach 0.56, dunes 0.39; forest / farmland / mud were 0.68-0.73 and were lowered
in the last pass), distinct colours 14-49 (target 60 not met by the ground alone).

## 6. Known weaknesses (honest)
- **Ground detail at grass scale** depends on the texture: lawns reach hf ~1.5-1.8 but distinct colours stay < 60 and
  there is no 3D ground cover yet; a close camera still sees a painted carpet. Ground cover is the next step.
- **Ground ink:** terrain and soft road ribbons are on the NOINK layer by default (micro-relief crests produced
  dashed ink lines at grazing angles). Side effect: the screen AO pass (which reads the ink buffers) does not darken
  the ground around objects; objects standing on the terrain get a full outline instead (reference-like). `params.ink
  = true` restores ground ink + AO for a terrain.
- **Heightfield cliffs** (upland escarpment) read as a smeared wall from a distance even with triplanar rock and tiers;
  use `land_cliff_escarpment` (real geometry) for hero cliffs.
- **Rocks:** shapes are better than spheres but still soft "pillow" chunks at boulder scale; strata ledges render as
  dark lines in shade; the mesa now reads as a rounded brick (too regular: needs stepped caprock + eroded talus slopes).
- **Roads:** cobble texture is high-contrast and busy; farm-track shoulders are slightly darker than the terrain;
  verge bands keep a near-constant width (noise breaks the edge, not the width).
- **Forest floor / mud** remain too dark (value 0.21 / 0.25 vs 0.35-0.45 for the others) and the forest litter is busy
  at close range; farmland ploughed fields are dark red-brown. The library ground textures for these are dark; next
  step is per-layer value remapping rather than gains.
- **Kentucky valley aerial** is still one dominant green (few land textures); the P2-4 land-use layer is not done here.
- Cliffs: the cliff escarpment's strata ledges render as dark blue bands in shade (busy).
- **Mountain backdrop** is too far for the studio sheet (fog); it is shown in the terrain comparison instead.
- Splat weights live on vertices (1 m at lod 1): very small painted features (< 2 m) are softened.

## 7. Expansion plan to the final minimums (30 terrain, 50 landscape, 40 roads)
Variants come from **parameter axes that change form or function**, not recolours:
- **Terrain (10 -> 30):** relief family (plains, rolling, valley, dunes, terraces, escarpment, mountains, basin,
  coastal shelf, river floodplain via `modify`) x climate surface set (temperate, arid, boreal, tropical, alpine,
  wetland, urban). Planned: terraced rice / vineyard hillside (terrace()), savanna (dry grass + red soil + termite
  mounds), tundra, salt flat with polygon cracks, canyon floor, volcanic ash / lava field, wetland / marsh (water
  hooks), river floodplain, lake shore, alpine meadow, quarry floor, urban park lawn with paths, paved plaza ground
  (pads), schoolyard (lawn + worn goal-mouth patches), battlefield mud with craters, autumn / winter versions of the
  meadow and valley (`params.layers` + `uSnow`), coastal cliff top, badlands, glacier.
- **Landscape (8 -> 50):** rock kind (granite, sandstone, basalt columns, limestone karst, volcanic, snowy) x form
  (boulder field, single erratic, tor, sea stack, arch, natural bridge, mesa, butte, hoodoo cluster, cliff face, overhang,
  cave mouth, rock shelter, gorge wall, scree cone, outcrop hill, islet, atoll, sandbar, river island, crater rim,
  waterfall lip (with water agent), distant range / hills / plateau backdrops with 2-5 layers, single hero peak,
  rolling-hill backdrop, coastal headland).
- **Roads (7 -> 40):** surface (dirt, gravel, cobble, sett, brick, asphalt, concrete, planks, flagstone, sand track,
  snow track) x profile (footpath, track, lane, two-lane street, avenue with median, highway shoulder, alley, garden
  path, mountain switchback, causeway, bridge deck approach) x edging (none, verge, kerb, kerb + sidewalk, edging
  boards, stone border, ditch, fence line). Plus junction / crossing / roundabout / driveway pieces and wear presets
  (ruts, potholes, puddles, cracked asphalt, overgrown).

## 8. Review outputs (review/terrain/)
- `terrain_comparison.png`: 10 terrains from the same ground-level camera (1.7 m eye, 14 m into the terrain, skirt 250 +
  rim 14), 4 aerials (valley, farmland patchwork, upland escarpment, dunes) and the mountain backdrop behind a meadow.
- `landscape_sheet.png`: 8 formations on the studio floor with the V3 dad for scale (the mountain backdrop is fogged out
  in the studio; see the last comparison tile).
- `roads_sheet.png`: 7 roads on the meadow terrain (seed 7) along the same S-curve, dad standing on the road.
- `characters_on_terrain.png`: standing on a 13-24 deg slope (valley, upland) and walking across uneven ground (forest
  hummocks, mud), feet on the exact surface.
- `blend_closeups.png`: transition close-ups (meadow dry patch / soil, valley grass, beach wet/dry/shingle, dune crests).
- `frames/` individual frames; `iter/` iteration renders; `make_sheet.py`, `measure.py` tools.
