// Water configurations (category "water", ids wat_*). Each is a reusable, parameterised water body built from the
// shared stylised shader (shader.ts) and shape toolkit (shapes.ts). Local frame: water surface at y = 0, metres.
// Common params: ground (from the assembler), seed via ctx.seed, lod. Per-body params are listed in each entry's notes.
// Every body exports its shore function through WATER_SHORE so terrain / locations can carve a matching bed
// (shapes.ts carve()), see docs/agents/water_atmos.md.
import * as THREE from "three";
import { register } from "../core/registry";
import type { BuildCtx, MeshEntry, V3 } from "../core/types";
import { M, G, blobGeo } from "../core/geom";
import { rng, seedOf } from "../core/rand";
import { HEADLESS } from "../core/tex";
import { mat } from "../materials/library";
import { waterMaterial, WaterLook, WaterPalette } from "./shader";
import { blobOutline, polySD, sampleLine, lineQuery, riverSD, shoreZ, gridSurface, ribbonSurface, bakeGround, ShoreFn, Ground, Line } from "./shapes";
import { sprayCards } from "../atmos/mist";

// ---------------- palettes (on-screen targets; V3 river values are the reference for the day / golden pair) ----------------
const GOLD: WaterPalette = { shallow: "#557489", mid: "#33598c", deep: "#1e3a6e", far: "#d4a48e", crest: "#e3ae90", trough: "#16294f", glint: "#ffe2b0", foam: "#f4dcc6" };
const g = (o: Partial<WaterPalette>): WaterPalette => ({ ...GOLD, ...o });
export const PAL = {
  river: { day: { shallow: "#46bdb0", mid: "#1d8db4", deep: "#155896", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", foam: "#eef7f4" }, golden: g({}) },
  lake: { day: { shallow: "#5aa89a", mid: "#2e84a0", deep: "#1f5f8a", far: "#3a74a6", crest: "#8fd8e0", trough: "#174d78", glint: "#ffffff", foam: "#eaf3ee" }, golden: g({ shallow: "#5a7480" }) },
  ocean: { day: { shallow: "#52d2c4", mid: "#1fa2c6", deep: "#1462aa", far: "#2a6fb8", crest: "#93e8f0", trough: "#0f4f8e", glint: "#ffffff", foam: "#f4faf8" }, golden: g({ shallow: "#6a8a94", mid: "#3a6696" }) },
  stream: { day: { shallow: "#86c4b0", mid: "#3c9aaa", deep: "#26728f", far: "#3a7aa6", crest: "#a4e6ea", trough: "#1d5c7c", glint: "#ffffff", foam: "#f0f8f4" }, golden: g({ shallow: "#7a8a88", mid: "#456a8c" }) },
  fall: { day: { shallow: "#d6f1f0", mid: "#57b6c6", deep: "#2a7ea0", far: "#3a7aa6", crest: "#bdeef0", trough: "#2a7ea0", glint: "#ffffff", foam: "#f5fbfa" }, golden: g({ shallow: "#f0d2bc", mid: "#7a8aa0", foam: "#f8e2cc" }) },
  swamp: { day: { shallow: "#6d6b40", mid: "#4b5434", deep: "#2f3a27", far: "#6b7660", crest: "#8e9064", trough: "#283020", glint: "#e0e0b8", foam: "#5e5a36", scum: "#7c8c4a" },
    golden: { shallow: "#6a5a3c", mid: "#4a4432", deep: "#2c2a22", far: "#a88a72", crest: "#a08a66", trough: "#241f1a", glint: "#ffdcaa", foam: "#5a4a32", scum: "#7a7a36" } },
  puddle: { day: { shallow: "#8696ad", mid: "#71829c", deep: "#5d6e88", far: "#a8bdd4", crest: "#b6c4d4", trough: "#2e343e", glint: "#ffffff", foam: "#45484e" },
    golden: { shallow: "#9a8288", mid: "#7e6c7c", deep: "#5e5468", far: "#e6b496", crest: "#e2bba0", trough: "#2a2632", glint: "#ffe6c0", foam: "#3a3438" } },
} satisfies Record<string, { day: WaterPalette; golden: WaterPalette }>;

/** shore functions per entry (local frame) for carving terrain: WATER_SHORE[id](params, seed) */
export const WATER_SHORE: Record<string, (p: Record<string, unknown>, seed: number) => { sd: ShoreFn; depth: number; under: number; land: number }> = {};

const P = <T,>(ctx: BuildCtx, k: string, d: T): T => (ctx.params?.[k] as T) ?? d;
const rockMat = () => mat("mat_rock_granite");
const bedTex = (id: string) => (HEADLESS() ? null : ((mat(id) as THREE.MeshLambertMaterial).map ?? null));
const surface = (geo: THREE.BufferGeometry, look: WaterLook) => {
  const m = M(geo, waterMaterial(look)); m.castShadow = false; m.receiveShadow = true; m.userData.keep = true; m.name = "water";
  return m;
};
/** wire the lazy ground bake + extra animated parts into one update; mark everything live */
const live = (root: THREE.Object3D, surfaces: THREE.Mesh[], ground: Ground | undefined, extra: ((t: number) => void)[] = []) => {
  let baked = false;
  root.userData.keep = true;
  root.userData.update = (t: number) => {
    if (!baked) { baked = true; for (const s of surfaces) bakeGround(s, ground); }
    for (const f of extra) f(t);
  };
  return root;
};
/** a seeded rock (granite blob) sitting with its base around y = base */
const rock = (r: () => number, x: number, z: number, s: number, base = 0, flat = 0.6) => {
  const geo = blobGeo(s, 1, 0.32, r, [1 + r() * 0.3, flat + r() * 0.2, 1], true);
  return M(geo, rockMat(), [x, base + s * flat * 0.25, z], [0, r() * 6.28, 0]);
};
const rimRocks = (r: () => number, sd: ShoreFn, n: number, area: [number, number, number, number], size: [number, number]) => {
  const out: THREE.Mesh[] = []; let tries = 0;
  while (out.length < n && tries++ < n * 60) {
    const x = area[0] + (area[2] - area[0]) * r(), z = area[1] + (area[3] - area[1]) * r(), d = sd(x, z);
    if (d > -0.6 && d < 0.35) out.push(rock(r, x, z, size[0] + (size[1] - size[0]) * r(), -0.05));
  }
  return out;
};
const meta = { source: "original" as const, prototype: true, periods: ["timeless" as const], regions: ["global"] };

// ---------------- wat_river ----------------
const DEF_RIVER: V3[] = [[-5, 0, 22], [2, 0, 8], [-3, 0, -6], [5, 0, -22], [1, 0, -40]];
const riverLine = (p: Record<string, unknown>) => sampleLine((p.path as V3[]) ?? DEF_RIVER, 0.6);
WATER_SHORE.wat_river = (p) => ({ sd: riverSD(riverLine(p), Number(p.width ?? 6)), depth: Number(p.depth ?? 1.6), under: 1.1, land: 0.3 });
register<MeshEntry>({
  kind: "mesh", id: "wat_river", category: "water", name: "River (flowing, banks foam, along a path)", ...meta,
  tags: ["river", "flowing", "fresh_water", "path", "foam", "animated"], settings: ["rural", "wild", "suburban", "mountain"], seasons: ["spring", "summer", "autumn"],
  size: [18, 0, 65],
  notes: "params: path V3[] (local xz centre line, flows from first to last point), width (6), depth (1.6), speed (0.8 m/s), over (1.2 m overhang into carved banks). Carve terrain with WATER_SHORE.wat_river.",
  build: (ctx) => {
    const p = ctx.params ?? {}, ln = riverLine(p), w = P(ctx, "width", 6), depth = P(ctx, "depth", 1.6), sp = P(ctx, "speed", 0.8);
    const geo = ribbonSurface(ln, w, depth, 1.1, P(ctx, "over", 1.2), ctx.lod === 2 ? 8 : 16, (s, side) => {
      const k = Math.abs(side) / (w / 2);                                            // faster centre, foam streaks near banks
      return [Math.max(0, (k - 0.72) * 2.2) * 0.8, 0.15 + 0.25 * Math.sin(s * 0.21)];
    });
    const look: WaterLook = { ...PAL.river, depthK: 0.9, flow: [sp, 0], swirl: 0.25, streaks: 0.85, foamW: 0.9, lap: 1.6, skyRefl: 0.35 };
    const s = surface(geo, look);
    return live(G(s), [s], ctx.params?.ground as Ground);
  },
});

// ---------------- wat_lake (calm lake / pond) ----------------
const lakeOutline = (p: Record<string, unknown>, seed: number) => blobOutline(seed, Number(p.rx ?? 11), Number(p.rz ?? 8), Number(p.irregular ?? 0.22));
WATER_SHORE.wat_lake = (p, seed) => ({ sd: polySD(lakeOutline(p, seed)), depth: Number(p.depth ?? 2.2), under: 2.2, land: 0.22 });
register<MeshEntry>({
  kind: "mesh", id: "wat_lake", category: "water", name: "Calm lake / pond with shoreline", ...meta,
  tags: ["lake", "pond", "calm", "fresh_water", "shoreline", "animated"], settings: ["rural", "wild", "suburban", "mountain", "school"], seasons: ["spring", "summer", "autumn"],
  size: [26, 0, 20], materials: ["mat_rock_granite"],
  notes: "params: rx (11), rz (8) half extents, irregular (0.22), depth (2.2), rocks (6 rim rocks), over (1.5). Wind drifts the ripples; seed changes the outline.",
  build: (ctx) => {
    const p = ctx.params ?? {}, rx = P(ctx, "rx", 11), rz = P(ctx, "rz", 8), sd = polySD(lakeOutline(p, ctx.seed)), r = rng(seedOf(ctx.seed, "lake"));
    const geo = gridSurface(-rx * 1.5, -rz * 1.5, rx * 1.5, rz * 1.5, ctx.lod === 2 ? 1.2 : 0.5, sd, P(ctx, "depth", 2.2), 2.2, P(ctx, "over", 1.5));
    const look: WaterLook = { ...PAL.lake, depthK: 1.8, flow: [0.05, 0.03], swirl: 0.7, foamW: 0.55, foamK: 0.85, lap: 0.9, marks: [0.8, 0.8, 1], skyRefl: 0.45 };
    const s = surface(geo, look), root = G(s, ...rimRocks(r, sd, P(ctx, "rocks", 6), [-rx * 1.4, -rz * 1.4, rx * 1.4, rz * 1.4], [0.25, 0.55]));
    return live(root, [s], ctx.params?.ground as Ground);
  },
});

// ---------------- wat_ocean_shore ----------------
WATER_SHORE.wat_ocean_shore = (p, seed) => { const zs = shoreZ(seed, Number(p.wobble ?? 1.6)); return { sd: (x, z) => zs(x) - z, depth: Number(p.depth ?? 8), under: 18, land: 0.07 }; };
register<MeshEntry>({
  kind: "mesh", id: "wat_ocean_shore", category: "water", name: "Ocean shore (swell, breaking surf lines, foam)", ...meta,
  tags: ["ocean", "sea", "beach", "surf", "waves", "salt_water", "animated"], settings: ["coastal"], seasons: ["spring", "summer", "autumn", "winter"],
  size: [120, 0, 92],
  notes: "params: width (120 along the shore = local x), reach (90 m of water toward -z), depth (8), wobble (1.6 m shoreline curve), swell (0.18 m), surf [zone 14 m, wavelength 7 m, speed 1.6 m/s]. Shore at z ~ 0, land toward +z; skirt (default on when placed with a ground function) continues the sea to the horizon.",
  build: (ctx) => {
    const p = ctx.params ?? {}, W = P(ctx, "width", 120), D = P(ctx, "reach", 90), zs = shoreZ(ctx.seed, P(ctx, "wobble", 1.6)), sd: ShoreFn = (x, z) => zs(x) - z;
    const near = gridSurface(-W / 2, -24, W / 2, 2, ctx.lod === 2 ? 1.2 : 0.45, sd, P(ctx, "depth", 8), 18, 1.5);
    const far = gridSurface(-W / 2, -D, W / 2, -24, ctx.lod === 2 ? 6 : 3, sd, P(ctx, "depth", 8), 18, 1.5);
    const surf = (p.surf as number[]) ?? [14, 7, 1.6];
    const look: WaterLook = { ...PAL.ocean, depthK: 2.6, flow: [0.04, 0.18], swirl: 0.8, foamW: 1.4, lap: 1.1, surf: [surf[0], surf[1], surf[2], 0.5], wave: [P(ctx, "swell", 0.18), 9, 1.6], skyRefl: 0.5, markScale: 1.3 };
    const s1 = surface(near, look), s2 = surface(far, look);
    s2.material = s1.material;
    const root = G(s1, s2);
    if ((p.skirt as boolean | undefined) ?? !!p.ground) {                     // horizon skirt (keeps the surface to the fog)
      const sk = surface(gridSurface(-700, -900, 700, -D, 140, () => 400, 30, 18, 0), look); sk.material = s1.material; sk.userData.skirt = true; root.add(sk);
    }
    return live(root, [s1, s2], ctx.params?.ground as Ground);
  },
});

// ---------------- wat_stream (creek with rocks and rapids) ----------------
const DEF_STREAM: V3[] = [[-2, 0, 14], [1.5, 0, 6], [-1, 0, -2], [2, 0, -10], [0, 0, -20]];
const streamLine = (p: Record<string, unknown>) => sampleLine((p.path as V3[]) ?? DEF_STREAM, 0.35);
WATER_SHORE.wat_stream = (p) => ({ sd: riverSD(streamLine(p), Number(p.width ?? 2.4)), depth: Number(p.depth ?? 0.45), under: 0.45, land: 0.35 });
register<MeshEntry>({
  kind: "mesh", id: "wat_stream", category: "water", name: "Stream / creek with rocks and rapids", ...meta,
  tags: ["stream", "creek", "brook", "rapids", "rocks", "fresh_water", "animated"], settings: ["rural", "wild", "mountain"], seasons: ["spring", "summer", "autumn"],
  size: [8, 0.6, 35], materials: ["mat_rock_granite", "mat_gravel"],
  notes: "params: path V3[], width (2.4), depth (0.45), speed (1.3 m/s), rocks (9 in-stream + bank rocks). Clear shallow water shows a gravel bed; foam wakes trail downstream of each rock.",
  build: (ctx) => {
    const p = ctx.params ?? {}, ln = streamLine(p), w = P(ctx, "width", 2.4), r = rng(seedOf(ctx.seed, "stream")), nR = P(ctx, "rocks", 9);
    const rocks: { s: number; v: number; r: number }[] = [];
    for (let i = 0; i < nR; i++) rocks.push({ s: ln.L * (0.08 + 0.84 * r()), v: (r() - 0.5) * w * 0.8, r: 0.18 + r() * 0.22 });
    const geo = ribbonSurface(ln, w, P(ctx, "depth", 0.45), 0.45, 0.8, ctx.lod === 2 ? 6 : 12, (s, side) => {
      let fb = 0, tu = 0;
      for (const k of rocks) {                                                     // wake: long downstream, short upstream
        const ds = s - k.s, dv = side - k.v, e = Math.hypot(ds / (ds > 0 ? 3.2 : 0.8), dv / 0.9) / (k.r * 2.2);
        fb = Math.max(fb, Math.max(0, 1 - e) * 1.1); tu = Math.max(tu, Math.max(0, 1 - e * 0.5));
      }
      return [Math.min(1, fb + Math.max(0, Math.abs(side) / (w / 2) - 0.8) * 1.5), Math.min(1, tu + 0.25)];
    });
    const look: WaterLook = { ...PAL.stream, depthK: 0.35, flow: [P(ctx, "speed", 1.3), 0], swirl: 0.2, streaks: 1, foamW: 0.35, lap: 2.4, markScale: 0.55, bed: { tex: bedTex("mat_gravel"), tile: 2, k: 0.7 }, skyRefl: 0.3 };
    const s = surface(geo, look), root = G(s);
    for (const k of rocks) {                                                       // rock positions on the path
      const i = Math.min(ln.p.length - 1, Math.round((k.s / ln.L) * (ln.p.length - 1))), [px, pz] = ln.p[i], [tx, tz] = ln.t[i];
      root.add(rock(r, px - tz * k.v, pz + tx * k.v, k.r * 1.3, -0.22, 0.7));
    }
    root.add(...rimRocks(r, riverSD(ln, w), 10, [-6, -20, 6, 14], [0.2, 0.45]));
    return live(root, [s], ctx.params?.ground as Ground);
  },
});

// ---------------- wat_waterfall ----------------
WATER_SHORE.wat_waterfall = (p, seed) => ({ sd: polySD(blobOutline(seed, Number(p.pool ?? 4.5), Number(p.pool ?? 4.5) * 0.8, 0.15, 48, 0, Number(p.pool ?? 4.5) * 0.55)), depth: 1.6, under: 1.2, land: 0.3 });
register<MeshEntry>({
  kind: "mesh", id: "wat_waterfall", category: "water", name: "Waterfall (falling sheet, plunge pool foam, mist)", ...meta,
  tags: ["waterfall", "cascade", "plunge_pool", "mist", "cliff", "fresh_water", "animated"], settings: ["wild", "mountain", "rural"], seasons: ["spring", "summer", "autumn"],
  size: [12.5, 8.3, 12], materials: ["mat_rock_granite"],
  notes: "params: height (6), width (3.2), pool (4.5 m radius), cliff (true: builds a granite backing so it stands alone; false when a location provides the cliff), mist (true). Lip at (0, height, 0), falls toward +z.",
  build: (ctx) => {
    const p = ctx.params ?? {}, H = P(ctx, "height", 6), Wd = P(ctx, "width", 3.2), R = P(ctx, "pool", 4.5), r = rng(seedOf(ctx.seed, "fall"));
    const zc = R * 0.55, sd = polySD(blobOutline(ctx.seed, R, R * 0.8, 0.15, 48, 0, zc));
    const pool = surface(gridSurface(-R * 1.4, zc - R * 1.3, R * 1.4, zc + R * 1.3, 0.4, sd, 1.6, 1.2, 1, (x, z) => {
      const d = Math.hypot(x, z - 1.2); return [Math.max(0, 1 - d / 2.6) * 1.1, Math.max(0, 1 - d / 4)];
    }), { ...PAL.lake, depthK: 1.2, flow: [0.0, 0.25], swirl: 0.9, foamW: 0.6, lap: 2, streaks: 0.6, skyRefl: 0.35 });
    // falling sheet: top run on the lip, parabolic fall, slight spread
    const pos: number[] = [], uv: number[] = [], w: number[] = [], idx: number[] = [], AC = 10, v0 = 1.3, gA = 9.81, T = Math.sqrt((2 * H) / gA);
    const rows: [number, number, number][] = [];                                    // [z, y, along]
    for (let i = 0; i <= 4; i++) rows.push([-1.6 + i * 0.4, H, 0]);
    for (let i = 1; i <= 18; i++) { const t = (i / 18) * T; rows.push([v0 * t, H - 0.5 * gA * t * t, 0]); }
    for (let i = 1; i < rows.length; i++) rows[i][2] = rows[i - 1][2] + Math.hypot(rows[i][0] - rows[i - 1][0], rows[i][1] - rows[i - 1][1]);
    rows.forEach(([z, y, s], i) => {
      const k = Math.max(0, y < H ? (H - y) / H : 0), half = (Wd / 2) * (1 + 0.18 * k);
      for (let j = 0; j <= AC; j++) {
        const v = -half + (2 * half * j) / AC, wob = 0.06 * Math.sin(v * 3.1 + i * 0.7) * k;
        pos.push(v, y, z + wob); uv.push(s, v); w.push(0.6, half - Math.abs(v), Math.max(0, (k - 0.7) * 3.3), 0.6);
      }
    });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < AC; j++) { const a = i * (AC + 1) + j, b = a + 1, c = a + AC + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); sg.setAttribute("aW", new THREE.Float32BufferAttribute(w, 4)); sg.setIndex(idx); sg.computeVertexNormals();
    const sheet = surface(sg, { ...PAL.fall, fall: true, flow: [3, 0], foamK: 0.95, clipFlat: false, marks: [0, 0, 0.6] });
    const root = G(pool, sheet), extra: ((t: number) => void)[] = [];
    if (P(ctx, "cliff", true)) {                                                    // granite backing + side walls
      for (let i = 0; i < 9; i++) {
        const side = i % 3 === 0 ? 0 : i % 3 === 1 ? -1 : 1, x = side * (Wd / 2 + 1.4 + r() * 1.2), y = (Math.floor(i / 3) / 3) * H;
        const s = 1.6 + r() * 0.9, rk = M(blobGeo(s, 2, 0.28, r, [1.1, 1.0, 0.8], false), rockMat(), [x, y + s * 0.55, side === 0 ? -1.9 - s * 0.35 : -0.6 - r() * 0.6], [0, r() * 6.28, 0]);
        root.add(rk);
      }
      for (const sx of [-1, 1]) { const s = 1.2; root.add(M(blobGeo(s, 2, 0.25, r, [0.9, 0.7, 1.4], false), rockMat(), [sx * (Wd / 2 + 0.7), H - 0.25, -1.0], [0, r() * 6.28, 0])); }
      root.add(...rimRocks(r, sd, 12, [-R * 1.3, zc - R * 1.2, R * 1.3, zc + R * 1.2], [0.3, 0.75]));
    }
    if (P(ctx, "mist", true)) {
      const sp = sprayCards({ at: [0, 0.2, 1.3], radius: 1.6, count: 12, size: [1.8, 3.6], rise: 1.8, opacity: 0.5, seed: ctx.seed });
      root.add(sp.obj); extra.push(sp.update);
      const top = sprayCards({ at: [0, H - 0.6, 0.4], radius: 0.6, count: 4, size: [0.8, 1.4], rise: 0.4, opacity: 0.35, seed: ctx.seed + 1 });
      root.add(top.obj); extra.push(top.update);
    }
    return live(root, [pool], ctx.params?.ground as Ground, extra);
  },
});

// ---------------- wat_swamp ----------------
WATER_SHORE.wat_swamp = (p, seed) => ({ sd: polySD(blobOutline(seed, Number(p.rx ?? 12), Number(p.rz ?? 9), 0.35)), depth: 0.8, under: 1.5, land: 0.12 });
register<MeshEntry>({
  kind: "mesh", id: "wat_swamp", category: "water", name: "Swamp / bog water (murky, still, scum patches)", ...meta,
  tags: ["swamp", "bog", "marsh", "murky", "still", "fresh_water", "animated"], settings: ["wild", "rural"], seasons: ["summer", "autumn"],
  size: [30, 0, 24],
  notes: "params: rx (12), rz (9), irregular outline 0.35, depth 0.8. No glints, duckweed scum patches, dark muddy edge instead of white foam. Reeds come from vegetation.",
  build: (ctx) => {
    const p = ctx.params ?? {}, rx = P(ctx, "rx", 12), rz = P(ctx, "rz", 9), sd = polySD(blobOutline(ctx.seed, rx, rz, 0.35));
    const geo = gridSurface(-rx * 1.6, -rz * 1.6, rx * 1.6, rz * 1.6, ctx.lod === 2 ? 1.2 : 0.55, sd, 0.8, 1.5, 1.2);
    const s = surface(geo, { ...PAL.swamp, depthK: 0.6, flow: [0.01, 0.005], swirl: 0.3, marks: [0.35, 0.6, 0.15], foamW: 0.7, foamK: 0.8, lap: 0.4, scum: 0.55, skyRefl: 0.2, farK: 0.7 });
    void p; return live(G(s), [s], ctx.params?.ground as Ground);
  },
});

// ---------------- wat_puddles (flooded street / yard puddles) ----------------
register<MeshEntry>({
  kind: "mesh", id: "wat_puddles", category: "water", name: "Rain puddles (street / yard, sky reflection, rain rings)", ...meta,
  tags: ["puddle", "rain", "wet", "street", "urban", "reflection", "animated"], settings: ["urban", "suburban", "rural", "school"], seasons: ["spring", "autumn", "winter"],
  size: [5.5, 0, 5],
  notes: "params: size [w, d] area (8 x 6), count (5), lift (0.012 m above the ground). Flat decals with a dark damp rim; strong sky / fog reflection; rain rings follow the weather (ENVU.uWet).",
  build: (ctx) => {
    const [W, D] = P<[number, number]>(ctx, "size", [8, 6]), n = P(ctx, "count", 5), r = rng(seedOf(ctx.seed, "puddles")), root = G(), surfs: THREE.Mesh[] = [];
    const look: WaterLook = { ...PAL.puddle, depthK: 0.08, flow: [0.01, 0.0], swirl: 0.4, marks: [0.5, 0.4, 1], foamW: 0.12, foamK: 0.8, lap: 0.2, skyRefl: 0.8, farK: 1, rain: 1.2 };
    const mm = waterMaterial(look); mm.polygonOffset = true; mm.polygonOffsetFactor = -2; mm.polygonOffsetUnits = -2;
    for (let i = 0; i < n; i++) {
      const rx = 0.5 + r() * 1.1, rz = 0.35 + r() * 0.7, cx = (r() - 0.5) * (W - rx * 2), cz = (r() - 0.5) * (D - rz * 2);
      const sd = polySD(blobOutline(seedOf(ctx.seed, i), rx, rz, 0.3, 40, cx, cz));
      const s = M(gridSurface(cx - rx * 1.5, cz - rz * 1.5, cx + rx * 1.5, cz + rz * 1.5, 0.12, sd, 0.06, 0.25, 0.05, undefined, P(ctx, "lift", 0.012)), mm);
      s.castShadow = false; s.receiveShadow = true; s.userData.keep = true; root.add(s); surfs.push(s);
    }
    return live(root, [], undefined);
  },
});

export const lineQ = lineQuery;
export type { Line };
