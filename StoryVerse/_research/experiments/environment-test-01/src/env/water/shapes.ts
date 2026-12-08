// Water body geometry: shapes (signed shore distance functions), surface meshes with the per-vertex water data the
// shader reads (aW = depth, signed shore distance, foam boost, turbulence), ground baking and terrain carving.
// Local frame of every water entry: metres, +y up, the water surface at y = 0 (the assembler moves it with `pos`).
import * as THREE from "three";
import { rng, noise2, fbm2 } from "../core/rand";
import type { V3 } from "../core/types";
import { setCarved } from "./shader";

/** signed shore distance: > 0 in the water, < 0 on land (metres, local frame) */
export type ShoreFn = (x: number, z: number) => number;
export type Ground = (x: number, z: number) => number;

// ---------------- shapes ----------------
/** seeded irregular outline (lakes, ponds, pools, puddles) */
export const blobOutline = (seed: number, rx: number, rz: number, irr = 0.22, n = 72, cx = 0, cz = 0): [number, number][] => {
  const r = rng(seed), o1 = r() * 50, o2 = r() * 50, pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const k = 1 + irr * ((fbm2(c * 1.3 + o1, s * 1.3 + o2, 3, seed) - 0.5) * 2.2 + 0.25 * Math.sin(a * 3 + o1));
    pts.push([cx + c * rx * k, cz + s * rz * k]);
  }
  return pts;
};
/** signed distance to a closed polygon (inside > 0) */
export const polySD = (P: [number, number][]): ShoreFn => (x, z) => {
  let d = 1e9, inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), dx = x - ax - ex * t, dz = z - az - ez * t;
    d = Math.min(d, dx * dx + dz * dz);
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return (inside ? 1 : -1) * Math.sqrt(d);
};
/** sampled centre line of a path (xz), arc length, tangent */
export type Line = { p: [number, number][]; s: number[]; t: [number, number][]; L: number };
export const sampleLine = (path: V3[], step = 0.5): Line => {
  const c = new THREE.CatmullRomCurve3(path.map((q) => new THREE.Vector3(q[0], 0, q[2])), false, "centripetal");
  const L = c.getLength(), n = Math.max(4, Math.ceil(L / step)), p: [number, number][] = [], s: number[] = [], t: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, q = c.getPointAt(u), d = c.getTangentAt(u); p.push([q.x, q.z]); s.push(u * L); const l = Math.hypot(d.x, d.z) || 1; t.push([d.x / l, d.z / l]); }
  return { p, s, t, L };
};
/** nearest point on a sampled line: distance, signed side offset, arc length */
export const lineQuery = (ln: Line, x: number, z: number) => {
  let best = 1e18, bi = 0, bt = 0;
  for (let i = 0; i < ln.p.length - 1; i++) {
    const [ax, az] = ln.p[i], [bx, bz] = ln.p[i + 1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz;
    if (d < best) { best = d; bi = i; bt = t; }
  }
  const [ax, az] = ln.p[bi], [tx, tz] = ln.t[bi], side = (x - ax) * -tz + (z - az) * tx;
  return { d: Math.sqrt(best), side, s: ln.s[bi] + (ln.s[bi + 1] - ln.s[bi]) * bt };
};
export const riverSD = (ln: Line, width: number): ShoreFn => (x, z) => width / 2 - lineQuery(ln, x, z).d;
/** ocean shoreline along local x at z = shoreZ(x); water toward -z */
export const shoreZ = (seed: number, amp = 1.6) => { const o = rng(seed)() * 40; return (x: number) => amp * (Math.sin(x * 0.07 + o) * 0.7 + Math.sin(x * 0.19 + o * 1.7) * 0.3); };

// ---------------- carving (offered to terrain / locations) ----------------
export type CarveProfile = { depth: number; under?: number; land?: number; lip?: number };
/** carve a natural ground T so it meets the water surface (local y = level) at the shore:
 *  under water: level - depth * (1 - exp(-sd / under)); on land: level + |sd| * land, never above T (min) */
export const carve = (T: Ground, sd: ShoreFn, level: number, p: CarveProfile): Ground => (x, z) => {
  const d = sd(x, z), under = p.under ?? 1.2, land = p.land ?? 0.35, lip = p.lip ?? 0.12;
  const h = d > 0 ? level - p.depth * (1 - Math.exp(-d / under)) : level + lip * Math.min(1, -d / 0.6) + (-d) * land;
  return d > 0 ? h : Math.min(T(x, z), h);
};

// ---------------- surface meshes ----------------
type Attr = { pos: number[]; uv: number[]; w: number[]; idx: number[] };
const finish = (A: Attr) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(A.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(A.pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(A.uv, 2));
  g.setAttribute("aW", new THREE.Float32BufferAttribute(A.w, 4));
  g.setIndex(A.idx);
  g.computeBoundingSphere();
  return g;
};
/** virtual depth from the shore distance (flat ground): bowl profile reaching `depth` at ~2.5 * under metres */
export const vDepth = (sd: number, depth: number, under: number) => (sd <= 0 ? 0 : depth * (1 - Math.exp(-sd / under)));
export type Extra = (x: number, z: number, sd: number) => [number, number]; // foam boost, turbulence
/** grid surface over a rectangle, keeping cells that reach within `over` metres outside the shore */
export const gridSurface = (x0: number, z0: number, x1: number, z1: number, step: number, sd: ShoreFn, depth: number, under: number, over = 1.0, extra?: Extra, y = 0) => {
  const nx = Math.max(2, Math.ceil((x1 - x0) / step)), nz = Math.max(2, Math.ceil((z1 - z0) / step));
  const A: Attr = { pos: [], uv: [], w: [], idx: [] }, map = new Int32Array((nx + 1) * (nz + 1)).fill(-1), S = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) S[j * (nx + 1) + i] = sd(x0 + (i / nx) * (x1 - x0), z0 + (j / nz) * (z1 - z0));
  const vert = (i: number, j: number) => {
    const k = j * (nx + 1) + i; if (map[k] >= 0) return map[k];
    const x = x0 + (i / nx) * (x1 - x0), z = z0 + (j / nz) * (z1 - z0), s = S[k], e = extra ? extra(x, z, s) : [0, 0];
    A.pos.push(x, y, z); A.uv.push(x, z); A.w.push(vDepth(s, depth, under), s, e[0], e[1]);
    return (map[k] = A.pos.length / 3 - 1);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * (nx + 1) + i, m = Math.max(S[k], S[k + 1], S[k + nx + 1], S[k + nx + 2]);
    if (m < -over) continue;
    const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
    A.idx.push(a, c, b, b, c, d);
  }
  return finish(A);
};
/** ribbon along a sampled line: u = arc length (flow direction), v = side offset; width + 2 * over across */
export const ribbonSurface = (ln: Line, width: number, depth: number, under: number, over = 1.0, across = 16, extra?: (s: number, side: number, x: number, z: number) => [number, number]) => {
  const A: Attr = { pos: [], uv: [], w: [], idx: [] }, hw = width / 2 + over;
  for (let i = 0; i < ln.p.length; i++) {
    const [px, pz] = ln.p[i], [tx, tz] = ln.t[i];
    for (let j = 0; j <= across; j++) {
      const v = -hw + (2 * hw * j) / across, x = px - tz * v, z = pz + tx * v, sd = width / 2 - Math.abs(v), e = extra ? extra(ln.s[i], v, x, z) : [0, 0];
      A.pos.push(x, 0, z); A.uv.push(ln.s[i], v); A.w.push(vDepth(sd, depth, under), sd, e[0], e[1]);
    }
  }
  const W = across + 1;
  for (let i = 0; i < ln.p.length - 1; i++) for (let j = 0; j < across; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; A.idx.push(a, b, c, b, d, c); }
  return finish(A);
};

// ---------------- ground baking (lazy, world space) ----------------
/** On the first update after placement: if the ground under the surface is carved (real depth > 0.3 m somewhere),
 *  depth comes from the terrain (world space via matrixWorld) and the shader switches to carved mode (shore foam where
 *  the water meets the terrain, no clipping at the nominal outline). Flat ground keeps the shape's virtual depth. */
export const bakeGround = (mesh: THREE.Mesh, ground: Ground | undefined) => {
  if (!ground) return false;
  mesh.updateWorldMatrix(true, false);
  const g = mesh.geometry, p = g.attributes.position as THREE.BufferAttribute, w = g.attributes.aW as THREE.BufferAttribute, v = new THREE.Vector3();
  const real = new Float32Array(p.count); let mx = -1e9;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); real[i] = v.y - ground(v.x, v.z); mx = Math.max(mx, real[i]); }
  if (mx < 0.3) { setCarved(mesh.material as THREE.Material, false); return false; }
  for (let i = 0; i < p.count; i++) w.setX(i, Math.max(0, real[i]));
  w.needsUpdate = true; setCarved(mesh.material as THREE.Material, true);
  return true;
};
export const wobbleNoise = noise2;
