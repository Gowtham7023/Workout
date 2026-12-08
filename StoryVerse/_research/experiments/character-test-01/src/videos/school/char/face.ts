// StoryVerse facial expression system (Phase 9). Every expression is a point in one continuous parameter space, so
// transitions are plain interpolation (no pops), and blinks / eye darts / talking layer on top.
export type Face = {
  open: number;      // eye opening 0 (closed) .. 1 (normal) .. 1.35 (wide)
  smile: number;     // lower-lid lift / happy-arc eyes 0..1 (cheeks pushed up)
  pupil: number;     // pupil size multiplier
  lookX: number; lookY: number; // -1..1 within the eye
  browIn: number; browOut: number; // brow heights (+ = up), in eye heights
  browCurl: number;  // brow curvature (+ = arched, - = flat/angry knot)
  mW: number;        // mouth width multiplier
  mOpen: number;     // 0 closed .. 1 wide open
  mCurve: number;    // -1 frown .. +1 smile
  mSkew: number;     // -1..1 lopsided
  teeth: number;     // 0..1 visible teeth band (clenched when mOpen ~ 0)
  tongue: number;    // 0..1
  blush: number;     // 0..1
  sweat: number;     // 0..1 sweat drop
  tear: number;      // 0..1
};
export const NEUTRAL: Face = { open: 1, smile: 0, pupil: 1, lookX: 0, lookY: 0, browIn: 0, browOut: 0, browCurl: 0.1, mW: 1, mOpen: 0, mCurve: 0.05,
  mSkew: 0, teeth: 0, tongue: 0, blush: 0, sweat: 0, tear: 0 };
const F = (p: Partial<Face>): Face => ({ ...NEUTRAL, ...p });

export type ExprName = "neutral" | "happy" | "sad" | "angry" | "surprised" | "worried" | "confused" | "thinking" | "determined"
  | "shocked" | "embarrassed" | "excited" | "smirk" | "laugh" | "pained" | "stern" | "relieved" | "bored";

export const EXPR: Record<ExprName, Face> = {
  neutral: NEUTRAL,
  happy: F({ smile: 0.65, open: 0.9, browIn: 0.25, browOut: 0.15, mW: 1.25, mCurve: 0.85, mOpen: 0.35, teeth: 0.75 }),
  sad: F({ open: 0.75, lookY: 0.35, browIn: 0.55, browOut: -0.35, browCurl: -0.1, mW: 0.85, mCurve: -0.7, mOpen: 0.05, tear: 0.0 }),
  angry: F({ open: 0.8, pupil: 0.85, browIn: -0.55, browOut: 0.25, browCurl: -0.35, mW: 1.1, mCurve: -0.45, mOpen: 0.18, teeth: 1 }),
  surprised: F({ open: 1.3, pupil: 0.8, browIn: 0.7, browOut: 0.6, browCurl: 0.35, mW: 0.7, mOpen: 0.55, mCurve: 0 }),
  worried: F({ open: 0.95, pupil: 0.9, lookX: -0.2, browIn: 0.55, browOut: -0.2, browCurl: -0.05, mW: 0.85, mCurve: -0.3, mSkew: 0.4, sweat: 0.8 }),
  confused: F({ open: 0.9, lookX: 0.3, lookY: -0.3, browIn: 0.1, browOut: 0.0, browCurl: 0.2, mW: 0.8, mCurve: -0.15, mSkew: 0.8 }),
  thinking: F({ open: 0.8, lookX: 0.45, lookY: -0.6, browIn: 0.25, browOut: -0.05, mW: 0.7, mCurve: -0.05, mSkew: -0.6 }),
  determined: F({ open: 0.85, pupil: 0.95, browIn: -0.4, browOut: 0.05, browCurl: -0.2, mW: 1.0, mCurve: 0.15, mSkew: -0.35 }),
  shocked: F({ open: 1.35, pupil: 0.55, browIn: 0.85, browOut: 0.75, browCurl: 0.45, mW: 0.95, mOpen: 1.0, mCurve: -0.1, tongue: 0.4 }),
  embarrassed: F({ open: 0.7, smile: 0.25, lookX: -0.5, lookY: 0.3, browIn: 0.4, browOut: -0.1, mW: 0.8, mCurve: 0.25, mSkew: 0.5, blush: 1, sweat: 0.5 }),
  excited: F({ open: 1.2, pupil: 1.15, smile: 0.3, browIn: 0.6, browOut: 0.5, browCurl: 0.3, mW: 1.35, mOpen: 0.85, mCurve: 0.9, teeth: 0.8, tongue: 0.5 }),
  smirk: F({ open: 0.8, smile: 0.2, browIn: -0.05, browOut: 0.25, mW: 0.95, mCurve: 0.45, mSkew: 0.9 }),
  laugh: F({ open: 0.1, smile: 1, browIn: 0.35, browOut: 0.2, mW: 1.4, mOpen: 1.0, mCurve: 1, teeth: 0.8, tongue: 0.7 }),
  pained: F({ open: 0.25, smile: 0.4, browIn: 0.5, browOut: -0.4, browCurl: -0.2, mW: 1.25, mOpen: 0.3, mCurve: -0.4, teeth: 1, sweat: 0.7 }),
  stern: F({ open: 0.7, browIn: -0.35, browOut: 0.1, browCurl: -0.15, mW: 0.85, mCurve: -0.3 }),
  relieved: F({ open: 0.45, smile: 0.6, browIn: 0.45, browOut: -0.1, mW: 1.15, mCurve: 0.6, mOpen: 0.1 }),
  bored: F({ open: 0.5, lookX: 0.3, browIn: 0, browOut: -0.15, mW: 0.75, mCurve: -0.15, mSkew: 0.3 }),
};
export const EXPR_NAMES = Object.keys(EXPR) as ExprName[];

export const mixFace = (a: Face, b: Face, t: number): Face => {
  const o = { ...a } as Record<keyof Face, number>;
  for (const k of Object.keys(a) as (keyof Face)[]) o[k] = a[k] + (b[k] - a[k]) * t;
  return o as Face;
};
const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

/** expression timeline: [startTime, expr] keys, each transition eased over `dur` seconds (anticipation-free cross blend) */
export const faceAt = (keys: [number, ExprName][], t: number, dur = 0.07): Face => { // ~2-frame swap (reference faces swap on ones)
  let cur = EXPR[keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    const [t0, e] = keys[i];
    if (t < t0) break;
    cur = mixFace(cur, EXPR[e], smooth((t - t0) / dur));
  }
  return cur;
};

/** deterministic hash noise */
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** blink 0..1 (1 = shut): 2-frame close, 1 shut, 2 open; gaps 1.6-4.2 s seeded per character; forced around `swaps` */
export const blinkAt = (t: number, seed: number, fps = 30, swaps: number[] = []) => {
  const f = Math.round(t * fps), SH = [0.55, 1, 1, 0.55];
  for (const ts of swaps) { const k = f - Math.round(ts * fps) + 1; if (k >= 0 && k < 4) return SH[k]; }
  let s = Math.round(-90 * hh(seed, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return SH[k];
    s += Math.round(48 + 78 * hh(seed * 31 + n, 13));
  }
  return 0;
};

/** small saccades: eyes hold, then dart (2 frames) to a new nearby target every 0.7-2.2 s */
export const dartAt = (t: number, seed: number): [number, number] => {
  let s = -hh(seed, 3) * 2, n = 0, px = 0, py = 0;
  while (n < 200) {
    const d = 0.7 + 1.5 * hh(seed + 7, n), nx = (hh(seed, n * 2 + 1) - 0.5) * 0.35, ny = (hh(seed, n * 2 + 2) - 0.5) * 0.2;
    if (t < s + d) { const k = smooth((t - s) / 0.07); return [px + (nx - px) * k, py + (ny - py) * k]; }
    px = nx; py = ny; s += d; n++;
  }
  return [0, 0];
};

/** talking: mouth opening driven by a syllable train (5 Hz with jitter); 0 outside [t0, t1] */
export const talkAt = (t: number, t0: number, t1: number, seed: number) => {
  if (t < t0 || t > t1) return 0;
  const x = (t - t0) * 5.2 + 0.3 * Math.sin(t * 3.1 + seed);
  const syl = Math.abs(Math.sin(Math.PI * x)) ** 0.7, acc = 0.55 + 0.45 * hh(Math.floor(x), seed);
  const env = smooth((t - t0) / 0.08) * smooth((t1 - t) / 0.08);
  return syl * acc * env;
};
