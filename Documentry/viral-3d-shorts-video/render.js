const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function main() {
  const timelinePath = path.join(__dirname, 'timeline.json');
  const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));

  const fps = timeline.fps || 30;
  const totalSec = timeline.scenes[timeline.scenes.length - 1].end;
  const totalFrames = Math.round(totalSec * fps);

  const audioArg = process.argv[2]; // optional mp3/wav path
  const outArg = process.argv[3] || path.join(__dirname, audioArg ? 'final_video.mp4' : 'draft_preview.mp4');

  const ffmpegArgs = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-r', String(fps),
    '-i', '-'
  ];

  if (audioArg && fs.existsSync(audioArg)) {
    ffmpegArgs.push('-i', audioArg, '-c:a', 'aac', '-b:a', '192k', '-shortest');
  }

  ffmpegArgs.push(
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-preset', 'medium',
    '-crf', '18',
    outArg
  );

  console.log(`Rendering ${totalFrames} frames (${totalSec}s @ ${fps}fps) -> ${outArg}`);
  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'inherit'] });

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: timeline.width, height: timeline.height, deviceScaleFactor: 1 });
  const htmlUrl = 'file:///' + path.join(__dirname, 'scenes.html').replace(/\\/g, '/');
  await page.goto(htmlUrl, { waitUntil: 'networkidle0' });
  await page.evaluate((tl) => window.setTimeline(tl), timeline);

  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    await page.evaluate((time) => window.renderAt(time), t);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ffmpeg.stdin.write(buf)) {
      await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
    }
    if (f % (fps * 10) === 0) {
      console.log(`Progress: ${Math.round((f / totalFrames) * 100)}% (${t.toFixed(1)}s / ${totalSec}s)`);
    }
  }

  ffmpeg.stdin.end();
  await browser.close();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`)));
  });
  console.log('Done:', outArg);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
