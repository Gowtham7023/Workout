// Phase 11D TERRAIN prototypes (category "terrain", ids ter_*). Each is a recipe for the heightfield builder:
// relief (elevation functions) x surface rule (splat weights from slope / height / curvature / noise) x layers.
// params understood by every terrain: size [w,d], skirt, rim, backdrop, spacing, paths [{pts,width,layer,sink}],
// pads [{x,z,w,d,yaw,layer,flatten}], layers (override the 4 layer material ids), heightK (scales the relief).
import { register } from "../core/registry";
import type { BuildCtx, MeshEntry, Setting, Season } from "../core/types";
import { buildTerrain, over, TerrainSpec, RuleCtx } from "./terrain";
import type { Layer } from "./blend";
import * as R from "./relief";
import { fbm2, noise2 } from "../core/rand";

type Recipe = (seed: number, size: [number, number], P: Record<string, unknown>) => Omit<TerrainSpec, "size">;
const sm = R.smooth;
const cells = (x: number, z: number, sc: number, seed: number) => {
  // jittered-grid Voronoi: returns [id hash 0..1, distance to border (m), cell u-rotation]
  const gx = Math.floor(x / sc), gz = Math.floor(z / sc); let d1 = 1e9, d2 = 1e9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = gx + i, cz = gz + j, px = (cx + 0.15 + 0.7 * noise2(cx * 7.31, cz * 3.17, seed)) * sc, pz = (cz + 0.15 + 0.7 * noise2(cx * 2.71, cz * 9.13, seed + 1)) * sc;
    const dd = Math.hypot(x - px, z - pz);
    if (dd < d1) { d2 = d1; d1 = dd; id = noise2(cx * 13.7 + 0.5, cz * 5.3 + 0.5, seed + 2); } else if (dd < d2) d2 = dd;
  }
  return [id, (d2 - d1) / 2] as const;
};

const L = (id: string, o: Partial<Layer> = {}): Layer => ({ id, ...o });

const RECIPES: Record<string, Recipe> = {
  meadow: (seed) => ({
    height: R.sum(R.plains(seed, 1.1, 55), R.hummocks(seed, 0.12, 5), R.micro(seed, 0.05)),
    layers: [L("mat_grass_meadow", { name: "grass", tint: [1.3, 1.12, 0.78] }), L("mat_grass_dry", { name: "dry_grass", scale: 1.3, hb: 0.05 }), L("mat_soil", { name: "soil", hb: -0.05 }), L("mat_grass_lawn", { name: "lush_grass", tint: [1.05, 1.0, 0.8] })],
    rule: (c: RuleCtx) => {
      const w = [1, 0, 0, 0];
      over(w, 3, sm(0.04, 0.16, c.curv) * 0.8 + sm(0.52, 0.73, c.n(30, 3)) * 0.5);
      over(w, 1, sm(0.53, 0.75, c.n(20, 1)) * 0.85);
      over(w, 2, sm(0.64, 0.86, c.n(5, 2)) * 0.9 + sm(18, 28, c.slope));
      return w;
    },
    tint: { amount: 0.12 },
  }),
  kentucky: (seed, size) => ({
    // valley floor (campus, river flats) with rolling wooded hills rising beyond ~30 m
    height: R.sum(R.valley(seed, Math.min(size[0], size[1]) * 0.2, 16, 55, 0.15), R.rolling(seed, 2.2, 45), R.hummocks(seed, 0.1, 6), R.micro(seed, 0.05)),
    layers: [L("mat_grass_lawn", { name: "grass", tint: [1.28, 1.1, 0.78] }), L("mat_grass_meadow", { name: "meadow", scale: 1.2, tint: [1.4, 1.2, 0.8] }), L("mat_soil", { name: "dirt", tint: "#d8c8b0", hb: -0.04 }), L("mat_rock_granite", { name: "rock", proj: "tri", hb: 0.1 })],
    rule: (c) => {
      const w = [1, 0, 0, 0];
      over(w, 1, sm(1.5, 6, c.h) * 0.8 + sm(0.54, 0.76, c.n(24, 1)) * 0.5);
      over(w, 2, sm(0.65, 0.86, c.n(7, 2)) * 0.95 + sm(-0.06, -0.16, c.curv) * 0.3 * sm(0.44, 0.66, c.n(4, 5)));
      over(w, 3, sm(24, 34, c.slope) + sm(0.74, 0.96, c.n(9, 3)) * sm(2, 5, c.h));
      return w;
    },
    tint: { amount: 0.12 },
  }),
  forest: (seed) => ({
    height: R.sum(R.plains(seed, 1.4, 40), R.hummocks(seed, 0.3, 3.5), R.micro(seed, 0.06)),
    layers: [L("mat_forest_floor", { name: "forest_floor", tint: [1.75, 1.6, 1.4], scale: 1.3 }), L("mat_moss", { name: "moss", scale: 1.4, hb: 0.05, tint: [1.45, 1.3, 0.9] }), L("mat_soil", { name: "soil", tint: [1.2, 1.1, 0.95] }), L("mat_grass_meadow", { name: "grass", tint: [1.2, 1.08, 0.78] })],
    rule: (c) => {
      const w = [1, 0, 0, 0];
      over(w, 3, sm(0.62, 0.84, c.n(18, 4)) * 0.85);
      over(w, 1, sm(0.52, 0.73, c.n(6, 1)) * 0.8 + sm(0.05, 0.2, -c.curv) * 0.4);
      over(w, 2, sm(0.1, 0.3, c.curv) * 0.7 + sm(0.65, 0.87, c.n(3, 2)) * 0.6);
      return w;
    },
    tint: { amount: 0.08, warm: "#f4e2c4", cool: "#d8e2d0", cavity: 0.9 },
    blend: { macro: 0.18, sat: 0.36, contrast: 1.2 },
  }),
  dunes: (seed) => ({
    height: R.sum(R.dunes(seed, 3.2, 24, 0.4), R.micro(seed, 0.03)),
    layers: [L("mat_sand_desert", { name: "sand" }), L("mat_sand", { name: "pale_sand", tint: "#f4e6d0", scale: 1.3 }), L("mat_rock_red", { name: "rock", proj: "tri", hb: 0.15 }), L("mat_gravel", { name: "desert_pavement", tint: "#e6b890", scale: 0.8 })],
    rule: (c) => {
      const w = [1, 0, 0, 0];
      over(w, 1, sm(-0.02, -0.12, c.curv) * 0.85 + sm(0.57, 0.79, c.n(35, 1)) * 0.3);   // crests pale (wind-scoured)
      over(w, 3, sm(0.08, 0.2, c.curv) * sm(0.42, 0.64, c.n(10, 2)) * 0.8);                // gravel in troughs
      over(w, 2, sm(0.76, 0.98, c.n(30, 3)) * sm(0.5, 0.0, c.h) * 1.0);                     // rare outcrops in the hollows
      return w;
    },
    tint: { amount: 0.08, warm: "#ffe8c8", cool: "#f0dcd0", cavity: 0.3 },
    blend: { noise: 0.25, macro: 0.1 },
  }),
  beach: (seed) => {
    const [ox] = [seed % 97];
    const shore = (x: number) => 6 + (fbm2(x / 30 + ox, 0.3, 3, seed) - 0.5) * 10;
    return {
      // land at -z (grass dunes), dry sand, wet sand at the waterline (y ~ 0 at z ~ shore), seabed at +z
      height: (x, z) => {
        const s = shore(x), back = sm(-4, -26, z - s);
        return -0.045 * (z - s) - 0.25 * sm(0, 25, z - s) + back * (1.6 + 1.6 * fbm2(x / 18 + ox, z / 18, 4, seed + 4)) + R.micro(seed, 0.03)(x, z) + 0.06 * Math.sin((z - s) * 2.1 + noise2(x / 6, z / 6, seed) * 3) * sm(-6, 2, z - s) * sm(12, 2, z - s);
      },
      centre: false,
      layers: [L("mat_sand", { name: "sand", tint: [0.92, 0.9, 0.86] }), L("mat_sand", { name: "wet_sand", tint: "#9e9a90", scale: 0.9, nrm: 0.5, hb: -0.05 }), L("mat_grass_dry", { name: "dune_grass", tint: "#d6d8b0", hb: 0.08 }), L("mat_gravel", { name: "shingle", tint: "#c8c0b0", scale: 0.6, hb: 0.05 })],
      rule: (c) => {
        const w = [1, 0, 0, 0];
        over(w, 2, sm(1.0, 1.9, c.h + (c.n(8, 2) - 0.5) * 1.2) * 0.95);
        over(w, 1, sm(0.35, 0.05, c.h + (c.n(5, 1) - 0.5) * 0.25));
        over(w, 3, sm(0.15, -0.1, c.h) * sm(0.52, 0.73, c.n(6, 3)) * 0.8 + sm(-0.05, 0.1, c.h) * sm(0.25, 0.05, c.h) * sm(0.55, 0.77, c.n(4, 4)) * 0.8);
        return w;
      },
      tint: { amount: 0.06, cavity: 0.3 },
      blend: { noise: 0.28 },
    };
  },
  snow: (seed) => ({
    height: R.sum(R.rolling(seed, 3.5, 50), R.dunes(seed + 5, 0.6, 14, 1.1), R.mountains(seed, 30, 120, 60, 150), R.micro(seed, 0.03)),
    layers: [L("mat_snow", { name: "snow" }), L("mat_snow", { name: "blue_snow", tint: "#c6d2e6", scale: 1.6 }), L("mat_rock_granite", { name: "rock", proj: "tri", hb: 0.12, tint: "#d0d0d4" }), L("mat_grass_dry", { name: "dry_grass", tint: "#c8b898" })],
    rule: (c) => {
      const w = [1, 0, 0, 0];
      over(w, 1, sm(0.03, 0.15, c.curv) * 0.7 + sm(0.57, 0.79, c.n(16, 1)) * 0.35);
      over(w, 3, sm(-0.05, -0.18, c.curv) * sm(0.53, 0.75, c.n(9, 2)) * 0.9);
      over(w, 2, sm(28, 40, c.slope) + sm(0.77, 0.98, c.n(12, 3)) * 0.8);
      return w;
    },
    tint: { amount: 0.06, warm: "#fff4ea", cool: "#d8e2f4", cavity: 0.5 },
    blend: { hk: 0.15, noise: 0.3 },
  }),
  farmland: (seed) => ({
    height: R.sum(R.rolling(seed, 2.5, 80, 0.5), R.micro(seed, 0.04)),
    layers: [L("mat_grass_meadow", { name: "grass", tint: [1.3, 1.12, 0.78] }), L("mat_farmland_rows", { name: "ploughed", tint: [1.7, 1.5, 1.3] }), L("mat_grass_dry", { name: "stubble", tint: "#f0e0b0", scale: 1.2 }), L("mat_grass_lawn", { name: "pasture", tint: [1.1, 1.08, 0.8] })],
    rule: (c) => {
      const [id, edge] = cells(c.x, c.z, 34, 0);
      const w = [0, 0, 0, 0];
      w[id < 0.4 ? 1 : id < 0.65 ? 2 : id < 0.85 ? 3 : 0] = 1;
      over(w, 0, sm(1.6 + 1.4 * c.n(25, 6), 0.9, edge + (c.n(3, 1) - 0.5) * 1.4));   // grass margins / hedgerow strips between fields
      return w;
    },
    tint: { amount: 0.1, cavity: 0.4 },
    blend: { noise: 0.22, band: 0.12, sat: 0.4 },
  }),
  upland: (seed) => ({
    height: R.sum(R.mountains(seed, 9, 70), R.escarp(seed, 6, 1.6, 0.5, -18, 12), R.hummocks(seed, 0.2, 5), R.micro(seed, 0.06)),
    layers: [L("mat_grass_meadow", { name: "grass", tint: [1.35, 1.15, 0.8] }), L("mat_rock_granite", { name: "rock", proj: "tri", hb: 0.14 }), L("mat_gravel", { name: "scree", scale: 1.4, tint: "#d8d4cc" }), L("mat_moss", { name: "heath", tint: "#d8c8a8", scale: 1.5 })],
    rule: (c) => {
      const w = [1, 0, 0, 0];
      over(w, 3, sm(0.54, 0.76, c.n(14, 1)) * 0.7);
      over(w, 2, sm(16, 26, c.slope) * 0.85 * sm(0.37, 0.59, c.n(5, 2)) + sm(0.12, 0.3, c.curv) * sm(12, 20, c.slope) * 0.8);
      over(w, 1, sm(27, 36, c.slope) + sm(0.72, 0.94, c.n(10, 3)) * 0.9);
      return w;
    },
    tint: { amount: 0.1, warm: "#f6e8c8", cool: "#d8e0e8" },
  }),
  mud: (seed) => ({
    height: R.sum(R.plains(seed, 0.6, 30), R.hummocks(seed, 0.22, 3), (x, z) => -0.25 * sm(0.62, 0.78, fbm2(x / 7 + 3.3, z / 7, 3, seed + 40)), R.micro(seed, 0.04)),
    layers: [L("mat_mud", { name: "mud", tint: [1.9, 1.75, 1.55] }), L("mat_mud", { name: "wet_mud", tint: [1.25, 1.22, 1.22], nrm: 0.4, hb: -0.06 }), L("mat_soil", { name: "soil", hb: 0.04 }), L("mat_grass_meadow", { name: "grass", tint: [1.15, 1.05, 0.75], hb: 0.1 })],
    rule: (c) => {
      const w = [1, 0, 0, 0];
      over(w, 3, sm(0.52, 0.73, c.n(12, 3)) * sm(-0.1, 0.0, c.h) * 0.9);
      over(w, 2, sm(0.55, 0.77, c.n(5, 2)) * 0.6);
      over(w, 1, sm(-0.08, -0.2, c.h) * 0.95 + sm(0.1, 0.3, c.curv) * 0.4);
      return w;
    },
    tint: { amount: 0.06, cavity: 0.8 },
    blend: { sat: 0.36 },
  }),
  mountain_valley: (seed, size) => ({
    height: R.sum(R.valley(seed, size[0] * 0.08, 30, size[0] * 0.18, 0.2), R.mountains(seed, 120, 220, size[0] * 0.16, size[0] * 0.45), R.rolling(seed, 3, 60), R.micro(seed, 0.06)),
    layers: [L("mat_grass_meadow", { name: "grass", tint: [1.35, 1.15, 0.8] }), L("mat_rock_granite", { name: "rock", proj: "tri", hb: 0.12, scale: 3 }), L("mat_snow", { name: "snow", scale: 4, hb: 0.06 }), L("mat_forest_floor", { name: "scrub", tint: "#a8b890", scale: 3 })],
    rule: (c) => {
      const w = [1, 0, 0, 0];
      over(w, 3, sm(8, 25, c.h) * sm(0.42, 0.64, c.n(40, 1)) * 0.8);
      over(w, 1, sm(26, 38, c.slope) + sm(45, 70, c.h) * 0.6);
      over(w, 2, sm(70, 95, c.h + (c.n(30, 2) - 0.5) * 30) * sm(48, 30, c.slope));
      return w;
    },
    skirt: 0,
    tint: { amount: 0.12, cavity: 0.2 },
    blend: { macroScale: 70, far: [60, 400] },
  }),
};

type Def = { id: string; recipe: string; name: string; tags: string[]; settings: Setting[]; seasons?: Season[]; regions?: string[]; size: [number, number]; h: number; mats: string[]; notes?: string };
const DEFS: Def[] = [
  { id: "ter_meadow_plains", recipe: "meadow", name: "Meadow plains (grass, dry patches, bare soil, lush hollows)", tags: ["grass", "meadow", "plains", "flat", "park"], settings: ["rural", "wild", "suburban"], seasons: ["spring", "summer"], size: [120, 120], h: 2.4, mats: ["mat_grass_meadow", "mat_grass_dry", "mat_soil", "mat_grass_lawn"] },
  { id: "ter_rolling_valley_ky", recipe: "kentucky", name: "Rolling hills around a valley floor (Kentucky campus)", tags: ["grass", "hills", "valley", "rolling", "school", "campus"], settings: ["rural", "school", "suburban"], seasons: ["spring", "summer", "autumn"], regions: ["north_america"], size: [160, 160], h: 15, mats: ["mat_grass_lawn", "mat_grass_meadow", "mat_soil", "mat_rock_granite"] },
  { id: "ter_forest_floor", recipe: "forest", name: "Forest floor (leaf litter, moss, soil, sunny grass gaps)", tags: ["forest", "woodland", "leaf_litter", "moss"], settings: ["wild", "rural"], seasons: ["summer", "autumn"], size: [100, 100], h: 3.2, mats: ["mat_forest_floor", "mat_moss", "mat_soil", "mat_grass_meadow"] },
  { id: "ter_desert_dunes", recipe: "dunes", name: "Desert dunes (slip faces, pale crests, gravel troughs, outcrops)", tags: ["desert", "dunes", "sand"], settings: ["desert", "wild"], regions: ["middle_east", "north_africa", "global"], size: [140, 140], h: 5.2, mats: ["mat_sand_desert", "mat_sand", "mat_rock_red", "mat_gravel"] },
  { id: "ter_beach_coast", recipe: "beach", name: "Beach (grass dunes, dry sand, wet sand edge, shingle, seabed)", tags: ["beach", "coast", "sand", "shore"], settings: ["coastal"], seasons: ["summer"], size: [100, 100], h: 9, mats: ["mat_sand", "mat_grass_dry", "mat_gravel"], notes: "waterline y=0 near z~6 (meanders); seabed slopes to -2.8 m at +z; land rises to ~+4 m at -z. Pair with a water body at y=0." },
  { id: "ter_snow_field", recipe: "snow", name: "Snow field (drifts, blue hollows, rock outcrops, exposed grass)", tags: ["snow", "winter", "drifts"], settings: ["arctic", "mountain", "wild"], seasons: ["winter"], size: [140, 140], h: 10.6, mats: ["mat_snow", "mat_rock_granite", "mat_grass_dry"] },
  { id: "ter_farmland_patchwork", recipe: "farmland", name: "Farmland patchwork (ploughed, stubble, pasture fields, grass margins)", tags: ["farm", "fields", "farmland", "patchwork"], settings: ["rural"], seasons: ["spring", "summer", "autumn"], size: [160, 160], h: 3, mats: ["mat_grass_meadow", "mat_farmland_rows", "mat_grass_dry", "mat_grass_lawn"] },
  { id: "ter_rocky_upland", recipe: "upland", name: "Rocky upland (escarpment, scree, heath, outcrops)", tags: ["rocky", "upland", "cliff", "hills", "moor"], settings: ["mountain", "wild", "rural"], size: [140, 140], h: 15, mats: ["mat_grass_meadow", "mat_rock_granite", "mat_gravel", "mat_moss"] },
  { id: "ter_muddy_ground", recipe: "mud", name: "Muddy ground (wet hollows, soil, grass tufts)", tags: ["mud", "wet", "swamp", "farmyard"], settings: ["rural", "wild", "military"], seasons: ["spring", "autumn"], size: [80, 80], h: 1.8, mats: ["mat_mud", "mat_soil", "mat_grass_meadow"] },
  { id: "ter_mountain_valley", recipe: "mountain_valley", name: "Mountain valley backdrop (grass floor, rock slopes, snow caps)", tags: ["mountain", "valley", "backdrop", "alpine", "snow"], settings: ["mountain", "wild", "rural"], size: [700, 700], h: 150, mats: ["mat_grass_meadow", "mat_rock_granite", "mat_snow", "mat_forest_floor"], notes: "large terrain meant for wide / establishing shots; use params.backdrop for a far-only version" },
];

for (const D of DEFS) {
  const e: MeshEntry = {
    kind: "mesh", id: D.id, category: "terrain", name: D.name, tags: ["terrain", ...D.tags], periods: ["timeless"], regions: D.regions ?? ["global"], settings: D.settings, seasons: D.seasons,
    size: [D.size[0], D.h, D.size[1]], materials: D.mats, anchors: [], source: "original", prototype: true, notes: D.notes,
    build: (ctx: BuildCtx) => {
      const P = (ctx.params ?? {}) as Record<string, unknown>;
      const size = (P.size as [number, number] | undefined) ?? D.size;
      const spec = RECIPES[D.recipe](ctx.seed, size, P);
      if (Array.isArray(P.layers)) spec.layers = spec.layers.map((l, i) => ((P.layers as string[])[i] ? { ...l, id: (P.layers as string[])[i] } : l));
      if (P.heightK !== undefined) { const f = spec.height, k = Number(P.heightK); spec.height = (x, z) => f(x, z) * k; }
      spec.blend = { sat: 0.46, gain: 1.15, contrast: 1.6, macro: 0.24, ...spec.blend };
      spec.tint = { amount: 0.16, ...spec.tint };
      return buildTerrain({ ...spec, size }, ctx);
    },
  };
  register(e);
}
export const TERRAIN_IDS = DEFS.map((d) => d.id);
