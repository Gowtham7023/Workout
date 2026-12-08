// Writes ENVIRONMENT_ASSET_REGISTRY.json: every registered entry's metadata (no code), counts vs minimums.
import fs from "node:fs";
(globalThis as { __ENV_HEADLESS?: boolean }).__ENV_HEADLESS = true;
const R = await import("../src/env/assets/index");
const { MINIMUMS, PROTOTYPE_MINIMUMS, CATEGORIES } = await import("../src/env/core/types");
const strip = (e: Record<string, unknown>) => { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(e)) if (typeof v !== "function" && k !== "config") o[k] = v; return o; };
const entries = R.all().map((e) => ({ ...strip(e as unknown as Record<string, unknown>), ...(e.kind === "location" ? { config: JSON.parse(JSON.stringify(e.config, (_k, v) => (typeof v === "function" ? "<fn>" : v))) } : {}) }));
const counts = R.counts();
const out = { generated: new Date().toISOString(), phase: "11D prototypes (pre-approval)", total: entries.length,
  categories: CATEGORIES.map((c) => ({ category: c, registered: counts[c] ?? 0, prototypeMinimum: PROTOTYPE_MINIMUMS[c], finalMinimum: MINIMUMS[c] })), entries };
fs.writeFileSync("ENVIRONMENT_ASSET_REGISTRY.json", JSON.stringify(out, null, 1));
console.log("entries", entries.length);
