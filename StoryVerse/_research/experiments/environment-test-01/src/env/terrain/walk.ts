// Walkability + foot-placement helpers (terrain agent) for the location assembler / Environment Agent.
// Work with a built terrain (its userData) OR any plain height function (x,z) -> y.
//
//   const T = mesh("ter_meadow_plains").build({ seed, params: { size: [80, 80] } });
//   const S = surfaceOf(T);                       // { height, normal, slope, surface }
//   S.height(x, z)                                // exact rendered surface (feet sit on what is drawn)
//   sampleGround(S, x, z)                         // { y, normal, slope (deg), surface, walkable }
//   isWalkable(S, x, z, { maxSlope: 32 })         // slope-limited test (+ optional keep-outs / bounds)
//   segmentWalkable(S, [x0,z0], [x1,z1])          // every 0.25 m along a walk line (no cliff / step on the way)
//   footPlacement(S, x, z, yaw)                   // both feet: ground y + normal under each foot, pelvis drop
//   walkGrid(S, x0, z0, x1, z1, 1)                // boolean grid (navigation mask) for spawns / scatter
// cast.ts standOn / walkOn already use the height function per foot (motion.ts onSurface): pass S.height as `ground`.
import type * as THREE from "three";

export type HeightFn = (x: number, z: number) => number;
export type Surface = { height: HeightFn; normal: (x: number, z: number) => [number, number, number]; slope: (x: number, z: number) => number; surface: (x: number, z: number) => string; bounds?: [number, number] };

const nrmOf = (h: HeightFn, e = 0.3) => (x: number, z: number): [number, number, number] => {
  const gx = (h(x + e, z) - h(x - e, z)) / (2 * e), gz = (h(x, z + e) - h(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
  return [-gx / l, 1 / l, -gz / l];
};
/** surface accessors from a terrain object (userData) or a height function */
export const surfaceOf = (t: THREE.Object3D | HeightFn): Surface => {
  if (typeof t === "function") { const normal = nrmOf(t); return { height: t, normal, slope: (x, z) => (Math.acos(normal(x, z)[1]) * 180) / Math.PI, surface: () => "ground" }; }
  const u = t.userData as Record<string, unknown>;
  const height = (u.height as HeightFn) ?? (() => 0), normal = (u.normal as Surface["normal"]) ?? nrmOf(height);
  return { height, normal, slope: (u.slope as Surface["slope"]) ?? ((x, z) => (Math.acos(normal(x, z)[1]) * 180) / Math.PI), surface: (u.surface as Surface["surface"]) ?? (() => "ground"), bounds: u.size as [number, number] | undefined };
};
export type WalkOpts = { maxSlope?: number; avoid?: ((x: number, z: number) => boolean)[]; noWalk?: string[]; waterY?: number };
/** default: slopes up to 32 deg; surfaces listed in noWalk (e.g. "wet_mud", "rock" for kids) and points below waterY excluded */
export const isWalkable = (S: Surface, x: number, z: number, o: WalkOpts = {}) => {
  if (S.bounds && (Math.abs(x) > S.bounds[0] / 2 || Math.abs(z) > S.bounds[1] / 2)) return false;
  if (S.slope(x, z) > (o.maxSlope ?? 32)) return false;
  if (o.waterY !== undefined && S.height(x, z) < o.waterY) return false;
  if (o.noWalk?.length && o.noWalk.includes(S.surface(x, z))) return false;
  return !(o.avoid ?? []).some((f) => f(x, z));
};
export const sampleGround = (S: Surface, x: number, z: number, o: WalkOpts = {}) => ({ y: S.height(x, z), normal: S.normal(x, z), slope: S.slope(x, z), surface: S.surface(x, z), walkable: isWalkable(S, x, z, o) });
/** walk line test: slope at every step AND no vertical step > maxStep between consecutive samples */
export const segmentWalkable = (S: Surface, a: [number, number], b: [number, number], o: WalkOpts & { step?: number; maxStep?: number } = {}) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), st = o.step ?? 0.25, n = Math.max(1, Math.ceil(L / st));
  let prev = S.height(a[0], a[1]);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = S.height(x, z);
    if (!isWalkable(S, x, z, o) || Math.abs(y - prev) > (o.maxStep ?? 0.22)) return false;
    prev = y;
  }
  return true;
};
/** where each foot lands for a character standing at (x,z) facing yaw (stance = half the foot spacing, m):
 *  ground y and normal per foot, the pelvis drop (use the LOWER foot so the body never floats on slopes) */
export const footPlacement = (S: Surface, x: number, z: number, yaw: number, stance = 0.12) => {
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const foot = (s: number) => { const fx = x + rx * stance * s, fz = z + rz * stance * s; return { x: fx, z: fz, y: S.height(fx, fz), normal: S.normal(fx, fz) }; };
  const L = foot(-1), R = foot(1), c = S.height(x, z);
  return { left: L, right: R, centreY: c, pelvisDrop: Math.max(0, c - Math.min(L.y, R.y)), slope: S.slope(x, z) };
};
/** boolean navigation grid over a rectangle (row-major, z rows) */
export const walkGrid = (S: Surface, x0: number, z0: number, x1: number, z1: number, cell = 1, o: WalkOpts = {}) => {
  const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), g = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = isWalkable(S, x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell, o) ? 1 : 0;
  return { nx, nz, cell, x0, z0, data: g, at: (x: number, z: number) => g[Math.min(nz - 1, Math.max(0, Math.floor((z - z0) / cell))) * nx + Math.min(nx - 1, Math.max(0, Math.floor((x - x0) / cell)))] === 1 };
};
