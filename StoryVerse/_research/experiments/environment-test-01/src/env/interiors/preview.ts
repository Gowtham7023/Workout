// "interior_view" preview scene: one furnished interior template, viewed from its 9:16 cam anchors, with V3 characters
// standing and SITTING on the template's anchors (scene/cast.ts sitAt with the anchor's seat height).
// args: { id: "int_classroom", seed?: 1, views: [{ cam: "cam_main" | {pos, look, fov}, chars?: Cue[] }], debug?: boolean }
//   frame i renders views[i]. Cue = { key: "jen", sit: "desk_r1c2:seat" } | { key, stand: [x, z, yawDeg] } | { key, at: "teacher_spot" }
// The sun is world-fixed per template (userData.sun, toward the windows) and converted to the camera-relative az that
// EnvWorld expects; the P3 lighting itself is untouched.
import * as THREE from "three";
import { SCENES } from "../scenes/registry";
import { mesh as meshOf } from "../core/registry";
import type { Anchor, V3 } from "../core/types";
import type { SceneSpec, CamKey } from "../scene/types";
import { standOn, sitAt } from "../scene/cast";
import type { ExprName } from "../../videos/school/char/face";
import { TEMPLATES } from "./templates";
import { M, grp, glow, cyl } from "./kit";

type Cue = { key: string; sit?: string; at?: string; stand?: [number, number, number]; expr?: string; k?: number };
type View = { cam: string | { pos: V3; look: V3; fov: number }; chars?: Cue[] };

const findA = (list: Anchor[], id: string) => list.find((a) => a.id === id) ?? list.find((a) => a.id.endsWith(id)) ?? (() => { throw new Error(`interior_view: no anchor "${id}"`); })();
const camOf = (list: Anchor[], c: View["cam"]): CamKey => {
  if (typeof c !== "string") return { pos: c.pos, look: c.look, fov: c.fov };
  const a = findA(list, c), d = a.data ?? {};
  return { pos: a.pos, look: [Number(d.lookX), Number(d.lookY), Number(d.lookZ)], fov: Number(d.fov ?? 50) };
};
const DBG: Record<string, string> = { sit: "#ff8a2a", lie: "#4a8aff", door: "#3fd07a", place: "#ffe04a", cam: "#ff4ad0", spawn: "#ffffff", stand: "#4ae0ff", open: "#a0ff4a", use: "#c08aff", climb: "#ff4a4a", grip: "#ffaa88" };

export const interiorView = (args: Record<string, unknown>): SceneSpec => {
  const id = String(args.id ?? "int_classroom"), seed = Number(args.seed ?? 1), def = meshOf(id), anchors = def.anchors ?? [];
  const views: View[] = (args.views as View[]) ?? [{ cam: (anchors.find((a) => a.kind === "cam")?.id ?? "cam_main") }];
  const cams = views.map((v) => camOf(anchors, v.cam));
  // world sun -> camera-relative azimuth (EnvWorld.sunFor rotates the mean camera forward by az)
  const T = TEMPLATES.get(id), sd = new THREE.Vector3(...(T?.sun ?? [0.7, 0.8, 0.4])).normalize();
  let fx = 0, fz = 0; for (const c of cams) { const x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], l = Math.hypot(x, z) || 1; fx += x / l; fz += z / l; }
  const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  const hl = Math.hypot(sd.x, sd.z) || 1, dx = sd.x / hl, dz = sd.z / hl;
  const az = THREE.MathUtils.radToDeg(Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz)), el = THREE.MathUtils.radToDeg(Math.asin(sd.y));
  let root: THREE.Object3D | null = null;
  const build = () => {
    if (root) return root;
    root = def.build({ seed, lod: 0 });
    if (args.debug) {
      const g = grp("anchor_debug");
      for (const a of (root.userData.anchors as Anchor[]) ?? anchors) {
        const m = glow(DBG[a.kind] ?? "#ffffff", 1.6);
        if (a.kind === "cam") { const b = M(new THREE.BoxGeometry(0.16, 0.12, 0.22), m, a.pos); if (a.dir) b.lookAt(a.pos[0] + a.dir[0], a.pos[1] + a.dir[1], a.pos[2] + a.dir[2]); g.add(b); continue; }
        const s = M(new THREE.SphereGeometry(0.055, 12, 8), m, a.pos); g.add(s);
        g.add(M(cyl(0.006, 0.006, Math.max(0.01, a.pos[1]), 6), m, [a.pos[0], 0, a.pos[2]]));
        if (a.dir) { const tip = M(new THREE.ConeGeometry(0.035, 0.12, 8), m); tip.position.set(a.pos[0] + a.dir[0] * 0.14, a.pos[1], a.pos[2] + a.dir[2] * 0.14); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...a.dir).normalize()); g.add(tip); }
      }
      g.traverse((c) => { c.castShadow = false; });
      root.add(g);
    }
    return root;
  };
  const frameOf = (t: number) => Math.min(views.length - 1, Math.max(0, Math.round(t * 30)));
  return {
    id: `interior_view_${id}`, light: "day", look: "interior", indoor: true, frames: views.length, dof: Number(args.dof ?? 0),
    sky: { light: "day", sun: { az, el } }, shadowR: Number(args.shadowR ?? 9),
    build,
    cam: (f) => cams[Math.min(cams.length - 1, Math.max(0, f))],
    chars: (t) => {
      const v = views[frameOf(t)], list = (root?.userData.anchors as Anchor[]) ?? anchors;
      return (v.chars ?? []).map((c, i) => {
        const cid = `c${i}_${c.key}`, ex = (c.expr ?? "neutral") as ExprName;
        if (c.sit) {
          const a = findA(list, c.sit), yaw = a.dir ? Math.atan2(a.dir[0], a.dir[2]) : 0, sh = Number(a.data?.seatH ?? a.pos[1]);
          return sitAt(cid, c.key, a.pos[0], a.pos[2], yaw, sh, c.k ?? 1, t, ex, a.pos[1] - sh);
        }
        if (c.at) { const a = findA(list, c.at), yaw = a.dir ? Math.atan2(a.dir[0], a.dir[2]) : 0; return standOn(cid, c.key, a.pos[0], a.pos[2], yaw, t, ex); }
        const [x, z, yd] = c.stand ?? [0, 0, 0];
        return standOn(cid, c.key, x, z, THREE.MathUtils.degToRad(yd), t, ex);
      });
    },
  };
};
SCENES["interior_view"] = interiorView;
