// Approved V3 characters inside environment scenes (scale, readability and interaction validation). Uses the frozen
// Phase 9H kit and the R1 motion tools exactly as V3 does; nothing here changes character appearance or animation.
import type { CharPlace } from "../../videos/school/char/actor";
import type { CharacterDef } from "../../videos/school/kit/types";
import { DESIGNS } from "../../videos/school/char/design";
import { Pose, rad } from "../../videos/school/char/rig";
import { stand, locomote, linePath, onSurface, sit } from "../../videos/school/char/motion";
import { faceAt, ExprName, blinkAt, dartAt } from "../../videos/school/char/face";
import { kitBody } from "../../videos/school/kit/render";
import { walkStyleOf } from "../../videos/school/kit/gait";
import { WS_CAST } from "../../videos/school/kit/stories/wrongSchool";
import { CHARS } from "../../videos/school/kit/characters";
import type { V3 } from "../core/types";

/** character by key: Wrong School cast ("jen", "roomie", ...) or any premade id ("proto_grandma", ...) */
export const charDef = (key: string): CharacterDef => WS_CAST[key] ?? CHARS[key] ?? (() => { throw new Error(`no character "${key}"`); })();
export const bodyOf = (key: string) => kitBody(charDef(key)).B;
export const place = (id: string, key: string, pose: Pose, expr: ExprName, t: number, extra: Partial<CharPlace> = {}): CharPlace => {
  const d = charDef(key), seed = d.seed ?? 1;
  return { id, design: DESIGNS.R1, spec: undefined as never, pose, face: faceAt([[0, expr]], t), blink: blinkAt(t, seed * 7 + id.length), look: dartAt(t, seed), kit: d, ...extra };
};
/** ground height function (terrain-aware placement); default flat */
export type Ground = (x: number, z: number) => number;
const flat: Ground = () => 0;
/** standing character on (possibly uneven) ground: each foot gets the ground under itself (motion.ts onSurface) */
export const standOn = (id: string, key: string, x: number, z: number, yaw: number, t: number, expr: ExprName = "neutral", ground: Ground = flat) => {
  const B = bodyOf(key), P = stand(B, [x, 0, z], yaw, t, charDef(key).seed ?? 1);
  return place(id, key, onSurface(P, (p) => [p[0], p[1] + ground(p[0], p[2]), p[2]]), expr, t);
};
/** walking along a straight line from a to b at `speed` m/s (loops), feet on the ground surface */
export const walkOn = (id: string, key: string, a: V3, b: V3, t: number, speed = 1.0, expr: ExprName = "neutral", ground: Ground = flat, kind: "walk" | "run" | "sneak" = "walk", map?: (p: V3) => V3) => {
  const B = bodyOf(key), L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = (speed * t) % Math.max(0.01, L);
  const P = locomote(B, linePath([a[0], 0, a[2]], [a[0] + (b[0] - a[0]) * 50, 0, a[2] + (b[2] - a[2]) * 50]), d, { kind, speed, posture: walkStyleOf(charDef(key)) }, t, charDef(key).seed ?? 1);
  return place(id, key, onSurface(P, map ?? ((p) => [p[0], p[1] + ground(p[0], p[2]), p[2]])), expr, t);
};
/** seated on a seat anchor (seat height h, facing yaw), k = 0 standing .. 1 seated */
export const sitAt = (id: string, key: string, x: number, z: number, yaw: number, h: number, k: number, t: number, expr: ExprName = "neutral", y0 = 0) => {
  const B = bodyOf(key), P = sit(B, [x, y0, z], yaw, h, k, t);
  return place(id, key, P, expr, t);
};
/** stair climbing: walk along the stair axis; the pelvis/root follows a smooth ramp over the flight while each foot
 *  is placed on the tread under it (step function), so feet land on treads instead of sliding up a slope.
 *  base = ground point at the foot of the first riser; yaw = climbing direction; returns the CharPlace. */
export const climbStairs = (id: string, key: string, base: V3, yaw: number, stepH: number, stepD: number, steps: number, t: number,
  speed = 0.55, expr: ExprName = "determined", approach = 1.0) => {
  const B = bodyOf(key), d: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  const start: V3 = [base[0] - d[0] * approach, base[1], base[2] - d[2] * approach];
  const P = locomote(B, linePath([start[0], 0, start[2]], [start[0] + d[0] * 100, 0, start[2] + d[2] * 100]), speed * t, { kind: "walk", speed, posture: walkStyleOf(charDef(key)) }, t, charDef(key).seed ?? 1);
  const along = (p: V3) => (p[0] - start[0]) * d[0] + (p[2] - start[2]) * d[2] - approach;
  const run = steps * stepD, rise = steps * stepH;
  const tread = (a: number) => (a < 0 ? 0 : Math.min(steps, Math.floor(a / stepD) + 1) * stepH);
  const ramp = (a: number) => { const u = Math.min(1, Math.max(0, (a + stepD * 0.5) / (run + stepD * 0.5))); return u * u * (3 - 2 * u) * 0.15 * rise + u * 0.85 * rise; };
  const out: Pose = { ...P, root: [P.root[0], base[1] + ramp(along(P.root)), P.root[2]],
    feet: P.feet.map((f) => ({ ...f, at: [f.at[0], f.at[1] + base[1] + tread(along(f.at) + 0.05), f.at[2]] as V3 })) as Pose["feet"],
    hands: P.hands.map((h) => ({ ...h, at: [h.at[0], h.at[1] + base[1] + ramp(along(h.at)), h.at[2]] as V3 })) as Pose["hands"] };
  return place(id, key, out, expr, t);
};
export { rad };
