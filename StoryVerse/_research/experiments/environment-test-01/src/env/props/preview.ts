// Props preview scenes (registered into the shared SCENES table):
//   props_seeds : frame i = ids[i] built with every seed in args.seeds, side by side (seed-variation sheets)
//   props_row   : one frame with several ids in a row next to an optional scale character (scale line-ups)
import * as THREE from "three";
import { SCENES } from "../scenes/registry";
import { mesh as meshOf } from "../core/registry";
import { bounds } from "../core/geom";
import { standOn } from "../scene/cast";
import type { SceneSpec, CamKey } from "../scene/types";

const fit = (b: THREE.Box3, az: number, el: number, fov: number, pad = 1.08): CamKey => {
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el), vf = THREE.MathUtils.degToRad(fov) / 2;
  const rad = 0.5 * Math.max(s.x * 1.0, Math.hypot(s.y, s.z) * 0.9, 0.4);
  const d = (rad / Math.sin(vf)) * pad;
  return { pos: [c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d], look: [c.x, c.y, c.z], fov };
};
/** lay built objects out along x with a gap; returns the overall box */
const lineUp = (objs: THREE.Object3D[], gap: number, g: THREE.Group) => {
  let x = 0; const all = new THREE.Box3();
  for (const o of objs) {
    const b = bounds(o), w = b.max.x - b.min.x;
    o.position.x += x - b.min.x; o.position.z -= (b.min.z + b.max.z) / 2; g.add(o);
    x += w + gap; all.union(bounds(o));
  }
  return all;
};

SCENES.props_seeds = (args): SceneSpec => {
  const ids = args.ids as string[], seeds = (args.seeds as number[]) ?? [1, 2, 3, 4], holder = new THREE.Group();
  const made = new Map<number, { g: THREE.Group; cam: CamKey }>();
  const ensure = (f: number) => {
    const i = Math.min(ids.length - 1, Math.max(0, f));
    let e = made.get(i);
    if (!e) {
      const g = new THREE.Group(), objs = seeds.map((s) => meshOf(ids[i]).build({ seed: s, lod: 0 }));
      const b = lineUp(objs, Number(args.gap ?? 0.35), g);
      e = { g, cam: fit(b, Number(args.az ?? 24), Number(args.el ?? 16), Number(args.fov ?? 30)) }; made.set(i, e); holder.add(g);
    }
    return e;
  };
  return {
    id: "props_seeds", studio: true, light: "day", look: "day", frames: ids.length, sky: { light: "day", sun: { az: 140, el: 42 } }, dof: 0,
    build: () => holder, cam: (f) => ensure(f).cam,
    update: (_t, f) => { const cur = ensure(f); for (const c of holder.children) c.visible = c === cur.g; },
  };
};

SCENES.props_row = (args): SceneSpec => {
  const rows = (args.rows as string[][]) ?? [args.ids as string[]], holder = new THREE.Group(), made = new Map<number, { g: THREE.Group; cam: CamKey; b: THREE.Box3 }>();
  const ensure = (f: number) => {
    const i = Math.min(rows.length - 1, Math.max(0, f));
    let e = made.get(i);
    if (!e) {
      const g = new THREE.Group(), b = lineUp(rows[i].map((id) => meshOf(id).build({ seed: Number(args.seed ?? 1), lod: 0 })), Number(args.gap ?? 0.5), g);
      const bb = b.clone(); if (args.scaleChar) bb.expandByPoint(new THREE.Vector3(b.max.x + 0.9, 1.6, (b.min.z + b.max.z) / 2));
      e = { g, b, cam: fit(bb, Number(args.az ?? 20), Number(args.el ?? 14), Number(args.fov ?? 30)) }; made.set(i, e); holder.add(g);
    }
    return e;
  };
  return {
    id: "props_row", studio: true, light: "day", look: "day", frames: rows.length, sky: { light: "day", sun: { az: 140, el: 42 } }, dof: 0,
    build: () => holder, cam: (f) => ensure(f).cam,
    update: (_t, f) => { const cur = ensure(f); for (const c of holder.children) c.visible = c === cur.g; },
    chars: args.scaleChar ? (t) => { const cur = [...made.values()].find((x) => x.g.visible) ?? ensure(0); return [standOn("scale", String(args.scaleChar), cur.b.max.x + 0.55, (cur.b.min.z + cur.b.max.z) / 2, 0.3, t, "neutral")]; } : undefined,
  };
};
