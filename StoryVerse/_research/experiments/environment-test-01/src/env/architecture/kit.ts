// Architecture kit: local helpers shared by every architectural component (owned by the architecture agent).
// Material references, oriented beams, convex-polygon tools (opening outlines, insets, clipping, line spans) and
// extruded panels whose UVs stay continuous across facets. Everything is deterministic and in metres.
import * as THREE from "three";
import { M, G, box, bbox, cyl, extrude } from "../core/geom";
import { mat, colorMat, type Finish } from "../materials/library";
import type { V3 } from "../core/types";
import { rng, type Rng } from "../core/rand";

export type Lod = 0 | 1 | 2;
/** "mat_*" library id | "#rrggbb" (paint) | "#rrggbb:finish" */
export type MatRef = string;
export const R = (m: MatRef | THREE.Material): THREE.Material => {
  if (typeof m !== "string") return m;
  if (m.startsWith("mat_")) return mat(m);
  const [hex, fin] = m.split(":");
  return colorMat(hex, (fin as Finish) || "paint");
};
export const libIds = (...refs: (MatRef | undefined)[]) => [...new Set(refs.filter((r): r is string => !!r && r.startsWith("mat_")))];

/** centred box mesh */
export const cb = (w: number, h: number, d: number, m: MatRef | THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  M(box(w, h, d, true), R(m), [x, y, z], [rx, ry, rz]);
/** centred bevelled box mesh */
export const cbb = (w: number, h: number, d: number, m: MatRef | THREE.Material, x = 0, y = 0, z = 0, bev = 0.02, rx = 0, ry = 0, rz = 0) => {
  const g = bbox(w, h, d, bev, 1); g.translate(0, -h / 2, 0);
  return M(g, R(m), [x, y, z], [rx, ry, rz]);
};
/** cylinder centred at (x,y,z) along y */
export const cy = (r0: number, r1: number, h: number, m: MatRef | THREE.Material, x = 0, y = 0, z = 0, seg = 10) => {
  const g = cyl(r0, r1, h, seg); g.translate(0, -h / 2, 0);
  return M(g, R(m), [x, y, z]);
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
/** box beam from p0 to p1 with cross-section w (sideways) x h (towards `up`) */
export const beam = (p0: V3, p1: V3, w: number, h: number, m: MatRef | THREE.Material, up: V3 = [0, 1, 0]) => {
  _a.set(...p0); _b.set(...p1); _d.subVectors(_b, _a);
  const L = _d.length(); _d.normalize();
  const u = _up.set(...up).normalize();
  if (Math.abs(u.dot(_d)) > 0.98) u.set(1, 0, 0).cross(_d).normalize().cross(_d).negate();
  const x = new THREE.Vector3().crossVectors(u, _d).normalize(), y = new THREE.Vector3().crossVectors(_d, x).normalize();
  const mesh = M(box(w, h, L, true), R(m));
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, _d));
  mesh.position.copy(_a).add(_b).multiplyScalar(0.5);
  return mesh;
};
/** cylinder rod from p0 to p1 */
export const rod = (p0: V3, p1: V3, r: number, m: MatRef | THREE.Material, seg = 6) => {
  _a.set(...p0); _b.set(...p1); _d.subVectors(_b, _a);
  const L = _d.length(), g = cyl(r, r, L, seg, true); g.translate(0, -L / 2, 0);
  const mesh = M(g, R(m));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _d.normalize());
  mesh.position.copy(_a).add(_b).multiplyScalar(0.5);
  return mesh;
};

// ---------------- convex polygon tools (xy, CCW) ----------------
export type P2 = [number, number];
export type Shape = "rect" | "round" | "segmental" | "pointed" | "circle" | "tudor";
/** opening outline: width w, height h (bottom at y = 0), arch rise for arched shapes */
export const outline = (shape: Shape, w: number, h: number, rise?: number, segs = 10): P2[] => {
  const hw = w / 2;
  if (shape === "rect") return [[-hw, 0], [hw, 0], [hw, h], [-hw, h]];
  if (shape === "circle") { const pts: P2[] = []; const n = segs * 2; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; pts.push([Math.cos(a) * hw, h / 2 + Math.sin(a) * h / 2]); } return pts; }
  const pts: P2[] = [[-hw, 0], [hw, 0]];
  if (shape === "round") {
    const s = Math.max(0.01, h - hw);
    for (let i = 0; i <= segs; i++) { const a = (i / segs) * Math.PI; pts.push([Math.cos(a) * hw, s + Math.sin(a) * hw]); }
  } else if (shape === "segmental") {
    const rs = Math.min(rise ?? w * 0.14, hw * 0.9), Rr = (hw * hw + rs * rs) / (2 * rs), cy0 = h - Rr, a0 = Math.asin(Math.min(1, hw / Rr));
    for (let i = 0; i <= segs; i++) { const a = a0 - (i / segs) * 2 * a0; pts.push([Math.sin(a) * Rr, cy0 + Math.cos(a) * Rr]); }
  } else if (shape === "pointed" || shape === "tudor") {
    const a = Math.min(rise ?? w * 0.8, h * 0.8), s = h - a, Rr = (hw * hw + a * a) / w;
    // right arc: centre (hw - Rr, s), from (hw, s) to apex (0, h)
    const right: P2[] = [], left: P2[] = [];
    const aEnd = Math.atan2(a, Rr - hw);
    for (let i = 0; i <= segs; i++) { const t = (i / segs) * aEnd; right.push([hw - Rr + Math.cos(t) * Rr, s + Math.sin(t) * Rr]); }
    for (let i = segs - 1; i >= 0; i--) { const t = (i / segs) * aEnd; left.push([-(hw - Rr + Math.cos(t) * Rr), s + Math.sin(t) * Rr]); }
    pts.push(...right, ...left);
  }
  return pts;
};
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
export const area2 = (p: P2[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const ccw = (p: P2[]) => (area2(p) < 0 ? p.slice().reverse() : p);
/** drop duplicate / collinear-adjacent points */
export const clean = (p: P2[]) => {
  const o: P2[] = [];
  for (const q of p) if (!o.length || Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) > 1e-4) o.push(q);
  if (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-4) o.pop();
  return o;
};
/** inward offset of a convex CCW polygon (mitre) */
export const inset = (poly: P2[], d: number): P2[] => {
  const p = ccw(clean(poly)), n = p.length, out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
    const e1 = sub(b, a), e2 = sub(c, b), l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1: P2 = [-e1[1] / l1, e1[0] / l1], n2: P2 = [-e2[1] / l2, e2[0] / l2]; // inward for CCW
    const k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    out.push([b[0] + (d * (n1[0] + n2[0])) / Math.max(k, 0.2), b[1] + (d * (n1[1] + n2[1])) / Math.max(k, 0.2)]);
  }
  return out;
};
/** clip a convex polygon by the half-plane a*x + b*y <= c (Sutherland-Hodgman) */
export const clipHalf = (p: P2[], a: number, b: number, c: number): P2[] => {
  const out: P2[] = [], f = (q: P2) => a * q[0] + b * q[1] - c;
  for (let i = 0; i < p.length; i++) {
    const P = p[i], Q = p[(i + 1) % p.length], fp = f(P), fq = f(Q);
    if (fp <= 0) out.push(P);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
  }
  return out;
};
export const clipBox = (p: P2[], x0: number, x1: number, y0: number, y1: number) => clipHalf(clipHalf(clipHalf(clipHalf(p, 1, 0, x1), -1, 0, -x0), 0, 1, y1), 0, -1, -y0);
/** segment of the infinite line through `o` along `dir` inside a convex polygon (null if none) */
export const clipLine = (poly: P2[], o: P2, dir: P2): [P2, P2] | null => {
  let t0 = -1e9, t1 = 1e9;
  const p = ccw(poly), n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], e = sub(b, a), nn: P2 = [-e[1], e[0]]; // inward normal
    const den = nn[0] * dir[0] + nn[1] * dir[1], num = nn[0] * (o[0] - a[0]) + nn[1] * (o[1] - a[1]);
    if (Math.abs(den) < 1e-9) { if (num < 0) return null; continue; }
    const t = -num / den;
    if (den > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
  }
  if (t1 - t0 < 1e-3) return null;
  return [[o[0] + dir[0] * t0, o[1] + dir[1] * t0], [o[0] + dir[0] * t1, o[1] + dir[1] * t1]];
};
export const bboxOf = (p: P2[]) => ({ x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), y1: Math.max(...p.map((q) => q[1])) });

/** flat bar in the xy plane from a to b (width w, depth d), centred at depth z */
export const bar2 = (a: P2, b: P2, w: number, d: number, m: MatRef | THREE.Material, z: number) => beam([a[0], a[1], z], [b[0], b[1], z], w, d, m, [0, 0, 1]);
/** ring (outline minus inset outline) extruded by depth d, centred at z */
export const ring = (poly: P2[], width: number, d: number, m: MatRef | THREE.Material, z = 0) => {
  const outer = ccw(clean(poly)), inner = inset(outer, width);
  const g = extrude(outer, d, 0, [inner.slice().reverse()]);
  const mesh = M(g, R(m)); mesh.position.z = z; return mesh;
};
/** filled polygon slab, depth d centred at z */
export const slab = (poly: P2[], d: number, m: MatRef | THREE.Material, z = 0, holes: P2[][] = []) => {
  const g = extrude(ccw(clean(poly)), d, 0, holes.map((h) => ccw(clean(h)).reverse()));
  const mesh = M(g, R(m)); mesh.position.z = z; return mesh;
};
/** wall panel geometry in facade frame: outline poly (x along wall, y up) with holes; outer face at z = 0, body to -t.
 *  `u0` shifts the texture (UV continuity across facets / walls). */
export const panelGeo = (poly: P2[], t: number, holes: P2[][] = [], u0 = 0) => {
  const sh = (p: P2[]) => p.map(([x, y]) => [x + u0, y] as P2);
  const g = extrude(sh(ccw(clean(poly))), t, 0, holes.map((h) => sh(ccw(clean(h))).reverse()));
  g.translate(-u0, 0, -t / 2);
  return g;
};

/** deterministic tiny jitter helper */
export const jit = (r: Rng, a: number) => (r() * 2 - 1) * a;
export { rng, M, G, box, bbox, cyl, extrude };
export type { Rng, V3 };

/** shear a group's geometry visually (old buildings lean): x += kx * y, z += kz * y */
export const lean = (o: THREE.Object3D, kx: number, kz: number) => {
  const s = new THREE.Matrix4().set(1, kx, 0, 0, 0, 1, 0, 0, 0, kz, 1, 0, 0, 0, 0, 1);
  const g = new THREE.Group(); g.add(o); g.matrixAutoUpdate = false; g.matrix.copy(s); return g;
};
/** colour variation: nudge a hex colour by a seeded amount (quantised to keep the material cache small) */
export const nudge = (hex: string, r: Rng, k = 0.05, steps = 3) => {
  const c = new THREE.Color(hex), q = Math.round((r() * 2 - 1) * steps) / steps;
  const hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl);
  c.setHSL(hsl.h + q * k * 0.15, Math.max(0, hsl.s * (1 + q * k)), Math.min(0.92, hsl.l * (1 + q * k * 0.8)));
  return "#" + c.getHexString();
};
export const rngOf = rng;
