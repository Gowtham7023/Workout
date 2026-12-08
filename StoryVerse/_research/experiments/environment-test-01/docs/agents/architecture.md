# Architecture agent notes (Phase 11D prototypes)

Owner: architecture development agent. Files: `src/env/architecture/**`, `variants/architecture_*.json`, `review/architecture/**`, this file.
No lead-owned file was edited. Preview scenes register into `src/env/scenes/registry.ts` (`SCENES`) from `architecture/preview.ts`.

## 1. What exists (IMPLEMENTED)

### Module map
| File | Contents |
|---|---|
| `kit.ts` | material refs (`"mat_*"`, `"#hex"`, `"#hex:finish"` -> `R()`), centred / bevelled boxes, oriented `beam()` / `rod()`, convex-polygon toolkit (`outline` for rect / round / segmental / pointed / tudor / circle openings, `inset`, `clipHalf`, `clipBox`, `clipLine`), `ring()` (frame = outline minus inset), `slab()`, `panelGeo()` (wall panel with holes, UV-continuous via `u0`), `lean()` (shear for old buildings), `nudge()` colour variation |
| `components/openings.ts` | `windowUnit(spec, state, lod, rng, wallT)` and `doorUnit(spec, lod, rng, wallT)`; both return `{ group, hole }` (the hole cuts the wall) |
| `components/roofs.ts` | `buildRoof(spec, hx, hz, eaveY, lod, rng, wallT)` -> `{ group, heightAt, wallTop, wallBreaks, ridgeY }`; `coneRoof`, `domeRoof` |
| `components/parts.ts` | `column` (doric, tuscan, ionic, corinthian, turned, lacquer, chamfered, square, timber), `railing` (baluster, turned, picket, iron, glass, lattice, solid, rope), `steps` (+ `climb` anchor), `stair` (open stringer), `chimney` (+ external shouldered), `stack` (industrial), `awning`, `signBoard` (raised lettering rhythm), `cupola` (belfry + bell + ogee cap + vane), `crenelTop`, `roundTower` (faceted, UV-continuous, arrow slits) |
| `components/porch.ts` | `porch()` (deck, skirt + lattice, piers, posts/columns, brackets, beam, shed roof, beadboard ceiling, railings with step gaps, steps + anchors), `balcony()` |
| `composer.ts` | `buildBuilding(spec, ctx)`; `anchorsOf(spec)` |
| `buildings.ts` | 13 registered building prototypes (`BUILDINGS[id](params)` returns the spec) |
| `bridges.ts` | rope footbridge (animated moving surface) + stone arch bridge |
| `styles.ts` | `periodHouse(period)`: one footprint in 8 period styles; `STYLE_TABLE` |
| `boards.ts`, `preview.ts` | component boards and preview scenes `arch_sheet`, `arch_close`, `arch_comp`, `arch_period` |

### Component API (summary)
- **Openings.** `WindowSpec { type: sash | casement | fixed | storefront | ribbon | leaded | industrial | lattice | slit | porthole; w; h; shape?: rect | round | segmental | pointed | tudor | circle; rise?; cols?; rows?; leaves?; frame; glass?; reveal?; sill?; head?: none | lintel | keystone | pediment | hood | voussoir | soldier | label; headMat?; shutters?: { mat, louvred }; casing?; casingW? }`.
  Every window is a frame ring set back by `reveal` inside a real hole, glazing bars clipped to the (arched) glazing area, glass, sill, head and optional casing/shutters, plus a dark "room" card behind the hole (seen through open sashes, leaves and slits).
  `WindowState` (seeded by `windowState(rng, k)`): sash raised / casement leaf swung open, curtains (colour + coverage), blind depth, shutters open / half / closed, darker glass, flower box (lod 0).
- **Doors.** `DoorSpec { type: panel | double | glazed | shop | castle | plank | barn | garage; w (>= 0.95); h (>= 2.1); shape; transom?; leaf; frame; casing?; head?; hood?: flat | bracketed | pediment | canopy; hardware?; open? }`. Castle doors get iron straps, studs and a ring pull; barn doors are braced and slide on a track (`open` slides them).
- **Roofs.** `RoofSpec { kind: gable | hip | pyramid | mansard | gambrel | pagoda | skirt | flat | shed | sawtooth | none; pitch; overhang; gableOverhang?; thick?; mat; soffit?; fascia?; along?: x | z; curve?; upturn?; sag?; lower?: { pitch, rise }; ridge?: box | round | thatch | none; gutters?; rafterTails?; brackets?; bargeboard?; finial?; parapet?; teeth? }`.
  All pitched forms are ONE parametric "straight-skeleton" surface (per side: `y = profile(distance from wall)`, hips at 45 degrees), so hip joints close exactly; gambrel/mansard/bell-cast are kinked profiles, pagoda = concave power profile + upturned corners, `skirt` = truncated pent roof ring (double eaves). Slabs have a tiled top (courses along the eave, v = arc length up the slope), painted soffit, fascia / verge edges. `wallTop(side, c)` hands the exact under-roof profile to the end walls (gables, gambrels, sawteeth).
- **Anchors** produced by the composer: `door` at every door threshold (`data: width, swing, hinge`), `climb` on every step run (`stepH ~0.17, stepD 0.3, steps`), `enter` on bridge decks. Also on `obj.userData.anchors` for the seed actually built.

### Openable doors + climb anchors (lead request)
Every door built by the composer (all buildings; verified on `bld_victorian_school_01` and `bld_clapboard_farmhouse_01`) is exposed on the built root:
```ts
root.userData.doors: { id: string; anchorId: string /* matches the "door" anchor id */; hinge: [x, y, z] /* local, bottom of the hinge line */;
  width: number /* leaf width */; handle: [x, y, z] /* local, closed */; setOpen: (k: number) => void /* 0 closed .. 1 = 95 deg, swings IN (into the building) */ }[]
```
Leaves are hinge-pivoted groups re-attached after merging, flagged `userData.keep = true` (the assembler keeps them live). The double door of the school gives two leaves (`..._leaf0` hinge left, `..._leaf1` hinge right, both swing in). Example (seed 1): school `door_1_front_0` anchor at [0, 0.9, 9.1], leaves hinged at x = -0.82 / +0.82, y = 0.9, z = 8.575, handles at y = 1.9; farmhouse `door_0_front_0` at [0, 0.7, 4.7], hinge [-0.445, 0.7, 4.395], handle [0.352, 1.7, 4.465].
Barn / garage doors slide (`DoorSpec.open`) and are not in `userData.doors` yet.

**climb anchors**: `pos` = ground point 0.3 m in front of the lowest step's nosing, `dir` = the walking direction that goes UP (towards the door), `data = { stepH, stepD, steps }`. School entrance: `steps_1_front_1` pos [0, 0, 11.3], dir [0, 0, -1], stepH 0.18, stepD 0.30, steps 5, then a 0.6 m landing at y = 0.9 in front of the door. Farmhouse porch: pos [0, 0, 8.9], dir [0, 0, -1], stepH 0.175, stepD 0.3, steps 4 (porch floor 0.7).
(Bug fixed during review: exterior step blocks were stacked tallest-at-the-front; they now rise toward the door.)

### Building spec schema
```ts
BuildingSpec { id; age?: 0..1; masses: MassSpec[]; extras?: (x: { root, r, lod, anchors, masses, seed, params }) => void }
MassSpec { x?, z?, y? (stacking: jetties, towers, setbacks); w; d; floors; floorH; groundH?; plinthH;
  wall; wallT?; siding?: { kind: lap | batten; mat; corner? }; halfTimber?; plinth?; plinthProj?; quoins?; strings?; stringYs?;
  cornice?: { mat; kind: classical | simple | frieze | dentil; h? }; roof: RoofSpec; parapetH?; crenel?: { h, mw, gw, cd };
  front? back? left? right?: FacadeSpec; chimneys?; dormers?; windowK? (state probabilities); lean? }
FacadeSpec { skip? (hidden by another mass); blank?; bays? | xs?; margin?; win?; winGround?; winTop?; sill?; sillGround?;
  pattern?: string[] (per floor, w = window, - = blank); door? / doors?: { bay (index, or x.5 between bays) | "center"; spec: DoorSpec; steps?; cheeks?; rail?; landing? };
  gableWin? }
```
Layout rules: bays are evenly spaced inside the margins (or explicit `xs`); a door replaces a bay on the ground floor (half-index = between two bays); window height is clamped to fit the storey; upper/top floors can use their own window spec (Victorian windows shorten upward); the gable window is centred in the gable when it is > 1.4 m tall. Steps are generated automatically when the door sill is above ground.
Seeded irregularity: window states, (age > 0.4) jittered openings, (age > 0.5) building lean (shear) and ridge sag, plus per-instance jitter of shutters, planks, columns.

### Period style table (same 10 x 8 m footprint, `styles.ts`)
| Period | Storey | Plinth | Wall | Windows | Roof | Ornament |
|---|---|---|---|---|---|---|
| medieval | 2.4 | 0.35 rubble | plaster + half-timber (posts/rails/braces cut around openings) | small leaded casements | thatch gable 52 deg, 0.38 m thick | external shouldered chimney, lean + sag |
| georgian | 3.1 | 0.6 ashlar | brick + quoins | 6/6 sash, keystone lintels, 5-bay symmetry | hip slate 30 deg, small overhang | dentil cornice, fanlight + pediment door, twin chimneys |
| victorian | 3.3 | 0.7 ashlar | brick + string courses | tall 2/2 segmental sash + voussoirs | steep front gable 50 deg, bargeboard + finial | bracketed door hood, arched gable window |
| craftsman | 2.8 | 0.6 rubble | real lap siding, wide casings | grouped 3-over-1 | low gable 28 deg, 0.85 m eaves, rafter tails, brackets | glazed door, corner boards |
| mediterranean | 2.9 | 0.25 | stucco, 0.45 m walls | casements + louvred shutters, deep reveals | clay hip 22 deg, rafter tails | keystone arched door |
| industrial | 3.6 | 0.3 concrete | stock brick + bands | segmental multi-pane steel | flat + parapet | voussoirs, loading door |
| midcentury | 3.2 (1 storey) | 0.3 | painted brick | ribbon bands | low hip 14 deg, 1.1 m eaves | stone chimney |
| modern | 3.1 | 0.1 | white render | floor-to-ceiling + ribbon | flat, thin coping | proportion only |

## 2. Registered entries (category `building`, all `prototype: true`, source original)
| id | what makes it structurally distinct | anchors |
|---|---|---|
| `bld_victorian_school_01` | hip slate roof + front-gabled entrance bay (two masses), 2/2 segmental sashes with stone voussoirs, quoins, string course, bracketed eaves, oculus, bell cupola with bell + vane, stair with stone cheeks + iron rails | door, climb |
| `bld_clapboard_farmhouse_01` | real lap-board siding cut around every opening, corner boards, casings, louvred shutters (seeded states), deep porch (turned posts, balustrade, brackets, beadboard ceiling, lattice skirt), gable dormers, twin chimneys | door, climb (porch steps) |
| `bld_medieval_cottage_01` | two stacked masses: jettied upper storey on joist ends, half-timbering (posts/rails/braces avoid openings), thick thatch with rounded ridge, external shouldered stone chimney, leaded casements, tudor plank door, lean + sag | door, climb |
| `bld_castle_keep_01` | 0.8 m walls, crenellated wall tops (wall outline itself), machicolation corbels, arrow slits, round-arched leaded windows, studded castle door, four faceted turrets with slate cones, banners | door, climb |
| `bld_mediterranean_house_01` | 0.45 m stucco walls with deep reveals, low clay hip roof with rafter tails, louvred teal shutters, round-arched French doors, iron balcony on stone brackets | door, climb |
| `bld_factory_sawtooth_01` | sawtooth roof with glazed north lights (side walls follow the teeth), 4x6-pane segmental steel windows (pivot pane open), brick piers + corbel table, braced loading doors, sign board, 22 m tapered stack | door |
| `bld_modern_office_01` | 5 storeys, slab-edge bands, ribbon windows between piers, storefront ground floor + glass doors + cantilevered canopy, parapet with metal coping, rooftop plant, glass balconies | door |
| `bld_mainstreet_diner_01` | storefront with stall riser + transom, recessed shop door, striped scalloped awning, raised-letter sign board + blade sign, hooded sashes upstairs, bracketed metal cornice, blank party walls | door |
| `bld_ancient_temple_01` | 3-step crepidoma + character-scale front stair, 6 x 10 fluted Doric peristyle with entasis, architrave/triglyph frieze/cornice, pediments, low clay roof, cella with bronze door | door, climb |
| `bld_red_barn_01` | gambrel roof carried by the end walls, board-and-batten (real battens), white-trimmed braced X doors, loft door + hay hoist, 4-pane windows, louvred vent cupola with vane | door x2 |
| `bld_east_asian_hall_01` | stone platform, lacquered round columns on drums + bracket sets, lattice (paper) windows, skirt roof + upper pagoda roof with concave profile and upturned corners | door, climb |
| `bld_stone_chapel_01` | nave + west tower masses, pointed lancets with voussoirs between stepped buttresses, rose window, louvred belfry, 74 deg pyramid spire | door, climb |
| `bld_hospital_wing_01` | 3 storeys of 3-leaf steel casements on concrete sill bands, entrance canopy on columns, landing + 1:12 ramp with rails + steps, red-cross sign, rooftop plant | door, climb |
| `bld_bridge_rope_01` | animated swaying rope footbridge, instanced planks/ropes, log posts, landings + steps, guy ropes; moving deck API | climb x2, enter x2 |
| `bld_bridge_stone_arch_01` | segmental arch, alternating voussoirs, barrel vault, spandrel walls, cobbled humped roadway, parapets with coping, cutwater piers; `deck.y(x, z)` | enter x2 |

`ctx.params` overrides on every building: `{ wall, roof, trim, accent }` (library id or `#hex[:finish]`), e.g. a yellow-brick school or a grey barn without new code.

### Rope bridge moving surface (for the character / story agents)
```ts
const B = mesh("bld_bridge_rope_01").build({ seed, params: { span: 16, sag: 0.6, amp: 0.35, freq: 0.5 /* or swayFn: (t) => metres */ } });
const D = B.userData.deck;           // { x(z,t), y(px,z,t), roll(z,t), map(p,t), sway(t), span, yEnd }
B.userData.update(t);                // re-poses planks + ropes (call every frame; the assembler collects it)
// walk in the deck's flat frame (x across, z along the span, y = 0 on the planks), then map onto the moving deck:
const P = onSurface(locomote(body, path, d, opts, t, seed), (p) => D.map(p, t));   // same pattern as V3 shot 7 (deckX/deckY)
```
`map` = `[x + D.x(z,t), y + D.y(x,z,t), z]`, i.e. sideways sway `amp*sin(2pi f t)*sin(pi u)`, sag `0.6*sin(pi u)`, roll tipping the planks; outside the span it returns the landing height and the stepped stairs (0.17 m risers), so feet stay on the timber all the way.


## 3. Validation / performance
`npx tsx scripts/env_validate.ts building`: **15 entries, 0 failures, no warnings**. `node scripts/check.mjs`: clean.

| id | tris lod0 / lod1 / lod2 | build ms (validator, lod 0) | size w,h,d (m) |
|---|---|---|---|
| bld_victorian_school_01 | 54084 / 43.8k / 34.1k | 426-523 | 23.3, 18.5, 17.7 |
| bld_clapboard_farmhouse_01 | 50064 / 33.6k / 13.5k | 253 | 16.7, 11.7, 13.7 |
| bld_medieval_cottage_01 | 10568 / 10.1k / 3.6k | 66-92 | 9.8, 9.9, 8.0 |
| bld_castle_keep_01 | 28080 / 24.0k / 13.6k | 126 | 13.9, 21.5, 13.9 |
| bld_mediterranean_house_01 | 24724 / 13.1k / 8.2k | 89 | 12.4, 9.4, 9.8 |
| bld_factory_sawtooth_01 | 18524 / 15.9k / 11.1k | 51 | 20.5, 22.6, 19.5 |
| bld_modern_office_01 | 9916 / 9.9k / 8.3k | 34 | 17.3, 20.9, 13.1 |
| bld_mainstreet_diner_01 | 5092 / 4.9k / 3.2k | 19 | 9.9, 8.7, 14.0 |
| bld_ancient_temple_01 | 30390 / 10.5k / 6.9k | 43 | 14.2, 11.3, 23.4 |
| bld_red_barn_01 | 5952 / 5.6k / 2.7k | 22 | 11.0, 11.5, 15.7 |
| bld_east_asian_hall_01 | 16884 / 15.3k / 7.3k | 44 | 13.0, 8.8, 11.1 |
| bld_stone_chapel_01 | 20662 / 17.5k / 13.2k | 47 | 8.7, 19.2, 17.1 |
| bld_hospital_wing_01 | 35624 / 25.2k / 18.7k | 121 | 24.6, 12.1, 14.8 |
| bld_bridge_rope_01 | 4228 / 4.2k / 2.8k | 7 | 2.7, 2.6, 22.8 |
| bld_bridge_stone_arch_01 | 3060 / 3.1k / 2.3k | 21 | 6.2, 5.4, 22.0 |

Every building is merged per material (typically 15-35 draw calls); openable door leaves and the rope bridge's instanced planks/ropes stay live.
Render cost (measurements/env_render.csv, scale 1/2, EnvSheet): ~150-240 ms/frame warm (first frame 25-42 s incl. bundle + texture painting); close-up job 105 draw calls / 17.6k tris; seed sheet 78k tris; min free RAM 700-920 MB during my jobs.

## 4. Review renders (`review/architecture/`)
- `review/architecture/buildings_comparison.jpg` - all 13 buildings + 2 bridges, 3/4 view, V3 adult for scale (2/3 scale renders in `final/`).
- `review/architecture/components.jpg` - windows wall, doors wall, roof forms, column orders/posts, stairs + railing kinds, parts (chimneys, stack, cupola, awning + sign + balcony, porch, dome).
- `review/architecture/facade_closeups.jpg` - school entrance, farmhouse porch, cottage, castle door, diner storefront, each with a V3 character.
- `review/architecture/variation_periods_seeds.jpg` - the same footprint in 8 periods + 3 seeds each of farmhouse / cottage / mediterranean. (Period frames were rendered BEFORE the exterior-step fix: steps in two of them still show the old inverted block.)
- `review/architecture/rope_bridge.jpg` - swaying deck at t = 0 / 0.5 / 1.0 / 1.5 s with a character standing on `deck.y`.
- Iterations in `review/architecture/iter/`. Jobs: `variants/architecture_a|b|ab|c|final.json`.

## 5. Honest weaknesses
- **Facade texture scale vs. size of geometry.** Some library textures (brick, ashlar) read large on small trim pieces; quoins and voussoirs share the wall material family so they sometimes blend in at mid distance.
- **Thatch** is a smooth slab with a painted texture: no layered, rounded eave lip or ridge pattern yet; it reads a little flat / "plastic" compared with the references.
- **Lap siding** is real geometry but at far LOD (2) it falls back to the plain painted panel; the board shadow lines disappear beyond ~40 m.
- **Glass** is the library's opaque painted glass; interiors are implied only by curtains, blinds, open sashes and the dark room card. Night (lit) windows are not implemented.
- **Triangles:** school 54k and farmhouse 50k tris at lod 0 (budget 60k); lod 2 only cuts ~35-70 % (wall extrusions and roofs dominate). Fine for 2-6 heroes per shot, too heavy for a whole street of them at lod 2 - a proper far-LOD (box + texture card) is still to do.
- **Crenels / sawtooth / gambrel walls** follow the roof exactly, but L-shaped and courtyard plans are faked with overlapping masses (no shared corner trim).
- **Mitred cornices** at corners use overlapping prisms (tiny 8 mm offsets prevent z-fighting); very close cameras can see the offset.
- Character scale is right for doors (>= 0.95 x 2.1 m) and steps (0.17 m risers), but some period floor heights (Victorian 3.7-4.0 m) make windows sit high above the huge-headed characters - correct historically, worth watching in close shots.
- **Seed variation is shallow:** seeds change window states (curtains, blinds, open sashes/leaves, shutters, flower boxes), small jitters, lean and sag on old buildings, but not massing, bay counts or colours; structural variety comes from specs/periods and `params`. Planned: seeded choice among 2-3 sub-variants per entry (porch length, dormer count, chimney placement, trim colour palette).
- The modern office / hospital are serviceable but generic: no expressive structure (fins, brise-soleil, curtain-wall spandrels) yet.

## 6. - Wall types not yet built: curved walls with openings (round towers only take slits/niches; real windows need flat facets), bay / oriel windows, L / T footprints as ONE wall run (today: separate masses whose hidden facades are `skip`ped).
- Roof extras: valley flashing, roof windows / skylights, eyebrow dormers in thatch, shed dormers, conical roofs on polygonal plans other than turrets, onion domes, hipped-gable (jerkinhead) and saltbox profiles (both are one-line profile functions in the skeleton generator).
- Ornament: carved Victorian bargeboard scallops, cast-iron cresting, corbel tables with arches, pilaster orders on facades (component exists, not yet a facade rule), window boxes with real plants from the vegetation agent, wall-mounted lamps (props agent), gutters on curved / pagoda eaves.
- Weathering: rising damp / grime bands and roof moss need a material-side solution (vertex-colour or decal support in the library: lead request), so ageing is currently geometric only (lean, sag, jitter).
- Interiors: buildings are hollow shells with a dark room card behind every opening; real interiors come from the interiors agent (door anchors are the hand-off point).
- Sliding barn/garage doors in `userData.doors`; door leaf animation curves (`setOpen` is driven by the caller).
- Instancing across a street (each build is merged per material; repeated buildings in a location should use the assembler's instancing or seed variants). (not implemented)
- Wall types not yet built: curved walls with openings (round towers only take slits/niches; real windows need flat facets), bay / oriel windows, L / T footprints as ONE wall run (today: separate masses whose hidden facades are `skip`ped).
- Roof extras: valley flashing, roof windows / skylights, eyebrow dormers in thatch, shed dormers, conical roofs on polygonal plans other than turrets, onion domes, hipped-gable (jerkinhead) and saltbox profiles (both are one-line profile functions in the skeleton generator).
- Ornament: carved Victorian bargeboard scallops, cast-iron cresting, corbel tables with arches, pilaster orders on facades (component exists, not yet a facade rule), window boxes with real plants from the vegetation agent, wall-mounted lamps (props agent), gutters on curved / pagoda eaves.
- Weathering: rising damp / grime bands and roof moss need a material-side solution (vertex-colour or decal support in the library: lead request), so ageing is currently geometric only (lean, sag, jitter).
- Interiors: buildings are hollow shells with a dark room card behind every opening; real interiors come from the interiors agent (door anchors are the hand-off point).
- Sliding barn/garage doors in `userData.doors`; door leaf animation curves (`setOpen` is driven by the caller).
- Instancing across a street (each build is merged per material; repeated buildings in a location should use the assembler's instancing or seed variants).

## 7. Expansion plan to 150 meaningful building / architectural designs
Target: 150 meaningful building / architectural designs (minimum in `core/types.ts`). The composer already separates *structure* (mass layout, roof form, opening rules, ornament) from *finish* (materials/colours via params), so new designs are new specs, not new code, and recolours do NOT count.

**Parameter axes that create structurally different designs**
1. Massing (12): single block, block + entrance bay, L, T, U/courtyard (masses), stacked jetty, terrace row (party walls), tower + hall, stepped setback, raised platform, lean-to annexe, cross-gable.
2. Roof form (14): gable, front-gable, cross-gable, hip, pyramid, mansard, gambrel, bell-cast, saltbox/jerkinhead (planned), pagoda single/double eave, flat + parapet, shed, sawtooth, cone/dome towers, crenellated.
3. Opening language (10 window types x 6 shapes x 8 heads) + door types (8) + bay rhythm (even, centre-door symmetric, asymmetric vernacular, ribbon, storefront base).
4. Wall build-up (9): brick (3 bonds), ashlar, rubble, stucco, plaster + half-timber, lap siding, board-and-batten, concrete, render.
5. Ornament set per period: quoins, string courses, cornice kinds, brackets, dentils, bargeboards, finials, cupolas, buttresses, pilasters, crenels.
6. Function fittings: porches, balconies, awnings + signs, loading doors, ramps, chimneys/stacks, dormers, rooftop plant.

**Coverage plan (150)**: residential 45 (cottages 6 periods x regions, terraces, farmhouses, villas, apartments, cabins, adobe/desert, alpine chalet, Nordic, Japanese machiya, Chinese courtyard), civic/institutional 25 (schools x4, hospital x3, town hall, courthouse, library, police/fire station, post office, station, museum), commercial 25 (shops x6 periods, diner, cafe, pub/inn, hotel, bank, market hall, gas station, motel, office x3), religious 10 (chapel, gothic church, mosque, temple x2, pagoda, shrine, monastery), fortification/palace 12 (keep, gatehouse, curtain wall segments, towers, palace wing, manor), industrial/rural 18 (factory x3, warehouse, mill, barn x3, silo, stable, greenhouse, windmill, lighthouse, water tower, workshop), infrastructure 15 (bridges x6: rope, stone arch multi-span, timber trestle, iron truss, covered bridge, footbridge; piers/docks, tunnels portals, walls/gates, stairs/terraces, fountains), ancient/fantasy 10 (temple variants, colonnade, ziggurat, amphitheatre fragment, ruins via a `ruin` age > 1 mode).
Regions: western/northern/eastern Europe, North America, Mediterranean, Middle East, East Asia, South Asia, Africa (adobe, thatched round houses), Latin America (colonial, hacienda).

**Avoiding near-duplicates**: every new id must differ from its nearest existing id in at least TWO structural axes (massing, roof form, opening language, wall build-up); a signature string (`massing|roof|openings|wall|ornament`) is computed from the spec and checked for collisions in the validator (planned). Variants that only change colours/seeds are exposed through `params` + seeds, not as new entries. Each region/period cell gets at most 3 entries until every cell has 1.

**Production approach**: (1) add the planned roof profiles + oriel/bay windows + ruin mode; (2) write specs in batches of ~20 per period family, rendering each batch as one 20-frame sheet with a V3 character; (3) far-LOD impostor (merged box + baked facade) for crowds of buildings; (4) street/terrace generator that picks styles per plot with seeded variation for locations.
