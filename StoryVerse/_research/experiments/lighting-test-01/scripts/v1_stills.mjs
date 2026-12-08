// Integration check (run from the sandbox root): bundles PROJ (default project-v2) (read-only use) and renders the 8 test frames
// at 720x1280 with (a) no lt prop = the project default (P3) and (b) lt "v1" = every switch off. Output stays in the sandbox:
// stills/integration_v2/<v2default|v2off>_<id>_f<frame>.png
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".");
const tmp = path.join(root, "out", "remotion-tmp"); fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = tmp;
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
const V1 = process.env.PROJ || "C:/StoryVerse/jensen-short/project-v2";   // project to check (read-only use)
const frames = JSON.parse(fs.readFileSync("frames.json", "utf8"));
const SCALE = 2 / 3;
const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")].filter(Boolean);
const common = { browserExecutable: candidates.find((p) => fs.existsSync(p)), chromeMode: "chrome-for-testing", chromiumOptions: { gl: "angle" } };
const serveUrl = await bundle({ entryPoint: path.join(V1, "src/index.ts"), publicDir: path.join(V1, "public"), outDir: path.join(tmp, "proj-bundle") });
const outDir = process.env.OUTDIR || "stills/integration_v2"; fs.mkdirSync(outDir, { recursive: true });
for (const [name, extra] of [["v2default", {}], ["v2off", { lt: "v1" }]]) {
  const inputProps = { post: { dpr: SCALE }, ...extra };
  const composition = await selectComposition({ serveUrl, id: "SchoolShort", inputProps, ...common });
  for (const { id, frame } of frames) {
    const output = path.join(outDir, `${name}_${id}_f${frame}.png`);
    await renderStill({ composition, serveUrl, frame, output, imageFormat: "png", scale: SCALE, inputProps, timeoutInMilliseconds: 240000, ...common });
    console.log(name, id, frame);
  }
}
