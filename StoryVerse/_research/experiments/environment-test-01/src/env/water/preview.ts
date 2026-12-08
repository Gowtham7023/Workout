// Water preview scenes (water agent). Each water configuration gets a small test world: a terrain heightfield carved
// with the body's own shore function (shapes.ts carve, i.e. what a location's terrain should do), blended ground
// layers (terrain agent's blendMat, P3 two-tone), the water entry placed by its registry build, and a V3 character
// for scale. All worlds look along -z from the same 3/4 side, so the P3 camera-relative sun is identical.
//   scene "water_view": args { ids?: string[], light?: "day" | "golden", id?: string (clip: one body), dolly?: number }
//   frame i = ids[i] (sheet) unless `id` is given (clip mode, all frames show that body).
import * as THREE from "three";
import { SCENES } from "../scenes/registry";
import type { SceneSpec, CamKey } from "../scene/types";
import type { V3 } from "../core/types";
import { mesh as meshOf } from "../core/registry";
import { M } from "../core/geom";
import { fbm2, seedOf } from "../core/rand";
import { mat } from "../materials/library";
import { blendMat, Layer } from "../terrain/blend";
import { standOn } from "../scene/cast";
import { WATER_SHORE } from "./bodies";
import { carve, Ground } from "./shapes";

type World = {
  id: string; level: number; params: Record<string, unknown>; layers: [string, string, string, string]; tints?: (string | undefined)[];
  natural: (x: number, z: number) => number; cam: CamKey; char: [string, number, number, number]; flat?: boolean; ext?: number;
};
const plains = (amp: number, s: number) => (x: number, z: number) => (fbm2(x / 22, z / 22, 4, s) - 0.5) * 2 * amp;
const WORLDS: Record<string, World> = {
  wat_river: { id: "wat_river", level: -0.4, params: { width: 6, depth: 1.6 }, layers: ["mat_grass_meadow", "mat_sand", "mat_gravel", "mat_rock_granite"], tints: [undefined, "#efe8dc"],
    natural: (x, z) => 0.25 + plains(0.3, 3)(x, z), cam: { pos: [9.5, 5.2, 17], look: [0.5, -0.6, 2], fov: 46 }, char: ["jen", 5.6, 11.5, -0.6] },
  wat_lake: { id: "wat_lake", level: -0.3, params: { rx: 8, rz: 5.5 }, layers: ["mat_grass_lawn", "mat_sand", "mat_mud", "mat_rock_granite"], tints: [undefined, "#efe8dc"],
    natural: (x, z) => 0.25 + plains(0.25, 5)(x, z), cam: { pos: [10, 11, 20], look: [0, -0.5, -1], fov: 46 }, char: ["jen", 4.2, 7.6, -0.5] },
  wat_ocean_shore: { id: "wat_ocean_shore", level: -0.2, params: {}, layers: ["mat_grass_meadow", "mat_sand", "mat_sand", "mat_rock_granite"], tints: [undefined, undefined, "#e0d8cc"],
    natural: (x, z) => 0.9 + plains(0.3, 7)(x, z), cam: { pos: [9, 4.8, 18], look: [-1, 0.2, -6], fov: 48 }, char: ["jen", 4.5, 9.5, -0.5], ext: 1 },
  wat_stream: { id: "wat_stream", level: -0.25, params: {}, layers: ["mat_grass_meadow", "mat_gravel", "mat_gravel", "mat_rock_granite"], tints: [undefined, undefined, "#e4e0da"],
    natural: (x, z) => 0.2 + plains(0.25, 9)(x, z), cam: { pos: [5.5, 3.6, 10.5], look: [0, -0.3, 1], fov: 46 }, char: ["jen", 3.2, 7.2, -0.6] },
  wat_waterfall: { id: "wat_waterfall", level: -0.25, params: { height: 6 }, layers: ["mat_grass_meadow", "mat_gravel", "mat_mud", "mat_rock_granite"], tints: [undefined, undefined],
    natural: (x, z) => 0.15 + plains(0.25, 11)(x, z) + 6.2 * (1 - THREE.MathUtils.smoothstep(z, -4.5, -2.5)), cam: { pos: [8.5, 4.2, 15.5], look: [0, 2.6, 0], fov: 48 }, char: ["jen", 5.6, 8.6, -0.7] },
  wat_swamp: { id: "wat_swamp", level: -0.2, params: { rx: 12, rz: 9 }, layers: ["mat_grass_dry", "mat_mud", "mat_mud", "mat_forest_floor"], tints: [undefined, "#e8e0d4", "#d8d0c4"],
    natural: (x, z) => 0.18 + plains(0.2, 13)(x, z), cam: { pos: [10, 6, 19], look: [0, -0.5, 0], fov: 46 }, char: ["jen", 6.2, 12.4, -0.6] },
  wat_puddles: { id: "wat_puddles", level: 0, params: { size: [8, 6], count: 5 }, layers: ["mat_asphalt", "mat_asphalt", "mat_asphalt", "mat_asphalt"],
    natural: () => 0, cam: { pos: [3.6, 2.6, 7.5], look: [0, 0, 0.2], fov: 46 }, char: ["jen", 2.2, 3.4, -0.5], flat: true },
};
export const WATER_PREVIEW_IDS = Object.keys(WORLDS);

/** non-uniform axis: dense (0.5 m) around the subject, growing steps out to ±reach (fogged horizon) */
const axis = (dense: number, reach: number, step = 0.5) => {
  const a: number[] = []; let s = step, x = -reach;
  const fwd: number[] = [0]; for (let v = step; v < reach; ) { v += v < dense ? step : (s = s * 1.18); fwd.push(Math.min(v, reach)); }
  for (let i = fwd.length - 1; i > 0; i--) a.push(-fwd[i]); a.push(...fwd); void x;
  return a;
};
const terrain = (w: World, G: Ground, sd?: (x: number, z: number) => number) => {
  const xs = axis(w.ext ? 40 : 26, 420), zs = axis(w.ext ? 40 : 30, 420), nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3), sp = new Float32Array(nx * nz * 4), col = new Float32Array(nx * nz * 3).fill(1), uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = xs[i], z = zs[j], y = G(x, z);
    pos.set([x, y, z], k * 3); uv.set([x, z], k * 2);
    const e = 0.5, sl = Math.hypot(G(x + e, z) - G(x - e, z), G(x, z + e) - G(x, z - e)) / (2 * e), h = y - w.level;
    const nz2 = fbm2(x / 2.5, z / 2.5, 3, 4), dS = sd && Math.abs(x) < 60 && Math.abs(z) < 60 ? sd(x, z) : -99;
    const beach = sd && w.id !== "wat_ocean_shore" ? 1 - THREE.MathUtils.smoothstep(-dS, 0.5 + 0.9 * nz2, 1.3 + 1.2 * nz2) : w.id === "wat_ocean_shore" ? 1 - THREE.MathUtils.smoothstep(h, 0.8, 1.15) : 1 - THREE.MathUtils.smoothstep(h, 0.05, 0.2 + 0.18 * fbm2(x / 3, z / 3, 2, 4));
    const bed = 1 - THREE.MathUtils.smoothstep(h, -0.25, 0.04), rock = THREE.MathUtils.smoothstep(sl, 0.75, 1.1);
    let w1 = beach * (1 - bed), w2 = bed, w3 = rock, w0 = Math.max(0, 1 - w1 - w2 - w3); const s = w0 + w1 + w2 + w3 || 1;
    sp.set([w0 / s, w1 / s, w2 / s, w3 / s], k * 4);
    const ao = 1 - 0.18 * bed; col.set([ao, ao, ao * 1.02], k * 3);
  }
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("aSplat", new THREE.BufferAttribute(sp, 4)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const layers: Layer[] = w.layers.map((id, i) => ({ id, tint: w.tints?.[i], hb: i === 3 ? 0.3 : 0 }));
  const m = M(g, blendMat({ mode: "attr", layers, noise: 0.3, band: 0.12, key: "wprev_" + w.id }));
  m.userData.keep = true;
  return m;
};

const OFF = 900; // worlds are placed far apart (one visible at a time)
const build = (w: World, i: number, light: string, dbg?: Record<string, unknown>) => {
  const root = new THREE.Group(), seed = seedOf("water_preview", w.id);
  const sh = WATER_SHORE[w.id]?.(w.params, seed);
  const G: Ground = w.flat || !sh ? w.natural : carve(w.natural, sh.sd, w.level, { depth: sh.depth, under: sh.under, land: sh.land });
  if (w.flat) { const g = M(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), mat("mat_asphalt")); const uv = g.geometry.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 60, uv.getY(k) * 60); root.add(g); }
  else root.add(terrain(w, G, sh?.sd));
  const groundW: Ground = (x, z) => G(x - i * OFF, z) + 0;           // world-space ground for the water bake
  const water = meshOf(w.id).build({ seed, lod: 0, params: { ...w.params, ground: groundW } });
  water.position.set(0, w.level + (w.flat ? 0 : 0), 0);
  root.add(water); root.position.x = i * OFF; void light;
  if (dbg) root.traverse((o) => { const wu = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.wu as Record<string, { value: unknown }> | undefined; if (wu) for (const [k, v] of Object.entries(dbg)) if (wu[k]) wu[k].value = Array.isArray(v) ? new THREE.Vector3(...(v as [number, number, number])) : v; });
  const ups: ((t: number) => void)[] = []; root.traverse((o) => { if (typeof o.userData.update === "function") ups.push(o.userData.update); });
  return { root, G, ups };
};

const waterView = (args: Record<string, unknown>): SceneSpec => {
  const ids = (args.id ? [String(args.id)] : (args.ids as string[] | undefined) ?? WATER_PREVIEW_IDS).filter((x) => WORLDS[x]);
  const light = (args.light === "golden" ? "golden" : "day") as "day" | "golden", holder = new THREE.Group();
  const made = new Map<number, ReturnType<typeof build>>();
  const clip = !!args.id, frames = clip ? Number(args.frames ?? 90) : ids.length, dolly = Number(args.dolly ?? 0.6);
  const idxOf = (f: number) => (clip ? 0 : Math.min(ids.length - 1, Math.max(0, Math.round(f))));
  const ensure = (i: number) => { let e = made.get(i); if (!e) { e = build(WORLDS[ids[i]], i, light, args.debug as Record<string, unknown> | undefined); made.set(i, e); holder.add(e.root); } return e; };
  return {
    id: "water_view", light, look: light, frames, dof: 0, sky: { light },
    build: () => holder,
    cam: (f) => {
      const i = idxOf(f), c = WORLDS[ids[i]].cam, k = clip ? (f / Math.max(1, frames - 1) - 0.5) * dolly : 0;
      return { pos: [c.pos[0] + i * OFF - k * 1.5, c.pos[1], c.pos[2] - k * 2] as V3, look: [c.look[0] + i * OFF, c.look[1], c.look[2]] as V3, fov: c.fov };
    },
    update: (t, f) => { const i = idxOf(f), cur = ensure(i); for (const c of holder.children) c.visible = c === cur.root; for (const u of cur.ups) u(t); },
    chars: (t) => {
      const i = idxOf(Math.round(t * 30)), cur = ensure(i), w = WORLDS[ids[i]], [key, x, z, yaw] = w.char;
      return [standOn("scale", key, x + i * OFF, z, yaw, t, "neutral", (xx, zz) => cur.G(xx - i * OFF, zz))];
    },
  };
};
SCENES["water_view"] = waterView;
