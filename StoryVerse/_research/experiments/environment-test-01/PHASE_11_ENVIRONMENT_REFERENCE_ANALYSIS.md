# Phase 11A: environment reference analysis (REF-01 to REF-05 compared with the V3 final)

Date: 2026-12-05. Scope: environments only (not characters, not pacing). Analysis and writing only; no rendering code was touched.
Evidence folder: `analysis/reference/`. Every sheet, CSV and script named below is in that folder.

---

## 0. The short version

V3's environments are clean, well lit and readable. They lose to the references in four ways:

1. **Information density on the large surfaces.** Lawn, water, walls and ceilings carry almost no detail. In ground regions the references have about 8x the high-frequency energy of V3 (2.42 vs 0.31) and about 6x the colour count (97 vs 16).
2. **Set dressing.** The references fill frames with storytelling props: 6 to 14 distinct prop types per frame, against 0 to 5 in V3.
3. **Light shapes inside rooms.** The references use practical lamps, light pools and window patches. V3 interiors are lit evenly.
4. **3D form and variety of buildings and vegetation.** V3 builds are a box plus a texture, five sphere-cluster tree kinds, and one instanced crop plant.

V3's façade textures, golden-hour grade, soft shadows, aerial haze and ink pass are at or above reference level and should be kept.

---

## 1. Method

1. **Survey.** I read the existing per-video `summary.md` shot lists. They are not enough for environment work, because the cut detector merges long camera moves. For example, REF-05 "shot 3" (11.7 to 44.1 s) spans the station, a canyon ledge, the railway, the bridge deck, the Pullman car and the car exterior. So I extracted 2 fps thumbnails of all five videos, the promo video and V3, and marked every environment change by eye.
2. **Frames.** I extracted **108 reference frames** at full resolution: 13, 22, 23, 25 and 24 from REF-01 to REF-05, plus 1 from the promo video. Each distinct environment gets one or more frames. I also extracted **35 V3 frames** across all nine V3 settings. All are in `analysis/reference/frames/`, named `R<video>_<time>s_<env>.jpg` and `V3_f<frame>_<env>.jpg`.
3. **Viewing.** I looked at every frame in 4-up detail sheets at about 480x853. I then made zoomed material crops for ten material families, and per-topic sheets.
4. **Measuring.** All metrics run on frames resized to 540x960 for both sets. The burned-in caption band (y 0.655 to 0.745) is masked in both sets. Metrics were computed on:
   - whole frames;
   - hand-placed environment-only regions (`measure_regions.jpg`);
   - face and adjacent-background boxes (`measure_boxes_contrast.jpg`);
   - far, mid and near depth bands.
   Definitions are in §5 and in `measurements.json`.
5. **V3 implementation.** I read `world.ts`, `build.ts` (house, houseDetail, addVeg), `paint.ts` (grassHD, facadeHD), `shade.ts`, `lights.ts`, `lighttest.ts` and the headers of ink, ao, softshadow and grade. This let me attribute each weakness to its cause in code.

**Constraints followed.** No Chrome or Remotion was used. Only ffmpeg, Python (PIL, numpy, OpenCV) and image viewing. All outputs are under `analysis/reference/` plus this report.

---

## 2. Per-video, per-environment findings

Times are approximate in-points taken from the 2 fps survey. The contact sheets `contact_REF-0N.jpg` show every environment listed.

### REF-01: "sleep trick" (39 s), mostly dark and warm, one set reused

| Environment (time) | Architecture / construction | Nature | Materials | Composition / light / palette |
|---|---|---|---|---|
| Ring-floor stage room (0-10.5, 12.5-20.5, 36.5-39) | Dark green-grey walls with a dado rail and panelled wainscot (9.5 s). Light-switch plate, oval framed silhouette portrait. | none | Floor of planks with a giant concentric cream/brown ring pattern. Wood stools and chair with painted grain. Chrome balls with mirror-like reflections. Steel plates with tiny "$1.29" price stickers (5.0 s). | One bare bulb with a visible light cone is the only light source. Radial falloff to near-black corners (frame black point p5 = 0.03). Symmetric centred staging. Palette #31241b / #130f0e / #ac8058, the blue character is the only cool colour. |
| Workshop / lab (20.5-24) | Beamed timber ceiling, back-wall sign, organ-pipe-like wall feature. | none | Shelves packed with hundreds of bottles, plank floor with sheen, phonograph horns, round stools. | Several hanging bulbs act as practicals with glow and bokeh. Strong DOF. Warm brown monochrome. |
| Sleep-depth diagram (24-28.5), corkboard (29-31.5) | 2D inserts | n/a | Cork speckle, paper cards with drop shadows, red string. | Graphic, not sets. |
| Elevator / clock room (31.5-36.5) | Dark vertical wood panelling, brass scissor gate, semicircular dial over the door (a story joke), ceiling dome light. | none | Red carpet runner with gold border. | Warm box with a vignette. A purple poster gives the only colour accent. |

**Lesson:** a single light source, deep darks and small props (price stickers, chrome reflections) make a nearly empty set feel finished.

### REF-02: "storm oil" ship (65 s), saturated sea against warm wood

| Environment (time) | Architecture | Nature / water | Materials | Composition / light |
|---|---|---|---|---|
| Ship deck by day (0-1, 6-19) | Bulwark with teal panels, mast with iron bands, rigging, rail with balusters. | Distant islands with a lighthouse or fort, strongly hazed to pale blue. Painted cumulus. | Honey-yellow deck planks with staggered butt joints, inked seams and streaky grain. | Low angles and Dutch tilts. Big FG objects (pot, rail). |
| Hull and open sea (1-2.5) | Planked red hull, rub rails, turned balusters, brass portholes. | Cyan sea with painted white foam streaks, wake and splash, gradient to deep blue. | Wood has per-plank tone variation. | Complementary palette: blue sea against warm wood (#cd9145 / #4b67b0). |
| Pirate ship (2.5-6, 19) | Black hull with gold trim. | Same sea. | Orange sails with a mottled cloth texture and an emblem. | Hazed when far away. |
| Wheel deck, pirate deck (19.5-26.5) | Wheel, cannonball stack, crate, telescope. | Storm sky (navy). | Same planks. | Large sail and rigging shadow shapes across the deck (21.0, 24.0 s). |
| Storm sea (26.5-30, 39-43, 52.5-64.5) | Ships as silhouettes with lantern points. | Stylised wave walls with white crest bands, rain streaks, light shafts (62 s). | Water is painted shapes, not a plane. | Deep blue monochrome; light enters only through lanterns and shafts. |
| Stern at dusk, night boarding (30-39) | Lanterns on posts, chest with gold trim, coiled ropes, lifebuoy. | Rain. | Brass and rope. | Warm practical glows against cool night. |
| Galley (43-50) | Cream horizontal plank wall with inked seams, dark green dado band, beamed ceiling, cabinets with panel doors and round knobs, counter with cutting board. | Storm visible through the porthole. | Copper pot, brass porthole rim. | Hanging lantern. The wall brightens near it and darkens toward the floor. |

**Lesson:** wood and water are drawn as shapes (seams, foam, crests), not as flat colour. A window always shows the outside story.

### REF-03: "career development room" (61 s), modern interiors

| Environment (time) | Architecture / construction | Materials | Props / storytelling | Light / palette |
|---|---|---|---|---|
| Dark office with button (0-2.5) | Shoji-style window grid. | Green felt desk. | Hazard-striped FIRE button. | Very strong DOF. |
| Boss office (2.5-4.5) | Vertical wood panelling with dark grain. | Red leather chair. | Calligraphy scroll, bonsai, keychain tag. | Warm, dark background behind a white face (ΔL 48). |
| Open-plan office (4.5-7, 21.5-28.5) | Suspended ceiling grid with recessed light panels and a smoke detector. Window band with city towers. | Royal-blue carpet, white desks with ink outlines. | Electrical panel with warning label, corkboard posters, coloured binders, name plaque and mug, lucky cat, plants. | Bright, clean, wide lens. |
| Corridor (6.5-7.5, 47.5-49) | Door with wired-glass panel and push plate, teal wall stripe, wall lamp. | Paper sign taped over the original sign. | Fire alarm. | White. |
| Small block-wall room (8-21, 29-47) | Painted cinder-block wall: each block outlined with a lit top edge. Large floor tiles. | Grey steel desk with drawers. | Tape outline of a missing PC, cobweb TO-DO tray, cactus, "out of order" printer, wall calendar, boxes, bookshelf, red clock. | A hard yellow window-light parallelogram on the wall marks time. Palette green / blue / yellow. |
| Night exterior (36.5-39.5) | Glass curtain wall with mullion grid and floor slabs; interiors visible. | n/a | One warm lit window with a character and a pigeon on the sill. | Navy against warm; dusk skyline. |
| Dark corridor (49.5-58) | Wall sconces, cabinets. | n/a | Breaker panel gag, corkboard, lucky cat. | Each sconce casts a warm radial pool on a cool blue wall. |

**Lesson:** simple flat-coloured geometry becomes rich through structure lines (blocks, grid, tiles), story props and shaped light.

### REF-04: palace and countryside (65 s), the richest and most relevant to our rural valley

| Environment (time) | Architecture | Nature / terrain | Materials | Composition / light |
|---|---|---|---|---|
| Palace hall + throne (0-13, 18-27) | Romanesque arcade (round arches, cushion capitals), coursed stone, rose window, drapery canopy with valance, gothic throne with pinnacles, heraldic shield. | none | Tufted red upholstery with gold buttons, fleur-de-lis wall fabric, navy carpet with red/gold border, gold dragons with specular highlights. | Candles and braziers as practicals; window light shafts (2.0 s). |
| Balcony over parade (13.5-17.5) | Balustrade with turned balusters, statue. White curtain walls with conical towers; hundreds of small orange-roofed houses climbing a hill. | Snow peaks, clouds. | n/a | Four planes: blurred FG banner, MG crowd, BG city, far peaks. Values lift and cool with distance (far/near saturation 0.47). |
| Banquet (23.2) | Long table, benches, candles. | n/a | Food, cloth. | Busy, warm. |
| City gate + market (27-29.5) | Every ashlar block drawn and tinted separately. Crenels, arrow slits, voussoir arch, carved crest, banners. | Dirt road with two wheel ruts, a grass strip and tufts. | Stone, canvas awnings, wood stalls. | Frame-in-frame: the arch shows a deeper street. Chickens, cat, crates, torches at human scale. |
| Sunset hill (30-31.5) | n/a | Ridge silhouette with individual grass blades against the sun. | n/a | Graphic sun disc and rays, pink to gold sky. |
| Farm garden at golden hour (32-33) | n/a | Mixed grass (green, straw, olive) with blades and wildflowers. Worn path with soft edges. Raised cabbage bed. | Wood, cloth (washing line), iron cauldron. | Overhanging branch frames the top. Castle hazed on a hill. Campfire glow. |
| Night garden (33-37) | Swings. | Moon with halo, branch framing, fireflies, FG flowers, path, distant mountains. | n/a | Purple-blue night palette. |
| Prison window, wall walk, castle at night (37.5-46) | Wooden bars with riveted straps, crenellated wall walk with stone slabs, tower with conical roof. Castle roofline broken by towers, chimneys and dormers; lit windows; portcullis; thatched stack. | Zigzag road up a hill, verges with tall grass, puddles. | Stone joints inked. | Warm torches against cool moonlight. |
| Morning valley + landscape (46-47.5, 59-60) | Distant town and farm buildings. | Patchwork fields bounded by hedgerows, crop-row stripes, a winding road, tree clumps of mixed size, mountains in three haze steps. | n/a | Strong warm aerial perspective. |
| Mechanism, rubble, cross-section (47.5-55, 62-65) | Inserts. | n/a | Brass and rivets. | Graphic. |

**Lesson:** this is the target density for our Kentucky valley. Land use is structured (fields, hedges, roads), vegetation is varied, ground cover is textured and props are everywhere, while the characters stay readable.

### REF-05: canyon railway (65 s), a different technique

The environment has **no ink outlines**. It has real cast shadows and smoother shading, while the characters remain inked 2D cards.

Inference, from evidence only: this looks like a different 3D toolchain, possibly game-engine-like. The evidence is:
- no outline pass on the environment;
- soft physically plausible shadows (the character's shadow on the canyon wall at 2.5 s);
- low-poly faceted rocks in close-up (39.0 s);
- stretched, streaky textures on the chasm walls (5.0, 12.5, 60.0 s);
- motion blur.

| Environment (time) | Notes |
|---|---|
| Canyon railway (0-4, 13.5-21.5, 36.5-47.5, 54.5-59.5) | Red/orange strata rock walls, ballast of individual multicoloured pebbles, timber sleepers with grain, specular rails, telegraph poles, cactus cut-outs. Story props: chalk "ft" marks on sleepers, thermometer, calendar, flags. |
| Chasm and bridge build (4-8, 12-13.5) | Deep blue river, stratified walls, trestles and cranes. Texture stretching visible. |
| Desert plain (8.5-10) | Flat ground, mesas hazed far away. |
| Station (10-11.5, 31.5-36) | Glass and iron barrel roof casting a shadow grid, brick façade with a rhythm of arched windows, clock, bunting, checker marble floor and boardwalk, lamp globes, potted palms. |
| Bridge deck (21.5-26.5, 48-54.5) | Plank deck, steel girders, crane, bunting, lamp posts, parasol and deck chair. |
| Pullman car and car exterior (26.5-31) | Red velvet seats, ribbed wood ceiling, brass lamps with bulbs. Board siding, arched window frames with depth, a lettering band. |
| Sunset arch bridge (59.5-64.5) | Warm sky, saturated magenta strata, long shadows. |

**Lesson:** props and cast shadows carry a scene even when the materials are imperfect. Its lack of ink conflicts with our inked characters.

### Character promo (`05_reference_video.mp4`, low priority)

The only environment is a "full cartoon" example at 19.5-21.5 s. It is a flat 2D backdrop: pill-shaped clouds, a wavy sea band and a plank deck of vertical lines, with characters filling most of the frame. It shows that the bean characters also sit comfortably on very simple 2D backgrounds. It is far below REF-01 to 05 and V3 in environment quality, so it is **not** a target.

---

## 3. Synthesis by topic (all five references)

### 3.1 Architecture
- **Proportions are believable and slightly chunky.** Doors and furniture are scaled to the large-headed characters.
- **Openings have depth:** window frames, reveals, arches with voussoirs, door casings (REF-04 27.5 s, REF-05 29.0 s).
- **Rooflines are broken** by towers, chimneys, dormers, caps and cones (REF-04 44.0, 14.5 s).
- **Ornament is drawn on the structure itself:** individual stones, panel mouldings, balusters, crests. Stone joints and plank seams are inked with the same ink as silhouettes.
  - Ink-line density on ground regions: REF 2.1%, V3 0.0%.
  - On interior backgrounds: REF 1.8%, V3 0.15%.
- **Interior construction always has trims or a ceiling feature:** dado or wainscot, beams, ceiling grid with lights, panelling, carpet borders.
- **Placement:** buildings are clustered with context such as walls, stalls, fences and neighbouring roofs. In wides they appear in groups (city on a hill), never alone in a field.
- **Period and region cues** come from a few strong items: heraldry, calligraphy, a lettering band, a clock tower.

### 3.2 Nature and terrain
- **Grass is drawn as grass.** Mixed hues (green, straw, olive) with blades, flower specks and tufts at verges (`sheet_materials_B.jpg`, grass row).
- **Trees** have irregular cloud-like canopies with lighter clump dabs, crooked visible branches and an outline. Sizes are mixed and they grow in groups or along field edges (REF-04 32.5, 46.5, 60.5 s).
- **Land use is structured:** fields, hedgerows, crop stripes, winding roads, farmsteads (REF-04 46.5, 59.5 s).
- **Transitions are soft and busy.** Roads have ruts, a grass centre strip and stones (27.5 s). Verges carry tall tufts and puddles (44.0 s). Paths have worn edges (32.5 s).
- **Water is painted shapes:** foam streaks, crests, wake, depth gradient (REF-02). Puddles reflect torches (REF-04 41.0 s).
- **Elevation is used for staging:** hills with zigzag roads, ridges against the sky, mesas in haze.

### 3.3 Materials
- **Wood:** inked seams and staggered joints, painted streaky grain, per-plank tone jitter (REF-02 decks and galley, REF-03 panelling, REF-05 siding).
- **Stone and brick:** chunky, individually outlined units with value jitter (REF-04); block walls with lit top edges (REF-03); fine brick only on large façades (REF-05).
- **Plaster and paint:** rarely a large empty plane. When it is, it carries a light gradient, a pool or a vignette (REF-01 wall, REF-03 corridor, sconce pools).
- **Metal:** specular highlights and reflections (REF-01 chrome balls, REF-02 brass porthole, REF-04 gold dragons, REF-05 rails).
- **Glass:** shows something behind it: storm, city, stained glass, a lit interior.
- **Fabric:** tufted upholstery with buttons, drapery folds, carpet with borders, velvet.
- **Soil:** ruts, pebbles, worn paths.

Texture scale is stylised: fewer, larger units than real life, except REF-05's semi-real ballast. Shading is mostly soft cel-like with gradients. REF-01, 02 and 04 add highlights; REF-05 has more realistic shading.

### 3.4 Composition, depth, lighting, palette
- **Depth planes:** 3 or 4 (FG framing element, character MG, set BG, hazed far BG). FG devices include branches, bars, balustrades, banners, arches and rails.
- **Atmospheric perspective:** saturation and contrast drop with distance, values lift (far/near saturation 0.47-0.99).
- **Practical lights:** nearly every reference interior shows a light source (bulb, lantern, sconce, candles, window patch) and a light pool or falloff. Darks go deeper: black point p5 is 0.12 (REF) against 0.20 (V3).
- **Character separation** comes from value and hue. Busy backgrounds are darker or more saturated than the white faces: face/background ΔE76 median 40. Strong DOF is used in close-ups.
- **Palette per environment** is a deliberate two- or three-hue scheme (`sheet_palettes.jpg`): green/blue/yellow office; warm wood with a blue porthole; purple night; peach morning. Many environments are monochrome-plus-accent.
- **Storytelling props** carry jokes and plot: price stickers, a tape outline of a missing computer, the storm in the porthole, a gag breaker panel, chalk distance marks.

---

## 4. What the V3 renderer currently does (from the code)

- **Shading** (`shade.ts`): world Lambert materials are patched to a two-tone model.
  - Colour = albedo × mix(shadeCol, litCol, sunTerm), where sunTerm = shadow-map visibility × smoothstep(N·L).
  - A 35% Lambert cosine and a small up-facing sky factor are added.
  - There is no indirect light.
  - The sun is camera-relative and frozen per shot, also indoors. Ceilings cast no shadow, so rooms are lit from the camera side (`world.ts` ceiling()).
- **Textures** (`paint.ts`, `world.ts`) are Canvas2D paintings:
  - grassHD: 1024 px per 8 m, ~1400 tufts, 12 flowers, multiplied by #c2d4a2, scene saturation ×1.08;
  - plaster façades with soft blotches and hairline cracks (no clapboard);
  - real-size brick (0.25 × 0.085 m) with soot;
  - planks, shingles, tiles, water marks.
- **Geometry** (`build.ts`):
  - houses = box + gable quads + relief (plinth, cornice, window sills and lintel hoods, door step and hood, chimney cap);
  - windows are painted into the wall plane;
  - interiors = floor quad + wall quads + ceiling slab + box furniture; window panes are unlit #bfe0f6 planes;
  - trees = 5 kinds (round, fat, tall, cone, bush) built from smooth sphere lobes plus a tapered cylinder, 5 leaf greens, ~230 placed randomly;
  - tobacco = one instanced mesh with random yaw and scale on a 1.15 × 0.9 m grid;
  - river = a flat quad with a colour-band shader;
  - terrain = a 210 × 210 heightfield.
- **Post-processing:**
  - ink outline pass from depth and normal edges (near-black, width by distance, fog-tinted);
  - SSAO;
  - PCSS contact-hardening soft shadows;
  - PBR-Neutral tone map;
  - per-environment colour grade (LOOKS2);
  - DOF and bloom;
  - coloured haze (fogSat 0.35, fogFarK 1.3).

---

## 5. Measurements

### 5.1 Definitions and limits

| Metric | Meaning | Limits |
|---|---|---|
| strong edges | Share of pixels with Sobel magnitude of luma > 0.15. | Threshold is arbitrary; ink lines and character outlines count. |
| hf | Mean absolute difference between luma and a 2 px Gaussian blur, ×100. Measures texture and detail energy. | Compression noise and grain add to it. DOF lowers it. |
| colours | Count of 16-level RGB bins holding ≥ 0.05% of pixels. | Depends on the quantisation. |
| entropy | Entropy of the 4096-bin colour histogram. | Same. |
| sat / val | Mean HSV saturation and value. | Grades differ between videos. |
| L p5 / p95 | 5th and 95th percentile luma (black and white points). | |
| flat blocks | Share of 16×16 blocks with luma std < 0.012 and range < 0.06. | DOF blur and dark areas count as flat. |
| ΔE76 face/bg | CIELAB distance between the mean colours of a face box and an adjacent background box. | Character design differs: V3 skin is peach, reference heads are mostly white. |
| ink density | Thin dark strokes (black-hat > 40, luma < 90). | Also catches dark seams and shadows. |
| far/near saturation | Mean saturation in a far band divided by a near band. | Depends on band content. |

**General limits:**
- Characters are inside whole-frame metrics. Region metrics avoid this but use hand-placed boxes, so selection bias is possible.
- Samples are small: 5 to 8 per region group.
- Video bitrate: V3 is 13.7 Mbps at 1440p, the references 2.4-4.4 Mbps at 1080p. Heavier compression removes fine detail from the references, so the detail gap is if anything **understated**.
- I tried an autocorrelation texture-repetition index. It was inconclusive, because low-detail regions are dominated by noise. **No repetition claim rests on it**; repetition claims are visual only.
- Prop counts are by eye (±2).

### 5.2 Whole frames (medians; `measurements_frames.csv`)

| Group | n | strong edges | hf | colours | entropy | sat | L p5 | L p95 | flat blocks | flat, top third |
|---|---|---|---|---|---|---|---|---|---|---|
| REF-01 | 13 | 4.3% | 1.24 | 115 | 5.36 | 0.50 | 0.03 | 0.68 | 53% | 71% |
| REF-02 | 22 | 8.3% | 2.49 | 182 | 6.77 | 0.64 | 0.06 | 0.92 | 37% | 49% |
| REF-03 | 23 | 6.0% | 1.96 | 134 | 6.07 | 0.39 | 0.12 | 0.83 | 45% | 53% |
| REF-04 | 25 | 10.4% | 2.73 | 216 | 7.15 | 0.42 | 0.16 | 0.85 | 24% | 36% |
| REF-05 | 24 | 7.7% | 2.18 | 207 | 7.13 | 0.49 | 0.14 | 0.71 | 35% | 58% |
| **REF all** | 107 | **7.1%** | **2.03** | **177** | 6.71 | 0.49 | **0.12** | 0.78 | **40%** | 52% |
| **V3** | 35 | **4.6%** | **1.10** | **150** | 6.18 | 0.48 | **0.20** | 0.89 | **51%** | 70% |
| REF interiors | 48 | 5.9% | 1.92 | 143 | 6.07 | 0.39 | 0.12 | 0.79 | 43% | **48%** |
| V3 interiors | 20 | 3.9% | 1.10 | 125 | 6.10 | 0.45 | 0.16 | 0.90 | 54% | **78%** |
| REF exteriors | 51 | 8.3% | 2.38 | 211 | 7.17 | 0.55 | 0.12 | 0.77 | 35% | 52% |
| V3 exteriors | 13 | 6.6% | 1.69 | 167 | 6.74 | 0.56 | 0.23 | 0.83 | 46% | 59% |

REF-01 is dark and sparse on purpose: its 53% flat blocks are near-black negative space. V3's flat areas are bright, empty walls, ceilings and lawns.

### 5.3 Environment-only regions (medians; `measurements_regions.csv`, boxes in `measure_regions.jpg`)

| Region | n | strong edges | any edges | hf | colours | sat | ink density |
|---|---|---|---|---|---|---|---|
| Ground: REF | 6 | 8.6% | 23.3% | **2.42** | **97** | **0.48** | 2.1% |
| Ground: V3 | 6 | 0.05% | 0.6% | **0.31** | **16** | **0.89** | 0.0% |
| Façade: REF | 5 | 5.5% | 18.4% | 1.50 | 121 | 0.45 | 1.9% |
| Façade: V3 | 5 | **14.3%** | 35.5% | **3.04** | 156 | 0.32 | 2.7% |
| Interior background: REF | 7 | 4.2% | 13.7% | **1.23** | **127** | **0.51** | 1.8% |
| Interior background: V3 | 6 | 1.5% | 3.4% | **0.40** | **64** | **0.15** | 0.15% |

### 5.4 Character against background (`measurements_contrast.csv`)

| | ΔL* median | ΔE76 median | Background hf | Frames |
|---|---|---|---|---|
| REF | 13.9 | **40.0** | 2.37 | R1 9.5, R2 8.0, R3 3.5, R4 6.0, R4 32.5, R5 2.5, R2 44.0, R3 41.0 |
| V3 | 6.4 | **13.4** | 0.61 | f175, f440, f1000, f290, f1750, f2000, f1150 |

The references also have low-ΔE cases: REF-02 deck 13.8 and REF-04 farm 15.2. There the ink line and the busy background still separate the character.

V3's best case is f2000 (ΔE 38.7, brick behind the face). Its worst cases are the cream walls: f175 at 10.9, f1150 at 12.6.

### 5.5 Depth bands (`measurements_depth.csv`)

- **Far/near saturation ratio:** REF 0.47-0.99 (R4 14.5 s: 0.47; R4 46.5 s: 0.65). V3 0.26-0.80 (f340: 0.26; f1450: 0.40; f820: 0.54). **V3's haze is strong enough.**
- **Near-band saturation:** REF median 0.50 (range 0.24-0.70), V3 median 0.85 (range 0.73-0.97). **V3's foreground ground plane is the most saturated surface in the frame.**

### 5.6 Other

- **Flat unlit grey ceiling** as a share of the V3 frame: f920 17.2%, f650 25.3%, f30 12.4%, f1650 13.6%, f1150 13.1%, f1000 9.9%.
- **Manual prop counts** (distinct set-dressing types per frame):

| Frame | Props |
|---|---|
| REF-03 small office | 8 |
| REF-02 galley | 8 |
| REF-01 lab | 10 |
| REF-03 night corridor | 6 |
| REF-04 city gate | 14 |
| REF-04 farm | 12 |
| REF-04 castle at night | 8 |
| V3 bedroom (f920, f1150) | 3, 2 |
| V3 diner (f1650) | 4 |
| V3 bathroom (f30) | 5 |
| V3 dorm (f540, f290) | 0, 1 |
| V3 gate (f1450) | 3 |

- **Palettes:** k-means palettes per environment are in `measurements.json` and `sheet_palettes.jpg`. V3 exteriors are dominated by one saturated yellow-green (#5aab06, #59aa22, #5dac15; 30-40% pixel share). REF-04 greens are olive and khaki (#ae9b62, #777b40). V3 interiors are cream and grey (ceiling #7c787b); reference interiors use saturated hue schemes.

---

## 6. Exact visual weaknesses of V3 environments

Each item cites the sheet and the frames that show it.

- **W1. The ground plane is flat and over-saturated.**
  - The lawn reads as a uniform green carpet: tufts are invisible at viewing distance, the colour barely changes, there are no flowers, clover patches, worn areas or straw tones.
  - Evidence: `sheet_materials_B.jpg` grass row (V3 f540, f1450, f1880 against REF-04 32.5 / 36.0 / 60.5 / 46.5 s); `compare_1_outdoor_campus.jpg` (f290, f540, f1450).
  - Numbers: ground hf 0.31 vs 2.42; colours 16 vs 97; saturation 0.89 vs 0.48.
  - Cause: grassHD tile is 8 m with low-contrast tufts, tinted #c2d4a2, scene saturation ×1.08.
- **W2. Surface transitions are hard polygon edges.**
  - Lawn to path: f290, f540. Lawn to road: f1450, f1510. Grass to water: f725, f820. Sand to water: f770.
  - None has a verge, wear, ruts, stones or wet band.
  - Evidence: `compare_1`, `compare_3`, `sheet_materials_B.jpg` soil and water rows.
  - Reference: REF-04 27.5 s ruts and grass strip, 44.0 s verges, 32.5 s worn path.
- **W3. Water is a flat coloured plane.**
  - A cyan field with sparse white tick marks; no foam shapes, no shoreline foam or wet band, no rocks or reeds, no reflections of bank or trees.
  - Evidence: f725, f820, f770; `sheet_materials_B.jpg` water row; `compare_3`.
  - Reference: REF-02 2.5 s and 28.0 s painted foam streaks.
- **W4. Vegetation is generic and repetitive.**
  - Trees are smooth sphere clusters in 4-5 repeated shapes with 5 near-identical greens. They are evenly scattered and isolated, with straight cylinder trunks and no undergrowth.
  - The tobacco field is one instanced plant in a strict grid.
  - Evidence: `sheet_nature_terrain.jpg` (f340, f820, f600, f1450); `sheet_materials_B.jpg` foliage row against REF-04 canopies (irregular silhouettes, clump dabs, crooked branches).
- **W5. The landscape has no land-use structure.**
  - No field patchwork, hedgerows, fence lines, farm lanes, distant farmsteads or forest masses. The valley reads as an empty lawn with dotted trees.
  - Evidence: f340, f2075, f1450; `compare_4_wide_establishing.jpg` against REF-04 46.5 s and 59.5 s.
- **W6. Architecture is a box plus texture.**
  - The dorm is smooth plaster, although the brief calls it white clapboard (`paint.ts` facadeHD has no siding).
  - Windows are painted into the wall plane; only sills and lintels are 3D.
  - Porch posts and portico columns are square sticks. The gate is two boxes and a plank. The barn is a box with two roof quads. The chapel is a box with a cone.
  - Missing everywhere: eaves detail, gutters, downpipes, corner boards, porch railings, door surrounds.
  - Evidence: `sheet_architecture.jpg` (f480, f540, f340, f865, f1450, f1880, f2000).
  - Façade texture density is not the problem (V3 façade edges 14.3% vs REF 5.5%); 3D form and variety are.
- **W7. Outdoor scenes have no set dressing or storytelling props.**
  - Campus frames show 0-3 prop types against 8-14 in the references.
  - No school sign, notice board, benches, lamp posts, bikes, mailbox, bins, flag, planters, barrels or hay.
  - Evidence: `compare_1` (f290, f540, f1450); `measurements.json` manual_prop_counts.
- **W8. Interiors are empty.**
  - Bedroom (f920-f1300): bunk, rug, window, desk only. No posters, shelf, lamp, clock, personal items, curtains, radiator, switch.
  - Diner (f1560-f1820): no menu board, pendant lamps, condiments, napkin holders, coffee machine or signage.
  - Bathroom (f30-f700): no sinks, mirrors, dryer, signs or ceiling lights.
  - Evidence: `compare_2_interior_room.jpg`. Numbers: interior background hf 0.40 vs 1.23; colours 64 vs 127.
- **W9. Interior construction has no trims and a dead ceiling.**
  - An unlit flat grey ceiling covers 10-25% of the frame: f920 17%, f650 25%, f30 12%, f1650 14%.
  - No fixtures, crown moulding or 3D skirting; the bedroom wainscot is painted into the wall texture. No door or window casings with depth.
  - Evidence: `compare_2`, `sheet_architecture.jpg` (f30), `sheet_composition_depth.jpg` (f920).
  - Reference: REF-02 44 s beams, REF-03 22 s ceiling grid with lights, REF-05 27.5 s ribbed ceiling.
- **W10. Interior lighting is uniform.**
  - No visible practicals, light pools, window light patches or falloff toward corners.
  - Cause: the camera-relative sun lights rooms from the camera side.
  - Numbers: interior top-third flat 78% vs 48%; black point 0.16 vs 0.12.
  - Evidence: `compare_2` (f920, f1150, f1650, f30) against REF-01 21.5 s, REF-02 44.0 s, REF-03 11.5 s and 50.0 s.
- **W11. Wall colours sit on the skin tone.**
  - Cream and beige walls (bathWall #efe6cf, roomWall #ecdcaa, dinerWall #f2e6cc) put the face and background at ΔE 11-13 in close-ups, against a reference median of 40. Separation relies on the ink line alone.
  - Evidence: `compare_5_close_character_bg.jpg` (f175, f440, f1000), `measure_boxes_contrast.jpg`.
- **W12. Interior palettes are near-neutral.**
  - Background saturation 0.15 vs 0.51. No deliberate hue scheme per room.
  - Evidence: `sheet_palettes.jpg` (V3 f30, f920, f1650 against REF-03 11.5 s, REF-02 44.0 s, REF-03 54.5 s).
- **W13. Depth layering is weak and foreground framing is rare.**
  - Only f290 (porch beam) and f600 (plants) use a foreground layer. Wides have two planes.
  - Flat blocks 51% vs 40%.
  - Evidence: `sheet_composition_depth.jpg`, `compare_4`.
- **W14. Windows show nothing.**
  - Bedroom and diner panes are blank pale-blue unlit planes: no exterior, curtains, blinds or light coming in.
  - Evidence: f1150, f1750, f1820; `sheet_materials_A.jpg` glass row against REF-02 44.0 s porthole and REF-03 22.0 s / 37.0 s.
- **W15. Large surfaces carry no wear, variation or line work.**
  - Plain grey gate posts (f1450), stacked-box bridge posts (f770), untextured stone steps (f2000), plain steel counter (f1560), flat orange rug (f1150), almost invisible plaster blotches (f480, f920).
  - Ink density on ground is 0 and on interior backgrounds 0.15%, against about 2% in the references.
  - Evidence: `sheet_materials_A.jpg` plaster and metal rows, `sheet_materials_B.jpg` fabric row.
- **W16. Metals and porcelain read matte.**
  - No specular highlight or reflection: bucket f700, steel counter f1560, pipes f120, toilets f30.
  - Evidence: `sheet_materials_A.jpg` metal row against REF-01 chrome balls, REF-02 brass, REF-04 gold.
- **W17. Golden-hour ground and contact shadows (minor).**
  - The golden lawn becomes flat dark olive (f1880-f2075).
  - Soft character shadows on the Huang Hall steps read as blue smudges (f2000, f2040).
  - Evidence: `compare_6_golden_hour.jpg`.

---

## 7. What V3 already does well (keep)

1. **P3 lighting chain:** PCSS soft shadows with contact hardening (tree shadows on the lawn in f340, AO under the bucket and toilets in f700). The golden-hour grade gives the strongest moods in the film (f1390, f1880). See `compare_6`.
2. **Aerial perspective outdoors.** Far/near saturation of 0.26-0.54 makes the hills recede (f340, f820, f1450). This is as strong as REF-04.
3. **Ink outline on world geometry** that matches the characters, the same family as REF-01 to 04. Do not drop it the way REF-05 does.
4. **DOF for subject isolation** in close-ups (f120, f440, f1750), as in REF-03.
5. **Façade texture layer:**
   - real-scale brick with tone jitter and soot (Huang Hall, f2000);
   - louvred shutters;
   - curtains and window glints.
   Façade detail density already exceeds the references.
6. **Wood:** bedroom floor, porch steps and rope-bridge planks read as wood, with seams, grain and chunky proportions (`sheet_materials_A.jpg` wood row).
7. **Bathroom tile language:** checker floor, tiled wainscot, stall rhythm (f30). It is believable; it only needs dressing.
8. **Character readability:** calm backgrounds never swallow the characters. Keep this as a constraint while adding detail: detail should be darker, lower-contrast or out of focus at head height.
9. **Rolling terrain with a river channel and coherent scale.** Character heights match the guide.
10. **Painted clouds and a sky gradient.**

---

## 8. Prioritised improvement plan

Acceptance numbers use the scripts in `analysis/reference/tools/` (metrics.py and others), run on a render of the same shot at 540×960.

### P1: largest visual impact, affects most shots

| ID | System | Change | Expected impact | Acceptance criteria |
|---|---|---|---|---|
| P1-1 | terrain + vegetation + materials | Layered ground cover: large-scale tone patches (3-4 greens plus straw and olive), mid-scale clover and worn patches, instanced grass clumps and tufts near camera (LOD), wildflower sprinkles, lawn albedo desaturated to the guide's "calibrated colour". | Removes the flat green carpet that fills 30-40% of every exterior frame. | On a re-render of f540 and f1450: ground hf ≥ 1.5 (now 0.31), colours ≥ 60 (now 16), saturation 0.40-0.60 (now 0.89). No tile repetition visible from 8 to 80 m on an f340-type aerial. Face/background ΔE ≥ 25 kept in exterior close-ups. |
| P1-2 | terrain / roads / water | Transition system: paths and roads with noisy edges, ruts, a centre grass strip, scattered stones; verge grass along edges; riverbank with mud/sand gradient, wet band, rocks and reeds; dirt and plants at wall bases. | Turns diagram-like ground into a place. | No straight boundary between two ground materials longer than 1 m in any frame. Every transition band is ≥ 0.3 m wide with ≥ 3 tones. Shorelines have a visible foam or wet line. |
| P1-3 | interiors + props | Room dressing kits (dorm bedroom, bathroom, diner) with wall-mounted items (posters, shelf, clock, notice or menu board, mirrors), ceiling fixtures, 3D skirting, crown and casings, window reveals with curtains or blinds and an exterior view card. | Biggest gap in close and medium interior shots (a third of the film's runtime). | Medium shot shows ≥ 8 prop types (now 2-5). Interior background hf ≥ 1.0 (now 0.40). Top-third flat ≤ 55% (now 78%). Unlit plain ceiling ≤ 8% of frame unless it carries fixtures, beams or tiles. |
| P1-4 | interiors (lighting via env meshes, P3 untouched) | Practicals plus light shapes: emissive lamps with bloom, additive light-pool decals on walls and floors, a window-light patch, gentle falloff to the corners. Implemented in `src/env/` because `src/videos/school` lighting is frozen. | Gives interiors the depth and mood of REF-01, 02 and 03. | Every interior shot has ≥ 1 visible practical and ≥ 1 shaped pool (pool centre luma ≥ 1.25× the surrounding wall). Horizontal wall luma gradient across the frame ≥ 15%. Interior black point p5 ≤ 0.13. |
| P1-5 | materials / composition | Character-aware wall colours: room palettes chosen against the peach skin, with saturated hue schemes per room. | Better separation without bigger outlines. | No wall base colour within ΔE 15 of the skin tone. Close-up face/background ΔE ≥ 25 (now 13). Interior background saturation ≥ 0.30 (now 0.15). |

### P2: strong impact, mostly in specific environments

| ID | System | Change | Expected impact | Acceptance criteria |
|---|---|---|---|---|
| P2-1 | vegetation | Tree generator with irregular canopy silhouettes, clump-dab painting, visible crooked branches, 4+ species for Kentucky (oak, maple, sycamore, red cedar), size classes, groves, hedgerows and riverside tree lines, undergrowth. Tobacco with ≥ 3 variants, height jitter, gaps and slight row curvature. | Fixes the lollipop look in every outdoor shot. | No duplicate silhouette within one frame (seed check). ≥ 60% of trees in an aerial are in groups or lines. Undergrowth at ≥ 50% of near and mid trees. Tobacco grid not detectable by eye. |
| P2-2 | architecture | Dorm with real clapboard (geometry or inked siding), window reveals ≥ 0.1 m with frames, porch railing and turned posts, fascia, gutters and downpipes, corner boards, foundation planting. Chapel with door surround, steps and belfry louvres. Kentucky tobacco barn with hinged vent boards, doors and loft. Gate with an original signboard or arch. Roof variety (dormers, cupola). | Buildings read as places, not boxes. | Asset sheet next to the Dad scale character: every window has a 3D reveal; ≥ 3 roofline features per main building; dorm siding visible at f540 distance; validator passes. |
| P2-3 | props | Campus and farm prop kit: lamp posts, benches, notice board, bike rack, bins, flag pole, mailbox, hay bales, barrels, tobacco sticks and racks, wheelbarrow, crates, fence variants, dry-stone wall. | Story and scale cues outdoors. | ≥ 6 prop types in any campus medium shot (now 0-3). Every prop grounded with AO or a contact shadow. |
| P2-4 | terrain (landscape layer) | Land-use layer: field patchwork (pasture, tobacco, hay stripes), fence and hedge borders, farm lanes, distant farmsteads, forest masses on ridges. | Wides read as an inhabited valley (REF-04 46.5 s). | Aerial shows ≥ 4 distinct land textures; wide-shot strong edges ≥ 7% (now 4.6%) while far/near saturation stays ≤ 0.8. |
| P2-5 | water / atmosphere | Painted river: flowing foam and ripple shapes, depth gradient from the bank to the centre, painted reflections of bank and sky, foam rings around rocks. | River scenes match the REF-02 water language. | Water shows ≥ 3 tonal bands and visible surface shapes in f725 and f820 framings; no hard shoreline. |

### P3: polish

| ID | System | Change | Acceptance criteria |
|---|---|---|---|
| P3-1 | materials | Edge wear, dirt at bases, panel colour jitter; specular or matcap highlights on metal, chrome and porcelain. | Each metal or porcelain object shows a highlight; no single-colour surface larger than 1 m² near camera. |
| P3-2 | scene assembly / composition | FG framing pieces (branches, foliage cards, door frames, porch posts, bars) used with DOF; per-shot dressing checklist. | ≥ 50% of shots have a FG element; whole-frame flat blocks ≤ 45% (now 51%). |
| P3-3 | materials | Inked joints inside textures (mortar, plank seams, tile grout) matching ink-pass weight and fading with distance. | Ink density on ground and interior regions 1-2.5% (now 0 and 0.15%), without over-busy head-height zones. |
| P3-4 | terrain + lighting | Golden-hour ground keeps texture; character shadows tinted less blue. | Golden lawn hf ≥ 1.0; no blue blob shapes on steps (f2000 re-render). |
| P3-5 | atmosphere | Light shafts in interiors, layered clouds, an optional weather kit (rain streaks) for future stories. | Visual review only. |
| P3-6 | materials | Stylised texture scale: fewer, larger units for stone and brick near camera (REF-04 style), real scale only far away. | Brick and stone read as units, not noise, at f1880 distance. |

**Order of work:** P1-1, P1-2, P1-3, P1-4 and P1-5 can run in parallel by area owner (terrain, interiors, lead for materials). P2 follows; P2-1 and P2-4 depend on the P1-1 ground system.

---

## 9. What NOT to copy

**Specific designs and text** are their creators' work. Our environments must stay original.

| Reference | Do not copy |
|---|---|
| REF-04 | The dragon jar and frog design, the heraldic crests and banners, the castle and throne designs, the parade layout. |
| REF-02 | The ship and sail designs and emblems, the "STORM OIL" can. |
| REF-03 | The "CAREER DEVELOPMENT ROOM" sign, the breaker-panel gag labels, the calligraphy scroll. |
| REF-05 | The "CANYON SHORT LINE", newspaper and banner texts. |
| REF-01 | The "MENLO PARK LABORATORY" sign, the concentric-ring floor, the elevator dial. |

Copy principles only: density, props telling the story, light shapes, layered depth.

**Techniques to avoid:**
- **REF-05's untextured, un-inked environment look** clashes with our inked characters. So do its stretched textures and low-poly facets visible in close-up (5.0, 12.5, 39.0 s), its glowing VFX rails and its heavy motion blur.
- **Over-busy, high-contrast backgrounds at head height.** REF-04's parade (14.5 s) and city work only because they are tiny and hazed.
- **REF-01's near-black frames** (62% dark frames per the existing report) do not fit our bright school story. Use the dark-practical approach only for night or mood scenes.
- **Frequent Dutch tilts (REF-02) and extreme DOF that blurs the whole set (REF-03 at 0.5 s).** These are camera choices, not environment quality.
- **Medieval content.** Our setting is rural Kentucky. Translate REF-04's land-use and density principles; do not import castles or heraldry.

---

## 10. Uncertainty

- How the references were made is not proven. The REF-05 game-engine look is an inference from frame evidence only. REF-01 to 04 show ink on environment geometry and texture-level line work; I make no claim about their tools.
- Region metrics rest on 5-8 hand-placed boxes per group. Treat them as strong directional evidence, not precise targets. The acceptance thresholds in §8 are proposals, set between V3 and the reference medians.
- Face/background ΔE is partly confounded by character design (peach skin against white reference heads).
- Some reference environments are seen only briefly (desert, banquet, rubble). Their descriptions are lighter.
- I did not analyse motion: water animation, foliage sway, camera parallax. All findings come from still frames.

---

## 11. Files produced (`analysis/reference/` unless stated)

- **Report:** `PHASE_11_ENVIRONMENT_REFERENCE_ANALYSIS.md` (workspace root).
- **Contact sheets** (every environment): `contact_REF-01.jpg` to `contact_REF-05.jpg`, `contact_V3.jpg`.
- **Material crops** (10 families, reference against V3): `sheet_materials_A.jpg` (wood, stone/brick, plaster, metal, glass), `sheet_materials_B.jpg` (fabric, foliage, grass, water, soil/road).
- **Topic sheets:** `sheet_architecture.jpg`, `sheet_nature_terrain.jpg`, `sheet_composition_depth.jpg`, `sheet_palettes.jpg`.
- **Comparisons:**
  - `compare_1_outdoor_campus.jpg`
  - `compare_2_interior_room.jpg`
  - `compare_3_nature_water_bridge.jpg`
  - `compare_4_wide_establishing.jpg`
  - `compare_5_close_character_bg.jpg`
  - `compare_6_golden_hour.jpg`
- **Measurement regions:** `measure_regions.jpg`, `measure_boxes_contrast.jpg`.
- **Data:** `measurements.json` (all summaries, definitions, palettes, prop counts, ceiling shares), `measurements_frames.csv`, `measurements_regions.csv`, `measurements_depth.csv`, `measurements_contrast.csv`.
- **Frames:** `frames/` (108 reference frames + 35 V3 frames, full resolution).
- **Scripts:** `tools/` (frame extraction, metrics, sheet builders), for re-measuring new renders against §8.
