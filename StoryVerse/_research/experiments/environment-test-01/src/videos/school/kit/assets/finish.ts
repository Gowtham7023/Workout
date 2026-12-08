// Garment FINISH toolkit (Phase 9H polish). Reusable detail layers in torso space, wrapped around the body, plus
// silhouette-extension trims, following the reference study (analysis/polish_refs/GARMENTS.md, items G2-G9, G13-G16):
//   - neck V reveal (shirt triangle at the neck under coats)            G3
//   - stitched belt with a big emblem buckle                             G4
//   - buttons v2 (gold or tone dot, ink ring, white highlight)           G5
//   - gold trim: front piping pair, hem band, wavy embroidery band      G6
//   - epaulettes with gold fringe                                        G7
//   - centre underskirt panel + dotted stomacher                         G8
//   - lace scallop collar                                                G9
//   - cross-collar bands and waist sash (robes)                          G13
//   - lamellar armour rows and a round chest plate                       G14
//   - stitched braces                                                    G15
//   - watch-chain swag and pocket welts                                  G16
//   - tone-line construction (pleats / folds / front opening, no ink)    G2
// Detail budget (reference): 5-8 elements for hero costumes, at most 4 for everyday clothes.
// Units: torso space (x in torso half-widths, y 0 shoulders .. 1 torso bottom; extensions continue below 1).
import { P, Multi, S, ell } from "../shape";
import { PartLayer } from "../types";
import { wrap } from "./outfits";

const L = (shapes: Multi[], fill: string | null, z = 1, extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, ...extra });
const W = (p: P[], closed = true) => wrap(p, closed);
const WB = (p: P[], closed = true) => wrap(p, closed, "back");
const line = (p: P[]) => wrap(p, false);
const R = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const AS = 0.42; // torso-space aspect: y spans the torso length, so round things use ry = rx * AS
const rr = (cx: number, cy: number, w: number, h: number, r: number, n = 3): P[] => { const o: P[] = []; const c: [number, number, number][] = [[cx + w - r, cy - h + r, -90], [cx + w - r, cy + h - r, 0], [cx - w + r, cy + h - r, 90], [cx - w + r, cy - h + r, 180]];
  for (const [x, y, a0] of c) for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; o.push([x + Math.cos(a) * r, y + Math.sin(a) * r * AS * 2.2]); } return o; };
const star = (cx: number, cy: number, r: number): P[] => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q * AS * 1.6] as P; });

/** G3: shirt triangle at the neck (draw before the coat layers) */
export const neckV = (fill = "white", w = 0.36, d = 0.34): PartLayer[] => [L([W([[-w, -0.1], [w, -0.1], [0, d]])], fill, 0.9, { ink: 0.6 }),
  L([W([[-w * 0.95, -0.08], [-0.02, 0.02], [-w * 0.5, 0.16]]), W([[w * 0.95, -0.08], [0.02, 0.02], [w * 0.5, 0.16]])], fill, 0.95, { ink: 0.6 })];
/** G4: stitched belt (front + back) with a big rounded buckle and an emblem */
export const bigBelt = (y = 0.76, belt = "c4", emblem: "star" | "plain" = "star"): PartLayer[] => [
  L([W(R(-1.2, y, 1.2, y + 0.1)), WB(R(-1.2, y, 1.2, y + 0.1))], belt, 2.6, { ink: 0.6 }),
  L([line([[-1.15, y + 0.05], [-0.2, y + 0.05]]), line([[0.2, y + 0.05], [1.15, y + 0.05]])], belt + "Shade", 2.65, { kind: "stroke", width: 0.012 }),
  L([W(rr(0, y + 0.05, 0.2, 0.075, 0.04))], "metal", 2.7, { ink: 0.8 }),
  L([W(rr(0, y + 0.05, 0.13, 0.045, 0.025))], "metalShade", 2.72, { ink: 0 }),
  ...(emblem === "star" ? [L([W(star(0, y + 0.05, 0.065))], "metal", 2.74, { ink: 0.4 })] : [])];
/** G5: buttons v2 (columns of gold dots with an ink ring and a white highlight) */
export const buttons2 = (xs: number[], ys: number[], fill = "metal", r = 0.05): PartLayer[] => {
  const dots = xs.flatMap((x) => ys.map((y) => W(ell(x, y, r, r * AS * 1.5, 10)))), hl = xs.flatMap((x) => ys.map((y) => W(ell(x - r * 0.3, y - r * 0.25, r * 0.3, r * 0.3 * AS * 1.5, 6))));
  return [L(dots, fill, 3.1, { ink: 0.6 }), L(hl, "white", 3.15, { ink: 0 })];
};
/** G6: gold piping down the front opening, a hem band and an optional wavy embroidery band */
export const piping = (x = 0.06, y0 = 0.0, y1 = 1.06, fill = "metal"): PartLayer => L([line([[-x, y0], [-x, y1]]), line([[x, y0], [x, y1]])], fill, 2.9, { kind: "stroke", width: 0.022 });
export const hemTrim = (y = 0.94, fill = "metal", h = 0.035): PartLayer => L([W(R(-1.2, y, 1.2, y + h)), WB(R(-1.2, y, 1.2, y + h))], fill, 2.8, { ink: 0 });
export const wavyBand = (y = 0.86, fill = "metal", amp = 0.025): PartLayer => L([line(Array.from({ length: 49 }, (_, i) => [-1.2 + (2.4 * i) / 48, y + Math.sin(i * 1.1) * amp] as P)), wrap(Array.from({ length: 49 }, (_, i) => [-1.2 + (2.4 * i) / 48, y + Math.sin(i * 1.1) * amp] as P), false, "back")], fill, 2.85, { kind: "stroke", width: 0.02 });
/** G7: epaulettes: a gold bar on each shoulder with a row of fringe dashes */
export const epaulettes = (fill = "metal"): PartLayer[] => [
  L([W([[-1.0, -0.12], [-0.56, -0.12], [-0.6, 0.02], [-1.04, 0.04]]), W([[1.0, -0.12], [0.56, -0.12], [0.6, 0.02], [1.04, 0.04]])], fill, 3.3, { ink: 0.7 }),
  L([...[-0.98, -0.88, -0.78, -0.68, -0.6].map((x) => line([[x, 0.03], [x - 0.01, 0.11]])), ...[0.98, 0.88, 0.78, 0.68, 0.6].map((x) => line([[x, 0.03], [x + 0.01, 0.11]]))], fill, 3.25, { kind: "stroke", width: 0.03 })];
/** braid frogging across the chest (hussar / bandmaster / ringmaster) */
export const frogging = (n = 4, y0 = 0.2, dy = 0.14, w = 0.5, fill = "metal"): PartLayer => L(Array.from({ length: n }, (_, i) => line([[-w, y0 + i * dy], [-0.06, y0 + i * dy + 0.015], [0.06, y0 + i * dy + 0.015], [w, y0 + i * dy]])), fill, 3.0, { kind: "stroke", width: 0.03 });
/** G8: centre panel (underskirt / plastron) and a dotted stomacher */
export const centrePanel = (fill = "white", w = 0.2, y0 = 0.3, y1 = 1.06): PartLayer => L([W([[-w * 0.6, y0], [w * 0.6, y0], [w, y1], [-w, y1]])], fill, 1.6, { ink: 0.5 });
export const stomacher = (fill = "c3", dot = "metal"): PartLayer[] => [L([W([[-0.2, 0.06], [0.2, 0.06], [0.1, 0.5], [-0.1, 0.5]])], fill, 1.65, { ink: 0.5 }),
  L([0.12, 0.22, 0.32, 0.42].flatMap((y) => [-0.06, 0.06].map((x) => W(ell(x * (1 - y), y, 0.022, 0.022 * AS * 1.5, 6)))), dot, 1.7, { ink: 0 })];
/** G9: lace scallop collar */
export const laceCollar = (fill = "white", n = 7, w = 0.5): PartLayer => L([W([...Array.from({ length: n * 4 + 1 }, (_, i) => { const t = i / (n * 4), x = -w + 2 * w * t; return [x, 0.02 + 0.07 * Math.abs(Math.sin(t * n * Math.PI)) + 0.06 * (1 - Math.abs(x) / w)] as P; }), [w, -0.12], [-w, -0.12]])], fill, 3.4, { ink: 0.6 });
/** G13: cross-collar bands and a waist sash */
export const crossCollar = (fill = "white"): PartLayer => L([W([[-0.46, -0.1], [-0.3, -0.1], [0.24, 0.5], [0.1, 0.56]]), W([[0.46, -0.1], [0.3, -0.1], [0.06, 0.26], [-0.04, 0.16]])], fill, 2.1, { ink: 0.6 });
export const sashBand = (y = 0.56, fill = "c2", h = 0.12): PartLayer => L([W(R(-1.2, y, 1.2, y + h)), WB(R(-1.2, y, 1.2, y + h))], fill, 2.6, { ink: 0.5, shade: true });
/** G14: lamellar rows and a round chest plate */
export const lamellar = (fill = "metal", y0 = 0.1, y1 = 0.7): PartLayer[] => { const rows: Multi[] = []; let j = 0;
  for (let y = y0; y <= y1; y += 0.09, j++) for (let x = -1.1 + (j % 2) * 0.09; x <= 1.1; x += 0.18) { rows.push(W(rr(x, y, 0.08, 0.035, 0.025))); rows.push(WB(rr(x, y, 0.08, 0.035, 0.025))); }
  return [L(rows, fill, 1.4, { ink: 0.45 })]; };
export const chestPlate = (fill = "metal", ring = "c2"): PartLayer[] => [L([W(ell(0, 0.32, 0.26, 0.26 * AS * 1.6, 18))], fill, 2.4, { ink: 0.7, shade: true }), L([W(ell(0, 0.32, 0.16, 0.16 * AS * 1.6, 14))], ring, 2.45, { ink: 0.5 })];
/** G15: stitched braces */
export const braces2 = (fill = "c4"): PartLayer[] => [L([line([[-0.42, -0.06], [-0.36, 1.0]]), line([[0.42, -0.06], [0.36, 1.0]]), wrap([[-0.42, -0.06], [0, 0.4], [0.42, -0.06]], false, "back"), wrap([[0, 0.4], [0, 1.0]], false, "back")], fill, 2.6, { kind: "stroke", width: 0.07 }),
  L([W(R(-0.43, 0.94, -0.31, 1.02)), W(R(0.31, 0.94, 0.43, 1.02))], "metal", 2.65, { ink: 0.4 })];
/** G16: watch-chain swag of beads + two pocket welts */
export const watchChain = (fill = "metal"): PartLayer[] => [L(Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = -0.5 + t, y = 0.66 + 0.1 * Math.sin(t * Math.PI); return W(ell(x, y, 0.018, 0.018 * AS * 1.6, 6)); }), fill, 3.2, { ink: 0.3 }),
  L([W(R(-0.6, 0.62, -0.4, 0.65)), W(R(0.4, 0.62, 0.6, 0.65))], fill, 3.15, { ink: 0.3 })];
/** G2: tone lines (pleats and folds) on a silhouette extension, per view, no ink */
export const pleats = (n = 5, y0 = 0.95, y1 = 1.85, spread = 1.0, fill = "c1Shade"): PartLayer => {
  const xs = Array.from({ length: n }, (_, i) => -0.7 + (1.4 * i) / (n - 1));
  const per = (k: number): Multi[] => xs.map((x) => ({ front: S([[x * 0.9 * k, y0], [x * (1.1 + spread * 0.25) * k, y1]], false), q: S([[x * 0.85 * k + 0.05, y0], [x * (1.0 + spread * 0.2) * k + 0.08, y1]], false), side: S([[x * 0.5 * k, y0], [x * 0.6 * k, y1]], false), back: S([[-x * 0.9 * k, y0], [-x * (1.1 + spread * 0.25) * k, y1]], false) }));
  return L(per(1), fill, -0.9, { kind: "stroke", width: 0.02 });
};
/** gold trim along the hem of a silhouette extension (gowns, robes, coats), per view */
export const extHemTrim = (y: number, w = 1.0, fill = "metal", side = 0.7): PartLayer => L([{ front: S([[-w, y], [w, y]], false), q: S([[-w * 0.95, y], [w * 0.95, y]], false), side: S([[-side, y], [side, y]], false), back: S([[-w, y], [w, y]], false) }], fill, -0.85, { kind: "stroke", width: 0.05 });
/** a contrasting centre panel down a skirt extension (underskirt showing at the front) */
export const extPanel = (y0: number, y1: number, w0 = 0.18, w1 = 0.36, fill = "white"): PartLayer => L([{ front: S([[-w0, y0], [w0, y0], [w1, y1 - 0.03], [-w1, y1 - 0.03]], true, [0, 1, 2, 3]), q: S([[0.12 - w0, y0], [0.12 + w0, y0], [0.15 + w1, y1 - 0.03], [0.15 - w1, y1 - 0.03]], true, [0, 1, 2, 3]), side: null, back: null }], fill, -0.88, { ink: 0.5 });
