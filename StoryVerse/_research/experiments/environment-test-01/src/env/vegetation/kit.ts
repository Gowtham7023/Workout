// Vegetation toolkit (vegetation agent): material wrappers (wind + vertex colour), per-material geometry buckets that
// merge into ONE mesh per material (cheap to instance), painted-look colour helpers, and the shape primitives every
// plant is made of: bumpy foliage clumps (union of rounded caps -> cauliflower silhouettes with ink folds), organic
// tubes with radius functions (trunk flare, root buttresses), shaped leaves, grass blades and flattened strands.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "../../videos/school/shade";
import { withWind } from "../core/uniforms";
import { mat, colorMat, type Finish } from "../materials/library";
import { fbm3, noise3, type Rng } from "../core/rand";
import type { V3 } from "../core/types";

/** ink layer to skip (mirrors videos/school/ink.ts NOINK = 3; imported by value here so headless tools never load the
 *  postprocessing module). Dense small vegetation goes on this layer: the camera draws it, the ink pass skips it. */
export const NOINK = 3;

// ---------------- materials ----------------
/** neutral leaf albedo; every foliage colour lives in the vertex colours (vc = target / base, linear) */
export const LEAF_BASE = "#c8c8c0";
const baseLin = new THREE.Color(LEAF_BASE);
const wm = new Map<string, THREE.Material>();
/** clone of a cached library material, re-wrapped in twoTone (P3 light) + optional wind + vertex colours.
 *  (withWind mutates its material, so the shared library instance is never touched.) */
export const windMat = (src: THREE.Material, amp: number, base = 0, stiff = 1.6, vc = true) => {
  const a = Math.round(amp * 4000) / 4000, key = `${src.name}|${a}|${base}|${stiff}|${vc}|${src.side}`;
  let m = wm.get(key);
  if (!m) {
    const c = (src as THREE.MeshLambertMaterial).clone();
    c.vertexColors = vc;
    twoTone(c as THREE.MeshLambertMaterial);
    m = a > 0 ? withWind(c, a, base, stiff) : c;
    m.name = src.name + "_veg"; wm.set(key, m);
  }
  return m;
};
export const leafMat = (amp: number, double = true, stiff = 1.6) => windMat(colorMat(LEAF_BASE, "leaf", { vertexColors: true, side: double ? THREE.DoubleSide : THREE.FrontSide }), amp, 0, stiff);
export const barkMat = (id: string, amp: number, stiff = 1.6) => windMat(mat(id), amp, 0, stiff);
/** a tinted colour material (flowers, fruit, pots) with vertex colours; colour = hex * vc */
export const tintMat = (hex: string, finish: Finish, amp: number, double = false, stiff = 1.6) =>
  windMat(colorMat(hex, finish, { vertexColors: true, side: double ? THREE.DoubleSide : THREE.FrontSide }), amp, 0, stiff);
/** wind amplitude for a plant of height h so the top moves ~k*h (withWind displacement ~ 0.54 * amp * y^stiff) */
export const ampFor = (h: number, k = 0.012, stiff = 1.6) => {
  const raw = (k * h) / (0.54 * Math.pow(Math.max(0.2, h), stiff));
  const q = Math.pow(1.25, Math.round(Math.log(raw) / Math.log(1.25)));   // quantised: few shader programs
  return +q.toPrecision(3);
};

// ---------------- colour ----------------
export const C = (hex: string) => new THREE.Color(hex);
export const mixC = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
/** 3-stop gradient dark (0) -> mid (0.5) -> light (1) */
export const ramp = (p: [THREE.Color, THREE.Color, THREE.Color], t: number) => t < 0.5 ? mixC(p[0], p[1], t * 2) : mixC(p[1], p[2], (t - 0.5) * 2);
/** palette from 3 hex stops; the dark stop is lifted toward the mid and kept saturated, because the P3 shade colour
 *  (cool, x0.6) already darkens shaded foliage: a near-black belly turned crowns into grey boulders in backlight */
export const pal = (h: [string, string, string]): [THREE.Color, THREE.Color, THREE.Color] => [mixC(C(h[0]), C(h[1]), 0.72).offsetHSL(0.02, 0.22, 0), C(h[1]).offsetHSL(0.01, 0.12, 0.02), C(h[2]).offsetHSL(0, 0.05, 0)];
/** colour -> vertex colour multiplier for the neutral leaf material */
export const leafVC = (c: THREE.Color): V3 => [c.r / baseLin.r, c.g / baseLin.g, c.b / baseLin.b];
/** hue / sat / light jitter */
export const jit = (c: THREE.Color, r: Rng, h = 0.02, s = 0.06, l = 0.05) => c.clone().offsetHSL((r() - 0.5) * 2 * h, (r() - 0.5) * 2 * s, (r() - 0.5) * 2 * l);

// ---------------- geometry buckets ----------------
const prep = (g: THREE.BufferGeometry) => {
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.color) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  if (!g.index) { const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  g.morphAttributes = {};
  return g;
};
/** collects geometry per material and emits one mesh per material */
export class Parts {
  private b = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; noInk: boolean; cast: boolean }>();
  add(m: THREE.Material, g: THREE.BufferGeometry, o: { mtx?: THREE.Matrix4; noInk?: boolean; cast?: boolean } = {}) {
    if (o.mtx) g.applyMatrix4(o.mtx);
    const e = this.b.get(m) ?? { geos: [], noInk: !!o.noInk, cast: o.cast ?? true };
    e.geos.push(prep(g)); this.b.set(m, e);
    return g;
  }
  build(name = "veg") {
    const out = new THREE.Group(); out.name = name;
    for (const [m, e] of this.b) {
      if (!e.geos.length) continue;
      const g = e.geos.length === 1 ? e.geos[0] : mergeGeometries(e.geos, false);
      if (!g) continue;
      g.computeBoundingSphere(); g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = e.cast; mesh.receiveShadow = true;
      if (e.noInk) mesh.layers.set(NOINK);
      out.add(mesh);
    }
    return out;
  }
}

/** paint vertex colours (function gets position, normal; returns linear colour multiplier) */
export const paint = (g: THREE.BufferGeometry, fn: (p: THREE.Vector3, n: THREE.Vector3, i: number) => V3) => {
  const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, c = new Float32Array(P.count * 3);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const v = fn(p, n, i); c[i * 3] = v[0]; c[i * 3 + 1] = v[1]; c[i * 3 + 2] = v[2]; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
};
/** blend normals toward +y (soft, ground-like two-tone shading on blades and thin leaves) */
export const softNormals = (g: THREE.BufferGeometry, k: number) => {
  const N = g.attributes.normal as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(N, i).multiplyScalar(1 - k).add(new THREE.Vector3(0, k, 0)).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  return g;
};

// ---------------- primitives ----------------
const ico = new Map<number, THREE.BufferGeometry>();
const unitIco = (detail: number) => {
  let g = ico.get(detail);
  if (!g) { const s = new THREE.IcosahedronGeometry(1, detail); s.deleteAttribute("normal"); s.deleteAttribute("uv"); g = mergeVertices(s); ico.set(detail, g); }
  return g.clone();
};
export type ClumpOpts = { leafy?: number; bumps?: number; bumpH?: [number, number]; bumpS?: [number, number]; squash?: V3; flatBottom?: number; rough?: number; up?: number };
/** foliage clump: union (max) of rounded caps over a sphere -> cumulus / cauliflower outline, creases between bumps
 *  that the ink pass draws as leaf-mass folds. R = outer radius (m), detail = icosphere subdivision (1..3). */
export const clumpGeo = (R: number, detail: number, r: Rng, o: ClumpOpts = {}) => {
  const g = unitIco(detail), P = g.attributes.position as THREE.BufferAttribute;
  const nb = o.bumps ?? 11, bh = o.bumpH ?? [0.14, 0.3], bs = o.bumpS ?? [0.45, 0.8], up = o.up ?? 0.35, sq = o.squash ?? [1, 1, 1];
  const B: { d: THREE.Vector3; h: number; s: number }[] = [];
  for (let i = 0; i < nb; i++) {
    const y = Math.min(1, Math.max(-0.75, (r() * 2 - 1) * (1 - up) + up * 0.6)), a = r() * Math.PI * 2, rr = Math.sqrt(1 - y * y);
    B.push({ d: new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), h: bh[0] + (bh[1] - bh[0]) * r(), s: bs[0] + (bs[1] - bs[0]) * r() });
  }
  const off = r() * 50, v = new THREE.Vector3(), rough = o.rough ?? 0.06, fb = o.flatBottom ?? 0.35;
  const base = 1 - (bh[0] + bh[1]) / 2 - 0.02;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    let f = base;
    for (const b of B) { const ang = Math.acos(Math.max(-1, Math.min(1, v.dot(b.d)))); if (ang < b.s) { const q = ang / b.s; f = Math.max(f, base + b.h * Math.sqrt(1 - q * q) + 0.02); } }
    f *= 1 + rough * (fbm3(v.x * 2.2 + off, v.y * 2.2, v.z * 2.2, 2) - 0.5) * 2 + (o.leafy ?? 0.035) * (noise3(v.x * 7 + off, v.y * 7, v.z * 7, 5) - 0.5) * 2;
    let x = v.x * f * sq[0], y = v.y * f * sq[1], z = v.z * f * sq[2];
    if (fb > 0 && y < -fb * sq[1]) y = -fb * sq[1] + (y + fb * sq[1]) * 0.25;        // flatter belly
    P.setXYZ(i, x * R, y * R, z * R);
  }
  g.computeVertexNormals();
  const uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) { uv[i * 2] = (Math.atan2(P.getZ(i), P.getX(i)) + Math.PI) * R; uv[i * 2 + 1] = P.getY(i); }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};

/** organic tube along a Catmull-Rom curve; rad(t, angle, point) gives the radius (flare, buttress roots, rings) */
export const otube = (pts: THREE.Vector3[], rad: (t: number, a: number, p: THREE.Vector3) => number, seg = 8, steps?: number, uvR = 0.15) => {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"), L = curve.getLength();
  const n = steps ?? Math.max(3, Math.ceil(L / 0.25));
  const fr = curve.computeFrenetFrames(n, false), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), rr = rad(t, a, p);
      pos.push(p.x + rr * (c * N.x + s * B.x), p.y + rr * (c * N.y + s * B.y), p.z + rr * (c * N.z + s * B.z));
      uv.push((j / seg) * Math.PI * 2 * uvR, t * L);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  // tip cap (small fan) so thin branch ends are closed
  const tip = curve.getPointAt(1), ti = pos.length / 3; pos.push(tip.x, tip.y, tip.z); uv.push(0, L);
  for (let j = 0; j < seg; j++) idx.push(n * (seg + 1) + j, ti, n * (seg + 1) + j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // seam fix: average normals of the duplicated seam column
  const Nn = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i <= n; i++) { const a = i * (seg + 1), b = a + seg; const x = (Nn.getX(a) + Nn.getX(b)) / 2, y = (Nn.getY(a) + Nn.getY(b)) / 2, z = (Nn.getZ(a) + Nn.getZ(b)) / 2; Nn.setXYZ(a, x, y, z); Nn.setXYZ(b, x, y, z); }
  return g;
};

/** matrix that maps local +z to `dir` and local +y as close as possible to `up`, origin at `at` */
export const frame = (at: THREE.Vector3, dir: THREE.Vector3, up = new THREE.Vector3(0, 1, 0), scale = 1) => {
  const z = dir.clone().normalize(); let x = new THREE.Vector3().crossVectors(up, z);
  if (x.lengthSq() < 1e-6) x = new THREE.Vector3().crossVectors(new THREE.Vector3(1, 0, 0), z);
  x.normalize(); const y = new THREE.Vector3().crossVectors(z, x).normalize();
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(scale), y.multiplyScalar(scale), z.multiplyScalar(scale)).setPosition(at);
};

/** shaped leaf in its local frame: from the stalk at the origin along +z (length L), width along x, face normal +y.
 *  fold = V of the midrib (m per m of half-width), droop = tip drop (m), shape: "lance" | "oval" | "heart" | "strap" */
export const leafGeo = (L: number, W: number, o: { segs?: number; fold?: number; droop?: number; shape?: "lance" | "oval" | "heart" | "strap" | "blade"; twist?: number; cols?: [THREE.Color, THREE.Color]; rib?: number } = {}) => {
  const n = o.segs ?? 4, shape = o.shape ?? "oval", fold = o.fold ?? 0.25, droop = o.droop ?? 0.2 * L, tw = o.twist ?? 0;
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  const w = (t: number) => shape === "lance" ? Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.5 : shape === "heart" ? (Math.sin(Math.PI * Math.pow(t, 0.55)) * 0.55 + (t < 0.15 ? 0.15 * (1 - t / 0.15) : 0)) : shape === "strap" ? (t < 0.85 ? 0.5 : 0.5 * (1 - (t - 0.85) / 0.15)) * (0.75 + 0.25 * (1 - t)) : shape === "blade" ? 0.5 * Math.pow(1 - t, 0.8) : Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.5;
  const c0 = o.cols?.[0] ?? new THREE.Color(1, 1, 1), c1 = o.cols?.[1] ?? c0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = t * L, hw = Math.max(0.0005, w(t) * W), y = -droop * t * t, a = tw * t;
    for (const s of [-1, 0, 1]) {
      const x = s * hw, yy = y + fold * Math.abs(x);
      pos.push(x * Math.cos(a) - yy * Math.sin(a) * s * 0, yy + x * Math.sin(a), z);
      const c = mixC(c0, c1, t), k = s === 0 ? (o.rib ?? 1.08) : 1;
      col.push(c.r * k, c.g * k, c.b * k); uv.push(x, z);
    }
  }
  for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { const a = i * 3 + s, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** curved tapered ribbon (grass blades, reeds, corn leaves) through points with a width per point, normal hint `side` */
export const ribbon = (pts: THREE.Vector3[], widths: number[], side: THREE.Vector3, cols?: THREE.Color[]) => {
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], w = widths[i] / 2;
    pos.push(p.x - side.x * w, p.y - side.y * w, p.z - side.z * w, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
    const c = cols?.[i] ?? new THREE.Color(1, 1, 1); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    uv.push(0, i / (pts.length - 1), 1, i / (pts.length - 1));
  }
  for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** simple smooth sphere-ish blob (fruit, flower hearts, berries) */
export const ball = (r: number, detail = 1) => { const g = unitIco(detail); g.scale(r, r, r); g.computeVertexNormals(); return g; };
/** lathe profile [[r,y]...] with metre-ish UVs */
export const latheGeo = (prof: [number, number][], seg = 16) => {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
  return g;
};
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rv = (r: Rng) => { const a = r() * Math.PI * 2, y = r() * 2 - 1, k = Math.sqrt(1 - y * y); return V(Math.cos(a) * k, y, Math.sin(a) * k); };

/** make a closed procedural shell's winding face outward (so FrontSide materials and back-face shadow maps work) */
export const outward = (g: THREE.BufferGeometry) => {
  g.computeVertexNormals();
  const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, c = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) c.add(new THREE.Vector3().fromBufferAttribute(P, i)); c.divideScalar(P.count);
  let s = 0; const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).sub(c); p.y = 0; n.fromBufferAttribute(N, i); n.y = 0; s += p.dot(n); }
  if (s < 0 && g.index) { const I = g.index; for (let i = 0; i < I.count; i += 3) { const t = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, t); } g.computeVertexNormals(); }
  return g;
};
