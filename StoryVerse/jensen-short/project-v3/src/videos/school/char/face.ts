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
  // ---- Phase 9H polish (all continuous, 0 = off, so every pair of expressions still blends smoothly)
  squeeze: number;   // 0..1 tightly shut eyes drawn as > < chevrons (belly laugh, pain, effort, sobbing)
  wavy: number;      // 0..1 wavy mouth line (nervous, queasy, flustered)
  scream: number;    // 0..1 open mouth turns from a D-shaped laugh into a tall rounded scream
  vein: number;      // 0..1 anger vein (cross mark) on the forehead
  steam: number;     // 0..1 steam puffs at the temples (fury)
  gloom: number;     // 0..1 vertical gloom lines on the forehead (dread, despair)
  hatch: number;     // 0..1 short blush hatch lines on the cheeks (embarrassment)
  spiral: number;    // 0..1 dizzy spiral eyes
  stream: number;    // 0..1 tear streams running down the cheeks (wailing)
  pop: number;       // 0..1 comic shock: eye rings grow, tiny pupils, little shock marks above the head
  teethLow: number;  // 0..1 bottom teeth row (yelling, gritting)
  grid: number;      // 0..1 tooth divider lines (toothy grins, gritted teeth)
  hearts: number;    // 0..1 heart-shaped eyes (lovestruck)
  zzz: number;       // 0..1 sleep "z z z" mark
  wink: number;      // 0..1 closes the character's left eye into an arc (wink)
};
export const NEUTRAL: Face = { open: 1, smile: 0, pupil: 1, lookX: 0, lookY: 0, browIn: 0, browOut: 0, browCurl: 0.1, mW: 1, mOpen: 0, mCurve: 0.05,
  mSkew: 0, teeth: 0, tongue: 0, blush: 0, sweat: 0, tear: 0, squeeze: 0, wavy: 0, scream: 0, vein: 0, steam: 0, gloom: 0, hatch: 0, spiral: 0, stream: 0, pop: 0, teethLow: 0, grid: 0, hearts: 0, zzz: 0, wink: 0 };
const F = (p: Partial<Face>): Face => ({ ...NEUTRAL, ...p });

export type ExprName = "neutral" | "happy" | "sad" | "angry" | "surprised" | "worried" | "confused" | "thinking" | "determined"
  | "shocked" | "embarrassed" | "excited" | "smirk" | "laugh" | "pained" | "stern" | "relieved" | "bored"
  // expansion batch 7
  | "grin" | "giggle" | "crying" | "sobbing" | "furious" | "scared" | "terrified" | "disgusted" | "suspicious" | "smug"
  | "sleepy" | "yawn" | "dazed" | "dreamy" | "lovestruck" | "proud" | "nervous" | "grimace" | "sheepish" | "skeptical"
  | "pout" | "whistle" | "delighted" | "amazed" | "curious" | "focused" | "exhausted" | "hopeful" | "guilty" | "annoyed"
  | "cheeky" | "tearful-smile"
  // Phase 9H polish
  | "laugh-cry" | "rage" | "gritted" | "panic" | "scream" | "dizzy" | "gloomy" | "flustered" | "wink" | "evil-grin";

export const EXPR: Record<ExprName, Face> = {
  neutral: NEUTRAL,
  happy: F({ smile: 0.7, open: 0.85, browIn: 0.3, browOut: 0.2, mW: 1.7, mCurve: 0.9, mOpen: 0.55, teeth: 0.7, tongue: 0.3 }),
  sad: F({ open: 0.75, lookY: 0.35, browIn: 0.55, browOut: -0.35, browCurl: -0.1, mW: 0.85, mCurve: -0.7, mOpen: 0.05, tear: 0.0 }),
  angry: F({ open: 0.75, pupil: 0.8, browIn: -0.8, browOut: 0.3, browCurl: -0.45, mW: 1.25, mOpen: 0.42, mCurve: -0.25, teeth: 1, teethLow: 1, grid: 1, vein: 0.7 }),
  surprised: F({ open: 1.32, pupil: 0.8, pop: 0.3, browIn: 0.8, browOut: 0.7, browCurl: 0.4, mW: 0.8, mOpen: 1.1, scream: 0.8, mCurve: 0 }),
  worried: F({ open: 1.2, pupil: 0.8, lookX: -0.2, browIn: 0.75, browOut: -0.3, browCurl: -0.05, mW: 1.3, mCurve: -0.2, wavy: 1, sweat: 0.9 }),
  confused: F({ open: 0.95, lookX: 0.35, lookY: -0.35, browIn: 0.55, browOut: -0.35, browCurl: 0.2, mW: 0.9, mCurve: -0.15, mSkew: 0.9, wavy: 0.7 }),
  thinking: F({ open: 0.8, lookX: 0.45, lookY: -0.6, browIn: 0.25, browOut: -0.05, mW: 0.7, mCurve: -0.05, mSkew: -0.6 }),
  determined: F({ open: 0.85, pupil: 0.95, browIn: -0.4, browOut: 0.05, browCurl: -0.2, mW: 1.0, mCurve: 0.15, mSkew: -0.35 }),
  shocked: F({ open: 1.35, pupil: 0.6, pop: 0.9, browIn: 0.95, browOut: 0.85, browCurl: 0.5, mW: 1.3, mOpen: 1.9, scream: 1, mCurve: 0, tongue: 0.6 }),
  embarrassed: F({ open: 0.65, smile: 0.35, lookX: -0.55, lookY: 0.35, browIn: 0.6, browOut: -0.15, mW: 1.0, mCurve: 0.2, mSkew: 0.4, wavy: 0.8, blush: 1, hatch: 1, sweat: 0.7 }),
  excited: F({ open: 1.25, pupil: 1.1, pop: 0.2, smile: 0.3, browIn: 0.7, browOut: 0.6, browCurl: 0.35, mW: 2.0, mOpen: 1.2, mCurve: 0.85, teeth: 0.65, tongue: 0.7 }),
  smirk: F({ open: 0.8, smile: 0.2, browIn: -0.05, browOut: 0.25, mW: 0.95, mCurve: 0.45, mSkew: 0.9 }),
  laugh: F({ open: 0.1, smile: 1, browIn: 0.4, browOut: 0.3, mW: 2.8, mOpen: 1.7, mCurve: 0.5, teeth: 0.55, tongue: 0.9 }),
  pained: F({ open: 0.25, smile: 0.4, browIn: 0.5, browOut: -0.4, browCurl: -0.2, mW: 1.25, mOpen: 0.3, mCurve: -0.4, teeth: 1, sweat: 0.7 }),
  stern: F({ open: 0.7, browIn: -0.35, browOut: 0.1, browCurl: -0.15, mW: 0.85, mCurve: -0.3 }),
  relieved: F({ open: 0.45, smile: 0.6, browIn: 0.45, browOut: -0.1, mW: 1.15, mCurve: 0.6, mOpen: 0.1 }),
  bored: F({ open: 0.5, lookX: 0.3, browIn: 0, browOut: -0.15, mW: 0.75, mCurve: -0.15, mSkew: 0.3 }),
  // ---- expansion batch 7 (32 more, all built from the same continuous parameters)
  grin: F({ open: 0.6, smile: 0.4, browIn: -0.2, browOut: 0.45, mW: 3.2, mOpen: 0.75, mCurve: 1, teeth: 1, teethLow: 1, grid: 1 }),
  giggle: F({ open: 0.15, smile: 1, lookY: 0.2, browIn: 0.45, browOut: 0.15, mW: 1.2, mOpen: 0.45, mCurve: 0.8, mSkew: 0.3, blush: 0.6, hatch: 0.5 }),
  crying: F({ open: 0.45, lookY: 0.3, browIn: 0.85, browOut: -0.5, browCurl: -0.2, mW: 1.25, mOpen: 0.65, scream: 0.4, mCurve: -1, tear: 1, stream: 0.6 }),
  sobbing: F({ open: 0.1, squeeze: 1, browIn: 0.95, browOut: -0.55, browCurl: -0.25, mW: 2.0, mOpen: 1.5, scream: 0.3, mCurve: -1, tongue: 0.3, stream: 1 }),
  furious: F({ open: 0.2, squeeze: 1, browIn: -0.95, browOut: 0.45, browCurl: -0.55, mW: 3.2, mOpen: 1.6, mCurve: -0.3, teeth: 1, teethLow: 1, grid: 1, vein: 1, steam: 1 }),
  scared: F({ open: 1.3, pupil: 0.5, pop: 0.5, lookX: -0.35, browIn: 0.9, browOut: 0.15, browCurl: -0.1, mW: 1.1, mOpen: 0, wavy: 1, mCurve: -0.3, sweat: 1 }),
  terrified: F({ open: 1.35, pupil: 0.35, pop: 1, browIn: 1, browOut: 0.35, browCurl: -0.25, mW: 1.5, mOpen: 1.7, scream: 0.7, mCurve: -0.6, teeth: 0.8, teethLow: 0.8, grid: 0.6, sweat: 1, gloom: 0.6 }),
  disgusted: F({ open: 0.55, lookX: -0.3, browIn: -0.4, browOut: 0.0, browCurl: -0.2, mW: 0.95, mOpen: 0.15, mCurve: -0.65, mSkew: -0.8, tongue: 0.5 }),
  suspicious: F({ open: 0.32, pupil: 0.95, lookX: 0.75, browIn: -0.6, browOut: 0.05, browCurl: -0.3, mW: 0.85, mCurve: -0.2, mSkew: 0.7 }),
  smug: F({ open: 0.32, smile: 0.35, lookX: 0.35, lookY: 0.15, browIn: -0.1, browOut: 0.5, browCurl: 0.25, mW: 2.7, mCurve: 0.75, mSkew: 0.9 }),
  sleepy: F({ open: 0.0, smile: 0.2, lookY: 0.5, browIn: 0.2, browOut: -0.45, mW: 0.8, mCurve: -0.05, mOpen: 0.15, mSkew: 0.4, zzz: 1 }),
  yawn: F({ open: 0.05, smile: 0.4, browIn: 0.45, browOut: 0.1, mW: 0.75, mOpen: 1.0, mCurve: -0.1, tongue: 0.6, tear: 0.3 }),
  dazed: F({ open: 0.9, spiral: 1, browIn: 0.35, browOut: 0.0, mW: 1.0, mOpen: 0.3, mCurve: 0.15, mSkew: -0.7, wavy: 0.6 }),
  dreamy: F({ open: 0.5, smile: 0.45, lookX: 0.3, lookY: -0.7, browIn: 0.45, browOut: 0.1, browCurl: 0.3, mW: 0.9, mCurve: 0.55, blush: 0.5 }),
  lovestruck: F({ open: 1.0, hearts: 1, smile: 0.3, browIn: 0.6, browOut: 0.3, browCurl: 0.4, mW: 1.8, mOpen: 0.6, mCurve: 0.9, tongue: 0.5, blush: 1 }),
  proud: F({ open: 0.55, smile: 0.5, lookY: -0.2, browIn: 0.1, browOut: 0.3, mW: 1.15, mCurve: 0.7, mSkew: 0.15 }),
  nervous: F({ open: 1.1, pupil: 0.7, pop: 0.2, lookX: 0.4, browIn: 0.7, browOut: -0.1, mW: 1.7, mOpen: 0.32, mCurve: 0.25, teeth: 1, teethLow: 1, grid: 1, sweat: 1 }),
  grimace: F({ open: 0.35, squeeze: 0.6, browIn: 0.55, browOut: -0.35, browCurl: -0.25, mW: 1.9, mOpen: 0.4, mCurve: -0.35, teeth: 1, teethLow: 1, grid: 1, sweat: 0.6 }),
  sheepish: F({ open: 0.6, smile: 0.4, lookX: -0.4, lookY: 0.3, browIn: 0.7, browOut: -0.1, mW: 1.4, mOpen: 0.25, mCurve: 0.5, mSkew: -0.4, teeth: 1, blush: 0.8, hatch: 0.6, sweat: 0.7 }),
  skeptical: F({ open: 0.65, lookX: -0.2, browIn: -0.3, browOut: 0.55, browCurl: 0.1, mW: 0.85, mCurve: -0.2, mSkew: -0.9 }),
  pout: F({ open: 0.8, lookY: 0.2, browIn: 0.45, browOut: -0.25, browCurl: -0.1, mW: 0.5, mOpen: 0.08, mCurve: -0.55, blush: 0.3 }),
  whistle: F({ open: 0.7, lookX: 0.5, lookY: -0.4, browIn: 0.35, browOut: 0.3, mW: 0.35, mOpen: 0.35, mCurve: 0.0 }),
  delighted: F({ open: 1.2, pupil: 1.2, smile: 0.5, browIn: 0.7, browOut: 0.55, browCurl: 0.4, mW: 1.8, mOpen: 0.95, mCurve: 1, teeth: 0.5, tongue: 0.6, blush: 0.7 }),
  amazed: F({ open: 1.3, pupil: 1.3, browIn: 0.8, browOut: 0.7, browCurl: 0.45, mW: 0.9, mOpen: 1.5, scream: 0.9, mCurve: 0.2 }),
  curious: F({ open: 1.1, pupil: 1.05, lookX: 0.5, browIn: 0.15, browOut: 0.5, browCurl: 0.25, mW: 0.6, mOpen: 0.1, mCurve: 0.1, mSkew: 0.3 }),
  focused: F({ open: 0.6, pupil: 0.85, browIn: -0.3, browOut: -0.05, browCurl: -0.1, mW: 0.6, mCurve: -0.05, mSkew: 0.5, tongue: 0.4, mOpen: 0.05 }),
  exhausted: F({ open: 0.22, lookY: 0.5, browIn: 0.6, browOut: -0.55, browCurl: -0.1, mW: 1.2, mOpen: 0.7, scream: 0.3, mCurve: -0.4, tongue: 0.5, sweat: 1, gloom: 0.5 }),
  hopeful: F({ open: 1.18, pupil: 1.3, lookY: -0.55, browIn: 0.8, browOut: 0.05, browCurl: 0.15, mW: 0.75, mCurve: 0.4, mOpen: 0.12 }),
  guilty: F({ open: 0.75, lookX: -0.6, lookY: 0.4, browIn: 0.55, browOut: -0.15, mW: 0.85, mCurve: -0.35, mSkew: 0.5, sweat: 0.6 }),
  annoyed: F({ open: 0.42, lookX: 0.55, browIn: -0.6, browOut: 0.15, browCurl: -0.3, mW: 1.15, mCurve: -0.6, mSkew: 0.2, teeth: 0.6, mOpen: 0.04 }),
  cheeky: F({ open: 0.6, smile: 0.6, browIn: 0.2, browOut: 0.35, mW: 1.1, mOpen: 0.5, mCurve: 0.6, mSkew: -0.5, tongue: 1 }),
  // ---- Phase 9H polish: new expressions from the reference study
  "laugh-cry": F({ open: 0.05, squeeze: 0.2, smile: 1, browIn: 0.6, browOut: 0.1, mW: 2.4, mOpen: 1.45, mCurve: 0.55, teeth: 0.6, tongue: 0.9, stream: 0.9 }),
  rage: F({ open: 0.15, squeeze: 1, browIn: -1, browOut: 0.5, browCurl: -0.6, mW: 4.0, mOpen: 2.1, scream: 0.2, mCurve: -0.1, teeth: 1, teethLow: 1, grid: 1, vein: 1, steam: 1 }),
  gritted: F({ open: 0.7, pupil: 0.75, browIn: -0.7, browOut: 0.2, browCurl: -0.35, mW: 1.7, mOpen: 0.6, teeth: 1, teethLow: 1, grid: 1, vein: 0.5 }),
  panic: F({ open: 1.35, pupil: 0.3, pop: 1, lookX: 0.5, browIn: 1, browOut: 0.4, browCurl: -0.3, mW: 1.3, mOpen: 1.2, scream: 1, teeth: 0.7, sweat: 1, gloom: 0.4 }),
  scream: F({ open: 1.3, pupil: 0.8, browIn: 0.95, browOut: 0.65, browCurl: 0.35, mW: 1.4, mOpen: 2.4, scream: 1, tongue: 0.7 }),
  dizzy: F({ open: 1.0, spiral: 1, browIn: 0.5, browOut: 0.0, mW: 1.4, mOpen: 0.5, mCurve: 0.3, mSkew: -0.5, wavy: 0.8, tongue: 0.8 }),
  gloomy: F({ open: 0.45, lookY: 0.5, browIn: 0.7, browOut: -0.5, mW: 0.8, mCurve: -0.5, gloom: 1, sweat: 0.4 }),
  flustered: F({ open: 1.15, pupil: 0.7, pop: 0.3, lookX: -0.4, browIn: 0.75, browOut: 0.1, mW: 1.1, mCurve: 0, wavy: 1, blush: 1, hatch: 1, sweat: 1 }),
  wink: F({ open: 0.85, wink: 1, smile: 0.3, browIn: 0.1, browOut: 0.45, mW: 1.9, mCurve: 0.85, mSkew: 0.5, mOpen: 0.25, teeth: 0.8 }),
  "evil-grin": F({ open: 0.45, pupil: 0.8, browIn: -0.75, browOut: 0.55, browCurl: -0.3, mW: 4.6, mOpen: 0.95, mCurve: 1, teeth: 1, teethLow: 1, grid: 1, gloom: 0.3 }),
  "tearful-smile": F({ open: 0.55, smile: 0.55, browIn: 0.7, browOut: -0.3, browCurl: -0.05, mW: 1.15, mOpen: 0.15, mCurve: 0.7, tear: 1, blush: 0.4 }),
};
export const EXPR_NAMES = Object.keys(EXPR) as ExprName[];

export const mixFace = (a: Face, b: Face, t: number): Face => {
  const o = { ...NEUTRAL, ...a } as Record<keyof Face, number>;
  for (const k of Object.keys(NEUTRAL) as (keyof Face)[]) o[k] = (a[k] ?? NEUTRAL[k]) + ((b[k] ?? NEUTRAL[k]) - (a[k] ?? NEUTRAL[k])) * t;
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
