// StoryVerse procedural motion primitives (Phase 9). Everything returns a rig Pose (rig.ts) for time t, so motions
// layer and blend: base locomotion / stance  ->  gestures (hand / spine / head overrides with eased weights)  ->  look-at.
// Locomotion plants feet in WORLD space (no sliding): each footfall lands on the path ahead of the pelvis, stays put
// through stance, and swings on a lifted arc to the next footfall; the pelvis height is solved from the planted legs.
import { Body, Pose, HandGoal, HandPose, V3, add, sub, mul, dot, norm, cross, len, lerp3, clamp, rad, bodyPt } from "./rig";

export const smooth = (x: number) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
export const smoother = (x: number) => { const c = clamp(x, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10); };
/** ease with anticipation (pulls back by `a` first) and a soft overshoot settle */
export const easeAnt = (x: number, a = 0.08, o = 0.06) => {
  const c = clamp(x, 0, 1);
  if (c < 0.2) return -a * Math.sin((c / 0.2) * Math.PI);
  const u = (c - 0.2) / 0.8, base = smoother(u);
  return base + o * Math.sin(Math.min(1, u * 1.25) * Math.PI) * (1 - u);
};
const frac = (x: number) => x - Math.floor(x);
const UP: V3 = [0, 1, 0];
const yawOf = (d: V3) => Math.atan2(d[0], d[2]);
const fwdOf = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)];
const leftOf = (yaw: number): V3 => cross(UP, fwdOf(yaw));

export const standingH = (B: Body) => B.thigh + B.shin + B.ankleH - 0.012;

/** hands hanging relaxed beside the hips, slightly forward */
export const restHands = (B: Body, P: Pose, swingL = 0, swingR = 0, out = 0.03): [HandGoal, HandGoal] => {
  const shH = P.pelvisH + B.torso * 0.96, drop = (B.upperArm + B.foreArm) * 0.93;
  return [
    { at: bodyPt(P, B.torsoW * 1.3 + out, shH - drop, 0.03 + swingL), pose: "relaxed" },   // hands hang clear of the belly
    { at: bodyPt(P, -(B.torsoW * 1.3 + out), shH - drop, 0.03 + swingR), pose: "relaxed" },
  ];
};

/** standing pose at root/yaw with idle life: breathing, slow weight shift, tiny head drift */
export const stand = (B: Body, root: V3, yaw: number, t: number, seed = 1, life = 1): Pose => {
  const br = Math.sin((t / 3.4) * Math.PI * 2 + seed), ws = Math.sin((t / 5.3) * Math.PI * 2 + seed * 1.7);
  const P: Pose = {
    root: add(root, mul(leftOf(yaw), 0.012 * ws * life)), yaw, pelvisH: standingH(B) - 0.004 * life * (1 + br) * 0.5,
    pelvisTwist: 0, pelvisRoll: rad(1.6) * ws * life, bend: rad(1.2) * br * life, side: rad(-1.2) * ws * life, twist: 0,
    head: { yaw: rad(4) * Math.sin(t * 0.7 + seed) * life, pitch: rad(2) * br * life, roll: rad(2.5) * ws * life },
    squash: 0.012 * br * life,
    hands: [{ at: [0, 0, 0], pose: "relaxed" }, { at: [0, 0, 0], pose: "relaxed" }],
    feet: [{ at: [0, 0, 0] }, { at: [0, 0, 0] }],
  };
  const f = fwdOf(yaw), l = leftOf(yaw), stance = B.hipW * 1.1;
  P.feet = [
    { at: add(add(root, mul(l, stance)), [0, B.ankleH, 0]), yaw: rad(18) },
    { at: add(add(root, mul(l, -stance)), add(mul(f, 0.02), [0, B.ankleH, 0])), yaw: rad(-18) },
  ];
  P.hands = restHands(B, P, 0.01 * br, -0.01 * br);
  return P;
};

// ---------------- locomotion ----------------
/** a ground path parameterised by distance (metres) */
export type Path = (d: number) => { pos: V3; dir: V3 };
export const linePath = (a: V3, b: V3): Path => { const dir = norm(sub(b, a)); return (d) => ({ pos: add(a, mul(dir, d)), dir }); };
/** circular arc path (turning while walking): centre c, radius r, start angle a0, +1 = counter-clockwise */
export const arcPath = (c: V3, r: number, a0: number, sgn = 1): Path => (d) => {
  const a = a0 + sgn * d / r, pos: V3 = [c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)];
  return { pos, dir: [-Math.sin(a) * sgn, 0, Math.cos(a) * sgn] };
};

/** walk posture: spine lean (deg, forward +), head pitch (deg, down +), arm-swing scale, vertical-bob scale, extra run lean (deg).
 *  Presets cover personality / profession / activity; a custom object can be passed too. Default "neutral" = the original R1 walk. */
export type WalkPosture = { lean: number; head: number; arms: number; bob: number; runLean: number };
export type WalkStyle = "upright" | "proud" | "neutral" | "forward" | "slouch";
export const WALK_POSTURES: Record<WalkStyle, WalkPosture> = {
  upright: { lean: 0.5, head: -2, arms: 0.6, bob: 0.75, runLean: -6 },  // royalty, officers, formal / ceremonial, poised
  proud:   { lean: -4.5, head: -5, arms: 1.05, bob: 1.1, runLean: -5 }, // swagger: leaning back, chest out, chin up, bigger arm swing
  neutral: { lean: 5, head: 1, arms: 1, bob: 1, runLean: 0 },          // everyday walk (the original R1 walk leaned 9 deg; see "forward")
  forward: { lean: 12, head: -7, arms: 1.15, bob: 1.15, runLean: 4 },  // eager, hurried, determined, energetic kids (body leads, eyes stay on the goal)
  slouch:  { lean: 13, head: 14, arms: 0.45, bob: 0.6, runLean: 2 },   // tired, sad, bored, shy, sneaky teens
};
export type Gait = { kind: "walk" | "run" | "sneak"; speed: number; step?: number; lift?: number; bounce?: number; posture?: WalkStyle | WalkPosture };
export const postureOf = (p?: WalkStyle | WalkPosture): WalkPosture => (typeof p === "object" ? p : WALK_POSTURES[p ?? "neutral"]);

/** locomotion pose for distance d along the path (t only drives secondary life). Feet are locked in world space. */
export const locomote = (B: Body, path: Path, d: number, G: Gait, t: number, seed = 1): Pose => {
  const legL = B.thigh + B.shin, run = G.kind === "run", sneak = G.kind === "sneak", PZ = postureOf(G.posture);
  // cadence-driven step (reference walks: one step every 14-17 frames at 30 fps), capped by what the legs can reach
  const period = run ? 0.3 : sneak ? 0.62 : 0.52;
  const step = G.step ?? clamp(G.speed * period, 0.25 * legL, (run ? 2.0 : 1.05) * legL);
  const C = 2 * step, beta = run ? 0.36 : sneak ? 0.68 : 0.6, lift = G.lift ?? (run ? 0.42 : sneak ? 0.18 : 0.22) * legL;
  const phi = d / C;
  const { pos: root, dir } = path(d);
  const yaw = yawOf(dir), lft = cross(UP, dir);
  const plant = (dd: number, side: number) => { const p = path(dd); return add(add(p.pos, mul(cross(UP, p.dir), side * B.hipW * 0.95)), [0, B.ankleH, 0]); };
  const feet: Pose["feet"] = [{ at: [0, 0, 0] }, { at: [0, 0, 0] }];
  const fwdOff: number[] = [0, 0], planted: V3[] = [], isPl = [false, false];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? 1 : -1, off = i === 0 ? 0 : 0.5, psi = frac(phi - off), n = Math.floor(phi - off), d0 = (n + off) * C;
    const Pn = plant(d0 + beta * C * 0.5, side);
    if (psi < beta) {
      const s = psi / beta; // stance: heel strike -> flat -> heel off
      feet[i] = { at: Pn, pitch: s < 0.12 ? rad(14) * (1 - s / 0.12) : s > 0.8 ? -rad(18) * smooth((s - 0.8) / 0.2) : 0 };
      planted.push(Pn); isPl[i] = true;
    } else {
      const s = (psi - beta) / (1 - beta), Pm = plant(d0 + C + beta * C * 0.5, side);
      const e = smoother(s), h = lift * Math.sin(Math.PI * s) * (run ? 1 : 1 - 0.25 * s);
      const at = add(lerp3(Pn, Pm, e), [0, h, 0]);
      feet[i] = { at, pitch: s < 0.35 ? -rad(30) * (1 - s / 0.35) : s > 0.75 ? rad(16) * smooth((s - 0.75) / 0.25) : 0 };
    }
    { // pivot on the toe (toe-off) or the heel (heel strike) instead of pushing the shoe into the ground
      const pt = feet[i].pitch ?? 0, lift0 = feet[i].at[1] - (Pn[1]);
      const need = pt < 0 ? B.foot * 0.78 * Math.sin(-pt) : B.foot * 0.22 * Math.sin(pt);
      if (need > lift0) feet[i].at = [feet[i].at[0], Pn[1] + need, feet[i].at[2]];
    }
    fwdOff[i] = dot(sub(feet[i].at, root), dir);
  }
  // pelvis height: the double-support height (knees soft at mid-stance) plus a gentle bob (reference 0.06-0.09 HW),
  // then clamped so every planted leg stays reachable from its real hip joint (pelvis twist included)
  const swing = Math.sin(2 * Math.PI * phi), HWm = 2 * B.headW, twistA = rad(run ? 10 : 7) * swing;
  const half = 0.5 * step * (run ? 0.55 : 1);
  let ph = Math.min(standingH(B), Math.sqrt(Math.max(0.01, (0.975 * legL) ** 2 - half * half)) + B.ankleH) - (run ? 0.03 : sneak ? 0.1 : 0) * legL;
  ph += (run ? 0.045 : 0.032) * PZ.bob * HWm * Math.cos(4 * Math.PI * (phi - beta / 2));
  const lp = cross(UP, fwdOf(yaw + twistA));
  for (let i = 0; i < 2; i++) {
    if (!isPl[i]) continue;
    const f = feet[i].at, hip = add(root, mul(lp, (i === 0 ? 1 : -1) * B.hipW)), hz = Math.hypot(f[0] - hip[0], f[2] - hip[2]);
    ph = Math.min(ph, Math.sqrt(Math.max(0.01, (0.99 * legL) ** 2 - hz * hz)) + (f[1] - root[1]));
  }
  const P: Pose = {
    root, yaw, pelvisH: ph, pelvisTwist: twistA, pelvisRoll: rad(run ? 2 : 3) * Math.sin(4 * Math.PI * phi),
    bend: rad(run ? 16 + PZ.runLean : sneak ? 18 : PZ.lean) + rad(1.5) * Math.cos(4 * Math.PI * phi), side: 0, twist: -rad(run ? 18 : 11) * swing,
    squash: (run ? 0.085 : 0.06) * Math.cos(4 * Math.PI * (phi - beta / 2)), // squash at the footfalls, stretch at passing
    head: { yaw: rad(run ? 8 : 5) * swing, pitch: rad(run ? 6 + 0.4 * PZ.head : sneak ? 2 : PZ.head), roll: 0 }, hands: [{ at: [0, 0, 0], pose: "relaxed" }, { at: [0, 0, 0], pose: "relaxed" }], feet,
  };
  // arms swing opposite to the legs; running arms bent ~90 degrees and pumped
  const shH = ph + B.torso * Math.cos(P.bend) * 0.96, arm = B.upperArm + B.foreArm;
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? 1 : -1, other = fwdOff[1 - i];
    if (run) {
      const f = clamp(other / step, -1.2, 1.2);
      P.hands[i] = { at: bodyPt(P, side * (B.shoulderW + 0.02), shH - arm * 0.55 + 0.08 * f * arm, 0.05 + 0.42 * f * arm), pose: "fist",
        pole: norm(add(mul(fwdOf(yaw), -1), mul(lft, side * 0.4))) };
    } else {
      const f = clamp(other / step, -1.3, 1.3) * (sneak ? 0.3 : 0.62 * PZ.arms);
      P.hands[i] = { at: bodyPt(P, side * (B.torsoW * 1.25 + 0.02), shH - arm * (0.92 - 0.05 * Math.abs(f)), 0.03 + f * arm * 0.38), pose: "relaxed" };
    }
  }
  void seed; void t; void len;
  return P;
};

/** blend two poses (transitions between motion primitives without pops) */
export const blendPose = (a: Pose, b: Pose, w: number): Pose => {
  if (w <= 0) return a; if (w >= 1) return b;
  const L = (x: number, y: number) => x + (y - x) * w, ang = (x: number, y: number) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * w;
  return {
    root: lerp3(a.root, b.root, w), yaw: ang(a.yaw, b.yaw), pelvisH: L(a.pelvisH, b.pelvisH), pelvisTwist: L(a.pelvisTwist, b.pelvisTwist), pelvisRoll: L(a.pelvisRoll, b.pelvisRoll),
    bend: L(a.bend, b.bend), side: L(a.side, b.side), twist: L(a.twist, b.twist), squash: L(a.squash ?? 0, b.squash ?? 0),
    head: { yaw: L(a.head.yaw, b.head.yaw), pitch: L(a.head.pitch, b.head.pitch), roll: L(a.head.roll, b.head.roll) },
    hands: [0, 1].map((i) => ({ at: lerp3(a.hands[i].at, b.hands[i].at, w), pose: w < 0.5 ? a.hands[i].pose : b.hands[i].pose, pole: w < 0.5 ? a.hands[i].pole : b.hands[i].pole })) as Pose["hands"],
    // feet that must move re-plant with a small lifted step, one foot after the other (never slide along the ground)
    feet: [0, 1].map((i) => {
      const d = Math.hypot(b.feet[i].at[0] - a.feet[i].at[0], b.feet[i].at[2] - a.feet[i].at[2]);
      const wi = d > 0.02 ? clamp((w - i * 0.5) / 0.5, 0, 1) : w, e = smoother(wi), lift = d > 0.02 ? Math.min(0.1, 0.6 * d) * Math.sin(Math.PI * wi) : 0;
      const at = lerp3(a.feet[i].at, b.feet[i].at, e);
      return { at: [at[0], at[1] + lift, at[2]] as V3, pitch: L(a.feet[i].pitch ?? 0, b.feet[i].pitch ?? 0), yaw: L(a.feet[i].yaw ?? 0, b.feet[i].yaw ?? 0) };
    }) as Pose["feet"],
  };
};

// ---------------- turning on the spot, sitting ----------------
/** turn on the spot from yaw0 to yaw1 over [t0, t0+dur]: head leads, body follows, feet re-plant in two small steps */
export const turnInPlace = (B: Body, root: V3, yaw0: number, yaw1: number, t: number, t0: number, dur: number, seed = 1): Pose => {
  const u = clamp((t - t0) / dur, 0, 1), yb = yaw0 + (yaw1 - yaw0) * smoother(u);
  const P = stand(B, root, yb, t, seed, 0.6);
  P.head.yaw += (yaw1 - yaw0) * (smoother(clamp(u * 1.6, 0, 1)) - smoother(u)); // head leads the turn
  const stepFoot = (i: number, a: number, b: number) => {
    const k = clamp((u - a) / (b - a), 0, 1), side = i === 0 ? 1 : -1;
    const yawF = yaw0 + (yaw1 - yaw0) * smoother(k);
    const at0 = add(add(root, mul(leftOf(yaw0), side * B.hipW * 1.1)), [0, B.ankleH, 0]);
    const at1 = add(add(root, mul(leftOf(yaw1), side * B.hipW * 1.1)), [0, B.ankleH, 0]);
    P.feet[i] = { at: add(lerp3(at0, at1, smoother(k)), [0, 0.12 * (B.thigh + B.shin) * Math.sin(Math.PI * k), 0]), yaw: yawF - yb + side * rad(4) };
  };
  const first = Math.sign(yaw1 - yaw0) > 0 ? 0 : 1; // step with the foot on the turning side first
  stepFoot(first, 0.05, 0.55); stepFoot(1 - first, 0.45, 0.95);
  P.pelvisH -= 0.015 * Math.sin(Math.PI * u);
  return P;
};

/** sitting on a seat of height seatH; k = 0 standing at root, 1 fully seated (the pelvis moves back by `back`) */
export const sit = (B: Body, root: V3, yaw: number, seatH: number, k: number, t: number, seed = 1, back = 0.18): Pose => {
  const e = smoother(k), P = stand(B, root, yaw, t, seed, 0.5);
  const f = fwdOf(yaw), l = leftOf(yaw);
  P.root = add(root, mul(f, -back * e));
  P.pelvisH = (1 - e) * standingH(B) + e * (seatH + 0.06);
  P.bend = rad(28) * Math.sin(Math.PI * Math.min(1, e * 1.1)) + rad(6) * e; // lean forward while lowering, settle upright
  for (let i = 0; i < 2; i++) { const side = i === 0 ? 1 : -1; P.feet[i] = { at: add(add(root, mul(l, side * B.hipW * 1.25)), [0, B.ankleH, 0]) }; }
  const shH = P.pelvisH + B.torso * 0.94;
  P.hands = [
    { at: bodyPt(P, B.shoulderW * 0.9, lerp(shH - (B.upperArm + B.foreArm) * 0.92, P.pelvisH + 0.06, e), lerp(0.04, B.thigh * 0.6, e)), pose: "relaxed" },
    { at: bodyPt(P, -B.shoulderW * 0.9, lerp(shH - (B.upperArm + B.foreArm) * 0.92, P.pelvisH + 0.06, e), lerp(0.04, B.thigh * 0.55, e)), pose: "relaxed" },
  ];
  return P;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** push-up (reusable): k = 0 arms straight (up) .. 1 chest near the floor (down). `root` = ground point between the
 *  hands, `yaw` = the direction the head points. Toes stay planted, the body stays one straight plank from ankles to
 *  shoulders (pivoting about the toes), hands stay flat on the floor under the shoulders, elbows bend back and out. */
export const pushup = (B: Body, root: V3, yaw: number, k: number, t: number, seed = 1, headYaw = 0): Pose => {
  const fwd = fwdOf(yaw), lft = leftOf(yaw), arm = B.upperArm + B.foreArm, legL = B.thigh + B.shin;
  const toeP = rad(62), wristH = 0.035, aH = B.foot * 0.78 * Math.sin(toeP) + B.ankleH * 0.6 + 0.004; // ankle height so the toes just touch
  const Lb = legL * 0.985 + B.torso;                                          // ankle -> shoulder line (straight plank)
  const sUp = arm * 0.97 + wristH, sDn = arm * 0.42 + wristH, s = sUp + (sDn - sUp) * smoother(clamp(k, 0, 1));
  const aUp = Math.asin(clamp((sUp - aH) / Lb, -1, 1)), a = Math.asin(clamp((s - aH) / Lb, -1, 1));
  const ankleC = add(add(root, mul(fwd, -Lb * Math.cos(aUp))), [0, aH, 0]); // planted: chosen so the up shoulders sit over the hands
  const bodyDir = add(mul(fwd, Math.cos(a)), [0, Math.sin(a), 0]);
  const hipC = add(ankleC, mul(bodyDir, legL * 0.985));
  const br = Math.sin(t * 2.1 + seed) * 0.004;                        // a little effort tremble
  const P: Pose = {
    root: [hipC[0], root[1], hipC[2]], yaw, pelvisH: hipC[1] - root[1] + br, pelvisTwist: 0, pelvisRoll: 0,
    bend: Math.PI / 2 - a, side: 0, twist: 0,
    head: { yaw: 0, pitch: -(Math.PI / 2 - a) * 0.88 + rad(6) * k, roll: 0, turn: headYaw },
    hands: [{ at: [0, 0, 0], pose: "open" }, { at: [0, 0, 0], pose: "open" }],
    feet: [{ at: add(ankleC, mul(lft, B.hipW)), pitch: -toeP }, { at: add(ankleC, mul(lft, -B.hipW)), pitch: -toeP }],
    squash: 0,
  };
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? 1 : -1;
    P.hands[i] = { at: add(add(root, mul(lft, side * B.shoulderW * 1.25)), [0, wristH, 0]), pose: "open", dir: add(fwd, mul(lft, side * 0.25)),
      pole: norm(add(add(mul(fwd, -0.75), mul(lft, side * 0.65)), [0, 0.1, 0])) };
  }
  return P;
};

/** jump in place (reusable): anticipation crouch -> launch -> airborne tuck -> landing squash -> recover.
 *  t0 = start, dur = whole action (s), h = jump height (m). Feet stay planted on the ground except in the air. */
export const jump = (B: Body, root: V3, yaw: number, t: number, t0: number, dur = 1.1, h = 0.35, seed = 1): Pose => {
  const P = stand(B, root, yaw, t, seed, 0.4), u = clamp((t - t0) / dur, 0, 1), legL = B.thigh + B.shin;
  const crouch = (x: number) => Math.sin(Math.PI * clamp(x, 0, 1));
  let lift = 0, dip = 0, arms = 0;
  if (u < 0.28) { dip = 0.22 * legL * crouch(u / 0.28 * 0.5 + 0.0) ; arms = -0.6 * smooth(u / 0.28); }
  else if (u < 0.72) { const a = (u - 0.28) / 0.44; lift = h * 4 * a * (1 - a); arms = 1 - 0.4 * a; dip = 0.06 * legL * Math.sin(Math.PI * a); }
  else { const a = (u - 0.72) / 0.28; dip = 0.2 * legL * crouch(a * 0.5 + 0.0) * (1 - a) + 0.0; arms = 0.6 * (1 - a); }
  P.pelvisH += lift - dip; P.root = [P.root[0], P.root[1], P.root[2]];
  P.bend += dip / legL * 0.9; P.squash = u > 0.28 && u < 0.72 ? -0.06 : dip / legL * 0.4;
  for (let i = 0; i < 2; i++) { P.feet[i] = { ...P.feet[i], at: add(P.feet[i].at, [0, lift > 0 ? Math.max(0, lift - 0.05 * Math.sin(Math.PI * (u - 0.28) / 0.44)) : 0, 0]), pitch: lift > 0.02 ? -rad(25) : 0 }; }
  const shH = P.pelvisH + B.torso * 0.96, a2 = B.upperArm + B.foreArm;
  P.hands = [{ at: bodyPt(P, B.shoulderW + a2 * 0.3, shH - a2 * (0.85 - 0.95 * Math.max(0, arms)), a2 * 0.2 * arms), pose: arms > 0.5 ? "open" : "relaxed" },
    { at: bodyPt(P, -(B.shoulderW + a2 * 0.3), shH - a2 * (0.85 - 0.95 * Math.max(0, arms)), a2 * 0.2 * arms), pose: arms > 0.5 ? "open" : "relaxed" }];
  return P;
};

// ---------------- look-at ----------------
/** turn the head toward a world target (clamped), return the residual for the eyes */
export const lookAt = (B: Body, P: Pose, target: V3, w = 1): [number, number] => {
  const headPos = add(P.root, [0, P.pelvisH + B.torso + B.neck + B.headR, 0]), d = sub(target, headPos);
  const want = Math.atan2(d[0], d[2]) - (P.yaw + P.twist), wy = Math.atan2(Math.sin(want), Math.cos(want));
  const pitch = Math.atan2(-d[1], Math.hypot(d[0], d[2]));
  const hy = clamp(wy, -rad(70), rad(70)), hp = clamp(pitch, -rad(30), rad(30));
  P.head.yaw = lerp(P.head.yaw, hy, w); P.head.pitch = lerp(P.head.pitch, hp * 0.8, w);
  P.twist += w * clamp(wy - hy, -rad(25), rad(25)) * 0.8; // chest helps beyond the neck limit
  return [clamp((wy - hy) / rad(25), -1, 1) * w, clamp(pitch / rad(40), -1, 1) * 0.5 * w];
};

// ---------------- gestures ----------------
export type Over = { hands?: [HandGoal | null, HandGoal | null]; bend?: number; side?: number; twist?: number; head?: Partial<Pose["head"]>; dPelvis?: number };
export type GestureFn = (B: Body, P: Pose, u: number, tl: number) => Over;
const blendHand = (a: HandGoal, b: HandGoal | null, w: number): HandGoal => b ? { at: lerp3(a.at, b.at, w), pose: w > 0.5 ? b.pose : a.pose, pole: b.pole && w > 0.3 ? b.pole : a.pole, roll: b.roll ?? a.roll } : a;
/** apply a gesture with weight w (0..1) */
export const applyOver = (P: Pose, o: Over, w: number) => {
  if (w <= 0) return;
  if (o.hands) P.hands = [blendHand(P.hands[0], o.hands[0], w), blendHand(P.hands[1], o.hands[1], w)];
  if (o.bend !== undefined) P.bend = lerp(P.bend, o.bend, w);
  if (o.side !== undefined) P.side = lerp(P.side, o.side, w);
  if (o.twist !== undefined) P.twist = lerp(P.twist, o.twist, w);
  if (o.head) { for (const k of ["yaw", "pitch", "roll"] as const) if (o.head[k] !== undefined) P.head[k] = lerp(P.head[k], o.head[k]!, w); }
  if (o.dPelvis) P.pelvisH += o.dPelvis * w;
};
/** gesture clip: active on [t0, t1], attack with anticipation, release eased; u = 0..1 progress, tl = time since t0 */
export type Clip = { g: GestureFn; t0: number; t1: number; att?: number; rel?: number };
export const playClips = (B: Body, P: Pose, clips: Clip[], t: number) => {
  for (const c of clips) {
    if (t < c.t0 || t > c.t1 + (c.rel ?? 0.3)) continue;
    const att = c.att ?? 0.18, rel = c.rel ?? 0.22; // reference gestures: 3-6 frame moves, then holds
    const wIn = t < c.t0 + att ? easeAnt((t - c.t0) / att) : 1, wOut = t > c.t1 ? 1 - smoother((t - c.t1) / rel) : 1;
    const u = clamp((t - c.t0) / Math.max(0.01, c.t1 - c.t0), 0, 1);
    applyOver(P, c.g(B, P, u, t - c.t0), clamp(wIn, -0.15, 1.1) * wOut);
  }
};

const shoulderH = (B: Body, P: Pose) => P.pelvisH + B.torso * 0.96;
const armLen = (B: Body) => B.upperArm + B.foreArm;
/** hand goal toward a world point at a fraction of the arm length from the shoulder */
const toward = (B: Body, P: Pose, side: 0 | 1, target: V3, k = 0.96, pose: HandPose = "point"): HandGoal => {
  const s = side === 0 ? 1 : -1, sh = bodyPt(P, s * B.shoulderW, shoulderH(B, P), 0);
  const d = norm(sub(target, sh));
  return { at: add(sh, mul(d, armLen(B) * k)), pose, pole: norm(add([0, -1, 0], mul(fwdOf(P.yaw), -0.3))) };
};

export const G = {
  /** point at a world target with hand `side` (0 = left, 1 = right) */
  point: (target: V3, side: 0 | 1 = 1): GestureFn => (B, P) => {
    const h: [HandGoal | null, HandGoal | null] = [null, null]; h[side] = toward(B, P, side, target, 0.97, "point");
    return { hands: h, twist: P.twist + 0.25 * (Math.atan2(target[0] - P.root[0], target[2] - P.root[2]) - P.yaw) };
  },
  /** friendly wave: hand up beside the head, forearm swinging */
  wave: (side: 0 | 1 = 1, hz = 2.2): GestureFn => (B, P, _u, tl) => {
    const s = side === 0 ? 1 : -1, sh = shoulderH(B, P), sw = Math.sin(tl * hz * Math.PI * 2);
    const h: [HandGoal | null, HandGoal | null] = [null, null];
    h[side] = { at: bodyPt(P, s * (B.shoulderW + armLen(B) * (0.42 + 0.12 * sw)), sh + armLen(B) * 0.52, armLen(B) * 0.12), pose: "wave", pole: norm(add(mul(leftOf(P.yaw), s), [0, -1, 0])) };
    return { hands: h, side: -s * rad(4), head: { roll: s * rad(4) } };
  },
  /** shrug: shoulders up via raised hands, palms out, head tilt */
  shrug: (): GestureFn => (B, P) => {
    const sh = shoulderH(B, P), a = armLen(B);
    return { hands: [{ at: bodyPt(P, B.shoulderW + a * 0.55, sh - a * 0.42, a * 0.3), pose: "open" }, { at: bodyPt(P, -(B.shoulderW + a * 0.55), sh - a * 0.42, a * 0.3), pose: "open" }],
      head: { roll: rad(9), pitch: rad(-4) }, dPelvis: 0.015 };
  },
  /** thinking: right hand to the chin, left arm across the waist, head tilted, looking up */
  think: (): GestureFn => (B, P) => {
    const sh = shoulderH(B, P), a = armLen(B);
    return { hands: [{ at: bodyPt(P, -B.shoulderW * 0.2, sh - a * 0.55, a * 0.32), pose: "relaxed" }, { at: bodyPt(P, -B.headW * 0.2, sh + B.neck + B.headR * 0.15, B.headR * 1.0), pose: "fist" }],
      head: { pitch: rad(-8), roll: rad(-7), yaw: rad(10) } };
  },
  /** explaining: both hands open, alternately sketching ideas in front of the chest */
  explain: (hz = 0.9): GestureFn => (B, P, _u, tl) => {
    const sh = shoulderH(B, P), a = armLen(B), s1 = Math.sin(tl * hz * Math.PI * 2), s2 = Math.sin(tl * hz * Math.PI * 2 + 2.1);
    return { hands: [{ at: bodyPt(P, B.shoulderW + a * (0.25 + 0.1 * s1), sh - a * (0.5 - 0.12 * s1), a * 0.55), pose: "open" }, { at: bodyPt(P, -(B.shoulderW + a * (0.22 + 0.1 * s2)), sh - a * (0.45 - 0.14 * s2), a * 0.6), pose: "open" }],
      bend: rad(4), head: { roll: rad(3) * s1 } };
  },
  /** hand to face (face-palm) */
  facepalm: (side: 0 | 1 = 1): GestureFn => (B, P) => {
    const h: [HandGoal | null, HandGoal | null] = [null, null], s = side === 0 ? 1 : -1;
    h[side] = { at: bodyPt(P, s * B.headW * 0.15, shoulderH(B, P) + B.neck + B.headR * 0.9, B.headR * 1.05), pose: "open", pole: [0, -1, 0] };
    return { hands: h, bend: rad(10), head: { pitch: rad(14) } };
  },
  /** hands on hips (confident / annoyed) */
  akimbo: (): GestureFn => (B, P) => {
    const sh = shoulderH(B, P), a = armLen(B);
    const lf = leftOf(P.yaw); // elbows point outward
    return { hands: [{ at: bodyPt(P, B.torsoW * 0.98, sh - a * 0.62, -0.01), pose: "fist", pole: norm(add(lf, [0, 0.1, 0])) }, { at: bodyPt(P, -B.torsoW * 0.98, sh - a * 0.62, -0.01), pose: "fist", pole: norm(add(mul(lf, -1), [0, 0.1, 0])) }],
      bend: rad(-3) };
  },
  /** reach for a world point with one hand (grip pose at the end) */
  reach: (target: V3, side: 0 | 1 = 1): GestureFn => (B, P, u) => {
    const h: [HandGoal | null, HandGoal | null] = [null, null]; const s = side === 0 ? 1 : -1;
    h[side] = { at: target, pose: u > 0.6 ? "grip" : "open", pole: norm(add(mul(leftOf(P.yaw), s * 0.5), [0, -1, -0.2])) };
    const dist = Math.hypot(target[0] - P.root[0], target[2] - P.root[2]);
    return { hands: h, bend: clamp((dist - armLen(B) * 0.6) * 0.9, 0, rad(30)) + clamp((P.pelvisH - target[1]) * 0.6, 0, rad(35)) };
  },
  /** hold an object in front with both hands (box, plate, book) at chest height */
  holdTwo: (height = 0.62, gap = 0.75): GestureFn => (B, P) => {
    const sh = shoulderH(B, P), a = armLen(B);
    return { hands: [{ at: bodyPt(P, B.shoulderW * gap, sh - a * height, a * 0.48), pose: "grip" }, { at: bodyPt(P, -B.shoulderW * gap, sh - a * height, a * 0.48), pose: "grip" }] };
  },
  /** carry a heavy item (suitcase) in one hand: arm straight down and slightly out, body leans away */
  carry: (side: 0 | 1 = 1, weight = 1): GestureFn => (B, P) => {
    const h: [HandGoal | null, HandGoal | null] = [null, null], s = side === 0 ? 1 : -1;
    h[side] = { at: bodyPt(P, s * (B.shoulderW + 0.06 + 0.04 * weight), shoulderH(B, P) - armLen(B) * 0.985, 0.0), pose: "grip" };
    return { hands: h, side: -s * rad(5) * weight, dPelvis: -0.008 * weight };
  },
  /** surprised jump-back: hands up, lean back */
  startle: (): GestureFn => (B, P) => {
    const sh = shoulderH(B, P), a = armLen(B);
    return { hands: [{ at: bodyPt(P, B.shoulderW + a * 0.35, sh + a * 0.05, a * 0.35), pose: "open" }, { at: bodyPt(P, -(B.shoulderW + a * 0.35), sh + a * 0.05, a * 0.35), pose: "open" }],
      bend: rad(-10), head: { pitch: rad(-6) }, dPelvis: 0.02 };
  },
  /** sad slump: shoulders forward, head down, arms hanging */
  slump: (): GestureFn => (B, P) => ({ bend: rad(16), head: { pitch: rad(20) }, dPelvis: -0.02, hands: restHands(B, P, 0.06, 0.06, -0.02) as [HandGoal, HandGoal] }),
  /** excited double fist pump */
  cheer: (hz = 2.5): GestureFn => (B, P, _u, tl) => {
    const sh = shoulderH(B, P), a = armLen(B), b = 0.5 + 0.5 * Math.sin(tl * hz * Math.PI * 2);
    return { hands: [{ at: bodyPt(P, B.shoulderW + a * 0.3, sh + a * (0.3 + 0.35 * b), a * 0.15), pose: "fist" }, { at: bodyPt(P, -(B.shoulderW + a * 0.3), sh + a * (0.3 + 0.35 * b), a * 0.15), pose: "fist" }],
      dPelvis: 0.02 * b, head: { pitch: rad(-8) } };
  },
  /** hold a long-handled tool (mop, brush) or a small item in one hand in front of the hip */
  holdFront: (side: 0 | 1 = 1, height = 0.62, fwd = 0.3): GestureFn => (B, P) => {
    const h: [HandGoal | null, HandGoal | null] = [null, null], s = side === 0 ? 1 : -1;
    h[side] = { at: bodyPt(P, s * B.shoulderW * 0.75, shoulderH(B, P) - armLen(B) * height, armLen(B) * fwd), pose: "grip" };
    return { hands: h };
  },
  /** arms crossed (stern / waiting) */
  crossArms: (): GestureFn => (B, P) => {
    const sh = shoulderH(B, P), a = armLen(B);
    return { hands: [{ at: bodyPt(P, -B.torsoW * 0.55, sh - a * 0.45, B.torsoD * 1.25), pose: "fist", pole: [0, -1, 0] }, { at: bodyPt(P, B.torsoW * 0.55, sh - a * 0.4, B.torsoD * 1.35), pose: "fist", pole: [0, -1, 0] }] };
  },
};

/** overhead lift (reusable): two-handed press of a bar from the rack (k = 0, bar at the chest, elbows down and out) to
 *  full overhead lockout (k = 1, bar above the head top). The bar path bows forward to clear the face, the arms stretch
 *  (cartoon reach) only as far as needed to clear the head, knees dip to drive, the torso leans back under the load at the
 *  top, feet stay planted (the stand pose's feet are untouched). Returns the pose; both hands are grips on the bar. */
export const overheadLift = (B: Body, P: Pose, k: number, grip = 1.0): Pose => {
  const u = smoother(clamp(k, 0, 1)), sh = shoulderH(B, P), a = armLen(B);
  const headTop = sh + B.neck + B.headR * 2.05, yTop = Math.max(sh + a * 0.97, headTop + 0.035), yRack = sh - a * 0.18;
  const y = yRack + (yTop - yRack) * u;
  const zRack = a * 0.5, zTop = B.headR * 0.12, clear = B.headR * 1.12;      // in front of the face while passing it
  const z = zRack + (zTop - zRack) * u + Math.max(0, clear - (zRack + (zTop - zRack) * u)) * Math.sin(Math.PI * Math.min(1, u * 1.15));
  const x = Math.max(B.headR * 1.25, B.shoulderW * 2.1) * grip;               // grip wider than the head so the hands stay visible
  const reach = Math.hypot(x - B.shoulderW, y - sh, z);
  const out: Pose = { ...P, hands: [...P.hands] as Pose["hands"], head: { ...P.head } };
  out.armStretch = Math.max(1, reach / (a * 0.97));
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1, lft = leftOf(P.yaw);
    out.hands[i] = { at: bodyPt(P, s * x, y, z), pose: "grip", pole: norm(add(add(mul(lft, s * 0.8), [0, -0.5 + 0.3 * u, 0]), mul(fwdOf(P.yaw), 0.15))) };
  }
  const drive = Math.sin(Math.PI * clamp(k * 1.6, 0, 1));                      // knee dip early in the press
  out.pelvisH = P.pelvisH - 0.025 * drive; out.bend = P.bend - rad(7) * u; out.head.pitch = P.head.pitch - rad(6) * u;
  out.squash = (P.squash ?? 0) + 0.05 * u;                                     // the head squashes a little under the strain
  return out;
};

/** timed transition (reusable, stateless): blend from pose `a` to pose `b` over `dur` seconds starting at `tc`
 *  (smoother ease, no overshoot). Pure function of t, so random-access rendering stays consistent. */
export const transition = (a: Pose, b: Pose, t: number, tc: number, dur = 0.3): Pose => blendPose(a, b, smoother((t - tc) / dur));

/** object handover (reusable): both hand goals reach toward a world point by weight w (0..1), e.g. a bell curve
 *  centred on the moment the props change hands, so the swap happens with the arms extended rather than as a pop. */
export const handover = (P: Pose, target: V3, w: number, reach = 0.6): Pose => {
  if (w <= 0) return P;
  const out: Pose = { ...P, hands: [...P.hands] as Pose["hands"] };
  for (let i = 0; i < 2; i++) { const h = P.hands[i]; out.hands[i] = { ...h, at: lerp3(h.at, target, clamp(w * reach, 0, 1)) }; }
  return out;
};

/** surface-aware placement (reusable): animate in a flat LOCAL frame (y = 0 ground), then map every world-space goal
 *  (root, feet, hands) through `map`, a function from local to world that encodes a moving, curved, sloped or uneven
 *  surface (e.g. a swaying rope bridge). Planted feet stay locked in the surface's own frame, so they ride the surface
 *  instead of sliding across or sinking into it; each foot gets the surface height under itself, not under the pelvis. */
export const onSurface = (P: Pose, map: (p: V3) => V3): Pose => ({
  ...P, root: map(P.root),
  feet: P.feet.map((f) => ({ ...f, at: map(f.at) })) as Pose["feet"],
  hands: P.hands.map((h) => ({ ...h, at: map(h.at) })) as Pose["hands"],
});
