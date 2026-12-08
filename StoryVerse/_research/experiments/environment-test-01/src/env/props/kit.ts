// Props & vehicles construction kit (owned by the props agent). Local helpers on top of core/geom + the material
// library: a seeded builder, grain-aligned planks, nails, hoops, torus/ring with metre UVs, a transparent library-glass
// variant (twoTone, P3-compatible), muted palettes and anchor constructors. Nothing here edits lead-owned files.
import * as THREE from "three";
import { M, box, bbox, cyl, lathe, tube, extrude, taper, blobGeo } from "../core/geom";
import { mat, colorMat, type Finish } from "../materials/library";
import { rng, seedOf, type Rng } from "../core/rand";
import { register } from "../core/registry";
import { HEADLESS } from "../core/tex";
import { twoTone } from "../../videos/school/shade";
import type { Anchor, BuildCtx, MeshEntry, V3 } from "../core/types";

export { M, box, bbox, cyl, lathe, tube, extrude, taper, blobGeo, mat };
export const PI = Math.PI, TAU = Math.PI * 2, D2R = Math.PI / 180;

/** seeded build context: group, rng, lod-aware segment counts, helpers to add meshes */
export class Kit {
  g = new THREE.Group();
  r: Rng; lod: 0 | 1 | 2; fine: boolean; far: boolean; params: Record<string, unknown>;
  constructor(ctx: BuildCtx, salt: string) {
    this.r = rng(seedOf(salt, ctx.seed)); this.lod = ctx.lod ?? 1; this.fine = this.lod === 0; this.far = this.lod === 2; this.params = ctx.params ?? {};
  }
  /** segments scaled by lod */
  seg(n: number, min = 3) { return Math.max(min, Math.round(n * [1, 0.7, 0.45][this.lod])); }
  /** symmetric jitter in [-a, a] */
  j(a: number) { return (this.r() * 2 - 1) * a; }
  range(a: number, b: number) { return a + (b - a) * this.r(); }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.r() * a.length) % a.length]; }
  chance(p: number) { return this.r() < p; }
  add(geo: THREE.BufferGeometry, m: THREE.Material, pos?: V3, rot?: V3, parent?: THREE.Object3D) { const o = M(geo, m, pos, rot); (parent ?? this.g).add(o); return o; }
  /** string / number param with default */
  p<T>(k: string, d: T): T { const v = this.params[k]; return (v === undefined ? d : v) as T; }
  done(anchors?: Anchor[]) { if (anchors) this.g.userData.anchors = anchors; return this.g; }
}

// ---------------- geometry ----------------
/** torus with metre UVs; axis = y (ring lies in the xz plane) */
export const torus = (R: number, r: number, radial = 8, tubular = 24, arc = TAU) => {
  const g = new THREE.TorusGeometry(R, r, radial, tubular, arc).rotateX(PI / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * arc * R, uv.getY(i) * TAU * r);
  return g;
};
/** flat hoop band (barrel hoops, rims): radius r at height y0..y0+h, thickness t, axis y */
export const hoop = (r: number, h: number, t = 0.006, seg = 24) => lathe([[r, 0], [r + t, 0.001], [r + t, h - 0.001], [r, h], [r, 0]], seg);
/** plank long along x (len), height `wid` (y), thickness `th` (z). UVs remapped so the slat sits on ONE painted
 *  board of the library wood texture (no seams running through a modelled slat); origin bottom centre */
export const plank = (len: number, wid: number, th: number, r: Rng, bevel = 0.006, boardW = 0.16) => {
  const g = bbox(len, wid, th, bevel, 1);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  let v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < uv.count; i++) { v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i)); }
  const k = Math.floor(r() * 12), base = k * boardW + boardW * 0.14, span = boardW * 0.72, du = r() * 3;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + du, base + ((uv.getY(i) - v0) / Math.max(1e-4, v1 - v0)) * span);
  return g;
};
/** plank centred at the origin lying FLAT (long x, width z, thickness y) */
export const slatFlat = (len: number, wid: number, th: number, r: Rng, bevel = 0.005) => plank(len, wid, th, r, bevel).translate(0, -wid / 2, 0).rotateX(PI / 2);
/** plank centred at the origin standing on edge (long x, width y, thickness z) */
export const slatEdge = (len: number, wid: number, th: number, r: Rng, bevel = 0.005) => plank(len, wid, th, r, bevel).translate(0, -wid / 2, 0);
/** plank centred at the origin standing UPRIGHT (long y, width x, thickness z) */
export const slatUp = (len: number, wid: number, th: number, r: Rng, bevel = 0.005) => plank(len, wid, th, r, bevel).translate(0, -wid / 2, 0).rotateZ(PI / 2);
/** rectangle with a semicircular (or segmental) top: [x, y] points, base on y = 0 */
export const archPts = (w: number, h: number, n = 10, rise = w / 2): [number, number][] => {
  const pts: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h - rise]];
  for (let i = 1; i < n; i++) { const a = (i / n) * PI; pts.push([(Math.cos(a) * w) / 2, h - rise + Math.sin(a) * rise]); }
  pts.push([-w / 2, h - rise]);
  return pts;
};
/** cylinder lying along x (axles, logs, rolled things), origin centre */
export const cylX = (r0: number, r1: number, len: number, seg = 12) => cyl(r0, r1, len, seg).translate(0, -len / 2, 0).rotateZ(-PI / 2);
export const cylZ = (r0: number, r1: number, len: number, seg = 12) => cyl(r0, r1, len, seg).translate(0, -len / 2, 0).rotateX(PI / 2);
/** sphere with metre-ish UVs */
export const sphere = (r: number, w = 16, h = 10, phiLen = TAU, thetaLen = PI) => {
  const g = new THREE.SphereGeometry(r, w, h, 0, phiLen, 0, thetaLen);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * r, uv.getY(i) * PI * r);
  return g;
};
/** small nail / rivet heads at local points (lod 0 and 1 only) */
export const nails = (K: Kit, pts: V3[], r = 0.007, m: THREE.Material = colorMat("#3a3634", "metal"), axis: "x" | "y" | "z" = "z", parent?: THREE.Object3D) => {
  if (K.far) return;
  for (const p of pts) {
    const g = cyl(r, r * 1.1, 0.006, K.fine ? 6 : 5);
    if (axis === "z") g.rotateX(PI / 2); else if (axis === "x") g.rotateZ(PI / 2);
    K.add(g, m, p, undefined, parent);
  }
};
/** a line of points between a and b */
export const along = (a: V3, b: V3, n: number): V3[] => Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0.5 : i / (n - 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; });
/** rotate a geometry so its +y axis points along `dir` (normalised) */
export const alignY = (g: THREE.BufferGeometry, dir: V3) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()); return g.applyQuaternion(q); };
/** rod between two points (cylinder), for legs, spokes, braces */
export const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 8) => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
  return alignY(cyl(r1, r0, L, seg), d).translate(...a);
};
/** square-section beam between two points (bevelled), for frames, braces, shafts */
export const beam = (a: V3, b: V3, w: number, t: number, bevel = 0.004) => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
  // grain runs along the beam (plank UV remap), seeded from the endpoints so builds stay deterministic
  const g = plank(L, w, t, rng(Math.round((a[0] * 7.1 + a[1] * 13.3 + a[2] * 17.9 + b[0] * 3.7) * 1000)), bevel).translate(0, -w / 2, 0).rotateZ(PI / 2).translate(0, L / 2, 0);
  return alignY(g, d).translate(...a);
};

// ---------------- materials ----------------
const glassCache = new Map<string, THREE.Material>();
/** transparent variant of the LIBRARY glass (mat_glass_clear texture), twoTone-shaded, depthWrite off (lands on the
 *  NOINK layer via noInkFallback, so the ink pass outlines the interior seen through it, not the pane) */
export const glassMat = (tint = "#b8d0de", opacity = 0.42) => {
  const key = tint + opacity;
  let m = glassCache.get(key);
  if (m) return m;
  const lib = mat("mat_glass_clear") as THREE.MeshPhongMaterial;
  if (HEADLESS()) m = lib;
  else {
    const p = new THREE.MeshPhongMaterial({ map: lib.map, color: tint, specular: new THREE.Color("#ffffff"), shininess: 90, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    m = twoTone(p); m.name = "props_glass_" + key;
  }
  glassCache.set(key, m);
  return m;
};
export const C = (hex: string, f: Finish = "paint") => colorMat(hex, f);
/** muted, P3-calibrated palettes (never pure white/black, never fully saturated) */
export const PAL = {
  paint: ["#4f6a8a", "#a8463a", "#4f6e52", "#c9a259", "#3f7f86", "#7a4f6e", "#8a6a4a", "#5d6f7e"],
  car: ["#3f7f86", "#a8463a", "#c9a76a", "#5b7aa4", "#6e8a5a", "#e3d6bd", "#8a3e46", "#4b5a6a"],
  pastel: ["#e3d6bd", "#c9d6c8", "#e6c9a8", "#c8d2dc"],
  iron: "#3a3836", dark: "#2e2a2c", rubber: "#2f2c30", chrome: "#c9cdd0", brass: "#c49a4a", cream: "#ece6d8",
  fabric: ["#9a4a3a", "#4a6a8a", "#6a7a4a", "#b08a4a", "#5a4a6a", "#3f5a52"],
  fruit: { apple: ["#b4483a", "#c25a3e", "#9a3a32"], orange: ["#d68a3a", "#e09a42"], pear: ["#b7b04a", "#a8a84e"], lemon: ["#d9c24e"] },
};
export const WOODS = ["mat_wood_oak_planks", "mat_wood_pine_boards", "mat_wood_weathered"] as const;

// ---------------- anchors ----------------
/** carryable grip: pos = where the fist closes on the handle; dir = wrist -> fingertips while gripping (the motion
 *  tools' HandGoal.at = pos - dir * 0.45 * handLength, pose "grip"); data.carry: hang | hold | two_hand | push | drag;
 *  data.axis: handle axis in the asset frame (x|y|z); data.pair: the other hand's grip id for two-handed carries */
export const grip = (id: string, pos: V3, dir: V3, carry: string, axis = "x", extra: Record<string, number | string> = {}): Anchor =>
  ({ id, kind: "grip", pos, dir, data: { pose: "grip", carry, axis, ...extra } });
export const sitA = (id: string, pos: V3, dir: V3 = [0, 0, 1], extra: Record<string, number | string> = {}): Anchor => ({ id, kind: "sit", pos, dir, data: { seatH: pos[1], ...extra } });
export const placeA = (id: string, pos: V3, w: number, d: number): Anchor => ({ id, kind: "place", pos, data: { w, d } });
export const useA = (id: string, pos: V3, dir: V3, action: string, extra: Record<string, number | string> = {}): Anchor => ({ id, kind: "use", pos, dir, data: { action, ...extra } });
export const standA = (id: string, pos: V3, dir: V3, extra: Record<string, number | string> = {}): Anchor => ({ id, kind: "stand", pos, dir, data: extra });
export const lookA = (id: string, pos: V3): Anchor => ({ id, kind: "look", pos });

// ---------------- registration ----------------
type Def = Omit<MeshEntry, "kind" | "category" | "source" | "prototype" | "build"> & { build: (K: Kit) => THREE.Object3D };
/** register a prop (category from the id prefix: prop_ -> prop, veh_ -> vehicle) */
export const def = (d: Def) => {
  const category = d.id.startsWith("veh_") ? "vehicle" : "prop";
  const { build, ...meta } = d;
  return register<MeshEntry>({ kind: "mesh", category, source: "original", prototype: true, ...meta,
    build: (ctx) => { const K = new Kit(ctx, d.id); const o = build(K); o.name = d.id; if (d.anchors && !o.userData.anchors) o.userData.anchors = d.anchors; return o; } })[0];
};
/** upright timber post with grain running along its length, base at y = 0 */
export const post = (h: number, w: number, d: number, r: Rng, bevel = 0.008) => slatUp(h, w, d, r, bevel).translate(0, h / 2, 0);
