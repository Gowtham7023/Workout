// usage: node scripts/sheet.mjs <jobs.json> [outDir=sheets]   (run from the workspace root)
// jobs.json: [{ "name": "C2_jen_turn", "sheet": { "kind": "turn", "design": "C2", "cast": "jen" }, "frame": 0 }, ...]
// Renders CharSheet stills (2400x1500 PNG) with one bundle; logs time per sheet to measurements/sheet_timings.csv.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".");
const tmp = path.join(root, "out", "remotion-tmp"); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); // temp browser profiles pile up (GBs): start clean
process.env.TEMP = process.env.TMP = tmp;
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8").replace(/^\uFEFF/, ""));
const outDir = process.argv[3] || "sheets"; fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync("measurements", { recursive: true });
const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")].filter(Boolean);
const common = { browserExecutable: candidates.find((p) => fs.existsSync(p)), chromeMode: "chrome-for-testing", chromiumOptions: { gl: "angle" } };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const csv = "measurements/sheet_timings.csv";
if (!fs.existsSync(csv)) fs.writeFileSync(csv, "name,ms\n");
for (const j of jobs) {
  const inputProps = j.kit ? { kit: j.kit } : { sheet: j.sheet };
  const composition = await selectComposition({ serveUrl, id: j.kit ? "KitSheet" : "CharSheet", inputProps, ...common });
  const output = path.join(outDir, `${j.name}.png`), t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: j.frame ?? 0, output, imageFormat: "png", inputProps, timeoutInMilliseconds: 120000, ...common,
    onBrowserLog: (l) => { if (l.type === "error") console.log("[browser]", l.text.slice(0, 400)); } });
  fs.appendFileSync(csv, `${j.name},${Date.now() - t0}\n`);
  console.log(j.name, Date.now() - t0, "ms");
}
