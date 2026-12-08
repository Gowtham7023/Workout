// Terrain agent preview scenes (registered into SCENES):
//   "terrain_view": frame i = shots[i]: { ter, seed?, params?, lod?, cam: "ground" | "aerial" | "close" | "low" | {pos,look,fov},
//                   at?: [x,z], yaw?: deg, road?: { id, path, width?, params? }, land?: { id, pos, yaw?, seed? }[], chars?: Cue[] }
//   Terrains / roads are built once per distinct key and toggled per frame (one browser session renders a whole sheet).
//   Characters stand / walk ON the terrain (cast.ts standOn / walkOn with the terrain's exact height function).
//   Cue "stand"/"walk" x,z may be "slope" -> the nearest point to `at` whose slope is 12-22 deg.
import * as THREE from "three";
import { SCENES } from "../scenes/registry";
import type { SceneSpec, CamKey } from "../scene/types";
import { mesh as meshOf } from "../core/registry";
import { standOn, walkOn } from "../scene/cast";
import type { V3 } from "../core/types";

type Cue = { kind: "stand"; key: string; x: number | "slope"; z?: number; yaw?: number } | { kind: "walk"; key: string; from: [number, number]; to: [number, number]; speed?: number };
type Shot = { ter: string; seed?: number; params?: Record<string, unknown>; lod?: 0 | 1 | 2; cam?: string | CamKey; at?: [number, number]; yaw?: number; dist?: number; fov?: number;
  road?: { id: string; path: V3[]; width?: number; params?: Record<string, unknown> }; land?: { id: string; pos: [number, number]; yaw?: number; seed?: number; params?: Record<string, unknown> }[]; chars?: Cue[]; t?: number };

const terrainView = (args: Record<string, unknown>): SceneSpec => {
  const shots = (args.shots as Shot[]) ?? [];
  const holder = new THREE.Group(), cache = new Map<string, THREE.Object3D>(), per = new Map<number, { objs: THREE.Object3D[]; H: (x: number, z: number) => number; slope: (x: number, z: number) => number; cam: CamKey; spot?: [number, number] }>();
  const get = (key: string, mk: () => THREE.Object3D) => { let o = cache.get(key); if (!o) { o = mk(); cache.set(key, o); holder.add(o); } return o; };
  const ensure = (f: number) => {
    const i = Math.min(shots.length - 1, Math.max(0, f));
    let e = per.get(i);
    if (e) return e;
    const s = shots[i], seed = s.seed ?? 7;
    const T = get(`T|${s.ter}|${seed}|${s.lod ?? 1}|${JSON.stringify(s.params ?? {})}`, () => meshOf(s.ter).build({ seed, lod: s.lod ?? 1, params: s.params }));
    const H = (T.userData.height as (x: number, z: number) => number) ?? (() => 0);
    const slope = (T.userData.slope as (x: number, z: number) => number) ?? (() => 0);
    const objs = [T];
    if (s.road) { const R = s.road; objs.push(get(`R|${R.id}|${s.ter}|${seed}|${JSON.stringify(R.path)}`, () => meshOf(R.id).build({ seed, lod: 0, params: { path: R.path, width: R.width, ground: H, ...R.params } }))); }
    for (const L of s.land ?? []) objs.push(get(`L|${L.id}|${L.pos}|${s.ter}|${seed}`, () => { const o = meshOf(L.id).build({ seed: L.seed ?? 3, lod: 0, params: L.params }); o.position.set(L.pos[0], H(L.pos[0], L.pos[1]), L.pos[1]); o.rotation.y = THREE.MathUtils.degToRad(L.yaw ?? 0); return o; }));
    const [ax, az] = s.at ?? [0, 0], yaw = THREE.MathUtils.degToRad(s.yaw ?? 0), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    let spot: [number, number] | undefined;
    if (s.chars?.some((c) => c.kind === "stand" && c.x === "slope")) {
      let best = 1e9;
      for (let r = 0; r < 30; r += 0.5) for (let a = 0; a < 24; a++) { const x = ax + Math.cos(a / 24 * 6.283) * r, z = az + Math.sin(a / 24 * 6.283) * r, sl = slope(x, z); if (sl > 13 && sl < 24 && r < best) { best = r; spot = [x, z]; } if (spot) break; }
      spot ??= [ax, az];
    }
    let cam: CamKey;
    const ch = (x: number, z: number) => H(x, z);
    if (typeof s.cam === "object") cam = s.cam;
    else if (s.cam === "aerial") { const d = s.dist ?? 60; cam = { pos: [ax - fx * d * 0.8, ch(ax, az) + d * 0.62, az - fz * d * 0.8], look: [ax + fx * 5, ch(ax, az), az + fz * 5], fov: s.fov ?? 40 }; }
    else if (s.cam === "close") { const d = s.dist ?? 4; cam = { pos: [ax - fx * d * 0.7, ch(ax, az) + d * 0.75, az - fz * d * 0.7], look: [ax + fx * d * 0.3, ch(ax + fx * d * 0.3, az + fz * d * 0.3), az + fz * d * 0.3], fov: s.fov ?? 45 }; }
    else if (s.cam === "low") { const d = s.dist ?? 5, tx = spot?.[0] ?? ax, tz = spot?.[1] ?? az, cx = tx - fx * d, cz = tz - fz * d; cam = { pos: [cx, Math.max(ch(cx, cz) + 1.1, ch(tx, tz) + 0.9), cz], look: [tx, ch(tx, tz) + 0.75, tz], fov: s.fov ?? 40 }; }
    else { const ey = ch(ax, az) + 1.7, lx = ax + fx * 20, lz = az + fz * 20; cam = { pos: [ax, ey, az], look: [lx, Math.min(ey - 1.2, ch(lx, lz) + 0.6), lz], fov: s.fov ?? 55 }; }
    e = { objs, H, slope, cam, spot }; per.set(i, e);
    return e;
  };
  const cur = { f: 0 };
  return {
    id: "terrain_view", light: "day", look: "day", frames: shots.length, dof: 0,
    sky: { light: "day", sun: { az: (args.sunAz as number) ?? 125, el: (args.sunEl as number) ?? 38 } },
    shadowR: args.shadowR as number | undefined,
    build: () => holder,
    cam: (f) => ensure(f).cam,
    update: (_t, f) => { cur.f = f; const e = ensure(f); for (const c of holder.children) c.visible = e.objs.includes(c); },
    chars: shots.some((s) => s.chars?.length) ? (t) => {
      const s = shots[Math.min(shots.length - 1, cur.f)], e = ensure(cur.f), tt = s.t ?? t;
      return (s.chars ?? []).map((c, k) => {
        if (c.kind === "walk") return walkOn(`w${k}`, c.key, [c.from[0], 0, c.from[1]], [c.to[0], 0, c.to[1]], tt, c.speed ?? 1, "neutral", e.H);
        const [x, z] = c.x === "slope" ? e.spot! : [c.x, c.z ?? 0];
        return standOn(`s${k}`, c.key, x, z, THREE.MathUtils.degToRad(c.yaw ?? 0), tt, "neutral", e.H);
      });
    } : undefined,
  };
};
SCENES["terrain_view"] = terrainView;
