// Wardrobe: the outfit GARMENT TEMPLATE SYSTEM (Phase 9H, expansion batch 5). Original designs.
// An outfit = a garment BASE (cut / construction: neckline, closure, collar, layering, silhouette extension)
//           + a fabric PATTERN (printed / woven surface: stripes, plaid, dots, ...)
//           + optional DETAILS (pocket, emblem, belt, tie, suspenders, zip, number badge, ...)
//           + a curated PALETTE (default colours; a different palette alone never makes a new outfit).
// Everything is authored once on the front of the torso and wrapped around it (`wrap`), so every outfit works in all
// four views. Silhouette extensions (skirts, coat tails, robes, gowns, capes) are authored per view.
// Uniqueness: every generated outfit has a distinct (base, pattern, details) signature; the validator also compares
// the rendered geometry. Torso space: x in torso half-widths, y 0 (shoulders) .. 1 (torso bottom).
import { P, Multi, S, ell } from "../shape";
import { Part, PartLayer } from "../types";
import { wrap, topC } from "./outfits";
import { oneSided } from "../side";
import * as FIN from "./finish";

const L = (shapes: Multi[], fill: string | null, z = 1, extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, ...extra });
const R = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const mir = (p: P[]): P[] => p.map(([x, y]) => [-x, y] as P).reverse();
const line = (pts: P[]) => wrap(pts, false);
const per = (f1: P[], q1: P[], s1: P[], sharp = false): Multi => { const f = topC(f1)!, q = topC(q1)!, s = topC(s1)!; const sh = (p: P[]) => ({ pts: p, closed: true, sharp: sharp ? p.map((_, i) => i) : undefined });
  return { front: sh(f), q: sh(q), side: sh(s), back: sh(f.map(([x, y]) => [-x, y] as P)) }; };

// ---------------------------------------------------------------- building blocks
const crew = (fill = "c1Shade") => L([wrap(ell(0, -0.04, 0.34, 0.14, 14))], fill, 1, { ink: 0.7 });
const vneck = (w: number, d: number, fill = "white") => L([wrap([[-w, -0.1], [w, -0.1], [w * 0.55, 0.02], [0, d], [-w * 0.55, 0.02]])], fill, 1, { ink: 0.6 });
const scoop = (w: number, d: number, fill = "skin") => L([wrap([[-w, -0.1], [w, -0.1], [w * 0.9, d * 0.6], [0, d], [-w * 0.9, d * 0.6]])], fill, 1, { ink: 0.6 });
const pointCollar = (fill = "white", z = 2.2) => L([wrap([[-0.38, -0.08], [-0.03, 0.0], [-0.28, 0.2]]), wrap([[0.38, -0.08], [0.03, 0.0], [0.28, 0.2]])], fill, z, { ink: 0.7, shade: true });
const roundCollar = (fill = "white") => L([wrap([[-0.4, -0.06], [-0.02, 0.0], [-0.08, 0.14], [-0.3, 0.16]]), wrap([[0.4, -0.06], [0.02, 0.0], [0.08, 0.14], [0.3, 0.16]])], fill, 2.2, { ink: 0.7 });
const placket = (y0: number, y1: number, n: number, fill = "white") => [L([line([[0, y0], [0, y1]])], "c1Shade", 1.5, { kind: "stroke", width: 0.025 }),
  L(Array.from({ length: n }, (_, i) => wrap(ell(0.0, y0 + 0.06 + ((y1 - y0 - 0.1) * i) / Math.max(1, n - 1), 0.032, 0.034, 8))), fill, 1.6, { ink: 0.4 })];
const zip = (y0 = 0.0, y1 = 1.0) => L([line([[0, y0], [0, y1]])], "metal", 1.6, { kind: "stroke", width: 0.03 });
const pocket = (x: number, y: number, w = 0.26, h = 0.2, fill = "c1Shade") => L([wrap(R(x - w / 2, y, x + w / 2, y + h))], fill, 1.4, { ink: 0.5 });
const hemBand = (fill = "c1Shade", y = 0.9) => L([wrap(R(-1.2, y, 1.2, 1.05))], fill, 1.2, { ink: 0.4 });
const lapels = (len: number, fill = "c1", w = 0.5) => L([wrap([[0.06, -0.06], [w, -0.06], [w * 0.92, 0.16], [w * 0.48, 0.34], [0.08, len]]), wrap([[-0.06, -0.06], [-w, -0.06], [-w * 0.92, 0.16], [-w * 0.48, 0.34], [-0.08, len]])], fill, 3, { ink: 0.7, shade: true });
const tie = (len = 0.6, fill = "c2") => L([wrap([[-0.06, 0.02], [0.06, 0.02], [0.1, len - 0.1], [0, len], [-0.1, len - 0.1]])], fill, 2.4, { ink: 0.6, shade: true });
const bowtie = (fill = "c2") => L([wrap([[0, 0.04], [-0.18, -0.04], [-0.18, 0.12], [0, 0.04], [0.18, -0.04], [0.18, 0.12]])], fill, 2.5, { ink: 0.6 });
const belt = (y: number, fill = "c4", h = 0.08) => [L([wrap(R(-1.2, y, 1.2, y + h))], fill, 2.6, { ink: 0.5 }), L([wrap(R(-0.08, y - 0.01, 0.08, y + h + 0.01))], "metal", 2.7, { ink: 0.5 })];
const sash = (y: number, fill = "c2", h = 0.12) => L([wrap(R(-1.2, y, 1.2, y + h))], fill, 2.6, { ink: 0.5, shade: true });
const hoodBack = (fill = "c1Shade") => L([wrap([[-0.6, 0.02], [0, 0.42], [0.6, 0.02], [0.4, 0.3], [-0.4, 0.3]], true, "back")], fill, 1, { ink: 0.6 });
const seam = () => L([wrap([[0, 0.05], [0, 0.98]], false, "back")], "c1Shade", 1, { kind: "stroke", width: 0.03 });
const star = (cx: number, cy: number, r: number): P[] => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as P; });
const heart = (cx: number, cy: number, r: number): P[] => [[cx, cy + r], [cx - r, cy - r * 0.1], [cx - r * 0.6, cy - r * 0.8], [cx, cy - r * 0.35], [cx + r * 0.6, cy - r * 0.8], [cx + r, cy - r * 0.1]];
const diamond = (cx: number, cy: number, w: number, h: number): P[] => [[cx, cy - h], [cx + w, cy], [cx, cy + h], [cx - w, cy]];

// silhouette extensions (per view): skirts, coat tails, gowns, robes, ponchos
export const skirtExt = (top: number, hem: number, flare: number, fill = "c1", sharp = false): PartLayer => L([per(
  [[-0.94, top], [0.94, top], [0.94 + flare, hem - 0.08], [0.6, hem], [0, hem + 0.02], [-0.6, hem], [-0.94 - flare, hem - 0.08]],
  [[-0.86, top], [0.9, top], [0.9 + flare * 0.95, hem - 0.1], [0.6, hem - 0.02], [-0.2, hem], [-0.9, hem - 0.04], [-0.86 - flare * 0.85, hem - 0.12]],
  [[-0.6, top], [0.64, top], [0.64 + flare * 0.8, hem - 0.08], [0.4, hem], [-0.1, hem + 0.02], [-0.6, hem - 0.02], [-0.6 - flare * 0.8, hem - 0.1]], sharp)], fill, -1, { shade: true });
/** evening gown: fitted to the hip, then a wide flare with a scalloped hem; a short train in profile */
export const gownExt = (): PartLayer[] => [L([per(
  [[-0.9, 0.56], [0.9, 0.56], [1.0, 0.85], [1.3, 1.35], [1.62, 1.9], [1.1, 1.98], [0.55, 1.92], [0, 1.99], [-0.55, 1.92], [-1.1, 1.98], [-1.62, 1.9], [-1.3, 1.35], [-1.0, 0.85]],
  [[-0.82, 0.56], [0.86, 0.56], [0.96, 0.85], [1.25, 1.35], [1.55, 1.9], [1.05, 1.97], [0.45, 1.92], [-0.15, 1.99], [-0.7, 1.93], [-1.2, 1.97], [-1.62, 1.92], [-1.3, 1.38], [-0.95, 0.86]],
  [[-0.6, 0.56], [0.64, 0.56], [0.74, 0.88], [0.92, 1.4], [1.12, 1.9], [0.6, 1.97], [0.1, 1.95], [-0.5, 1.98], [-1.1, 1.97], [-1.8, 1.96], [-1.45, 1.75], [-1.0, 1.3], [-0.72, 0.88]])], "c1", -1, { shade: true }),
  L([{ front: S([[-0.45, 1.0], [-0.7, 1.9]], false), q: S([[-0.5, 1.0], [-0.8, 1.9]], false), side: S([[-0.4, 1.0], [-1.0, 1.9]], false), back: S([[0.45, 1.0], [0.7, 1.9]], false) },
     { front: S([[0.45, 1.0], [0.7, 1.9]], false), q: S([[0.4, 1.0], [0.6, 1.9]], false), side: S([[0.3, 1.0], [0.5, 1.9]], false), back: S([[-0.45, 1.0], [-0.7, 1.9]], false) }], "c1Shade", -0.9, { kind: "stroke", width: 0.03 })];
/** long robe: a straight column to the ankles, front opening line and a contrast hem band */
export const robeExt = (): PartLayer[] => [L([per(
  [[-0.92, 0.7], [0.92, 0.7], [1.02, 1.3], [1.08, 1.95], [0.5, 1.97], [0, 1.98], [-0.5, 1.97], [-1.08, 1.95], [-1.02, 1.3]],
  [[-0.85, 0.7], [0.9, 0.7], [1.0, 1.3], [1.06, 1.95], [0.5, 1.97], [-0.1, 1.98], [-0.6, 1.97], [-1.04, 1.95], [-0.96, 1.3]],
  [[-0.6, 0.7], [0.64, 0.7], [0.72, 1.3], [0.78, 1.95], [0.35, 1.97], [-0.05, 1.98], [-0.4, 1.97], [-0.8, 1.95], [-0.7, 1.3]], true)], "c1", -1, { shade: true }),
  L([per([[-1.07, 1.8], [1.07, 1.8], [1.08, 1.95], [-1.08, 1.95]], [[-1.03, 1.8], [1.05, 1.8], [1.06, 1.95], [-1.04, 1.95]], [[-0.79, 1.8], [0.77, 1.8], [0.78, 1.95], [-0.8, 1.95]], true)], "c2", -0.95, { ink: 0.5 }),
  L([{ front: S([[0.1, 0.7], [0.12, 1.96]], false), q: S([[0.3, 0.7], [0.34, 1.96]], false), side: null, back: null }], "c1Shade", -0.9, { kind: "stroke", width: 0.035 })];
/** coat skirt: starts just above the torso hem (no visible seam band mid-torso), straight flared hem, front opening line */
const coatExt = (hem: number, fill = "c1"): PartLayer => skirtExt(0.88, hem, 0.12, fill, true);
const coatOpen = (hem: number): PartLayer => L([{ front: S([[0, 0.86], [0, hem - 0.02]], false), q: S([[0.26, 0.86], [0.3, hem - 0.04]], false), side: null, back: null }], "c1Shade", -0.9, { kind: "stroke", width: 0.03 });
const ponchoExt = (fill = "c1"): PartLayer => L([per([[-1.0, 0.05], [1.0, 0.05], [1.5, 0.85], [0, 1.25], [-1.5, 0.85]], [[-0.9, 0.05], [0.95, 0.05], [1.4, 0.82], [0.2, 1.22], [-1.35, 0.85]], [[-0.62, 0.05], [0.66, 0.05], [1.0, 0.85], [0.0, 1.2], [-1.0, 0.85]], true)], fill, -1, { shade: true });

// ---------------------------------------------------------------- patterns (fabric surface, clipped to the torso)
type Pat = { id: string; name: string; top?: boolean; layers: (y0: number, y1: number) => PartLayer[] };
const grid = (dx: number, dy: number, f: (x: number, y: number, i: number, j: number) => P[] | null, x0 = -1.1, x1 = 1.1, y0 = -0.05, y1 = 1.05): Multi[] => {
  // rows sit on one global lattice (origin y 0.04), so the torso copy and the skirt copy of a print line up at the waist
  const o: Multi[] = []; let j = Math.ceil((y0 - 0.04) / dy - 1e-6); for (let y = 0.04 + j * dy; y <= y1 + 1e-6; y += dy, j++) { let i = 0; for (let x = x0 + (Math.abs(j) % 2 ? dx / 2 : 0); x <= x1 + 1e-6; x += dx, i++) { const p = f(x, y, i, j); if (p) o.push(...W2(p)); } } return o; };
/** torso space is anisotropic (y spans the torso length, x a half-width, about 2.4x shorter on screen): squash y so prints stay round */
const AS = 0.42, sq = (pts: P[], cy: number): P[] => pts.map(([x, y]) => [x, cy + (y - cy) * AS] as P);
const gridSq = (dx: number, dy: number, f: (x: number, y: number, i: number, j: number) => P[] | null, x0: number, x1: number, y0: number, y1: number): Multi[] => {
  const o: Multi[] = []; let j = Math.ceil((y0 - 0.04) / dy - 1e-6); for (let y = 0.04 + j * dy; y <= y1 + 1e-6; y += dy, j++) { let i = 0; for (let x = x0; x <= x1 + 1e-6; x += dx, i++) { const p = f(x, y, i, j); if (p) o.push(...W2(p)); } } return o; };
const rnd = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); };
// every pattern is generated for a y range: the torso (-0.1 .. 1.05) and, for garments with a c1 skirt / hem / gown,
// the extension (0.5 .. 2.05, drawn by the renderer inside the extension, slightly widened) so prints continue down the skirt
// fabric prints cover the whole body: every print shape is wrapped onto the front AND the back half of the torso
const W2 = (pts: P[], closed = true): Multi[] => [wrap(pts, closed, "front"), wrap(pts, closed, "back")];
const L2 = (pts: P[]): Multi[] => W2(pts, false);
const Lp = (shapes: (Multi | Multi[])[], fill: string | null, z = 1, extra: Partial<PartLayer> = {}): PartLayer => L(shapes.flat(), fill, z, extra);
const rows = (a: number, b: number, step: number, off = 0) => { const o: number[] = []; for (let y = Math.ceil((a - off) / step) * step + off; y <= b + 1e-6; y += step) o.push(y); return o; };
const cols = (step: number, from = -1.2, to = 1.2) => { const o: number[] = []; for (let x = from; x <= to + 1e-6; x += step) o.push(x); return o; };
const PATS: Pat[] = [
  { id: "solid", name: "plain", layers: () => [] },
  { id: "stripes", name: "striped", layers: (a, b) => [Lp(rows(a, b, 0.17, 0.06).map((y) => W2(R(-1.2, y, 1.2, y + 0.07))), "c3", 0.6, { ink: 0 })] },
  { id: "pinstripe", name: "pinstriped", layers: (a, b) => [Lp(cols(0.2, -1.0, 1.0).map((x) => L2([[x, a], [x, b]])), "c3", 0.6, { kind: "stroke", width: 0.012 })] },
  { id: "vstripes", name: "candy-striped", layers: (a, b) => [Lp(cols(0.4, -1.05, 0.95).map((x) => W2(R(x, a, x + 0.15, b))), "c3", 0.6, { ink: 0 })] },
  { id: "plaid", name: "plaid", layers: (a, b) => [Lp(rows(a, b, 0.26, 0.1).map((y) => W2(R(-1.2, y, 1.2, y + 0.08))), "c1Shade", 0.6, { ink: 0 }), Lp(cols(0.4, -1.0, 1.0).map((x) => W2(R(x, a, x + 0.08, b))), "c1Shade", 0.62, { ink: 0 }),
    Lp(rows(a, b, 0.26, 0.23).map((y) => L2([[-1.2, y], [1.2, y]])), "c3", 0.64, { kind: "stroke", width: 0.014 }), Lp(cols(0.4, -0.8, 1.0).map((x) => L2([[x, a], [x, b]])), "c3", 0.64, { kind: "stroke", width: 0.014 })] },
  { id: "gingham", name: "gingham", layers: (a, b) => [Lp(gridSq(0.24, 0.24 * AS, (x, y, i, j) => ((i + j) % 2 ? R(x - 0.12, y - 0.12 * AS, x + 0.12, y + 0.12 * AS) : null), -1.08, 1.08, a + 0.1, b), "c3", 0.6, { ink: 0 })] },
  { id: "dots", name: "polka-dot", layers: (a, b) => [Lp(grid(0.3, 0.13, (x, y) => ell(x, y, 0.07, 0.07 * AS, 12), -1.0, 1.0, a + 0.16, b), "c3", 0.6, { ink: 0 })] },
  { id: "chevron", name: "chevron", layers: (a, b) => [Lp(rows(a, b, 0.25, 0.12).map((y0) => L2(Array.from({ length: 13 }, (_, k) => [-1.2 + k * 0.2, y0 + (k % 2 ? 0.08 : 0)] as P))), "c3", 0.6, { kind: "stroke", width: 0.05 })] },
  { id: "colorblock", name: "colour-block", layers: (a, b) => [Lp([W2(R(-1.2, Math.max(a, 0.5), 1.2, b))], "c2", 0.6, { ink: 0.5 })] },
  { id: "stars", name: "star-print", layers: (a, b) => [Lp(grid(0.4, 0.17, (x, y) => sq(star(x, y, 0.09), y), -1.0, 1.0, a + 0.18, b - 0.05), "c3", 0.6, { ink: 0 })] },
  { id: "hearts", name: "heart-print", layers: (a, b) => [Lp(grid(0.4, 0.17, (x, y) => sq(heart(x, y, 0.085), y), -1.0, 1.0, a + 0.18, b - 0.05), "c3", 0.6, { ink: 0 })] },
  { id: "camo", name: "camo", layers: (a, b) => { const n = Math.round((b - a) * 13), m = Math.round((b - a) * 9); return [Lp(Array.from({ length: n }, (_, k) => W2(ell(-1.0 + rnd(k + 1) * 2.0, a + 0.1 + rnd(k + 31) * (b - a - 0.1), 0.12 + rnd(k + 7) * 0.1, 0.07 + rnd(k + 9) * 0.06, 10, rnd(k + 3) * 3))), "c3", 0.6, { ink: 0 }),
    Lp(Array.from({ length: m }, (_, k) => W2(ell(-1.0 + rnd(k + 51) * 2.0, a + 0.1 + rnd(k + 71) * (b - a - 0.1), 0.1 + rnd(k + 17) * 0.08, 0.06 + rnd(k + 19) * 0.05, 10, rnd(k + 13) * 3))), "c4", 0.62, { ink: 0 })]; } },
  { id: "floral", name: "floral", layers: (a, b) => [Lp(grid(0.38, 0.15, (x, y) => sq(Array.from({ length: 15 }, (_, k) => { const t = (k / 15) * Math.PI * 2, r = 0.09 * (0.7 + 0.3 * Math.abs(Math.cos(t * 2.5))); return [x + Math.cos(t) * r, y + Math.sin(t) * r] as P; }), y), -1.0, 1.0, a + 0.18, b - 0.05), "c3", 0.6, { ink: 0 }), Lp(grid(0.38, 0.15, (x, y) => ell(x, y, 0.03, 0.03 * AS, 8), -1.0, 1.0, a + 0.18, b - 0.05), "c4", 0.62, { ink: 0 })] },
  { id: "argyle", name: "argyle", layers: (a, b) => [Lp(grid(0.4, 0.2, (x, y) => diamond(x, y, 0.2, 0.2), -1.0, 1.0, a + 0.2, b - 0.05), "c3", 0.6, { ink: 0 }), Lp(cols(0.4, -1.1, 0.9).map((x) => L2([[x, a + 0.05], [x + 0.4 * (b - a) / 1.1, b]])), "c4", 0.62, { kind: "stroke", width: 0.012 })] },
  { id: "raglan", name: "two-tone", top: true, layers: () => [Lp([W2([[-1.2, -0.12], [1.2, -0.12], [1.2, 0.3], [0.45, 0.02], [0, -0.02], [-0.45, 0.02], [-1.2, 0.3]])], "c2", 0.6, { ink: 0.5 })] },
  { id: "chestband", name: "chest-band", top: true, layers: () => [Lp([W2(R(-1.2, 0.26, 1.2, 0.42))], "c3", 0.6, { ink: 0.4 }), Lp([W2(R(-1.2, 0.44, 1.2, 0.48))], "c2", 0.62, { ink: 0 })] },
  { id: "checker", name: "checkerboard", layers: (a, b) => [Lp(gridSq(0.36, 0.36 * AS, (x, y, i, j) => ((i + j) % 2 ? null : R(x - 0.18, y - 0.18 * AS, x + 0.18, y + 0.18 * AS)), -1.08, 1.08, a + 0.12, b), "c3", 0.6, { ink: 0 })] },
];
export const PATTERN_IDS = PATS.map((p) => p.id);

// ---------------------------------------------------------------- details
type Det = "pocket" | "emblem" | "belt" | "tie" | "bowtie" | "suspenders" | "badge" | "hem" | "scarf" | "pockets2";
const DET: Record<Det, { name: string; layers: () => PartLayer[] }> = {
  pocket: { name: "pocket", layers: () => [pocket(0.48, 0.28)] },
  pockets2: { name: "patch pockets", layers: () => [pocket(-0.5, 0.66, 0.34, 0.22), pocket(0.5, 0.66, 0.34, 0.22)] },
  emblem: { name: "emblem", layers: () => [L([wrap(sq(star(-0.46, 0.34, 0.16), 0.34))], "c4", 2.8, { ink: 0.4 })] },
  belt: { name: "belted", layers: () => belt(0.78) },
  tie: { name: "with tie", layers: () => [tie(0.58)] },
  bowtie: { name: "bow-tie", layers: () => [bowtie()] },
  suspenders: { name: "braces", layers: () => [L([line([[-0.42, -0.06], [-0.36, 1.0]]), line([[0.42, -0.06], [0.36, 1.0]])], "c4", 2.6, { kind: "stroke", width: 0.06 })] },
  badge: { name: "badge", layers: () => [L([wrap(ell(0.46, 0.34, 0.16, 0.16 * AS, 14))], "c4", 2.8, { ink: 0.5 }), L([wrap(ell(0.46, 0.34, 0.08, 0.08 * AS, 10))], "white", 2.85, { ink: 0 })] },
  hem: { name: "banded", layers: () => [hemBand("c2", 0.9)] },
  scarf: { name: "neckerchief", layers: () => [L([wrap([[-0.3, -0.06], [0.3, -0.06], [0.0, 0.3]])], "c4", 2.9, { ink: 0.6, shade: true })] },
};

// ---------------------------------------------------------------- garment bases (33)
type Base = { id: string; name: string; tags: string[]; period?: string[]; torso?: string; layers: (d: Set<Det>) => PartLayer[]; extend?: () => PartLayer[]; pats: string[]; dets: Det[][] };
const EVERY = ["solid", "stripes", "pinstripe", "vstripes", "plaid", "gingham", "dots", "chevron", "colorblock", "stars", "hearts", "camo", "floral", "argyle", "raglan", "chestband", "checker"];
const SHIRTY = ["solid", "stripes", "pinstripe", "vstripes", "plaid", "gingham", "dots", "floral", "checker", "colorblock", "raglan", "chestband"];
const COATY = ["solid", "pinstripe", "plaid", "gingham", "chestband", "colorblock", "camo", "argyle", "raglan", "checker", "stripes", "dots"];
const DRESSY = ["solid", "dots", "floral", "stripes", "gingham", "hearts", "stars", "plaid", "chevron", "colorblock", "checker", "argyle", "raglan"];
const BASES: Base[] = [
  { id: "tee", name: "t-shirt", tags: ["casual", "modern", "unisex"], layers: () => [crew(), seam()], pats: EVERY, dets: [[], ["pocket"], ["emblem"], ["badge"]] },
  { id: "vtee", name: "v-neck tee", tags: ["casual", "modern", "unisex"], layers: () => [vneck(0.3, 0.3, "skin"), seam()], pats: EVERY, dets: [[], ["pocket"], ["emblem"]] },
  { id: "longtee", name: "long-sleeve top", tags: ["casual", "modern", "unisex"], layers: () => [crew(), hemBand("c1Shade", 0.94), seam()], pats: EVERY, dets: [[], ["emblem"], ["badge"]] },
  { id: "polo", name: "polo shirt", tags: ["casual", "sport", "preppy"], layers: () => [pointCollar("c1", 2.2), ...placket(0.0, 0.3, 3), seam()], pats: SHIRTY, dets: [[], ["emblem"], ["pocket"]] },
  { id: "shirt", name: "button-up shirt", tags: ["office", "casual", "unisex"], layers: () => [pointCollar("c1", 2.2), ...placket(0.0, 1.0, 6), seam()], pats: SHIRTY, dets: [[], ["pocket"], ["tie"], ["bowtie"], ["suspenders"]] },
  { id: "blouse", name: "collared blouse", tags: ["female", "office", "school"], layers: () => [roundCollar(), ...placket(0.06, 0.7, 4)], extend: () => [skirtExt(0.56, 1.34, 0.32, "c2")], pats: DRESSY, dets: [[], ["bowtie"], ["belt"]] },
  { id: "tank", name: "tank top", tags: ["summer", "sport", "casual"], layers: () => [scoop(0.4, 0.3), L([wrap([[-1.2, -0.12], [-0.62, -0.12], [-0.72, 0.36], [-1.2, 0.4]]), wrap([[1.2, -0.12], [0.62, -0.12], [0.72, 0.36], [1.2, 0.4]])], "skin", 1.1, { ink: 0.6 })], pats: EVERY, dets: [[], ["emblem"]] },
  { id: "sweater", name: "knit sweater", tags: ["winter", "cozy", "casual"], layers: () => [crew("c1Shade"), hemBand("c1Shade", 0.88), L(Array.from({ length: 9 }, (_, i) => line([[-0.8 + i * 0.2, 0.9], [-0.8 + i * 0.2, 1.02]])), "c1", 1.3, { kind: "stroke", width: 0.02 })], pats: ["solid", "stripes", "argyle", "chevron", "colorblock", "chestband", "stars", "hearts", "dots", "raglan", "checker", "gingham"], dets: [[], ["emblem"]] },
  { id: "turtleneck", name: "turtleneck", tags: ["winter", "smart", "1960s"], layers: () => [L([wrap(R(-0.36, -0.16, 0.36, 0.08))], "c1Shade", 1.2, { ink: 0.7 }), L([line([[-0.34, -0.06], [0.34, -0.06]]), line([[-0.34, 0.0], [0.34, 0.0]])], "c1", 1.3, { kind: "stroke", width: 0.015 })], pats: ["solid", "stripes", "pinstripe", "vstripes", "colorblock", "chestband", "argyle", "raglan", "checker", "dots", "chevron", "gingham"], dets: [[], ["badge"]] },
  { id: "hoodie", name: "pullover hoodie", tags: ["casual", "teen", "modern"], layers: () => [L([wrap(ell(0, -0.02, 0.46, 0.16, 14))], "c1Shade", 1, { ink: 0.7 }), L([wrap([[-0.64, 0.56], [0.64, 0.56], [0.76, 0.9], [-0.76, 0.9]])], "c1Shade", 1, { ink: 0.6 }), L([line([[-0.12, 0.0], [-0.14, 0.36]]), line([[0.12, 0.0], [0.14, 0.36]])], "white", 2, { kind: "taper", width: 0.05 }), hoodBack()], pats: EVERY, dets: [[], ["emblem"]] },
  { id: "ziphoodie", name: "zip hoodie", tags: ["casual", "sport", "modern"], layers: () => [L([wrap(ell(0, -0.02, 0.46, 0.16, 14))], "c1Shade", 1, { ink: 0.7 }), zip(0.04, 1.0), pocket(-0.5, 0.62, 0.36, 0.26), pocket(0.5, 0.62, 0.36, 0.26), hoodBack()], pats: ["solid", "stripes", "raglan", "colorblock", "camo", "chestband", "plaid", "checker", "stars", "dots", "chevron", "vstripes"], dets: [[], ["badge"]] },
  { id: "cardigan", name: "cardigan", tags: ["cozy", "teacher", "grandparent"], layers: () => [vneck(0.32, 0.56, "c2"), ...placket(0.56, 0.98, 3), hemBand("c1Shade", 0.92), pocket(-0.52, 0.66, 0.3, 0.2), pocket(0.52, 0.66, 0.3, 0.2)], pats: ["solid", "stripes", "argyle", "dots", "colorblock", "chevron", "plaid", "gingham", "raglan", "chestband", "checker", "hearts"], dets: [[], ["badge"]] },
  { id: "waistcoat", name: "shirt and waistcoat", tags: ["formal", "victorian", "waiter"], period: ["19th-century", "modern"], layers: () => [L([wrap([[-0.42, -0.12], [0.42, -0.12], [0.3, 0.0], [0.0, 0.5], [-0.3, 0.0]])], "white", 1.8, { ink: 0.6 }), L([wrap(R(-1.2, -0.12, -0.7, 0.06)), wrap(R(0.7, -0.12, 1.2, 0.06))], "white", 1.8, { ink: 0.5 }), pointCollar("white", 2.2), ...placket(0.5, 0.98, 3, "metal").slice(1)], pats: ["solid", "pinstripe", "plaid", "argyle", "gingham", "checker", "dots", "floral", "stripes", "chevron"], dets: [[], ["tie"], ["bowtie"]] },
  { id: "suit", name: "suit jacket", tags: ["formal", "office", "business"], layers: () => [vneck(0.36, 0.62, "white"), lapels(0.62), L([wrap(ell(0.12, 0.7, 0.04, 0.04, 8)), wrap(ell(0.12, 0.86, 0.04, 0.04, 8))], "dark", 3, { ink: 0 }), L([line([[0.5, 0.72], [0.82, 0.72]]), line([[-0.5, 0.72], [-0.82, 0.72]])], "c1Shade", 3, { kind: "stroke", width: 0.035 }), seam()], pats: ["solid", "pinstripe", "plaid", "gingham", "checker", "argyle", "chestband"], dets: [["tie"], ["bowtie"], []] },
  { id: "doublebreast", name: "double-breasted jacket", tags: ["formal", "1940s", "captain"], period: ["1940s", "modern"], layers: () => [vneck(0.4, 0.5, "white"), lapels(0.5, "c1", 0.62), ...FIN.buttons2([-0.22, 0.22], [0.58, 0.76, 0.94], "metal", 0.045)], pats: ["solid", "pinstripe", "plaid", "chestband", "gingham", "checker"], dets: [["tie"], [], ["badge"]] },
  { id: "patchblazer", name: "patch-pocket blazer", tags: ["smart", "academic", "1970s"], layers: () => [vneck(0.34, 0.5, "c2"), lapels(0.5), pocket(-0.52, 0.64, 0.34, 0.26), pocket(0.52, 0.64, 0.34, 0.26), pocket(-0.5, 0.26, 0.24, 0.06)], pats: ["solid", "plaid", "gingham", "pinstripe", "checker", "argyle", "chestband"], dets: [[], ["tie"], ["emblem"]] },
  { id: "trench", name: "trench coat", tags: ["detective", "rain", "1940s"], period: ["1940s", "modern"], layers: () => [lapels(0.42, "c1", 0.66), ...FIN.buttons2([-0.26, 0.26], [0.5, 0.66], "dark", 0.045), ...belt(0.78, "c1Shade", 0.1)], extend: () => [coatExt(1.42), coatOpen(1.42), FIN.pleats(3, 1.0, 1.38, 0.3)], pats: ["solid", "plaid", "gingham", "checker", "pinstripe"], dets: [[], ["badge"]] },
  { id: "peacoat", name: "peacoat", tags: ["winter", "sailor", "smart"], layers: () => [L([wrap([[-0.06, -0.08], [-0.66, -0.06], [-0.62, 0.22], [-0.2, 0.3]]), wrap([[0.06, -0.08], [0.66, -0.06], [0.62, 0.22], [0.2, 0.3]])], "c1", 3, { ink: 0.7, shade: true }), L([...[0.42, 0.62, 0.82].flatMap((y) => [wrap(ell(-0.24, y, 0.05, 0.05, 8)), wrap(ell(0.24, y, 0.05, 0.05, 8))])], "dark", 3.1, { ink: 0.3 })], extend: () => [coatExt(1.2), coatOpen(1.2)], pats: ["solid", "plaid", "chestband", "gingham", "checker", "pinstripe"], dets: [[], ["scarf"]] },
  { id: "puffer", name: "puffer jacket", tags: ["winter", "modern", "outdoor"], layers: () => [L([wrap(R(-0.4, -0.18, 0.4, 0.08))], "c1Shade", 1.2, { ink: 0.6 }), zip(0.06, 1.0), L(Array.from({ length: 5 }, (_, i) => line([[-1.2, 0.18 + i * 0.18], [1.2, 0.18 + i * 0.18]])), "c1Shade", 1.4, { kind: "stroke", width: 0.03 })], pats: ["solid", "colorblock", "raglan", "camo", "chestband", "stars", "checker", "vstripes"], dets: [[], ["badge"]] },
  { id: "track", name: "track jacket", tags: ["sport", "1980s", "casual"], layers: () => [L([wrap(R(-0.36, -0.14, 0.36, 0.06))], "c2", 1.2, { ink: 0.6 }), zip(0.04, 1.0), L([wrap(R(0.82, -0.1, 0.92, 1.05)), wrap(R(-0.92, -0.1, -0.82, 1.05))], "c2", 1.3, { ink: 0 }), hemBand("c2", 0.92)], pats: ["solid", "colorblock", "raglan", "chestband", "camo", "checker", "chevron", "stars"], dets: [[], ["emblem"]] },
  { id: "jersey", name: "sports jersey", tags: ["sport", "team", "casual"], layers: () => [vneck(0.3, 0.26, "c2"), L([wrap(ell(0, 0.5, 0.24, 0.24, 16))], "white", 1.6, { ink: 0.5 }), L([line([[-0.06, 0.38], [0.06, 0.36], [0.06, 0.64]]), line([[-0.08, 0.64], [0.12, 0.64]])], "c2", 1.7, { kind: "stroke", width: 0.04 }), hemBand("c2", 0.94)], pats: ["solid", "stripes", "vstripes", "pinstripe", "raglan", "chestband", "checker", "chevron", "colorblock", "stars", "camo"], dets: [[], ["badge"]] },
  { id: "dress", name: "A-line dress", tags: ["female", "kid", "casual"], layers: () => [L([wrap(ell(0, -0.02, 0.36, 0.14, 14))], "c1Shade", 1, { ink: 0.6 }), ...placket(0.06, 0.4, 3).slice(1)], extend: () => [skirtExt(0.56, 1.42, 0.36)], pats: DRESSY, dets: [[], ["belt"], ["bowtie"]] },
  { id: "gown", name: "evening gown", tags: ["formal", "royal", "party"], period: ["modern", "victorian"], layers: () => [scoop(0.46, 0.22), L([wrap(R(-1.2, 0.5, 1.2, 0.58))], "c2", 2.5, { ink: 0.5 }), FIN.laceCollar("white", 7, 0.5)], extend: () => [...gownExt(), FIN.pleats(5, 1.0, 1.85, 1.2), FIN.extHemTrim(1.86, 1.42, "c2", 1.0)], pats: ["solid", "floral", "dots", "stars", "stripes", "chevron", "colorblock", "argyle", "hearts", "checker"], dets: [[], ["scarf"]] },
  { id: "pinafore", name: "pinafore dress", tags: ["school", "kid", "folk"], layers: () => [L([wrap([[-0.5, -0.12], [0.5, -0.12], [0.48, 0.06], [-0.48, 0.06]]), wrap([[-1.2, -0.12], [-0.72, -0.12], [-0.8, 0.34], [-1.2, 0.36]]), wrap([[1.2, -0.12], [0.72, -0.12], [0.8, 0.34], [1.2, 0.36]])], "white", 1.8, { ink: 0.6 }), roundCollar("white"), ...placket(0.4, 0.6, 2, "metal").slice(1)], extend: () => [skirtExt(0.56, 1.32, 0.3)], pats: ["solid", "plaid", "gingham", "dots", "stripes", "floral", "checker", "hearts"], dets: [[], ["pocket"]] },
  { id: "overalls", name: "dungarees", tags: ["farm", "work", "kid"], torso: "c2", layers: () => [crew("c2Shade"), L([wrap([[-0.6, 0.3], [0.6, 0.3], [0.7, 1.05], [-0.7, 1.05]])], "c1", 1.8, { ink: 0.6, shade: true }), L([line([[-0.5, 0.3], [-0.6, -0.08]]), line([[0.5, 0.3], [0.6, -0.08]])], "c1", 1.9, { kind: "stroke", width: 0.08 }), L([wrap(ell(-0.5, 0.36, 0.04, 0.04, 8)), wrap(ell(0.5, 0.36, 0.04, 0.04, 8))], "metal", 2, { ink: 0.4 }), pocket(0, 0.44, 0.34, 0.2, "c1Shade")], pats: ["solid", "stripes", "plaid", "gingham", "dots", "checker", "camo"], dets: [[], ["emblem"]] },
  { id: "apron", name: "shirt and apron", tags: ["chef", "baker", "shop", "work"], layers: () => [crew(), L([wrap([[-0.5, 0.2], [0.5, 0.2], [0.62, 1.05], [-0.62, 1.05]])], "c2", 1.8, { ink: 0.6, shade: true }), L([line([[-0.46, 0.2], [-0.3, -0.06]]), line([[0.46, 0.2], [0.3, -0.06]])], "c2", 1.9, { kind: "stroke", width: 0.04 }), pocket(0, 0.6, 0.4, 0.18, "c2Shade")], extend: () => [skirtExt(0.7, 1.3, 0.05, "c2", true)], pats: ["solid", "stripes", "gingham", "plaid", "dots", "checker", "floral"], dets: [[], ["badge"]] },
  { id: "robe", name: "long robe", tags: ["home", "wizard", "monk", "fantasy"], period: ["medieval", "fantasy", "modern"], layers: () => [L([wrap([[-0.4, -0.08], [0.1, 0.62], [0.4, -0.08]])], "c2", 2, { ink: 0.6 }), sash(0.62, "c2"), FIN.piping(0.03, 0.62, 1.06, "c2")], extend: () => [...robeExt(), FIN.pleats(4, 1.05, 1.9, 0.2)], pats: ["solid", "stars", "stripes", "chevron", "colorblock", "dots", "checker", "plaid"], dets: [[], ["emblem"]] },
  { id: "wrap", name: "wrap jacket with sash", tags: ["martial-arts", "spa", "traditional"], layers: () => [L([wrap([[-0.5, -0.1], [-0.36, -0.1], [0.3, 0.56], [0.14, 0.62]])], "c2", 2, { ink: 0.6 }), L([line([[-0.36, -0.06], [0.24, 0.58]])], "c1Shade", 1.9, { kind: "stroke", width: 0.03 }), sash(0.6, "c2", 0.16)], extend: () => [skirtExt(0.7, 1.25, 0.08, "c1", true)], pats: ["solid", "plaid", "chevron", "stripes", "dots", "checker"], dets: [[], ["emblem"]] },
  { id: "tunic", name: "belted tunic", tags: ["medieval", "fantasy", "peasant"], period: ["medieval", "fantasy"], layers: () => [L([wrap([[-0.36, -0.1], [0.36, -0.1], [0.0, 0.3]])], "skin", 1, { ink: 0.6 }), L([line([[-0.1, 0.08], [0.1, 0.12]]), line([[-0.1, 0.18], [0.1, 0.22]])], "c4", 1.2, { kind: "stroke", width: 0.025 }), ...FIN.bigBelt(0.72, "c4", "plain")], extend: () => [skirtExt(0.8, 1.3, 0.12, "c1", true), FIN.extHemTrim(1.22, 1.06, "c4", 0.72)], pats: ["solid", "colorblock", "chestband", "stripes", "checker", "plaid"], dets: [[], ["emblem"]] },
  { id: "military", name: "military jacket", tags: ["military", "uniform", "adventure"], layers: () => [pointCollar("c1", 2.2), L([wrap(R(-1.0, -0.1, -0.6, 0.0)), wrap(R(0.6, -0.1, 1.0, 0.0))], "c2", 2.3, { ink: 0.5 }), pocket(-0.48, 0.26, 0.32, 0.22), pocket(0.48, 0.26, 0.32, 0.22), L([line([[0, 0.0], [0, 0.98]])], "c1Shade", 1.5, { kind: "stroke", width: 0.025 }), ...FIN.buttons2([0.0], [0.12, 0.3, 0.48, 0.66], "metal", 0.045), ...FIN.bigBelt(0.74, "c4", "plain")], pats: ["solid", "camo", "chestband", "colorblock", "checker"], dets: [[], ["badge"], ["emblem"]] },
  { id: "poncho", name: "poncho", tags: ["western", "andes", "rain", "outdoor"], layers: () => [crew(), L(Array.from({ length: 3 }, (_, i) => line([[-1.2, 0.3 + i * 0.12], [1.2, 0.3 + i * 0.12]])), "c3", 1.2, { kind: "stroke", width: 0.04 })], extend: () => [ponchoExt()], pats: ["solid", "stripes", "chevron", "checker", "colorblock", "argyle"], dets: [[]] },
  { id: "scrubs", name: "scrubs", tags: ["medical", "nurse", "work"], layers: () => [vneck(0.3, 0.32, "c1Shade"), pocket(0.48, 0.3, 0.26, 0.18), pocket(-0.5, 0.66, 0.3, 0.2), pocket(0.5, 0.66, 0.3, 0.2)], pats: ["solid", "stars", "hearts", "dots", "floral", "colorblock"], dets: [[], ["badge"]] },
  { id: "chefcoat", name: "chef's jacket", tags: ["chef", "kitchen", "work"], torso: "white", layers: () => [L([wrap(R(-0.34, -0.14, 0.34, 0.06))], "white", 1.2, { ink: 0.6 }), ...FIN.buttons2([-0.22, 0.22], [0.2, 0.42, 0.64], "c4", 0.045), L([line([[0.0, 0.06], [0.6, 0.02]])], "c1Shade", 1.3, { kind: "stroke", width: 0.025 })], pats: ["solid", "chestband", "pinstripe", "colorblock", "checker"], dets: [[], ["scarf"], ["badge"]] },
  { id: "sailor", name: "sailor top", tags: ["navy", "school", "summer"], layers: () => [L([wrap([[-0.7, -0.1], [0.7, -0.1], [0.68, 0.22], [0.2, 0.22], [0.0, 0.46], [-0.2, 0.22], [-0.68, 0.22]])], "c2", 2, { ink: 0.6, shade: true }), L([line([[-0.62, 0.16], [-0.18, 0.16]]), line([[0.62, 0.16], [0.18, 0.16]])], "white", 2.1, { kind: "stroke", width: 0.02 }), L([wrap([[-0.12, 0.3], [0.12, 0.3], [0.0, 0.58]])], "c4", 2.2, { ink: 0.6 }), L([wrap([[-0.7, -0.1], [0.7, -0.1], [0.7, 0.42], [-0.7, 0.42]], true, "back")], "c2", 2, { ink: 0.6 })], pats: ["solid", "stripes", "dots", "gingham", "colorblock", "chevron"], dets: [[], ["badge"]] },
];

// ---------------------------------------------------------------- palettes (default colours; never counted as designs)
const PALETTES: Record<string, string>[] = [
  { c1: "#5f9ed6", c2: "#2f4a7c", c3: "#f2f0ea", c4: "#e2b64a" }, { c1: "#c94f4f", c2: "#7a2a2a", c3: "#f2e6d0", c4: "#2e2a33" }, { c1: "#5c8a4f", c2: "#2f4a2a", c3: "#e8d9a8", c4: "#8a5a34" },
  { c1: "#e0a03a", c2: "#8a5a1e", c3: "#fff1cf", c4: "#5a3b26" }, { c1: "#7a5fa8", c2: "#3e2f5c", c3: "#e8d6f2", c4: "#f2d24b" }, { c1: "#e8e2d4", c2: "#6a5a48", c3: "#b5402f", c4: "#2b3a66" },
  { c1: "#2f4a7c", c2: "#c8443c", c3: "#e8eef6", c4: "#f2d24b" }, { c1: "#d86a8a", c2: "#8a3050", c3: "#fbe3ea", c4: "#5ab0a0" }, { c1: "#3fa79b", c2: "#1f5a55", c3: "#e6f4ef", c4: "#f28f4b" },
  { c1: "#8a6a4a", c2: "#4a3626", c3: "#e8d4b0", c4: "#a83a3a" }, { c1: "#3a3a44", c2: "#1d1d24", c3: "#b9bcc6", c4: "#d03a4a" }, { c1: "#f2d24b", c2: "#a8862a", c3: "#ffffff", c4: "#2f6db0" },
  { c1: "#6b7f45", c2: "#3e4a28", c3: "#a89a6a", c4: "#4a3a2a" }, { c1: "#b8cce0", c2: "#5a7a9a", c3: "#ffffff", c4: "#c0353a" }, { c1: "#a3433a", c2: "#5a2420", c3: "#f2d24b", c4: "#2f4a2a" },
  { c1: "#f7f5f0", c2: "#2b3a66", c3: "#c0353a", c4: "#2b3a66" }, { c1: "#4a7fb0", c2: "#e8e2d4", c3: "#c9dff0", c4: "#2e2a33" }, { c1: "#9a5fa0", c2: "#f2d24b", c3: "#f6e8f6", c4: "#3fa79b" },
];

// ---------------------------------------------------------------- generation
// CUT variants change the garment's construction within one base (not just its fabric):
//   trim     = contrast neckband + contrast hem band (ringer / varsity construction)
//   open     = worn open over an inner layer (front edges + visible undershirt panel)
//   longline = extended tunic-length hem below the torso (silhouette change)
type Cut = "std" | "trim" | "open" | "longline";
const CUT: Record<Exclude<Cut, "std">, { name: string; layers: (trimKey: string) => PartLayer[]; extend?: () => PartLayer[] }> = {
  trim: { name: "contrast-trim", layers: (k) => [L([wrap(ell(0, -0.04, 0.36, 0.15, 16), false)], k, 2.15, { kind: "stroke", width: 0.08 }), hemBand(k, 0.88), L([line([[-1.2, 0.86], [1.2, 0.86]])], k + "Shade", 1.25, { kind: "stroke", width: 0.03 })] },
  open: { name: "open-front", layers: () => [L([wrap(R(-0.3, -0.1, 0.3, 1.05))], "c3", 1.7, { ink: 0.5, shade: true }), L([line([[-0.3, -0.08], [-0.3, 1.04]]), line([[0.3, -0.08], [0.3, 1.04]])], "c1Shade", 1.75, { kind: "stroke", width: 0.04 })] },
  longline: { name: "longline", layers: () => [], extend: () => [skirtExt(0.86, 1.24, 0.04, "c1", true), L([{ front: S([[-0.98, 1.18], [0.98, 1.18]], false), q: S([[-0.9, 1.16], [0.94, 1.16]], false), side: S([[-0.62, 1.18], [0.66, 1.18]], false), back: S([[-0.98, 1.18], [0.98, 1.18]], false) }], "c1Shade", -0.9, { kind: "stroke", width: 0.03 })] },
};
const TOPS = ["tee", "vtee", "longtee", "polo", "tank", "sweater", "turtleneck", "hoodie", "jersey", "scrubs", "sailor"], OPENS = ["shirt", "ziphoodie", "cardigan", "track", "puffer", "patchblazer", "military"];
const cutsOf = (id: string): Cut[] => TOPS.includes(id) ? ["std", "trim", "longline"] : OPENS.includes(id) ? ["std", "open", "trim"] : ["std", "trim"];
type Variant = { base: Base; pat: Pat; det: Det[]; cut: Cut };
const QUOTA = 16;   // outfits per base, capped by how many (pattern, details) combinations suit it
const variantsOf = (b: Base): Variant[] => {
  const pats = b.pats.map((id) => PATS.find((p) => p.id === id)!).filter(Boolean), out: Variant[] = [], seen = new Set<string>();
  const n = pats.length, m = b.dets.length, order: [number, number][] = [];
  for (let k = 0; k < n * m * 3; k++) order.push([k % n, (k + Math.floor(k / n)) % m]);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) order.push([i, j]);   // every remaining combination, in case the spread pattern repeats
  for (const [pi2, dj] of order) { if (out.length >= QUOTA) break;
    const pat = pats[pi2], det = b.dets[dj], sig = pat.id + "|" + det.join("+"); // details spread across patterns
    if (seen.has(sig)) continue; seen.add(sig); const cuts = cutsOf(b.id); out.push({ base: b, pat, det, cut: cuts[out.length % cuts.length] });
  }
  return out;
};
let pi = 0;
const lumHex = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/** the palette colour that contrasts most with the main fabric (trim, bands) */
const contrastKey = (pal: Record<string, string>) => (["c2", "c3", "c4"] as const).reduce((best, k) => (Math.abs(lumHex(pal[k]) - lumHex(pal.c1)) > Math.abs(lumHex(pal[best]) - lumHex(pal.c1)) ? k : best), "c2" as "c2" | "c3" | "c4");
const build = (v: Variant): Part => {
  const d = new Set(v.det), id = ["O", v.base.id, ...(v.cut === "std" ? [] : [v.cut]), v.pat.id, ...v.det].join("_"), cut = v.cut === "std" ? null : CUT[v.cut];
  const name = [cut ? cut.name : "", v.pat.id === "solid" ? "" : v.pat.name, v.base.name, v.det.length ? "(" + v.det.map((x) => DET[x].name).join(", ") + ")" : ""].filter(Boolean).join(" ");
  const pal = { ...PALETTES[pi++ % PALETTES.length] }, ext = [...(v.base.extend?.() ?? []), ...(cut?.extend?.() ?? [])];
  const extPat = ext.length && ext[0].fill === "c1" && !v.pat.top ? v.pat.layers(0.5, 2.05).map((l) => ({ ...l, zone: "ext" as const })) : [];
  const layers: PartLayer[] = [...v.pat.layers(-0.12, 1.06), ...extPat, ...(cut?.layers(contrastKey(pal)) ?? []), ...v.base.layers(d), ...v.det.flatMap((x) => DET[x].layers())];
  return { id, category: "outfit", name, tags: [...v.base.tags, v.pat.id], layers, outfit: { torso: v.base.torso ?? "c1", extend: ext }, defaults: pal, period: v.base.period ?? ["modern"] };
};
export const WARDROBE_BASES = BASES.map((b) => b.id);
export const WARDROBE: Part[] = BASES.flatMap((b) => variantsOf(b).map(build)).map((p) => oneSided(p));
