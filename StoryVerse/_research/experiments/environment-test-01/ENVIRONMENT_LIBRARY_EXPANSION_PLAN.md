# Environment library expansion plan (after prototype approval only)

**Status:** this is a plan only; nothing in it is built yet. The library will **not** be expanded until the user approves the Phase 11D prototypes.

The per-area detail is in each development agent's notes, `docs/agents/*.md`, in the "expansion plan" section.

## Counts: prototypes now vs mandatory final minimums
| Category | Registered now | Final minimum | Still to build |
|---|---|---|---|
| Terrain types | 10 | 30 | 20 |
| Buildings and architectural designs | 15 | 150 | 135 |
| Interior templates | 6 | 75 | 69 |
| Tree designs | 14 | 60 | 46 |
| Vegetation assets | 21 | 100 | 79 |
| Roads and pathways | 7 | 40 | 33 |
| Water configurations | 7 | 30 | 23 |
| Landscape formations | 8 | 50 | 42 |
| Furniture | 30 | 250 | 220 |
| Vehicles | 9 | 75 | 66 |
| Environmental props | 47 | 500 | 453 |
| Materials and textures | 64 | 150 | 86 |
| Sky presets | 8 | 30 | 22 |
| Weather presets | 8 | 20 | 12 |
| Premade locations | 8 | 100 | 92 |
| **Total** | **262** | **1660** | **1398** |

The live numbers are in `ENVIRONMENT_ASSET_REGISTRY.json`. Regenerate it with `npx tsx scripts/export_registry.ts`.

## Rules that keep the count honest
1. **Every counted entry must differ structurally or functionally.** The difference has to be one of:
   - shape or proportions;
   - components;
   - construction period or region;
   - anchors and use;
   - behaviour (animated, moving surface, weather response).

   Colour-only variants are seed parameters, not entries. The one exception is the materials category, where a different finish or colour preset with its own painter parameters is allowed.
2. **Near-duplicates are found automatically.** A validator extension compares the bounding box, triangle count, components used and the tag set. Any entry closer than a threshold to another is flagged for review before it counts.
3. **Every entry passes the existing gates:**
   - `env_validate.ts` (ids, metadata, references, floating, anchors, determinism, budgets);
   - a preview render reviewed visually against the reference sheets.
4. **Batches mirror the character phase:** about 40–80 entries per batch, then sheets, the validator and a checkpoint, then review.

## Expansion axes (what makes new entries meaningful)
- **Terrain (+20):**
  - regional relief: karst, tundra, savanna, steppe, rice terraces, volcanic, badlands, bog, river delta, glacier edge;
  - urban ground: plazas, cobble squares, rail yards;
  - seasonal layer sets: autumn litter, spring mud, frost.
- **Buildings (+135):**
  - Use the period × function matrix from `docs/agents/architecture.md`:
    - periods: ancient, medieval, renaissance, Victorian, industrial, early 20th century, mid-century, modern, futuristic;
    - functions: house, terrace, shop, school, hospital, office, factory, barracks, palace, church/temple, station, farm buildings.
  - Add regional styles: East Asian, South Asian, Middle Eastern, Latin American, Nordic.
  - Each new design is a new massing, roof form or opening system, not a retexture.
- **Interiors (+69):**
  - every room type in the brief (hospital ward, prison, barracks, gym, warehouse, palace hall, laboratory, shop, office floor) in two or three periods each;
  - layout variants: different footprints, door and window walls, and camera cuts.
- **Trees (+46):**
  - species by biome: tropical, boreal, Mediterranean, savanna, East Asian (ginkgo, bamboo grove, pine bonsai-shape);
  - growth stages, plus pollarded or hedgerow forms.
- **Vegetation (+79):**
  - crops by region and season;
  - garden plants, aquatic plants, desert succulents, alpine flora, climbers, grasses by biome, and forest-floor layers.
- **Roads (+33):** period and region pavements, rail tracks, bridges' approaches, stairs and ramps, alleys, trails, desert tracks, boardwalk variants.
- **Water (+23):** canal, harbour, fountain pool, rapids, hot spring, frozen lake, tide pools, flooded street, irrigation ditch, delta channels.
- **Landscape (+42):** sea stacks, canyons, glaciers, volcano, waterfall cliffs, dunes ridge, karst towers, terraced hills, quarry, crater.
- **Furniture (+220):** by room type and period (Victorian parlour, mid-century office, modern kitchen, medieval hall, palace, hospital, laboratory, gym, prison, barracks), each with anchors.
- **Vehicles (+66):** by period and region: carriages, rickshaws, trams, steam train cars, aircraft on the ground, boats, emergency vehicles, buses, military vehicles, futuristic vehicles.
- **Props (+453):** families by domain:
  - home, school, office, market, farm, workshop, harbour, medical, military, palace, travel, food, signage;
  - each family is covered for 3–5 periods, so that story-telling props exist for any setting.
- **Materials (+86):** regional masonry (adobe, rammed earth, tatami, lacquer, terrazzo), wallpapers, fabrics, metals, worn variants, wet variants.
- **Sky (+22) and weather (+12):** sky by latitude and season, cloud types, hazes; drizzle, hail, heatwave haze, sleet, monsoon. The P3 compatibility rules stay in force.
- **Locations (+92):**
  - each brief archetype × 3–4 periods or regions, assembled only from validated assets;
  - plus the planner (`agent/interface.ts planLocation`) for automatic drafts, which are then curated.

## Prerequisites before large-scale expansion
1. **Baked texture cache.** Large locations take 30–55 s to start because textures are painted at load. Painting at most once per machine removes this startup cost.
2. **Land-use layer for valleys** (P2 in the reference analysis).
3. **Near-camera grass clumps and deeper ground detail**, to meet the reference target of 60 or more distinct ground colours.
4. **Distance level-of-detail switching inside one location**, and impostors for dense forests.
5. **RAM headroom.** Locations with 150–190 textures leave 330–650 MB free RAM during render on this laptop. Full expansion needs texture-size budgeting per location.
