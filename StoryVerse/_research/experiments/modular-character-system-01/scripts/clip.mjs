// usage: node scripts/clip.mjs <variantsJson> <variant> <a-b>[,<a-b>...] [scale=0.6667] [outDir=out/clips]
// Animated validation: renders frame ranges of the sandbox composition with one variant's `lt` props (H.264, CRF 14,
// concurrency 1 for the 8 GB machine) and logs wall time per clip to measurements/clip_timings.csv.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".");
const tmp = path.join(root, "out", "remotion-tmp"); fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = tmp;
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
const [vfile, name, ranges, scaleArg, outArg] = process.argv.slice(2);
const variants = JSON.parse(fs.readFileSync(vfile, "utf8").replace(/^\uFEFF/, ""));
if (!(name in variants)) throw new Error(`variant ${name} not in ${vfile}`);
const scale = scaleArg && scaleArg.includes("/") ? Number(scaleArg.split("/")[0]) / Number(scaleArg.split("/")[1]) : Number(scaleArg || 2 / 3); // "4/3" = V1 final 1440x2560
const outDir = outArg || "out/clips"; fs.mkdirSync(outDir, { recursive: true });
const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")].filter(Boolean);
const browserExecutable = candidates.find((p) => fs.existsSync(p));
const common = { browserExecutable, chromeMode: "chrome-for-testing", chromiumOptions: { gl: "angle" } };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const inputProps = { post: { dpr: scale }, lt: variants[name] };
const composition = await selectComposition({ serveUrl, id: "SchoolShort", inputProps, ...common });
const csv = "measurements/clip_timings.csv";
if (!fs.existsSync(csv)) fs.writeFileSync(csv, "variant,range,frames,scale,wall_ms,ms_per_frame,out\n");
for (const r of ranges.split(",")) {
  const [a, b] = r.split("-").map(Number);
  const out = path.join(outDir, `${name}_f${a}-${b}_s${Math.round(scale * 1000)}.mp4`);
  const t0 = Date.now();
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 14, outputLocation: out, inputProps, frameRange: [a, b], scale,
    concurrency: 1, muted: process.env.MUTED !== "0", timeoutInMilliseconds: 240000, ...common,
    onBrowserLog: (l) => { if (l.type === "error") console.log("[browser]", l.text.slice(0, 300)); } });
  const ms = Date.now() - t0, n = b - a + 1;
  fs.appendFileSync(csv, `${name},${a}-${b},${n},${scale.toFixed(4)},${ms},${(ms / n).toFixed(0)},${out}\n`);
  console.log(name, r, `${ms} ms`, `${(ms / n).toFixed(0)} ms/frame`, out);
}
