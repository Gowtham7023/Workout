// Character lab (Phase 9D-F): motion / interaction tests staged in the real story sets under the approved P3 lighting.
// Each scene: the story shot whose set + light it borrows, a camera, a duration and a staging function.
import { V3, Pose, rad, add } from "./rig";
import { DESIGNS, CAST, bodyOf, Design } from "./design";
import { stand, locomote, linePath, arcPath, turnInPlace, sit, lookAt, playClips, G, Clip, applyOver, blendPose, pushup } from "./motion";
import { EXPR, ExprName, faceAt, blinkAt, dartAt, talkAt, mixFace, Face } from "./face";
import { CharPlace } from "./actor";
import { prop, PropKind } from "./props";
import { GATE, ROOM, DINER, D0, HALL } from "../story";
import type { Stage, CamInfo } from "../cast";

type Cam = { pos: V3; look: V3; fov: number; roll?: number };
export type LabScene = { shot: number; frames: number; cam: (t: number) => Cam; chars: (t: number, D: Design) => CharPlace[] };
const at = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
const sm = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const L3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
/** stage "cheat": face the partner but open up toward the camera by k (classic two-shot staging) */
const cheat = (from: V3, partner: V3, cam: V3, k = 0.45) => { const a = yawTo(from, partner), b = yawTo(from, cam); const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; };

/** build a CharPlace with automatic blinks and eye darts */
export const mk = (id: string, key: string, D: Design, pose: Pose, face: Face, t: number, extra: Partial<CharPlace> = {}): CharPlace => ({
  id, design: D, spec: CAST[key], pose, face, blink: blinkAt(t, CAST[key].seed * 7 + id.length), look: dartAt(t, CAST[key].seed), ...extra,
});
const ex = (keys: [number, ExprName][], t: number) => faceAt(keys, t, 0.07);

export const LAB: Record<string, LabScene> = {
  // 0. push-ups (reusable primitive): side-on low camera, then a three-quarter view; the same timing curve as shot 10
  pushup: { shot: 10, frames: 180, cam: (t) => t < 3 ? { pos: at(ROOM, 0.65, 0.6, 3.4), look: at(ROOM, 0.65, 0.3, -0.45), fov: 40 }
      : { pos: at(ROOM, 2.3, 0.85, 2.9), look: at(ROOM, 0.75, 0.3, -0.45), fov: 40 },
    chars: (t, D) => {
      const B = bodyOf(D, CAST.jen), k = 0.5 - 0.5 * Math.cos(2 * Math.PI * 1.15 * t);
      const P = pushup(B, at(ROOM, 1.0, 0, -0.45), Math.PI / 2, k, t, 1, -rad(30)); // camera on the right side: face turns toward it
      const f = faceAt([[0, k > 0.6 ? "pained" : "determined"]], t);
      return [mk("jen", "jen", D, P, { ...f, sweat: 0.4 + 0.5 * k }, t)];
    } },
  // 1. walk across the frame (side view), then a second kid walks diagonally toward the camera (3/4 -> front)
  walk: { shot: 3, frames: 180, cam: () => ({ pos: at(GATE, 0, 1.35, 12.5), look: at(GATE, 0, 0.72, 4.2), fov: 40 }),
    chars: (t, D) => {
      const Bj = bodyOf(D, CAST.jen), Bb = bodyOf(D, CAST.bro);
      const pj = linePath(at(GATE, -2.4, 0, 4.0), at(GATE, 3.4, 0, 4.0)), pb = linePath(at(GATE, 1.5, 0, 0.5), at(GATE, -0.6, 0, 7.5));
      const P1 = locomote(Bj, pj, 1.05 * t, { kind: "walk", speed: 1.05 }, t, 1);
      const P2 = locomote(Bb, pb, 0.95 * t, { kind: "walk", speed: 0.95 }, t, 2);
      applyOver(P2, G.carry(1, 1)(Bb, P2, 0, 0), 1);
      return [mk("jen", "jen", D, P1, EXPR.happy, t), mk("bro", "bro", D, P2, EXPR.determined, t, { props: [prop("suitcase", 1)] })];
    } },
  // 2. run: the brother runs along a curve past the camera
  run: { shot: 3, frames: 120, cam: (t) => ({ pos: at(GATE, 0.0, 1.4, 13.5), look: at(GATE, 0.2, 0.7, 5.0), fov: 40 }),
    chars: (t, D) => {
      const B = bodyOf(D, CAST.bro), P = locomote(B, arcPath(at(GATE, 0.3, 0, 4.6), 2.6, Math.PI * 0.95, -1), 2.6 * t, { kind: "run", speed: 2.6 }, t, 2);
      return [mk("bro", "bro", D, P, EXPR.excited, t)];
    } },
  // 3. turn: walk toward the camera, stop, turn round on the spot, walk away (front -> back views)
  turn: { shot: 3, frames: 210, cam: () => ({ pos: at(GATE, 0.4, 1.2, 9.0), look: at(GATE, 0, 0.8, 4.0), fov: 40 }),
    chars: (t, D) => {
      const B = bodyOf(D, CAST.jen), a = at(GATE, 0, 0, 1.0), b = at(GATE, 0, 0, 5.0), yaw0 = 0;
      let P: Pose; let face = EXPR.neutral;
      const tw = 4.0 / 1.1; // walk in, stop, turn round (head leads), walk away
      const walkIn = (tt: number) => locomote(B, linePath(a, b), Math.min(4.0, 1.1 * tt), { kind: "walk", speed: 1.1 }, tt, 1);
      const turn = (tt: number) => turnInPlace(B, b, yaw0, Math.PI, tt, tw + 0.25, 0.85, 1);
      const walkOut = (tt: number) => locomote(B, linePath(b, at(GATE, 0, 0, 0.5)), Math.max(0, 1.0 * (tt - tw - 1.2)), { kind: "walk", speed: 1.0 }, tt, 1);
      if (t < tw) P = walkIn(t);
      else if (t < tw + 1.2) { P = blendPose(walkIn(tw), turn(t), Math.min(1, (t - tw) / 0.4)); face = EXPR.thinking; }
      else P = blendPose(turn(t), walkOut(t), sm((t - tw - 1.2) / 0.3));
      return [mk("jen", "jen", D, P, face, t)];
    } },
  // 4. two-character conversation in the dorm room: look-at, talking, gestures, expression changes
  talk: { shot: 8, frames: 240, cam: (t) => ({ pos: at(ROOM, -0.45 + 0.04 * t, 1.3, 3.7), look: at(ROOM, -0.45, 0.95, -0.45), fov: 40 }),
    chars: (t, D) => {
      const Bj = bodyOf(D, CAST.jen), Br = bodyOf(D, CAST.roomie);
      const pj = at(ROOM, -0.95, 0, -0.3), pr = at(ROOM, 0.05, 0, -0.55);
      const cp = at(ROOM, -0.45, 1.3, 3.7), Pj = stand(Bj, pj, cheat(pj, pr, cp, 0.5), t, 1), Pr = stand(Br, pr, cheat(pr, pj, cp, 0.45), t, 6);
      const headR = add(pr, [0, 1.3, 0]), headJ = add(pj, [0, 1.15, 0]);
      const lj = lookAt(Bj, Pj, headR, 0.55), lr = lookAt(Br, Pr, headJ, 0.55); // cheat the gaze toward the lens too
      const cj: Clip[] = [{ g: G.explain(), t0: 0.4, t1: 2.6 }, { g: G.shrug(), t0: 5.4, t1: 6.6, att: 0.25 }];
      const cr: Clip[] = [{ g: G.crossArms(), t0: 0.2, t1: 2.9 }, { g: G.point(headJ, 1), t0: 3.1, t1: 4.4, att: 0.25 }, { g: G.think(), t0: 6.8, t1: 7.9 }];
      playClips(Bj, Pj, cj, t); playClips(Br, Pr, cr, t);
      const fj = ex([[0, "happy"], [2.8, "surprised"], [3.4, "worried"], [5.3, "confused"], [6.9, "smirk"]], t);
      const fr = ex([[0, "stern"], [3.0, "angry"], [4.6, "smirk"], [6.7, "thinking"]], t);
      return [mk("jen", "jen", D, Pj, fj, t, { talk: talkAt(t, 0.5, 2.6, 1) + talkAt(t, 5.4, 6.5, 2), look: [lj[0] + dartAt(t, 1)[0] * 0.3, lj[1]] }),
        mk("roomie", "roomie", D, Pr, fr, t, { talk: talkAt(t, 3.0, 4.6, 3) + talkAt(t, 7.0, 7.9, 4), look: [lr[0], lr[1]] })];
    } },
  // 5. object handling: roomie passes a book to Jensen (reach -> handover -> holds it); Jensen sets a suitcase down
  object: { shot: 8, frames: 240, cam: () => ({ pos: at(ROOM, -0.4, 1.25, 3.6), look: at(ROOM, -0.4, 0.85, -0.45), fov: 40 }),
    chars: (t, D) => {
      const Bj = bodyOf(D, CAST.jen), Br = bodyOf(D, CAST.roomie);
      const pj = at(ROOM, -0.9, 0, -0.3), pr = at(ROOM, 0.1, 0, -0.5);
      const cp = at(ROOM, -0.4, 1.25, 3.6), Pj = stand(Bj, pj, cheat(pj, pr, cp, 0.45), t, 1), Pr = stand(Br, pr, cheat(pr, pj, cp, 0.45), t, 6);
      const mid: V3 = [(pj[0] + pr[0]) / 2, pj[1] + 0.78, (pj[2] + pr[2]) / 2 + 0.05];
      const T0 = 2.0, T1 = 3.4, T2 = 4.4; // reach starts, hands meet, release
      // suitcase: carried, then lowered to the floor by Jensen's left hand
      const caseDown = sm((t - 0.3) / 1.2);
      const caseAt: V3 = add(pj, [Math.cos(yawTo(pj, pr)) * 0.38, 0.33 + 0.25 * (1 - caseDown), -Math.sin(yawTo(pj, pr)) * 0.38]);
      if (t < 1.8) playClips(Bj, Pj, [{ g: G.reach(caseAt, 0), t0: 0, t1: 1.6, att: 0.3 }], t);
      const cr: Clip[] = [{ g: G.reach(mid, 1), t0: T0, t1: T2 + 0.4, att: 0.8 }];
      const cj: Clip[] = [{ g: G.reach(add(mid, [0.04, 0.02, 0]), 1), t0: T0 + 0.5, t1: T2, att: 0.8 }, { g: G.holdTwo(0.55, 0.55), t0: T2, t1: 8, att: 0.5 }];
      playClips(Br, Pr, cr, t); playClips(Bj, Pj, cj, t);
      lookAt(Bj, Pj, t < T0 + 0.3 ? add(pr, [0, 1.3, 0]) : t < T2 ? mid : add(pr, [0, 1.3, 0]), 0.6); lookAt(Br, Pr, t < T0 ? add(pj, [0, 1.1, 0]) : t < T2 ? mid : add(pj, [0, 1.1, 0]), 0.6);
      const bookR = t < T1 + 0.2, propsR: CharPlace["props"] = bookR ? [prop("book", 1)] : [], propsJ: CharPlace["props"] = bookR ? [] : [prop("book", 1)];
      const caseProp: CharPlace["props"] = t < 1.6 ? [prop("suitcase", 0)] : [];
      const out = [mk("roomie", "roomie", D, Pr, ex([[0, "smirk"], [T0, "happy"], [T2 + 0.3, "smirk"]], t), t, { props: propsR }),
        mk("jen", "jen", D, Pj, ex([[0, "neutral"], [T1, "surprised"], [T2 + 0.3, "happy"]], t), t, { props: [...(propsJ ?? []), ...(caseProp ?? [])] })];
      return out;
    } },
  // 6. sitting at the diner counter: walk to the stools, turn, sit down, hands on the counter
  sit: { shot: 13, frames: 240, cam: () => ({ pos: at(DINER, -2.3, 1.75, 1.5), look: at(DINER, 0.1, 0.95, 0.0), fov: 44 }),
    chars: (t, D) => {
      const out: CharPlace[] = [];
      ([["p1", 0, -0.5, 4.0, 0.0], ["j93", 1, 0.5, 5.0, 0.4]] as [string, number, number, number, number][]).forEach(([key, i, z, x0, delay]) => {
        const B = bodyOf(D, CAST[key]), stool: V3 = at(DINER, 0.1, 0, z), start: V3 = at(DINER, x0, 0, z + 0.9), front: V3 = at(DINER, 0.55, 0, z);
        const t1 = delay + 2.6, t2 = t1 + 0.7, t3 = t2 + 1.2; let P: Pose;
        const d = Math.hypot(front[0] - start[0], front[2] - start[2]);
        if (t < t1) { const k = Math.min(1, Math.max(0, (t - delay) / (t1 - delay))); P = k <= 0 ? stand(B, start, yawTo(start, front), t, CAST[key].seed) : locomote(B, linePath(start, front), d * k, { kind: "walk", speed: d / (t1 - delay) }, t, i); }
        else if (t < t2) P = turnInPlace(B, front, yawTo(start, front), -Math.PI / 2, t, t1, 0.7, i);
        else { const k = sm((t - t2) / 1.0); P = sit(B, L3(front, stool, k), -Math.PI / 2, 0.79, k, t, CAST[key].seed, 0.0); }
        if (t > t3) playClips(B, P, [{ g: G.holdTwo(0.35, 0.9), t0: t3, t1: 20, att: 0.6 }], t);
        out.push(mk(key, key, D, P, ex([[0, "neutral"], [t3, i ? "happy" : "relieved"]], t), t, { talk: i ? talkAt(t, t3 + 0.3, t3 + 1.6, 5) : 0 }));
      });
      return out;
    } },
  // 7. facial close-up: expression transitions with blinks, eye darts and talking
  faces: { shot: 4, frames: 300, cam: () => ({ pos: at(GATE, 0.15, 1.12, 6.0), look: at(GATE, -0.05, 1.02, 4.2), fov: 34 }),
    chars: (t, D) => {
      const B = bodyOf(D, CAST.jen), p = at(GATE, -0.05, 0, 4.0), P = stand(B, p, rad(8), t, 1);
      const seq: ExprName[] = ["neutral", "happy", "sad", "angry", "surprised", "worried", "confused", "thinking", "determined", "shocked", "embarrassed", "excited"];
      const keys = seq.map((e, i) => [i * 0.8, e] as [number, ExprName]);
      const f = faceAt(keys, t, 0.2), cur = seq[Math.min(seq.length - 1, Math.floor(t / 0.8))];
      if (cur === "thinking") applyOver(P, G.think()(B, P, 1, 0), sm((t % 0.8) / 0.25));
      if (cur === "excited") applyOver(P, G.cheer()(B, P, 1, t), sm((t % 0.8) / 0.25));
      if (cur === "sad") applyOver(P, G.slump()(B, P, 1, 0), sm((t % 0.8) / 0.3) * 0.6);
      if (cur === "shocked") applyOver(P, G.startle()(B, P, 1, 0), sm((t % 0.8) / 0.15) * 0.7);
      return [mk("jen", "jen", D, P, f, t, { talk: talkAt(t, 9.6, 10.0, 7) })];
    } },
  // 8. wide shot: a group crossing the campus in different directions + two kids chatting
  wide: { shot: 3, frames: 180, cam: (t) => ({ pos: at(GATE, 1.0 - 0.2 * t, 3.4, 15.5), look: at(GATE, 0, 0.6, 4.5), fov: 40 }),
    chars: (t, D) => {
      const out: CharPlace[] = [];
      const walkers: [string, V3, V3, number, PropKind | null][] = [
        ["tough0", at(GATE, -5, 0, 2.0), at(GATE, 5, 0, 3.0), 1.1, null], ["tough1", at(GATE, 4.5, 0, 6.5), at(GATE, -5, 0, 5.0), 1.0, "bucket"],
        ["tough2", at(GATE, -2, 0, 9.0), at(GATE, 1.0, 0, -1.0), 0.9, "leaves"], ["girl0", at(GATE, 3.5, 0, 0.0), at(GATE, -3, 0, 8.5), 1.05, null],
        ["girl1", at(GATE, 4.0, 0, 0.6), at(GATE, -2.6, 0, 9.0), 1.05, null]];
      walkers.forEach(([key, a, b, v, pk], i) => {
        const B = bodyOf(D, CAST[key]), P = locomote(B, linePath(a, b), v * t, { kind: "walk", speed: v }, t, i);
        if (pk === "bucket") applyOver(P, G.carry(1, 0.7)(B, P, 0, 0), 1);
        out.push(mk(key, key, D, P, EXPR[i % 2 ? "happy" : "neutral"], t, { props: pk ? [prop(pk, 1)] : [], talk: key === "girl1" ? talkAt(t, 1, 3.5, 9) : 0 }));
      });
      const pa = at(GATE, -1.8, 0, 5.2), pb2 = at(GATE, -0.9, 0, 5.4);
      const Pa = stand(bodyOf(D, CAST.tough3), pa, yawTo(pa, pb2) + rad(30), t, 23), Pb = stand(bodyOf(D, CAST.tough4), pb2, yawTo(pb2, pa) + rad(30), t, 24);
      playClips(bodyOf(D, CAST.tough3), Pa, [{ g: G.explain(), t0: 0.5, t1: 3.5 }], t); playClips(bodyOf(D, CAST.tough4), Pb, [{ g: G.akimbo(), t0: 0.2, t1: 6 }], t);
      out.push(mk("tough3", "tough3", D, Pa, EXPR.happy, t, { talk: talkAt(t, 0.6, 3.4, 11) }), mk("tough4", "tough4", D, Pb, EXPR.smirk, t));
      return out;
    } },
  // 9. door: the uncle walks to the dorm room door, knocks, waves to someone inside
  door: { shot: 8, frames: 210, cam: () => ({ pos: at(ROOM, 1.2, 1.35, 3.0), look: at(ROOM, 3.6, 1.0, -0.1), fov: 42 }),
    chars: (t, D) => {
      const B = bodyOf(D, CAST.uncle), a = at(ROOM, 1.3, 0, 1.3), b = at(ROOM, 3.85, 0, 0.0), doorPt = at(ROOM, 4.42, 1.25, -0.05);
      const d = Math.hypot(b[0] - a[0], b[2] - a[2]); let P: Pose;
      const camP = at(ROOM, 1.2, 1.35, 3.0);
      if (t < 2.4) P = locomote(B, linePath(a, b), Math.min(d, d * t / 2.3), { kind: "walk", speed: d / 2.3 }, t, 3);
      else if (t < 4.6) P = blendPose(locomote(B, linePath(a, b), d, { kind: "walk", speed: d / 2.3 }, 2.4, 3), stand(B, b, yawTo(b, doorPt), t, 3), Math.min(1, (t - 2.4) / 0.4));
      else P = turnInPlace(B, b, yawTo(b, doorPt), yawTo(b, camP), t, 4.6, 0.8, 3);
      const knock = (B2: typeof B, P2: Pose, _u: number, tl: number) => {
        const k = Math.max(0, Math.sin(tl * Math.PI * 2 * 3.0)) ** 2;
        return G.reach(add(doorPt, [-0.06 - 0.07 * k, 0.1, 0]), 1)(B2, P2, 1, tl);
      };
      playClips(B, P, [{ g: knock, t0: 2.7, t1: 4.4, att: 0.35 }, { g: G.wave(1), t0: 5.5, t1: 6.9 }], t);
      if (t > 2.4) lookAt(B, P, t < 4.7 ? doorPt : camP);
      return [mk("uncle", "uncle", D, P, ex([[0, "neutral"], [2.6, "determined"], [4.8, "happy"]], t), t, { talk: talkAt(t, 5.1, 6.3, 13) })];
    } },
};
void HALL; void D0; void mixFace; void DESIGNS;

import { KITLAB } from "../kit/kitlab";
for (const [k, v] of Object.entries(KITLAB)) (LAB as Record<string, unknown>)[k] = { ...v, chars: (t: number, _D: Design) => v.chars(t) };
/** World override for a lab scene: camera + staging (characters only; the V2 cast is not drawn) */
export const labOverride = (name: string, designId: string, fOff: number, arch?: "card" | "D", views?: "free" | "two") => {
  const S = LAB[name], D = DESIGNS[designId];
  return {
    cam: (f: number) => S.cam((f - fOff) / 30),
    stage: (_id: number, t: number, _cam: CamInfo): Stage => ({ places: [], fx: [], chars: S.chars(Math.max(0, t - fOff / 30), D).map((c) => ({ ...c, arch, views })) }),
  };
};
