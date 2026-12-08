import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from annot import build, REFC, V3C
build("Compare 1 - outdoor campus / village", [
 ("REFERENCE", REFC, [
  ("R4_027.5s_citygate", "city gate", "Ashlar blocks each outlined with tone variation; crenels, voussoir arch, crest relief, banners. Market stalls, crates, chickens, torches at human scale. Road with wheel ruts and grass tufts."),
  ("R4_044.0s_castlenight", "village by night", "Roofline broken by towers, chimneys, dormers; lit windows; haystack, wooden fence; stones and puddles on the road; tall grass verges."),
  ("R4_032.5s_farm", "farm yard", "Lived-in yard: washing line, tripod cauldron, campfire, raised cabbage bed, watering can, wildflowers. Branch frames the top; castle hazed behind.")]),
 ("V3", V3C, [
  ("V3_f0290_dorm", "dorm arrival", "Facade reads (shutters, porch) but the path is a hard-edged flat quad and the lawn one saturated green. No sign, bench, lamp, bike or planter."),
  ("V3_f0540_dorm", "dorm walk", "Smooth white facade (no clapboard lines), square posts, box deck. Lawn fills ~40% of the frame with almost no tonal change."),
  ("V3_f1450_gate", "gate + road", "Gate = two plain boxes + one plank. Road edges are ruler-straight, no ruts or verge grass. Trees repeat the same lollipop shapes; fence perfectly regular.")])],
 "compare_1_outdoor_campus.jpg", footer=[
 "Ground regions (measurements_regions.csv): high-frequency energy REF median 2.42 vs V3 0.31; strong-edge pixels 8.6% vs 0.05%; distinct colours 97 vs 16; mean saturation 0.48 vs 0.89.",
 "Manual prop count in these frames: REF 10-14 distinct storytelling props; V3 0-3. The V3 lawn is the most saturated surface in the frame and carries no information."])
build("Compare 2 - interior room", [
 ("REFERENCE", REFC, [
  ("R3_008.0s_smallroom", "small office", "Painted block wall (each block outlined, lit top edge), big floor tiles, sun patch as a hard yellow shape. Tape outline of a missing PC, cobweb TO-DO tray, cactus, 'out of order' printer."),
  ("R2_044.0s_galley", "ship galley", "Plank wall + dado band, beamed ceiling, porthole showing the storm outside, hanging lantern with glow, cabinets with knobs, plank floor. Light falls off from the lamp."),
  ("R1_021.5s_lab", "laboratory", "Deep room: shelves of bottles, wall sign, organ pipes, phonograph horn, several hanging bulbs as practicals; edges fall to dark; bokeh."),
  ("R3_050.0s_darkcorridor", "night corridor", "Wall sconce throws a warm pool on a cool blue wall; fire alarm with red light, electrical panel, chair, painted stripe.")]),
 ("V3", V3C, [
  ("V3_f0920_room", "bedroom wide", "17% of the frame is an unlit flat grey ceiling (bath f650: 25%); large empty cream wall; flat orange rug; window is a blank pale-blue pane (no view, no curtains). 3 props."),
  ("V3_f1150_room", "bedroom medium", "No wall decor, shelf, lamp or personal items. Even light, no light pool or window-shadow pattern on any wall."),
  ("V3_f1650_diner", "diner booth", "Wall band + blank window panes; booth, table, two plates. No menu board, pendant lamps, napkin holder, condiments, jukebox."),
  ("V3_f0030_bath", "bathroom", "Good tile pattern; identical stalls + toilets; no sinks, mirrors, signs or ceiling lights; flat grey ceiling; uniform light.")])],
 "compare_2_interior_room.jpg", footer=[
 "Interior background regions: high-frequency energy REF 1.23 vs V3 0.40; distinct colours 127 vs 64; mean saturation 0.51 vs 0.15 (V3 walls are near-neutral cream).",
 "Share of the top third of interior frames that is completely flat (16 px blocks, no detail): V3 78% vs REF 48%. Nearly every REF interior shows a visible light source (bulb, lantern, sconce, candles, window patch); no V3 interior does."])
build("Compare 3 - nature / water / bridge", [
 ("REFERENCE", REFC, [
  ("R4_046.5s_morning", "countryside", "Patchwork fields bounded by hedgerows, crop stripes, winding path, tree clumps of varied size; haze lifts and warms values with distance."),
  ("R2_002.5s_sea", "open sea", "Painted foam streaks and wake, cyan to deep-blue gradient, distant islands hazed; hull planks and brass portholes."),
  ("R5_048.5s_bridgedeck", "bridge deck", "Plank deck, sleepers with cast shadows, converging rails, lamp posts and parasol props; mesas in haze."),
  ("R4_041.0s_wallwalk", "valley at night", "Zigzag path up a hill, tree clusters, torches, puddle reflections; moonlit value structure.")]),
 ("V3", V3C, [
  ("V3_f0725_river", "rope bridge wide", "River = flat cyan plane with sparse white ticks; grass meets water on a hard straight edge: no bank, mud, rocks, reeds."),
  ("V3_f0820_river", "river + trees", "Trees = clustered smooth spheres, 4-5 shapes repeated, evenly spaced, no undergrowth. Hills + haze are good."),
  ("V3_f0865_river", "bridge, chapel", "Chunky bridge planks read well. Chapel behind is a white box with painted windows; lawn flat."),
  ("V3_f0600_field", "tobacco field", "One instanced plant mesh in a strict grid; soil stripes; reads mechanical. Background hills with sparse trees.")])],
 "compare_3_nature_water_bridge.jpg", footer=[
 "Near-band saturation (measurements_depth.csv): V3 median 0.85 (0.73-0.97) vs REF median 0.50 (0.24-0.70). Far/near saturation ratio V3 0.26-0.80 vs REF 0.47-0.99: V3 already has aerial perspective (keep), but its near field is over-saturated and textureless.",
 "Water: REF water is drawn with soft painted foam shapes and a strong depth gradient; V3 water has a gradient but almost no surface shapes and no shoreline transition."])
build("Compare 4 - wide establishing shots", [
 ("REFERENCE", REFC, [
  ("R4_014.5s_balcony", "balcony over city", "Four planes: blurred FG banner + balustrade, MG parade crowd, BG fortified city climbing a hill, far snowy peaks. Clear value steps."),
  ("R4_059.5s_landscape", "landscape", "Mountain silhouettes in three haze steps; striped field strips; tree clumps; warm atmosphere."),
  ("R4_046.5s_morning", "valley + town", "Town on a hill, patchwork fields, winding road, FG camp props and tree; the valley reads as inhabited.")]),
 ("V3", V3C, [
  ("V3_f0340_valley", "aerial valley", "Readable layout, good haze. One building in a sea of flat lawn; trees as isolated dots; no fields, road network, outbuildings, campus paths."),
  ("V3_f1880_hall", "Huang Hall", "Strongest V3 architecture (real-scale brick, shutters, portico). No FG layer, no neighbouring buildings, lawn flat olive."),
  ("V3_f2075_hall", "pull-back", "Hall + lawn + far trees: no campus context (paths, other halls, lamp posts, groups of people).")])],
 "compare_4_wide_establishing.jpg", footer=[
 "Whole-frame strong-edge share: REF-04 median 10.4%, all REF 7.1%, V3 4.6%. Distinct colours per frame: REF-04 216, all REF 177, V3 150. Flat-block share: REF-04 24%, all REF 40%, V3 51%.",
 "REF wides stack 3-4 depth planes with props in each; V3 wides have 2 (building/lawn + hazed hills)."])
build("Compare 5 - close character shot with background", [
 ("REFERENCE", REFC, [
  ("R4_006.0s_throne", "throne close", "Busy but darker, saturated background (tufted red upholstery, gold frame) behind a white face: face/background dE 54."),
  ("R3_003.5s_bossoffice", "boss office", "Dark warm wood panelling + calligraphy scroll + bonsai behind a white face: dL 48."),
  ("R5_002.5s_canyonrail", "canyon", "Saturated orange strata wall behind a white face (dE 73); the character casts a real shadow on the wall."),
  ("R1_009.5s_ringroom", "ring room", "Dark wall and a pool of light: the face pops (dL 56).")]),
 ("V3", V3C, [
  ("V3_f0175_bath", "bathroom close", "Cream wall almost equal to the skin tone (dE 11); separation comes only from the ink line."),
  ("V3_f0440_dorm", "dorm close", "White facade behind the face (dE 13); blurred and nearly textureless."),
  ("V3_f1000_room", "bedroom close", "Pale yellow wall + grey ceiling (dE 13); nothing on the wall."),
  ("V3_f2000_hall", "Huang Hall close", "Brick + portico: busier, darker, warmer background (dE 39) - the closest V3 gets to the references.")])],
 "compare_5_close_character_bg.jpg", footer=[
 "Face vs adjacent background (CIELAB dE76 of mean colours, boxes in measure_boxes_contrast.jpg): REF median 40 (n=8), V3 median 13 (n=7). V3 wall colours bathWall #efe6cf, roomWall #ecdcaa, dinerWall #f2e6cc sit on top of the peach skin tone.",
 "Limit: V3 characters have peach skin, the REF characters mostly white heads, so part of the gap is character design; the point is that V3 walls are chosen without regard to the skin tone."])
build("Compare 6 - golden hour and mood lighting", [
 ("REFERENCE", REFC, [
  ("R4_030.5s_sunsethill", "sunset hill", "Graphic sunset: huge sun disc + rays, pink to gold sky; silhouetted ridge with grass blades against the light."),
  ("R4_060.5s_jarfield", "evening field", "Warm backlight; haze turns distance peach; foreground grass and flowers keep their detail."),
  ("R5_060.0s_archbridge", "canyon sunset", "Warm sky, magenta-red strata, long shadows; steel arch silhouette.")]),
 ("V3", V3C, [
  ("V3_f1390_roomgold", "golden bedroom", "Strong orange wall wash + purple shadow floor: mood reads, but the room is still empty."),
  ("V3_f1880_hall", "golden exterior", "Pink sky, purple shade side, warm brick; the lawn turns flat dark olive with no texture."),
  ("V3_f2040_hall", "golden close", "Warm brick detail is good; the soft blue character shadow on the steps reads as a smudge.")])],
 "compare_6_golden_hour.jpg", footer=[
 "V3 golden hour is the most successful V3 look (keep the P3 grade). The weak points are again the ground plane and missing props, not the light."])
