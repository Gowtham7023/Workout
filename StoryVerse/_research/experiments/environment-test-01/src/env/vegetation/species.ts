// Tree species parameter sets + registry entries (vegetation agent). Each id is one species; every seed grows a
// different individual (height, lean, crown lumps, limb count/angles, clump layout, colour jitter). ctx.season picks
// spring / summer / autumn / winter foliage (deciduous winter = bare twigs grown into the summer crown volume).
import { register } from "../core/registry";
import type { MeshEntry, Season, V3, Setting } from "../core/types";
import { buildTree, type Species } from "./tree";

// muted, slightly warm foliage ramps (dark belly, mid, sunlit crown); reference saturation ~0.5
const G_OAK: [string, string, string] = ["#2e4428", "#58733f", "#98a56a"];
const G_FRESH: [string, string, string] = ["#3c5a2e", "#6a8a46", "#adb97a"];
const G_DEEP: [string, string, string] = ["#263d27", "#476638", "#80985c"];
const G_BLUE: [string, string, string] = ["#203a32", "#3d5f4a", "#7f9a72"];
const G_OLIVE: [string, string, string] = ["#3c4a26", "#6d7a3e", "#b0b06a"];

export const SPECIES: Species[] = [
  { id: "tree_oak_broad", name: "Broad oak (spreading, gnarled limbs)", form: "lobed", h: [8, 11], bark: "mat_bark_oak", trunkR: 0.06, flare: 0.6, roots: 5, lean: 0.05, wiggle: 0.25, clear: 0.28,
    env: { cy: 0.62, rx: 0.56, ry: 0.32, flatTop: 0.15, open: 0.45, lump: 0.32, shiftK: 0.1 }, clumps: [15, 20], clumpR: 0.15, bumps: 12, primaries: [4, 6], sag: 0.1, rise: 0.1, limbK: 0.66,
    pal: { summer: [G_OAK, G_DEEP], spring: [G_FRESH], autumn: [["#4a3a1e", "#8a6a2e", "#c8a050"], ["#3e4a22", "#7a7a34", "#b8a85a"]], winter: null }, autumnDrop: 0.2 },
  { id: "tree_maple_sugar", name: "Sugar maple (dense oval crown, fiery autumn)", form: "lobed", h: [8, 12], bark: "mat_bark_oak", barkTint: [0.95, 0.92, 0.9], trunkR: 0.045, flare: 0.45, roots: 4, wiggle: 0.12, clear: 0.3,
    env: { cy: 0.6, rx: 0.36, ry: 0.4, open: 0.4, lump: 0.22 }, clumps: [16, 20], clumpR: 0.13, bumps: 12, primaries: [4, 6], sag: 0.03, rise: 0.12, limbK: 0.6,
    pal: { summer: [G_DEEP, G_OAK], spring: [G_FRESH], autumn: [["#6e2418", "#b84a28", "#e08a46"], ["#7a3a14", "#c8742a", "#e6b05a"], ["#6a5a1a", "#b89a32", "#e2cc6a"]], winter: null } },
  { id: "tree_birch_silver", name: "Silver birch (white trunk, airy oval crown)", form: "lobed", h: [8, 11], bark: "mat_bark_birch", trunkR: 0.024, flare: 0.25, roots: 3, lean: 0.07, wiggle: 0.2, clear: 0.32,
    env: { cy: 0.64, rx: 0.22, ry: 0.36, open: 0.6, lump: 0.35, shiftK: 0.06 }, clumps: [16, 22], clumpR: 0.075, bumps: 9, bumpH: [0.18, 0.34], squash: [1, 1.15, 1], primaries: [5, 7], sag: -0.02, rise: -0.02, limbK: 0.55,
    pal: { summer: [G_FRESH, ["#3a5530", "#62804a", "#a4b178"]], spring: [["#46642e", "#7e9a52", "#c2c98e"]], autumn: [["#6a5a1a", "#b8a032", "#e8d470"], ["#5a5220", "#a8923a", "#dcc66a"]], winter: null }, autumnDrop: 0.3 },
  { id: "tree_spruce", name: "Norway spruce (drooping tiers)", form: "conifer", h: [9, 14], bark: "mat_bark_pine", barkTint: [0.75, 0.72, 0.7], trunkR: 0.025, lean: 0.03, clear: 0.08,
    env: { cy: 0.5, rx: 0.25, ry: 0.5 }, clumps: [1, 1], clumpR: 0.1, primaries: [1, 1],
    conifer: { tiers: [10, 13], base: 0.08, rb: 0.25, spikes: [7, 11], droop: 0.5 }, snow: true,
    pal: { summer: [G_BLUE], spring: [["#23402f", "#46684a", "#93ad78"]] } },
  { id: "tree_pine_scots", name: "Scots pine (tall orange trunk, flat-topped pads)", form: "lobed", h: [11, 15], bark: "mat_bark_pine", trunkR: 0.022, flare: 0.3, roots: 4, lean: 0.06, wiggle: 0.3, clear: 0.62,
    env: { cy: 0.84, rx: 0.34, ry: 0.14, flatTop: 0.3, open: 0.85, lump: 0.45, shiftK: 0.12 }, clumps: [11, 14], clumpR: 0.08, squash: [1.3, 0.5, 1.3], bumps: 9, bumpH: [0.12, 0.22],
    primaries: [4, 5], sag: -0.05, rise: 0.12, limbK: 0.5, stubs: 6, snow: true, core: false,
    pal: { summer: [["#1f3a2e", "#3c5c40", "#7e9668"]], spring: [["#22402e", "#466846", "#8eaa72"]] } },
  { id: "tree_willow_weeping", name: "Weeping willow (curtain of hanging strands)", form: "weeping", h: [8, 10], bark: "mat_bark_oak", barkTint: [0.9, 0.9, 0.85], trunkR: 0.05, flare: 0.5, roots: 5, lean: 0.08, wiggle: 0.3, fork: [3, 4], clear: 0.28,
    env: { cy: 0.74, rx: 0.48, ry: 0.22, flatTop: 0.1, open: 0.15, lump: 0.25 }, clumps: [10, 14], clumpR: 0.15, squash: [1.15, 0.75, 1.15], bumps: 10, primaries: [3, 4], sag: -0.12, rise: 0.12, limbK: 0.7,
    weep: { hem: [0.25, 0.9], strands: 70 },
    pal: { summer: [["#3e5630", "#6c8648", "#aeb87e"]], spring: [["#46622e", "#7e9850", "#c0c88a"]], autumn: [["#5a5a22", "#9a9440", "#d0c470"]], winter: null } },
  { id: "tree_palm_coconut", name: "Coconut palm (curved ringed trunk, pinnate fronds)", form: "palm", h: [7, 10], bark: "mat_bark_pine", trunkR: 0.022, clear: 0.95,
    env: { cy: 0.95, rx: 0.4, ry: 0.15 }, clumps: [1, 1], clumpR: 0.1, primaries: [1, 1],
    palm: { fronds: [11, 14], frondL: [2.6, 3.4], bend: [0.9, 1.6], nuts: [4, 8] },
    pal: { summer: [["#3a5226", "#6c8a3a", "#b6c46a"]] } },
  { id: "tree_poplar_lombardy", name: "Lombardy poplar (narrow column)", form: "lobed", h: [13, 18], bark: "mat_bark_oak", barkTint: [0.95, 0.95, 0.9], trunkR: 0.028, flare: 0.4, roots: 4, wiggle: 0.08, clear: 0.1,
    env: { cy: 0.54, rx: 0.085, ry: 0.47, open: 0.7, lump: 0.12, shiftK: 0.03 }, clumps: [16, 22], clumpR: 0.055, squash: [1, 1.5, 1], bumps: 9, primaries: [5, 7], sag: -0.1, rise: 0.25, limbK: 0.5,
    pal: { summer: [["#2c4626", "#56723e", "#96a468"], G_DEEP], spring: [G_FRESH], autumn: [["#6a5a1a", "#b8a032", "#e6d26c"]], winter: null } },
  { id: "tree_cypress_italian", name: "Italian cypress (flame-shaped spindle)", form: "spindle", h: [9, 14], bark: "mat_bark_pine", barkTint: [0.8, 0.75, 0.7], trunkR: 0.02, clear: 0.03,
    env: { cy: 0.5, rx: 0.075, ry: 0.5 }, clumps: [1, 1], clumpR: 0.1, primaries: [1, 1], snow: true,
    pal: { summer: [["#1c3424", "#36583a", "#6e8a5a"]] } },
  { id: "tree_apple", name: "Apple tree (low wide crown, fruit / blossom)", form: "lobed", h: [4, 5.5], bark: "mat_bark_oak", barkTint: [0.9, 0.85, 0.82], trunkR: 0.045, flare: 0.4, roots: 4, lean: 0.08, wiggle: 0.35, clear: 0.32, fork: [3, 4],
    env: { cy: 0.62, rx: 0.52, ry: 0.32, flatTop: 0.1, open: 0.35, lump: 0.3 }, clumps: [12, 16], clumpR: 0.16, bumps: 11, primaries: [3, 4], sag: 0.05, rise: 0.15, limbK: 0.7,
    blossom: { season: "spring", col: "#eedde0", k: 0.45 }, fruit: { col: "#b83a2a", seasons: ["summer", "autumn"], n: 26, r: 0.055 },
    pal: { summer: [G_OAK, G_DEEP], spring: [G_FRESH], autumn: [["#4a4a1e", "#8a7a32", "#c8a850"]], winter: null } },
  { id: "tree_cherry_blossom", name: "Cherry blossom (spreading vase, pink canopy)", form: "lobed", h: [5, 7], bark: "mat_bark_oak", barkTint: [0.72, 0.62, 0.66], trunkR: 0.042, flare: 0.35, roots: 4, lean: 0.1, wiggle: 0.35, clear: 0.3, fork: [3, 5],
    env: { cy: 0.66, rx: 0.6, ry: 0.27, flatTop: 0.2, open: 0.3, lump: 0.35, shiftK: 0.1 }, clumps: [17, 21], clumpR: 0.105, bumps: 13, bumpH: [0.12, 0.26], primaries: [3, 5], sag: -0.05, rise: 0.05, limbK: 0.7,
    defaultSeason: "spring", blossom: { season: "spring", col: "#f0c8d2", k: 1.6 },
    pal: { spring: [["#a85a74", "#d890a6", "#f4cfd8"], ["#9a5a70", "#cf88a0", "#f0c6d2"]], summer: [G_OAK], autumn: [["#5a2a1e", "#a85a30", "#d89a56"]], winter: null } },
  { id: "tree_acacia_savanna", name: "Umbrella acacia (savanna flat top)", form: "lobed", h: [6, 8], bark: "mat_bark_oak", barkTint: [0.85, 0.78, 0.72], trunkR: 0.036, flare: 0.3, roots: 3, lean: 0.1, wiggle: 0.35, clear: 0.32, fork: [2, 3],
    env: { cy: 0.86, rx: 0.62, ry: 0.09, flatTop: 0.5, open: 0.4, lump: 0.3, shiftK: 0.15 }, clumps: [13, 17], clumpR: 0.11, squash: [1.35, 0.5, 1.35], bumps: 11, bumpH: [0.12, 0.24], primaries: [2, 3], sag: -0.2, rise: 0.1, limbK: 0.7,
    pal: { summer: [G_OLIVE, ["#3a4824", "#66783c", "#a8ac66"]] } },
  { id: "tree_dead_bare", name: "Dead tree (gnarled bare snag)", form: "lobed", h: [6, 9], bark: "mat_bark_oak", barkTint: [1.15, 1.2, 1.3], trunkR: 0.05, flare: 0.6, roots: 5, lean: 0.12, wiggle: 0.6, clear: 0.3, dead: true,
    env: { cy: 0.64, rx: 0.38, ry: 0.34, open: 0.4, lump: 0.5, shiftK: 0.12 }, clumps: [8, 11], clumpR: 0.12, primaries: [3, 5], sag: 0.1, rise: 0.2, limbK: 0.6, stubs: 3,
    pal: {} },
  { id: "tree_sapling_young", name: "Young sapling (staked)", form: "lobed", h: [2.4, 3.2], bark: "mat_bark_oak", barkTint: [0.9, 0.85, 0.75], trunkR: 0.016, flare: 0.2, roots: 3, lean: 0.03, wiggle: 0.15, clear: 0.45, stake: true,
    env: { cy: 0.72, rx: 0.2, ry: 0.22, open: 0.5, lump: 0.3 }, clumps: [7, 9], clumpR: 0.085, bumps: 9, primaries: [3, 4], sag: 0, rise: 0.15, limbK: 0.6,
    pal: { summer: [G_FRESH], spring: [["#46642e", "#7e9a52", "#c2c98e"]], autumn: [["#6a4a1a", "#b0702e", "#e0a856"]], winter: null } },
];

type MetaX = { tags: string[]; regions: string[]; settings: Setting[]; seasons: Season[]; size: V3; notes?: string };
const META: Record<string, MetaX> = {
  tree_oak_broad: { tags: ["deciduous", "broadleaf", "park", "countryside", "hero", "autumn"], regions: ["western_europe", "north_america"], settings: ["rural", "suburban", "wild", "school"], seasons: ["spring", "summer", "autumn", "winter"], size: [10, 9.5, 10] },
  tree_maple_sugar: { tags: ["deciduous", "broadleaf", "autumn_colour", "street", "park"], regions: ["north_america"], settings: ["rural", "suburban", "urban", "school", "wild"], seasons: ["spring", "summer", "autumn", "winter"], size: [7, 10, 7] },
  tree_birch_silver: { tags: ["deciduous", "broadleaf", "white_bark", "forest_edge"], regions: ["western_europe", "northern_europe", "north_america"], settings: ["wild", "suburban", "rural"], seasons: ["spring", "summer", "autumn", "winter"], size: [4.5, 9.5, 4.5] },
  tree_spruce: { tags: ["conifer", "evergreen", "forest", "mountain", "christmas"], regions: ["northern_europe", "north_america", "global"], settings: ["wild", "mountain", "rural", "arctic"], seasons: ["spring", "summer", "autumn", "winter"], size: [5.8, 11.5, 5.8] },
  tree_pine_scots: { tags: ["conifer", "evergreen", "forest", "heath", "flat_top"], regions: ["northern_europe", "western_europe"], settings: ["wild", "mountain", "rural"], seasons: ["spring", "summer", "autumn", "winter"], size: [9.5, 13.6, 9.5] },
  tree_willow_weeping: { tags: ["deciduous", "weeping", "water_edge", "park", "pond"], regions: ["western_europe", "east_asia", "north_america"], settings: ["rural", "suburban", "wild"], seasons: ["spring", "summer", "autumn", "winter"], size: [9, 7, 9] },
  tree_palm_coconut: { tags: ["palm", "tropical", "beach", "evergreen"], regions: ["tropical", "caribbean", "pacific", "south_asia"], settings: ["coastal", "wild", "rural"], seasons: ["spring", "summer", "autumn", "winter"], size: [7.5, 9, 7.5] },
  tree_poplar_lombardy: { tags: ["deciduous", "columnar", "windbreak", "avenue", "farm"], regions: ["western_europe", "mediterranean"], settings: ["rural", "suburban"], seasons: ["spring", "summer", "autumn", "winter"], size: [4.8, 14.5, 4.8] },
  tree_cypress_italian: { tags: ["conifer", "evergreen", "columnar", "mediterranean", "cemetery", "villa"], regions: ["mediterranean"], settings: ["rural", "palace", "suburban"], seasons: ["spring", "summer", "autumn", "winter"], size: [1.8, 11.5, 1.8] },
  tree_apple: { tags: ["deciduous", "fruit", "orchard", "garden", "blossom"], regions: ["western_europe", "north_america", "global"], settings: ["rural", "suburban"], seasons: ["spring", "summer", "autumn", "winter"], size: [5, 4.8, 5] },
  tree_cherry_blossom: { tags: ["deciduous", "blossom", "ornamental", "park", "spring"], regions: ["east_asia", "global"], settings: ["suburban", "urban", "palace", "school"], seasons: ["spring", "summer", "autumn", "winter"], size: [7.5, 6, 7.5] },
  tree_acacia_savanna: { tags: ["savanna", "umbrella", "dry", "evergreen"], regions: ["africa"], settings: ["wild", "desert"], seasons: ["spring", "summer", "autumn", "winter"], size: [8.5, 7, 8.5] },
  tree_dead_bare: { tags: ["dead", "bare", "spooky", "snag", "winter"], regions: ["global"], settings: ["wild", "rural", "desert", "mountain"], seasons: ["spring", "summer", "autumn", "winter"], size: [5.5, 7.5, 5.5] },
  tree_sapling_young: { tags: ["young", "sapling", "staked", "garden", "street"], regions: ["global"], settings: ["suburban", "urban", "school", "rural"], seasons: ["spring", "summer", "autumn", "winter"], size: [1.3, 2.8, 1.3] },
};

export const TREE_ENTRIES: MeshEntry[] = SPECIES.map((sp) => {
  const m = META[sp.id];
  return {
    kind: "mesh", id: sp.id, category: "tree", name: sp.name, tags: ["tree", ...m.tags], periods: ["timeless"], regions: m.regions, settings: m.settings, seasons: m.seasons,
    size: m.size, materials: [sp.bark, ...(sp.stake ? ["mat_wood_weathered"] : [])], anchors: [{ id: "base", kind: "look", pos: [0, 1.2, 0] }], source: "original", prototype: true,
    notes: `procedural ${sp.form} tree; params: seed (individual), season, lod, params.age (0.3-1.6 size), height ${sp.h[0]}-${sp.h[1]} m`,
    build: (ctx) => buildTree(sp, ctx),
  };
});
register(...TREE_ENTRIES);
