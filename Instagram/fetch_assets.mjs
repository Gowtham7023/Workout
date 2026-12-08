import fs from 'node:fs';
import path from 'node:path';

async function searchCommonsImage(query) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6' +
    `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|size&format=json`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'InstagramQuoteStudio/1.0' },
  });
  if (!res.ok) throw new Error(`Search failed: HTTP ${res.status}`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  const match = pages.find((p) => {
    const info = p.imageinfo?.[0];
    return (
      info &&
      (info.mime === 'image/jpeg' || info.mime === 'image/png') &&
      (info.width || 0) >= 500
    );
  });
  return match?.imageinfo?.[0]?.url || null;
}

async function main() {
  const [, , query, outPath] = process.argv;
  if (!query || !outPath) {
    console.log('Usage: node fetch_assets.mjs "<search query>" assets/<filename>.jpg');
    process.exit(1);
  }
  const imgUrl = await searchCommonsImage(query);
  if (!imgUrl) {
    console.error(`No suitable image found for "${query}"`);
    process.exit(2);
  }
  const res = await fetch(imgUrl, {
    headers: { 'User-Agent': 'InstagramQuoteStudio/1.0' },
  });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(await res.arrayBuffer()));
  console.log(`Saved ${outPath} from ${imgUrl}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
