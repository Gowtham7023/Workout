const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const puppeteer = require('puppeteer-core');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function main() {
  const timeline = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
  const previewDir = path.join(__dirname, 'preview_frames');
  fs.mkdirSync(previewDir, { recursive: true });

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

  for (let i = 0; i < timeline.scenes.length; i++) {
    const s = timeline.scenes[i];
    const midT = s.start + Math.min(8, (s.end - s.start) * 0.7);
    await page.evaluate((time) => window.renderAt(time), midT);
    const out = path.join(previewDir, `scene_${i + 1}_${s.id}.png`);
    await page.screenshot({ path: out, type: 'png' });
  }
  await browser.close();

  // Build 4x2 contact sheet using ffmpeg
  const sheetPath = path.join(__dirname, 'preview_sheet.png');
  const res = spawnSync('ffmpeg', [
    '-y',
    '-pattern_type', 'sequence',
    '-i', path.join(previewDir, 'scene_%d_*.png'),
    '-filter_complex', 'concat=n=8:v=1:a=0,scale=640:360,tile=4x2',
    sheetPath
  ], { stdio: 'inherit' });

  // Also build a fast 24-second highlight preview mp4 (3s per scene) if needed
  console.log('Preview frames saved in:', previewDir);
}

main().catch(err => { console.error(err); process.exit(1); });
