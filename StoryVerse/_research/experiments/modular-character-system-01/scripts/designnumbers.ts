// Design proportions per candidate and character, measured from the solved standing skeleton (analytic, no render),
// next to the reference targets from REFERENCE_CHARACTER_ANALYSIS.md 8.1. Output: measurements/design_numbers.md|json
import fs from "node:fs";
import { DESIGNS, CAST, bodyOf } from "../src/videos/school/char/design";
import { solve } from "../src/videos/school/char/rig";
import { stand } from "../src/videos/school/char/motion";

const rows: Record<string, string | number>[] = [];
for (const d of ["R1", "S1", "C1", "C2", "C3"]) for (const key of ["jen", "bro", "roomie", "uncle", "head", "girl1"]) {
  const D = DESIGNS[d], S = CAST[key], B = bodyOf(D, S), sk = solve(B, stand(B, [0, 0, 0], 0, 0, 1, 0));
  const top = sk.headC[1] + B.headR, HW = 2 * B.headW, H = top;
  rows.push({ design: d, char: key, height_m: +H.toFixed(2), heads_tall: +(H / (2 * B.headR)).toFixed(2), head_frac: +((2 * B.headR) / H).toFixed(3),
    leg_frac: +(sk.hip[0][1] / H).toFixed(3), torso_w_HW: +((2 * B.torsoW) / HW).toFixed(2), leg_stroke_HW: D.legW, arm_stroke_HW: D.armW,
    outline_HW: D.ol, dot_eye_w_HW: +(0.1 * 2 * 0.62 * 0.16 / 0.1 * 0.05).toFixed(3) });
}
const T = "| design | char | height m | heads tall | head/H | legs/H | torso W/HW | leg stroke/HW | arm stroke/HW | outline/HW |\n|---|---|---|---|---|---|---|---|---|---|\n";
const ref = "| **REF target** | | | 3.1-3.6 (lead 2.8) | 0.28-0.33 | 0.37-0.42 | 0.65-0.95 | 0.060-0.075 | 0.06-0.08 | 0.045-0.075 |\n";
fs.writeFileSync("measurements/design_numbers.json", JSON.stringify(rows, null, 1));
fs.writeFileSync("measurements/design_numbers.md", "# Design proportions (solved standing skeleton)\n\n" + T + ref +
  rows.map((r) => `| ${r.design} | ${r.char} | ${r.height_m} | ${r.heads_tall} | ${r.head_frac} | ${r.leg_frac} | ${r.torso_w_HW} | ${r.leg_stroke_HW} | ${r.arm_stroke_HW} | ${r.outline_HW} |`).join("\n") + "\n");
console.log(rows.filter((r) => r.design === "R1").map((r) => Object.values(r).join(" ")).join("\n"));
