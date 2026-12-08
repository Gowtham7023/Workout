# Vegetation: Phase 11D prototypes (vegetation agent)

Owner files: `src/env/vegetation/**` (kit.ts, tree.ts, species.ts, plants.ts, preview.ts, dev_measure.ts, index.ts),
`variants/vegetation_*.json`, `review/vegetation/**`.

## 1. System design (implemented)

### Shared toolkit (`kit.ts`)
- **One neutral leaf material, colour lives in the vertex colours.** `leafMat()` = library `colorMat("#c8c8c0", "leaf")`
  (painted plaster-like albedo, never flat CG) multiplied by baked vertex colours (`leafVC(target) = target / base`,
  linear). Any hue (greens, autumn reds, blossom pink, petals, fruit) costs no extra material, texture or program:
  a tree is 2 draw calls (bark + foliage, +1 for card leaves, +1 for fruit), most plants are 1.
- **Wind** through `core/uniforms.withWind`. Because `withWind` mutates its material and library materials are cached
  and shared, `windMat()` clones the library material (map + normal map kept), re-applies shade.ts `twoTone` (P3 light)
  and wraps the clone. Amplitude per plant height (`ampFor(h, k)`) is quantised to 1.25x steps so a forest only
  compiles a handful of shader programs. Canopies sway more than trunks: displacement grows with height^1.6 and the
  foliage uses k = 0.012 vs bark 0.008 (canopy edges move ~1.2 % of the tree height, trunk base 0). All motion is a
  pure function of `ENVU.uTime` (deterministic).
- **Bark** = library `mat_bark_oak|birch|pine` (cloned as above, with vertex colours): baked ground darkening, moss on
  one side near the base, darker undersides, pine's orange plated upper trunk, per-species tint, and a brightness
  lift (the library bark albedo is dark and trunks sit in crown shade).
- **Closed vs card foliage.** Closed foliage shells (clumps, conifer tiers, cypress spindle) use a FrontSide material:
  three renders their back faces into the shadow map, so there is no self-shadow acne. Thin cards (palm leaflets,
  willow strands, blades) use a DoubleSide twin material.
- **Parts**: geometry is collected per material and merged into ONE mesh per material in tree-local space (origin on
  the ground) - ideal for `instanceGroup`, and the wind shader's `transformed.y` is the true height above ground.
- **Primitives**: `clumpGeo` (union/max of rounded caps over an icosphere + low and leafy noise -> cumulus /
  cauliflower outline with creases the ink pass draws as leaf-mass folds), `otube` (Catmull-Rom tube with a radius
  function of (t, angle, point): root flare, buttress roots, palm rings, cactus ribs), `leafGeo` (shaped leaf: lance,
  oval, heart, strap, blade; midrib fold, droop, gradient + midrib colour), `ribbon` (blades, strands), `outward`
  (fixes winding of procedural shells).
- **Ink**: dense small vegetation (grass, tall grass, flowers, ground cover, crops, reeds, fern, ivy leaves, lily
  pads, lavender stems) is on layer `NOINK = 3` (value mirrored from videos/school/ink.ts, so headless tools never
  load postprocessing) with normals blended toward +y (`softNormals`) so tufts shade softly like the ground. Trees,
  shrubs, hedges, cacti, tobacco, potted plants, mushrooms keep ink (silhouette lines help the illustrated look).

### Tree generator (`tree.ts`)
`buildTree(species, ctx)`; seed -> individual, `ctx.season` (or `params.season`), `ctx.lod`, `params.age` (0.3-1.6 size).
1. **Crown envelope**: centre height, radii, flat top, open belly, seeded low-frequency lumpiness, and a seeded shift
   of the crown toward a "light side" (phototropism) which the trunk leans into.
2. **Clump targets**: Fibonacci directions + jitter inside the envelope, sized so their outer surface meets the
   envelope skin. Broadleaf crowns also get one big bumpy **core mass** (~80 % of the envelope, 28 small bumps) so
   the outer clumps read as lobes of one crown, not balloons (pad species such as Scots pine opt out: `core: false`).
3. **Skeleton grown to the targets**: trunk (Catmull-Rom with S-bend, lean, taper, root flare + N buttress roots
   clamped to y >= -0.04, so the base always meets the ground), optional **fork** into 2-5 leaders (acacia, cherry,
   apple, willow), primary limbs per azimuth sector (count = species range; origin height spread between the clear
   trunk height and the crown centre; *sag then rise* = gravitropism / phototropism), secondaries from each limb to
   each clump; pine stubs on the clear trunk.
4. **Foliage colour** baked per vertex: dark belly/interior, light sun-facing crown (normal.y, height in crown,
   outward-facing term), fbm "brush dabs", per-clump palette pick (autumn mixes red / orange / yellow clumps) and
   hue jitter, blossom drift (spring apple/cherry), snow dusting on evergreen tops in winter.
5. **Seasons**: spring = fresh light palettes + blossom, summer, autumn = species palettes + 20-30 % clumps dropped
   (thinner crowns), winter deciduous = **bare**: the same skeleton plus 3-6 twigs (with sub-twigs at LOD 0) grown
   into every summer clump volume, so the winter silhouette matches the summer one. Evergreens keep foliage
   (+ snow on spruce / pine / cypress).
6. **Special growth forms**: conifer tiers (spruce: 10-13 drooping, scalloped skirts with spike tips, dark undersides,
   leader tip), spindle (cypress: flame-lobed column with a twist), weeping (willow: dome crown + 84 tapered hanging
   locks in two layers + loose strands; winter = bare whips), palm (curved ringed trunk with base bulge, crownshaft
   boss, 11-14 pinnate fronds with gravity-bent spines, drooping leaflets, one dead frond, coconut cluster).
7. **LOD**: 0 hero (silhouette clumps at icosphere detail 6, core detail 11, secondaries, twigs, fruit), 1 mid
   (scatter default: ~55 % clumps, detail 3, fewer limb segments), 2 far (~28 % clumps, detail 1, 4-6-sided limbs,
   no secondaries; palms use comb strips instead of leaflets).

## 2. Species parameter table (14 tree entries)

| id | form | height m | trunk r/h | crown envelope (cy, rx, ry as x h) | clumps L0 | limbs / fork | seasons |
|---|---|---|---|---|---|---|---|
| tree_oak_broad | lobed + core | 8-11 | 0.06 | 0.62, 0.56, 0.32 flat top | 15-20 (x0.7 with core) | 4-6 limbs, sag 0.1 | all, winter bare, autumn russet |
| tree_maple_sugar | lobed + core | 8-12 | 0.045 | 0.60, 0.36, 0.40 oval | 16-20 | 4-6 | autumn red/orange/yellow mix |
| tree_birch_silver | lobed + core | 8-11 | 0.024 | 0.64, 0.22, 0.36 | 16-22 small, droop | 5-7 | autumn yellow, white bark |
| tree_spruce | conifer tiers | 9-14 | 0.025 | base 0.08, rb 0.25 | 10-13 tiers | - | evergreen, winter snow |
| tree_pine_scots | lobed pads (no core) | 11-15 | 0.022 | 0.84, 0.34, 0.14 flat | 11-14 pads squash 0.5 | 4-5 rising limbs, 6 stubs | evergreen, snow |
| tree_willow_weeping | weeping | 8-10 | 0.05 | dome 0.74, 0.48, 0.22 | 10-14 + 84 locks | fork 3-4 | autumn yellow, winter whips |
| tree_palm_coconut | palm | 7-10 | 0.022 | - | 11-14 fronds | - | evergreen |
| tree_poplar_lombardy | lobed + core | 13-18 | 0.028 | 0.54, 0.10, 0.47 column | 16-22 small | 5-7 fastigiate | autumn yellow |
| tree_cypress_italian | spindle | 9-14 | 0.02 | rx 0.075 | - | - | evergreen, snow |
| tree_apple | lobed + core | 4-5.5 | 0.045 | 0.62, 0.52, 0.32 | 12-16 | fork 3-4 | spring blossom, red fruit summer/autumn |
| tree_cherry_blossom | lobed + core | 5-7 | 0.042 | 0.66, 0.60, 0.27 vase | 17-21 | fork 3-5 | default spring (pink), summer green |
| tree_acacia_savanna | lobed umbrella | 6-8 | 0.036 | 0.86, 0.62, 0.09 flat | 13-17 pads | fork 2-3, steep | evergreen olive |
| tree_dead_bare | bare snag | 6-9 | 0.05 | 0.64, 0.38, 0.34 | 8-11 twig targets | 3-5, crooked | always bare, grey bark |
| tree_sapling_young | lobed + core + stake | 2.4-3.2 | 0.016 | 0.72, 0.20, 0.22 | 7-9 | 3-4 | all |

## 3. Vegetation entries (21)

| id | what | ink | notes |
|---|---|---|---|
| veg_grass_tuft | 9-34 blades, tip-lighter, straw blades by season | NOINK | instanced meadow unit (~130 tris at LOD 1) |
| veg_grass_tall_wild | 12-46 tall blades + oat seed stems | NOINK | verges, drifts |
| veg_wildflowers_daisy | basal leaves, grass, ox-eye daisies | NOINK | |
| veg_wildflowers_poppy | poppies + cornflowers | NOINK | field edges |
| veg_wildflowers_meadow_mix | lupin spikes + buttercups | NOINK | |
| veg_shrub_round | 3-6 bumpy clumps, seed%3==0 flowering | ink | |
| veg_hedge_clipped | 2 m rounded-box segment with leafy surface noise | ink | chain along x |
| veg_fern | 9-14 arching pinnate fronds | NOINK | |
| veg_reeds_cattail | strap reeds + cattail heads | NOINK | water edges |
| veg_corn_row | 5 maize plants over 2.5 m, jittered spacing / height / lean / gaps, tassels, ears | NOINK | rows along x |
| veg_wheat_patch | 1.6 m patch, 45-220 stalks with heads (green in spring, golden later) | NOINK | |
| veg_tobacco_plant | stalk, 11-16 huge drooping leaves (lower ones ripening yellow), pink flowers | ink | school story tobacco field |
| veg_cactus_saguaro | ribbed column + 0-3 arms, spring flowers | ink | no wind |
| veg_cactus_prickly_pear | branching pad tree with fruit | ink | no wind |
| veg_lavender_bush | grey-green mound + 20-90 purple spikes | mound ink, spikes NOINK | |
| veg_flower_bed | timber edging, soil, rows of tulips/cosmos (palette by seed) | edging ink | 2.0 x 0.9 m |
| veg_ivy_patch | vines + heart leaves climbing a wall plane (asset back at z = 0) | leaves NOINK | |
| veg_potted_plant | terracotta / ceramic pot + broadleaf, snake plant or mini ficus (seed % 3) | ink | interiors |
| veg_mushroom_cluster | moss mound, fly agaric / bolete / tan mushrooms, leaf litter, twig | ink | |
| veg_lily_pads | notched pads + water-lily flowers at the water line | pads NOINK | origin = water surface |
| veg_groundcover_clover | clover trefoils + tiny daisies | NOINK | lawn detail layer |

## 4. Scatter recipes (for the location assembler; `Scatter` in assembly/schema.ts)
Poisson-disc spacing + noise masks give clumped, non-grid distributions; `seedVariants` 3-4 and yaw/scale jitter
make instances differ. Masks use `fbm2(x / noise, z / noise) > threshold`; different `seed`s decorrelate layers.

| biome | layer | assets | minDist | scale | mask {noise, threshold} | seedVariants | notes |
|---|---|---|---|---|---|---|---|
| meadow | grass | veg_grass_tuft | 0.28-0.35 near, 0.5 far | 0.7-1.3 | none | 4 | LOD 1 near, 2 far |
| meadow | ground cover | veg_groundcover_clover | 0.6-0.7 | 0.8-1.2 | 3, 0.42 | 3 | breaks up flat lawn texture |
| meadow | drifts | veg_grass_tall_wild | 0.7 | 0.8-1.2 | 4, 0.54 | 3 | keep out of character stage areas (`avoid`) |
| meadow | flowers | veg_wildflowers_* | 0.55-0.6 | 0.8-1.2 | 3-3.5, 0.57-0.6 | 2-3 | separate seeds per kind -> drifts |
| forest | canopy | oak / maple / birch / poplar | 5-5.5 | 0.8-1.15 | 14, 0.40 (groves + clearings) | 3 | LOD 1; LOD 2 beyond ~60 m |
| forest | conifer belt | spruce / scots pine | 4.5 | 0.85-1.2 | 18, 0.5 | 3 | LOD 2 in the back |
| forest | edge | shrub_round, fern | 1.6 | 0.7-1.3 | 5, 0.45 | 4 | understorey band at the tree line |
| forest | floor | mushroom_cluster, fern | 2.5 | 0.8-1.2 | 6, 0.55 | 3 | under canopy only |
| garden | border | lavender_bush, shrub_round | 0.9-1.2 | 0.8-1.1 | none (rows via placements) | 3 | flower_bed / hedge_clipped are hand placed |
| garden | lawn | grass_tuft (short scale 0.5-0.8), clover | 0.45 | 0.5-0.8 | 3, 0.5 for clover | 3 | |
| farm | tobacco / corn | tobacco_plant, corn_row | row spacing 1.0-1.1 m, in-row 0.55-0.7 m with +-0.12 m jitter | 0.85-1.15 | 8% gaps (`density` 0.92) | 4 | place rows as placements or a rect scatter with `yawJitter: false` + jitter; never a strict grid |
| farm | wheat | wheat_patch | 1.3 | 0.9-1.1 | none | 3 | |
| farm | hedgerow | hedge_clipped + shrub_round + oak | - | - | - | - | field boundaries (reference REF-04) |
| desert | cacti | saguaro, prickly_pear | 6 / 3 | 0.8-1.2 | 10, 0.45 | 3 | maxSlope 25 |
| desert | dry tufts | grass_tuft (autumn season), tall_wild | 1.5 | 0.6-1.0 | 6, 0.5 | 3 | |
| water edge | reeds | reeds_cattail | 0.6 | 0.8-1.2 | 2.5, 0.45 | 3 | band 0-2 m from the bank; lily_pads on the water |

Per-instance colour: the assembler's `instanceGroup` has none; `preview.ts` exports `instanceVeg(src, matrices,
{ colorJitter })` which also keeps each sub-mesh's layer (NOINK) and sets `instanceColor` (+-8-12 % brightness with a
slight warm/cool shift). **Request to the lead:** `instanceGroup` should copy `m.layers.mask` (otherwise scattered
NOINK grass gets inked) and could accept the same colour jitter.
Also note: `withWind` displaces in the instance's local frame, so trees with different yaw lean in different
directions under strong steady wind (fine at the default wind 0.3; a world-space wind would need the instance
rotation in the shader - lead file).

## 5. Implemented vs planned
Implemented: everything in sections 1-4 (14 trees, 21 vegetation entries, veg_view preview scene, scatter helpers).
Planned (not implemented):
- per-instance colour + layer support inside the assembler (`instanceGroup`), world-space wind direction;
- leaf-card canopies with alpha (not needed for the illustrated look; risky with the ink pass);
- fallen-leaf decals under autumn trees, snow-loaded branches, fruit on the ground;
- terrain-aware root flare (`params.ground` slope) - today the flare is clamped to the flat ground at y = 0;
- impostor / billboard LOD 3 for 200 m+ forests (today LOD 2 at 220-900 tris is used for the back belt).

## 6. Performance
See the table produced by `npx tsx src/env/vegetation/dev_measure.ts tree_` / `veg_` (headless, seed 1):
PERF_TABLE

## 7. Honest weaknesses
WEAKNESSES

## 8. Expansion plan (60 trees, 100 vegetation assets)
Meaningful variation axes (shape, not recolours): growth form (lobed / core / pads / tiers / spindle / weeping /
palm / bare), crown envelope (cy, rx, ry, flat top, open belly, lumpiness), clump size and bump scale (leaf
texture), branching (limb count, fork count, sag/rise, crookedness), trunk (flare, buttress count, lean, multi-stem),
age (sapling -> veteran: `params.age`, hollow / broken limbs), seasons and regional palettes.
- **Trees to 60**: European (beech, hornbeam, ash, lime/linden, horse chestnut, elm, hawthorn, holly, yew, larch,
  Douglas fir, silver fir, stone pine umbrella, olive, cork oak, plane tree), North American (white pine, redwood,
  live oak with Spanish moss, dogwood, magnolia, aspen grove, bald cypress), Asian (ginkgo, Japanese maple, bamboo
  grove, pagoda pine cloud-pruned, banyan, rubber tree), tropical / dry (baobab, joshua tree, date palm, fan palm,
  banana, mango, jacaranda, eucalyptus), special (topiary ball / cone / spiral, espalier, pollarded street tree,
  avenue clone set, burnt tree, giant fairy-tale tree, snow-laden spruce, multi-stem birch clump, hedgerow tree).
  Most are new parameter sets on the five existing forms; new forms needed: multi-stem clump, topiary (SDF shapes),
  bamboo culms, banyan aerial roots, baobab bottle trunk.
- **Vegetation to 100**: grasses (lawn mown, pampas, marram dune grass, rice paddy, bamboo grass, sedge), flowers
  (sunflower, tulip field rows, rose bush, hydrangea, iris at water, bluebell carpet, heather, gorse, foxglove),
  shrubs (box ball, yew cone, rhododendron, berry bush, bramble, juniper, sage brush, tumbleweed), crops (cabbage,
  pumpkin patch, vineyard row with trellis, tea rows, cotton, potato, lettuce, hops, orchard grass strip), ground
  cover (moss carpet, leaf litter, pine needles, fallen branches, rocks + moss, vines on ground), water (lotus,
  water hyacinth, algae mat, mangrove roots), interior (fern basket, cactus pot, orchid, herb box, hanging pothos,
  bonsai, palm in tub), climbers (wisteria on pergola, rose arch, creeper on fence), desert (agave, aloe, barrel
  cactus, ocotillo, yucca), arctic / mountain (alpine flowers, lichen, krummholz).
  All reuse kit.ts primitives (blades, leafGeo, clumps, ribbons, otube) with per-entry parameter blocks.
