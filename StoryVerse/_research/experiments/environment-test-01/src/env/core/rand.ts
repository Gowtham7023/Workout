// Deterministic randomness and noise for the environment system. Everything an asset or location generates must be a
// pure function of its seed, so the same environment looks identical in every shot (continuity) and on every machine.

/** mulberry32: small, fast, good-quality seeded PRNG -> [0, 1) */
export const rng = (seed: number) => {
  let a = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export type Rng = () => number;
export const range = (r: Rng, a: number, b: number) => a + (b - a) * r();
export const pick = <T,>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length) % a.length];
export const chance = (r: Rng, p: number) => r() < p;
/** string -> 32-bit seed (FNV-1a) */
export const hashStr = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
};
export const seedOf = (...parts: (string | number)[]) => hashStr(parts.join("|"));

// ---------------- value noise (2D/3D), fbm, ridged, domain warp ----------------
const h2 = (x: number, y: number, s: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const h3 = (x: number, y: number, z: number, s: number) => h2(x + Math.imul(z, 1597334677), y ^ Math.imul(z, 3812015801), s);
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** smooth value noise in [0,1] */
export const noise2 = (x: number, y: number, seed = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = fade(x - xi), yf = fade(y - yi);
  return lerp(lerp(h2(xi, yi, seed), h2(xi + 1, yi, seed), xf), lerp(h2(xi, yi + 1, seed), h2(xi + 1, yi + 1, seed), xf), yf);
};
export const noise3 = (x: number, y: number, z: number, seed = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const c = (dx: number, dy: number, dz: number) => h3(xi + dx, yi + dy, zi + dz, seed);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
};
/** fractal sum in ~[0,1] */
export const fbm2 = (x: number, y: number, oct = 4, seed = 0, lac = 2.03, gain = 0.5) => {
  let a = 0.5, s = 0, n = 0, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f, seed + i * 131); n += a; a *= gain; f *= lac; }
  return s / n;
};
export const fbm3 = (x: number, y: number, z: number, oct = 4, seed = 0) => {
  let a = 0.5, s = 0, n = 0, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f, seed + i * 131); n += a; a *= 0.5; f *= 2.03; }
  return s / n;
};
/** ridged multifractal in [0,1] (sharp crests: mountains, rock strata) */
export const ridged2 = (x: number, y: number, oct = 5, seed = 0) => {
  let a = 0.5, s = 0, n = 0, f = 1;
  for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(noise2(x * f, y * f, seed + i * 71) * 2 - 1); s += a * v * v; n += a; a *= 0.5; f *= 2.1; }
  return s / n;
};
/** domain-warped fbm (natural, non-repeating blotches) */
export const warp2 = (x: number, y: number, k = 1, oct = 4, seed = 0) => {
  const qx = fbm2(x + 1.7, y + 9.2, 3, seed + 7), qy = fbm2(x + 8.3, y + 2.8, 3, seed + 13);
  return fbm2(x + k * (qx - 0.5) * 4, y + k * (qy - 0.5) * 4, oct, seed);
};

// ---------------- Poisson-disc sampling (natural, non-grid scatter) ----------------
/** Bridson Poisson-disc in a rectangle; `accept(x,z)` can reject (density masks); deterministic for a seed */
export const poisson = (w: number, d: number, minDist: number, seed: number, accept?: (x: number, z: number) => boolean, maxPts = 20000) => {
  const r = rng(seed), cell = minDist / Math.SQRT2, gw = Math.ceil(w / cell), gd = Math.ceil(d / cell);
  const grid = new Int32Array(gw * gd).fill(-1), pts: [number, number][] = [], active: number[] = [];
  const add = (x: number, z: number) => { pts.push([x, z]); active.push(pts.length - 1); grid[Math.floor(z / cell) * gw + Math.floor(x / cell)] = pts.length - 1; };
  add(r() * w, r() * d);
  while (active.length && pts.length < maxPts) {
    const ai = Math.floor(r() * active.length), [px, pz] = pts[active[ai]];
    let ok = false;
    for (let k = 0; k < 24; k++) {
      const a = r() * Math.PI * 2, rr = minDist * (1 + r());
      const x = px + Math.cos(a) * rr, z = pz + Math.sin(a) * rr;
      if (x < 0 || z < 0 || x >= w || z >= d) continue;
      const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
      let clear = true;
      for (let j = Math.max(0, gz - 2); j <= Math.min(gd - 1, gz + 2) && clear; j++)
        for (let i = Math.max(0, gx - 2); i <= Math.min(gw - 1, gx + 2); i++) {
          const q = grid[j * gw + i];
          if (q >= 0 && (pts[q][0] - x) ** 2 + (pts[q][1] - z) ** 2 < minDist * minDist) { clear = false; break; }
        }
      if (clear) { add(x, z); ok = true; break; }
    }
    if (!ok) active.splice(ai, 1);
  }
  return accept ? pts.filter(([x, z]) => accept(x, z)) : pts;
};
