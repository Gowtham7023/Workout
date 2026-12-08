// push-up specific checks: hand slide on the floor, toe slide, plank straightness (ankle-hip-shoulder angle), elbow angle range
import fs from "node:fs";
import { solve, sub, len, dot, norm } from "../src/videos/school/char/rig";
import { DESIGNS, CAST, bodyOf } from "../src/videos/school/char/design";
import { pushup } from "../src/videos/school/char/motion";
const out: string[] = ["| char | hand slide max mm | toe slide max mm | toe height min/max mm | plank bend max deg | elbow angle up..down deg | wrist height mm | IK shortfall mm |", "|---|---|---|---|---|---|---|---|"];
for (const key of ["jen", "roomie", "uncle", "girl1"]) {
  const B = bodyOf(DESIGNS.R1, CAST[key]); let hs = 0, ts = 0, tmin = 1e9, tmax = -1e9, pb = 0, emin = 999, emax = 0, wmax = 0, sh = 0; let prev: ReturnType<typeof solve> | null = null;
  for (let f = 0; f < 120; f++) {
    const t = f / 30, sk = solve(B, pushup(B, [0, 0, 0], 0, 0.5 - 0.5 * Math.cos(2 * Math.PI * 1.15 * t), t));
    for (let i = 0; i < 2; i++) {
      if (prev) { hs = Math.max(hs, len(sub(sk.wr[i], prev.wr[i]))); ts = Math.max(ts, len(sub(sk.toe[i], prev.toe[i]))); }
      tmin = Math.min(tmin, sk.toe[i][1]); tmax = Math.max(tmax, sk.toe[i][1]); wmax = Math.max(wmax, sk.wr[i][1]); sh = Math.max(sh, sk.reachErr[i]);
      const a = norm(sub(sk.sh[i], sk.el[i])), b = norm(sub(sk.wr[i], sk.el[i])), ang = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 180 / Math.PI;
      emin = Math.min(emin, ang); emax = Math.max(emax, ang);
    }
    const an: [number, number, number] = [(sk.an[0][0] + sk.an[1][0]) / 2, (sk.an[0][1] + sk.an[1][1]) / 2, (sk.an[0][2] + sk.an[1][2]) / 2], hp = sk.pelvis, s0 = sk.chest, u = norm(sub(hp, an)), v = norm(sub(s0, hp));
    pb = Math.max(pb, Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * 180 / Math.PI);
    prev = sk;
  }
  out.push(`| ${key} | ${(hs * 1000).toFixed(2)} | ${(ts * 1000).toFixed(2)} | ${(tmin * 1000).toFixed(0)} / ${(tmax * 1000).toFixed(0)} | ${pb.toFixed(1)} | ${emax.toFixed(0)}..${emin.toFixed(0)} | ${(wmax * 1000).toFixed(0)} | ${(sh * 1000).toFixed(1)} |`);
}
fs.writeFileSync("measurements/pushcheck.md", "# Push-up validation (design R1, 120 frames at 1.15 Hz)\n\n" + out.join("\n") + "\n");
console.log(out.join("\n"));
