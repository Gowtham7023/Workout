// Architecture preview scenes (registered into the shared SCENES table; browser only - the character code is loaded
// lazily so the headless validator never pulls it in).
//  arch_sheet : frame i = items[i] (registry id, seed, lod, params) on the studio floor, camera fitted (or a fixed
//               `radius` so different buildings share one scale), optional V3 scale character beside it
//  arch_close : frame i = close-up camera { pos, look, fov } on a building (facade detail), optional character
//  arch_comp  : frame i = component board i (windows, doors, roofs, columns, stairs + railings, parts)
//  arch_period: frame i = the same footprint composed in a different period style (styles.ts)
import * as THREE from "three";
import { SCENES } from "../scenes/registry";
import type { SceneSpec, CamKey } from "../scene/types";
import type { V3 } from "../core/types";
import { mesh as meshOf } from "../core/registry";
import { bounds } from "../core/geom";

type Item = { id?: string; seed?: number; lod?: 0 | 1 | 2; params?: Record<string, unknown>; az?: number; el?: number; radius?: number; pos?: V3; look?: V3; fov?: number; char?: { key: string; x: number; z: number; yaw?: number } | false; board?: number; period?: string; t?: number };
type Args = { items: Item[]; scaleChar?: string; az?: number; el?: number; fov?: number; radius?: number };

let standOnL: null | ((id: string, key: string, x: number, z: number, yaw: number, t: number, expr?: string, ground?: (x: number, z: number) => number) => unknown) = null;
const fit = (b: THREE.Box3, az: number, el: number, fov: number, radius?: number): CamKey => {
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), rad = radius ?? 0.5 * Math.hypot(s.x, s.y, s.z);
  const d = (rad / Math.sin(THREE.MathUtils.degToRad(fov) / 2)) * 1.08, a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  if (radius) c.y = Math.max(c.y, radius * 0.45);
  return { pos: [c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d], look: [c.x, c.y, c.z], fov };
};

const generic = (args: Args, make: (it: Item, i: number) => THREE.Object3D): SceneSpec => {
  const holder = new THREE.Group(), built = new Map<number, { obj: THREE.Object3D; b: THREE.Box3; cam: CamKey; char?: { key: string; x: number; z: number; yaw: number } }>();
  const ensure = (f: number) => {
    const i = Math.min(args.items.length - 1, Math.max(0, f));
    let e = built.get(i);
    if (!e) {
      const it = args.items[i], obj = make(it, i), b = bounds(obj);
      const cam = it.pos && it.look ? { pos: it.pos, look: it.look, fov: it.fov ?? 30 } : fit(b, it.az ?? args.az ?? 32, it.el ?? args.el ?? 14, it.fov ?? args.fov ?? 30, it.radius ?? args.radius);
      const ck = it.char === false ? undefined : it.char ? { yaw: 0.3, ...it.char } : args.scaleChar ? { key: args.scaleChar, x: b.max.x + 0.6, z: b.max.z - 0.4, yaw: 0.35 } : undefined;
      e = { obj, b, cam, char: ck }; built.set(i, e); holder.add(obj);
    }
    return e;
  };
  return {
    id: "arch", studio: true, light: "day", look: "day", frames: args.items.length, sky: { light: "day", sun: { az: 140, el: 40 } }, dof: 0,
    build: () => holder,
    cam: (f) => ensure(f).cam,
    update: (t, f) => { const cur = ensure(f); for (const c of holder.children) c.visible = c === cur.obj; const tt = args.items[Math.min(args.items.length - 1, f)].t; cur.obj.traverse((o) => { if (typeof o.userData.update === "function" && o.userData.keep) o.userData.update(tt ?? t); }); },
    chars: (t) => {
      const cur = [...built.values()].find((x) => x.obj.visible); if (!cur?.char || !standOnL) return [];
      const deck = cur.obj.userData.deck as { y: (x: number, z: number, t: number) => number; x: (z: number, t: number) => number } | undefined;
      const tt = args.items.find((_, i) => built.get(i) === cur)?.t ?? t;
      if (deck && Math.abs(cur.char.z) < 9.5) { const dx = deck.x(cur.char.z, tt); return [standOnL("arch_scale", cur.char.key, cur.char.x + dx, cur.char.z, cur.char.yaw, t, "neutral", (x: number, z: number) => deck.y(x - deck.x(z, tt), z, tt))] as never; }
      return [standOnL("arch_scale", cur.char.key, cur.char.x, cur.char.z, cur.char.yaw, t)] as never;
    },
  };
};
const fromRegistry = (it: Item) => meshOf(it.id!).build({ seed: it.seed ?? 1, lod: it.lod ?? 0, params: it.params });

if (typeof document !== "undefined") {
  import("../scene/cast").then((m) => { standOnL = m.standOn as never; }).catch(() => {});
  SCENES.arch_sheet = (a) => generic(a as Args, fromRegistry);
  SCENES.arch_close = (a) => generic(a as Args, fromRegistry);
  SCENES.arch_comp = (a) => generic(a as Args, (it) => BOARDS[it.board ?? 0](it.seed ?? 1));
  SCENES.arch_period = (a) => generic(a as Args, (it) => PERIOD(it.period ?? "victorian", it.seed ?? 1, it.lod ?? 0));
}
// late-bound (filled by boards.ts / styles.ts) to keep this module light
export const BOARDS: ((seed: number) => THREE.Object3D)[] = [];
export let PERIOD: (period: string, seed: number, lod: 0 | 1 | 2) => THREE.Object3D = () => new THREE.Group();
export const setPeriod = (f: typeof PERIOD) => { PERIOD = f; };
