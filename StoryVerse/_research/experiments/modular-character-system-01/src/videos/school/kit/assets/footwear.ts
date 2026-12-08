// StoryVerse Kit — footwear designs (Phase 9H, expansion batch 1). Original designs.
// Footwear is drawn in FOOT-LOCAL space, so every design works in every view and pose automatically:
//   X runs along the foot from the heel joint toward the toe, Y points up; both in units of h (the foot height unit,
//   0.07 head half-widths). The heel joint is at (0, 0), the toe joint at (Lh, 0), the ground at Y = G (-0.55).
//   A and K are the ankle and knee in the same space, so boot shafts follow the shin when the leg bends.
// A design returns the shoe body outline (smoothed; `sharp` marks corners) plus detail "bits":
//   z -1 behind the body, z 1 clipped inside it (soles, panels, stitching), z 2 on top, unclipped (pompoms, wheels, ears).
import { P, ell } from "../shape";
import { Part } from "../types";

export type ShoeCtx = { Lh: number; G: number; A: P; K: P };
export type ShoeBit = { pts: P[]; fill: string; closed?: boolean; sharp?: number[]; kind?: "fill" | "stroke"; w?: number; z?: -1 | 1 | 2; ink?: number };
export type ShoeDraw = { body: P[]; sharp?: number[]; fill?: string; bits: ShoeBit[] };
type Design = (c: ShoeCtx) => ShoeDraw;

const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const unit = (a: P): P => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };

// ---------------------------------------------------------------- outline builders
type LowOpt = { toeH?: number; vamp?: number; collar?: number; point?: number; toeX?: number; heelBack?: number; lift?: number };
/** a low shoe: heel-bottom, toe-bottom, toe-front, toe-top, vamp, collar-front, collar-back, heel-back */
const lowPts = (c: ShoeCtx, o: LowOpt = {}): P[] => {
  const { Lh, G } = c, pt = o.point ?? 0, tx = o.toeX ?? 0, toeH = o.toeH ?? 1.2, vamp = o.vamp ?? 1.8, col = o.collar ?? 1.9, lift = o.lift ?? 0;
  return [[-0.45, G + lift], [Lh + 0.3 + pt + tx, G + lift], [Lh + 0.55 + pt + tx, G + lift + toeH * 0.42], [Lh + 0.05 + pt * 0.5 + tx, G + lift + toeH],
    [Lh * 0.5, G + lift + vamp], [Lh * 0.2, G + lift + col], [-0.3, G + lift + col * 0.92], [-0.6 - (o.heelBack ?? 0), G + lift + col * 0.45]];
};
type ShaftOpt = { frac: number; wF?: number; wB?: number; flare?: number; dip?: number };
/** the shaft of a boot following the shin: [front at ankle, front top, (top dip), back top, back at ankle] */
const shaft = (c: ShoeCtx, o: ShaftOpt): P[] => {
  const d = unit([c.K[0] - c.A[0], c.K[1] - c.A[1]]), m: P = [d[1], -d[0]];   // m points toward the toe side
  const shin = Math.hypot(c.K[0] - c.A[0], c.K[1] - c.A[1]), T = add(c.A, mul(d, shin * o.frac));
  const wF = o.wF ?? 0.95, wB = o.wB ?? 0.95, fl = o.flare ?? 0;
  const out: P[] = [add(c.A, mul(m, wF)), add(T, mul(m, wF + fl))];
  if (o.dip) out.push(add(add(T, mul(d, -o.dip)), mul(m, (wF - wB) / 2)));
  out.push(add(T, mul(m, -(wB + fl))), add(c.A, mul(m, -wB)));
  return out;
};
/** boot outline: low-shoe front half + shaft + heel back */
const bootPts = (c: ShoeCtx, lo: LowOpt, so: ShaftOpt): { pts: P[]; top: P[] } => {
  const L = lowPts(c, lo), S = shaft(c, so);
  return { pts: [L[0], L[1], L[2], L[3], L[4], ...S, [-0.62 - (lo.heelBack ?? 0), c.G + (lo.lift ?? 0) + 1.1]], top: [S[1], S[S.length - 2]] };
};
/** a horizontal band inside the body from y0 to y1 (clipped to the outline): soles, platforms, rands */
const band = (c: ShoeCtx, y0: number, y1: number, fill: string, ink = 1): ShoeBit => ({ pts: [[-3, c.G + y0], [c.Lh + 6, c.G + y0], [c.Lh + 6, c.G + y1], [-3, c.G + y1]], fill, z: 1, ink, sharp: [0, 1, 2, 3] });
const line = (pts: P[], fill: string, w = 0.22, z: -1 | 1 | 2 = 1): ShoeBit => ({ pts, fill, closed: false, kind: "stroke", w, z });
const blob = (pts: P[], fill: string, z: -1 | 1 | 2 = 2, ink = 1): ShoeBit => ({ pts, fill, z, ink });
const circ = (x: number, y: number, r: number, fill: string, z: -1 | 1 | 2 = 2, ink = 1): ShoeBit => ({ pts: ell(x, y, r, r, 10), fill, z, ink });
/** bumpy closed outline (fur, pompoms) */
const fluff = (cx: number, cy: number, rx: number, ry: number, bumps = 9, amp = 0.16): P[] => Array.from({ length: bumps * 4 }, (_, i) => { const a = (i / (bumps * 4)) * Math.PI * 2, k = 1 + amp * Math.max(0, Math.cos(a * bumps)); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as P; });
/** short strokes along a segment (laces, stitching, hooks) */
const ticks = (a: P, b: P, n: number, len: number, dir: P, fill: string, w = 0.18): ShoeBit[] => Array.from({ length: n }, (_, i) => { const p = lerp(a, b, (i + 0.5) / n); return line([add(p, mul(dir, -len / 2)), add(p, mul(dir, len / 2))], fill, w); });
const shaftAxis = (c: ShoeCtx) => unit([c.K[0] - c.A[0], c.K[1] - c.A[1]]);
const SH4 = [0, 1];   // flat sole: crisp heel and toe bottom corners

// ---------------------------------------------------------------- the designs (30)
const D: Record<string, Design> = {
  sneaker: (c) => ({ body: lowPts(c), sharp: SH4, bits: [band(c, 0, 0.5, "c2"), line([[c.Lh * 0.62, c.G + 0.5], [c.Lh + 0.5, c.G + 0.5]], "c2Shade", 0.14),
    blob([[c.Lh * 0.05, c.G + 0.6], [c.Lh * 0.55, c.G + 0.65], [c.Lh * 0.42, c.G + 1.25], [c.Lh * 0.12, c.G + 1.1]], "c3", 1, 0.6),
    ...ticks([c.Lh * 0.26, c.G + 1.85], [c.Lh * 0.5, c.G + 1.72], 3, 0.5, [0.35, -1], "c2", 0.16)] }),
  oxford: (c) => ({ body: lowPts(c, { toeH: 1.0, vamp: 1.45, collar: 1.55, point: 0.35 }), sharp: SH4, bits: [band(c, 0, 0.22, "c2"), { ...band(c, 0, 0.55, "c2"), pts: [[-2, c.G], [c.Lh * 0.18, c.G], [c.Lh * 0.18, c.G + 0.55], [-2, c.G + 0.55]] },
    line([[c.Lh * 0.3, c.G + 1.5], [c.Lh * 0.42, c.G + 1.4]], "c2", 0.14), line([[c.Lh * 0.68, c.G + 1.25], [c.Lh + 0.25, c.G + 0.75]], "rgba(255,255,255,0.55)", 0.16)] }),
  workboot: (c) => { const b = bootPts(c, { toeH: 1.4, vamp: 1.9 }, { frac: 0.24, wF: 1.0, wB: 0.95 }); const ax = shaftAxis(c);
    return { body: b.pts, sharp: [0, 1, 6, 7], bits: [band(c, 0, 0.6, "c2"), line([[-0.5, c.G + 0.6], [c.Lh + 0.6, c.G + 0.6]], "c3", 0.12),
      ...ticks(add(c.A, [0.7, 0]), add(b.top[0], [-0.3, -0.4]), 3, 0.55, [ax[1], -ax[0]], "metal", 0.2), line([add(b.top[1], [0.1, 0]), add(b.top[1], [0.25, 0.7])], "c1Shade", 0.3, 2)] }; },
  maryjane: (c) => ({ body: lowPts(c, { toeH: 1.15, vamp: 1.3, collar: 1.35 }), sharp: SH4, bits: [band(c, 0, 0.25, "c2"),
    line([[c.Lh * 0.32, c.G + 0.35], [c.Lh * 0.22, c.G + 1.6]], "c1Shade", 0.36, 2), circ(c.Lh * 0.31, c.G + 0.75, 0.2, "white")] }),
  ridingboot: (c) => { const b = bootPts(c, { toeH: 1.05, vamp: 1.6, point: 0.25 }, { frac: 0.74, wF: 0.95, wB: 1.0, flare: 0.18 });
    return { body: b.pts, sharp: [0, 1, 6, 7], bits: [band(c, 0, 0.25, "c2"), { ...band(c, 0, 0.6, "c2"), pts: [[-2, c.G], [c.Lh * 0.15, c.G], [c.Lh * 0.15, c.G + 0.6], [-2, c.G + 0.6]] },
      blob([b.top[0], b.top[1], lerp(b.top[1], c.A, 0.14), lerp(b.top[0], c.A, 0.14)], "c2", 1, 0.6), line([lerp(c.A, b.top[0], 0.2), lerp(c.A, b.top[0], 0.8)], "rgba(255,255,255,0.4)", 0.16)] }; },
  pump: (c) => ({ body: [[c.Lh * 0.55, c.G], [c.Lh + 0.3, c.G], [c.Lh + 0.55, c.G + 0.45], [c.Lh + 0.05, c.G + 1.0], [c.Lh * 0.62, c.G + 1.15], [c.Lh * 0.3, c.G + 1.6], [-0.25, c.G + 2.3], [-0.6, c.G + 1.9], [-0.4, c.G + 1.3], [c.Lh * 0.3, c.G + 0.45]], sharp: [0, 1, 6, 7],
    bits: [blob([[-0.45, c.G + 1.45], [0.05, c.G + 1.4], [-0.12, c.G], [-0.3, c.G]], "c2", -1, 1)] }),
  sandal: (c) => ({ body: lowPts(c, { toeH: 0.95, vamp: 1.15, collar: 1.2 }), fill: "skin", sharp: SH4, bits: [band(c, 0, 0.42, "c2"),
    line([[c.Lh * 0.78, c.G + 0.45], [c.Lh * 0.72, c.G + 1.1]], "c1", 0.38), line([[c.Lh * 0.38, c.G + 0.45], [c.Lh * 0.33, c.G + 1.25]], "c1", 0.38),
    line([[-0.35, c.G + 0.45], [0.2, c.G + 1.0], [c.Lh * 0.2, c.G + 1.25]], "c1", 0.34), line([[c.Lh + 0.2, c.G + 0.75], [c.Lh + 0.05, c.G + 0.95]], "skinShade", 0.12)] }),
  slipper: (c) => ({ body: lowPts(c, { toeH: 1.6, vamp: 1.9, collar: 1.7, toeX: 0.35, heelBack: 0.15 }), bits: [band(c, 0, 0.35, "c1Shade", 0.5),
    blob(fluff(c.Lh * 0.62, c.G + 1.85, 0.6, 0.55), "c2", 2, 0.7)] }),
  clog: (c) => ({ body: lowPts(c, { toeH: 1.7, vamp: 2.0, collar: 1.6, toeX: 0.25 }), sharp: SH4, bits: [band(c, 0, 0.95, "c2"), line([[-0.4, c.G + 0.45], [c.Lh + 0.5, c.G + 0.45]], "c2Shade", 0.12),
    ...[0.15, 0.35, 0.55].map((t) => circ(c.Lh * t, c.G + 1.15, 0.12, "metal", 1, 0.4))] }),
  flipper: (c) => ({ body: [[-0.45, c.G], [c.Lh + 1.0, c.G], [c.Lh + 3.9, c.G - 0.15], [c.Lh + 4.4, c.G + 0.35], [c.Lh + 3.9, c.G + 0.85], [c.Lh + 0.6, c.G + 1.35], [c.Lh * 0.5, c.G + 1.75], [c.Lh * 0.2, c.G + 1.85], [-0.3, c.G + 1.7], [-0.6, c.G + 0.85]], sharp: [0, 2, 4],
    bits: [line([[c.Lh + 0.9, c.G + 0.35], [c.Lh + 3.8, c.G + 0.3]], "c1Shade", 0.16), line([[c.Lh + 0.9, c.G + 0.85], [c.Lh + 3.6, c.G + 0.62]], "c1Shade", 0.16), band(c, 0, 0.3, "c2", 0.5)] }),
  rollerskate: (c) => { const b = bootPts(c, { toeH: 1.4, vamp: 1.9 }, { frac: 0.26, wF: 1.0, wB: 1.0 }); const ax = shaftAxis(c);
    return { body: b.pts, sharp: [0, 1, 6, 7], bits: [band(c, 0, 0.35, "c3"), circ(c.Lh + 0.7, c.G + 0.3, 0.32, "c2Shade", -1),
      blob([[-0.4, c.G - 0.2], [c.Lh + 0.3, c.G - 0.2], [c.Lh + 0.3, c.G + 0.1], [-0.4, c.G + 0.1]], "metal", -1, 0.6),
      circ(0.4, c.G - 0.55, 0.5, "c2", 2), circ(c.Lh - 0.4, c.G - 0.55, 0.5, "c2", 2), circ(0.4, c.G - 0.55, 0.16, "white", 2, 0.3), circ(c.Lh - 0.4, c.G - 0.55, 0.16, "white", 2, 0.3),
      ...ticks(add(c.A, [0.7, 0]), add(b.top[0], [-0.3, -0.3]), 3, 0.6, [ax[1], -ax[0]], "white", 0.18)] }; },
  wellington: (c) => { const b = bootPts(c, { toeH: 1.45, vamp: 1.9, toeX: 0.15 }, { frac: 0.62, wF: 1.12, wB: 1.1, flare: 0.1 });
    return { body: b.pts, sharp: [0, 1], bits: [band(c, 0, 0.38, "c2"), ...[0.2, 0.45, 0.7].map((t) => line([[c.Lh * t, c.G], [c.Lh * t + 0.3, c.G + 0.38]], "c2Shade", 0.12)),
      line([lerp(c.A, b.top[0], 0.1), lerp(c.A, b.top[0], 0.85)], "rgba(255,255,255,0.55)", 0.24), line([[c.Lh * 0.62, c.G + 1.7], [c.Lh + 0.2, c.G + 1.1]], "rgba(255,255,255,0.45)", 0.18)] }; },
  cowboy: (c) => { const b = bootPts(c, { toeH: 0.95, vamp: 1.55, point: 0.7, lift: 0.35 }, { frac: 0.55, wF: 1.0, wB: 1.0, flare: 0.12, dip: 0.7 });
    return { body: b.pts, sharp: [0, 1, 6, 8], bits: [blob([[-0.55, c.G + 0.4], [0.9, c.G + 0.4], [0.7, c.G], [-0.35, c.G]], "c2", -1), band(c, 0.35, 0.55, "c2"),
      line([lerp(c.A, b.top[0], 0.25), lerp(b.top[0], b.top[1], 0.35), lerp(c.A, b.top[1], 0.3)], "c3", 0.16), line([lerp(c.A, b.top[0], 0.55), lerp(b.top[0], b.top[1], 0.5), lerp(c.A, b.top[1], 0.6)], "c3", 0.16)] }; },
  sabaton: (c) => { const b = bootPts(c, { toeH: 0.9, vamp: 1.7, point: 1.0 }, { frac: 0.2, wF: 1.05, wB: 1.0 });
    return { body: b.pts, sharp: [0, 1, 2, 6, 7], bits: [...[0.35, 0.55, 0.75, 0.92].map((t) => line([[c.Lh * t, c.G], [c.Lh * t - 0.25, c.G + 1.85 - t * 0.6]], "c1Shade", 0.18)),
      ...[0.15, 0.45].map((t) => circ(c.Lh * t, c.G + 1.0, 0.13, "c2", 1, 0.4)), line([[c.Lh * 0.5, c.G + 1.55], [c.Lh + 0.6, c.G + 0.55]], "rgba(255,255,255,0.6)", 0.16)] }; },
  loafer: (c) => ({ body: lowPts(c, { toeH: 1.0, vamp: 1.45, collar: 1.5, point: 0.15 }), sharp: SH4, bits: [band(c, 0, 0.22, "c2"),
    line([[c.Lh * 0.42, c.G + 1.55], [c.Lh * 0.9, c.G + 1.05], [c.Lh + 0.4, c.G + 0.6]], "c1Shade", 0.14),
    blob([[c.Lh * 0.3, c.G + 1.62], [c.Lh * 0.48, c.G + 1.5], [c.Lh * 0.5, c.G + 1.2], [c.Lh * 0.32, c.G + 1.3]], "c1Shade", 1, 0.6)] }),
  hiking: (c) => { const b = bootPts(c, { toeH: 1.5, vamp: 2.0, toeX: 0.1 }, { frac: 0.26, wF: 1.05, wB: 1.05 }); const ax = shaftAxis(c);
    return { body: b.pts, sharp: [0, 1, 6, 7], bits: [band(c, 0, 0.6, "c2"), ...[0.05, 0.3, 0.55, 0.8, 1.0].map((t) => blob([[c.Lh * t - 0.2, c.G + 0.02], [c.Lh * t + 0.2, c.G + 0.02], [c.Lh * t + 0.12, c.G + 0.22], [c.Lh * t - 0.12, c.G + 0.22]], "c2Shade", 1, 0)),
      blob([b.top[0], b.top[1], lerp(b.top[1], c.A, 0.2), lerp(b.top[0], c.A, 0.2)], "c3", 1, 0.6), band(c, 0.6, 1.0, "c1Shade", 0.5),
      ...Array.from({ length: 3 }, (_, i) => circ(...(add(lerp(c.A, b.top[0], 0.15 + i * 0.25), mul([ax[1], -ax[0]], 0.65)) as [number, number]), 0.12, "metal", 1, 0.4))] }; },
  elf: (c) => ({ body: [[-0.45, c.G], [c.Lh + 0.4, c.G], [c.Lh + 1.4, c.G + 0.45], [c.Lh + 1.9, c.G + 1.5], [c.Lh + 1.55, c.G + 2.3], [c.Lh + 1.25, c.G + 1.55], [c.Lh + 0.6, c.G + 1.15], [c.Lh * 0.5, c.G + 1.6], [c.Lh * 0.2, c.G + 1.7], [-0.3, c.G + 1.55], [-0.6, c.G + 0.8]], sharp: [0, 4],
    bits: [circ(c.Lh + 1.55, c.G + 2.45, 0.28, "metal", 2), line([[c.Lh * 0.15, c.G + 1.55], [c.Lh * 0.35, c.G + 1.25], [c.Lh * 0.55, c.G + 1.55]], "c2", 0.2)] }),
  snowboot: (c) => { const b = bootPts(c, { toeH: 1.6, vamp: 2.1, toeX: 0.25 }, { frac: 0.32, wF: 1.2, wB: 1.15 });
    const mid = lerp(b.top[0], b.top[1], 0.5), ax = shaftAxis(c);
    return { body: b.pts, sharp: [0, 1], bits: [band(c, 0, 0.55, "c3"), ...[0.1, 0.35, 0.6, 0.85].map((t) => line([[c.Lh * t, c.G + 0.05], [c.Lh * t, c.G + 0.3]], "c3Shade", 0.14)),
      blob(fluff(mid[0], mid[1], 1.55, 0.6, 7, 0.2).map((p) => [p[0] + ax[0] * 0, p[1]] as P), "c2", 2, 0.7)] }; },
  balletflat: (c) => ({ body: lowPts(c, { toeH: 0.85, vamp: 0.95, collar: 1.0 }), sharp: SH4, bits: [band(c, 0, 0.16, "c1Shade", 0.4),
    blob([[c.Lh * 0.5, c.G + 1.0], [c.Lh * 0.3, c.G + 1.35], [c.Lh * 0.32, c.G + 0.75]], "c2", 2, 0.6), blob([[c.Lh * 0.5, c.G + 1.0], [c.Lh * 0.72, c.G + 1.3], [c.Lh * 0.7, c.G + 0.72]], "c2", 2, 0.6), circ(c.Lh * 0.5, c.G + 1.0, 0.13, "c2Shade", 2, 0.4)] }),
  cleat: (c) => ({ body: lowPts(c, { toeH: 1.15, vamp: 1.7, collar: 1.8, point: 0.1, lift: 0.5 }), sharp: SH4, bits: [band(c, 0.5, 0.8, "c2"),
    ...[0.0, 0.3, 0.65, 0.95].map((t) => blob([[c.Lh * t - 0.2, c.G + 0.5], [c.Lh * t + 0.2, c.G + 0.5], [c.Lh * t + 0.11, c.G], [c.Lh * t - 0.11, c.G]], "c2", 2, 0.7)),
    line([[c.Lh * 0.1, c.G + 0.75], [c.Lh * 0.6, c.G + 1.55]], "c3", 0.3), line([[c.Lh * 0.25, c.G + 0.72], [c.Lh * 0.75, c.G + 1.42]], "c3", 0.3)] }),
  platform: (c) => ({ body: [[-0.5, c.G], [c.Lh + 0.5, c.G], [c.Lh + 0.65, c.G + 1.35], [c.Lh + 0.55, c.G + 1.8], [c.Lh + 0.05, c.G + 2.45], [c.Lh * 0.5, c.G + 2.95], [c.Lh * 0.2, c.G + 3.0], [-0.3, c.G + 2.9], [-0.6, c.G + 1.4]], sharp: [0, 1, 2, 8],
    bits: [band(c, 0, 1.35, "c2"), line([[-0.5, c.G + 0.68], [c.Lh + 0.7, c.G + 0.68]], "c3", 0.22), line([[c.Lh * 0.3, c.G + 2.9], [c.Lh * 0.25, c.G + 1.35]], "c1Shade", 0.3)] }),
  moccasin: (c) => ({ body: lowPts(c, { toeH: 1.05, vamp: 1.4, collar: 1.45, toeX: 0.1 }), bits: [band(c, 0, 0.3, "c1Shade", 0.4),
    ...Array.from({ length: 6 }, (_, i) => { const t = 0.38 + i * 0.1; return line([[c.Lh * t, c.G + 1.45 - i * 0.08], [c.Lh * t + 0.18, c.G + 1.38 - i * 0.08]], "c2", 0.14); }),
    ...Array.from({ length: 4 }, (_, i) => line([[c.Lh * (0.05 + i * 0.07), c.G + 1.4], [c.Lh * (0.05 + i * 0.07) - 0.1, c.G + 0.8]], "c1Shade", 0.14, 2))] }),
  skiboot: (c) => { const b = bootPts(c, { toeH: 1.6, vamp: 2.1, toeX: 0.15 }, { frac: 0.38, wF: 1.3, wB: 1.2 }); const ax = shaftAxis(c), m: P = [ax[1], -ax[0]];
    return { body: b.pts, sharp: [0, 1, 2, 3, 5, 6, 7, 8], bits: [band(c, 0, 0.55, "c2"), ...[0.2, 0.5, 0.8].map((t) => { const p = lerp(c.A, b.top[0], t); return blob([add(p, mul(m, -0.1)), add(p, mul(m, 0.55)), add(add(p, mul(m, 0.55)), mul(ax, 0.32)), add(add(p, mul(m, -0.1)), mul(ax, 0.32))], "metal", 2, 0.5); }),
      blob([[c.Lh * 0.45, c.G + 1.9], [c.Lh + 0.3, c.G + 1.4], [c.Lh + 0.2, c.G + 1.0], [c.Lh * 0.45, c.G + 1.4]], "c3", 1, 0.5)] }; },
  geta: (c) => ({ body: lowPts(c, { toeH: 0.9, vamp: 1.1, collar: 1.15, lift: 1.25 }), fill: "skin", sharp: SH4, bits: [
    blob([[-0.6, c.G + 0.95], [c.Lh + 0.6, c.G + 0.95], [c.Lh + 0.6, c.G + 1.35], [-0.6, c.G + 1.35]], "c1", 2, 1), blob([[0.1, c.G], [0.9, c.G], [0.9, c.G + 0.95], [0.1, c.G + 0.95]], "c1Shade", -1),
    blob([[c.Lh - 1.0, c.G], [c.Lh - 0.2, c.G], [c.Lh - 0.2, c.G + 0.95], [c.Lh - 1.0, c.G + 0.95]], "c1Shade", -1), line([[c.Lh * 0.82, c.G + 1.4], [c.Lh * 0.52, c.G + 2.25]], "c2", 0.34)] }),
  hightop: (c) => { const b = bootPts(c, { toeH: 1.25, vamp: 1.85 }, { frac: 0.2, wF: 1.0, wB: 1.0 }); const ax = shaftAxis(c);
    return { body: b.pts, sharp: [0, 1, 6, 7], bits: [band(c, 0, 0.5, "c2"), blob([[c.Lh + 0.6, c.G + 0.4], [c.Lh * 0.7, c.G + 0.4], [c.Lh * 0.72, c.G + 1.1], [c.Lh + 0.3, c.G + 1.0]], "c2", 1, 0.6),
      circ(...(lerp(c.A, b.top[1], 0.45) as [number, number]), 0.38, "c2", 1, 0.6), ...ticks(add(c.A, [0.6, -0.4]), add(b.top[0], [-0.35, -0.3]), 4, 0.6, [ax[1], -ax[0]], "c2", 0.16)] }; },
  flipflop: (c) => ({ body: lowPts(c, { toeH: 0.95, vamp: 1.15, collar: 1.2 }), fill: "skin", sharp: SH4, bits: [band(c, 0, 0.26, "c2"),
    line([[c.Lh * 0.82, c.G + 0.28], [c.Lh * 0.6, c.G + 1.05], [c.Lh * 0.35, c.G + 0.3]], "c1", 0.3), line([[c.Lh + 0.2, c.G + 0.75], [c.Lh + 0.05, c.G + 0.95]], "skinShade", 0.12)] }),
  moonboot: (c) => { const b = bootPts(c, { toeH: 2.1, vamp: 2.5, toeX: 0.7, heelBack: 0.3 }, { frac: 0.36, wF: 1.6, wB: 1.5, flare: 0.1 });
    return { body: b.pts, bits: [band(c, 0, 0.55, "c2"), band(c, 1.15, 1.25, "c1Shade", 0), band(c, 1.85, 1.95, "c1Shade", 0), line([lerp(c.A, b.top[0], 0.4), lerp(c.A, b.top[1], 0.4)], "c1Shade", 0.14),
      line([lerp(c.A, b.top[0], 0.75), lerp(c.A, b.top[1], 0.75)], "c1Shade", 0.14), line([[c.Lh * 0.5, c.G + 2.3], [c.Lh + 0.6, c.G + 1.6]], "rgba(255,255,255,0.6)", 0.2)] }; },
  chelsea: (c) => { const b = bootPts(c, { toeH: 1.05, vamp: 1.65, point: 0.25 }, { frac: 0.24, wF: 0.95, wB: 0.95 });
    const mid = lerp(c.A, lerp(b.top[0], b.top[1], 0.5), 0.55);
    return { body: b.pts, sharp: [0, 1, 6, 7], bits: [band(c, 0, 0.25, "c2"), blob([[mid[0] - 0.55, mid[1] + 0.9], [mid[0] + 0.55, mid[1] + 0.9], [mid[0], mid[1] - 1.0]], "c2", 1, 0.6),
      line([add(b.top[1], [0.1, -0.1]), add(b.top[1], [-0.15, 0.6]), add(b.top[1], [0.35, 0.5])], "c1Shade", 0.22, 2)] }; },
  espadrille: (c) => ({ body: lowPts(c, { toeH: 1.05, vamp: 1.35, collar: 1.3 }), sharp: SH4, bits: [band(c, 0.78, 0.92, "c3", 0), band(c, 0, 0.5, "c2"),
    ...Array.from({ length: 9 }, (_, i) => line([[-0.3 + (c.Lh + 0.9) * (i / 8), c.G + 0.05], [-0.1 + (c.Lh + 0.9) * (i / 8), c.G + 0.45]], "c2Shade", 0.12))] }),
  bunny: (c) => ({ body: lowPts(c, { toeH: 1.6, vamp: 1.9, collar: 1.7, toeX: 0.35, heelBack: 0.15 }), bits: [band(c, 0, 0.35, "c1Shade", 0.5),
    blob([[c.Lh * 0.45, c.G + 1.8], [c.Lh * 0.3, c.G + 3.6], [c.Lh * 0.12, c.G + 3.5], [c.Lh * 0.28, c.G + 1.75]], "c1", 2, 1), blob([[c.Lh * 0.4, c.G + 2.0], [c.Lh * 0.27, c.G + 3.3], [c.Lh * 0.2, c.G + 3.25], [c.Lh * 0.31, c.G + 2.0]], "c2", 2, 0),
    blob([[c.Lh * 0.62, c.G + 1.75], [c.Lh * 0.72, c.G + 3.5], [c.Lh * 0.55, c.G + 3.55], [c.Lh * 0.48, c.G + 1.8]], "c1", 2, 1), circ(c.Lh + 0.1, c.G + 1.15, 0.13, "ink", 2, 0), circ(c.Lh + 0.55, c.G + 0.7, 0.15, "c2", 2, 0.4)] }),
};

// ---------------------------------------------------------------- registry parts
const FW = (id: string, name: string, shape: string, tags: string[], cols: Record<string, string>, period?: string[]): Part => ({ id, category: "footwear", name, tags, layers: [], outfit: { torso: "c1" }, defaults: { shape, ...cols }, period });
export const FOOTWEAR: Part[] = [
  FW("FW_sneakers", "sneakers", "sneaker", ["modern", "casual", "school"], { c1: "#ece7dc", c2: "#ffffff", c3: "#3d6fb6" }),
  FW("FW_shoes", "oxford shoes", "oxford", ["formal", "office"], { c1: "#3a2a26", c2: "#1e1719" }),
  FW("FW_boots", "work boots", "workboot", ["work", "outdoor"], { c1: "#7a5434", c2: "#2e2620", c3: "#e2c58a" }),
  FW("FW_redshoes", "red mary janes", "maryjane", ["kid", "school", "fashion"], { c1: "#c0353a", c2: "#3a2026" }),
  FW("FW_ridingboots", "tall riding boots", "ridingboot", ["equestrian", "pirate", "period", "military"], { c1: "#2e2224", c2: "#5a3b2b" }, ["18th-century", "19th-century", "modern"]),
  FW("FW_heels", "high-heel pumps", "pump", ["formal", "fashion", "party"], { c1: "#1f1c24", c2: "#1f1c24" }),
  FW("FW_sandals", "strap sandals", "sandal", ["summer", "beach", "ancient"], { c1: "#8a5a34", c2: "#c49a6a" }),
  FW("FW_slippers", "fluffy slippers", "slipper", ["home", "sleepwear"], { c1: "#9fb7e0", c2: "#ffffff" }),
  FW("FW_clogs", "wooden clogs", "clog", ["farm", "european", "period"], { c1: "#a3433a", c2: "#c99a5e" }),
  FW("FW_flippers", "swim flippers", "flipper", ["beach", "diver", "comedy"], { c1: "#2a9d8f", c2: "#1d6f66" }),
  FW("FW_rollerskates", "roller skates", "rollerskate", ["retro", "sport", "1970s"], { c1: "#f2f0ea", c2: "#e0498b", c3: "#c9c2b5" }),
  FW("FW_wellies", "rain boots", "wellington", ["rain", "farm", "kid"], { c1: "#e8b923", c2: "#3b3a3f" }),
  FW("FW_cowboy", "cowboy boots", "cowboy", ["western", "ranch"], { c1: "#8a5332", c2: "#3e2618", c3: "#e7c98f" }),
  FW("FW_sabatons", "armoured sabatons", "sabaton", ["knight", "medieval", "fantasy"], { c1: "#a9b0ba", c2: "#6c7380" }, ["medieval"]),
  FW("FW_loafers", "penny loafers", "loafer", ["preppy", "office", "1950s"], { c1: "#6b3a26", c2: "#2a1c18" }),
  FW("FW_hiking", "hiking boots", "hiking", ["outdoor", "explorer"], { c1: "#8a6a43", c2: "#3a3430", c3: "#c0353a" }),
  FW("FW_elf", "curled-toe shoes", "elf", ["fantasy", "jester", "festive"], { c1: "#2f8a4c", c2: "#e2b64a" }),
  FW("FW_snowboots", "fur-cuff snow boots", "snowboot", ["winter", "arctic"], { c1: "#6b4a3a", c2: "#f4efe6", c3: "#3a3430" }),
  FW("FW_balletflats", "ballet flats", "balletflat", ["fashion", "school", "dance"], { c1: "#e9a3b4", c2: "#c96c84" }),
  FW("FW_cleats", "football cleats", "cleat", ["sport", "football"], { c1: "#2a2630", c2: "#f2f0ea", c3: "#f0c419" }),
  FW("FW_platforms", "platform shoes", "platform", ["1970s", "disco", "fashion"], { c1: "#c94f8a", c2: "#f2d24b", c3: "#ffffff" }, ["1970s"]),
  FW("FW_moccasins", "soft moccasins", "moccasin", ["casual", "outdoor"], { c1: "#b58a5c", c2: "#5a3b26" }),
  FW("FW_skiboots", "ski boots", "skiboot", ["winter", "sport"], { c1: "#3d6fb6", c2: "#2a2630", c3: "#f2f0ea" }),
  FW("FW_geta", "wooden geta", "geta", ["japanese", "traditional", "summer"], { c1: "#b9854f", c2: "#c0353a" }),
  FW("FW_hightops", "high-top sneakers", "hightop", ["modern", "street", "basketball"], { c1: "#c0353a", c2: "#f7f5f0" }),
  FW("FW_flipflops", "flip-flops", "flipflop", ["beach", "summer"], { c1: "#2f7fc0", c2: "#f0c419" }),
  FW("FW_moonboots", "puffy moon boots", "moonboot", ["winter", "space", "1980s"], { c1: "#c9ccd4", c2: "#6c7380" }),
  FW("FW_chelsea", "chelsea boots", "chelsea", ["fashion", "1960s", "office"], { c1: "#5a3a2a", c2: "#2a2224" }, ["1960s", "modern"]),
  FW("FW_espadrilles", "striped espadrilles", "espadrille", ["summer", "mediterranean"], { c1: "#f2f0ea", c2: "#d9c39a", c3: "#2d4a7a" }),
  FW("FW_bunny", "bunny slippers", "bunny", ["home", "kid", "comedy"], { c1: "#f4f0ea", c2: "#f2a7b8" }),
];
export const SHOES = D;
