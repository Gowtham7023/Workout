import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from annot import build, REFC, V3C
build("Architecture - reference vs V3", [
 ("REFERENCE", REFC, [
  ("R4_027.5s_citygate", "city gate", "Every stone block drawn and tinted separately; crenels, arrow slits, voussoir arch, carved crest, round towers with caps. Banners and stalls give scale."),
  ("R4_009.0s_hall", "palace hall", "Romanesque arcade: round arches on columns with cushion capitals, rose window, coursed stone, drapery canopy, carpet runner with patterned border."),
  ("R4_044.0s_castlenight", "castle by night", "Broken roofline (towers, cones, chimneys, dormers), warm lit windows, portcullis, thatched stack, timber fence."),
  ("R5_034.0s_station", "station", "Brick facade with arched windows in a strict rhythm, clock, bunting swags; iron and glass roof casting a patterned shadow."),
  ("R5_029.0s_carext", "railway car", "Vertical board siding with grooves and colour variation, arched window frames with depth, painted lettering band."),
  ("R3_037.0s_exterior", "office tower", "Mullion grid, floor slabs, interiors visible through glass, one warm lit window with a pigeon on the sill: story in the facade."),
  ("R2_001.5s_hull", "ship hull", "Planked hull with seams, rub rails, brass portholes, turned balusters; ink on every edge."),
  ("R4_014.5s_balcony", "city massing", "Hundreds of small houses stepping up the hill behind walls and conical towers; FG balustrade with turned balusters.")]),
 ("V3", V3C, [
  ("V3_f0480_dorm", "dorm facade", "Smooth plaster box (brief says white clapboard: no siding lines), painted windows + louvred shutters, small 3D sills/hoods; porch posts are plain square sticks."),
  ("V3_f0540_dorm", "dorm + porch", "Flat facade plane: no corner boards, no foundation planting, no lamps, signs, gutters or downpipes; porch deck is a single box."),
  ("V3_f0340_valley", "dorm from above", "Single gabled box, uniform roof, one chimney; no outbuildings, walls or path network around it."),
  ("V3_f0865_river", "chapel", "White box + four-sided cone steeple; windows painted on the wall; no door surround, steps or churchyard visible."),
  ("V3_f1450_gate", "gate + barn", "Gate = two plain boxes + one plank. Barn = box with flat red boards and two grey roof quads, no doors/hay loft detail."),
  ("V3_f1880_hall", "Huang Hall", "Best V3 building: real-scale brick, shutters, curtains, portico, shingles. Still one box + one roof; windows are painted into the wall plane (only sill + lintel are 3D)."),
  ("V3_f2000_hall", "portico close", "Portico columns are square boxes; untextured stone steps; window reveals have no depth."),
  ("V3_f0030_bath", "bathroom", "Interior construction: walls + floor + ceiling slab; no skirting, cornice, door frames or ceiling fixtures; identical stalls.")])],
 "sheet_architecture.jpg", tw=240, th=427, cols=8, footer=[
 "Facade texture detail is NOT the V3 problem: in facade regions V3 has more strong edges than the references (14.3% vs 5.5%) because the shutter/window texture is high-contrast. The gap is in 3D form (silhouette, depth of openings, roof variety, trim), in site dressing (props, planting, paths) and in variety between buildings."])
build("Nature and terrain - reference vs V3", [
 ("REFERENCE", REFC, [
  ("R4_046.5s_morning", "valley", "Patchwork fields with hedgerows and crop stripes, winding road, tree clumps of mixed sizes, town on a hill, warm haze."),
  ("R4_059.5s_landscape", "mountains", "Peaks in three haze steps, field strips, tree clumps, white farm buildings at distance."),
  ("R4_032.5s_farm", "garden ground", "Mixed grass colours (green, straw, olive) with blades, wildflowers, worn path with soft edges, raised bed."),
  ("R4_036.0s_nightgarden", "night garden", "FG flowers, MG path + props, BG mountains/castle; branch framing; fireflies."),
  ("R4_030.5s_sunsethill", "ridge", "Ridge silhouette with grass blades against the sun; texture strokes on slope."),
  ("R2_002.5s_sea", "sea", "Painted foam streaks, wake, depth gradient, hazed island silhouettes."),
  ("R5_058.5s_canyonrail", "canyon", "Strata-textured rock wall, ballast pebbles, telegraph poles, cacti; long perspective."),
  ("R4_044.0s_castlenight", "verges", "Road verges with tall grass tufts, stones and puddles; soft, irregular surface transitions.")]),
 ("V3", V3C, [
  ("V3_f0340_valley", "valley", "Rolling hills + haze good. Lawn one flat saturated green; trees isolated and evenly scattered; no fields or hedgerows; river is a thin flat strip."),
  ("V3_f0540_dorm", "lawn", "Lawn texture (1024 px per 8 m) reads as a uniform green carpet; tufts barely visible; path edge ruler-straight."),
  ("V3_f0725_river", "river", "Flat cyan plane with sparse white ticks; hard grass/water edge; no bank, reeds, stones."),
  ("V3_f0820_river", "trees", "Clustered spheres in 4-5 repeated shapes with a strong two-tone split; 5 near-identical greens; no undergrowth."),
  ("V3_f0600_field", "tobacco field", "One instanced plant in a strict grid; looks mechanical next to the reference's hand-placed variety."),
  ("V3_f1450_gate", "road + fence", "Dirt road as a flat quad, no ruts or verge; regular fence; repeated trees on hills."),
  ("V3_f2075_hall", "golden lawn", "Lawn goes flat olive at golden hour; straight path; distant trees sparse."),
  ("V3_f0770_river", "bridge bank", "Bank is a flat sand quad meeting flat water; posts are stacked boxes.")])],
 "sheet_nature_terrain.jpg", tw=240, th=427, cols=8, footer=[
 "Ground regions: REF hf 2.42 / V3 0.31; colours 97 / 16; saturation 0.48 / 0.89. Vegetation in V3 comes from 5 sphere-cluster tree kinds (build.ts addVeg) and one instanced tobacco mesh; REF-04 mixes canopy silhouettes, sizes, clumps, hedgerows, crops, flowers and grass blades."])
build("Composition and depth - reference vs V3", [
 ("REFERENCE", REFC, [
  ("R4_014.5s_balcony", "4 planes", "Blurred FG banner/balustrade, MG parade, BG city on hill, far peaks; values step lighter and cooler with distance."),
  ("R4_027.5s_citygate", "frame in frame", "Arch reveals a deeper street; one-point symmetry; characters at the sides leave the centre for the story beat."),
  ("R4_032.5s_farm", "branch framing", "Overhanging branch frames the top, FG garden bed the bottom; castle hazed far away; small character in a lit pocket."),
  ("R3_022.0s_openoffice", "wide lens", "High angle, converging ceiling grid, FG cat + mug as storytelling props, windows with city."),
  ("R1_021.5s_lab", "practicals", "Bulbs make depth through bokeh and falloff; key light on the character from the bulb above."),
  ("R2_024.0s_piratedeck", "shadow shapes", "Large cast shadows on the deck, distant ship and tower hazed; low angle."),
  ("R4_038.5s_prison", "FG bars", "FG bars frame, MG character, BG village + zigzag road; warm torches against cool moonlight."),
  ("R5_022.5s_bridgedeck", "diagonals", "Strong diagonals and cast shadows; crane and bunting give skyline detail.")]),
 ("V3", V3C, [
  ("V3_f0290_dorm", "porch arrival", "Good FG/MG/BG (beam, characters, dorm) and DOF. BG facade bright white, lawn flat."),
  ("V3_f0920_room", "bedroom", "No FG layer; 17% flat grey ceiling; empty wall; light evenly spread."),
  ("V3_f1650_diner", "diner", "Frontal, flat staging; blank windows; nothing between camera and booth."),
  ("V3_f0725_river", "river", "Hazed hills OK; MG empty lawn; no FG framing (reeds, branch, post)."),
  ("V3_f1880_hall", "hall wide", "Building fills the frame; small characters at the door get lost; no FG."),
  ("V3_f0340_valley", "aerial", "Clear readable layout and good haze gradient; sparse."),
  ("V3_f0600_field", "field", "FG plants do frame the characters - one of the better V3 compositions."),
  ("V3_f1390_roomgold", "golden room", "Strong colour mood, but the light is a wall-wide wash, not a window-shaped patch; the room is still empty.")])],
 "sheet_composition_depth.jpg", tw=240, th=427, cols=8, footer=[
 "Flat 16-px blocks (no detail) per frame: REF median 40% (REF-04 24%), V3 51%; in the top third of interiors V3 78% vs REF 48%. Black point (5th percentile luminance): REF 0.12 vs V3 0.20 (V3 has fewer deep darks to push the background back)."])
