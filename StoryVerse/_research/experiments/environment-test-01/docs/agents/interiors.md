# Interiors + furniture (Phase 11D prototypes): interior development agent

Owner files: `src/env/interiors/**`, `variants/interiors_*.json`, `review/interiors/**`, this file.
Nothing outside these paths was edited. `SCENES` is imported from `src/env/scenes/registry` (lead instruction).

## 1. Files

| File | Contents |
|---|---|
| `kit.ts` | local helpers: bevelled parts (`bx`, `cy`, `bar`, `pipe`, `lt`, `ex`, `sph`, `turnedLeg`), wood grain flip (`vgrain`), palettes (`PAL`), `wood()` picker, anchor constructors (`A.sit/lie/place/open/use/stand/climb/door/spawn/cam/grip`), `moveAnchors`, `optional()` (use a props / vegetation asset only if it is registered), **`lightPool()`** (additive light-pool decal, see 4) |
| `room.ts` | room construction kit: `buildRoom(spec)`, `doorAnchors(spec)`, `wallFrame()`, fixtures, wall details, view cards |
| `furniture_a.ts` | school + seating + tables (14 entries) and shared clutter (`book`, `notebook`, `mug`) |
| `furniture_b.ts` | beds + storage (8 entries), `bedding()`, `fillShelf()` (procedural books) |
| `furniture_c.ts` | kitchen, workshop, lamps, diner counter (8 entries), `cabinetRun()` |
| `decor.ts` | room dressing (not registered, the props agent owns `prop_*`): posters, framed pictures, clock, cork board, wall chalkboard with alphabet strip, wall shelves, coat hooks with bags/coats, globe, potted plant, floor clutter (clothes, shoes, backpack, ball, bin, boxes, barrel, crate), string lights, pennant, menu board, neon sign, mirror, wallpaper stripes, fire extinguisher |
| `templates.ts` | `defineInterior()` + the 6 furnished interiors |
| `preview.ts` | `SCENES["interior_view"]` preview scene (9:16, characters standing and sitting on anchors, anchor debug markers) |

## 2. Room kit API (`room.ts`)

```ts
buildRoom({
  w, d, h, wallT?,                      // interior size (x, z), ceiling height, wall thickness (0.16)
  floor: "mat_…" | "#hex[:finish]",
  wall: { upper, lower?, dado?, wainscot?: "panel" | "boards" | "none", trim?: "#hex", frieze? },
  wallBySide?: { back?: {upper, lower}, ... },
  ceiling?: { surf, beams?: { dir: "x"|"z", n, w?, h?, surf? }, coffers?: n, none? },
  skirting?: { h?, col? } | false, crown?: { size?, col? } | false,
  openings?: [{ wall, kind: "door"|"window"|"arch"|"pass", at, w, h, sill?, panes?: [cols, rows],
                open?: deg, hinge?, swing?, glazedDoor?, leafCol?, frameCol?,
                dress?: "curtains"|"blinds"|"none", dressCol?, view?: "garden"|"town"|"yard"|"none", id? }],
  fixtures?: [{ kind: "pendant"|"dome"|"globe"|"lantern"|"bulb"|"panel"|"chandelier", x, z, drop?, col?, pool?, poolY?, poolR? }
             | { kind: "sconce", wall, at, y?, pool? }],
  deco?: [{ kind: "radiator"|"vent"|"switch"|"outlet"|"pipe", wall, at, ... }],
  cutaway?: { front?: "omit"|"low", back?, left?, right? },
  seed?,
}) -> { root, anchors (doors), wallPt(side, at, y, out), wallYaw(side), spec }
```

* Frame: footprint centred on the origin, finished floor y = 0 (0.03 m slab below), front wall = +z (the default camera side).
* Wall frames: back (U = +x), front (U = -x), left (U = -z, toward the back), right (U = +z, toward the front). An opening's `at` is its centre offset from the wall centre along U; decor uses the same frame through `wallPt`/`wallYaw`.
* Walls are built as pieces around the openings with **continuous metre UVs** (brick / tile courses line up across pieces), split at the dado into lower / upper surfaces. Real reveals (jamb linings), casings with head cap + plinth blocks, window stool + apron, sash frame, meeting rail and glazing bars, curtains (pleated extrusion on a brass rod with finials and tie-backs) or venetian blinds (tilted slats, part-lowered by seed), panelled door leaf on a pivot (open angle, glazed option, brass knobs + escutcheon).
* Trims: two-step skirting, dado rail, **raised panel wainscot** (stiles, rails and fielded centre boards that ink as panels), extruded cove crown moulding, optional frieze band.
* Ceiling slab, beams and coffers never cast shadows (V3 convention: the camera-relative sun still lights the room through the cutaway); walls and furniture do cast, so the sun through the window openings throws real window patches with glazing-bar shadows.
* Windows have **no opaque glass** (the library has no transparent glass material); instead an emissive **exterior view card** (sky bands, clouds, hills + trees / town roofs / yard wall) sits 0.9 m outside each window, never shadowed, so a window always reads as daylight with a view (P1-3).
* Cutaway: `"omit"` removes a wall (and its trims/openings); `"low"` builds a capped 0.95 m half-wall (foreground framing element).

## 3. Anchor conventions

All in the asset's local frame (furniture) or room frame (interiors); interiors list every anchor of their furniture with the placement tag as prefix (`desk_r1c2:seat`, `bunk:top`, `booth_1:seat_s1`).

| kind | pos | dir | data |
|---|---|---|---|
| `sit` | **0.2 m in front of the seat centre** (motion.ts `sit()` puts the pelvis 0.18 m behind the anchor), y = seat height | the way the sitter faces | `seatH` |
| `lie` | centre of the mattress top | head -> feet | `surfaceH`, `length` |
| `place` | centre of the surface | - | `w`, `d` |
| `door` | 0.45 m inside the room in front of the opening | facing the door | `width`, `swing`, `hinge` |
| `climb` | foot of the ladder | climbing direction | `stepH`, `stepD`, `steps` |
| `open` / `use` | where to stand / reach | facing the thing | `what` (drawer, wardrobe_doors, oven_door, sink, play, ...) |
| `stand` / `spawn` | floor point | facing | - (`lane_i` spawns sit in the centre of each walking lane) |
| `cam` | camera position | normalised look direction | `lookX/Y/Z`, `fov`, `aspect: "9:16"`, `note` |

Interiors place furniture at **fixed** positions; the seed only changes palettes, wear, clutter, drawer/door states, books, posters. That keeps the registry anchors (static metadata, used by `assembly/assemble.ts`) valid for every seed. `obj.userData` also carries `anchors`, `sun` (world direction toward the sun, through the windows), `lanes` and the room spec.

## 4. Light pools (P1-4) without touching P3

`lightPool(g, pos, normal, w, h, hex, k, cone)` adds an elliptical additive decal (ShaderMaterial, additive blending, depthWrite off, `NOINK` layer, no shadows, `userData.keep` so it is not merged). Used automatically under every ceiling fixture (floor or table-top pool: `poolY`), as a cone on the wall above every sconce, under the floor lamp, on the desk under desk lamps, behind the neon sign. Lamp shades / bulbs are emissive `colorMat(…, "emissive", { emissiveK })` > 1, so they bloom in the P3 post chain. This is the only non-`colorMat` material in the area and it is an effect decal, not scenery surface (lead's P1-4 note asked for exactly this).

## 5. Implemented (registered, validator 0 failures)

### Furniture (30, category `furniture`)
`fur_school_desk_combo`, `fur_teacher_desk`, `fur_classroom_chair`, `fur_board_stand`, `fur_wooden_chair`, `fur_dining_table`, `fur_armchair`, `fur_sofa`, `fur_office_chair`, `fur_stool`, `fur_diner_booth`, `fur_counter_stool`, `fur_rug`, `fur_piano`, `fur_bunk_bed`, `fur_single_bed`, `fur_wardrobe`, `fur_bookshelf`, `fur_filing_cabinet`, `fur_locker_bank`, `fur_hospital_bed`, `fur_study_desk`, `fur_kitchen_counter`, `fur_stove`, `fur_refrigerator`, `fur_workbench`, `fur_floor_lamp`, `fur_desk_lamp`, `fur_drill_press`, `fur_diner_counter`.
Seeded variation: wood / paint / fabric from calibrated palettes, drawer and door states (filing drawer out with files, wardrobe door open with clothes, locker open with a bag), clutter (books, notebooks, pencils, apples, mugs, kettle or fruit bowl, toolbox, offcuts), bedding made or rumpled, number of spindles, swivel angle, procedural book rows (stacks, leaners, gaps, ornament shelves). Parameters are listed in each entry's `notes` (e.g. `size`, `wood`, `open`, `length`, `pegboard`, `dress`, `kind`, `on`). 360-3500 triangles each (budget 8000).

### Interiors (6, category `interior`)
| id | room | furniture / dressing | cams |
|---|---|---|---|
| `int_classroom` | 8.4 x 7.2 x 3.2, linoleum, panelled wainscot, coffered ceiling, 3 windows with blinds + radiators, glazed door | 12 desk combos in two blocks with an aisle, teacher's desk + chair, 2 bookshelves, filing cabinet + globe, wall chalkboard with alphabet strip + map roll, clock, cork board, coat hooks with bags, posters, sill plants, backpacks, bin, 6 globe pendants with pools | main / pupils / close |
| `int_dorm_bedroom` | 5.2 x 6 x 2.8, plank floor, pine board wainscot, striped wallpaper (geometry), beamed ceiling, curtained window | bunk bed, 2 study desks (+ office / wooden chair, lamps), wardrobe, bookshelf, rug, floor lamp, string lights, sconce, pendant, cork board, pennant, posters, mirror, clock, clothes heap, shoes, backpack, ball, bin, plant | main / bunk / desk |
| `int_workshop` | 10 x 8 x 4.6, concrete, painted lower band + brick, steel beams under plank ceiling, clerestory + side windows | 2 workbenches with pegboards of tools, island bench, 2 drill presses, tool cabinet, lockers, stools, lumber rack, chain hoist, sawhorses + plank, barrels, crates, boxes, duct + conduits, work lamp, fire extinguisher, posters, clock, dome pendants | main / bench / high |
| `int_diner` | 9 x 7 x 3.1, checker floor, two-tone walls with chrome trim, blinds on the window band | 2 booths, 2 tables + 4 chairs, chrome counter (cake stand, dispensers, register), 4 stools, back counter + grill + fridge, menu board (lit header), "EAT" neon, jukebox, clock, pictures, coat hooks, plant, dome + globe pendants | main / booth / counter |
| `int_kitchen` | 4.8 x 4.6 x 2.8, terracotta (seeded), subway tile dado, beams, 2 curtained windows | counter run with sink + tap + jars, stove with pot, fridge with magnets + drawing, table for four with fruit bowl and plates, pan rail, plate shelf, jar shelf, clock, calendar, plants, pendant over the table | main / table |
| `int_library` | 8 x 7.5 x 3.6, herringbone parquet, walnut panelling + deep wall colour, coffered ceiling, chandelier, tall velvet-curtained windows | 10 tall bookshelves + rolling ladder, reading table with 4 chairs and banker's lamps, reading corner (rug, 2 leather armchairs, floor lamp, side table with cup), piano + stool, globe on a stand, gilt pictures, clock, sconces, plant | main / reading / table |

Each interior: anchors for every seat / bed / door / table / appliance, 2-3 portrait `cam` anchors, `lane_*` spawns + named stand points, walkable lanes (>= 0.9 m) in `userData.lanes` and the entry notes.

### Preview scene
`{ "comp": "EnvScene", "scene": "interior_view", "args": { "id": "int_classroom", "views": [{ "cam": "cam_main", "chars": [{ "key": "jen", "sit": "desk_r1c3:seat" }, { "key": "head", "at": "teacher_spot" }] }], "debug": false } }` (frame i = views[i]; cues `sit` anchor / `at` stand anchor / `stand: [x, z, yawDeg]`; `debug: true` draws coloured anchor markers). The per-template world sun is converted into EnvWorld's camera-relative azimuth.

## 6. Review outputs (`review/interiors/`)
* `sheets/fur_final_f*.png` (2/3 scale, Dad scale character) + `furniture_sheet_*.png` contact sheets; `sheets/fur_seed2_*` = seed variation (Jensen scale).
* `int_<id>_main.png` best camera per interior; `*_seated.png` with characters seated on anchors (`sitAt`); `anchors_classroom.png` (debug markers: orange sit, green door, yellow place, cyan stand, white spawn, magenta cam); `detail_classroom_window.png` (reveal, sash, blinds, view card, radiator, crown), `detail_library_door.png` (panelled door, casing, plinth block, wainscot, sconce pool).
* Frames from the v1 pass (`*_bunk_seated`, `*_bench_seated`, `*_booth_seated`, kitchen) predate the last dressing pass (dorm ceiling beams / clothes heap, workshop duct + second drill press, diner tables + "EAT" neon); `iter/` holds every iteration.

Visual self-assessment against the reference-analysis P1 targets: dressing >= 8 prop types per medium shot in every interior (classroom ~14, dorm ~15, workshop ~14, diner ~12, kitchen ~12, library ~12); every shot has a visible practical (globes, pendants, domes, sconces, chandelier, string lights, neon, lamps) and floor / wall pools; ceilings carry coffers (classroom, library), beams (dorm, kitchen, workshop) or pendants, but the diner ceiling is still plain; wall schemes avoid cream/peach at head height (sage, blue, purple, teal, red/mint, deep green over walnut).

## 7. Performance
Template builds 0.2-1.5 s headless (validator), 23k-60k triangles at lod 0 after `mergeByMaterial` (budget 120k); render 140-290 textures, ~200-290 draw calls, first frame 10-20 s (texture painting), then 0.4-1.6 s per frame at 540x960; min free RAM during renders 630-900 MB. Furniture 360-3500 triangles. `lod: 2` replaces books with blocks (other builders ignore lod for now).

## 8. Honest weaknesses
* Ceilings are still the weakest area in tall portrait frames (plain slab between beams / coffers; no ceiling tiles, no vents or sprinklers).
* Light pools are decals: they do not respect occluders (a pool under a pendant also lights the floor under the table), and the sun still passes through ceilings (V3 convention), so a room never has a dark "night" mood yet.
* No real glass (no transparent material in the library): windows are open frames in front of emissive view cards; from steep angles the card edge can show.
* Curtains are a single pleated extrusion (no gathering at the tie-back); blinds have no cords detail; rugs are flat stacked plates.
* Upholstery is bevelled boxes + spheres; no sag or seams beyond piping strips. Soft clutter (clothes, bedding heaps) is primitive.
* Desk/chair anchors assume the chairs are tucked in at fixed positions; chairs never pull out with seed (kept static so registry anchors stay valid).
* Kid desk combo anchors are kid size only (`size: "teen"` changes geometry but not the static anchors).
* Collision for the assembler is the bounding box of the whole interior (rooms should be placed with `noCollide` and walkability taken from `lanes`).
* The validator's size check runs with seed 1 only; a few entries (wardrobe, lockers) change depth when a door opens.
* Props / vegetation from other agents are used only through `optional()` ids (`prop_globe`, `veg_potted_plant`, ...) that did not exist at build time, so all dressing is local.

## 9. Planned (not implemented)
Expansion to **250 furniture** and **75 interior templates**, by meaningful axes (not recolours):

Furniture families (~25 families x ~10 variants):
* **Construction style** per period: victorian (turned, carved aprons, cabriole legs), early20c (mission / arts & crafts slats), midcentury (tapered splayed legs, plywood shells), modern (steel tube, slab), rustic (log, plank), palace (gilt, upholstered, carved crests). Implemented as part libraries (legs, backs, arms, feet, handles, cornices) combined by a style table.
* **Function families:** seating (chair, armchair, sofa, bench, stool, throne, pew, bleacher, bar), tables (dining, coffee, side, desk, lab bench, conference, altar), sleep (single, double, bunk, cot, crib, hospital, hammock, futon), storage (wardrobe, chest, dresser, sideboard, cabinet, shelving, lockers, safe, crates), kitchen & appliances (counter runs, island, range, fridge, sink unit, washing machine), workshop & lab (bench, machine tools, fume hood, shelving racks), office (desk system, filing, copier, water cooler), medical (bed, screen, trolley, cabinet), retail / diner (counter, display case, shelving gondola, booth), school (desk generations, lab stools, gym equipment), palace / church (throne, pews, lectern, organ), lighting (pendant, floor, desk, chandelier, candelabra, lantern), textiles (rugs by weave pattern, curtains, wall hangings).
* **Variation axes within a family:** size class (child / adult / grand), material set (wood species, paint, metal, upholstery), state (new / worn / broken, open / closed, made / messy), dressing level (bare / lived-in / cluttered), period details.

Interior templates (75): ~15 room *types* x ~5 *layouts / periods*: home (kitchen, living room, bedroom, kids' room, bathroom, attic, cellar), school (classroom eras, science lab, gym, cafeteria, library, office, dorm), work (office, workshop, factory floor, garage, warehouse, shop, bakery), civic (hospital ward, police station, court, church, palace hall, throne room, museum), hospitality (diner, café, bar, hotel room, train / ship cabin). Axes: layout (rows / clusters / U / perimeter), period, wealth (poor / middle / rich dressing), time-of-day mood (day sun through windows / evening practicals), tidiness. Shared components: a `RoomSpec` palette library (wall schemes vetted against skin tone), dressing kits per room type, and the anchor + lane conventions above so the Environment Agent can block characters automatically.

Next technical steps: ceiling kits (tiles, vents, sprinklers, skylights), L-shaped and multi-room shells with interior doors, stairs (with `climb` anchors), real glass once the lead adds a transparent library material, an evening mode (sun blocked by the ceiling + stronger practical pools), occlusion-aware pools (cut by furniture footprints).
