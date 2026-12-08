import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { renderHtml } = require('./templates.js');

const WORKDIR = path.resolve('.');
const QUOTES_PATH = path.join(WORKDIR, 'quotes.json');
const OUTPUT_DIR = path.join(WORKDIR, 'posts');
const TEMP_HTML = path.join(WORKDIR, '.render_tmp.html');

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Chrome or Edge executable.');
}

function resolveImageUrl(relPath) {
  if (!relPath) return '';
  if (/^(https?:|data:|file:)/i.test(relPath)) return relPath;
  const abs = path.isAbsolute(relPath) ? relPath : path.join(WORKDIR, relPath);
  return fs.existsSync(abs) ? pathToFileURL(abs).href : '';
}

function main() {
  const browser = findBrowser();
  const quotes = JSON.parse(fs.readFileSync(QUOTES_PATH, 'utf8'));
  const idArgIdx = process.argv.indexOf('--id');
  const targetId = idArgIdx !== -1 ? process.argv[idArgIdx + 1] : null;
  const items = targetId ? quotes.filter((q) => q.id === targetId) : quotes;
  if (targetId && items.length === 0) {
    throw new Error(`Quote id "${targetId}" not found in quotes.json`);
  }
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(path.join(WORKDIR, 'assets'), { recursive: true });

  const captions = [];
  for (const item of items) {
    const resolved = {
      ...item,
      imageSrc: resolveImageUrl(item.image),
      topImageSrc: resolveImageUrl(item.topImage),
      bottomImageSrc: resolveImageUrl(item.bottomImage),
    };
    const html = renderHtml(resolved);
    fs.writeFileSync(TEMP_HTML, html, 'utf8');
    const outFile = path.join(OUTPUT_DIR, `${item.id}.png`);
    execFileSync(
      browser,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--window-size=1080,1440',
        `--screenshot=${outFile}`,
        pathToFileURL(TEMP_HTML).href,
      ],
      { stdio: 'pipe' }
    );
    captions.push(`=== ${item.id}.png (${item.topic || 'General'}) ===\n${item.caption || item.quote}\n`);
    console.log(`Generated ${outFile}`);
  }

  if (fs.existsSync(TEMP_HTML)) fs.unlinkSync(TEMP_HTML);
  const captionsFile = path.join(OUTPUT_DIR, 'captions.txt');
  fs.writeFileSync(captionsFile, captions.join('\n'), 'utf8');
  console.log(`Saved captions to ${captionsFile}`);
}

main();
