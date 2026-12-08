// Elevation building blocks for heightfield terrains (metres, deterministic from a seed). Each factory returns a
// pure function h(x, z) so recipes can be summed / masked; nothing here allocates per call.
import { fbm2, noise2, ridged2, warp2, hashStr } from "../core/rand";

export type HF = (x: number, z: number) => number;
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const smooth = sm;
const off = (seed: number, k: string) => { const h = hashStr(k + "|" + seed); return [(h & 0xffff) / 65.536, ((h >>> 16) & 0xffff) / 65.536] as const; };

/** gentle undulation (plains): +-amp around 0, wavelength ~sc */
export const plains = (seed: number, amp = 0.8, sc = 45): HF => { const [ox, oz] = off(seed, "pl"); return (x, z) => (fbm2(x / sc + ox, z / sc + oz, 4, seed) - 0.5) * 2 * amp; };
/** rolling hills: domain-warped fbm, rounded crests (not perfectly smooth: 5 octaves) */
export const rolling = (seed: number, amp = 6, sc = 60, warp = 0.7): HF => { const [ox, oz] = off(seed, "ro"); return (x, z) => (warp2(x / sc + ox, z / sc + oz, warp, 5, seed + 3) - 0.5) * 2 * amp; };
/** small hummocks / mounds (forest floor, meadow tussocks): 0.5-5 m features */
export const hummocks = (seed: number, amp = 0.35, sc = 4.5): HF => { const [ox, oz] = off(seed, "hu"); return (x, z) => { const v = noise2(x / sc + ox, z / sc + oz, seed + 9); return (v * v - 0.33) * amp * 2.2 + (noise2(x / (sc * 0.45) + oz, z / (sc * 0.45) + ox, seed + 10) - 0.5) * amp * 0.5; }; };
/** micro relief so no surface is CG-smooth (0.6-3 m wavelengths, few cm) */
export const micro = (seed: number, amp = 0.06): HF => { const [ox, oz] = off(seed, "mi"); return (x, z) => (fbm2(x / 2.6 + ox, z / 2.6 + oz, 3, seed + 21) - 0.5) * 2 * amp; };
/** ridged mountains: sharp crests, amp metres high, rising with distance from the centre beyond r0 */
export const mountains = (seed: number, amp = 40, sc = 140, r0 = 0, r1 = 1): HF => { const [ox, oz] = off(seed, "mo"); return (x, z) => {
  const k = r1 > r0 ? sm(r0, r1, Math.hypot(x, z)) : 1;
  if (k <= 0) return 0;
  const wx = (fbm2(x / (sc * 0.7) + oz, z / (sc * 0.7) + ox, 3, seed + 5) - 0.5) * 0.6;
  return k * amp * (0.65 * ridged2(x / sc + ox + wx, z / sc + oz - wx, 5, seed) + 0.35 * fbm2(x / (sc * 0.5) + ox, z / (sc * 0.5) + oz, 3, seed + 1));
}; };
/** a valley along an axis (yaw rad): flat floor of half-width fw, sides rising `rise` m over `run` m, wobbly edge */
export const valley = (seed: number, fw = 25, rise = 18, run = 60, yaw = 0): HF => { const [ox] = off(seed, "va"); const c = Math.cos(yaw), s = Math.sin(yaw); return (x, z) => {
  const u = x * c - z * s, v = x * s + z * c;
  const wob = (fbm2(u / 70 + ox, 0.5, 3, seed + 2) - 0.5) * fw * 0.8;
  const d = Math.abs(v + wob) - fw;
  return d <= 0 ? 0 : rise * Math.pow(sm(0, run, d), 1.3) * (0.75 + 0.5 * fbm2(u / 50 + ox, v / 50, 3, seed + 4));
}; };
/** asymmetric dunes: gentle windward slope, steep slip face; crest lines meander (wind from -x by default) */
export const dunes = (seed: number, amp = 3.5, lambda = 26, yaw = 0.35): HF => { const [ox, oz] = off(seed, "du"); const c = Math.cos(yaw), s = Math.sin(yaw); return (x, z) => {
  const u = x * c - z * s, v = x * s + z * c;
  const ph = u / lambda + (warp2(v / (lambda * 2.2) + ox, u / (lambda * 3) + oz, 0.8, 3, seed + 7) - 0.5) * 2.2;
  const f = ph - Math.floor(ph), prof = f < 0.78 ? sm(0, 0.78, f) : 1 - sm(0.78, 1, f);  // windward 78 %, slip 22 %
  const env = 0.45 + 0.75 * fbm2(u / (lambda * 3.3) + oz, v / (lambda * 2.1) + ox, 3, seed + 8);
  return amp * prof * env + (fbm2(x / 90 + ox, z / 90 + oz, 3, seed + 11) - 0.5) * amp * 1.4;
}; };
/** terraces: quantise another field into steps of `step` m with risers `riser` (0..1 of the step run, smaller = steeper) */
export const terrace = (f: HF, step = 2, riser = 0.25): HF => (x, z) => { const h = f(x, z) / step, k = Math.floor(h), t = h - k; return (k + sm(1 - riser, 1, t)) * step; };
/** escarpment: a steep break of height H across a meandering line (cliff faces in a heightfield) */
export const escarp = (seed: number, H = 8, w = 2.5, yaw = 0, at = 0, meander = 10): HF => { const [ox, oz] = off(seed, "es"); const c = Math.cos(yaw), s = Math.sin(yaw); return (x, z) => {
  const u = x * c - z * s, v = x * s + z * c;
  const line = at + (fbm2(u / 40 + ox, oz, 4, seed + 13) - 0.5) * meander * 2;
  const k0 = sm(-w, w, line - v), tiers = 3 + Math.floor(noise2(u / 30 + ox, oz, seed + 15) * 2.5), kt = k0 * tiers, fl = Math.floor(kt);
  const k = Math.min(1, (fl + sm(0.45, 1, kt - fl)) / tiers) * 0.8 + k0 * 0.2;   // ledged tiers (strata benches)
  const ledge = (noise2(u / 6 + ox, v / 3 + oz, seed + 14) - 0.5) * 0.6 * (1 - Math.abs(2 * k - 1));
  return H * k + ledge;
}; };
/** smooth radial blend: 1 inside r0, 0 beyond r1 */
export const disc = (r0: number, r1: number, cx = 0, cz = 0) => (x: number, z: number) => 1 - sm(r0, r1, Math.hypot(x - cx, z - cz));
export const sum = (...f: HF[]): HF => (x, z) => { let h = 0; for (const g of f) h += g(x, z); return h; };
