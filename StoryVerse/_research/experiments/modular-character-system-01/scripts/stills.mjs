// usage: node scripts/stills.mjs <round>   (run from the sandbox root, after setup.ps1)
// Bundles the SANDBOX once, then renders every variant x frame at 720x1280 as lossless PNG and logs per-still time.
// Each still is rendered REPEATS times (default 2) because every renderStill opens a cold browser; use the minimum.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".");
const tmp = path.join(root, "out", "remotion-tmp"); fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = tmp;                       // same trick as V1's render.bat: bundles stay inside the sandbox
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
const round = process.argv[2] || "1";
const variants = JSON.parse(fs.readFileSync(`variants/round${round}.json`, "utf8"));
const frames = JSON.parse(fs.readFileSync("frames.json", "utf8"));
const repeats = Number(process.env.REPEATS || 2);
const SCALE = 2 / 3;                                            // 1080x1920 x 2/3 = 720x1280 (the V1 final is 1440x2560 = 4/3)
const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")].filter(Boolean);
const browserExecutable = candidates.find((p) => fs.existsSync(p));
if (!browserExecutable) throw new Error("Chrome not found; set CHROME=C:\\path\\to\\chrome.exe");
const chromiumOptions = { gl: "angle" };
const common = { browserExecutable, chromeMode: "chrome-for-testing", chromiumOptions };
console.log("browser:", browserExecutable);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const outDir = `stills/round${round}`; fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync("measurements", { recursive: true });
const csv = `measurements/timings_round${round}.csv`;
if (!fs.existsSync(csv)) fs.writeFileSync(csv, "variant,id,frame,repeat,render_ms\n");   // append across partial runs
const only = process.env.VARIANTS ? process.env.VARIANTS.split(",") : null;              // optional filter, e.g. VARIANTS=base
const onBrowserLog = (l) => { if (l.type === "error") console.log(`[browser ${l.type}]`, l.text.slice(0, 400)); };
for (const [name, lt] of Object.entries(variants).filter(([n]) => !only || only.includes(n))) {
  const inputProps = { post: { dpr: SCALE }, lt };
  const composition = await selectComposition({ serveUrl, id: "SchoolShort", inputProps, ...common });
  for (const { id, frame } of frames) {
    for (let r = 1; r <= repeats; r++) {
      const output = path.join(outDir, `${name}_${id}_f${frame}.png`);
      const t0 = Date.now();
      await renderStill({ composition, serveUrl, frame, output, imageFormat: "png", scale: SCALE, inputProps, timeoutInMilliseconds: 240000, onBrowserLog, ...common });
      const ms = Date.now() - t0;
      fs.appendFileSync(csv, `${name},${id},${frame},${r},${ms}\n`);
      console.log(name, id, frame, `repeat ${r}`, ms + " ms");
    }
  }
}
console.log("done ->", outDir);
