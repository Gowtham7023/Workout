// Full V3 render (same settings as V2's render.bat: H.264 CRF 16, scale 4/3 -> 1440x2560, 30 fps, with the mix).
// usage: node scripts/render_v3.mjs [concurrency=1]   -> out/the-wrong-school-v3.mp4, progress in out/render-log.txt
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".");
const tmp = path.join(root, "out", "remotion-tmp"); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = tmp;
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
const conc = Number(process.argv[2] || 1);
const outName = process.argv[3] || "the-wrong-school-v3-final.mp4";
// fail safely: a full render needs ~0.2 GB output + ~2 GB browser temp; refuse below 4 GB free
const free = fs.statfsSync(root).bavail * fs.statfsSync(root).bsize / 2 ** 30;
if (free < 4) { console.error(`only ${free.toFixed(1)} GB free on the drive; clear remotion-tmp folders first`); process.exit(2); }
const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")].filter(Boolean);
const common = { browserExecutable: candidates.find((p) => fs.existsSync(p)), chromeMode: "chrome-for-testing", chromiumOptions: { gl: "angle" } };
const log = path.join(root, "out", "render-log.txt"); fs.writeFileSync(log, `start ${new Date().toISOString()} concurrency ${conc}\n`);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "SchoolShort", inputProps: {}, ...common });
const out = path.join(root, "out", outName), t0 = Date.now(); let last = -1;
await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, outputLocation: out, inputProps: {}, scale: 4 / 3, concurrency: conc, timeoutInMilliseconds: 300000, ...common,
  onProgress: ({ progress, renderedFrames }) => { const p = Math.floor(progress * 100); if (p !== last) { last = p; fs.appendFileSync(log, `${new Date().toISOString()} ${p}% frames ${renderedFrames}\n`); } } });
fs.rmSync(tmp, { recursive: true, force: true }); // temp browser profiles are reproducible: remove after a successful render
fs.appendFileSync(log, `done ${new Date().toISOString()} ${((Date.now() - t0) / 60000).toFixed(1)} min -> ${out}\n`); console.log("DONE", out);
