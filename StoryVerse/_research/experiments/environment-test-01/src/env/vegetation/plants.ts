// Vegetation prototypes (vegetation agent): grasses, flowers, shrubs, hedges, ferns, water-edge plants, crops, cacti,
// garden beds, wall ivy, interior pot plants, forest-floor and pond clusters. Almost everything is ONE neutral leaf
// material with painted vertex colours (any hue, one draw call per asset, cheap instancing). Dense small vegetation
// (grass, flowers, ground cover, crops en masse, lily pads) sits on the NOINK layer: no ink outlines, soft normals.
import * as THREE from "three";
import { register } from "../core/registry";
import type { BuildCtx, MeshEntry, Season, Setting, V3 } from "../core/types";
import { rng, seedOf, noise3, fbm3, type Rng } from "../core/rand";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { crownNormals } from "./tree";
import { M, bbox, box } from "../core/geom";
import { mat } from "../materials/library";
import { Parts, leafMat, windMat, tintMat, clumpGeo, otube, paint, pal, ramp, leafVC, jit, C, mixC, V, leafGeo, frame, ball, ribbon, softNormals, latheGeo } from "./kit";

const R2 = (r: Rng, a: number, b: number) => a + (b - a) * r();
const L = (a: number, b: number, t: number) => a + (b - a) * t;
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const UP = V(0, 1, 0);
const vc = (c: THREE.Color) => new THREE.Color(...leafVC(c));
const recolor = (g: THREE.BufferGeometry) => { const A = g.attributes.color as THREE.BufferAttribute; for (let i = 0; i < A.count; i++) A.setXYZ(i, ...leafVC(new THREE.Color(A.getX(i), A.getY(i), A.getZ(i)))); return g; };
const ctxOf = (id: string, ctx: BuildCtx) => ({ r: rng(seedOf("veg", id, ctx.seed ?? 1)), lod: (ctx.lod ?? 1) as 0 | 1 | 2, season: (ctx.season ?? (ctx.params?.season as Season | undefined) ?? "summer") as Season });
const ground = (g: THREE.BufferGeometry, y0 = 0) => { const P = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) if (P.getY(i) < y0) P.setY(i, y0); return g; };

/** one grass blade: base, azimuth of lean, height, lean (0..1), width, base/tip colours; 3-4 segments */
const blade = (b: THREE.Vector3, az: number, h: number, lean: number, w: number, c0: THREE.Color, c1: THREE.Color, segs = 3, flat = 0) => {
  const d = V(Math.cos(az), 0, Math.sin(az)), pts: THREE.Vector3[] = [], ws: number[] = [], cs: THREE.Color[] = [];
  for (let k = 0; k <= segs; k++) {
    const u = k / segs, out = lean * h * (0.35 * u + 0.65 * u * u);
    pts.push(b.clone().addScaledVector(d, out).add(V(0, h * u * (1 - 0.45 * lean * lean * u), 0)));
    ws.push(w * Math.pow(1 - u, 0.7) + (k === segs ? 0.0008 : 0) + flat * w * (1 - u));
    cs.push(vc(mixC(c0, c1, Math.pow(u, 0.8))));
  }
  return ribbon(pts, ws, V(-d.z, 0, d.x), cs);
};
/** thin stem tube */
const stem = (pts: THREE.Vector3[], r0: number, r1: number, col: THREE.Color, seg = 3) => paint(otube(pts, (t) => L(r0, r1, t), seg, Math.max(2, pts.length), 0.02), () => leafVC(col));
/** flower head kinds made of petals (leafGeo) around a disc */
const flowerHead = (at: THREE.Vector3, facing: THREE.Vector3, kind: "daisy" | "poppy" | "buttercup" | "tulip" | "cosmos", petal: THREE.Color, heart: THREE.Color, s: number, r: Rng, lod: number) => {
  const out: THREE.BufferGeometry[] = [], f = facing.clone().normalize();
  const n = kind === "daisy" ? (lod === 0 ? 12 : 8) : kind === "poppy" ? 4 : kind === "tulip" ? 5 : kind === "cosmos" ? 8 : 5;
  const ref = Math.abs(f.y) > 0.9 ? V(1, 0, 0) : UP, a1 = new THREE.Vector3().crossVectors(f, ref).normalize(), a2 = new THREE.Vector3().crossVectors(f, a1).normalize();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.2, radial = a1.clone().multiplyScalar(Math.cos(a)).addScaledVector(a2, Math.sin(a));
    const lift = kind === "daisy" || kind === "cosmos" ? 0.15 : kind === "poppy" ? 0.9 : kind === "tulip" ? 2.6 : 0.7;
    const dir = radial.clone().addScaledVector(f, lift).normalize();
    const len = s * (kind === "daisy" ? 1 : kind === "poppy" ? 0.9 : kind === "tulip" ? 1.1 : 0.7);
    const g = leafGeo(len, len * (kind === "daisy" ? 0.32 : kind === "tulip" ? 0.75 : 0.9), { segs: 2, shape: kind === "daisy" ? "strap" : "oval", fold: kind === "tulip" ? -0.4 : -0.15, droop: -len * 0.12, cols: [jit(petal, r, 0.01, 0.04, 0.05).multiplyScalar(0.85), petal] });
    g.applyMatrix4(frame(at, dir, f)); out.push(recolor(g));
  }
  const hb = ball(s * (kind === "daisy" ? 0.32 : kind === "tulip" ? 0.18 : 0.28), 1); hb.scale(1, 0.6, 1);
  hb.applyMatrix4(frame(at.clone().addScaledVector(f, s * 0.08), V(0, 0, 1).clone(), UP)); // keep round: position only
  out.push(paint(hb, (_p, nn) => leafVC(heart.clone().multiplyScalar(0.8 + 0.3 * Math.max(0, nn.y)))));
  return out;
};

type Opt = { settings: Setting[]; regions?: string[]; seasons?: Season[]; size: V3; materials?: string[]; notes?: string; floats?: boolean };
export const VEG_ENTRIES: MeshEntry[] = [];
const reg = (id: string, name: string, tags: string[], o: Opt, build: (ctx: BuildCtx) => THREE.Object3D) => {
  const e: MeshEntry = { kind: "mesh", id, category: "vegetation", name, tags: ["vegetation", ...tags], periods: ["timeless"], regions: o.regions ?? ["global"], settings: o.settings,
    seasons: o.seasons ?? ["spring", "summer", "autumn"], size: o.size, materials: o.materials ?? [], anchors: [], source: "original", prototype: true, floats: o.floats, notes: o.notes, build };
  VEG_ENTRIES.push(e); register(e);
};
/** emit the merged meshes; nothing may poke below the ground (clamped to y = 0) and the lowest point rests on it */
const done = (p: Parts, id: string, extra?: (g: THREE.Group) => void, rest = true) => {
  const g = p.build(id);
  let minY = Infinity;
  for (const c of g.children) { const P = (c as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { if (P.getY(i) < 0) P.setY(i, 0); minY = Math.min(minY, P.getY(i)); } (c as THREE.Mesh).geometry.computeBoundingSphere(); }
  if (rest && minY > 0.005 && minY < 1) for (const c of g.children) (c as THREE.Mesh).geometry.translate(0, -minY, 0);
  extra?.(g); return g;
};

// grass palettes: [base, mid, tip]
const GRASS: [string, string, string][] = [["#2e5222", "#5e8a36", "#aac064"], ["#3a5222", "#6e8638", "#bcbc6c"], ["#2a4c26", "#538a3c", "#a2bc72"], ["#46582a", "#869048", "#cdc282"]];

// ---------------- 1. grass tuft ----------------
reg("veg_grass_tuft", "Grass tuft (instanced meadow unit)", ["grass", "meadow", "lawn", "ground_cover", "instanced"], { settings: ["rural", "suburban", "wild", "school", "any"], size: [0.5, 0.36, 0.5], notes: "NOINK; soft up-blended normals; seeds vary height, density, palette (lush/olive/dry tips)" }, (ctx) => {
  const { r, lod, season } = ctxOf("grass_tuft", ctx), p = new Parts(), m = leafMat(0.55, true, 1.5);
  const P = pal(GRASS[Math.floor(r() * 3)]), dry = season === "autumn" ? 0.5 : season === "winter" ? 0.7 : 0.12;
  const n = lod === 0 ? 34 : lod === 1 ? 22 : 9, H = R2(r, 0.22, 0.34);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = Math.sqrt(r()) * 0.1, b = V(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const h = H * R2(r, 0.55, 1.15) * (1 - rr * 2), straw = r() < dry;
    const c0 = jit(P[0], r, 0.02, 0.05, 0.04), c1 = straw ? jit(C("#c8b47a"), r, 0.02, 0.05, 0.06) : jit(mixC(P[1], P[2], r()), r, 0.025, 0.06, 0.06);
    p.add(m, softNormals(blade(b, a + R2(r, -0.6, 0.6), h, R2(r, 0.15, 0.7), R2(r, 0.016, 0.028), c0, c1, lod === 2 ? 2 : 3), 0.75), { noInk: true, cast: false });
  }
  return done(p, "veg_grass_tuft");
});

// ---------------- 2. tall wild grass ----------------
reg("veg_grass_tall_wild", "Tall wild grass with seed heads", ["grass", "meadow", "verge", "wild", "instanced"], { settings: ["rural", "wild", "coastal"], size: [0.9, 0.95, 0.9], notes: "NOINK; straw-tipped blades + oat-like seed stems" }, (ctx) => {
  const { r, lod, season } = ctxOf("grass_tall", ctx), p = new Parts(), m = leafMat(0.28, true, 1.5);
  const P = pal(GRASS[Math.floor(r() * GRASS.length)]), H = R2(r, 0.6, 0.85), dry = season === "summer" ? 0.25 : season === "spring" ? 0.08 : 0.6;
  const n = lod === 0 ? 46 : lod === 1 ? 28 : 12;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = Math.sqrt(r()) * 0.16, b = V(Math.cos(a) * rr, 0, Math.sin(a) * rr), straw = r() < dry;
    const c1 = straw ? jit(C("#cbb67c"), r, 0.02, 0.05, 0.06) : jit(mixC(P[1], P[2], r() * 0.8), r, 0.02, 0.05, 0.05);
    p.add(m, softNormals(blade(b, a + R2(r, -0.5, 0.5), H * R2(r, 0.45, 1.1), R2(r, 0.2, 0.85), R2(r, 0.018, 0.03), jit(P[0], r), c1, lod === 2 ? 2 : 4), 0.6), { noInk: true, cast: false });
  }
  const ns = lod === 2 ? 2 : lod === 1 ? 5 : 8, hc = C(season === "spring" ? "#a6a868" : "#c9b27a");
  for (let i = 0; i < ns; i++) {
    const a = r() * 6.28, h = H * R2(r, 1.05, 1.3), b = V(Math.cos(a) * 0.08 * r(), 0, Math.sin(a) * 0.08 * r()), lean = R2(r, 0.05, 0.25);
    const top = b.clone().add(V(Math.cos(a) * lean * h, h, Math.sin(a) * lean * h)), mid = b.clone().add(V(Math.cos(a) * lean * h * 0.3, h * 0.55, Math.sin(a) * lean * h * 0.3));
    p.add(m, stem([b, mid, top], 0.004, 0.002, jit(C("#8a9050"), r)), { noInk: true, cast: false });
    for (let k = 0; k < (lod === 0 ? 7 : 4); k++) {
      const u = k / 7, at = top.clone().add(V(Math.cos(a + k * 2.4) * 0.025, -u * 0.16, Math.sin(a + k * 2.4) * 0.025)), g = ball(0.012, 0); g.scale(0.7, 1.9, 0.7); g.translate(at.x, at.y, at.z);
      p.add(m, paint(g, () => leafVC(jit(hc, r, 0.01, 0.04, 0.05))), { noInk: true, cast: false });
    }
  }
  return done(p, "veg_grass_tall_wild");
});

// ---------------- 3-5. wildflower clumps ----------------
const flowerClump = (id: string, kinds: { kind: "daisy" | "poppy" | "buttercup" | "cosmos" | "spike"; cols: string[]; heart: string; s: [number, number]; h: [number, number] }[], nHeads: [number, number]) => (ctx: BuildCtx) => {
  const { r, lod } = ctxOf(id, ctx), p = new Parts(), m = leafMat(0.4, true, 1.5), P = pal(GRASS[Math.floor(r() * 3)]);
  const nl = lod === 0 ? 14 : lod === 1 ? 9 : 5;
  for (let i = 0; i < nl; i++) { // basal leaves
    const a = r() * 6.28, len = R2(r, 0.1, 0.18), g = leafGeo(len, len * 0.35, { segs: 2, shape: "lance", fold: 0.3, droop: len * 0.4, cols: [jit(P[0], r), jit(P[1], r)] });
    g.applyMatrix4(frame(V(Math.cos(a) * 0.03, 0.01, Math.sin(a) * 0.03), V(Math.cos(a), R2(r, 0.5, 1.1), Math.sin(a))));
    p.add(m, softNormals(ground(recolor(g), 0.002), 0.4), { noInk: true, cast: false });
  }
  for (let i = 0; i < 10 + (lod === 0 ? 10 : 0); i++) { // grass among the flowers
    const a = r() * 6.28, rr = Math.sqrt(r()) * 0.14;
    p.add(m, softNormals(blade(V(Math.cos(a) * rr, 0, Math.sin(a) * rr), a, R2(r, 0.15, 0.3), R2(r, 0.2, 0.6), 0.02, jit(P[0], r), jit(P[2], r), 2), 0.7), { noInk: true, cast: false });
  }
  const nh = Math.max(2, Math.round(R2(r, nHeads[0], nHeads[1]) * (lod === 0 ? 1 : lod === 1 ? 0.7 : 0.4)));
  for (let i = 0; i < nh; i++) {
    const k = kinds[Math.floor(r() * kinds.length)], a = r() * 6.28, rr = Math.sqrt(r()) * 0.16, b = V(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const h = R2(r, k.h[0], k.h[1]), lean = R2(r, 0, 0.25), top = b.clone().add(V(Math.cos(a) * lean * h, h, Math.sin(a) * lean * h));
    p.add(m, stem([b, b.clone().lerp(top, 0.5).add(V(R2(r, -0.02, 0.02), 0, R2(r, -0.02, 0.02))), top], 0.004, 0.0025, jit(C("#4e6e34"), r)), { noInk: true, cast: false });
    const col = jit(C(k.cols[Math.floor(r() * k.cols.length)]), r, 0.015, 0.05, 0.04), s = R2(r, k.s[0], k.s[1]);
    if (k.kind === "spike") { // lupin / foxglove / bluebell spike: stacked florets
      const n2 = lod === 0 ? 9 : 5;
      for (let j = 0; j < n2; j++) { const u = j / n2, at = top.clone().add(V(0, -u * s * 3, 0)), fl = ball(s * (0.25 + 0.35 * u), lod === 0 ? 1 : 0); fl.scale(1, 0.8, 1); const ang = j * 2.4; fl.translate(at.x + Math.cos(ang) * s * 0.2, at.y, at.z + Math.sin(ang) * s * 0.2); p.add(m, paint(fl, (_q, nn) => leafVC(col.clone().multiplyScalar(0.8 + 0.3 * Math.max(0, nn.y) + 0.15 * (1 - u)))), { noInk: true, cast: false }); }
      continue;
    }
    const facing = V(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4).add(V(R2(r, -0.3, 0.3), 0, R2(r, -0.3, 0.3)));
    for (const g of flowerHead(top, facing, k.kind, col, C(k.heart), s, r, lod)) p.add(m, softNormals(g, 0.3), { noInk: true, cast: false });
  }
  return done(p, id);
};
reg("veg_wildflowers_daisy", "Wildflower clump: ox-eye daisies", ["flowers", "meadow", "wild", "daisy", "instanced"], { settings: ["rural", "wild", "suburban", "school"], seasons: ["spring", "summer"], size: [0.4, 0.5, 0.4], notes: "NOINK" },
  flowerClump("veg_wildflowers_daisy", [{ kind: "daisy", cols: ["#ece6d8", "#e8e0d0"], heart: "#d8a83a", s: [0.035, 0.05], h: [0.25, 0.48] }], [5, 9]));
reg("veg_wildflowers_poppy", "Wildflower clump: red poppies and cornflowers", ["flowers", "meadow", "field_edge", "poppy", "instanced"], { settings: ["rural", "wild"], seasons: ["spring", "summer"], size: [0.4, 0.55, 0.4], notes: "NOINK" },
  flowerClump("veg_wildflowers_poppy", [{ kind: "poppy", cols: ["#c0392a", "#b8402c", "#c84a30"], heart: "#2e2a2c", s: [0.04, 0.055], h: [0.3, 0.52] }, { kind: "cosmos", cols: ["#5470b0", "#4a66a8"], heart: "#3a3c5a", s: [0.022, 0.03], h: [0.25, 0.42] }], [5, 8]));
reg("veg_wildflowers_meadow_mix", "Wildflower clump: lupin spikes and buttercups", ["flowers", "meadow", "garden", "lupin", "buttercup", "instanced"], { settings: ["rural", "wild", "suburban"], seasons: ["spring", "summer"], size: [0.4, 0.7, 0.4], notes: "NOINK" },
  flowerClump("veg_wildflowers_meadow_mix", [{ kind: "spike", cols: ["#7a62a8", "#8a6cb0", "#b46a9a", "#6a72b4"], heart: "#ffffff", s: [0.03, 0.04], h: [0.45, 0.65] }, { kind: "buttercup", cols: ["#e0b83a", "#e6c24a"], heart: "#b08a2a", s: [0.022, 0.03], h: [0.2, 0.38] }], [6, 10]));

// ---------------- 6. round shrub ----------------
reg("veg_shrub_round", "Round shrub (bumpy mound, some seeds flowering)", ["shrub", "bush", "garden", "park", "forest_edge"], { settings: ["rural", "suburban", "urban", "wild", "school"], seasons: ["spring", "summer", "autumn", "winter"], size: [1.4, 1.0, 1.3], notes: "ink on; 3-6 overlapping clumps; seed % 3 == 0 flowers (hydrangea-like dabs)" }, (ctx) => {
  const { r, lod, season } = ctxOf("shrub_round", ctx), p = new Parts(), m = leafMat(0.06, false);
  const P = pal(([["#2c4426", "#557040", "#93a56c"], ["#2e4430", "#4f6a48", "#8c9e78"], ["#344a24", "#647a3a", "#a6aa66"]] as [string, string, string][])[Math.floor(r() * 3)]);
  const W = R2(r, 0.55, 0.75), H = R2(r, 0.75, 1.05), n = lod === 2 ? 2 : Math.round(R2(r, 3, 6)), flower = (ctx.seed ?? 1) % 3 === 0 && season !== "winter";
  const fc = C(["#c8b8d8", "#e2d6dc", "#b8c4dc"][Math.floor(r() * 3)]);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + r(), d = i === 0 ? 0 : W * R2(r, 0.35, 0.55), R = i === 0 ? H * 0.55 : H * R2(r, 0.36, 0.48);
    const g = clumpGeo(R, lod === 0 ? 5 : lod === 1 ? 3 : 1, r, { bumps: 10, squash: [1.1, 0.95, 1.1], flatBottom: 0.2 });
    g.translate(Math.cos(a) * d, i === 0 ? H - R * 0.95 : R * 0.8, Math.sin(a) * d * 0.9);
    ground(g, 0);
    paint(g, (q, nn) => {
      const nz = fbm3(q.x * 3 + i, q.y * 3, q.z * 3, 3);
      let c = ramp(P, Math.max(0, Math.min(1, 0.3 + 0.25 * nn.y + 0.3 * q.y / H + 0.45 * (nz - 0.5))));
      if (season === "autumn") c = mixC(c, C("#a87a3a"), 0.35);
      if (flower) c = mixC(c, fc.clone().multiplyScalar(0.9 + 0.2 * nn.y), sm(0.58, 0.66, fbm3(q.x * 6, q.y * 6 + 3, q.z * 6, 2) + 0.1 * nn.y));
      if (nn.y < 0.1) c.offsetHSL(0.02, 0.08, 0);
      return leafVC(c.multiplyScalar(0.7 + 0.3 * sm(0, 0.3, q.y)));
    });
    crownNormals(g, V(0, H * 0.45, 0), W * 1.2, H * 0.6, W * 1.2);
    p.add(m, g);
  }
  return done(p, "veg_shrub_round");
});

// ---------------- 7. clipped hedge ----------------
reg("veg_hedge_clipped", "Clipped hedge segment (2 m, rounded, leafy surface)", ["hedge", "garden", "boundary", "formal", "modular"], { settings: ["suburban", "rural", "palace", "school", "urban"], seasons: ["spring", "summer", "autumn", "winter"], size: [2.1, 1.15, 0.8], notes: "segment runs along x (2 m); chain segments end to end; ink on" }, (ctx) => {
  const { r, lod } = ctxOf("hedge", ctx), p = new Parts(), m = leafMat(0.01, false);
  const Lx = 2.0, H = R2(r, 1.0, 1.15), D = R2(r, 0.7, 0.8), sx = lod === 0 ? 40 : lod === 1 ? 20 : 8, sy = lod === 0 ? 20 : lod === 1 ? 10 : 4, sz = lod === 0 ? 14 : lod === 1 ? 7 : 3;
  const g = new THREE.BoxGeometry(1, 1, 1, sx, sy, sz); g.deleteAttribute("normal"); g.deleteAttribute("uv");
  const gm = mergeVertices(g);
  const Pp = gm.attributes.position as THREE.BufferAttribute, Rr = [0.1 / Lx, 0.28 / H, 0.3 / D], v = new THREE.Vector3(), e = new THREE.Vector3(), q = [0, 0, 0], off = r() * 50;
  for (let i = 0; i < Pp.count; i++) {
    v.fromBufferAttribute(Pp, i);
    for (let a = 0; a < 3; a++) { const c = v.getComponent(a), lim = a === 1 && c < 0 ? 0.5 : a === 0 ? 0.5 : 0.5 - Rr[a]; q[a] = THREE.MathUtils.clamp(c, -lim, lim); e.setComponent(a, Rr[a] > 0 ? (c - q[a]) / Rr[a] : 0); }
    const l = e.length(); if (l > 1e-6) e.divideScalar(l);
    let x = (q[0] + e.x * Rr[0]) * Lx, y = (q[1] + 0.5 + e.y * Rr[1]) * H, z = (q[2] + e.z * Rr[2]) * D;
    const bulge = 1 + 0.06 * (noise3(x * 0.9 + off, y * 0.9, 1, 3) - 0.5) * 2, leafy = 0.035 * (fbm3(x * 6 + off, y * 6, z * 6, 3) - 0.5) * 2;
    const nx = z / (D / 2);
    z = z * bulge + Math.sign(z) * leafy * Math.abs(nx); y = y > 0.02 ? y + (y > H * 0.9 ? leafy * 0.8 : 0) : 0;
    Pp.setXYZ(i, x, Math.max(0, y), z);
  }
  gm.computeVertexNormals();
  const P = pal(([["#243a22", "#456038", "#7e9462"], ["#263c26", "#4a6640", "#86996a"]] as [string, string, string][])[Math.floor(r() * 2)]);
  paint(gm, (pp, nn) => leafVC(ramp(P, Math.max(0, Math.min(1, 0.22 + 0.3 * nn.y + 0.35 * pp.y / H + 0.5 * (fbm3(pp.x * 4 + off, pp.y * 4, pp.z * 4, 3) - 0.5)))).multiplyScalar(0.72 + 0.28 * sm(0, 0.25, pp.y))));
  p.add(m, gm);
  return done(p, "veg_hedge_clipped");
});

// ---------------- 8. fern ----------------
reg("veg_fern", "Fern (arching pinnate fronds)", ["fern", "forest", "shade", "undergrowth", "instanced"], { settings: ["wild", "rural"], seasons: ["spring", "summer", "autumn"], size: [1.1, 0.6, 1.1], notes: "NOINK (fine leaflets)" }, (ctx) => {
  const { r, lod, season } = ctxOf("fern", ctx), p = new Parts(), m = leafMat(0.25, true, 1.5);
  const P = pal(season === "autumn" ? ["#5a4a22", "#9a7a3a", "#c8a862"] : ["#2c4a26", "#5a8040", "#a2b870"]);
  const nF = Math.round(R2(r, 9, 14) * (lod === 2 ? 0.6 : 1)), nPin = lod === 0 ? 14 : lod === 1 ? 8 : 0, Lf0 = R2(r, 0.45, 0.65);
  for (let f = 0; f < nF; f++) {
    const az = f * 2.4 + r() * 0.4, el = R2(r, 0.85, 1.35), Lf = Lf0 * R2(r, 0.75, 1.1);
    let d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const pts = [V(Math.cos(az) * 0.02, 0.01, Math.sin(az) * 0.02)];
    for (let k = 0; k < 6; k++) { d = d.clone().add(V(0, -0.2, 0)).normalize(); pts.push(pts[k].clone().addScaledVector(d, Lf / 6)); }
    p.add(m, stem(pts, 0.005, 0.002, P[0]), { noInk: true });
    const sp = new THREE.CatmullRomCurve3(pts);
    if (!nPin) { const rp: THREE.Vector3[] = [], ws: number[] = []; for (let k = 0; k <= 5; k++) { const u = k / 5; rp.push(sp.getPointAt(u)); ws.push(0.2 * Math.sin(Math.PI * Math.pow(u, 0.6)) * Lf + 0.01); } const t0 = sp.getTangentAt(0.5); p.add(m, softNormals(ribbon(rp, ws, V(-t0.z, 0, t0.x).normalize(), rp.map((_q, k) => vc(mixC(P[1], P[2], k / 5)))), 0.5), { noInk: true }); continue; }
    for (let k = 0; k < nPin; k++) {
      const u = 0.12 + 0.85 * (k / (nPin - 1)), at = sp.getPointAt(u), tg = sp.getTangentAt(u), side = new THREE.Vector3().crossVectors(tg, UP).normalize();
      const ll = (0.06 + 0.16 * Math.sin(Math.PI * Math.pow(u, 0.6))) * Lf / 0.55;
      for (const s of [-1, 1]) {
        const dir = side.clone().multiplyScalar(s).addScaledVector(tg, 0.6).add(V(0, -0.1, 0)).normalize();
        const g = leafGeo(ll, ll * 0.3, { segs: 2, shape: "lance", fold: 0.1, droop: ll * 0.15, cols: [jit(P[1], r, 0.01, 0.03, 0.04), jit(P[2], r, 0.015, 0.04, 0.05)] });
        g.applyMatrix4(frame(at, dir, UP)); p.add(m, softNormals(recolor(g), 0.45), { noInk: true });
      }
    }
  }
  return done(p, "veg_fern");
});

// ---------------- 9. reeds and cattails ----------------
reg("veg_reeds_cattail", "Reeds with cattails (water edge)", ["reeds", "cattail", "water_edge", "pond", "marsh", "instanced"], { settings: ["wild", "rural", "coastal"], size: [0.9, 1.75, 0.9], notes: "NOINK; place on banks and in shallow water" }, (ctx) => {
  const { r, lod, season } = ctxOf("reeds", ctx), p = new Parts(), m = leafMat(0.16, true, 1.5);
  const P = pal(season === "autumn" || season === "winter" ? ["#5a5428", "#9a8a4a", "#c8b47a"] : ["#33482a", "#5f7a44", "#a7ad74"]);
  const n = lod === 0 ? 34 : lod === 1 ? 20 : 9, H = R2(r, 1.2, 1.6);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = Math.sqrt(r()) * 0.22, b = V(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    p.add(m, softNormals(blade(b, a, H * R2(r, 0.5, 1.05), R2(r, 0.05, 0.45), R2(r, 0.025, 0.04), jit(P[0], r), jit(mixC(P[1], P[2], r()), r), lod === 2 ? 2 : 4, 0.3), 0.4), { noInk: true });
  }
  const nc = lod === 2 ? 2 : Math.round(R2(r, 4, 8));
  for (let i = 0; i < nc; i++) {
    const a = r() * 6.28, rr = Math.sqrt(r()) * 0.18, b = V(Math.cos(a) * rr, 0, Math.sin(a) * rr), h = H * R2(r, 0.85, 1.12), top = b.clone().add(V(Math.cos(a) * h * 0.05, h, Math.sin(a) * h * 0.05));
    p.add(m, stem([b, b.clone().lerp(top, 0.5), top.clone().add(V(0, 0.18, 0))], 0.008, 0.003, jit(P[1], r)), { noInk: true });
    const head = latheGeo([[0.001, 0], [0.026, 0.02], [0.032, 0.08], [0.03, 0.17], [0.02, 0.2], [0.001, 0.205]], lod === 0 ? 8 : 5);
    head.translate(top.x, top.y - 0.2, top.z);
    p.add(m, paint(head, (_q, nn) => leafVC(jit(C("#5e3a22"), r, 0.01, 0.03, 0.04).multiplyScalar(0.8 + 0.3 * Math.max(0, nn.x + nn.y * 0.5)))), { noInk: true });
  }
  return done(p, "veg_reeds_cattail");
});

// ---------------- 10. corn / maize row ----------------
reg("veg_corn_row", "Corn (maize) row segment, 5 plants over 2.5 m", ["crop", "corn", "maize", "farm", "field", "modular"], { settings: ["rural"], regions: ["north_america", "global"], seasons: ["summer", "autumn"], size: [3.0, 2.3, 2.0], notes: "NOINK; row runs along x; spacing / height / lean / gaps jittered per seed so rows never read as a grid" }, (ctx) => {
  const { r, lod, season } = ctxOf("corn", ctx), p = new Parts(), m = leafMat(0.06, true, 1.5);
  const ripe = season === "autumn", P = pal(ripe ? ["#6a5a2a", "#b09a52", "#d8c48a"] : ["#2e4a26", "#5a7e3e", "#a4b46a"]);
  const nP = 5;
  for (let i = 0; i < nP; i++) {
    if (r() < 0.08) continue;                                   // occasional gap
    const x = -1.0 + i * 0.5 + R2(r, -0.12, 0.12), z = R2(r, -0.08, 0.08), H = R2(r, 1.75, 2.3), la = r() * 6.28, lean = R2(r, 0, 0.06);
    const top = V(x + Math.cos(la) * lean * H, H, z + Math.sin(la) * lean * H), base = V(x, 0, z);
    p.add(m, paint(otube([base, base.clone().lerp(top, 0.5), top], (t) => L(0.022, 0.009, t) * (1 + 0.6 * Math.exp(-t * 25)), lod === 0 ? 6 : 4, 4, 0.03), (q) => leafVC(mixC(P[0], P[1], q.y / H))), { noInk: true });
    const nl = lod === 0 ? 13 : lod === 1 ? 8 : 4, a0 = r() * 6.28;
    for (let k = 0; k < nl; k++) {
      const u = 0.12 + 0.8 * (k / nl), at = base.clone().lerp(top, u), az = a0 + k * Math.PI + R2(r, -0.4, 0.4), ll = R2(r, 0.65, 0.9) * (1.1 - 0.5 * Math.abs(u - 0.45));
      const dir = V(Math.cos(az), R2(r, 0.6, 1.1), Math.sin(az)), g = leafGeo(ll, 0.11, { segs: lod === 0 ? 5 : 3, shape: "strap", fold: 0.25, droop: ll * R2(r, 0.5, 0.9), cols: [jit(P[1], r, 0.01, 0.04, 0.04), jit(ripe ? P[2] : mixC(P[1], P[2], 0.7), r, 0.015, 0.05, 0.05)] });
      g.applyMatrix4(frame(at, dir, UP)); p.add(m, softNormals(recolor(g), 0.35), { noInk: true });
    }
    // tassel
    for (let k = 0; k < (lod === 2 ? 2 : 5); k++) { const az = r() * 6.28, tt = top.clone().add(V(Math.cos(az) * 0.12, 0.2, Math.sin(az) * 0.12)); p.add(m, stem([top, top.clone().lerp(tt, 0.5).add(V(0, 0.05, 0)), tt], 0.004, 0.002, C("#c8aa6a")), { noInk: true }); }
    // ear
    if (lod < 2) { const az = r() * 6.28, at = base.clone().lerp(top, R2(r, 0.45, 0.55)), ear = latheGeo([[0.001, 0], [0.03, 0.03], [0.038, 0.12], [0.028, 0.22], [0.001, 0.26]], 7); ear.applyMatrix4(frame(at.clone().add(V(Math.cos(az) * 0.03, 0, Math.sin(az) * 0.03)), V(0, 1, 0), V(Math.cos(az), 0, Math.sin(az)))); ear.rotateX(0); const tilt = new THREE.Matrix4().makeRotationAxis(V(-Math.sin(az), 0, Math.cos(az)), 0.35); ear.translate(-at.x, -at.y, -at.z); ear.applyMatrix4(tilt); ear.translate(at.x, at.y, at.z); p.add(m, paint(ear, (q) => leafVC(mixC(C(ripe ? "#c8b07a" : "#7a9a4a"), C("#d8c890"), (q.y - at.y) / 0.26))), { noInk: true }); }
  }
  return done(p, "veg_corn_row");
});

// ---------------- 11. wheat patch ----------------
reg("veg_wheat_patch", "Wheat patch (1.6 m square, golden or green)", ["crop", "wheat", "grain", "farm", "field", "instanced"], { settings: ["rural"], regions: ["western_europe", "north_america", "global"], seasons: ["spring", "summer", "autumn"], size: [1.7, 1.05, 1.7], notes: "NOINK; tiles with Poisson scatter minDist ~1.3" }, (ctx) => {
  const { r, lod, season } = ctxOf("wheat", ctx), p = new Parts(), m = leafMat(0.3, true, 1.5);
  const green = season === "spring", P = pal(green ? ["#4a6a2e", "#7e9a4a", "#b8c27a"] : ["#8a6a32", "#c8a258", "#e2c88a"]);
  const n = lod === 0 ? 220 : lod === 1 ? 110 : 45, H = R2(r, 0.82, 0.98), wind = r() * 6.28;
  for (let i = 0; i < n; i++) {
    const x = R2(r, -0.8, 0.8), z = R2(r, -0.8, 0.8), h = H * R2(r, 0.82, 1.08), lean = R2(r, 0.02, 0.12), la = wind + R2(r, -0.8, 0.8);
    const top = V(x + Math.cos(la) * lean * h, h, z + Math.sin(la) * lean * h), b = V(x, 0, z);
    const c0 = jit(P[0], r, 0.01, 0.04, 0.04), c1 = jit(P[1], r, 0.015, 0.05, 0.06);
    p.add(m, softNormals(ribbon([b, b.clone().lerp(top, 0.5), top], [0.012, 0.009, 0.006], V(-Math.sin(la), 0, Math.cos(la)), [vc(c0), vc(mixC(c0, c1, 0.6)), vc(c1)]), 0.5), { noInk: true, cast: false });
    const head = ball(0.017, 0); head.scale(0.8, 3.6, 0.8);
    head.applyMatrix4(frame(top.clone().add(V(Math.cos(la) * 0.03, 0.045, Math.sin(la) * 0.03)), V(Math.cos(la) * 0.5, 1, Math.sin(la) * 0.5).normalize().applyAxisAngle(UP, 0), V(0, 0, 1)));
    // frame() maps +z to dir; ball stretched along y -> rotate so the long axis follows the stalk
    p.add(m, paint(head, (_q, nn) => leafVC(jit(P[2], r, 0.01, 0.04, 0.05).multiplyScalar(0.8 + 0.25 * Math.max(0, nn.y)))), { noInk: true, cast: false });
  }
  return done(p, "veg_wheat_patch");
});

// ---------------- 12. tobacco plant ----------------
reg("veg_tobacco_plant", "Tobacco plant (huge drooping leaves, pink flower head)", ["crop", "tobacco", "farm", "field", "school_story"], { settings: ["rural"], regions: ["north_america", "global"], seasons: ["summer", "autumn"], size: [1.4, 1.7, 1.4], notes: "ink on (big leaves read well); for fields: rows with jittered spacing/height/lean, see docs" }, (ctx) => {
  const { r, lod, season } = ctxOf("tobacco", ctx), p = new Parts(), m = leafMat(0.08, true, 1.5);
  const H = R2(r, 1.25, 1.65), la = r() * 6.28, lean = R2(r, 0, 0.05), top = V(Math.cos(la) * lean * H, H, Math.sin(la) * lean * H);
  const P = pal(["#3a5428", "#6a8a44", "#b2bc72"]), Y = pal(["#6a6a2a", "#a8a04a", "#d6c87a"]);
  p.add(m, paint(otube([V(0, -0.02, 0), V(0, H * 0.5, 0), top], (t) => L(0.03, 0.012, t), lod === 0 ? 6 : 4, 4, 0.03), () => leafVC(C("#6a8a48"))));
  const nl = Math.round(R2(r, 11, 16) * (lod === 0 ? 1 : lod === 1 ? 0.7 : 0.45)), a0 = r() * 6.28;
  for (let k = 0; k < nl; k++) {
    const u = 0.08 + 0.82 * (k / nl), at = V(0, 0, 0).lerp(top, u), az = a0 + k * 2.4, ll = L(0.62, 0.28, u) * R2(r, 0.9, 1.1);
    const ripe = season === "autumn" ? 0.4 + 0.6 * (1 - u) : (1 - u) * (1 - u) * 0.8;
    const c0 = mixC(P[1], Y[1], ripe), c1 = mixC(P[2], Y[2], ripe);
    const g = leafGeo(ll, ll * 0.5, { segs: lod === 0 ? 6 : 3, shape: "oval", fold: 0.35, droop: ll * L(0.55, 0.25, u), cols: [jit(c0, r, 0.01, 0.04, 0.04), jit(c1, r, 0.01, 0.04, 0.04)], rib: 1.12 });
    g.applyMatrix4(frame(at, V(Math.cos(az), L(0.25, 0.9, u), Math.sin(az)), UP)); p.add(m, recolor(g));
  }
  if (lod < 2 && season === "summer") for (let k = 0; k < 9; k++) {
    const az = r() * 6.28, at = top.clone().add(V(Math.cos(az) * 0.07, R2(r, 0.02, 0.12), Math.sin(az) * 0.07)), fl = latheGeo([[0.002, 0], [0.008, 0.03], [0.01, 0.05], [0.025, 0.065], [0.026, 0.07]], 6);
    fl.applyMatrix4(frame(at, V(Math.cos(az) * 0.4, 1, Math.sin(az) * 0.4).normalize(), V(0, 0, 1)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    p.add(m, paint(fl, (q) => leafVC(mixC(C("#e6dccc"), C("#d48aa0"), sm(at.y, at.y + 0.06, q.y + 0.03)))));
  }
  return done(p, "veg_tobacco_plant");
});

// ---------------- 13. saguaro ----------------
const ribbed = (pts: THREE.Vector3[], r0: number, r1: number, ribs: number, seg: number, steps: number, capK = 0.12) =>
  otube(pts, (t, a) => { const tip = t > 1 - capK ? Math.sqrt(Math.max(0.02, 1 - ((t - (1 - capK)) / capK) ** 2)) : 1; return L(r0, r1, t) * tip * (1 + 0.09 * Math.pow(Math.abs(Math.cos((ribs * a) / 2)), 0.6)); }, seg, steps, r0);
reg("veg_cactus_saguaro", "Saguaro cactus (ribbed column with arms)", ["cactus", "desert", "saguaro", "western"], { settings: ["desert", "wild"], regions: ["north_america"], seasons: ["spring", "summer", "autumn", "winter"], size: [1.4, 4.1, 0.8], notes: "ink on; 1-3 arms per seed; no wind" }, (ctx) => {
  const { r, lod, season } = ctxOf("saguaro", ctx), p = new Parts(), m = leafMat(0, false);
  const H = R2(r, 3.4, 5.0), R0 = R2(r, 0.2, 0.26), seg = lod === 0 ? 36 : lod === 1 ? 20 : 10, ribs = lod === 2 ? 5 : 12, la = r() * 6.28;
  const col = (g: THREE.BufferGeometry, cx: number, cz: number) => paint(g, (q, n) => { const rad = Math.hypot(q.x - cx, q.z - cz); void rad; const k = 0.75 + 0.25 * Math.max(0, n.y) + 0.12 * (noise3(q.x * 3, q.y * 3, q.z * 3, 2) - 0.5); return leafVC(mixC(C("#6e9258"), C("#b6c88a"), 0.4 + 0.35 * k + 0.2 * Math.sin(q.y * 40) * 0.1).multiplyScalar(0.7 + 0.3 * sm(0, 0.4, q.y))); });
  const trunk = [V(0, -0.04, 0), V(Math.cos(la) * 0.05, H * 0.5, Math.sin(la) * 0.05), V(Math.cos(la) * 0.08, H, Math.sin(la) * 0.08)];
  p.add(m, col(ground(ribbed(trunk, R0, R0 * 0.9, ribs, seg, lod === 0 ? 24 : 10), -0.04), 0, 0));
  const nA = Math.floor(R2(r, 1, 3.99));
  for (let i = 0; i < nA; i++) {
    const az = 0.6 + i * 2.3 + R2(r, -0.5, 0.5), y0 = H * R2(r, 0.32, 0.58), out = R2(r, 0.45, 0.7), up = R2(r, 0.7, 1.4), d = V(Math.cos(az), 0, Math.sin(az));
    const b = V(0, y0, 0), pts = [b, b.clone().addScaledVector(d, out * 0.7).add(V(0, 0.05, 0)), b.clone().addScaledVector(d, out).add(V(0, 0.3, 0)), b.clone().addScaledVector(d, out * 1.05).add(V(0, 0.3 + up, 0))];
    p.add(m, col(ribbed(pts, R0 * 0.62, R0 * 0.58, ribs, Math.max(8, seg - 8), lod === 0 ? 16 : 8, 0.15), 0, 0));
  }
  if (season === "spring" && lod < 2) for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28, f = ball(0.045, 1); f.scale(1, 0.6, 1); f.translate(trunk[2].x + Math.cos(a) * R0 * 0.5, H - 0.02, trunk[2].z + Math.sin(a) * R0 * 0.5); p.add(m, paint(f, () => leafVC(C("#ece2c8")))); }
  return done(p, "veg_cactus_saguaro");
});

// ---------------- 14. prickly pear ----------------
reg("veg_cactus_prickly_pear", "Prickly pear (branching pads with fruit)", ["cactus", "desert", "opuntia", "mediterranean"], { settings: ["desert", "wild", "rural"], regions: ["north_america", "mediterranean"], seasons: ["spring", "summer", "autumn", "winter"], size: [1.6, 1.1, 0.9], notes: "ink on; no wind" }, (ctx) => {
  const { r, lod } = ctxOf("opuntia", ctx), p = new Parts(), m = leafMat(0, false);
  const P = pal(["#3a5a44", "#628a62", "#a2b88a"]), det = lod === 0 ? 3 : lod === 1 ? 2 : 1, max = lod === 2 ? 6 : 14;
  type Pad = { c: THREE.Vector3; up: THREE.Vector3; s: number; lvl: number };
  const pads: Pad[] = [], q: Pad[] = [];
  const nb = Math.round(R2(r, 2, 3));
  for (let i = 0; i < nb; i++) { const a = (i / nb) * 6.28 + r(), pd = { c: V(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15), up: V(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35).normalize(), s: R2(r, 0.95, 1.15), lvl: 0 }; q.push(pd); }
  while (q.length && pads.length < max) {
    const pd = q.shift()!; pads.push(pd);
    if (pd.lvl < 2) for (let k = 0; k < Math.round(R2(r, 1, 2.6)); k++) {
      const side = (k === 0 ? -1 : 1) * R2(r, 0.3, 0.9), dir = pd.up.clone().applyAxisAngle(V(-pd.up.z, 0, pd.up.x).normalize().lengthSq() > 0 ? V(0, 0, 1) : UP, side).add(V(R2(r, -0.3, 0.3), 0, R2(r, -0.3, 0.3))).normalize();
      if (dir.y < 0.2) dir.y = 0.3; dir.normalize();
      q.push({ c: pd.c.clone().addScaledVector(pd.up, 0.42 * pd.s), up: dir, s: pd.s * R2(r, 0.75, 0.92), lvl: pd.lvl + 1 });
    }
  }
  for (const pd of pads) {
    const g = ball(1, det); g.scale(0.17 * pd.s, 0.23 * pd.s, 0.045 * pd.s);
    const off = r() * 50;
    paint(g, (pp, n) => { const sp = noise3(pp.x * 60 + off, pp.y * 60, pp.z * 60, 3) > 0.78 ? 1.18 : 1; return leafVC(ramp(P, Math.max(0, Math.min(1, 0.4 + 0.25 * n.y + 0.25 * (fbm3(pp.x * 8 + off, pp.y * 8, 0, 2) - 0.5)))).multiplyScalar(sp)); });
    const yaw = r() * 6.28, mtx = frame(pd.c.clone().addScaledVector(pd.up, 0.21 * pd.s), V(Math.cos(yaw), 0, Math.sin(yaw)), pd.up);
    g.applyMatrix4(mtx); ground(g, 0); p.add(m, g);
    if (pd.lvl === 2 && lod < 2) for (let k = 0; k < 3; k++) { if (r() < 0.4) continue; const f = ball(0.03, 1); f.scale(1, 1.4, 1); const at = pd.c.clone().addScaledVector(pd.up, 0.44 * pd.s).add(V(R2(r, -0.08, 0.08), 0, R2(r, -0.03, 0.03))); f.translate(at.x, at.y, at.z); p.add(m, paint(f, (_x, n) => leafVC(C("#9a3a5a").multiplyScalar(0.8 + 0.3 * Math.max(0, n.y))))); }
  }
  return done(p, "veg_cactus_prickly_pear");
});

// ---------------- 15. lavender bush ----------------
reg("veg_lavender_bush", "Lavender bush (grey-green mound, purple spikes)", ["lavender", "garden", "herb", "mediterranean", "border", "instanced"], { settings: ["suburban", "rural", "palace"], regions: ["mediterranean", "western_europe"], seasons: ["summer"], size: [0.8, 0.65, 0.8], notes: "mound inked, stems + spikes NOINK" }, (ctx) => {
  const { r, lod, season } = ctxOf("lavender", ctx), p = new Parts(), mb = leafMat(0.05, false), ms = leafMat(0.35, true, 1.5);
  const W = R2(r, 0.32, 0.4), mound = clumpGeo(W, lod === 0 ? 4 : lod === 1 ? 3 : 1, r, { squash: [1, 0.55, 1], bumps: 12, bumpH: [0.08, 0.16] });
  mound.translate(0, W * 0.38, 0); ground(mound, 0);
  p.add(mb, paint(mound, (q, n) => leafVC(mixC(C("#4c5e48"), C("#9aa88c"), 0.35 + 0.35 * n.y + 0.4 * (fbm3(q.x * 9, q.y * 9, q.z * 9, 2) - 0.5)).multiplyScalar(0.7 + 0.3 * sm(0, 0.2, q.y)))));
  const ns = lod === 0 ? 72 : lod === 1 ? 44 : 18, bloom = season === "summer" || season === "spring";
  for (let i = 0; i < ns; i++) {
    const a = r() * 6.28, rr = Math.sqrt(r()) * W * 0.85, b = V(Math.cos(a) * rr * 0.6, W * 0.3, Math.sin(a) * rr * 0.6), h = R2(r, 0.25, 0.4), out = 0.2 + rr / W;
    const top = b.clone().add(V(Math.cos(a) * out * h * 0.6, h, Math.sin(a) * out * h * 0.6));
    p.add(ms, stem([b, b.clone().lerp(top, 0.5), top], 0.003, 0.002, C("#7a8a6a"), 3), { noInk: true });
    const sp = ball(0.016, lod === 0 ? 1 : 0); sp.scale(1, 4, 1); sp.translate(top.x, top.y + 0.04, top.z);
    p.add(ms, paint(sp, (q) => leafVC(bloom ? mixC(C("#5a4a8a"), C("#9a86c8"), sm(top.y, top.y + 0.08, q.y) + 0.15 * r()) : C("#8a8a7a"))), { noInk: true });
  }
  return done(p, "veg_lavender_bush");
});

// ---------------- 16. flower bed ----------------
reg("veg_flower_bed", "Flower bed (timber edging, soil, rows of tulips / marigolds)", ["flowers", "garden", "bed", "park", "school", "formal"], { settings: ["suburban", "urban", "school", "palace", "rural"], seasons: ["spring", "summer"], size: [2.1, 0.5, 1.0], materials: ["mat_soil", "mat_wood_weathered"], notes: "edging + soil inked, plants NOINK; 2.0 x 0.9 m along x" }, (ctx) => {
  const { r, lod } = ctxOf("flower_bed", ctx), p = new Parts(), m = leafMat(0.25, true, 1.5);
  const Wd = 2.0, Dp = 0.9, cols = [["#c0392a", "#d8b03a"], ["#c85a8a", "#ece6d8"], ["#7a5aa8", "#e0b83a"], ["#d8683a", "#e6c24a"]][Math.floor(r() * 4)];
  const kind = r() < 0.5 ? "tulip" : "cosmos";
  const nx = lod === 0 ? 9 : lod === 1 ? 6 : 4, nz = 3;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -Wd / 2 + 0.15 + (i + 0.5) * ((Wd - 0.3) / nx) + R2(r, -0.05, 0.05), z = -Dp / 2 + 0.15 + (j + 0.5) * ((Dp - 0.3) / nz) + R2(r, -0.04, 0.04), b = V(x, 0.07, z);
    const h = R2(r, 0.28, 0.4), top = b.clone().add(V(R2(r, -0.03, 0.03), h, R2(r, -0.03, 0.03)));
    p.add(m, stem([b, b.clone().lerp(top, 0.5), top], 0.005, 0.003, C("#4e6e34")), { noInk: true });
    for (let k = 0; k < 2; k++) { const az = r() * 6.28, g = leafGeo(0.2, 0.05, { segs: 2, shape: "strap", fold: 0.3, droop: 0.06, cols: [C("#3a5a2c"), C("#6a8a4a")] }); g.applyMatrix4(frame(b, V(Math.cos(az), 1.6, Math.sin(az)))); p.add(m, recolor(g), { noInk: true }); }
    const col = jit(C(cols[(i + j) % 5 === 0 ? 1 : 0]), r, 0.01, 0.05, 0.04);
    for (const g of flowerHead(top, V(R2(r, -0.2, 0.2), 1, R2(r, -0.2, 0.2)), kind as "tulip", col, C("#3a3228"), kind === "tulip" ? 0.05 : 0.04, r, lod)) p.add(m, softNormals(g, 0.25), { noInk: true });
  }
  const g = new THREE.Group();
  g.add(M(box(Wd - 0.08, 0.07, Dp - 0.08), mat("mat_soil")));
  for (const [w, d, x, z] of [[Wd, 0.06, 0, Dp / 2 - 0.03], [Wd, 0.06, 0, -Dp / 2 + 0.03], [0.06, Dp - 0.12, Wd / 2 - 0.03, 0], [0.06, Dp - 0.12, -Wd / 2 + 0.03, 0]] as const)
    g.add(M(bbox(w, 0.14, d, 0.012), mat("mat_wood_weathered"), [x, 0, z], [0, 0, R2(r, -0.015, 0.015)]));
  return done(p, "veg_flower_bed", (o) => o.add(g));
});

// ---------------- 17. ivy patch (walls) ----------------
reg("veg_ivy_patch", "Ivy patch climbing a wall (back at z = 0, faces +z)", ["ivy", "climber", "wall", "facade", "old", "garden"], { settings: ["suburban", "urban", "rural", "palace", "school"], regions: ["western_europe", "global"], seasons: ["spring", "summer", "autumn", "winter"], size: [1.8, 2.4, 0.16], notes: "place flush against a wall (asset back = z 0); NOINK leaves, vines inked" }, (ctx) => {
  const { r, lod, season } = ctxOf("ivy", ctx), p = new Parts(), m = leafMat(0.01, true, 1.5), vm = leafMat(0.012, false, 1.6);
  const Wd = R2(r, 1.4, 1.9), H = R2(r, 1.9, 2.5), P = pal(season === "autumn" ? ["#4a2a1a", "#8a3a22", "#c06a3a"] : ["#1f3a22", "#3c5e34", "#74905a"]);
  const nV = Math.round(R2(r, 3, 5)), dens = lod === 0 ? 1 : lod === 1 ? 0.5 : 0.22, off = r() * 50;
  const leafAt = (at: THREE.Vector3) => {
    const s = R2(r, 0.09, 0.15) * (1 - 0.3 * at.y / H), tilt = R2(r, -0.9, 0.9), dir = V(Math.sin(tilt) * 0.6, -0.35, 1).normalize().applyAxisAngle(V(0, 0, 1), tilt * 0.5);
    const g = leafGeo(s, s * 0.95, { segs: lod === 0 ? 3 : 2, shape: "heart", fold: 0.15, droop: -s * 0.1, cols: [jit(ramp(P, R2(r, 0.25, 0.55)), r, 0.015, 0.05, 0.05), jit(ramp(P, R2(r, 0.5, 0.95)), r, 0.015, 0.05, 0.05)], rib: 1.15 });
    // leaf points up/sideways along the wall, face toward +z (away from the wall)
    g.applyMatrix4(frame(at.clone().add(V(0, 0, 0.02)), V(dir.x, 0.25 + dir.y, 0.05).normalize(), V(0, 0, 1)));
    p.add(m, softNormals(recolor(g), 0.0), { noInk: true });
  };
  for (let v = 0; v < nV; v++) {
    let x = L(-Wd / 2, Wd / 2, (v + 0.5) / nV) + R2(r, -0.15, 0.15), y = 0, z = 0.025;
    const pts: THREE.Vector3[] = [V(x, 0.0, z)], top = H * R2(r, 0.7, 1.0);
    while (y < top) { y += 0.18; x += R2(r, -0.12, 0.12) + 0.35 * (noise3(off + v, y, 0, 3) - 0.5); x = Math.max(-Wd / 2, Math.min(Wd / 2, x)); pts.push(V(x, y, z + R2(r, -0.005, 0.01))); }
    p.add(vm, paint(otube(pts, (t) => L(0.014, 0.005, t), 4, pts.length * 2, 0.02), () => leafVC(C("#5a4632"))));
    const cv = new THREE.CatmullRomCurve3(pts);
    const nLe = Math.round(cv.getLength() * 36 * dens);
    for (let k = 0; k < nLe; k++) { const at = cv.getPointAt(r()); at.x += R2(r, -0.12, 0.12) * (1 - at.y / H * 0.5); at.y += R2(r, -0.06, 0.06); leafAt(at); }
    // side shoots fill between vines
    for (let s = 0; s < 3; s++) { const b = cv.getPointAt(R2(r, 0.1, 0.8)), d = r() < 0.5 ? -1 : 1, n2 = Math.round(10 * dens); for (let k = 0; k < n2; k++) { const u = k / Math.max(1, n2); leafAt(V(b.x + d * u * 0.35, b.y + u * 0.15 + R2(r, -0.05, 0.05), 0.025)); } }
  }
  return done(p, "veg_ivy_patch");
});

// ---------------- 18. potted plant ----------------
reg("veg_potted_plant", "Potted house plant (terracotta pot; broadleaf / snake plant / mini ficus by seed)", ["potted", "interior", "houseplant", "office", "home", "school"], { settings: ["interior", "urban", "suburban", "school"], seasons: ["spring", "summer", "autumn", "winter"], size: [0.45, 0.85, 0.45], materials: ["mat_soil"], notes: "seed % 3 picks the plant type; ink on; no wind (indoors)" }, (ctx) => {
  const { r, lod } = ctxOf("potted", ctx), p = new Parts(), m = leafMat(0, true), seed = ctx.seed ?? 1, type = seed % 3;
  const pr = R2(r, 0.15, 0.2), ph = R2(r, 0.26, 0.34), potHex = ["#b5653e", "#d8cfc0", "#5e7a8a", "#a85a3a"][Math.floor(r() * 4)];
  const pot = latheGeo([[pr * 0.72, 0], [pr * 0.78, 0.01], [pr * 0.95, ph * 0.85], [pr * 1.05, ph * 0.86], [pr * 1.06, ph], [pr * 0.96, ph], [pr * 0.92, ph * 0.9]], lod === 0 ? 28 : 16);
  const potM = tintMat(potHex, "ceramic", 0);
  p.add(potM, paint(pot, (q) => { const k = 0.72 + 0.28 * sm(0, ph * 0.5, q.y); return [k, k, k]; }));
  const top = ph * 0.9;
  const Pp = pal(type === 1 ? ["#2a4a30", "#4a7048", "#a8b878"] : ["#24442a", "#3e6a3a", "#86a868"]);
  if (type === 0) { // broadleaf
    const n = Math.round(R2(r, 7, 11));
    for (let i = 0; i < n; i++) {
      const az = i * 2.4 + r() * 0.5, el = R2(r, 0.5, 1.3), len = R2(r, 0.3, 0.55), d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      const b = V(Math.cos(az) * 0.03, top, Math.sin(az) * 0.03), e = b.clone().addScaledVector(d, len);
      p.add(m, stem([b, b.clone().lerp(e, 0.5).add(V(0, 0.04, 0)), e], 0.006, 0.004, Pp[1]));
      const ll = R2(r, 0.18, 0.28), g = leafGeo(ll, ll * 0.75, { segs: lod === 0 ? 4 : 2, shape: "heart", fold: 0.2, droop: ll * 0.3, cols: [jit(Pp[1], r), jit(Pp[2], r)], rib: 1.2 });
      g.applyMatrix4(frame(e, V(d.x, d.y - 0.5, d.z).normalize(), UP)); p.add(m, recolor(g));
    }
  } else if (type === 1) { // snake plant: upright banded straps
    const n = Math.round(R2(r, 7, 11));
    for (let i = 0; i < n; i++) {
      const az = r() * 6.28, rr = R2(r, 0, pr * 0.6), b = V(Math.cos(az) * rr, top, Math.sin(az) * rr), h = R2(r, 0.4, 0.65), lean = R2(r, 0.05, 0.25);
      const g = blade(b, az, h, lean, R2(r, 0.05, 0.07), Pp[0], Pp[1], lod === 0 ? 5 : 3, 0.6);
      paint(g, (q) => { const band = Math.sin((q.y - top) * 55 + az * 3) > 0.55 ? 1.25 : 1; return leafVC(ramp(Pp, 0.35 + 0.2 * (q.y - top) / h).multiplyScalar(band)); });
      p.add(m, g);
    }
  } else { // mini ficus tree
    const h = R2(r, 0.5, 0.7), tpt = V(R2(r, -0.04, 0.04), top + h, R2(r, -0.04, 0.04));
    p.add(windMat(mat("mat_bark_oak"), 0), paint(otube([V(0, top - 0.02, 0), V(0.02, top + h * 0.5, -0.01), tpt], (t) => L(0.025, 0.012, t), 6, 5, 0.03), () => [1.4, 1.3, 1.2]));
    for (let i = 0; i < 4; i++) { const g = clumpGeo(R2(r, 0.13, 0.18), lod === 0 ? 4 : 2, r, { bumps: 9 }); const a = i * 1.9; g.translate(tpt.x + Math.cos(a) * 0.1 * (i ? 1 : 0), tpt.y + (i ? -0.03 : 0.06), tpt.z + Math.sin(a) * 0.1 * (i ? 1 : 0)); p.add(m, paint(g, (q, n) => leafVC(ramp(Pp, Math.max(0, Math.min(1, 0.35 + 0.3 * n.y + 0.4 * (fbm3(q.x * 9, q.y * 9, q.z * 9, 2) - 0.5))))))); }
  }
  const soil = M(new THREE.CylinderGeometry(pr * 0.95, pr * 0.95, 0.02, 20).translate(0, top - 0.01, 0), mat("mat_soil"));
  return done(p, "veg_potted_plant", (o) => o.add(soil));
});

// ---------------- 19. mushrooms / forest floor ----------------
reg("veg_mushroom_cluster", "Forest-floor cluster (moss mound, mushrooms, leaf litter, twig)", ["mushroom", "forest", "floor", "fairy", "autumn"], { settings: ["wild", "rural"], seasons: ["spring", "summer", "autumn"], size: [0.7, 0.22, 0.6], notes: "ink on; seed picks fly agaric / bolete / tan clusters" }, (ctx) => {
  const { r, lod } = ctxOf("mushrooms", ctx), p = new Parts(), m = leafMat(0, false), type = Math.floor(r() * 3);
  const moss = clumpGeo(0.28, lod === 0 ? 4 : 2, r, { squash: [1.2, 0.28, 1], bumps: 8, bumpH: [0.06, 0.12] }); ground(moss, 0);
  p.add(m, paint(moss, (q, n) => leafVC(mixC(C("#34502a"), C("#7a9448"), 0.3 + 0.4 * n.y + 0.5 * (fbm3(q.x * 12, q.y * 12, q.z * 12, 2) - 0.5)))));
  const n = Math.round(R2(r, 3, 7)), capC = [C("#b8362a"), C("#7a4a2a"), C("#c8a87a")][type], stemC = C(type === 1 ? "#cdb88e" : "#e8dfcc");
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = R2(r, 0.05, 0.3), x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.8, s = R2(r, 0.6, 1.2) * (type === 2 ? 0.6 : 1);
    const sh = 0.13 * s, sr = (type === 1 ? 0.03 : 0.018) * s, gy = Math.max(0, 0.075 * (1 - (rr / 0.32) ** 2)) - 0.01;
    const st = latheGeo([[sr * 1.4, 0], [sr, sh * 0.3], [sr * 0.9, sh], [0.001, sh]], lod === 0 ? 10 : 6); st.translate(x, gy, z);
    p.add(m, paint(st, () => leafVC(stemC)));
    const cr = (type === 1 ? 0.085 : 0.075) * s, cap = latheGeo([[0.001, cr * (type === 0 ? 0.75 : 0.7)], [cr * 0.5, cr * 0.62], [cr * 0.9, cr * 0.32], [cr, 0.0], [cr * 0.85, -cr * 0.08], [sr, -cr * 0.05]], lod === 0 ? 16 : 8);
    const tilt = new THREE.Matrix4().makeRotationAxis(V(Math.sin(a), 0, -Math.cos(a)), R2(r, -0.2, 0.2));
    cap.applyMatrix4(tilt); cap.translate(x, gy + sh, z);
    p.add(m, paint(cap, (q, nn) => { const dot = type === 0 && nn.y > 0.2 && noise3(q.x * 90, q.y * 90, q.z * 90, 5) > 0.74 ? 1 : 0; return leafVC(nn.y < -0.3 ? C("#e8dcc4") : dot ? C("#ece6d8") : capC.clone().multiplyScalar(0.8 + 0.3 * nn.y)); }));
  }
  const nl = lod === 0 ? 14 : 6;
  for (let i = 0; i < nl; i++) { const a = r() * 6.28, rr = R2(r, 0.15, 0.4), ll = R2(r, 0.05, 0.08), g = leafGeo(ll, ll * 0.6, { segs: 2, shape: "oval", fold: 0.15, droop: -0.01, cols: [jit(C("#9a5a2a"), r, 0.03, 0.08, 0.08), jit(C("#c88a3a"), r, 0.03, 0.08, 0.08)] }); g.applyMatrix4(frame(V(Math.cos(a) * rr, 0.012, Math.sin(a) * rr * 0.8), V(Math.cos(a * 3), 0.05, Math.sin(a * 3)), UP)); p.add(m, recolor(g)); }
  const ta = r() * 6.28; p.add(m, paint(otube([V(Math.cos(ta) * 0.3, 0.015, Math.sin(ta) * 0.2), V(0, 0.03, 0), V(-Math.cos(ta) * 0.25, 0.02, -Math.sin(ta) * 0.25)], (t) => L(0.014, 0.008, t), 5, 4, 0.02), () => leafVC(C("#6a5038"))));
  return done(p, "veg_mushroom_cluster");
});

// ---------------- 20. lily pads ----------------
reg("veg_lily_pads", "Lily pads with water-lily flowers (floats at the water line, y = 0)", ["water", "pond", "lily", "lotus", "floating"], { settings: ["wild", "rural", "palace", "suburban"], regions: ["global", "east_asia"], seasons: ["spring", "summer", "autumn"], size: [1.7, 0.12, 1.6], notes: "origin = water surface; NOINK pads, flowers inked" }, (ctx) => {
  const { r, lod } = ctxOf("lily", ctx), p = new Parts(), m = leafMat(0.15, true, 1.0), mf = leafMat(0.05, false);
  const n = Math.round(R2(r, 6, 11) * (lod === 2 ? 0.6 : 1)), P = pal(["#2c4a2a", "#4f7440", "#8ea866"]);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = Math.sqrt(r()) * 0.7, x = Math.cos(a) * rr, z = Math.sin(a) * rr, R = R2(r, 0.1, 0.26), notch = r() * 6.28, seg = lod === 0 ? 20 : 10;
    const pos: number[] = [x, 0.012, z], cols: number[] = [...leafVC(ramp(P, 0.45))], idx: number[] = [];
    for (let k = 0; k <= seg; k++) { const aa = notch + 0.25 + (k / seg) * (Math.PI * 2 - 0.5), rad = R * (1 + 0.04 * Math.sin(aa * 5)); pos.push(x + Math.cos(aa) * rad, 0.006 + 0.012 * r(), z + Math.sin(aa) * rad); cols.push(...leafVC(jit(ramp(P, R2(r, 0.35, 0.7)), r, 0.01, 0.03, 0.04))); }
    for (let k = 0; k < seg; k++) idx.push(0, k + 2, k + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
    p.add(m, g, { noInk: true, cast: false });
  }
  const nf = lod === 2 ? 1 : Math.round(R2(r, 1, 3)), fc = C(r() < 0.5 ? "#ece6d8" : "#e6b4c4");
  for (let i = 0; i < nf; i++) {
    const at = V(R2(r, -0.5, 0.5), 0.02, R2(r, -0.5, 0.5));
    for (const [ring, k, lift] of [[0, 8, 0.6], [1, 6, 1.4], [2, 5, 2.4]] as const) for (let j = 0; j < k; j++) {
      const aa = (j / k) * 6.28 + ring * 0.4, ll = 0.07 - ring * 0.012, g = leafGeo(ll, ll * 0.42, { segs: 2, shape: "lance", fold: -0.3, droop: -ll * 0.2, cols: [fc.clone().multiplyScalar(0.85), fc] });
      g.applyMatrix4(frame(at, V(Math.cos(aa), lift * 0.5, Math.sin(aa)), UP)); p.add(mf, recolor(g));
    }
    const h = ball(0.016, 1); h.translate(at.x, at.y + 0.025, at.z); p.add(mf, paint(h, () => leafVC(C("#d8b03a"))));
  }
  return done(p, "veg_lily_pads", undefined, false);
});

// ---------------- 21. ground cover (clover + tiny flowers) ----------------
reg("veg_groundcover_clover", "Ground cover: clover, tiny daisies and moss tufts (lawn detail layer)", ["ground_cover", "clover", "lawn", "meadow", "instanced"], { settings: ["rural", "suburban", "school", "wild"], seasons: ["spring", "summer", "autumn"], size: [0.6, 0.08, 0.6], notes: "NOINK; dense low layer that breaks up flat lawn textures; scatter minDist 0.35-0.6" }, (ctx) => {
  const { r, lod } = ctxOf("clover", ctx), p = new Parts(), m = leafMat(0.2, true, 1.2);
  const P = pal(([["#2e4a28", "#557a40", "#92aa6a"], ["#34482a", "#5e7444", "#a0a872"]] as [string, string, string][])[Math.floor(r() * 2)]);
  const n = lod === 0 ? 30 : lod === 1 ? 18 : 8;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, rr = Math.sqrt(r()) * 0.28, b = V(Math.cos(a) * rr, 0, Math.sin(a) * rr), h = R2(r, 0.02, 0.06), c = jit(mixC(P[1], P[2], r()), r, 0.015, 0.05, 0.06);
    for (let k = 0; k < 3; k++) { const az = r() * 0.3 + (k / 3) * 6.28, s = R2(r, 0.022, 0.032), g = leafGeo(s, s * 0.95, { segs: 2, shape: "heart", fold: 0.1, droop: s * 0.2, cols: [c.clone().multiplyScalar(0.8), c] }); g.applyMatrix4(frame(b.clone().add(V(0, h, 0)), V(Math.cos(az), 0.3, Math.sin(az)), UP)); p.add(m, softNormals(recolor(g), 0.6), { noInk: true, cast: false }); }
  }
  for (let i = 0; i < (lod === 2 ? 1 : 4); i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 0.25, top = V(Math.cos(a) * rr, R2(r, 0.05, 0.08), Math.sin(a) * rr); for (const g of flowerHead(top, UP.clone(), "daisy", C(r() < 0.6 ? "#ece6d8" : "#e6c24a"), C("#d8a83a"), 0.012, r, lod)) p.add(m, softNormals(g, 0.5), { noInk: true, cast: false }); }
  return done(p, "veg_groundcover_clover");
});
