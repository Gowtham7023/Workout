// Heightfield terrain builder (terrain agent). One mesh, one blend material (blend.ts), deterministic from a seed.
//  - grid: uniform spacing in the core (size w x d, spacing by lod), optional skirt of geometrically growing cells
//    out to the horizon (backdrop / ground-level cameras never see an edge), alternating diagonals;
//  - userData.height(x,z): EXACT piecewise-linear surface of the rendered mesh (same triangles), so feet, props and
//    road ribbons sit exactly on what is drawn; userData.heightFn = the analytic field it was sampled from;
//  - userData.normal / slope / surface / weights / walkable (see walk.ts for the documented helpers);
//  - splat weights per vertex (aSplat) from a recipe rule (slope, height, curvature, noise masks) plus painted masks
//    (paths, pads); pads can also flatten the ground (building plots, plazas);
//  - vertex colours: macro tint (tens of metres) and cavity darkening (cheap baked AO in hollows).
import * as THREE from "three";
import type { BuildCtx } from "../core/types";
import { fbm2 } from "../core/rand";
import { mat } from "../materials/library";
import { NOINK } from "../../videos/school/ink";
import { blend, Layer, BlendOpts, surfaceName } from "./blend";
import type { HF } from "./relief";
import { smooth } from "./relief";

export type RuleCtx = { x: number; z: number; h: number; slope: number; ny: number; curv: number; n: (scale: number, k?: number) => number };
export type Rule = (c: RuleCtx) => number[];
export type PathMask = { pts: [number, number][]; width: number; layer: number; sink?: number; soft?: number };
export type PadMask = { x: number; z: number; w: number; d: number; yaw?: number; layer?: number; flatten?: boolean; margin?: number; y?: number };
export type TerrainSpec = {
  size: [number, number];
  height: HF;                     // analytic elevation (before pads / paths)
  layers: Layer[];
  rule: Rule;                     // -> weights (any scale, normalised here)
  paths?: PathMask[];
  pads?: PadMask[];
  skirt?: number;                 // metres of coarse ring beyond the core
  rim?: number;                   // extra rise at the skirt's outer edge (hide the horizon line)
  tint?: { base?: string; warm?: string; cool?: string; amount?: number; cavity?: number };
  blend?: Partial<BlendOpts>;
  centre?: boolean;               // shift so that height(0,0) = 0 (default true)
  calm?: { r0: number; r1: number; k: number }; // flatten relief around the centre (play area)
};

/** "paint over" helper: w = w*(1-a) + e_k*a */
export const over = (w: number[], k: number, a: number) => { const t = Math.min(1, Math.max(0, a)); for (let i = 0; i < w.length; i++) w[i] *= 1 - t; w[k] += t; return w; };

const segDist = (px: number, pz: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / L2));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};
export const polyDist = (x: number, z: number, pts: [number, number][]) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(x, z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };

/** axis coordinates: uniform core [-L/2, L/2] at spacing s, then skirt cells growing x1.18 out to L/2 + skirt */
const axis = (L: number, s: number, skirt: number) => {
  const n = Math.max(2, Math.round(L / s)), core: number[] = [];
  for (let i = 0; i <= n; i++) core.push(-L / 2 + (L * i) / n);
  const out: number[] = [];
  if (skirt > 0) { let x = L / 2, st = s; while (x < L / 2 + skirt - 1e-6) { st *= 1.18; x = Math.min(L / 2 + skirt, x + st); out.push(x); } }
  return [...out.slice().reverse().map((v) => -v), ...core, ...out];
};
const findCell = (a: Float64Array, v: number) => {
  let lo = 0, hi = a.length - 1;
  if (v <= a[0]) return 0; if (v >= a[hi]) return hi - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= v) lo = m; else hi = m; }
  return lo;
};

export const SPACING = { 0: 0.5, 1: 1.0, 2: 2.5 } as const;
const MAXV = { 0: 150000, 1: 70000, 2: 20000 } as const;

export const buildTerrain = (S: TerrainSpec, ctx: BuildCtx) => {
  const lod = (ctx.lod ?? 1) as 0 | 1 | 2, P = (ctx.params ?? {}) as Record<string, unknown>;
  const backdrop = !!P.backdrop;
  const [w, d] = S.size, skirt = Number(P.skirt ?? S.skirt ?? 0), rim = Number(P.rim ?? S.rim ?? 0);
  const lodE = backdrop ? 2 : lod;
  const s = Math.max(Number(P.spacing ?? SPACING[lodE]), Math.sqrt((w * d) / MAXV[lodE]));
  const xs = Float64Array.from(axis(w, s, skirt)), zs = Float64Array.from(axis(d, s, skirt));
  const nx = xs.length, nz = zs.length;
  // ---- analytic field: recipe + calm centre + pads (flatten) + paths (sink) + skirt rim ----
  const paths = [...(S.paths ?? []), ...((P.paths as PathMask[] | undefined) ?? [])];
  const pads = [...(S.pads ?? []), ...((P.pads as PadMask[] | undefined) ?? [])];
  const raw = S.height;
  const calm = S.calm;
  const base: HF = calm ? ((x, z) => { const h = raw(x, z), k = calm.k * (1 - smooth(calm.r0, calm.r1, Math.hypot(x, z))); return h * (1 - k) + raw(0, 0) * k; }) : raw;
  const h0 = S.centre === false ? 0 : base(0, 0);
  const padY = pads.map((p) => p.y ?? base(p.x, p.z) - h0);
  const padK = (p: PadMask, x: number, z: number) => {
    const c = Math.cos(-(p.yaw ?? 0)), sn = Math.sin(-(p.yaw ?? 0)), u = (x - p.x) * c - (z - p.z) * sn, v = (x - p.x) * sn + (z - p.z) * c;
    const m = p.margin ?? 3, du = Math.max(0, Math.abs(u) - p.w / 2), dv = Math.max(0, Math.abs(v) - p.d / 2);
    return 1 - smooth(0, m, Math.hypot(du, dv));
  };
  type Mod = (x: number, z: number, h: number) => number;
  const mods: Mod[] = P.modify ? (Array.isArray(P.modify) ? (P.modify as Mod[]) : [P.modify as Mod]) : [];
  const field: HF = (x, z) => {
    let h = base(x, z) - h0;
    for (let i = 0; i < pads.length; i++) if (pads[i].flatten !== false) { const k = padK(pads[i], x, z); if (k > 0) h = h * (1 - k) + padY[i] * k; }
    for (const p of paths) if (p.sink) { const dd = polyDist(x, z, p.pts); if (dd < p.width) h -= p.sink * (1 - smooth(p.width * 0.3, p.width, dd)); }
    if (rim > 0) { const ex = Math.max(0, Math.abs(x) - w / 2, Math.abs(z) - d / 2); if (ex > 0) h += rim * Math.pow(smooth(0, Math.max(1, skirt), ex), 1.6); }
    for (const f of mods) h = f(x, z, h);   // params.modify: caller hooks (water carve, ...) before grid sampling -> part of exact height()
    return h;
  };
  // ---- heights on the grid ----
  const H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = field(xs[i], zs[j]);
  const hAt = (i: number, j: number) => H[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  /** exact mesh surface (alternating diagonals, identical to the index buffer below) */
  const height = (x: number, z: number) => {
    const i = findCell(xs, x), j = findCell(zs, z);
    const fx = Math.min(1, Math.max(0, (x - xs[i]) / (xs[i + 1] - xs[i]))), fz = Math.min(1, Math.max(0, (z - zs[j]) / (zs[j + 1] - zs[j])));
    const a = hAt(i, j), b = hAt(i + 1, j), c = hAt(i, j + 1), e = hAt(i + 1, j + 1);
    if ((i + j) % 2 === 0) return fz > fx ? a + (e - c) * fx + (c - a) * fz : a + (b - a) * fx + (e - b) * fz;
    return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : e + (c - e) * (1 - fx) + (b - e) * (1 - fz);
  };
  const normal = (x: number, z: number, e = 0.35): [number, number, number] => {
    const gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
    return [-gx / l, 1 / l, -gz / l];
  };
  const slopeAt = (x: number, z: number) => THREE.MathUtils.radToDeg(Math.acos(normal(x, z, 0.5)[1]));
  // ---- splat weights ----
  const nL = S.layers.length, seed = ctx.seed;
  const ruleAt = (x: number, z: number, h: number, nrm: [number, number, number], curv: number) => {
    const c: RuleCtx = { x, z, h, ny: nrm[1], slope: THREE.MathUtils.radToDeg(Math.acos(Math.min(1, nrm[1]))), curv, n: (sc, k = 0) => fbm2(x / sc + 31.7 * k + (seed % 997) * 0.37, z / sc - 17.3 * k + (seed % 991) * 0.23, 4, seed + k * 101) };
    const wv = S.rule(c).slice(0, nL); while (wv.length < nL) wv.push(0);
    for (const p of paths) { const dd = polyDist(x, z, p.pts); if (dd < p.width) over(wv, p.layer, 1 - smooth(p.width * 0.35, p.width * (0.5 + (p.soft ?? 0.35)), dd + (c.n(3, 7) - 0.5) * p.width * 0.4)); }
    pads.forEach((p) => { if (p.layer !== undefined) over(wv, p.layer, padK(p, x, z) > 0.75 ? 1 : 0); });
    let t = 0; for (const v of wv) t += Math.max(0, v); return wv.map((v) => Math.max(0, v) / (t || 1));
  };
  const curvAt = (x: number, z: number, e = 2.0) => (height(x + e, z) + height(x - e, z) + height(x, z + e) + height(x, z - e) - 4 * height(x, z)) / (e * e);
  const weightsAt = (x: number, z: number) => ruleAt(x, z, height(x, z), normal(x, z), curvAt(x, z));
  // ---- geometry ----
  const N = nx * nz, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), spl = new Float32Array(N * 4), col = new Float32Array(N * 3);
  const T = S.tint ?? {}, tA = T.amount ?? 0.1, cav = T.cavity ?? 0.6;
  const warm = new THREE.Color(T.warm ?? "#fff1d0"), cool = new THREE.Color(T.cool ?? "#dde6f0"), tmp = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = xs[i], z = zs[j], h = H[k];
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    const gx = (hAt(i + 1, j) - hAt(i - 1, j)) / (xs[Math.min(nx - 1, i + 1)] - xs[Math.max(0, i - 1)]);
    const gz = (hAt(i, j + 1) - hAt(i, j - 1)) / (zs[Math.min(nz - 1, j + 1)] - zs[Math.max(0, j - 1)]);
    const l = Math.hypot(gx, 1, gz), nrm: [number, number, number] = [-gx / l, 1 / l, -gz / l];
    nor[k * 3] = nrm[0]; nor[k * 3 + 1] = nrm[1]; nor[k * 3 + 2] = nrm[2];
    uv[k * 2] = x; uv[k * 2 + 1] = -z;
    const cv = curvAt(x, z, Math.max(2, s * 2));
    const wv = ruleAt(x, z, h, nrm, cv);
    for (let q = 0; q < 4; q++) spl[k * 4 + q] = wv[q] ?? 0;
    // macro tint (two independent low-frequency fields) + cavity darkening
    const m1 = fbm2(x / 47 + 5.1, z / 47 - 2.3, 3, seed + 77) - 0.5, m2 = fbm2(x / 83 - 9.4, z / 83 + 1.7, 3, seed + 78) - 0.5;
    tmp.setRGB(1, 1, 1).lerp(m2 > 0 ? warm : cool, Math.min(1, Math.abs(m2) * 2.2) * tA * 4);
    const v = (1 + m1 * tA * 1.6) * (1 - Math.min(0.22, Math.max(0, cv) * cav * 0.5)) * (1 + Math.min(0.06, Math.max(0, -cv) * cav * 0.15));
    col[k * 3] = tmp.r * v; col[k * 3 + 1] = tmp.g * v; col[k * 3 + 2] = tmp.b * v;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let p = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, e = c + 1;
    if ((i + j) % 2 === 0) { idx[p++] = a; idx[p++] = c; idx[p++] = e; idx[p++] = a; idx[p++] = e; idx[p++] = b; }
    else { idx[p++] = a; idx[p++] = c; idx[p++] = b; idx[p++] = b; idx[p++] = c; idx[p++] = e; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("aSplat", new THREE.BufferAttribute(spl, 4)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingBox(); g.computeBoundingSphere();
  const far = backdrop ? [80, 400] as [number, number] : (S.blend?.far ?? [22, 110]);
  const dbg = String(P.dbg ?? "");
  const layersD = dbg.includes("nopert") ? S.layers.map((l) => ({ ...l, nrm: 0 })) : S.layers;
  const material = blend({ mode: "attr", layers: layersD, ...S.blend, far, key: JSON.stringify({ L: layersD, b: S.blend, far }) });
  const mesh = new THREE.Mesh(g, dbg.includes("plain") ? mat(S.layers[0].id) : material);
  mesh.receiveShadow = true; mesh.castShadow = !backdrop && !dbg.includes("noshadow"); mesh.name = "terrain";
  mesh.userData.keep = true;
  if (P.ink !== true) mesh.layers.set(NOINK);   // default: no ground ink (micro-relief crests made dashed lines at grazing angles); params.ink = true keeps ink + screen AO on the ground
  const names = S.layers.map(surfaceName);
  const root = new THREE.Group(); root.add(mesh); root.name = "terrain_root";
  Object.assign(root.userData, {
    height, heightFn: field, normal, slope: slopeAt, weights: weightsAt,
    surface: (x: number, z: number) => { const wv = weightsAt(x, z); let bi = 0; for (let q = 1; q < wv.length; q++) if (wv[q] > wv[bi]) bi = q; return names[bi]; },
    walkable: (x: number, z: number, maxSlope = 32) => Math.abs(x) <= w / 2 && Math.abs(z) <= d / 2 && slopeAt(x, z) <= maxSlope,
    layers: names, size: [w, d], spacing: s, terrain: true,
  });
  return root;
};
