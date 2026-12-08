// Scene factory: maps inputProps { env: { scene, args } } to a SceneSpec. Preview scenes live here; prototype
// locations register themselves in locations/ and are reached with scene "loc" + args.id.
// SCENES must be initialised BEFORE the area modules (their preview files register into it at import time)
export { SCENES } from "./registry";
import { SCENES } from "./registry";
import * as THREE from "three";
import "../assets";
import type { SceneSpec, CamKey } from "../scene/types";
import { all, get, mesh as meshOf, location as locOf } from "../core/registry";
import type { MeshEntry, MaterialEntry, V3 } from "../core/types";
import { M, G, box, bbox, bounds } from "../core/geom";
import { mat } from "../materials/library";
import { standOn } from "../scene/cast";
import { buildLocation } from "../assembly/assemble";

const fitCam = (b: THREE.Box3, az = 32, el = 14, fov = 30, pad = 1.12, aspect = 1): CamKey => {
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const rad = Math.max(0.35, 0.5 * Math.hypot(s.x, s.y, s.z));
  const vf = THREE.MathUtils.degToRad(fov) / 2, hf = Math.atan(Math.tan(vf) * aspect), d = (rad / Math.sin(Math.min(vf, hf))) * pad;
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  return { pos: [c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d], look: [c.x, c.y, c.z], fov };
};

/** neutral asset preview sheet: frame i shows registry mesh ids[i] on a studio floor (optional scale character) */
const assetSheet = (args: { ids: string[]; scaleChar?: string; az?: number; el?: number; fov?: number; seed?: number }): SceneSpec => {
  const holder = new THREE.Group(), built = new Map<number, { obj: THREE.Object3D; b: THREE.Box3; cam: CamKey }>();
  const ensure = (f: number) => {
    const i = Math.min(args.ids.length - 1, Math.max(0, f));
    let e = built.get(i);
    if (!e) {
      const def = meshOf(args.ids[i]), obj = def.build({ seed: args.seed ?? 1, lod: 0 });
      const b = bounds(obj), sb = b.clone();
      if (args.scaleChar) { const s = b.getSize(new THREE.Vector3()); sb.expandByPoint(new THREE.Vector3(b.max.x + 0.7, 1.4, b.getCenter(new THREE.Vector3()).z)); void s; }
      e = { obj, b, cam: fitCam(sb, args.az ?? 32, args.el ?? 14, args.fov ?? 30) };
      built.set(i, e); holder.add(obj);
    }
    return e;
  };
  return {
    id: "assets", studio: true, light: "day", look: "day", frames: args.ids.length,
    sky: { light: "day", sun: { az: 140, el: 42 } }, dof: 0,
    build: () => holder,
    cam: (f) => ensure(f).cam,
    update: (_t, f) => { const cur = ensure(f); for (const c of holder.children) c.visible = c === cur.obj; },
    chars: args.scaleChar ? (t) => { const e = ensure(0); void e; const cur = [...built.values()].find((x) => x.obj.visible) ?? e; return [standOn("scale", args.scaleChar!, cur.b.max.x + 0.55, (cur.b.min.z + cur.b.max.z) / 2, 0.35, t, "neutral")]; } : undefined,
  };
};

/** material swatch: a wall panel, a floor patch, a sphere and a bevelled cube in one material (frame i = ids[i]) */
const materialSheet = (args: { ids: string[] }): SceneSpec => {
  const holder = new THREE.Group(), made = new Map<number, THREE.Object3D>();
  const ensure = (f: number) => {
    const i = Math.min(args.ids.length - 1, Math.max(0, f));
    let o = made.get(i);
    if (!o) {
      const m = mat(args.ids[i]);
      const wall = M(bbox(2.4, 2.0, 0.12, 0.01), m, [0, 0, -0.9]);
      const floor = M(box(2.4, 0.04, 1.8), m, [0, 0, 0]);
      const sph = M(new THREE.SphereGeometry(0.32, 48, 32), m, [-0.55, 0.36, 0.35]);
      fixSphereUV(sph.geometry as THREE.BufferGeometry, 0.32);
      const cube = M(bbox(0.5, 0.5, 0.5, 0.04), m, [0.55, 0.04, 0.25], [0, 0.5, 0]);
      o = G(wall, floor, sph, cube); made.set(i, o); holder.add(o);
    }
    return o;
  };
  return {
    id: "materials", studio: true, light: "day", look: "day", frames: args.ids.length, sky: { light: "day", sun: { az: 145, el: 40 } }, dof: 0,
    build: () => holder,
    cam: () => ({ pos: [0.0, 1.55, 3.3], look: [0, 0.75, -0.2], fov: 38 }),
    update: (_t, f) => { const cur = ensure(f); for (const c of holder.children) c.visible = c === cur; },
  };
};
const fixSphereUV = (g: THREE.BufferGeometry, r: number) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * r, uv.getY(i) * Math.PI * r); };

export const sceneFor = (name: string, args: Record<string, unknown>): SceneSpec => {
  if (name === "assets") return assetSheet(args as never);
  if (name === "materials") return materialSheet(args as never);
  if (name === "loc") return buildLocation(locOf(String(args.id)).config, args);
  if (name === "studio_test") return materialSheet({ ids: all().filter((e) => e.kind === "material").map((e) => e.id) });
  const custom = SCENES[name];
  if (custom) return custom(args);
  throw new Error(`unknown env scene "${name}"`);
};
export type { MeshEntry, MaterialEntry, V3 };
void get;
import "./bench";
import "./interact";
