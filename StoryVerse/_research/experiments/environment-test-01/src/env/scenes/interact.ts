// Phase 11 character <-> environment interaction tests (lead). Each scene = a prototype location + scripted V3
// characters using the FROZEN motion tools (locomote, sit, carry gesture, handover, onSurface) plus env-side helpers
// (scene/cast.ts climbStairs, world props attached to solved wrists). Nothing in the character system is modified.
import * as THREE from "three";
import { SCENES } from "./registry";
import type { SceneSpec } from "../scene/types";
import { location, mesh } from "../core/registry";
import { buildLocation, assemble } from "../assembly/assemble";
import type { LocationConfig } from "../assembly/schema";
import { place, bodyOf, charDef, climbStairs, walkOn, standOn } from "../scene/cast";
import { locomote, linePath, sit, applyOver, G, handover, stand, smoother } from "../../videos/school/char/motion";
import { walkStyleOf } from "../../videos/school/kit/gait";
import type { V3 } from "../core/types";

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** a location scene whose characters / props are scripted by `script` */
const ix = (locId: string, cam: { pos: V3; look: V3; fov: number }, frames: number, script: (t: number, A: ReturnType<typeof assemble>, extra: THREE.Group) => ReturnType<NonNullable<SceneSpec["chars"]>>,
  after?: (solved: Parameters<NonNullable<SceneSpec["afterChars"]>>[0], t: number, extra: THREE.Group) => void, opts: Partial<SceneSpec> = {}): SceneSpec => {
  const cfg = location(locId).config as LocationConfig;
  let A: ReturnType<typeof assemble> | null = null; const extra = new THREE.Group();
  const base = buildLocation(cfg, { chars: false });
  const ensure = () => (A ??= assemble(cfg));
  return { ...base, frames, build: () => { const g = new THREE.Group(); g.add(ensure().root, extra); return g; },
    update: (t) => { for (const u of ensure().updates) u(t); },
    cam: () => cam, chars: (t) => script(t, ensure(), extra), afterChars: after ? (s, t) => after(s, t, extra) : undefined, ...opts };
};
/** attach a registry prop so that its grip anchor sits in the given hand of a solved character */
const holdProp = (extra: THREE.Group, key: string, propId: string, seed = 1) => {
  let o = extra.getObjectByName(key);
  if (!o) { o = mesh(propId).build({ seed, lod: 0 }); o.name = key; extra.add(o); }
  return o;
};
const gripOf = (propId: string) => (mesh(propId).anchors ?? []).find((a) => a.kind === "grip")?.pos ?? [0, 0, 0];

// 1. sitting down on a classroom desk seat (walk in along the aisle, turn, sit)
SCENES.ix_sit = () => ix("loc_classroom", { pos: [2.6, 1.35, 3.2], look: [-0.8, 0.8, -0.5], fov: 48 }, 120, (t, A) => {
  const an = A.anchors.find((a) => a.id.endsWith("desk_r2c3:seat"))!, B = bodyOf("jen"), yaw = Math.atan2(an.worldDir![0], an.worldDir![2]);
  const seat: V3 = [an.world[0], 0, an.world[2]], start: V3 = [seat[0] + 1.6, 0, seat[2] + 0.1];
  const tw = 2.0, ts = 2.4, k = smoother(Math.min(1, Math.max(0, (t - ts) / 1.0)));
  let P;
  if (t < tw) P = locomote(B, linePath(start, [seat[0] - 100, 0, seat[2] + 0.1]), 0.75 * Math.min(t, tw) * (1.6 / 1.5), { kind: "walk", speed: 0.8, posture: walkStyleOf(charDef("jen")) }, t);
  else P = sit(B, seat, yaw, Number(an.data?.seatH ?? 0.34), k, t);
  return [place("jen", "jen", P, t < ts + 1 ? "neutral" : "happy", t), standOn("head", "head", -3.6, 0, Math.PI / 2, t, "neutral")];
});
// 2. climbing the school entrance steps (climb anchor data: stepH / stepD / steps)
SCENES.ix_stairs = () => ix("loc_school_campus", { pos: [4.6, 1.5, 3.5], look: [0, 1.3, -5], fov: 46 }, 150, (t, A) => {
  const an = A.anchors.find((a) => a.kind === "climb" && a.tag === "school")!;
  const d = an.data ?? {}, stepH = Number(d.stepH ?? 0.17), stepD = Number(d.stepD ?? 0.3), steps = Number(d.steps ?? 4);
  const dir = an.worldDir ?? [0, 0, -1], yaw = Math.atan2(dir[0], dir[2]);
  const base: V3 = [an.world[0], A.height(an.world[0], an.world[2]), an.world[2]];
  return [climbStairs("jen", "jen", base, yaw, stepH, stepD, steps, t, 0.55, "determined", 1.6)];
});
// 3. carrying a suitcase (carry gesture from the frozen motion tools + a 3D world prop on the solved wrist)
SCENES.ix_carry = () => ix("loc_school_campus", { pos: [3.6, 1.4, 13], look: [0.2, 0.9, 6], fov: 46 }, 120, (t, A) => {
  const B = bodyOf("bro"), H = A.height, a: V3 = [0.6, 0, 12.5], speed = 0.8;
  const P = locomote(B, linePath(a, [a[0] - 0.6, 0, a[2] - 100]), speed * t, { kind: "walk", speed, posture: walkStyleOf(charDef("bro")) }, t);
  applyOver(P, G.carry(1, 1)(B, P, 1, 0), 1);
  const Q = { ...P, root: [P.root[0], P.root[1] + H(P.root[0], P.root[2]), P.root[2]] as V3, feet: P.feet.map((f) => ({ ...f, at: [f.at[0], f.at[1] + H(f.at[0], f.at[2]), f.at[2]] as V3 })) as typeof P.feet, hands: P.hands.map((h) => ({ ...h, at: [h.at[0], h.at[1] + H(h.at[0], h.at[2]), h.at[2]] as V3 })) as typeof P.hands };
  return [place("bro", "bro", Q, "determined", t)];
}, (S, t, extra) => {
  const s = S.get("bro"); if (!s) return;
  const o = holdProp(extra, "case", "prop_suitcase_vintage", 3), g = gripOf("prop_suitcase_vintage"), w = s.sk.wr[1];
  o.position.set(w[0] - g[0], w[1] - g[1] - 0.03, w[2] - g[2]); o.rotation.set(0, Math.PI / 2 + Math.atan2(s.sk.fwd[0], s.sk.fwd[2]), 0);
});
// 4. handing over a stack of books (motion.ts handover + the prop switches hands at full reach)
SCENES.ix_handover = () => ix("loc_classroom", { pos: [2.2, 1.35, 3.6], look: [0.2, 0.95, 0.9], fov: 44 }, 120, (t) => {
  const pa: V3 = [-0.1, 0, 1.8], pb: V3 = [1.1, 0, 1.6], mid: V3 = [0.5, 0.78, 1.7];
  const w = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.8) / 2.4))));
  const Ba = bodyOf("head"), Bb = bodyOf("jen");
  let Pa = stand(Ba, pa, Math.atan2(pb[0] - pa[0], pb[2] - pa[2]), t, 2), Pb = stand(Bb, pb, Math.atan2(pa[0] - pb[0], pa[2] - pb[2]), t, 5);
  applyOver(Pa, G.holdTwo(0.62, 0.55)(Ba, Pa, 1, 0), t < 2.0 ? 1 : 1 - smooth(2.0, 2.6, t));
  applyOver(Pb, G.holdTwo(0.62, 0.55)(Bb, Pb, 1, 0), smooth(1.2, 2.0, t));
  Pa = handover(Pa, mid, w, 0.55); Pb = handover(Pb, mid, w, 0.55);
  return [place("head", "head", Pa, "happy", t), place("jen", "jen", Pb, t > 2 ? "happy" : "surprised", t)];
}, (S, t, extra) => {
  const giver = t < 2.0 ? S.get("head") : S.get("jen"); if (!giver) return;
  const o = holdProp(extra, "books", "prop_book_stack", 2), w0 = giver.sk.wr[0], w1 = giver.sk.wr[1];
  o.position.set((w0[0] + w1[0]) / 2, (w0[1] + w1[1]) / 2 - 0.09, (w0[2] + w1[2]) / 2); o.rotation.y = Math.atan2(giver.sk.fwd[0], giver.sk.fwd[2]);
});
// 5. walking through a furnished room (workshop lanes)
SCENES.ix_room_walk = () => ix("loc_workshop", { pos: [3.6, 1.7, 4.4], look: [-1.6, 1.2, -1.8], fov: 54 }, 150, (t) => [walkOn("jen", "jen", [0.1, 0, 2.6], [-0.55, 0, -2.4], t, 0.8, "surprised"), standOn("uncle", "uncle", -0.7, -2.85, Math.PI, t, "determined")]);
// 6/7/8/9 are location previews with cue overrides: flat walk (campus), slope walk (forest hummocks), moving deck
// (river rope bridge), running (coast) — see variants/lead_interact.json.
export {};
