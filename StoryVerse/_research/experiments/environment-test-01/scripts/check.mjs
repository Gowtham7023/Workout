// Serialised TypeScript check (one tsc at a time: each tsc needs ~400-600 MB on this 8 GB laptop).
// usage: node scripts/check.mjs
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
const LOCK = path.resolve("out/check.lock"); fs.mkdirSync("out", { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
for (;;) {
  try { fs.writeFileSync(LOCK, String(process.pid), { flag: "wx" }); break; }
  catch { const pid = Number(fs.readFileSync(LOCK, "utf8")); if (!alive(pid)) { fs.rmSync(LOCK, { force: true }); continue; } await new Promise((r) => setTimeout(r, 3000)); }
}
try { const r = spawnSync("npx", ["tsc", "--noEmit", "-p", "."], { stdio: "inherit", shell: true }); process.exitCode = r.status ?? 1; }
finally { fs.rmSync(LOCK, { force: true }); }
