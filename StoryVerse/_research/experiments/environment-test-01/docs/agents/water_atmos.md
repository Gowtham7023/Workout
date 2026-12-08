# Water & atmosphere (Phase 11D prototypes)

Owner: water / atmosphere agent. Files: `src/env/water/**`, `src/env/atmos/**` (incl. the extended `atmos/weatherfx.ts`),
`variants/water_*.json`, `variants/atmos_*.json`, `review/water/**`, `review/atmos/**`.

**Lighting rule kept.** Nothing here replaces P3_premium:
- water is coloured with on-screen target colours pre-inverted through the Neutral tone map (`untone`) and lit only by
  the P3 sun visibility (`shade.ts` LFB), exactly like V3's river (`world.ts` WATER_DECL / WATER_COL);
- sky and weather presets use only the documented compatible parameters (gradient stops, cloud palette / count /
  height / size, camera-relative sun az/el near the preset, fog colour / distance multipliers, tone lit / shade / sat /
  lambert, weather overcast / fogK / wind / wet / snowCover / particles);
- the only "new" light effect, the lightning flash, is a brief multiply of the same TONE lit / shade values.

---

## 1. Architecture

### Water (`src/env/water/`)
| File | Role |
|---|---|
| `shader.ts` | `waterMaterial(look: WaterLook)`: the stylised P3 water material (one per body). |
| `shapes.ts` | Shore functions (signed distance > 0 in water), surface meshes (`gridSurface`, `ribbonSurface`), `carve()` for terrain, `bakeGround()`. |
| `paint.ts` | Textures: V3's approved ripple-mark painter (`waterMarks`, reused) and a new tileable foam "lace" (Worley edges / blobs / streaks). |
| `bodies.ts` | The registered configurations, palettes (`PAL`), shore registry (`WATER_SHORE`). |
| `preview.ts` | Scene `water_view` (one carved test world per body). |

**Shader (per fragment), in order:**
1. Depth ramp: shallow → mid → deep (`1 - exp(-depth / depthK)`). This gives at least 3 tonal bands, plus an optional river bed (library texture) showing through the shallows.
2. V3 grazing-angle far colour, mixed toward `fogColor`. Water therefore reflects the horizon colour of whatever sky or weather preset is active.
3. V3 ripple marks (crest, trough, glint) scrolling with the flow, plus a second crosswise layer for lakes and the ocean.
4. Sun glints: the marks inside a reflection lobe around the P3 sun direction. This gives the golden-hour "sun path".
5. Foam:
   - soft shore lace with lapping;
   - a solid rim exactly at the shore;
   - surf lines rolling to the shore (ocean);
   - flow streaks (banks, rapids);
   - rock wakes and plunge foam (per-vertex `aW.z`).
6. Rain rings when `ENVU.uWet > 0.3`, swamp scum patches, and waterfall sheet mode (`WATER_FALL`: streaks falling down, torn edges).
7. Overcast follow-up. Water brightness and shadow contrast track the TONE lit / shade values that the compatible multipliers already changed, so water darkens and flattens under overcast or storm with no extra data.
8. Day vs golden palette, chosen automatically from the TONE lit colour (blue/red ratio). Each body carries both palettes (V3 river values are the reference pair).

**Per-vertex data** `aW = (depth m, signed shore distance m, foam boost, turbulence)` is baked from the shape. On the first `userData.update` after placement, `bakeGround` compares the world-space surface with `params.ground`:
- **Carved mode** (real depth > 0.3 m somewhere): depth comes from the terrain, and shore foam sits where water actually meets ground.
- **Flat mode** (otherwise): virtual bowl depth is used, and fragments outside the nominal outline are discarded.

Every surface mesh has `userData.keep = true`: the custom attribute would be lost by `mergeByMaterial`. Water surfaces receive shadows but do not cast them (no self-shadow on submerged terrain).

**Carving contract for terrain / locations.** Each entry exposes `WATER_SHORE[id](params, seed) → { sd, depth, under, land }`. `carve(T, sd, level, profile)` turns a natural heightfield into a matching bed and bank: the water surface meets the ground at the outline, then a gentle bank rises. The previews use exactly this. The terrain agent or the lead can apply it to any heightfield before building the terrain mesh. Coordinates are the water entry's local frame (`pos` / `yaw` applied by the caller).

### Atmosphere (`src/env/atmos/`)
| File | Role |
|---|---|
| `sky.ts` | 8 sky presets (`SkyX` = `SkyData` + optional `layers` / `halo`). |
| `clouds.ts` | 6 original cloud painters and `SkyLayer` (camera-relative layered cloud cards + sun halo), plus `sunDirOf()` (same math as EnvWorld.sunFor). |
| `weather.ts` | 8 weather presets (`WeatherX` = `WeatherData` + optional `mist`, `splash`, `lightningEvery`, `sky` = recommended sky). |
| `weatherfx.ts` | Extended `WeatherFx` (same interface: `new WeatherFx(data)`, `.obj`, `.update(t, cam)`; `.obj` is now a Group). |
| `mist.ts` | `mistLayer()` (drifting low mist bands over an area, for locations) and `sprayCards()` (waterfall / surf spray); soft card textures. |
| `preview.ts` | Scene `atmos_view` (same test set and same camera for every preset). |

**SkyLayer (why).** EnvWorld spreads `cloud.count` copies of one cumulus card evenly around 360°. A 9:16 frame sees only about 23° horizontally, so it usually shows 0–1 clouds. SkyLayer places about 75 % of each layer's cards within ±`spread` of the scene camera's forward direction. Like the P3 sun, that direction is frozen per scene. The cards follow the camera position and drift slowly (deterministic in t).

Cloud types:
- `cumulus`: lobe union with a lit crown, faint lobe crescents and a cool flat belly;
- `puffs`;
- `bank` (stratocumulus deck);
- `cirrus`;
- `storm` (tower, anvil, dark base);
- `streaks` (sunset altostratus lit from below).

**WeatherFx extensions:**
- Particles live in a world-periodic volume whose window sits ahead of the camera. This avoids the swimming of a camera-attached box and puts most particles inside the narrow 9:16 frustum.
- Particles closer than about 1 m fade out.
- Particle looks:
  - rain: tapered streaks aligned to their velocity and facing the camera;
  - snow: soft flakes with flutter and a size spread;
  - dust: grit streaks plus large drifting haze puffs;
  - leaves: leaf cut-outs in autumn colours, tumbling;
  - fog: soft moisture motes.
- Optional layers:
  - rain splash rings on `fx.ground` (default y = 0);
  - camera-following mist bands (`WeatherX.mist`);
  - lightning: a forked bolt card plus a flash envelope (double strike, deterministic schedule).

### Integration requests for the lead (lead-owned files, not edited)
1. **EnvWorld clouds.** If `sky.layers`, create `new SkyLayer(sky)`, add `.obj`, skip the legacy cards, and per frame call `skyLayer.update(t, cam, sunDir, weather?.overcast ?? 0)`. The previews pass `cloud.count = 0` and do this themselves in `SceneSpec.update`. Without the wiring, EnvWorld still shows the legacy cards with each preset's palette, count and size.
2. **EnvWorld weather.** Construct `WeatherFx` when `particles || mist || lightning` (today: only `particles`; `wx_fog` includes a light mote particle set so it works today). Set `weatherFx.ground = assembled.height` for splashes on terrain.
3. **Terrain.** Apply `carve(T, WATER_SHORE[id](params, seed).sd, level, …)` for water placements so beds and banks match the water outline.
4. **SkyData (optional).** Formalise `layers` / `halo` in `scene/types.ts` (currently carried as extra fields that EnvWorld ignores).

---

## 2. Entries

### Implemented (registered, validated, rendered)
**Water (7, ids `wat_*`)**

| id | What | Key params |
|---|---|---|
| `wat_river` | Flowing river along a path. Depth bands, flow-scrolled marks, bank foam streaks. | path, width 6, depth 1.6, speed 0.8 |
| `wat_lake` | Calm lake / pond, irregular seeded outline, rim rocks, drifting ripples. | rx, rz, irregular, depth, rocks |
| `wat_ocean_shore` | Swell displacement, surf lines rolling in, swash foam, horizon skirt. | width, reach, depth, wobble, swell, surf |
| `wat_stream` | Creek. Gravel bed visible in clear shallows, in-stream rocks with downstream foam wakes, rapids. | path, width 2.4, depth 0.45, speed, rocks |
| `wat_waterfall` | Falling sheet (parabolic, spreading, torn edges, falling streaks), plunge pool with impact foam, spray cards, optional granite cliff. | height, width, pool, cliff, mist |
| `wat_swamp` | Murky still water, duckweed scum patches, muddy edge instead of white foam. | rx, rz |
| `wat_puddles` | Street / yard puddle decals. Strong sky reflection, rain rings follow `uWet`. | size, count, lift |

**Sky (8, ids `sky_*`):**
- `sky_clear_day`, `sky_fair_cumulus`, `sky_hazy_summer`, `sky_overcast`, `sky_storm` (all on "day");
- `sky_golden_sunset`, `sky_sunrise`, `sky_blue_hour` (all on "golden").

**Weather (8, ids `wx_*`):**
- `wx_clear`, `wx_rain`, `wx_storm` (lightning), `wx_snow`;
- `wx_blizzard`, `wx_fog`, `wx_sandstorm`, `wx_autumn_wind`.

### Planned (not built)
- Water:
  - canal or urban channel with stone edges;
  - harbour (calm sea against quay walls);
  - estuary;
  - rapids / whitewater;
  - frozen pond (ice + snow drift);
  - hot spring (steam);
  - fountain basin;
  - rain gutters / overflow;
  - moat;
  - flooded field;
  - tide pools;
  - open-sea swell for ship shots (wave walls, REF-02 storm sea);
  - bank / tree reflections (needs a planar reflection pass, see weaknesses).
- Sky:
  - night with moon: needs a real night light preset, which P3 does not have (blue hour is the honest limit);
  - aurora;
  - god-rays / light shafts;
  - rainbow card;
  - smoke-filled sky;
  - per-region palettes (desert, arctic, tropical).
- Weather:
  - drizzle;
  - hail;
  - sleet;
  - heat shimmer;
  - falling blossoms;
  - fireflies;
  - ash fall;
  - volcanic haze;
  - sea spray;
  - indoor dust motes in light shafts.

---

## 3. Validation and performance
- `node scripts/check.mjs`: no errors in `src/env/water/**` or `src/env/atmos/**`. Remaining tsc errors are in other agents' files: architecture roofs, interiors furniture_a, vegetation dev_measure.
- `npx tsx scripts/env_validate.ts water sky weather`: **23 entries, 0 failures**. Deterministic for a seed; no NaN; sizes match nominal.

| id | tris (lod 0) | built size w, h, d (m) | build ms (headless) |
|---|---|---|---|
| wat_river | 3,616 | 18.0, 0, 64.8 | 31 |
| wat_lake | 3,748 | 26.5, 0.5 (rim rocks), 19.5 | 180 |
| wat_ocean_shore | 31,918 (+ ~250 skirt when placed) | 120, 0, 92 | 33 |
| wat_stream | 4,016 | 7.9, 0.6, 35.2 | 85 |
| wat_waterfall | 4,568 | 12.3, 8.3, 11.8 | 295 |
| wat_swamp | 3,194 | 29.1, 0, 21.7 | 46 |
| wat_puddles | 2,216 | 5.3, 0, 5.0 | 16 |

- All water bodies are well under the 80k water budget. Each body is one or two draw calls, plus rocks and spray cards.
- Textures:
  - 3 shared data textures (2 × 1024² marks, 256² foam);
  - 6 cloud types × ≤ 4 variants per palette (1024 × 256–1024 canvases), created only when a preset uses them;
  - 7 small particle textures.
- Renders (`measurements/env_render.csv` and envrender log, scale 1/2, 540 × 960):
  - water sheet: 7 frames in 33–38 s, about 4.7–5.4 s per frame including world build (the preview terrain is 175–350k tris);
  - single-frame sky / weather jobs: 14–20 s each (about 11–17 s of it is first-frame start-up); 90–110 draw calls, 27–45k tris, heap ~200 MB;
  - clips: river 90 frames in 31 s (345 ms/frame), ocean 90 frames in 24 s (268 ms/frame), rain 60 frames in 24 s (406 ms/frame), snow 60 frames in 22 s (359 ms/frame);
  - minimum free RAM during my jobs: 330–1,100 MB. The laptop was shared with other agents' renders; RAM, not GPU time, is the constraint.
- Weather CPU cost: one matrix per particle per frame (rain 2,600 × density). This is negligible next to rendering.

---

## 4. Review outputs
- `review/water/_sheet_v4.png`: 7 configurations, same 3/4 camera style, V3 character for scale (v1–v3 kept as iteration history).
- `review/water/_golden.png`: river, lake and ocean under the golden preset (automatic palette switch).
- `review/water/water_river_clip.mp4`, `review/water/water_ocean_clip.mp4`: 90 frames each; flow, swell and surf motion.
- `review/atmos/_skies_v3.png`: 8 sky presets, same test set and camera (v1, v2 kept).
- `review/atmos/_weather_v2.png`: 8 weather presets, same test set and camera (v1 kept).
- `review/atmos/wx_rain_clip.mp4`, `review/atmos/wx_snow_clip.mp4`: 60 frames each.
- Job files: `variants/water_sheet.json`, `water_clips.json`, `water_golden.json`, `atmos_skies.json`, `atmos_weather.json`, `atmos_clips.json`. `water_view` also takes `args.debug` (uniform overrides on every water material) for isolating shader terms.

---

## 5. Honest weaknesses
- **No true reflections.** Water reflects only the horizon / fog colour and sun glints. Banks, trees and characters are not mirrored. The references (puddles reflecting torches) would need a planar reflection render or a screen-space trick: an extra pass, and expensive on this laptop.
- **Shore foam on carved terrain uses per-vertex depth.** Foam edges can show slightly torn, triangle-scale shapes on coarse ribbons (river: 16 across). This is stylised rather than wrong, but softer painted foam shapes would match REF-02 better.
- **Flat mode is a decal.** Water on uncarved ground has no bank relief; it relies on the foam rim. Premium locations must carve the terrain (`carve()`), which needs terrain integration (see requests).
- **Waterfall.** A single sheet with a fixed parabola. It has no multi-tier cascades or side splashes, and the lip still looks cut where the cliff is not modelled around it.
- **Ocean.** Gentle swell only. No breaking wave curls or wave walls for storm-sea shots. The surf works best seen roughly perpendicular to the shore.
- **Golden-hour glints were washing the whole surface pale lilac** (found in review: the broad sun-lobe tint, isolated with `args.debug` renders). Fixed by limiting glints to the ripple marks. Ocean golden was already correct; river / lake golden is fixed in `_golden.png` but has had only one review pass.
- **Low golden sun causes striped shadow acne on the preview terrain banks.** This is the P3 shadow bias at grazing sun on steep carved banks, not the water. Location terrain should be checked for it.
- **Rain density reads a little sparse in the 9:16 clip** at density 1; `wx_storm` (1.6) reads well.
- **Clouds are flat cards.** They do not cast shadows on the ground (P3 cookie switch is off by design). Card yaw-facing is visible only in large camera pans.
- **Storm clouds are soft and blurry** compared with the crisp painted cumulus. They are the weakest cloud type.
- **Night.** No night light (P3 has none). `sky_blue_hour` is golden light dimmed by tone multipliers: the key light is still warm and direction-low. A real night preset is a lighting-phase decision.
- **Weather and the ground.** Weather does not change ground materials by itself: snow cover and rain darkening need the materials or the terrain blend to read `ENVU.uSnow` / `uWet`. The atmos preview swaps the lawn for `mat_snow` when `snowCover ≥ 0.5`, which locations must do themselves.
- **Weather in EnvWorld.** Mist and lightning only appear today when the preset has particles (EnvWorld's rule). `wx_fog` includes motes for that reason.
- **Dense fog / sandstorm fade the characters too.** They use the shared scene fog. Values were reduced after review so the character stays readable; heavier presets need a character fog exclusion (lead / character pipeline).

---

## 6. Expansion plan to the final minimums
Targets: 30 water configurations, 30 sky presets, 20 weather presets. Variants must differ in **form and behaviour**, not just colour.

### Water (7 → 30)
Each new configuration is a shape × behaviour × palette combination of the existing system. The shader and shape kit already cover all three axes.

| Axis | Values |
|---|---|
| Shape | ribbon (river, canal, moat, gutter), blob (pond, lake, tarn, pool), shoreline (sea, harbour, estuary), sheet (fall, weir, spillway), decals (puddles, flooded street) |
| Flow regime | still, gentle drift, river, rapids, tidal, falling |
| Edge | natural carved bank, stone or concrete edge (architecture kit), ice rim, reeds (vegetation), beach |
| Water type | clear mountain, temperate blue-green, tropical turquoise, murky / silty brown, swamp green, polluted urban grey, glacial milky, ice / frozen |

Planned list (+23):
- canal with stone quay;
- moat;
- urban drain channel;
- mill race with weir;
- harbour basin;
- estuary mudflats;
- tropical lagoon;
- rocky coast with spray;
- storm sea (wave walls);
- calm open sea;
- glacial tarn;
- frozen pond;
- hot spring with steam;
- garden fountain basin;
- ornamental pool;
- rice paddy / flooded field;
- tide pools;
- cascade (multi-tier falls);
- dam spillway;
- rapids gorge;
- muddy flood river;
- rain gutter overflow;
- desert oasis.

Needed additions:
- a stone-edge option;
- an ice / frozen mode (a shader define: cracks + snow);
- a steam spray type;
- multi-tier falls;
- a wave-wall mesh for storm seas.

### Sky (8 → 30)
Axes:
- base light (day / golden);
- time slot by sun az/el (morning, noon, afternoon, sunset, sunrise, dusk);
- cloud regime (clear, puffs, cumulus, towering, deck, cirrus, mackerel, broken overcast);
- region / season palette (temperate, desert dust-blue, tropical saturated, arctic pale, autumn warm haze);
- mood (tone multipliers).

Planned (+22), with the new cloud types they need (`mackerel`, `lenticular`, `smoke`) as new painters:
- morning clear;
- afternoon cumulus;
- towering summer cumulus;
- mackerel sky;
- high cirrus;
- desert clear;
- desert dusty sunset;
- tropical post-rain;
- arctic pale;
- winter grey;
- autumn haze;
- pre-storm green-grey;
- post-storm clearing (broken deck + sun);
- smoky / wildfire sky;
- pink sunrise;
- red sunset;
- purple dusk;
- moonrise dusk (golden + moon card);
- foggy morning;
- lenticular mountain sky;
- rainbow (card);
- light-shaft sky.

### Weather (8 → 20)
Axes:
- particle type;
- intensity (density / speed / size);
- wind and slant;
- ground response (wet / snowCover);
- visibility (fogK + mist);
- events (lightning, gusts).

Planned (+12):
- drizzle;
- downpour;
- sleet;
- hail (bouncing pellets);
- light flurries;
- heavy wet snow;
- morning ground mist;
- sea fog;
- heat haze (shimmer pass);
- blossom fall;
- ash fall;
- fireflies (night / dusk).

New WeatherFx particle types follow the existing pattern: a texture, a motion law in `update`, and optional cards.
