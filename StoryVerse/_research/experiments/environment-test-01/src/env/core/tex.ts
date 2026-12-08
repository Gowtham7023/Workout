// Procedural texture toolkit: hand-painted-looking, ORIGINAL surface textures generated on canvases at load time
// (albedo + a height field that becomes a tangent-space normal map). Textures are authored in METRES: each painter
// fills one tile of `tile` metres, geometry UVs are in metres, the material sets repeat = 1 / tile, so every surface in
// every asset has the same texel scale (no stretched bricks, no giant planks).
// Headless (node validators): no document -> painters are skipped and materials fall back to flat colours.
import * as THREE from "three";
import { rng, Rng, fbm2, noise2, warp2 } from "./rand";

export const HEADLESS = () => typeof document === "undefined" || !!(globalThis as { __ENV_HEADLESS?: boolean }).__ENV_HEADLESS;

export type Painter = (P: PaintCtx) => void;
export type PaintCtx = {
  g: CanvasRenderingContext2D;   // albedo (sRGB)
  h: CanvasRenderingContext2D;   // height (grey: black = low, white = high); start mid-grey
  W: number; H: number;          // canvas size in px
  ppm: number;                   // pixels per metre (W / tile)
  r: Rng;
  seed: number;
};

const texCache = new Map<string, { map: THREE.CanvasTexture; normal: THREE.CanvasTexture | null; rough?: number }>();
export const texStats = () => ({ count: texCache.size, mpx: [...texCache.values()].reduce((s, t) => s + (t.map.image.width * t.map.image.height * (t.normal ? 2 : 1)) / 1e6, 0) });

/** paint (cached by key) -> { map, normal } with repeat = 1/tile (UVs in metres) */
export const paintTex = (key: string, size: number, tile: number, painter: Painter, seed = 1, normalK = 2.5, aspect = 1) => {
  let t = texCache.get(key);
  if (!t) {
    const W = size, H = Math.round(size * aspect);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const hv = document.createElement("canvas"); hv.width = W; hv.height = H;
    const g = cv.getContext("2d")!, h = hv.getContext("2d", { willReadFrequently: true })!;
    h.fillStyle = "#808080"; h.fillRect(0, 0, W, H);
    painter({ g, h, W, H, ppm: W / tile, r: rng(seed), seed });
    calibrate(g, W, H);
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1 / tile, 1 / (tile * aspect));
    const normal = normalK > 0 ? normalFromHeight(h, W, H, normalK) : null;
    if (normal) { normal.repeat.copy(map.repeat); }
    t = { map, normal };
    texCache.set(key, t);
  }
  return t;
};

/** P3 albedo calibration (ENVIRONMENT_VISUAL_STANDARD.md): the P3 sun multiplies albedo by ~1.5, so painted colours
 *  are pulled toward their luminance (saturation x0.74) and slightly down (x0.94); the reference analysis measured scene saturation 0.40-0.60 to land in the reference value range */
export const CALIB = { sat: 0.74, val: 0.94 };
const calibrate = (g: CanvasRenderingContext2D, W: number, H: number) => {
  const im = g.getImageData(0, 0, W, H), d = im.data, s = CALIB.sat, v = CALIB.val;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    d[i] = (y + (d[i] - y) * s) * v; d[i + 1] = (y + (d[i + 1] - y) * s) * v; d[i + 2] = (y + (d[i + 2] - y) * s) * v;
  }
  g.putImageData(im, 0, 0);
};
/** Sobel normal map from the height canvas (tangent space, +y = up in texture; wraps at edges so tiles stay seamless) */
const normalFromHeight = (h: CanvasRenderingContext2D, W: number, H: number, k: number) => {
  const src = h.getImageData(0, 0, W, H).data, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!, out = g.createImageData(W, H), d = out.data;
  const at = (x: number, y: number) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * k, ny = dy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * W + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
  return t;
};

// ---------------- colour helpers ----------------
const _c = new THREE.Color(), _hsl = { h: 0, s: 0, l: 0 };
/** jitter a css colour in HSL: lightness x(1±dl), hue ±dh deg, saturation x(1±ds) */
export const jit = (r: Rng, hex: string, dl = 0.08, dh = 4, ds = 0.12) => {
  _c.set(hex).getHSL(_hsl);
  const k = (a: number) => 1 + (r() * 2 - 1) * a;
  _c.setHSL((_hsl.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1, Math.min(1, _hsl.s * k(ds)), Math.min(0.97, Math.max(0.02, _hsl.l * k(dl))));
  return "#" + _c.getHexString();
};
export const shade = (hex: string, k: number) => { _c.set(hex); _c.r *= k; _c.g *= k; _c.b *= k; return "#" + _c.getHexString(); };
export const mixHex = (a: string, b: string, t: number) => "#" + _c.set(a).lerp(new THREE.Color(b), t).getHexString();
export const rgba = (hex: string, a: number) => { _c.set(hex); return `rgba(${Math.round(_c.r * 255)},${Math.round(_c.g * 255)},${Math.round(_c.b * 255)},${a})`; };

// ---------------- painting primitives ----------------
/** low-frequency mottling: a small fbm canvas scaled up (fast); tile-seamless by sampling noise on a torus */
export const mottle = (P: PaintCtx, cells: number, dark: string, light: string, amount: number, seed = 0, warp = 0.6) => {
  const n = Math.max(8, Math.round(cells)), cv = document.createElement("canvas"); cv.width = cv.height = n;
  const g = cv.getContext("2d")!, im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x / n) * Math.PI * 2, b = (y / n) * Math.PI * 2, R = n / 6;      // torus mapping = seamless
    const v = warp2(Math.cos(a) * R / 2 + Math.sin(b) * 0.37 * R, Math.sin(a) * R / 2 + Math.cos(b) * 0.29 * R, warp, 4, seed);
    const i = (y * n + x) * 4, t = Math.min(1, Math.max(0, (v - 0.5) * 2.6 + 0.5));
    _c.set(dark).lerp(new THREE.Color(light), t);
    im.data[i] = _c.r * 255; im.data[i + 1] = _c.g * 255; im.data[i + 2] = _c.b * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // tile 3x3 into a helper canvas (no alpha), then draw the centre tile once, so bilinear filtering wraps seamlessly
  const big = document.createElement("canvas"); big.width = big.height = n * 3;
  const bg = big.getContext("2d")!; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bg.drawImage(cv, i * n, j * n);
  P.g.save(); P.g.globalAlpha = amount; P.g.imageSmoothingEnabled = true; P.g.imageSmoothingQuality = "high";
  P.g.drawImage(big, n, n, n, n, 0, 0, P.W, P.H);
  P.g.restore();
};
/** per-pixel fine grain (speckle) on albedo and optionally height */
export const speckle = (P: PaintCtx, amount: number, hAmount = 0, scale = 1) => {
  const { W, H } = P, im = P.g.getImageData(0, 0, W, H), d = im.data;
  const hm = hAmount > 0 ? P.h.getImageData(0, 0, W, H) : null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = noise2(x / scale, y / scale, P.seed) - 0.5, i = (y * W + x) * 4;
    const k = 1 + n * amount; d[i] = Math.min(255, d[i] * k); d[i + 1] = Math.min(255, d[i + 1] * k); d[i + 2] = Math.min(255, d[i + 2] * k);
    if (hm) { const v = hm.data[i] + n * hAmount * 255; hm.data[i] = hm.data[i + 1] = hm.data[i + 2] = Math.max(0, Math.min(255, v)); }
  }
  P.g.putImageData(im, 0, 0); if (hm) P.h.putImageData(hm, 0, 0);
};
/** draw a closed polygon on albedo (+ optional height grey) with wrap-around copies so tiles stay seamless */
export const poly = (P: PaintCtx, pts: [number, number][], fill: string | null, hFill?: string, stroke?: string, lw = 0) => {
  for (const ox of [-P.W, 0, P.W]) for (const oy of [-P.H, 0, P.H]) {
    const minx = Math.min(...pts.map((p) => p[0])) + ox, maxx = Math.max(...pts.map((p) => p[0])) + ox;
    const miny = Math.min(...pts.map((p) => p[1])) + oy, maxy = Math.max(...pts.map((p) => p[1])) + oy;
    if (maxx < 0 || minx > P.W || maxy < 0 || miny > P.H) continue;
    for (const [c, col, s] of [[P.g, fill, stroke], [P.h, hFill, null]] as [CanvasRenderingContext2D, string | null | undefined, string | null | undefined][]) {
      if (!col && !s) continue;
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy))); c.closePath();
      if (col) { c.fillStyle = col; c.fill(); }
      if (s && lw) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); }
    }
  }
};
/** rounded rectangle polygon (jittered corners = hand-cut look) */
export const rrect = (r: Rng, x: number, y: number, w: number, h: number, rad: number, jitter = 0): [number, number][] => {
  const pts: [number, number][] = [], j = () => (r() * 2 - 1) * jitter;
  const c = [[x + w - rad, y + rad, -Math.PI / 2], [x + w - rad, y + h - rad, 0], [x + rad, y + h - rad, Math.PI / 2], [x + rad, y + rad, Math.PI]] as const;
  for (const [cx, cy, a0] of c) for (let k = 0; k <= 3; k++) { const a = a0 + (k / 3) * (Math.PI / 2); pts.push([cx + Math.cos(a) * rad + j(), cy + Math.sin(a) * rad + j()]); }
  return pts;
};
/** irregular blob polygon (stones, pebbles, leaves) */
export const blob = (r: Rng, cx: number, cy: number, rx: number, ry: number, n = 10, irr = 0.25, rot = 0): [number, number][] => {
  const pts: [number, number][] = [], ph = r() * 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = 1 + irr * (noise2(Math.cos(a) * 1.3 + ph, Math.sin(a) * 1.3, 7) * 2 - 1);
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
};
/** soft-edged height bevel inside a polygon: paints the poly white with a dark rim so the normal map rounds its edges */
export const bevelH = (P: PaintCtx, pts: [number, number][], hi = 235, blurPx = 3) => {
  P.h.save(); P.h.filter = `blur(${blurPx}px)`;
  poly(P, pts, null, `rgb(${hi},${hi},${hi})`);
  P.h.restore();
};
/** wrapped stroke line on albedo (and height) */
export const line = (P: PaintCtx, pts: [number, number][], col: string, w: number, hCol?: string, hw?: number) => {
  for (const ox of [-P.W, 0, P.W]) for (const oy of [-P.H, 0, P.H]) {
    for (const [c, cc, ww] of [[P.g, col, w], [P.h, hCol, hw ?? w]] as [CanvasRenderingContext2D, string | undefined, number][]) {
      if (!cc) continue;
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy)));
      c.strokeStyle = cc; c.lineWidth = ww; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
    }
  }
};
export const fillAll = (P: PaintCtx, col: string, hGrey?: number) => {
  P.g.fillStyle = col; P.g.fillRect(0, 0, P.W, P.H);
  if (hGrey !== undefined) { P.h.fillStyle = `rgb(${hGrey},${hGrey},${hGrey})`; P.h.fillRect(0, 0, P.W, P.H); }
};
/** wobbly line through a segment (natural cracks, grain) */
export const wobble = (r: Rng, x0: number, y0: number, x1: number, y1: number, n: number, amp: number): [number, number][] => {
  const pts: [number, number][] = [], ph = r() * 100, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
  for (let i = 0; i <= n; i++) { const t = i / n, o = (fbm2(t * 3 + ph, ph, 3) - 0.5) * 2 * amp; pts.push([x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o]); }
  return pts;
};
