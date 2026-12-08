// Environment preview renderer (Phase 11). Usage: node scripts/envrender.mjs <jobs.json>
// jobs.json: [{ "name": "materials_a", "comp": "EnvSheet", "scene": "materials", "args": {...}, "frames": [0,1,2] | "range": [a,b], "clip": false, "scale": "2/3", "out": "review/materials" }]
//  - stills: ONE browser session renders all requested frames (renderFrames, PNG) -> <out>/<name>_f###.png
//  - clips : renderMedia H.264 CRF 14 -> <out>/<name>.mp4
// Safety on the 8 GB laptop:
//  - a machine-wide render lock (out/render.lock) serialises renders from parallel development agents;
//  - free RAM / disk are checked BEFORE rendering against an estimate for THIS job (browser profile + bundle + frames),
//    the job fails safely (exit 3) instead of filling the drive; the temp folder is removed after every job;
//  - min free RAM during the render, wall time and output size are logged to measurements/env_render.csv.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const root = path.resolve(".");
const tmp = path.join(root, "out", "remotion-tmp");
fs.mkdirSync(path.join(root, "out"), { recursive: true });
const LOCK = path.join(root, "out", "render.lock");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
async function acquire() {
  for (let i = 0; ; i++) {
    try { const fd = fs.openSync(LOCK, "wx"); fs.writeSync(fd, JSON.stringify({ pid: process.pid, t: Date.now(), job: process.argv[2] })); fs.closeSync(fd); return; }
    catch {
      try { const l = JSON.parse(fs.readFileSync(LOCK, "utf8")); if (!alive(l.pid) || Date.now() - l.t > 45 * 60e3) { fs.rmSync(LOCK, { force: true }); continue; } } catch { fs.rmSync(LOCK, { force: true }); continue; }
      if (i % 15 === 0) console.log(`[envrender] waiting for render lock (held by another render)...`);
      await sleep(4000);
    }
  }
}
const release = () => { try { const l = JSON.parse(fs.readFileSync(LOCK, "utf8")); if (l.pid === process.pid) fs.rmSync(LOCK, { force: true }); } catch {} };
process.on("exit", release); process.on("SIGINT", () => { release(); process.exit(130); });

const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8").replace(/^\uFEFF/, ""));
const sc = (s) => (s && String(s).includes("/") ? Number(String(s).split("/")[0]) / Number(String(s).split("/")[1]) : Number(s || 2 / 3));
const csv = path.join(root, "measurements", "env_render.csv"); fs.mkdirSync(path.dirname(csv), { recursive: true });
if (!fs.existsSync(csv)) fs.writeFileSync(csv, "date,name,comp,scene,kind,frames,scale,wall_ms,ms_per_frame,min_free_ram_mb,start_free_ram_mb,free_disk_gb,est_tmp_mb,out_mb\n");

await acquire();
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = tmp;
const { bundle } = await import("@remotion/bundler");
const { renderFrames, renderMedia, selectComposition } = await import("@remotion/renderer");
const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")].filter(Boolean);
const common = { browserExecutable: candidates.find((p) => fs.existsSync(p)), chromeMode: "chrome-for-testing", chromiumOptions: { gl: "angle" } };
let serveUrl = null;
try {
  for (const j of jobs) {
    const scale = sc(j.scale), comp = j.comp ?? "EnvScene", outDir = path.resolve(j.out ?? "review/env"); fs.mkdirSync(outDir, { recursive: true });
    const frames = j.clip ? null : (j.frames ?? Array.from({ length: j.range[1] - j.range[0] + 1 }, (_, i) => j.range[0] + i));
    const nF = j.clip ? j.range[1] - j.range[0] + 1 : frames.length;
    const W = (comp === "EnvSheet" ? 1080 : 1080) * scale, H = (comp === "EnvSheet" ? 1080 : 1920) * scale;
    // ---- storage + memory estimate for this job ----
    const estTmpMB = Math.round(350 /* browser profile + caches */ + 60 /* bundle */ + (j.clip ? nF * W * H * 4 / 1e6 * 0.02 : nF * W * H * 4 / 1e6 * 0.5));
    const st = fs.statfsSync(root), freeGB = (st.bavail * st.bsize) / 2 ** 30;
    if (freeGB * 1024 < estTmpMB * 1.5 + 2048) { console.error(`[envrender] ${j.name}: only ${freeGB.toFixed(1)} GB free, job needs ~${estTmpMB} MB + 2 GB reserve; skipped`); process.exitCode = 3; continue; }
    const startRam = Math.round(os.freemem() / 2 ** 20);
    if (startRam < 600) console.warn(`[envrender] WARNING: only ${startRam} MB RAM free before ${j.name}`);
    if (!serveUrl) serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
    const inputProps = { post: { dpr: scale }, env: { scene: j.scene, args: j.args ?? {} } };
    const composition = await selectComposition({ serveUrl, id: comp, inputProps, ...common });
    let minRam = startRam; const probe = setInterval(() => { minRam = Math.min(minRam, Math.round(os.freemem() / 2 ** 20)); }, 1000);
    const perf = []; const frameMs = [];
    const onBrowserLog = (l) => { if (l.text.startsWith("ENVPERF ")) { try { perf.push(JSON.parse(l.text.slice(8))); } catch {} } else if (l.type === "error") console.log("[browser]", l.text.slice(0, 500)); };
    const onFrameUpdate = (_n, _f, ms) => { if (typeof ms === "number") frameMs.push(ms); };
    const t0 = Date.now(); let outMB = 0;
    if (j.clip) {
      const out = path.join(outDir, `${j.name}.mp4`);
      await renderMedia({ composition, serveUrl, codec: "h264", crf: 14, outputLocation: out, inputProps, frameRange: j.range, scale, concurrency: 1, muted: true, timeoutInMilliseconds: 300000, onBrowserLog, onProgress: ({ renderedFrames }) => { void renderedFrames; }, ...common });
      outMB = fs.statSync(out).size / 1e6; console.log(out);
    } else {
      const tmpFrames = path.join(tmp, "frames_" + j.name); fs.mkdirSync(tmpFrames, { recursive: true });
      const fr = frames.slice().sort((a, b) => a - b), lo = fr[0], hi = fr[fr.length - 1], want = new Set(fr);
      // contiguous runs keep the browser warm (shader programs, textures, built assets are reused across frames)
      const runs = []; let s0 = fr[0], p = fr[0];
      for (const f of fr.slice(1)) { if (f !== p + 1) { runs.push([s0, p]); s0 = f; } p = f; } runs.push([s0, p]);
      for (const [a, b] of runs) {
        await renderFrames({ composition, serveUrl, inputProps, imageFormat: "png", outputDir: tmpFrames, frameRange: [a, b], scale, concurrency: 1, timeoutInMilliseconds: 300000, onBrowserLog, onStart: () => {}, onFrameUpdate, ...common });
      }
      for (const f of fs.readdirSync(tmpFrames)) {
        const m = f.match(/(\d+)\.png$/); if (!m) continue; const fi = Number(m[1]);
        if (!want.has(fi)) continue;
        const out = path.join(outDir, `${j.name}_f${String(fi).padStart(3, "0")}.png`); fs.copyFileSync(path.join(tmpFrames, f), out); outMB += fs.statSync(out).size / 1e6;
      }
      fs.rmSync(tmpFrames, { recursive: true, force: true }); void lo; void hi;
      console.log(`${outDir}\\${j.name}_f*.png (${fr.length})`);
    }
    clearInterval(probe);
    const ms = Date.now() - t0;
    const sorted = frameMs.slice(1).sort((a, b) => a - b), med = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
    const last = perf[perf.length - 1] ?? {};
    const pj = path.join(root, "measurements", "env_perf.jsonl");
    fs.appendFileSync(pj, JSON.stringify({ date: new Date().toISOString(), name: j.name, scene: j.scene, comp, frames: nF, scale, wall_ms: ms, first_frame_ms: frameMs[0] ?? null, median_frame_ms: med, min_free_ram_mb: minRam, start_free_ram_mb: startRam, ...last }) + "\n");
    fs.appendFileSync(csv, `${new Date().toISOString()},${j.name},${comp},${j.scene},${j.clip ? "clip" : "stills"},${nF},${scale.toFixed(3)},${ms},${Math.round(ms / nF)},${minRam},${startRam},${freeGB.toFixed(1)},${estTmpMB},${outMB.toFixed(1)}\n`);
    console.log(`[envrender] ${j.name}: ${nF} frames in ${(ms / 1000).toFixed(1)} s (${Math.round(ms / nF)} ms/frame; first ${frameMs[0] ?? '-'} ms, median ${med ?? '-'} ms), min free RAM ${minRam} MB${last.calls ? `, ${last.calls} draw calls, ${last.tris} tris, ${last.textures} textures, heap ${last.heapMB} MB` : ''}`);
  }
} finally {
  // the browser may still hold its profile for a moment: retry, never crash on cleanup
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 750 }); } catch (e) { console.warn("[envrender] temp cleanup deferred:", e.code); }
  release();
}
