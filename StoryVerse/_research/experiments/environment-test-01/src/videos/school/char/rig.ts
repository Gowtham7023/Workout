// StoryVerse character rig (Phase 9, character-test-01). Written from scratch for this project.
// A world-space 3D skeleton (metres) solved from a target-based Pose: pelvis/spine/head angles + hand and foot targets,
// with analytic two-bone IK (pole vectors) for both arms and legs. Bone lengths are fixed, so limbs never stretch and
// joints never disconnect; IK clamps unreachable targets at 99.5 % extension (the hand/foot stops short instead).
// The 2D renderer (draw.ts) projects these joints into the character's camera-facing card.
export type V3 = [number, number, number];
export const v3 = (x = 0, y = 0, z = 0): V3 => [x, y, z];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const rad = (d: number) => (d * Math.PI) / 180;
/** rotate v about the unit axis k by angle a (Rodrigues) */
export const rotAxis = (v: V3, k: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v), kd = dot(k, v);
  return [v[0] * c + kv[0] * s + k[0] * kd * (1 - c), v[1] * c + kv[1] * s + k[1] * kd * (1 - c), v[2] * c + kv[2] * s + k[2] * kd * (1 - c)];
};

/** body proportions in metres (design.ts builds them from the head size and the design candidate) */
export type Body = {
  headR: number;        // head half height
  headW: number;        // head half width
  neck: number;         // chin to shoulder line
  torso: number;        // shoulder line to hip line
  shoulderW: number;    // half distance between the shoulder joints
  hipW: number;         // half distance between the hip joints
  upperArm: number; foreArm: number; hand: number;
  thigh: number; shin: number; ankleH: number; foot: number;
  torsoW: number; torsoD: number; // torso half width / half depth (drawing)
};

export type HandPose = "relaxed" | "fist" | "point" | "open" | "grip" | "wave" | "thumb";
/** a hand goal: world position of the wrist, elbow pole direction (world), hand pose and roll */
export type HandGoal = { at: V3; pole?: V3; pose: HandPose; roll?: number; dir?: V3 }; // dir: optional hand direction (e.g. palm flat on the floor)
export type FootGoal = { at: V3; pitch?: number; yaw?: number }; // ankle position, toe pitch (+ = toe up), extra foot yaw

export type Pose = {
  root: V3; yaw: number;                   // ground point under the pelvis, facing yaw (0 = +z)
  pelvisH: number;                         // pelvis height above root.y
  pelvisTwist: number; pelvisRoll: number; // radians
  bend: number; side: number; twist: number; // spine: forward bend, side bend, chest twist (radians)
  head: { yaw: number; pitch: number; roll: number; turn?: number }; // turn: extra rotation about WORLD up (useful when the spine is horizontal)
  hands: [HandGoal, HandGoal];             // [left, right] (character's own sides)
  feet: [FootGoal, FootGoal];
  squash?: number;                         // head squash (+) / stretch (-), drawing only
  armStretch?: number;                     // cartoon arm reach (1 = rest length); used by lifts so short arms can clear a big head
};

export type Skeleton = {
  fwd: V3; left: V3; up: V3;               // body frame (pelvis)
  pelvis: V3; chest: V3; neck: V3; headC: V3; headFwd: V3; headUp: V3; headLeft: V3;
  chestFwd: V3; chestLeft: V3; chestUp: V3;
  sh: [V3, V3]; el: [V3, V3]; wr: [V3, V3]; handDir: [V3, V3]; handPose: [HandPose, HandPose]; handRoll: [number, number];
  hip: [V3, V3]; kn: [V3, V3]; an: [V3, V3]; toe: [V3, V3]; heel: [V3, V3];
  reachErr: [number, number];             // metres the hand IK fell short (0 = reached)
  squash?: number;
};

/** analytic two-bone IK: joint position for root a, target t, lengths l1 l2, bending toward pole direction */
export const twoBone = (a: V3, t: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3; short: number } => {
  let d = sub(t, a);
  const dl = len(d), maxL = (l1 + l2) * 0.995, minL = Math.abs(l1 - l2) * 1.05 + 1e-4;
  const L = clamp(dl, minL, maxL), dir = dl > 1e-6 ? mul(d, 1 / dl) : [0, -1, 0] as V3;
  d = mul(dir, L);
  const end = add(a, d);
  // component of the pole orthogonal to the chain axis
  let pp = sub(pole, mul(dir, dot(pole, dir)));
  if (len(pp) < 1e-5) pp = Math.abs(dir[1]) < 0.9 ? cross(dir, [0, 1, 0]) : cross(dir, [1, 0, 0]);
  pp = norm(pp);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return { mid: add(add(a, mul(dir, x)), mul(pp, h)), end, short: Math.max(0, dl - L) };
};

/** solve the full skeleton for a pose */
export const solve = (B: Body, P: Pose): Skeleton => {
  const up: V3 = [0, 1, 0];
  const yaw = P.yaw + P.pelvisTwist;
  let fwd: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  let left = cross(up, fwd);
  // pelvis roll tilts left/up about fwd
  const lr = rotAxis(left, fwd, P.pelvisRoll);
  left = lr;
  const pelvis = add(P.root, [0, P.pelvisH, 0]);
  const hip: [V3, V3] = [add(pelvis, mul(left, B.hipW)), add(pelvis, mul(left, -B.hipW))];
  // spine: chest twist about up, then forward bend about left, then side bend about fwd
  const cy = P.yaw + P.twist;
  let cf: V3 = [Math.sin(cy), 0, Math.cos(cy)], cl = cross(up, cf), cu: V3 = up;
  cu = rotAxis(cu, cl, P.bend); cf = rotAxis(cf, cl, P.bend);
  cu = rotAxis(cu, cf, -P.side); cl = rotAxis(cl, cf, -P.side);
  const chest = add(pelvis, mul(cu, B.torso));
  const sh: [V3, V3] = [add(chest, mul(cl, B.shoulderW)), add(chest, mul(cl, -B.shoulderW))];
  const neck = add(chest, mul(cu, B.neck));
  // head: yaw / pitch / roll relative to the chest frame
  let hf = rotAxis(cf, cu, P.head.yaw), hl = rotAxis(cl, cu, P.head.yaw), hu = cu;
  hf = rotAxis(hf, hl, P.head.pitch); hu = rotAxis(hu, hl, P.head.pitch);
  hl = rotAxis(hl, hf, -P.head.roll); hu = rotAxis(hu, hf, -P.head.roll);
  if (P.head.turn) { const tu: V3 = [0, 1, 0]; hf = rotAxis(hf, tu, P.head.turn); hl = rotAxis(hl, tu, P.head.turn); hu = rotAxis(hu, tu, P.head.turn); }
  const headC = add(neck, mul(hu, B.headR * 0.92));
  // arms
  const el: V3[] = [], wr: V3[] = [], hd: V3[] = [], short: number[] = [];
  P.hands.forEach((h, i) => {
    const s = i === 0 ? 1 : -1;
    const pole = h.pole ?? norm(add(add(mul(cl, s * 0.6), mul(cf, -0.55)), [0, -0.35, 0])); // elbows out, back and down
    const as_ = P.armStretch ?? 1, r = twoBone(sh[i], h.at, B.upperArm * as_, B.foreArm * as_, pole);
    el.push(r.mid); wr.push(r.end); short.push(r.short);
    hd.push(h.dir ? norm(h.dir) : norm(sub(r.end, r.mid)));
  });
  // legs: knees bend forward (and slightly out)
  const kn: V3[] = [], an: V3[] = [], toe: V3[] = [], heel: V3[] = [];
  P.feet.forEach((f, i) => {
    const s = i === 0 ? 1 : -1;
    const pole = norm(add(add(fwd, mul(left, s * 0.12)), [0, 0.1, 0]));
    const r = twoBone(hip[i], f.at, B.thigh, B.shin, pole);
    kn.push(r.mid); an.push(r.end);
    const fy = P.yaw + (f.yaw ?? 0) + s * rad(6);
    const ff: V3 = [Math.sin(fy), 0, Math.cos(fy)], fl = cross(up, ff);
    const dirToe = rotAxis(ff, fl, -(f.pitch ?? 0));
    toe.push(add(add(r.end, mul(dirToe, B.foot * 0.78)), [0, -B.ankleH * 0.6, 0]));
    heel.push(add(add(r.end, mul(dirToe, -B.foot * 0.22)), [0, -B.ankleH * 0.6, 0]));
  });
  return {
    fwd, left, up, pelvis, chest, neck, headC, headFwd: hf, headUp: hu, headLeft: hl, chestFwd: cf, chestLeft: cl, chestUp: cu,
    sh, el: el as [V3, V3], wr: wr as [V3, V3], handDir: hd as [V3, V3], handPose: [P.hands[0].pose, P.hands[1].pose],
    handRoll: [P.hands[0].roll ?? 0, P.hands[1].roll ?? 0],
    hip, kn: kn as [V3, V3], an: an as [V3, V3], toe: toe as [V3, V3], heel: heel as [V3, V3], reachErr: short as [number, number], squash: P.squash,
  };
};

/** body-space helpers: convert a body-relative offset (left, up, fwd in metres, from the pelvis root) to world */
export const bodyPt = (P: Pose, l: number, u: number, f: number): V3 => {
  const fw: V3 = [Math.sin(P.yaw), 0, Math.cos(P.yaw)], lf = cross([0, 1, 0], fw);
  return add(add(add(P.root, mul(lf, l)), [0, u, 0]), mul(fw, f));
};
