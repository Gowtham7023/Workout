// The 8 Phase 11D prototype locations (lead). Pure DATA (LocationConfig): every asset comes from the registry,
// assembly is deterministic from the seed, characters are the approved V3 cast. Cameras are 9:16 portrait.
import { register } from "../core/registry";
import type { LocationEntry } from "../core/types";
import type { LocationConfig } from "../assembly/schema";
import { WATER_SHORE, carve } from "../water";

const loc = (c: LocationConfig, tags: string[]): LocationEntry => ({ kind: "location", id: c.id, category: "location", name: c.name, tags: [c.type, ...tags], periods: [c.period], regions: [c.region], settings: c.settings, source: "original", prototype: true, config: c });
const meadowCover = (x0: number, z0: number, x1: number, z1: number, avoid: LocationConfig["scatter"] extends (infer S)[] | undefined ? S extends { avoid?: infer A } ? A : never : never = []) => [
  { assets: ["veg_grass_tuft", "veg_groundcover_clover"], area: { kind: "rect" as const, x0, z0, x1, z1 }, minDist: 0.55, density: 0.8, mask: { noise: 7, threshold: 0.38 }, scale: [0.8, 1.3] as [number, number], avoid, avoidPlaced: 0.4, seedVariants: 3 },
  { assets: ["veg_wildflowers_daisy", "veg_wildflowers_meadow_mix", "veg_grass_tall_wild"], area: { kind: "rect" as const, x0, z0, x1, z1 }, minDist: 1.4, density: 0.6, mask: { noise: 11, threshold: 0.52, seed: 5 }, scale: [0.8, 1.2] as [number, number], avoid, avoidPlaced: 0.8, seedVariants: 2 },
];

// ---------------- 1. premium school campus (rural Kentucky, mid-century) ----------------
const campusPath: [number, number, number][] = [[1, 0, 26], [0.5, 0, 14], [-0.5, 0, 2], [0, 0, -4.6]];
export const LOC_CAMPUS: LocationConfig = {
  id: "loc_school_campus", name: "School campus (Victorian brick school, dorm, chapel, lawn)", type: "school_campus", period: "midcentury", region: "north_america", settings: ["school", "rural"], seed: 1101,
  light: "day", look: "day", sky: "sky_fair_cumulus", weather: "wx_clear",
  terrain: { asset: "ter_rolling_valley_ky", size: [160, 160], params: { skirt: 250, rim: 10,
    pads: [{ x: 0, z: -14, w: 26, d: 22, layer: 0 }, { x: -24, z: -4, w: 20, d: 17, yaw: 1.05, layer: 0 }, { x: 25, z: -20, w: 12, d: 24, yaw: -0.5, layer: 0 }],
    paths: [{ pts: campusPath.map((p) => [p[0], p[2]]), width: 2.6, layer: 2, sink: 0.04 }] } },
  roads: [{ asset: "road_gravel_path", path: campusPath, width: 2.2 }, { asset: "road_farm_track", path: [[30, 0, 30], [16, 0, 16], [4, 0, 8]], width: 3 }],
  buildings: [
    { asset: "bld_victorian_school_01", pos: [0, 0, -14], tag: "school" },
    { asset: "bld_clapboard_farmhouse_01", pos: [-24, 0, -4], yaw: 60, tag: "dorm" },
    { asset: "bld_stone_chapel_01", pos: [25, 0, -20], yaw: -30, tag: "chapel" },
  ],
  props: [
    { asset: "prop_flag_pole", pos: [5.5, 0, 0.5] }, { asset: "prop_notice_board", pos: [-3.4, 0, 1.5], yaw: 20 },
    { asset: "prop_park_bench", pos: [3.6, 0, 6], yaw: -70 }, { asset: "prop_school_bell_frame", pos: [-7, 0, 2], yaw: 15 },
    { asset: "prop_school_backpack", pos: [3.4, 0, 6.6], noCollide: true }, { asset: "prop_litter_bin", pos: [3.0, 0, 7.6] },
    { asset: "prop_picnic_table", pos: [-8, 0, 9], yaw: 25 }, { asset: "prop_signpost_arrows", pos: [5.4, 0, 15], yaw: -20 },
    { asset: "prop_fence_section", pos: [-12, 0, 16], yaw: 80 }, { asset: "prop_fence_section", pos: [-12.3, 0, 18.1], yaw: 85 },
    { asset: "prop_mailbox_rural", pos: [7, 0, 24], yaw: -90 },
  ],
  vehicles: [{ asset: "veh_school_bus", pos: [10.5, 0, 9.5], yaw: -125 }, { asset: "veh_bicycle_roadster", pos: [-2.6, 0, 3.2], yaw: 70 }],
  vegetation: [
    { asset: "tree_oak_broad", pos: [-11, 0, 4] }, { asset: "tree_maple_sugar", pos: [12, 0, -2] }, { asset: "tree_maple_sugar", pos: [-14, 0, -18], seed: 7 },
    { asset: "veg_flower_bed", pos: [-5.5, 0, -2.6] }, { asset: "veg_flower_bed", pos: [5.5, 0, -2.6], seed: 3 },
    { asset: "veg_shrub_round", pos: [-9.5, 0, -4] }, { asset: "veg_shrub_round", pos: [9.5, 0, -4], seed: 4 }, { asset: "veg_hedge_clipped", pos: [-14, 0, 8], yaw: 90 },
  ],
  scatter: [
    { assets: ["tree_oak_broad", "tree_maple_sugar", "tree_poplar_lombardy", "tree_birch_silver"], area: { kind: "rect", x0: -75, z0: -75, x1: 75, z1: 5 }, minDist: 9, density: 0.75, avoid: [{ kind: "rect", x0: -38, z0: -32, x1: 38, z1: 32 }], scale: [0.85, 1.2], seedVariants: 3, maxSlope: 25 },
    ...meadowCover(-30, -6, 30, 32, [{ kind: "rect", x0: -2, z0: -6, x1: 2.4, z1: 28 }, { kind: "poly", pts: [[3.2, 23], [9, 0], [-4, 0]] }]),
  ],
  spawns: [{ id: "path", pos: [0.6, 10], yaw: 180 }, { id: "bench", pos: [2.6, 6.3], yaw: 110 }],
  cameras: [
    { id: "wide", pos: [3.2, 1.6, 21], look: [0, 3.4, -10], fov: 44 },
    { id: "push", pos: [4, 1.6, 20], look: [0, 3.2, -8], fov: 40, to: { pos: [2.6, 1.5, 15.5], look: [0, 2.6, -8] }, frames: 90 },
  ],
  camSafe: [{ kind: "rect", x0: -20, z0: 10, x1: 20, z1: 40 }],
  preview: { cam: "wide", chars: [
    { kind: "walk", key: "jen", from: [0.0, 6.5], to: [1.2, 15.5], speed: 0.9, expr: "happy" },
    { kind: "stand", key: "head", pos: [-0.6, 5.2], yaw: 160, expr: "neutral" },
    { kind: "stand", key: "bro", pos: [2.4, 12.5], yaw: 200, expr: "happy" } ] },
};

// ---------------- 2. classroom (furnished interior) ----------------
export const LOC_CLASSROOM: LocationConfig = {
  id: "loc_classroom", name: "School classroom (desks, chalkboard, practical lights)", type: "classroom", period: "midcentury", region: "north_america", settings: ["interior", "school"], seed: 1202,
  light: "day", look: "interior", indoor: true,
  interiors: [{ asset: "int_classroom", pos: [0, 0, 0], tag: "room" }],
  spawns: [{ id: "aisle", pos: [0.05, -0.7], yaw: 180 }, { id: "front", pos: [0.7, 2.48], yaw: 180 }],
  cameras: [{ id: "main", pos: [2.9, 1.5, 3.9], look: [-1.8, 1.05, -1], fov: 50 }, { id: "pupils", pos: [-3.6, 1.45, 3.3], look: [0.9, 0.95, -1.6], fov: 48 }],
  preview: { cam: "main", chars: [{ kind: "sit", key: "jen", anchor: "desk_r2c3:seat", expr: "happy" }, { kind: "sit", key: "bro", anchor: "desk_r3c2:seat", expr: "thinking" }, { kind: "stand", key: "head", pos: [-3.6, 0], yaw: 90, expr: "neutral" }] },
};

// ---------------- 3. natural forest ----------------
const forestPath: [number, number, number][] = [[2, 0, 30], [-1.5, 0, 16], [1.5, 0, 4], [-2, 0, -10], [1, 0, -30]];
export const LOC_FOREST: LocationConfig = {
  id: "loc_forest", name: "Mixed forest with a footpath", type: "forest", period: "timeless", region: "global", settings: ["wild"], seed: 1303,
  light: "day", look: "day", sky: "sky_hazy_summer", weather: "wx_clear",
  terrain: { asset: "ter_forest_floor", size: [100, 100], params: { skirt: 200, rim: 8, paths: [{ pts: forestPath.map((p) => [p[0], p[2]]), width: 2.2, layer: 2, sink: 0.05 }] } },
  roads: [{ asset: "road_dirt_footpath", path: forestPath, width: 1.4 }],
  vegetation: [{ asset: "tree_oak_broad", pos: [-5.5, 0, 3] }, { asset: "tree_birch_silver", pos: [4.5, 0, 6] }, { asset: "land_boulder_cluster", pos: [5, 0, -2], yaw: 30 }, { asset: "tree_dead_bare", pos: [-8, 0, -9] }],
  scatter: [
    { assets: ["tree_oak_broad", "tree_birch_silver", "tree_spruce", "tree_pine_scots", "tree_maple_sugar"], area: { kind: "rect", x0: -48, z0: -48, x1: 48, z1: 40 }, minDist: 5.5, density: 0.85, avoid: [{ kind: "poly", pts: [[-4, 34], [5, 34], [4, 0], [3, -32], [-4, -32], [-5, 2]] }], scale: [0.8, 1.25], seedVariants: 3 },
    { assets: ["veg_fern", "veg_shrub_round", "veg_mushroom_cluster"], area: { kind: "rect", x0: -25, z0: -30, x1: 25, z1: 28 }, minDist: 1.3, density: 0.7, mask: { noise: 8, threshold: 0.42 }, scale: [0.7, 1.3], avoid: [{ kind: "poly", pts: [[-2.2, 30], [3.2, 30], [2.6, 0], [1.6, -30], [-3, -30], [-3.4, 2]] }], seedVariants: 3 },
    { assets: ["veg_grass_tuft", "veg_groundcover_clover"], area: { kind: "rect", x0: -12, z0: -20, x1: 12, z1: 26 }, minDist: 0.8, density: 0.5, mask: { noise: 6, threshold: 0.5 }, seedVariants: 2, avoid: [{ kind: "poly", pts: [[1.8, 23.5], [-6, 8], [6, 8]] }] },
  ],
  spawns: [{ id: "path", pos: [0, 12], yaw: 180 }],
  cameras: [{ id: "path", pos: [1.2, 2.3, 24], look: [-0.2, 1.4, 6], fov: 44 }],
  preview: { cam: "path", chars: [{ kind: "walk", key: "jen", from: [1.2, 11], to: [-1.2, 18], speed: 0.8, expr: "surprised" }, { kind: "walk", key: "roomie", from: [2.2, 9.5], to: [-0.4, 17], speed: 0.8, expr: "neutral" }] },
};

// ---------------- 4. river and rope bridge ----------------
const riverLine: [number, number, number][] = [[-70, 0, 6], [-30, 0, 2], [0, 0, 0], [30, 0, -3], [70, 0, 2]];
const riverShore = WATER_SHORE.wat_river({ path: riverLine, width: 10, depth: 1.6 }, 1404);
export const LOC_RIVER: LocationConfig = {
  id: "loc_river_bridge", name: "River crossing with a rope footbridge", type: "riverside", period: "timeless", region: "north_america", settings: ["wild", "rural"], seed: 1404,
  light: "day", look: "day", sky: "sky_clear_day", weather: "wx_clear",
  terrain: { asset: "ter_rolling_valley_ky", size: [140, 140], params: { skirt: 200, rim: 10, heightK: 0.6,
    pads: [{ x: 0, z: 13.5, w: 5, d: 5, layer: 2, margin: 4 }, { x: 0, z: -13.5, w: 5, d: 5, layer: 2, margin: 4 }],
    modify: (x: number, z: number, h: number) => carve(() => h, riverShore.sd, -0.35, { depth: riverShore.depth, under: riverShore.under, land: riverShore.land })(x, z) } },
  water: [{ asset: "wat_river", pos: [0, -0.35, 0], params: { path: riverLine, width: 10, depth: 1.6, speed: 0.9 } }],
  buildings: [{ asset: "bld_bridge_rope_01", pos: [0, 0, 0], yFrom: [0, 13.5], tag: "bridge", noCollide: true }],
  roads: [{ asset: "road_dirt_footpath", path: [[0, 0, 32], [0.5, 0, 22], [0, 0, 14.5]], width: 1.4 }, { asset: "road_dirt_footpath", path: [[0, 0, -14.5], [-1, 0, -24], [1, 0, -40]], width: 1.4 }],
  vegetation: [{ asset: "tree_willow_weeping", pos: [-9, 0, 10] }, { asset: "tree_oak_broad", pos: [11, 0, -14] }, { asset: "land_boulder_cluster", pos: [9, 0, 11], yaw: 40 }],
  scatter: [
    { assets: ["veg_reeds_cattail"], area: { kind: "rect", x0: -40, z0: -10, x1: 40, z1: 10 }, minDist: 1.1, density: 0.7, mask: { noise: 5, threshold: 0.4 }, avoid: [{ kind: "rect", x0: -2.5, z0: -14, x1: 2.5, z1: 14 }], seedVariants: 2 },
    { assets: ["tree_oak_broad", "tree_birch_silver", "tree_maple_sugar", "tree_willow_weeping"], area: { kind: "rect", x0: -65, z0: -65, x1: 65, z1: 65 }, minDist: 9, density: 0.6, avoid: [{ kind: "rect", x0: -20, z0: -12, x1: 20, z1: 40 }, { kind: "rect", x0: -70, z0: -9, x1: 70, z1: 9 }], seedVariants: 3 },
    ...meadowCover(-22, 9, 22, 34, [{ kind: "rect", x0: -1.5, z0: 9, x1: 1.5, z1: 34 }]),
  ],
  spawns: [{ id: "near_bank", pos: [0.5, 18], yaw: 180 }],
  cameras: [{ id: "bank", pos: [4.2, 2.4, 21], look: [0, 0.6, -1], fov: 46 }],
  preview: { cam: "bank", chars: [{ kind: "deck", key: "jen", tag: "bridge", from: 10, to: -10, speed: 0.6, expr: "worried", sneak: true }, { kind: "stand", key: "bro", pos: [1.6, 15.6], yaw: 210, expr: "happy" }] },
};

// ---------------- 5. historical village (medieval, golden hour) ----------------
const villageRoad: [number, number, number][] = [[3, 0, 34], [0, 0, 18], [-1, 0, 4], [1.5, 0, -10], [6, 0, -30]];
export const LOC_VILLAGE: LocationConfig = {
  id: "loc_village_medieval", name: "Medieval village street at golden hour", type: "village", period: "medieval", region: "western_europe", settings: ["rural"], seed: 1505,
  light: "golden", look: "golden", sky: "sky_golden_sunset", weather: "wx_clear",
  terrain: { asset: "ter_meadow_plains", size: [120, 120], params: { skirt: 220, rim: 10, paths: [{ pts: villageRoad.map((p) => [p[0], p[2]]), width: 5.5, layer: 2, sink: 0.05 }],
    pads: [{ x: -9, z: 6, w: 13, d: 12 }, { x: 9, z: -2, w: 13, d: 12 }, { x: -9, z: -12, w: 13, d: 12 }, { x: 12, z: -24, w: 14, d: 26 }] } },
  roads: [{ asset: "road_cobble_street", path: villageRoad, width: 4.2 }],
  buildings: [
    { asset: "bld_medieval_cottage_01", pos: [-9, 0, 6], yaw: 90, seed: 11 },
    { asset: "bld_medieval_cottage_01", pos: [9, 0, -2], yaw: -90, seed: 23 },
    { asset: "bld_medieval_cottage_01", pos: [-9, 0, -12], yaw: 80, seed: 37 },
    { asset: "bld_stone_chapel_01", pos: [12, 0, -24], yaw: -100 },
  ],
  props: [
    { asset: "prop_well_roofed", pos: [3.6, 0, 9] }, { asset: "prop_barrel_oak", pos: [-4.0, 0, 9.5] }, { asset: "prop_barrel_oak", pos: [-4.5, 0, 10.3], seed: 2 },
    { asset: "prop_crate_stack", pos: [-4.2, 0, 2.5], yaw: 15 }, { asset: "prop_hay_bale", pos: [5.5, 0, 3], yaw: 40 }, { asset: "prop_anvil_stump", pos: [4.4, 0, -6] },
    { asset: "prop_cart_wheel_leaning", pos: [-3.9, 0, -5.5], yaw: 90 }, { asset: "prop_signpost_arrows", pos: [3.5, 0, 16], yaw: -15 },
    { asset: "prop_sack_pile", pos: [-4.2, 0, -2], yaw: 70 }, { asset: "prop_bucket_wood", pos: [4.2, 0, 8.1] }, { asset: "prop_firewood_stack", pos: [-4.0, 0, -9], yaw: 90 },
    { asset: "prop_fence_section", pos: [-6, 0, 19], yaw: 10 }, { asset: "prop_fence_section", pos: [-8.1, 0, 19.3], yaw: 5 },
  ],
  vehicles: [{ asset: "veh_farm_wagon", pos: [4.6, 0, 22], yaw: -160 }],
  vegetation: [{ asset: "tree_apple", pos: [-6, 0, 16] }, { asset: "tree_oak_broad", pos: [10, 0, 12] }, { asset: "veg_lavender_bush", pos: [-4.4, 0, 12] }, { asset: "veg_ivy_patch", pos: [-5.5, 0, -14], yaw: 90 }],
  scatter: [
    { assets: ["tree_oak_broad", "tree_apple", "tree_poplar_lombardy"], area: { kind: "rect", x0: -55, z0: -55, x1: 55, z1: 10 }, minDist: 9, density: 0.7, avoid: [{ kind: "rect", x0: -22, z0: -40, x1: 24, z1: 30 }], seedVariants: 3 },
    ...meadowCover(-20, -30, 20, 34, [{ kind: "poly", pts: [[0, 36], [6, 36], [4.6, 0], [9, -32], [3, -32], [-3.6, 2]] }]),
  ],
  spawns: [{ id: "street", pos: [0, 12], yaw: 180 }],
  cameras: [{ id: "street", pos: [1.2, 1.65, 27], look: [-0.5, 2.6, 2], fov: 42 }],
  preview: { cam: "street", chars: [{ kind: "walk", key: "uncle", from: [-0.6, 13], to: [0.6, 21], speed: 0.85, expr: "happy" }, { kind: "stand", key: "mom", pos: [2.6, 11], yaw: 220, expr: "neutral" }] },
};

// ---------------- 6. modern urban street ----------------
export const LOC_STREET: LocationConfig = {
  id: "loc_modern_street", name: "Modern main street (diner, offices, traffic)", type: "street", period: "modern", region: "north_america", settings: ["urban"], seed: 1606,
  light: "day", look: "day", sky: "sky_clear_day", weather: "wx_clear",
  terrain: { asset: "ter_meadow_plains", size: [120, 120], params: { skirt: 200, rim: 6, heightK: 0.15, pads: [{ x: 0, z: 0, w: 60, d: 90, layer: 0, margin: 10 }] } },
  roads: [{ asset: "road_asphalt_street", path: [[0, 0, 45], [0, 0, 0], [0, 0, -45]], width: 9 }],
  buildings: [
    { asset: "bld_mainstreet_diner_01", pos: [-12.5, 0, 6], yaw: 90 },
    { asset: "bld_modern_office_01", pos: [-14.5, 0, -12], yaw: 90 },
    { asset: "bld_hospital_wing_01", pos: [16.5, 0, -10], yaw: -90 },
    { asset: "bld_mediterranean_house_01", pos: [14.5, 0, 12], yaw: -90 },
  ],
  props: [
    { asset: "prop_street_lamp_victorian", pos: [-6.4, 0, 14] }, { asset: "prop_street_lamp_victorian", pos: [6.4, 0, 2] }, { asset: "prop_street_lamp_victorian", pos: [-6.4, 0, -10] },
    { asset: "prop_fire_hydrant", pos: [-6.2, 0, 9] }, { asset: "prop_bus_stop_sign", pos: [6.3, 0, 12], yaw: -90 }, { asset: "prop_newspaper_box", pos: [-6.6, 0, 3.5], yaw: 90 },
    { asset: "prop_litter_bin", pos: [6.5, 0, 6.5] }, { asset: "prop_park_bench", pos: [7.0, 0, 9.2], yaw: -90 },
  ],
  vehicles: [{ asset: "veh_sedan_1960s", pos: [-2.4, 0, 2], yaw: 0 }, { asset: "veh_delivery_van", pos: [2.5, 0, -6], yaw: 180 }, { asset: "veh_motor_scooter", pos: [-5.2, 0, 1], yaw: 20 }, { asset: "veh_bicycle_roadster", pos: [5.6, 0, 15.5], yaw: 100 }],
  vegetation: [{ asset: "tree_maple_sugar", pos: [6.8, 0, 18] }, { asset: "tree_sapling_young", pos: [-6.6, 0, -2] }, { asset: "veg_potted_plant", pos: [-6.5, 0, 6.4] }],
  scatter: [{ assets: ["tree_maple_sugar", "tree_oak_broad"], area: { kind: "rect", x0: -55, z0: -55, x1: 55, z1: 55 }, minDist: 10, density: 0.5, avoid: [{ kind: "rect", x0: -30, z0: -50, x1: 30, z1: 50 }], seedVariants: 2 }],
  spawns: [{ id: "sidewalk", pos: [-6.8, 12], yaw: 180 }],
  cameras: [{ id: "sidewalk", pos: [-6.0, 1.6, 23], look: [-3.2, 3.0, 0], fov: 46 }],
  preview: { cam: "sidewalk", chars: [{ kind: "walk", key: "teen", from: [-6.8, 17], to: [-6.9, 8], speed: 1.0, expr: "happy" }, { kind: "stand", key: "dad", pos: [-5.0, 13.5], yaw: 200, expr: "neutral" }] },
};

// ---------------- 7. industrial workshop (interior) ----------------
export const LOC_WORKSHOP: LocationConfig = {
  id: "loc_workshop", name: "Industrial workshop interior", type: "workshop", period: "industrial", region: "global", settings: ["interior", "industrial"], seed: 1707,
  light: "day", look: "interior", indoor: true,
  interiors: [{ asset: "int_workshop", pos: [0, 0, 0], tag: "room" }],
  spawns: [{ id: "floor", pos: [0.1, 2.6], yaw: 180 }],
  cameras: [{ id: "main", pos: [3.6, 1.7, 4.4], look: [-1.6, 1.2, -1.8], fov: 54 }, { id: "high", pos: [0, 2.7, 4.3], look: [0, 1.3, -2], fov: 58 }],
  preview: { cam: "main", chars: [{ kind: "stand", key: "uncle", pos: [-0.7, -2.85], yaw: 180, expr: "determined" }, { kind: "sit", key: "dad", anchor: "stool_2:seat", expr: "neutral" }, { kind: "stand", key: "jen", pos: [0.6, 1.4], yaw: -150, expr: "surprised" }] },
};

// ---------------- 8. coast ----------------
export const LOC_COAST: LocationConfig = {
  id: "loc_coast", name: "Sandy coast with dunes, rocks and an islet at sunset", type: "coast", period: "timeless", region: "mediterranean", settings: ["coastal"], seed: 1808,
  light: "golden", look: "golden", sky: "sky_golden_sunset", weather: "wx_clear",
  terrain: { asset: "ter_beach_coast", size: [100, 100], params: { skirt: 200, rim: 4 } },
  water: [{ asset: "wat_ocean_shore", pos: [0, 0, 6], yaw: 180, params: { width: 160, reach: 120 } }],
  buildings: [{ asset: "bld_mediterranean_house_01", pos: [-14, 0, -18], yaw: 30 }],
  props: [{ asset: "prop_canvas_tent", pos: [7, 0, -6], yaw: -30 }, { asset: "prop_campfire", pos: [4.2, 0, -4] }, { asset: "prop_crate_stack", pos: [9, 0, -3.5], yaw: 20 }],
  vehicles: [{ asset: "veh_rowboat", pos: [-3.5, 0, 2.5], yaw: 70 }],
  vegetation: [{ asset: "tree_palm_coconut", pos: [-8, 0, -8] }, { asset: "tree_palm_coconut", pos: [-10.5, 0, -11], seed: 5 }, { asset: "land_boulder_cluster", pos: [12, 0, 3], yaw: 60 }, { asset: "land_islet", pos: [18, 0, 46], absY: true }],
  scatter: [{ assets: ["veg_grass_tall_wild"], area: { kind: "rect", x0: -45, z0: -45, x1: 45, z1: -10 }, minDist: 1.2, density: 0.6, mask: { noise: 6, threshold: 0.45 }, seedVariants: 2, avoid: [{ kind: "rect", x0: -9, z0: -24, x1: 9, z1: -8 }] }],
  spawns: [{ id: "sand", pos: [0, -2], yaw: 0 }],
  cameras: [{ id: "beach", pos: [-1.5, 1.7, -16], look: [2, 1.4, 12], fov: 44 }],
  preview: { cam: "beach", chars: [{ kind: "walk", key: "mom", from: [-3, -8], to: [1, 0], speed: 0.8, expr: "happy" }, { kind: "walk", key: "jen", from: [-1.5, -9], to: [2.6, -1], speed: 1.6, expr: "happy", run: true }] },
};

export const PROTO_LOCATIONS = [LOC_CAMPUS, LOC_CLASSROOM, LOC_FOREST, LOC_RIVER, LOC_VILLAGE, LOC_STREET, LOC_WORKSHOP, LOC_COAST];
register(
  loc(LOC_CAMPUS, ["school", "campus", "lawn"]), loc(LOC_CLASSROOM, ["school", "classroom", "interior"]), loc(LOC_FOREST, ["forest", "path"]),
  loc(LOC_RIVER, ["river", "bridge", "moving_surface"]), loc(LOC_VILLAGE, ["village", "medieval", "golden"]), loc(LOC_STREET, ["street", "urban", "traffic"]),
  loc(LOC_WORKSHOP, ["workshop", "industrial", "interior"]), loc(LOC_COAST, ["coast", "beach", "golden"]),
);
