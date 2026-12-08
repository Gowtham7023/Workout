// Validates the V3 story cast (kit/stories/wrongSchool.ts) with the Character Agent checks and writes review sheet jobs.
import fs from "node:fs";
import { WS_CAST } from "../src/videos/school/kit/stories/wrongSchool";
import { describeDef } from "../src/videos/school/kit/agent";
let bad = 0;
for (const [k, d] of Object.entries(WS_CAST)) { const r = describeDef(d); if (r.problems.length) bad++; console.log(k.padEnd(7), d.id.padEnd(16), r.walk.padEnd(8), "halo", r.featureHalo, r.problems.join("; ") || "ok"); }
console.log(Object.keys(WS_CAST).length, "characters,", bad, "with problems");
const defs = Object.values(WS_CAST);
const views = [20, -20];
fs.mkdirSync("variants", { recursive: true });
fs.writeFileSync("variants/ws_cast.json", JSON.stringify([
  { name: "ws_cast_lineup", kit: { kind: "grid", cols: 10, defs, views, title: "The Wrong School V3 cast: 19 characters rebuilt from the modular kit" } },
  ...defs.map((d) => ({ name: "ws_turn_" + d.id, kit: { kind: "turn", defs: [d], title: `${d.name}: turnaround + expressions (V3)` } })),
  { name: "ws_cast_gaits_1", kit: { kind: "gaits", defs: defs.slice(0, 5), title: "V3 cast walk postures (1)" } },
  { name: "ws_cast_gaits_2", kit: { kind: "gaits", defs: defs.slice(5, 10), title: "V3 cast walk postures (2)" } },
  { name: "ws_cast_gaits_3", kit: { kind: "gaits", defs: defs.slice(10, 15), title: "V3 cast walk postures (3)" } },
  { name: "ws_cast_gaits_4", kit: { kind: "gaits", defs: defs.slice(15), title: "V3 cast walk postures (4)" } },
]));
