// Character Agent compatibility check: load definitions written for a NEW story (not part of the 150-character cast),
// validate them with the same rules as the cast (kit/agent.ts checkDef) and report what the system derives for them.
// usage: npx tsx scripts/agent_compat_check.ts examples/new_story_lighthouse_bakery
import fs from "node:fs";
import path from "node:path";
import { describeDef } from "../src/videos/school/kit/agent";
import type { CharacterDef } from "../src/videos/school/kit/types";
const dir = process.argv[2] ?? "examples/new_story_lighthouse_bakery";
const out: string[] = [`# Character Agent compatibility check: ${dir}`, "", "| id | valid | walk (derived) | walk when hurrying | feature halo | problems |", "|---|---|---|---|---|---|"];
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as CharacterDef, r = describeDef(d), h = describeDef(d, "hurry");
  out.push(`| ${d.id} | ${r.problems.length ? "NO" : "yes"} | ${r.walk} | ${h.walk} | ${r.featureHalo} | ${r.problems.join("; ") || "none"} |`);
}
fs.writeFileSync(path.join(dir, "compat_report.md"), out.join("\n") + "\n"); console.log(out.join("\n"));
