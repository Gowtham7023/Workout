# Props & vehicles (Phase 11D prototypes) — props agent notes

Owner files: `src/env/props/**`, `variants/props_*.json`, `review/props/**`, this file.

## Implemented (registered, `prototype: true`, validator 0 failures)

### Construction approach
- **Kit** (`props/kit.ts`): a seeded builder `Kit` (rng from `seedOf(id, seed)`, lod-aware segment counts, `K.add`, `K.p(param)`),
  `def()` = `register()` with category from the id prefix (`prop_` / `veh_`), `source: "original"`, `prototype: true`.
- **Real construction, not boxes**: planks are separate bevelled slats whose UVs are remapped onto ONE painted board of the
  library wood texture (`plank()`, `slatFlat/Edge/Up`, `post()`, `beam()`), so grain follows each slat and no painted plank
  seam runs through a modelled slat. Stave vessels (barrel, bucket, well bucket) are faceted lathes with stave-aligned
  grain + hoops + sunk heads. Nails/rivets (`nails()`), hoops (`hoop()`), metre-UV `torus()`, `rod()`, `archPts()`.
- **Materials**: only library `mat("mat_…")` and `colorMat(hex, finish)`; metals use the `metal`/`enamel` finishes (specular
  highlights), rust bands use `mat_metal_rust`. One local material helper: `glassMat()` = the library `mat_glass_clear`
  texture on a **transparent** twoTone Phong (depthWrite off → `noInkFallback` puts it on NOINK, so the ink pass outlines the
  seats seen through windows instead of the pane). Mentioned here because it is a new material variant outside the lead's
  library; the lead may want to promote it.
- **Seeded variation** (no Math.random): colours from muted palettes (`PAL`), wear choices (rusty vs painted hoops, weathered
  vs oak wood), contents (crate straw, fruit kind, books count/sizes/colours, notice-board papers, pickup/wagon load, meal
  type, letters in the mailbox, flag up/down), small rotations/offsets of slats, posts, stacked items.
- **Wheels** (`props/wheels.ts`): `carWheel` (rounded tyre lathe + pressed rim + hubcap + lug nuts, optional whitewall),
  `woodWheel` (iron tyre, felloe with joints, tapered dished spokes, turned nave with iron bands), `wireWheel` (tyre, rim,
  hub, laced spokes), `lugWheel` (tractor lugs). All are separate groups, axle along x; `spinner()` sets
  `userData.update(t)` → `rotation.x = speed·t / r` (`params.speed` m/s, or `obj.userData.speed` at runtime).
- **Automotive bodies** (`props/autobody.ts`): a side profile polygon with real wheel-arch notches is **clipped**
  (Sutherland–Hodgman) into nose / tail / floor tub / door pieces, each extruded across the width with a bevel (rounded body,
  natural panel gaps at cuts). Greenhouse = transparent glass solid + painted roof + A/B/C pillars + chrome sill; bench seats
  inside; dashboard; doors are separate pivot groups hinged at their front edge with an inner door card.

### Anchor conventions (local frame, front +z, driver on the left = +x)
- `grip`: `pos` = where the fist closes on the handle; `dir` = wrist → fingertips while gripping; `data.pose = "grip"`,
  `data.carry` = `hang | hold | two_hand | push | steer | row | shoulder`, `data.axis` = handle axis, `data.pair` = the other
  hand's grip for two-handed carries, optional `data.hand`. Compatible with the motion tools' `HandGoal`:
  `at = pos − dir · 0.45 · handLength`, `pose: "grip"` (same 0.45 grip point as `char/props.ts`).
- `sit`: `pos = [x, seatH, z]`, `dir` = facing, `data.seatH` (= pos.y, what the assembler's `sitAt` uses). Vehicles add
  `data.floorY` (foot floor), `row`, and for bikes/scooters/boats `ride` (+ `pedalY`/`footY`), wagons/tractors `climb: 1`.
- `place`: `data.w/d` surfaces (bench seat, barrel top, picnic table, pickup/wagon beds, sawhorse plank).
- `use`: `data.action` (open_mailbox, buy_paper, turn_windlass, hammer, spin_globe, pull_rope, hoist_flag, turn_valve,
  read_gauge, drill, saw_plank, warm_hands, throw_coin, open_trunk, open_tailgate, unload …) + optional `handY/lookY/workY`.
- `enter` (vehicles, tent): standing spot outside the opening, `dir` toward it; vehicles give `data.door` (mesh/pivot name),
  `hinge: "front"`, `side`, `width`, `swing: "out"`, `maxDeg`, `hingeX/hingeZ`. `climb` for bus steps, ladder, wagon, tractor.
  `door` on the farm gate. `stand`, `lean`, `look`, `lie` where natural.
- Runtime controls: vehicles expose `userData.setDoor(name, k)`, `userData.doors`, `params.doors {name: k}` / `params.open`;
  farm gate `userData.setOpen(k)` / `params.open`; flag and campfire animate in `userData.update(t)`; animated sub-groups set
  `userData.keep = true` (the assembler then keeps the whole asset live, unmerged).

### Entries (47 props, 9 vehicles)
(see the table at the end; tris at lod 0 from `measurements/env_validate.json`)

PLACEHOLDER_TABLE

## Performance
- Props 316–5.5k tris (budget 6k), vehicles 2.2k–14.8k (budget 20k; the wagon includes its built load). Build times 2–190 ms
  headless. Many small meshes per prop (nails, slats): fine for the assembler (static props are merged per material), but a
  vehicle/animated prop stays unmerged → use few hero vehicles per shot, `lod: 2` for background (drops nails, spokes, lugs,
  stencils, fewer segments).
- `colorMat` creates one 256 px texture per (hex, finish): palettes are finite lists, never continuous colour jitter.

## Honest weaknesses
- **Door openings vs interior**: car doors open on a real floor tub, seats and door cards, but the GLASS of the greenhouse is a
  single transparent solid owned by the body: an opened door leaves its window glass in place (reads like a frameless
  hardtop with the window up). Door glass per door is planned.
- **Glass**: the transparent glass is a local material variant (library texture, twoTone Phong, opacity 0.42); it is not
  in the lead's material library and does not reflect the actual sky.
- **Proportions vs real vehicles**: cabins are deliberately tall (roof 1.78 m sedan, 1.84 m pickup) because the V3
  characters' heads are huge (seated head top ~1.7 m). Bikes/scooters are scaled to the short adult legs (saddle 0.64 m).
  This is intentional stylisation but makes cars look slightly "bubble cab".
- **Interior**: bench seats are rounded boxes, no seat belts, simplified dashboards, no pedals. The bus has full-width
  benches without an aisle.
- **Soft goods** (sacks, bread, cloth, tent canvas) are noise-displaced blobs / simple planes, not cloth-simulated; the tent
  canvas sides are flat planes.
- **Text**: signs, labels, timetables and newspaper headlines are abstract dark bars (no text rendering); the bus has no
  "SCHOOL BUS" lettering.
- **Fruit, books, logs** are many small meshes: fine as single props, but heavy if scattered by the hundreds (use lod 2 /
  instancing; the fruit crate is the densest prop at 5.5k tris).
- **Wear** is expressed by material choice (weathered wood, rust hoops/bands, chipped enamel finish) and jitter, not by a
  dedicated edge-wear pass; dirt/moss decals are planned.
- The validator only checks seed 1 for size/anchors; anchors are static metadata, so builds whose layout varies by seed
  (signpost arrows, crate stack top crate) keep anchors at the stable parts only.


## Planned (NOT implemented)
Expansion to the final minimums (500 props, 75 vehicles). Variation axes are **construction** axes (form, period, region,
function, contents, condition), never recolours alone; colour palettes stay a secondary seed axis.

**Props (500)** — 12 families x builders with 3-6 meaningful parameter axes each; target ~40 builders yielding ~500 named
registry entries (each entry = a builder + a fixed parameter set that changes the silhouette or story, e.g.
`prop_crate_stack_market_apples`, `prop_crate_military_ammo`, `prop_crate_tea_chest_asia`).
| Family | Builders (now -> planned) | Axes that create real variants | Entries |
|---|---|---|---|
| Street furniture | mailbox, bench, bin, lamp, hydrant, news box, bus stop -> + phone booth, pillar box, bollards, parking meter, kiosk, traffic light, planters, bike rack | period (gas lamp / sodium / LED), region (UK pillar box, US curbside, JP), material (cast iron / timber / concrete / plastic), condition | 70 |
| Village & farm | well, wheel, barrel, crates, hay, anvil, amphora, bucket, sacks, fence -> + trough, haystack round, scarecrow, beehive, butter churn, milk churns, chicken coop, pump, stone wall piece, cart parts | period (medieval->1950s), region (Mediterranean / N. Europe / Asia: rice baskets, woven granary), contents, size, wear | 80 |
| Tools & workshop | wheelbarrow, ladder, tote, rack, sawhorses -> + workbench with vice, tool chest, grindstone, forge, paint cans, ropes, lumber pile | trade (carpenter/smith/mason/gardener), period, tidy vs used | 45 |
| School & study | globe, books, backpack, notice board, bell, flag pole -> + chalkboard easel, lockers, lunch tray, sports gear, trophy case, microscope, abacus | era (1900 slate & ink / 1960s / modern), grade level (kid scale), subject | 45 |
| Industrial | drum, pallet, cylinders, pipes, drill press -> + lathe, conveyor, crane hook, barrels on rack, control panel, generator, boiler, buoy, nets | period (steam / diesel / modern), sector (dock, mine, mill, lab), rust/condition | 60 |
| Travel & signage | suitcase, trunk, signpost -> + milestone, station clock, ticket booth, luggage cart, road signs by region, map board | era, region (sign shapes/colours by country), luggage type | 35 |
| Food & kitchen | fruit crate, bread basket, plate, mugs -> + market stall goods, fish crates, cake stand, cauldron, picnic hamper, ice-cream cart goods, sushi/dim-sum trays | cuisine/region, meal (breakfast/lunch/feast), served vs raw, quantity | 60 |
| Outdoor & camp | picnic table, gate, campfire, firewood, tent, fountain -> + hammock, swing, sandbox, BBQ, garden gnome... birdbath, statue plinth, well pump, clothes line, kayak rack | setting (park/garden/camp/palace), period, season dressing (snow caps, leaves) | 60 |
| Palace / fantasy / military / sci-fi | -> throne-room props, banners, armour stand, weapons rack, cannon, sandbags, crates military, holo-kiosks | period + faction | 45 |
Shared upgrades: a `contents()` system (heaps of any small prop inside containers), a `wear()` pass (edge darkening via vertex
colour, rust/moss decals as separate thin meshes), `params.state` (open/closed/broken/empty/full), and LOD 2 impostor-friendly
simplified builds for scatter.

**Vehicles (75)** — 6 chassis builders, each with body styles x periods x regions:
| Chassis | Now | Planned variants | Entries |
|---|---|---|---|
| Profile autobody (cars, vans, trucks, buses) | sedan, pickup, van, school bus | 1920s tourer, 1930s roadster, 1950s coupe, 1970s hatchback, modern compact, taxi (NYC / London / Tokyo), police car, ambulance, fire engine, ice-cream van, double-decker bus, city bus, tram (rail), box truck, tanker, jeep | 30 |
| Two-wheelers | bicycle, scooter | kid bike, tandem, penny-farthing, delivery tricycle, rickshaw, motorbike + sidecar, moped | 10 |
| Animal-drawn (vehicle only) | farm wagon | covered wagon, stagecoach, royal carriage, hay rake, two-wheel cart, sled | 10 |
| Boats | rowboat | canoe, sailboat (mast/boom/sail with wind), fishing boat, gondola, rowboat variants, small ferry, pirate-ship dinghy | 12 |
| Farm & work machines | tractor | combine, forklift, digger, steamroller, handcart, lawn mower | 8 |
| Rail & air (scale props) | — | steam locomotive + carriage, mine cart, biplane, hot-air balloon basket | 5 |
Each vehicle keeps the anchor contract (sit per seat with floorY, enter per door with hinge data, steer grips, wheel spin).

