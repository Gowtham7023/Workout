// usage: node scripts/lab.mjs <jobs.json> [outDir=stills/lab]   (run from the workspace root)
// jobs: [{ "scene": "walk", "design": "C2", "frames": [0, 30, 60] , "scale": "2/3" }
//        { "scene": "talk", "design": "C2", "clip": true, "range": [0, 239], "scale": "2/3" }]
// Stills are PNG <scene>_<design>_f<NNN>.png; clips are H.264 CRF 14 (concurrency 1). Timings -> measurements/lab_timings.csv
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".");
const tmp = path.join(root, "out", "remotion-tmp"); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); // temp browser profiles pile up (GBs): start clean
process.env.TEMP = process.env.TMP = tmp;
import { bundle } from "@remotion/bundler";
import { renderStill, renderMedia, selectComposition } from "@remotion/renderer";
const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8").replace(/^\uFEFF/, ""));
const outDir = process.argv[3] || "stills/lab"; fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync("measurements", { recursive: true });
const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")].filter(Boolean);
const common = { browserExecutable: candidates.find((p) => fs.existsSync(p)), chromeMode: "chrome-for-testing", chromiumOptions: { gl: "angle" } };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const csv = "measurements/lab_timings.csv";
if (!fs.existsSync(csv)) fs.writeFileSync(csv, "job,frames,scale,ms,ms_per_frame\n");
const sc = (s) => (s && String(s).includes("/") ? Number(String(s).split("/")[0]) / Number(String(s).split("/")[1]) : Number(s || 2 / 3));
for (const j of jobs) {
  const scale = sc(j.scale), comp = j.comp ?? "CharLab";
  const inputProps = { post: { dpr: scale }, ...(comp === "CharLab" ? { lab: { scene: j.scene, design: j.design, arch: j.arch, views: j.views } } : {}), ...(j.props ?? {}) };
  const composition = await selectComposition({ serveUrl, id: comp, inputProps, ...common });
  const tag = j.name ?? `${j.scene}_${j.design}`;
  const onBrowserLog = (l) => { if (l.type === "error") console.log("[browser]", l.text.slice(0, 400)); };
  if (j.clip) {
    const [a, b] = j.range, out = path.join(outDir, `${tag}_f${a}-${b}.mp4`), t0 = Date.now();
    await renderMedia({ composition, serveUrl, codec: "h264", crf: 14, outputLocation: out, inputProps, frameRange: [a, b], scale, concurrency: 1, muted: process.env.MUTED !== "0", timeoutInMilliseconds: 240000, onBrowserLog, ...common });
    const ms = Date.now() - t0; fs.appendFileSync(csv, `${tag}_clip,${b - a + 1},${scale.toFixed(3)},${ms},${(ms / (b - a + 1)).toFixed(0)}\n`); console.log(out, ms, "ms");
  } else for (const fr of j.frames) {
    const out = path.join(outDir, `${tag}_f${String(fr).padStart(3, "0")}.png`), t0 = Date.now();
    await renderStill({ composition, serveUrl, frame: fr, output: out, imageFormat: "png", scale, inputProps, timeoutInMilliseconds: 240000, onBrowserLog, ...common });
    const ms = Date.now() - t0; fs.appendFileSync(csv, `${tag}_f${fr},1,${scale.toFixed(3)},${ms},${ms}\n`); console.log(out, ms, "ms");
  }
}
