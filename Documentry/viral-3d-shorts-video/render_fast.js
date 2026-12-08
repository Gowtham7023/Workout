const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const puppeteer = require('puppeteer-core');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const WORKERS = 6;

async function renderChunk(workerIdx, startFrame, endFrame, fps, tl, caps, chunkPath) {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: tl.width, height: tl.height, deviceScaleFactor: 1 });
  const htmlUrl = 'file:///' + path.join(__dirname, 'scenes.html').replace(/\\/g, '/');
  await page.goto(htmlUrl, { waitUntil: 'networkidle0' });
  await page.evaluate((t, c) => window.setTimeline(t, c), tl, caps);

  const ffmpeg = spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '18',
    chunkPath
  ], { stdio: ['pipe', 'ignore', 'ignore'] });

  for (let f = startFrame; f < endFrame; f++) {
    await page.evaluate((time) => window.renderAt(time), f / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ffmpeg.stdin.write(buf)) {
      await new Promise(r => ffmpeg.stdin.once('drain', r));
    }
    if ((f - startFrame) % (fps * 15) === 0) {
      console.log(`[Worker ${workerIdx}] frame ${f}/${endFrame}`);
    }
  }

  ffmpeg.stdin.end();
  await browser.close();
  await new Promise((res, rej) => ffmpeg.on('close', c => c === 0 ? res() : rej(new Error(`Worker ${workerIdx} ffmpeg exit ${c}`))));
  console.log(`[Worker ${workerIdx}] finished ${chunkPath}`);
}

async function main() {
  const tl = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
  const caps = JSON.parse(fs.readFileSync(path.join(__dirname, 'captions.json'), 'utf8'));
  const fps = tl.fps || 30;
  const totalSec = tl.scenes[tl.scenes.length - 1].end;
  const totalFrames = Math.ceil(totalSec * fps);

  const tmpDir = path.join(__dirname, 'chunks');
  fs.mkdirSync(tmpDir, { recursive: true });

  const perWorker = Math.ceil(totalFrames / WORKERS);
  const jobs = [];
  const chunkFiles = [];

  for (let w = 0; w < WORKERS; w++) {
    const sf = w * perWorker;
    const ef = Math.min(totalFrames, (w + 1) * perWorker);
    if (sf >= ef) break;
    const chunkPath = path.join(tmpDir, `chunk_${w}.mp4`);
    chunkFiles.push(chunkPath);
    jobs.push(renderChunk(w, sf, ef, fps, tl, caps, chunkPath));
  }

  console.log(`Rendering ${totalFrames} frames (${totalSec}s) across ${jobs.length} parallel workers...`);
  await Promise.all(jobs);

  const listPath = path.join(tmpDir, 'concat.txt');
  fs.writeFileSync(listPath, chunkFiles.map(f => `file '${f.replace(/\\/g, '/')}'`).join('\n'));

  const outPath = path.join(__dirname, 'final_video.mp4');
  const audioPath = path.join(__dirname, 'voiceover_full.mp3');
  console.log('Muxing chunks + voiceover ->', outPath);

  const mux = spawnSync('ffmpeg', [
    '-y',
    '-f', 'concat', '-safe', '0', '-i', listPath,
    '-i', audioPath,
    '-c:v', 'copy',
    '-c:a', 'aac', '-b:a', '192k',
    '-shortest',
    outPath
  ], { stdio: 'inherit' });

  if (mux.status !== 0) throw new Error('Final mux failed');
  console.log('ALL DONE:', outPath);
}

main().catch(err => { console.error(err); process.exit(1); });
