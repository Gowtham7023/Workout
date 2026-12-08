// Numerical validation of the Phase 9 rig and motion primitives (no rendering).
// build + run: node_modules/.bin/esbuild scripts/rigcheck.ts --bundle --platform=node --format=esm --outfile=out/rigcheck.mjs && node out/rigcheck.mjs
// Checks, per motion and per character size: planted-foot sliding (world mm per frame while the foot is down), ground
// penetration, bone-length drift (stretching / disconnection), IK reach shortfall, step period (frames), pelvis and
// head bob (in head widths), and pose pops (max joint jump between frames vs the motion's speed).
import fs from "node:fs";
import { solve, Skeleton, V3, sub, len, Pose } from "../src/videos/school/char/rig";
import { DESIGNS, CAST, bodyOf } from "../src/videos/school/char/design";
import { stand, locomote, linePath, arcPath, turnInPlace, sit, blendPose, pushup } from "../src/videos/school/char/motion";

const FPS = 30, D = DESIGNS[process.env.DESIGN || "R1"];
type Row = Record<string, string | number>;
const rows: Row[] = [];
const hd = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

const evalMotion = (name: string, key: string, frames: number, poseAt: (t: number) => Pose, speed: number) => {
  const B = bodyOf(D, CAST[key]), HW = 2 * B.headW;
  const sks: Skeleton[] = [];
  for (let f = 0; f < frames; f++) sks.push(solve(B, poseAt(f / FPS)));
  let slideMax = 0, slideSum = 0, slideN = 0, pen = 0, boneDrift = 0, reach = 0, popMax = 0;
  const contacts: number[][] = [[], []];
  const bone = (s: Skeleton, i: number) => [len(sub(s.kn[i], s.hip[i])) - B.thigh, len(sub(s.an[i], s.kn[i])) - B.shin, len(sub(s.el[i], s.sh[i])) - B.upperArm, len(sub(s.wr[i], s.el[i])) - B.foreArm];
  const ground = (f: number) => poseAt(f / FPS).root[1];
  for (let f = 0; f < frames; f++) {
    const s = sks[f], g = ground(f);
    for (let i = 0; i < 2; i++) {
      for (const d of bone(s, i)) boneDrift = Math.max(boneDrift, Math.abs(d));
      pen = Math.min(pen, Math.min(s.toe[i][1], s.heel[i][1]) - (g - B.ankleH * 0.6) - B.ankleH * 0.4 + 0.0, s.an[i][1] - g - B.ankleH * 0.98);
      reach = Math.max(reach, s.reachErr[i]);
      const down = s.an[i][1] - g - B.ankleH < 0.004;
      if (f > 0) {
        const p = sks[f - 1], downP = p.an[i][1] - ground(f - 1) - B.ankleH < 0.004;
        if (down && downP) { const d = hd(s.an[i], p.an[i]); slideMax = Math.max(slideMax, d); slideSum += d; slideN++; }
        if (down && !downP) contacts[i].push(f);
      }
    }
    if (f > 1) { // pop detector: largest joint ACCELERATION (second difference, mm/frame^2): smooth motion is small, pops spike
      const p = sks[f - 1], q = sks[f - 2];
      for (const k of ["headC", "pelvis"] as const) popMax = Math.max(popMax, len(sub(sub(s[k], p[k]), sub(p[k], q[k]))));
      for (const k of ["wr", "an", "el", "kn"] as const) for (let i = 0; i < 2; i++) popMax = Math.max(popMax, len(sub(sub(s[k][i], p[k][i]), sub(p[k][i], q[k][i]))));
    }
  }
  const periods = contacts.flatMap((c) => c.slice(1).map((x, i) => x - c[i]));
  const stepF = periods.length ? periods.reduce((a, b) => a + b, 0) / periods.length / 2 : 0;
  const pel = sks.map((s) => s.pelvis[1]), head = sks.map((s) => s.headC[1]);
  const amp = (v: number[]) => (Math.max(...v.slice(10)) - Math.min(...v.slice(10))) / HW;
  rows.push({ motion: name, char: key, frames, speed_mps: speed, step_period_f: +stepF.toFixed(1), foot_slide_max_mm: +(slideMax * 1000).toFixed(2),
    foot_slide_mean_mm: +(slideN ? (slideSum / slideN) * 1000 : 0).toFixed(3), ground_penetration_mm: +(pen * 1000).toFixed(1),
    bone_drift_mm: +(boneDrift * 1000).toFixed(3), ik_shortfall_mm: +(reach * 1000).toFixed(1), pelvis_bob_HW: +amp(pel).toFixed(3), head_bob_HW: +amp(head).toFixed(3),
    max_joint_accel_mm_f2: +(popMax * 1000).toFixed(1) });
};

for (const key of ["jen", "roomie", "uncle", "girl1"]) {
  const B = bodyOf(D, CAST[key]);
  evalMotion("walk straight 1.1 m/s", key, 150, (t) => locomote(B, linePath([0, 0, 0], [0, 0, 10]), 1.1 * t, { kind: "walk", speed: 1.1 }, t), 1.1);
  evalMotion("walk arc r=2.5 0.9 m/s", key, 150, (t) => locomote(B, arcPath([0, 0, 0], 2.5, 0, 1), 0.9 * t, { kind: "walk", speed: 0.9 }, t), 0.9);
  evalMotion("run 2.6 m/s", key, 90, (t) => locomote(B, linePath([0, 0, 0], [1, 0, 0]), 2.6 * t, { kind: "run", speed: 2.6 }, t), 2.6);
  evalMotion("sneak 0.6 m/s", key, 120, (t) => locomote(B, linePath([0, 0, 0], [1, 0, 0]), 0.6 * t, { kind: "sneak", speed: 0.6 }, t), 0.6);
  evalMotion("turn in place 180", key, 60, (t) => turnInPlace(B, [0, 0, 0], 0, Math.PI, t, 0.2, 0.9), 0);
  evalMotion("sit down", key, 60, (t) => sit(B, [0, 0, 0], 0, 0.45, Math.min(1, t / 1.0), t), 0);
  evalMotion("idle stand", key, 150, (t) => stand(B, [0, 0, 0], 0, t, 1), 0);
  evalMotion("push-ups 1.15 Hz", key, 120, (t) => pushup(B, [0, 0, 0], 0, 0.5 - 0.5 * Math.cos(2 * Math.PI * 1.15 * t), t), 0);
  evalMotion("walk -> stop -> turn (blended)", key, 150, (t) => {
    const tw = 2.0, wk = (tt: number) => locomote(B, linePath([0, 0, 0], [0, 0, 10]), 1.1 * Math.min(tt, tw), { kind: "walk", speed: 1.1 }, tt);
    const end = wk(tw).root;
    const tn = (tt: number) => turnInPlace(B, end, 0, Math.PI, tt, tw + 0.25, 0.85);
    return t < tw ? wk(t) : blendPose(wk(tw), tn(t), Math.min(1, (t - tw) / 0.4));
  }, 0);
}
const cols = Object.keys(rows[0]);
fs.mkdirSync("measurements", { recursive: true });
fs.writeFileSync("measurements/rigcheck.json", JSON.stringify(rows, null, 1));
fs.writeFileSync("measurements/rigcheck.md", "# Rig / motion validation (scripts/rigcheck.ts, design " + (process.env.DESIGN || "R1") + ")\n\n| " + cols.join(" | ") + " |\n|" + cols.map(() => "---").join("|") + "|\n" +
  rows.map((r) => "| " + cols.map((c) => r[c]).join(" | ") + " |").join("\n") + "\n");
console.log(rows.map((r) => cols.map((c) => r[c]).join("  ")).join("\n"));
