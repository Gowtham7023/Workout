import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const WORKDIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const ENV_PATH = path.join(WORKDIR, '.env');
const QUOTES_PATH = path.join(WORKDIR, 'quotes.json');
const POSTED_PATH = path.join(WORKDIR, 'posted.json');
const POSTS_DIR = path.join(WORKDIR, 'posts');
const GRAPH_BASE = 'https://graph.facebook.com/v21.0';

function loadDotEnv() {
  if (!fs.existsSync(ENV_PATH)) return;
  for (const raw of fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

function loadJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function toHighQualityJpeg(pngPath) {
  const jpgPath = pngPath.replace(/\.png$/i, '.jpg');
  try {
    execFileSync(
      'python',
      [
        '-c',
        'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], "JPEG", quality=94, optimize=True)',
        pngPath,
        jpgPath,
      ],
      { stdio: 'pipe' }
    );
    if (fs.existsSync(jpgPath)) return jpgPath;
  } catch {
    // Fallback to PNG if Pillow is unavailable
  }
  return pngPath;
}

async function uploadToImgbb(filePath) {
  const apiKey = process.env.IMGBB_API_KEY;
  if (!apiKey) return null;
  const uploadPath = /\.png$/i.test(filePath) ? toHighQualityJpeg(filePath) : filePath;
  const b64 = fs.readFileSync(uploadPath).toString('base64');
  const form = new URLSearchParams();
  form.set('key', apiKey);
  form.set('image', b64);
  form.set('name', path.basename(uploadPath, path.extname(uploadPath)));
  const res = await fetch('https://api.imgbb.com/1/upload', {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!data?.success || !data?.data?.url) {
    throw new Error(`ImgBB upload failed: ${JSON.stringify(data)}`);
  }
  return data.data.url;
}

async function graphRequest(endpoint, params, method = 'GET') {
  const url = new URL(`${GRAPH_BASE}${endpoint}`);
  const opts = { method };
  if (method === 'GET') {
    for (const [k, v] of Object.entries(params)) {
      if (v != null) url.searchParams.set(k, String(v));
    }
  } else {
    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v != null) body.set(k, String(v));
    }
    opts.body = body;
  }
  const res = await fetch(url, opts);
  const data = await res.json();
  if (!res.ok || data.error) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    const code = data?.error?.code || res.status;
    throw new Error(`Meta Graph API error (${code}): ${msg}`);
  }
  return data;
}

async function resolveTargets(userOrPageToken) {
  // Works for both User Access Token (/me/accounts) and Page Access Token (/me)
  try {
    const accounts = await graphRequest('/me/accounts', {
      fields: 'id,name,access_token,instagram_business_account{id,username}',
      access_token: userOrPageToken,
    });
    if (Array.isArray(accounts.data) && accounts.data.length > 0) {
      const target =
        accounts.data.find((p) => /unvoxia/i.test(p.name || '') || /unvoxia/i.test(p.instagram_business_account?.username || '')) ||
        accounts.data[0];
      return {
        allPages: accounts.data.map((p) => ({
          pageId: p.id,
          pageName: p.name,
          igId: p.instagram_business_account?.id || null,
          igUsername: p.instagram_business_account?.username || null,
        })),
        pageId: target.id,
        pageName: target.name,
        pageAccessToken: target.access_token || userOrPageToken,
        igId: target.instagram_business_account?.id || null,
        igUsername: target.instagram_business_account?.username || null,
      };
    }
  } catch {
    // Fallback below if token is already a Page token or IG token
  }

  const me = await graphRequest('/me', {
    fields: 'id,name,instagram_business_account{id,username}',
    access_token: userOrPageToken,
  });
  return {
    allPages: [
      {
        pageId: me.id,
        pageName: me.name,
        igId: me.instagram_business_account?.id || null,
        igUsername: me.instagram_business_account?.username || null,
      },
    ],
    pageId: me.id,
    pageName: me.name,
    pageAccessToken: userOrPageToken,
    igId: me.instagram_business_account?.id || null,
    igUsername: me.instagram_business_account?.username || null,
  };
}

async function waitForIgContainer(creationId, token) {
  for (let i = 0; i < 10; i++) {
    const status = await graphRequest(`/${creationId}`, {
      fields: 'status_code',
      access_token: token,
    });
    if (!status.status_code || status.status_code === 'FINISHED') return;
    if (status.status_code === 'ERROR') {
      throw new Error(`Instagram media container failed: ${JSON.stringify(status)}`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

async function uploadFbPhotoBinary(pageId, filePath, token, { published = true, message = '' } = {}) {
  const uploadPath = /\.png$/i.test(filePath) ? toHighQualityJpeg(filePath) : filePath;
  const mime = /\.png$/i.test(uploadPath) ? 'image/png' : 'image/jpeg';
  const form = new FormData();
  form.append('source', new Blob([fs.readFileSync(uploadPath)], { type: mime }), path.basename(uploadPath));
  form.append('published', published ? 'true' : 'false');
  if (message) form.append('message', message);
  form.append('access_token', token);
  const res = await fetch(`${GRAPH_BASE}/${pageId}/photos`, { method: 'POST', body: form });
  const data = await res.json();
  if (!res.ok || data.error) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    const code = data?.error?.code || res.status;
    throw new Error(`Meta Graph API error (${code}): ${msg}`);
  }
  return data;
}

async function publishDirect(id) {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) throw new Error('META_ACCESS_TOKEN is missing in .env or environment.');

  const quotes = loadJson(QUOTES_PATH, []);
  const item = quotes.find((q) => q.id === id);
  if (!item) throw new Error(`Quote id "${id}" not found in quotes.json`);

  const alreadyPosted = loadJson(POSTED_PATH, []);
  if (alreadyPosted.includes(id)) {
    throw new Error(`Quote id "${id}" has already been posted (in posted.json). Refusing to post duplicate.`);
  }

  const pngPath = path.join(POSTS_DIR, `${id}.png`);
  if (!fs.existsSync(pngPath)) throw new Error(`Rendered PNG not found: ${pngPath}`);

  const publicUrl = await uploadToImgbb(pngPath);
  if (!publicUrl) throw new Error('IMGBB_API_KEY is missing in .env or environment.');

  const targets = await resolveTargets(token);
  if (!targets.igId) {
    throw new Error(`No Instagram Business Account linked to page "${targets.pageName}" (${targets.pageId}).`);
  }

  const caption = item.caption || item.quote;

  // 1. Publish to Instagram Business Account (with Meta CDN fallback if ImgBB blocks Meta's crawler)
  let container;
  let igImageUrl = publicUrl;
  let draftPhotoId = null;
  let igPublished;
  try {
    try {
      container = await graphRequest(
        `/${targets.igId}/media`,
        {
          image_url: igImageUrl,
          caption,
          access_token: targets.pageAccessToken,
        },
        'POST'
      );
    } catch (err) {
      if (!/9004|Only photo or video|could not be fetched/i.test(err.message)) {
        throw err;
      }
      const draft = await uploadFbPhotoBinary(targets.pageId, pngPath, targets.pageAccessToken, {
        published: false,
      });
      draftPhotoId = draft.id;
      const photoInfo = await graphRequest(`/${draftPhotoId}`, {
        fields: 'images',
        access_token: targets.pageAccessToken,
      });
      const cdnUrl = photoInfo?.images?.[0]?.source;
      if (!cdnUrl) throw err;
      igImageUrl = cdnUrl;
      container = await graphRequest(
        `/${targets.igId}/media`,
        {
          image_url: igImageUrl,
          caption,
          access_token: targets.pageAccessToken,
        },
        'POST'
      );
    }

    await waitForIgContainer(container.id, targets.pageAccessToken);
    igPublished = await graphRequest(
      `/${targets.igId}/media_publish`,
      {
        creation_id: container.id,
        access_token: targets.pageAccessToken,
      },
      'POST'
    );
  } finally {
    if (draftPhotoId) {
      await graphRequest(`/${draftPhotoId}`, { access_token: targets.pageAccessToken }, 'DELETE').catch(() => {});
    }
  }

  // 2. Publish to Facebook Page (fall back to direct binary upload if remote URL fails)
  let fbPublished;
  if (draftPhotoId) {
    fbPublished = await uploadFbPhotoBinary(targets.pageId, pngPath, targets.pageAccessToken, {
      published: true,
      message: caption,
    });
  } else {
    try {
      fbPublished = await graphRequest(
        `/${targets.pageId}/photos`,
        {
          url: publicUrl,
          message: caption,
          access_token: targets.pageAccessToken,
        },
        'POST'
      );
    } catch {
      fbPublished = await uploadFbPhotoBinary(targets.pageId, pngPath, targets.pageAccessToken, {
        published: true,
        message: caption,
      });
    }
  }

  // 3. Mark as posted
  const posted = loadJson(POSTED_PATH, []);
  if (!posted.includes(id)) {
    posted.push(id);
    fs.writeFileSync(POSTED_PATH, JSON.stringify(posted, null, 2) + '\n', 'utf8');
  }

  return {
    status: 'published',
    id,
    publicUrl,
    igUsername: targets.igUsername,
    igMediaId: igPublished.id,
    fbPageName: targets.pageName,
    fbPostId: fbPublished.post_id || fbPublished.id,
  };
}

async function main() {
  loadDotEnv();
  const args = process.argv.slice(2);
  const quotes = loadJson(QUOTES_PATH, []);
  const posted = loadJson(POSTED_PATH, []);

  if (args[0] === '--check-api') {
    const imgbbReady = Boolean(process.env.IMGBB_API_KEY);
    const metaPresent = Boolean(process.env.META_ACCESS_TOKEN);
    let metaStatus = { valid: false };
    if (metaPresent) {
      try {
        const t = await resolveTargets(process.env.META_ACCESS_TOKEN);
        metaStatus = {
          valid: true,
          selectedPage: t.pageName,
          pageId: t.pageId,
          igUsername: t.igUsername,
          igId: t.igId,
          allPages: t.allPages,
        };
      } catch (err) {
        metaStatus = { valid: false, error: err.message };
      }
    }
    console.log(JSON.stringify({ imgbbReady, metaPresent, metaStatus }, null, 2));
    return;
  }

  if (args[0] === '--history') {
    const used = quotes.map((q) => ({
      id: q.id,
      topic: q.topic,
      style: q.style,
      attribution: q.attribution,
      quote: q.quote,
      posted: posted.includes(q.id),
    }));
    console.log(JSON.stringify({ totalPosted: posted.length, history: used }, null, 2));
    return;
  }

  if (args[0] === '--mark-posted' && args[1]) {
    const id = args[1];
    if (!posted.includes(id)) {
      posted.push(id);
      fs.writeFileSync(POSTED_PATH, JSON.stringify(posted, null, 2) + '\n', 'utf8');
    }
    console.log(JSON.stringify({ status: 'marked_posted', id, totalPosted: posted.length }));
    return;
  }

  if (args[0] === '--publish' && args[1]) {
    const result = await publishDirect(args[1]);
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (args[0] === '--upload-id' && args[1]) {
    const id = args[1];
    const item = quotes.find((q) => q.id === id);
    if (!item) throw new Error(`Quote id "${id}" not found in quotes.json`);
    const pngPath = path.join(POSTS_DIR, `${id}.png`);
    if (!fs.existsSync(pngPath)) throw new Error(`Rendered PNG not found: ${pngPath}`);
    const publicUrl = await uploadToImgbb(pngPath);
    console.log(
      JSON.stringify(
        {
          status: publicUrl ? 'uploaded' : 'missing_imgbb_key',
          id,
          pngPath,
          publicUrl,
          caption: item.caption || item.quote,
        },
        null,
        2
      )
    );
    return;
  }

  const next = quotes.find((q) => !posted.includes(q.id));
  if (!next) {
    console.log(JSON.stringify({ status: 'generate_new_required', totalPosted: posted.length }));
    return;
  }

  const pngPath = path.join(POSTS_DIR, `${next.id}.png`);
  const exists = fs.existsSync(pngPath);
  let publicUrl = null;
  if (exists && args.includes('--upload')) {
    publicUrl = await uploadToImgbb(pngPath);
  }

  console.log(
    JSON.stringify(
      {
        status: 'ready',
        id: next.id,
        topic: next.topic,
        pngPath,
        pngExists: exists,
        publicUrl,
        caption: next.caption || next.quote,
        remainingAfterThis: quotes.filter((q) => !posted.includes(q.id) && q.id !== next.id).length,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
