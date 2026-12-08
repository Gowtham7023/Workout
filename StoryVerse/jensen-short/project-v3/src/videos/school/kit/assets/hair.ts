// Hairstyles (authored per view: front / q / side / back) in head units of the H01 reference head (half-width 1,
// height 1.6). The renderer fits them to other head shapes (crown / jaw scaling). Each style = a crown cap (masked under
// hats), optional back mass (behind the head), and a few interior details: tapered flow strokes, curl rings, part tick.
// Shapes are written with polar helpers around the skull ellipse so silhouettes hug the head naturally. Original designs.
import { P, Multi, S, Shape, ViewKey, canon, viewShape, N_RES } from "../shape";
import { Part, PartLayer, ZSpec } from "../types";

const D2R = Math.PI / 180;
/** point on the skull ellipse (angle in degrees: 0 = right, -90 = top, 180 = left), radius factor r */
export const E = (a: number, r = 1, ry = 0.8): P => [Math.cos(a * D2R) * r, Math.sin(a * D2R) * ry * r];
/** arc of points from a0 to a1 (degrees) with a radius function */
export const arc = (a0: number, a1: number, r: (a: number, t: number) => number, n = 12): P[] => {
  if (a1 < a0 && a1 < 90 && a0 > 90) a1 += 360; // arcs from the left side to the right side always go OVER the crown
  const o: P[] = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t; o.push(E(a, r(a, t))); } return o;
};
const wob = (amp: number, k: number, ph = 0) => (a: number) => 1 + amp * Math.sin(a * D2R * k + ph);
const lerpP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** a run of points from a to b bowed by `bow` (perpendicular, + = down) */
const edge = (a: P, b: P, bow: number, n = 6, wave = 0, waves = 3): P[] => {
  const o: P[] = [], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  for (let i = 1; i < n; i++) { const t = i / n, s = Math.sin(Math.PI * t) * bow + wave * Math.sin(Math.PI * t * waves * 2) * Math.sin(Math.PI * t); o.push([a[0] + dx * t + nx * s, a[1] + dy * t + ny * s]); }
  return o;
};
/** long hair seen from the front / three-quarter: two curtains that hang beside the neck and in front of the shoulders.
 *  The middle is notched up behind the chin, so the mass never reads as a hood or cape over the chest. */
const drape = (L: number, R: number, yBot: number, inL: number, inR: number, wave = 0.04, waves = 1.5): P[] => [
  [0, -0.6], [R * 0.96, 0.0], [R, yBot * 0.55], [R, yBot], ...edge([R, yBot], [inR, yBot], 0.05, 4, wave, waves), [inR, yBot], [inR * 0.92, yBot * 0.62], [inR * 0.85, 0.52],
  [inL * 0.85, 0.52], [inL * 0.92, yBot * 0.62], [inL, yBot], ...edge([inL, yBot], [L, yBot], 0.05, 4, wave, waves), [L, yBot], [L, yBot * 0.55], [L * 0.96, 0.0]];
type HairView = { cap: P[]; shave?: P[] | null; acc?: (P[] | null)[]; cap2?: P[] | null; back?: P[] | null; extra?: (P[] | null)[]; strokes?: (P[] | null)[]; curls?: ([number, number, number] | null)[] };
type HairGen = (v: ViewKey) => HairView;

/** helper: closed cap = silhouette arc over the top + hairline edge back across */
const cap = (sil: P[], hairline: P[]): P[] => [...sil, ...hairline];
/** curl rings set just inside a bumpy silhouette (angles a0..a1, n rings, radius function) */
const ringsAlong = (a0: number, a1: number, n: number, rf: (a: number) => number, k = 0.86, rr = 0.095): [number, number, number][] => {
  if (a1 < a0 && a1 < 90 && a0 > 90) a1 += 360;
  return Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (i / (n - 1)), p = E(a, rf(a) * k); return [p[0], p[1], rr] as [number, number, number]; });
};

// ---------------------------------------------------------------- shared authoring helpers (batch 2)
/** default skull arcs per view (over the crown) and default short hairlines (same as the buzz cut) */
const ARC: Record<ViewKey, [number, number]> = { front: [196, -16], q: [200, -16], side: [165, -20], back: [160, 20] };
const DL = (v: ViewKey): P[] => v === "front" ? [[0.96, -0.3], ...edge([0.96, -0.3], [-0.96, -0.3], -0.12, 8)]
  : v === "q" ? [[0.92, -0.32], ...edge([0.92, -0.32], [0.0, -0.44], -0.04, 5), [-0.38, -0.24], [-0.66, 0.02], [-0.96, 0.04]]
  : v === "side" ? [[0.86, -0.36], [0.5, -0.4], [0.2, -0.18], [0.06, 0.06], [-0.3, 0.22], [-0.94, 0.2]]
  : [[0.96, 0.24], ...edge([0.96, 0.24], [-0.96, 0.24], 0.05, 7)];
/** a short cap: the view's crown arc with radius function r + a hairline (default: the short hairline) */
const std = (v: ViewKey, r: (a: number, t: number) => number, line?: P[] | null, n = 16): P[] => cap(arc(ARC[v][0], ARC[v][1], r, n), line ?? DL(v));
/** closed oval (knots, rolls, buns), optional bumps and rotation */
const oval = (cx: number, cy: number, rx: number, ry: number, n = 14, amp = 0, k = 0, rot = 0): P[] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, m = 1 + amp * Math.sin(a * k), x = Math.cos(a) * rx * m, y = Math.sin(a) * ry * m;
  return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P; });
/** open spiral stroke (bun / roll / knot texture) */
const spiral = (cx: number, cy: number, r: number, turns = 1.4, n = 10): P[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = t * turns * Math.PI * 2, rr = r * (0.8 - 0.6 * t); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9] as P; });
/** a plait: scalloped column from (x0,y0) to (x1,y1) */
export const plait = (x0: number, y0: number, x1: number, y1: number, w = 0.15, n = 6): P[] => {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, A: P[] = [], B: P[] = [];
  for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), ww = w * (i % 2 ? 1.2 : 0.8) * (1 - 0.25 * t); A.push([x0 + dx * t + nx * ww, y0 + dy * t + ny * ww]); B.push([x0 + dx * t - nx * ww, y0 + dy * t - ny * ww]); }
  return [...A, [x1 + (dx / l) * 0.12, y1 + (dy / l) * 0.12], ...B.reverse()];
};
export const plaitZig = (x0: number, y0: number, x1: number, y1: number, from = 0.3): P[] => Array.from({ length: 9 }, (_, i) => { const t = from + (i / 8) * (0.95 - from); return [x0 + (x1 - x0) * t + (i % 2 ? 0.07 : -0.07), y0 + (y1 - y0) * t] as P; });
/** concentric ripple arcs (360 waves) around a centre */
const ripple = (cx: number, cy: number, r: number, a0 = 25, a1 = 155): P[] => Array.from({ length: 9 }, (_, i) => { const a = (a0 + (a1 - a0) * (i / 8)) * D2R; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8] as P; });
const mirrorX = (p: P[]): P[] => p.map(([x, y]) => [-x, y] as P).reverse();
const ALLZ: ZSpec = { front: 21, q: 21, side: 21, back: 22 };

// ---------------------------------------------------------------- styles
const STYLES: Record<string, { name: string; tags: string[]; gen: HairGen; ez?: ZSpec[]; freeStrokes?: boolean; accCol?: string; shaveStrong?: boolean }> = {
  // 1. side-swept short (classic boy / man): volume swept to the right, part on the left, soft fringe tips
  swept: { name: "side-swept short", tags: ["short", "male", "kid", "modern"], gen: (v) => {
    if (v === "front") return { cap: cap(arc(196, -16, (a) => 1.07 + 0.05 * Math.max(0, Math.sin((a + 120) * D2R)), 16),
        [[0.98, -0.36], [0.78, -0.44], ...edge([0.78, -0.44], [-0.36, -0.56], -0.05, 7, 0.025, 3), [-0.4, -0.6], [-0.62, -0.5], [-0.92, -0.32]]),
      strokes: [[[-0.36, -0.82], [-0.05, -0.7], [0.4, -0.62]], [[-0.2, -0.92], [0.2, -0.82], [0.62, -0.62]]] };
    if (v === "q") return { cap: cap(arc(200, -14, (a) => 1.06 + 0.05 * Math.max(0, Math.sin((a + 110) * D2R)), 16),
        [[0.94, -0.36], [0.8, -0.46], ...edge([0.8, -0.46], [0.05, -0.58], -0.05, 6, 0.025, 2.5), [-0.1, -0.6], [-0.4, -0.38], [-0.62, -0.06], [-0.94, 0.02]]),
      strokes: [[[-0.1, -0.82], [0.2, -0.72], [0.56, -0.6]], [[0.02, -0.93], [0.36, -0.82], [0.74, -0.6]]] };
    if (v === "side") return { cap: cap(arc(160, -18, (a) => 1.06 + 0.04 * Math.max(0, Math.sin((a + 100) * D2R)), 16),
        [[0.88, -0.32], [0.72, -0.44], ...edge([0.72, -0.44], [0.2, -0.36], -0.04, 4), [0.1, -0.2], [0.02, 0.02], [-0.2, 0.18], [-0.6, 0.34], [-0.94, 0.3]]),
      strokes: [[[-0.5, -0.66], [0.0, -0.78], [0.46, -0.62]], [[-0.7, -0.36], [-0.3, -0.56], [0.2, -0.6]]] };
    return { cap: cap(arc(160, 20, () => 1.06, 16), [[0.86, 0.42], ...edge([0.86, 0.42], [-0.86, 0.42], 0.06, 7, 0.02, 3.5)]),
      strokes: [[[-0.5, -0.6], [0.0, -0.72], [0.5, -0.6]], null] };
  } },
  // 2. bowl / mushroom fringe (kids): rounded volume, fringe straight across just above the brows, soft clumps
  fringe: { name: "round fringe", tags: ["short", "kid", "unisex"], gen: (v) => {
    if (v === "front") return { cap: cap(arc(166, 14, () => 1.08, 16), [[1.0, 0.16], [0.9, 0.08], [0.86, -0.3], ...edge([0.86, -0.3], [-0.86, -0.3], 0.05, 9, 0.022, 4.5), [-0.9, 0.08], [-1.0, 0.16]]),
      strokes: [[[-0.4, -0.86], [-0.5, -0.5], [-0.46, -0.34]], [[0.12, -0.9], [0.08, -0.6], [0.14, -0.33]]] };
    if (v === "q") return { cap: cap(arc(172, 12, () => 1.08, 16), [[0.98, 0.14], [0.88, 0.04], [0.84, -0.3], ...edge([0.84, -0.3], [-0.2, -0.32], 0.05, 6, 0.022, 3), [-0.36, -0.2], [-0.5, 0.12], [-0.86, 0.3]]),
      strokes: [[[-0.1, -0.88], [-0.1, -0.56], [0.0, -0.33]], [[0.42, -0.84], [0.5, -0.52], [0.6, -0.32]]] };
    if (v === "side") return { cap: cap(arc(158, -10, () => 1.07, 16), [[0.96, -0.2], [0.8, -0.26], ...edge([0.8, -0.26], [0.36, -0.26], 0.04, 4), [0.22, -0.02], [0.06, 0.2], [-0.4, 0.34], [-0.94, 0.3]]),
      strokes: [[[0.3, -0.84], [0.5, -0.56], [0.58, -0.3]], [[-0.3, -0.84], [-0.5, -0.4], [-0.62, 0.06]]] };
    return { cap: cap(arc(160, 20, () => 1.08, 16), [[0.9, 0.4], ...edge([0.9, 0.4], [-0.9, 0.4], 0.07, 7, 0.02, 4)]), strokes: [[[0, -0.85], [0, -0.3], [0.04, 0.3]], null] };
  } },
  // 3. big curly (afro-style volume): bumpy rounded mass well beyond the skull, curl rings inside, soft hairline
  afro: { name: "big curls", tags: ["long", "curly", "unisex", "volume"], gen: (v) => {
    const bump = (a: number) => 1.36 + 0.05 * Math.sin(a * D2R * 11);
    const ring = (n: number, cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): [number, number, number][] => { const o: [number, number, number][] = []; for (let i = 0; i < n; i++) { const a = (a0 + (a1 - a0) * (i / (n - 1))) * D2R; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 0.1]); } return o; };
    if (v === "front") return { cap: cap(arc(160, 20, bump, 30), [[1.1, 0.3], [0.92, 0.1], [0.88, -0.3], ...edge([0.88, -0.3], [-0.88, -0.3], 0.1, 8, 0.03, 4), [-0.92, 0.1], [-1.1, 0.3]]),
      curls: ringsAlong(165, 15, 11, bump) };
    if (v === "q") return { cap: cap(arc(165, 20, bump, 30), [[1.06, 0.28], [0.9, 0.1], [0.86, -0.28], ...edge([0.86, -0.28], [-0.2, -0.36], 0.08, 6, 0.03, 3), [-0.32, -0.1], [-0.36, 0.3], [-1.1, 0.5]]),
      curls: ringsAlong(168, 15, 11, bump) };
    if (v === "side") return { cap: cap(arc(150, 0, bump, 30), [[1.0, 0.0], [0.82, -0.2], ...edge([0.82, -0.2], [0.3, -0.2], 0.06, 4), [0.2, 0.1], [0.0, 0.32], [-0.6, 0.6], [-1.2, 0.5]]),
      curls: ringsAlong(155, 0, 11, bump) };
    return { cap: cap(arc(150, 30, bump, 30), [[1.16, 0.55], ...edge([1.16, 0.55], [-1.16, 0.55], 0.1, 8, 0.04, 5)]), curls: ringsAlong(155, 25, 11, bump) };
  } },
  // 4. tight short curls hugging the head (bumpy outline, curl texture)
  curlshort: { name: "short curls", tags: ["short", "curly", "unisex"], gen: (v) => {
    const bump = (a: number) => 1.09 + 0.035 * Math.sin(a * D2R * 14);
    const dots = (cx: number, n: number): [number, number, number][] => Array.from({ length: n }, (_, i) => [cx - 0.5 + (i % 3) * 0.42 + (Math.floor(i / 3) % 2) * 0.2, -0.82 + Math.floor(i / 3) * 0.2, 0.07]);
    if (v === "front") return { cap: cap(arc(192, -12, bump, 24), [[0.98, -0.3], ...edge([0.98, -0.3], [-0.98, -0.3], -0.12, 10, 0.03, 5)]), curls: dots(0.05, 6) };
    if (v === "q") return { cap: cap(arc(196, -12, bump, 24), [[0.96, -0.3], ...edge([0.96, -0.3], [-0.1, -0.42], -0.06, 6, 0.03, 3), [-0.4, -0.2], [-0.7, 0.06], [-0.96, 0.04]]), curls: dots(0.25, 6) };
    if (v === "side") return { cap: cap(arc(165, -16, bump, 24), [[0.9, -0.3], [0.62, -0.38], [0.3, -0.26], [0.1, 0.02], [-0.3, 0.26], [-0.92, 0.26]]), curls: dots(-0.1, 6) };
    return { cap: cap(arc(165, 15, bump, 24), [[0.94, 0.3], ...edge([0.94, 0.3], [-0.94, 0.3], 0.06, 8, 0.03, 5)]), curls: dots(0, 6) };
  } },
  // 5. spiky (messy points on the crown, a few points over the forehead)
  spiky: { name: "spiky", tags: ["short", "male", "teen"], gen: (v) => {
    const spikes = (a0: number, a1: number, n: number, h: number) => arc(a0, a1, (a, t) => 1.05 + h * Math.pow(Math.abs(Math.sin(t * Math.PI * n)), 3) * Math.min(1, Math.sin(t * Math.PI) * 1.6), n * 6);
    if (v === "front") return { cap: cap(spikes(195, -15, 6, 0.24), [[0.98, -0.28], [0.7, -0.46], [0.55, -0.32], [0.36, -0.5], [0.12, -0.34], [-0.1, -0.52], [-0.34, -0.36], [-0.56, -0.5], [-0.98, -0.28]]),
      strokes: [[[-0.3, -0.66], [-0.1, -0.86]], [[0.25, -0.66], [0.38, -0.88]]] };
    if (v === "q") return { cap: cap(spikes(200, -15, 6, 0.24), [[0.94, -0.28], [0.72, -0.46], [0.56, -0.3], [0.34, -0.5], [0.1, -0.32], [-0.14, -0.48], [-0.4, -0.3], [-0.66, -0.02], [-0.96, 0.02]]),
      strokes: [[[0.0, -0.66], [0.16, -0.88]], [[0.46, -0.62], [0.6, -0.82]]] };
    if (v === "side") return { cap: cap(spikes(165, -20, 6, 0.24), [[0.88, -0.34], [0.66, -0.48], [0.5, -0.3], [0.28, -0.24], [0.1, 0.0], [-0.3, 0.22], [-0.94, 0.26]]),
      strokes: [[[-0.2, -0.6], [-0.36, -0.86]], [[0.3, -0.62], [0.36, -0.88]]] };
    return { cap: cap(spikes(160, 20, 6, 0.22), [[0.92, 0.34], ...edge([0.92, 0.34], [-0.92, 0.34], 0.06, 7, 0.02, 4)]), strokes: [null, null] };
  } },
  // 6. buzz / crew (close crop: thin cap, straight soft hairline)
  buzz: { name: "buzz cut", tags: ["short", "male", "military"], gen: (v) => {
    if (v === "front") return { cap: cap(arc(200, -20, () => 1.025, 16), [[0.96, -0.3], ...edge([0.96, -0.3], [-0.96, -0.3], -0.12, 8)]) };
    if (v === "q") return { cap: cap(arc(200, -20, () => 1.025, 16), [[0.92, -0.32], ...edge([0.92, -0.32], [0.0, -0.44], -0.04, 5), [-0.38, -0.24], [-0.66, 0.02], [-0.96, 0.04]]) };
    if (v === "side") return { cap: cap(arc(165, -22, () => 1.025, 16), [[0.86, -0.36], [0.5, -0.4], [0.2, -0.18], [0.06, 0.06], [-0.3, 0.22], [-0.94, 0.2]]) };
    return { cap: cap(arc(165, 15, () => 1.025, 16), [[0.96, 0.24], ...edge([0.96, 0.24], [-0.96, 0.24], 0.05, 7)]) };
  } },
  // 7. receding / balding: hair band around the sides and back only (two side pieces from the front, one band behind)
  balding: { name: "balding band", tags: ["short", "elder", "male"], gen: (v) => {
    const side = (sg: number, top: number, low: number, fwd: number): P[] => sg > 0
      ? [[fwd, top], [0.97, top - 0.02], [1.05, 0.0], [1.0, low], [0.93, low + 0.03], [0.92, 0.1], [fwd + 0.02, -0.06]]
      : [[-fwd, top], [-0.97, top - 0.02], [-1.05, 0.0], [-1.0, low], [-0.93, low + 0.03], [-0.92, 0.1], [-fwd - 0.02, -0.06]];
    if (v === "front") return { cap: side(-1, -0.34, 0.24, 0.9), cap2: side(1, -0.34, 0.24, 0.9) };
    if (v === "q") return { cap: [[-0.5, -0.66], ...arc(-130, -200, () => 1.07, 8), [-1.0, 0.36], [-0.7, 0.42], [-0.5, 0.18], [-0.56, -0.2]], cap2: [[0.86, -0.4], [0.96, -0.3], [0.98, 0.0], [0.92, 0.2], [0.84, 0.1], [0.82, -0.2]] };
    if (v === "side") return { cap: [[-0.2, -0.7], ...arc(-115, -205, () => 1.07, 10), [-0.96, 0.4], [-0.6, 0.48], [-0.2, 0.3], [-0.06, 0.04], [-0.1, -0.36]], cap2: null };
    return { cap: [[0.92, -0.36], [1.07, 0.0], [1.0, 0.34], ...edge([1.0, 0.34], [-1.0, 0.34], 0.1, 8, 0.02, 4), [-1.07, 0.0], [-0.92, -0.36], ...edge([-0.92, -0.36], [0.92, -0.36], 0.2, 8)], cap2: null };
  } },
  // 8. bob (chin-length, rounded, soft part)
  bob: { name: "bob", tags: ["medium", "female"], gen: (v) => {
    const sideH = 0.62;
    if (v === "front") return { cap: [[0.18, -0.9], ...arc(-80, 30, () => 1.13, 12), [1.06, sideH], [0.82, sideH + 0.04], [0.82, -0.1], [0.62, -0.46], ...edge([0.62, -0.46], [-0.3, -0.5], 0.06, 5, 0.02, 2), [-0.5, -0.34], [-0.82, -0.06], [-0.82, sideH + 0.04], [-1.06, sideH], ...arc(150, 255, () => 1.13, 12)],
      strokes: [[[0.18, -0.88], [0.4, -0.6], [0.66, -0.4]], [[0.1, -0.86], [-0.2, -0.62], [-0.6, -0.32]]] };
    if (v === "q") return { cap: [[0.3, -0.9], ...arc(-76, 30, () => 1.12, 12), [1.0, sideH - 0.1], [0.84, sideH - 0.06], [0.78, -0.12], [0.6, -0.46], ...edge([0.6, -0.46], [-0.06, -0.5], 0.06, 4), [-0.3, -0.3], [-0.42, 0.1], [-0.6, sideH + 0.06], [-1.1, sideH + 0.02], ...arc(160, 258, () => 1.13, 12)],
      strokes: [[[0.3, -0.88], [0.5, -0.6], [0.7, -0.4]], [[0.2, -0.86], [-0.2, -0.5], [-0.5, 0.1]]] };
    if (v === "side") return { cap: [[0.1, -0.9], ...arc(-80, -10, () => 1.1, 10), [0.82, -0.3], [0.5, -0.4], [0.3, -0.2], [0.24, 0.2], [0.16, sideH + 0.06], [-0.4, sideH + 0.12], [-1.06, sideH], ...arc(165, 262, () => 1.12, 12)],
      strokes: [[[0.0, -0.86], [-0.5, -0.4], [-0.8, 0.3]], [[0.4, -0.8], [0.1, -0.3], [0.0, 0.4]]] };
    return { cap: [...arc(195, 345, () => 1.13, 18), [1.08, sideH], ...edge([1.08, sideH], [-1.08, sideH], 0.08, 9, 0.02, 4)], strokes: [[[0, -0.88], [0, -0.3], [0.04, 0.5]], null] };
  } },
  // 9. long straight with side part: cap + long curtain behind the shoulders
  long: { name: "long straight", tags: ["long", "female"], gen: (v) => {
    if (v === "front") return { cap: [[-0.3, -0.9], ...arc(-100, 20, () => 1.12, 14), [1.04, 0.3], [0.84, 0.1], [0.78, -0.22], [0.5, -0.5], ...edge([0.5, -0.5], [-0.4, -0.55], 0.06, 5), [-0.68, -0.3], [-0.84, 0.1], [-1.04, 0.3], ...arc(160, 260, () => 1.12, 12)],
      back: drape(-1.08, 1.08, 1.25, -0.6, 0.6), strokes: [[[-0.3, -0.88], [0.1, -0.7], [0.6, -0.38]], [[-0.36, -0.86], [-0.6, -0.5], [-0.84, 0.0]]] };
    if (v === "q") return { cap: [[-0.2, -0.9], ...arc(-96, 20, () => 1.12, 14), [1.0, 0.3], [0.84, 0.1], [0.76, -0.24], [0.5, -0.5], ...edge([0.5, -0.5], [-0.12, -0.55], 0.06, 4), [-0.3, -0.3], [-0.5, 0.3], [-0.8, 1.15], [-1.1, 1.2], ...arc(165, 264, () => 1.12, 12)],
      back: drape(-1.12, 1.02, 1.2, -0.28, 0.55), strokes: [[[-0.2, -0.88], [0.2, -0.7], [0.6, -0.38]], [[-0.4, -0.7], [-0.6, 0.0], [-0.84, 0.9]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, () => 1.1, 10), [0.82, -0.28], [0.5, -0.42], [0.2, -0.2], [0.1, 0.3], [-0.1, 1.1], [-0.7, 1.24], [-1.08, 0.9], ...arc(170, 268, () => 1.12, 12)],
      back: null, strokes: [[[-0.1, -0.86], [-0.5, -0.2], [-0.6, 1.0]], [[0.3, -0.7], [0.1, 0.0], [-0.2, 1.0]]] };
    return { cap: [...arc(195, 345, () => 1.12, 18), [1.06, 0.4], [1.1, 1.24], ...edge([1.1, 1.24], [-1.1, 1.24], 0.08, 9, 0.025, 5), [-1.06, 0.4]],
      back: null, strokes: [[[0, -0.88], [0.04, 0.0], [0.0, 1.1]], [[-0.5, -0.7], [-0.6, 0.2], [-0.7, 1.1]]] };
  } },
  // 10. top bun: smooth pulled-back cap + bun (on top / behind)
  bun: { name: "top bun", tags: ["long", "female", "tied"], gen: (v) => {
    const knot = (cx: number, cy: number, r: number): P[] => [...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [cx + Math.cos(a) * r * (1 + 0.06 * Math.sin(a * 3)), cy + Math.sin(a) * r * 0.9] as P; })];
    if (v === "front") return { cap: cap(arc(196, -16, () => 1.04, 16), [[0.96, -0.32], [0.6, -0.5], [0.0, -0.58], [-0.6, -0.5], [-0.96, -0.32]]), back: knot(0.0, -1.08, 0.34),
      strokes: [[[0.0, -0.82], [0.4, -0.62], [0.86, -0.34]], [[0.0, -0.82], [-0.4, -0.62], [-0.86, -0.34]]] };
    if (v === "q") return { cap: cap(arc(200, -16, () => 1.04, 16), [[0.92, -0.32], [0.6, -0.5], [0.1, -0.56], [-0.36, -0.3], [-0.6, 0.0], [-0.96, 0.06]]), back: knot(-0.2, -1.06, 0.34),
      strokes: [[[0.1, -0.84], [0.5, -0.6], [0.86, -0.36]], [[0.0, -0.84], [-0.4, -0.5], [-0.7, -0.1]]] };
    if (v === "side") return { cap: cap(arc(165, -20, () => 1.04, 16), [[0.86, -0.34], [0.5, -0.42], [0.22, -0.2], [0.06, 0.06], [-0.3, 0.2], [-0.94, 0.22]]), back: knot(-0.5, -0.98, 0.34),
      strokes: [[[0.6, -0.56], [0.1, -0.76], [-0.4, -0.78]], [[0.2, -0.3], [-0.3, -0.5], [-0.8, -0.5]]] };
    return { cap: cap(arc(160, 20, () => 1.04, 16), [[0.94, 0.3], ...edge([0.94, 0.3], [-0.94, 0.3], 0.06, 7)]), back: knot(0, -0.9, 0.36),
      strokes: [[[0.0, 0.26], [0.0, -0.4], [0.0, -0.7]], [[-0.6, 0.2], [-0.3, -0.5], [0.0, -0.7]]] };
  } },
  // 11. ponytail: cap + a tail hanging behind (visible on the side / back)
  ponytail: { name: "ponytail", tags: ["long", "female", "tied", "sporty"], gen: (v) => {
    const tail = (x: number, dir: number): P[] => [[x, -0.5], [x + dir * 0.32, -0.3], [x + dir * 0.46, 0.2], [x + dir * 0.36, 0.82], [x + dir * 0.18, 0.98], [x + dir * 0.12, 0.5], [x + dir * 0.0, 0.0], [x - dir * 0.06, -0.36]];
    if (v === "front") return { cap: cap(arc(196, -16, () => 1.05, 16), [[0.96, -0.3], [0.64, -0.46], ...edge([0.64, -0.46], [-0.3, -0.52], 0.05, 5, 0.02, 2), [-0.6, -0.38], [-0.96, -0.3]]), back: null,
      strokes: [[[-0.3, -0.84], [0.2, -0.68], [0.7, -0.4]], null] };
    if (v === "q") return { cap: cap(arc(200, -16, () => 1.05, 16), [[0.92, -0.3], [0.62, -0.46], ...edge([0.62, -0.46], [-0.06, -0.52], 0.05, 4), [-0.36, -0.3], [-0.62, 0.0], [-0.96, 0.06]]), back: tail(-0.86, -1),
      strokes: [[[-0.1, -0.84], [0.3, -0.66], [0.72, -0.4]], [[-0.5, -0.66], [-0.8, -0.5], [-0.96, -0.3]]] };
    if (v === "side") return { cap: cap(arc(165, -20, () => 1.05, 16), [[0.86, -0.34], [0.52, -0.44], [0.24, -0.22], [0.06, 0.06], [-0.3, 0.2], [-0.94, 0.2]]), back: tail(-0.96, -1),
      strokes: [[[0.6, -0.56], [0.0, -0.76], [-0.7, -0.5]], [[0.2, -0.3], [-0.4, -0.4], [-0.9, -0.36]]] };
    return { cap: cap(arc(160, 20, () => 1.05, 16), [[0.94, 0.3], ...edge([0.94, 0.3], [-0.94, 0.3], 0.06, 7)]), back: tail(0.06, 1),
      strokes: [[[0.0, -0.8], [0.0, -0.5], [0.04, -0.3]], null] };
  } },
  // 12. quiff / pompadour: tall swept-up front, short sides
  quiff: { name: "quiff", tags: ["short", "male", "retro"], gen: (v) => {
    if (v === "front") return { cap: cap([...arc(200, -150, () => 1.04, 4), [-0.6, -1.0], [-0.2, -1.12], [0.3, -1.1], [0.7, -0.94], [0.92, -0.6], ...arc(-25, -15, () => 1.04, 2)],
      [[0.98, -0.3], [0.7, -0.5], [0.3, -0.62], [-0.2, -0.6], [-0.6, -0.44], [-0.98, -0.32]]), strokes: [[[-0.4, -0.66], [-0.1, -0.98], [0.4, -1.0]], [[0.0, -0.66], [0.3, -0.9], [0.66, -0.86]]] };
    if (v === "q") return { cap: cap([...arc(205, -150, () => 1.04, 4), [-0.4, -1.0], [0.1, -1.14], [0.6, -1.08], [0.92, -0.86], [1.0, -0.5], ...arc(-25, -15, () => 1.04, 2)],
      [[0.94, -0.3], [0.7, -0.5], [0.3, -0.6], [-0.1, -0.5], [-0.4, -0.2], [-0.66, 0.04], [-0.96, 0.04]]), strokes: [[[0.0, -0.66], [0.3, -1.0], [0.8, -0.9]], [[0.3, -0.62], [0.6, -0.86], [0.9, -0.66]]] };
    if (v === "side") return { cap: cap([...arc(165, -110, () => 1.04, 6), [-0.1, -1.0], [0.4, -1.08], [0.86, -0.9], [1.08, -0.56], [0.9, -0.36]],
      [[0.66, -0.46], [0.3, -0.26], [0.1, 0.04], [-0.3, 0.22], [-0.94, 0.2]]), strokes: [[[-0.4, -0.7], [0.3, -0.96], [0.94, -0.7]], null] };
    return { cap: cap(arc(160, 20, (a) => 1.05 + (a < -60 && a > -120 ? 0.08 : 0), 16), [[0.94, 0.26], ...edge([0.94, 0.26], [-0.94, 0.26], 0.05, 7)]), strokes: [[[0, -0.9], [0, -0.4], [0, 0.1]], null] };
  } },
  // 13. long curly (shoulder-length curls; a softer, longer cousin of the big curls)
  longcurls: { name: "long curls", tags: ["long", "curly", "female"], gen: (v) => {
    const bf = (a: number) => 1.14 + 0.045 * Math.sin(a * D2R * 13), bumpy = (a0: number, a1: number) => arc(a0, a1, bf, 26);
        if (v === "front") return { cap: [...bumpy(190, 350), [1.14, 0.2], [0.96, 0.1], [0.86, -0.3], ...edge([0.86, -0.3], [-0.86, -0.3], 0.06, 7, 0.03, 4), [-0.96, 0.1], [-1.14, 0.2]],
      back: drape(-1.18, 1.18, 1.0, -0.62, 0.62, 0.07, 2.5), curls: ringsAlong(195, 345, 10, bf, 0.88, 0.085) };
    if (v === "q") return { cap: [...bumpy(195, 350), [1.1, 0.2], [0.94, 0.1], [0.84, -0.3], ...edge([0.84, -0.3], [-0.2, -0.36], 0.06, 5), [-0.36, -0.1], [-0.5, 0.4], [-1.2, 0.6]],
      back: drape(-1.2, 1.12, 0.98, -0.3, 0.55, 0.07, 2.5), curls: ringsAlong(195, 345, 10, bf, 0.88, 0.085) };
    if (v === "side") return { cap: [...bumpy(160, 345), [0.9, -0.3], [0.6, -0.36], [0.24, -0.1], [0.06, 0.4], [-0.3, 0.96], [-1.0, 0.98], [-1.2, 0.5]],
      back: null, curls: ringsAlong(195, 345, 10, bf, 0.88, 0.085) };
    return { cap: [...bumpy(190, 350), [1.14, 0.4], [1.1, 0.96], ...edge([1.1, 0.96], [-1.1, 0.96], 0.08, 9, 0.04, 5), [-1.14, 0.4]], back: null, curls: ringsAlong(195, 345, 10, bf, 0.88, 0.085) };
  } },
  // 14. mohawk-ish crest (punk / tough): shaved sides, crest over the centre
  crest: { name: "crest", tags: ["short", "male", "punk"], gen: (v) => {
    if (v === "front") return { cap: [[-0.3, -0.62], [-0.32, -0.9], [-0.18, -1.18], [0.0, -1.24], [0.2, -1.18], [0.34, -0.9], [0.3, -0.62], [0.1, -0.56], [-0.1, -0.56]], strokes: [[[0, -1.2], [0, -0.7]], null] };
    if (v === "q") return { cap: [[-0.24, -0.66], [-0.4, -0.96], [-0.1, -1.24], [0.3, -1.22], [0.56, -1.0], [0.58, -0.7], [0.4, -0.58], [0.0, -0.6]], strokes: [[[0.1, -1.2], [0.3, -0.7]], null] };
    if (v === "side") return { cap: [[-0.8, -0.4], [-0.86, -0.7], [-0.6, -1.06], [-0.1, -1.24], [0.4, -1.16], [0.74, -0.9], [0.72, -0.62], [0.2, -0.74], [-0.4, -0.66]], strokes: [[[-0.6, -1.0], [0.6, -0.9]], null] };
    return { cap: [[-0.3, 0.2], [-0.34, -0.5], [-0.2, -1.18], [0.0, -1.24], [0.2, -1.18], [0.34, -0.5], [0.3, 0.2], [0.0, 0.26]], strokes: [[[0, -1.1], [0, 0.1]], null] };
  } },
  // ======================= expansion batch 1 (2026-12-03, after K1 approval) =======================
  // 15. pixie: cropped, wispy pointed fringe swept to one side, tapered nape wisps
  pixie: { name: "pixie crop", tags: ["short", "female", "modern"], gen: (v) => {
    if (v === "front") return { cap: cap(arc(194, -14, () => 1.06, 16), [[0.97, -0.3], [0.85, -0.36], ...edge([0.85, -0.36], [-0.2, -0.5], -0.02, 7, 0.05, 4), [-0.4, -0.46], [-0.7, -0.3], [-0.9, -0.1], [-0.98, 0.05]]),
      strokes: [[[-0.5, -0.82], [0.0, -0.7], [0.5, -0.46]], [[-0.2, -0.92], [0.3, -0.8], [0.8, -0.44]]] };
    if (v === "q") return { cap: cap(arc(198, -14, () => 1.06, 16), [[0.93, -0.3], [0.82, -0.4], ...edge([0.82, -0.4], [0.0, -0.5], -0.02, 6, 0.05, 3), [-0.2, -0.44], [-0.45, -0.2], [-0.6, 0.1], [-0.75, 0.0], [-0.96, 0.06]]),
      strokes: [[[-0.2, -0.84], [0.2, -0.7], [0.62, -0.46]], [[0.0, -0.94], [0.5, -0.8], [0.86, -0.46]]] };
    if (v === "side") return { cap: cap(arc(162, -18, () => 1.06, 16), [[0.88, -0.32], [0.68, -0.38], ...edge([0.68, -0.38], [0.3, -0.3], 0, 4, 0.05, 2), [0.16, -0.1], [0.1, 0.16], [-0.05, 0.0], [-0.4, 0.3], [-0.7, 0.42], [-0.95, 0.3]]),
      strokes: [[[-0.6, -0.6], [0.0, -0.78], [0.6, -0.5]], [[-0.8, -0.2], [-0.5, -0.4], [0.0, -0.5]]] };
    return { cap: cap(arc(160, 20, () => 1.06, 16), [[0.92, 0.36], ...edge([0.92, 0.36], [-0.92, 0.36], 0.12, 9, 0.05, 4.5)]), strokes: [[[0, -0.86], [0.1, -0.3], [0.0, 0.3]], null] };
  } },
  // 16. slicked back: smooth, combed straight back, receding temples, visible comb lines
  slicked: { name: "slicked back", tags: ["short", "male", "formal", "1920s", "villain"], gen: (v) => {
    if (v === "front") return { cap: cap(arc(196, -16, () => 1.04, 16), [[0.96, -0.32], [0.74, -0.52], [0.5, -0.56], [0.2, -0.66], [0, -0.63], [-0.2, -0.66], [-0.5, -0.56], [-0.74, -0.52], [-0.96, -0.32]]),
      strokes: [[[0.32, -0.68], [0.28, -0.86]], [[-0.1, -0.68], [-0.08, -0.88]], [[0.64, -0.58], [0.52, -0.8]]] };
    if (v === "q") return { cap: cap(arc(200, -16, () => 1.04, 16), [[0.92, -0.32], [0.72, -0.52], [0.4, -0.6], [0.1, -0.64], [-0.2, -0.5], [-0.46, -0.24], [-0.66, 0.02], [-0.96, 0.04]]),
      strokes: [[[0.5, -0.64], [0.0, -0.8], [-0.5, -0.7]], [[0.7, -0.54], [0.2, -0.7], [-0.4, -0.56]], [[0.2, -0.62], [-0.3, -0.56], [-0.7, -0.28]]] };
    if (v === "side") return { cap: cap(arc(165, -20, () => 1.04, 16), [[0.86, -0.36], [0.6, -0.5], [0.36, -0.44], [0.16, -0.2], [0.06, 0.06], [-0.3, 0.2], [-0.94, 0.2]]),
      strokes: [[[0.7, -0.52], [0.0, -0.74], [-0.7, -0.52]], [[0.4, -0.42], [-0.2, -0.5], [-0.8, -0.22]], [[0.2, -0.2], [-0.3, -0.2], [-0.86, 0.06]]] };
    return { cap: cap(arc(160, 20, () => 1.04, 16), [[0.94, 0.28], ...edge([0.94, 0.28], [-0.94, 0.28], 0.04, 7)]),
      strokes: [[[0, -0.85], [0, -0.3], [0, 0.2]], [[-0.5, -0.7], [-0.4, -0.2], [-0.4, 0.24]], [[0.5, -0.7], [0.4, -0.2], [0.4, 0.24]]] };
  } },
  // 17. classic side part (1940s / Victorian): neat, volume to one side, crisp part line
  sidepart: { name: "classic side part", tags: ["short", "male", "formal", "1940s", "victorian"], gen: (v) => {
    const r = (a: number) => 1.05 + 0.05 * Math.max(0, Math.cos((a + 50) * D2R));
    if (v === "front") return { cap: cap(arc(196, -16, r, 16), [[0.98, -0.32], [0.8, -0.4], ...edge([0.8, -0.4], [-0.46, -0.6], -0.1, 7), [-0.7, -0.46], [-0.96, -0.3]]),
      strokes: [[[-0.46, -0.62], [-0.42, -0.8], [-0.36, -0.93]], [[-0.3, -0.76], [0.2, -0.78], [0.72, -0.5]]] };
    if (v === "q") return { cap: cap(arc(200, -14, r, 16), [[0.94, -0.32], [0.8, -0.42], ...edge([0.8, -0.42], [-0.1, -0.6], -0.08, 6), [-0.35, -0.4], [-0.6, -0.04], [-0.96, 0.04]]),
      strokes: [[[-0.2, -0.64], [-0.22, -0.84], [-0.2, -0.96]], [[-0.1, -0.78], [0.4, -0.76], [0.84, -0.48]]] };
    if (v === "side") return { cap: cap(arc(165, -18, r, 16), [[0.88, -0.32], [0.72, -0.42], ...edge([0.72, -0.42], [0.2, -0.34], -0.04, 4), [0.1, -0.18], [0.02, 0.04], [-0.2, 0.18], [-0.6, 0.3], [-0.94, 0.26]]),
      strokes: [[[0.5, -0.72], [0.0, -0.86], [-0.5, -0.8]], [[0.6, -0.5], [0.0, -0.64], [-0.6, -0.5]]] };
    return { cap: cap(arc(160, 20, r, 16), [[0.92, 0.3], ...edge([0.92, 0.3], [-0.92, 0.3], 0.05, 7)]), strokes: [[[-0.3, -0.9], [-0.32, -0.6], [-0.3, -0.4]], null] };
  } },
  // 18. comb-over: balding band + a few long strands combed across the bare crown
  combover: { name: "comb-over", tags: ["short", "elder", "male", "comedy"], freeStrokes: true, gen: (v) => {
    const b = STYLES.balding.gen(v);
    const s0: Record<ViewKey, (P[] | null)[]> = {
      front: [[[-0.9, -0.4], [-0.3, -0.7], [0.5, -0.72], [0.9, -0.46]], [[-0.92, -0.3], [-0.3, -0.58], [0.5, -0.6], [0.94, -0.34]], [[-0.9, -0.5], [-0.2, -0.82], [0.6, -0.8]]],
      q: [[[-0.9, -0.36], [-0.3, -0.76], [0.4, -0.72], [0.86, -0.44]], [[-0.86, -0.2], [-0.2, -0.6], [0.5, -0.58], [0.88, -0.36]], [[-0.94, -0.5], [-0.2, -0.86], [0.5, -0.8]]],
      side: [[[-0.4, -0.78], [0.0, -0.86], [0.4, -0.78]], [[-0.5, -0.66], [0.0, -0.72], [0.5, -0.62]], null],
      back: [[[-0.9, -0.4], [0, -0.7], [0.9, -0.4]], [[-0.9, -0.26], [0, -0.52], [0.9, -0.26]], null] };
    const s = Object.fromEntries(Object.entries(s0).map(([k, l]) => [k, l.map((q) => q && q.map(([x, y]) => [x * 0.94, y * 0.86 + 0.02] as P))])) as Record<ViewKey, (P[] | null)[]>;
    return { ...b, strokes: s[v] };
  } },
  // 19. mullet: short neat top and sides, long at the back
  mullet: { name: "mullet", tags: ["medium", "male", "1980s", "retro"], gen: (v) => {
    if (v === "front") return { cap: cap(arc(194, -14, () => 1.07, 16), [[0.98, -0.3], [0.8, -0.42], ...edge([0.8, -0.42], [-0.8, -0.42], -0.06, 8, 0.03, 4), [-0.98, -0.3]]),
      back: [[1.0, 0.0], [1.08, 0.5], [0.96, 0.8], [0.7, 0.72], [-0.7, 0.72], [-0.96, 0.8], [-1.08, 0.5], [-1.0, 0.0], [0, -0.6]], strokes: [[[-0.4, -0.8], [0, -0.64], [0.5, -0.5]], null] };
    if (v === "q") return { cap: cap(arc(198, -14, () => 1.07, 16), [[0.94, -0.3], [0.78, -0.44], ...edge([0.78, -0.44], [0.0, -0.52], -0.04, 5, 0.03, 3), [-0.3, -0.36], [-0.55, -0.06], [-0.7, 0.3], [-0.9, 0.82], [-1.15, 0.74], [-1.1, 0.3]]),
      strokes: [[[-0.1, -0.8], [0.3, -0.64], [0.7, -0.48]], [[-0.8, 0.0], [-0.92, 0.4], [-1.0, 0.7]]] };
    if (v === "side") return { cap: cap(arc(162, -18, () => 1.07, 16), [[0.88, -0.32], [0.7, -0.44], ...edge([0.7, -0.44], [0.24, -0.34], -0.03, 4), [0.12, -0.14], [0.04, 0.08], [-0.2, 0.3], [-0.4, 0.88], [-0.9, 0.94], [-1.1, 0.5]]),
      strokes: [[[0.4, -0.7], [-0.2, -0.76], [-0.7, -0.5]], [[-0.6, 0.1], [-0.7, 0.5], [-0.7, 0.86]]] };
    return { cap: cap(arc(165, 15, () => 1.07, 16), [[1.04, 0.3], [1.06, 0.8], ...edge([1.06, 0.8], [-1.06, 0.8], 0.06, 8, 0.04, 5), [-1.04, 0.3]]),
      strokes: [[[-0.4, 0.3], [-0.45, 0.75]], [[0.4, 0.3], [0.45, 0.75]]] };
  } },
  // 20. afro puffs: hair pulled to two big round puffs high on the head, centre part
  afropuffs: { name: "afro puffs", tags: ["curly", "female", "kid", "tied", "volume"], gen: (v) => {
    const puff = (cx: number, cy: number, r: number): P[] => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, k = 1 + 0.07 * Math.sin(a * 9); return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * 0.94] as P; });
    const ring = (cx: number, cy: number, r: number): [number, number, number][] => [[cx - r * 0.35, cy - r * 0.2, 0.09], [cx + r * 0.3, cy - r * 0.3, 0.09], [cx, cy + r * 0.35, 0.09]];
    const base = STYLES.bun.gen(v);
    if (v === "front") return { cap: base.cap, extra: [puff(-0.98, -0.78, 0.46), puff(0.98, -0.78, 0.46)], strokes: [[[0, -0.6], [0, -0.84]], null], curls: [...ring(-0.98, -0.78, 0.46), ...ring(0.98, -0.78, 0.46)] };
    if (v === "q") return { cap: base.cap, extra: [puff(-0.98, -0.74, 0.46), puff(0.62, -0.98, 0.42)], strokes: [[[0.1, -0.58], [0.05, -0.85]], null], curls: [...ring(-0.98, -0.74, 0.46), ...ring(0.62, -0.98, 0.42)] };
    if (v === "side") return { cap: base.cap, extra: [puff(-0.4, -1.02, 0.46), puff(-0.2, -1.12, 0.4)], strokes: [null, null], curls: [...ring(-0.4, -1.02, 0.46), ...ring(-0.2, -1.12, 0.4)] };
    return { cap: base.cap, extra: [puff(-0.98, -0.78, 0.46), puff(0.98, -0.78, 0.46)], strokes: [[[0, 0.26], [0, -0.8]], null], curls: [...ring(-0.98, -0.78, 0.46), ...ring(0.98, -0.78, 0.46)] };
  } },
  // 21. pigtails: centre part, two low tails tied at the sides
  pigtails: { name: "low pigtails", tags: ["long", "female", "kid", "tied"], ez: [{ front: -5, q: -5, side: 21, back: 22 }, { front: -5, q: -5, side: -5, back: 22 }], gen: (v) => {
    const tail = (x: number, y: number, dir: number, len = 1.0): P[] => [[x, y - 0.06], [x + dir * 0.36, y + 0.08], [x + dir * 0.62, y + 0.5], [x + dir * 0.56, y + len * 0.95], [x + dir * 0.36, y + len * 1.12], [x + dir * 0.26, y + 0.62], [x + dir * 0.08, y + 0.3], [x - dir * 0.04, y + 0.12]];
    const base = STYLES.bun.gen(v);
    const part: (P[] | null)[] = [[[0, -0.58], [0, -0.86]], null];
    if (v === "front") return { cap: base.cap, extra: [tail(-0.9, -0.16, -1), tail(0.9, -0.16, 1)], strokes: part };
    if (v === "q") return { cap: base.cap, extra: [tail(-0.92, -0.1, -1), tail(0.9, -0.12, 1, 0.9)], strokes: [[[0.1, -0.58], [0.04, -0.86]], null] };
    if (v === "side") return { cap: base.cap, extra: [tail(-0.5, -0.05, -1), tail(-0.3, -0.12, -1, 0.9)], strokes: [null, null] };
    return { cap: base.cap, extra: [tail(-0.9, -0.16, -1), tail(0.9, -0.16, 1)], strokes: [[[0, 0.26], [0, -0.8]], null] };
  } },
  // 22. space buns: straight bangs + two smooth twisted buns high on the head
  spacebuns: { name: "space buns", tags: ["long", "female", "tied", "fashion"], gen: (v) => {
    const knot = (cx: number, cy: number, r: number): P[] => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return [cx + Math.cos(a) * r * (1 + 0.05 * Math.sin(a * 3)), cy + Math.sin(a) * r * 0.92] as P; });
    const swirl = (cx: number, cy: number, r: number): P[] => Array.from({ length: 9 }, (_, i) => { const a = i * 0.75, rr = r * (0.75 - i * 0.07); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9] as P; });
    const f = STYLES.fringe.gen(v);
    if (v === "front") return { cap: f.cap, extra: [knot(-0.72, -0.98, 0.34), knot(0.72, -0.98, 0.34)], strokes: [swirl(-0.72, -0.98, 0.34), swirl(0.72, -0.98, 0.34)] };
    if (v === "q") return { cap: f.cap, extra: [knot(-0.74, -0.92, 0.34), knot(0.48, -1.06, 0.31)], strokes: [swirl(-0.74, -0.92, 0.34), swirl(0.48, -1.06, 0.31)] };
    if (v === "side") return { cap: f.cap, extra: [knot(-0.3, -1.08, 0.34), knot(-0.1, -1.14, 0.3)], strokes: [swirl(-0.3, -1.08, 0.34), null] };
    return { cap: f.cap, extra: [knot(-0.72, -0.98, 0.34), knot(0.72, -0.98, 0.34)], strokes: [swirl(-0.72, -0.98, 0.34), swirl(0.72, -0.98, 0.34)] };
  } },
  // 23. long wavy: middle part, long hair with rippling edges
  longwavy: { name: "long wavy", tags: ["long", "female", "wavy"], gen: (v) => {
    const R = () => 1.12;
    const fall = (x0: number, x1: number, y: number): P[] => [[x0, 0.1], ...edge([x0, 0.1], [x1, y], 0, 6, 0.08, 3), [x1, y]];
    if (v === "front") return { cap: [[0, -0.9], ...arc(-90, 20, R, 12), [1.06, 0.3], [0.86, 0.1], [0.8, -0.2], [0.45, -0.5], [0.06, -0.6], [0, -0.62], [-0.06, -0.6], [-0.45, -0.5], [-0.8, -0.2], [-0.86, 0.1], [-1.06, 0.3], ...arc(160, 268, R, 12)],
      back: drape(-1.12, 1.12, 1.15, -0.62, 0.62, 0.09, 2.5),
      strokes: [[[0.02, -0.86], [0.4, -0.6], [0.82, -0.2]], [[-0.02, -0.86], [-0.4, -0.6], [-0.82, -0.2]], [[1.0, 0.3], [1.08, 0.7], [1.0, 1.1]]] };
    if (v === "q") return { cap: [[0.2, -0.9], ...arc(-80, 20, R, 12), [1.0, 0.3], [0.84, 0.1], [0.76, -0.24], [0.45, -0.5], [0.2, -0.6], [-0.1, -0.52], [-0.3, -0.3], [-0.5, 0.3], ...edge([-0.5, 0.3], [-0.82, 1.2], 0, 5, 0.08, 2.5), [-0.82, 1.2], [-1.16, 1.26], ...arc(165, 262, R, 12)],
      back: drape(-1.14, 1.06, 1.1, -0.3, 0.55, 0.09, 2.5),
      strokes: [[[0.2, -0.86], [0.5, -0.6], [0.8, -0.24]], [[-0.4, -0.6], [-0.6, 0.2], [-0.84, 1.0]], null] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.82, -0.28], [0.5, -0.42], [0.2, -0.2], [0.1, 0.3], ...edge([0.1, 0.3], [-0.1, 1.22], 0, 5, 0.08, 2.5), [-0.1, 1.22], [-0.7, 1.3], ...edge([-0.7, 1.3], [-1.1, 0.6], 0, 4, 0.08, 2), [-1.1, 0.6], ...arc(170, 268, R, 12)],
      strokes: [[[-0.1, -0.86], [-0.5, -0.2], [-0.6, 1.0]], [[0.3, -0.7], [0.1, 0.0], [-0.2, 1.0]], null] };
    return { cap: [...arc(195, 345, R, 18), [1.06, 0.4], ...edge([1.06, 0.4], [1.12, 1.3], 0, 5, 0.08, 2.5), [1.12, 1.3], ...edge([1.12, 1.3], [-1.12, 1.3], 0.08, 9, 0.05, 5), [-1.12, 1.3], ...edge([-1.12, 1.3], [-1.06, 0.4], 0, 5, 0.08, 2.5)],
      strokes: [[[0, -0.88], [0.1, 0.2], [0.0, 1.2]], [[-0.5, -0.7], [-0.6, 0.3], [-0.7, 1.2]], [[0.5, -0.7], [0.6, 0.3], [0.7, 1.2]]] };
  } },
  // 24. two braids: centre part, plaits hanging forward over the shoulders
  braids: { name: "two braids", tags: ["long", "female", "kid", "tied", "traditional"], ez: [{ front: -5, q: -5, side: 21, back: 22 }, { front: -5, q: -5, side: 21, back: 22 }], gen: (v) => {
    const braid = (x0: number, y0: number, x1: number, y1: number, w = 0.15, n = 6): P[] => {
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, L: P[] = [], Rr: P[] = [];
      for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), ww = w * (i % 2 ? 1.2 : 0.8) * (1 - 0.25 * t); L.push([x0 + dx * t + nx * ww, y0 + dy * t + ny * ww]); Rr.push([x0 + dx * t - nx * ww, y0 + dy * t - ny * ww]); }
      return [...L, [x1 + dx / l * 0.12, y1 + dy / l * 0.12], ...Rr.reverse()];
    };
    const zig = (x0: number, y0: number, x1: number, y1: number): P[] => Array.from({ length: 9 }, (_, i) => { const t = 0.35 + (i / 8) * 0.6; return [x0 + (x1 - x0) * t + (i % 2 ? 0.07 : -0.07), y0 + (y1 - y0) * t] as P; });
    const base = STYLES.bun.gen(v);
    if (v === "front") return { cap: base.cap, extra: [braid(-0.92, -0.1, -1.0, 1.55), braid(0.92, -0.1, 1.0, 1.55)], strokes: [[[0, -0.58], [0, -0.86]], zig(-0.92, -0.1, -1.0, 1.55), zig(0.92, -0.1, 1.0, 1.55)] };
    if (v === "q") return { cap: base.cap, extra: [braid(-0.78, 0.0, -0.72, 1.5), braid(0.92, -0.06, 0.98, 1.45)], strokes: [[[0.1, -0.58], [0.04, -0.86]], zig(-0.78, 0.0, -0.72, 1.5), zig(0.92, -0.06, 0.98, 1.45)] };
    if (v === "side") return { cap: base.cap, extra: [braid(-0.32, 0.0, 0.08, 1.5), braid(-0.52, -0.04, -0.2, 1.42)], strokes: [null, zig(-0.32, 0.0, 0.08, 1.5), null] };
    return { cap: base.cap, extra: [braid(-0.82, 0.0, -1.06, 1.25), braid(0.82, 0.0, 1.06, 1.25)], strokes: [[[0, 0.26], [0, -0.8]], zig(-0.82, 0.0, -1.06, 1.25), zig(0.82, 0.0, 1.06, 1.25)] };
  } },
  // 25. locs: shoulder-length locs with rounded tips, rope texture
  locs: { name: "shoulder locs", tags: ["long", "textured", "unisex"], gen: (v) => {
    const R = () => 1.12;
    const tips = (a: P, b: P, n: number) => edge(a, b, 0.05, n, 0.06, n / 2 + 0.5);
    if (v === "front") return { cap: [...arc(195, 345, R, 18), [1.1, 0.0], [1.14, 0.62], ...tips([1.14, 0.62], [0.86, 0.64], 3), [0.86, 0.64], [0.84, 0.0], [0.76, -0.3], ...edge([0.76, -0.3], [-0.76, -0.3], 0.06, 9, 0.05, 5), [-0.76, -0.3], [-0.84, 0.0], [-0.86, 0.64], ...tips([-0.86, 0.64], [-1.14, 0.62], 3), [-1.14, 0.62], [-1.1, 0.0]],
      back: drape(-1.18, 1.18, 1.05, -0.62, 0.62, 0.07, 3.5),
      strokes: [[[0.98, 0.05], [1.0, 0.5], [0.98, 0.95]], [[-0.98, 0.05], [-1.0, 0.5], [-0.98, 0.95]], [[0.3, -0.82], [0.5, -0.55], [0.55, -0.36]], [[-0.3, -0.82], [-0.5, -0.55], [-0.55, -0.36]]] };
    if (v === "q") return { cap: [...arc(198, 345, R, 18), [1.08, 0.0], [1.1, 0.5], [0.9, 0.52], [0.82, 0.0], [0.74, -0.3], ...edge([0.74, -0.3], [-0.1, -0.4], 0.05, 6, 0.05, 3.5), [-0.1, -0.4], [-0.3, -0.2], [-0.45, 0.3], [-0.5, 1.0], ...tips([-0.5, 1.0], [-1.2, 1.0], 5), [-1.2, 1.0], [-1.18, 0.3]],
      back: drape(-1.2, 1.12, 1.05, -0.3, 0.55, 0.07, 3.5),
      strokes: [[[-0.6, 0.0], [-0.7, 0.5], [-0.72, 0.95]], [[-0.9, -0.1], [-1.0, 0.4], [-1.02, 0.95]], [[0.2, -0.84], [0.4, -0.56], [0.5, -0.36]], [[-0.3, -0.7], [-0.5, -0.3], [-0.55, 0.3]]] };
    if (v === "side") return { cap: [...arc(160, 345, R, 18), [0.9, -0.3], [0.6, -0.4], ...edge([0.6, -0.4], [0.24, -0.2], 0.03, 3, 0.04, 1.5), [0.24, -0.2], [0.1, 0.3], [0.0, 1.0], ...tips([0.0, 1.0], [-1.1, 1.0], 8), [-1.1, 1.0], [-1.2, 0.4]],
      strokes: [[[-0.2, -0.6], [-0.3, 0.2], [-0.3, 0.95]], [[-0.6, -0.7], [-0.75, 0.1], [-0.8, 0.95]], [[0.3, -0.8], [0.0, -0.3], [0.05, 0.4]], [[-0.9, -0.3], [-1.0, 0.3], [-1.0, 0.9]]] };
    return { cap: [...arc(195, 345, R, 18), [1.1, 0.4], [1.14, 1.05], ...tips([1.14, 1.05], [-1.14, 1.05], 11), [-1.14, 1.05], [-1.1, 0.4]],
      strokes: [-0.6, -0.2, 0.2, 0.6].map((x) => [[x * 0.8, -0.7], [x * 1.05, 0.2], [x, 1.0]] as P[]) };
  } },
  // 26. cornrows: close cap with parallel braided rows running front to back
  cornrows: { name: "cornrows", tags: ["short", "braided", "unisex", "textured"], gen: (v) => {
    const c = STYLES.buzz.gen(v), X = [-0.68, -0.34, 0, 0.34, 0.68];
    if (v === "front") return { cap: c.cap, strokes: X.map((x) => [[x, -0.42 - 0.12 * (1 - Math.abs(x))], [x * 0.92, -0.66], [x * 0.7, -0.84]] as P[]) };
    if (v === "q") return { cap: c.cap, strokes: [0, 1, 2, 3, 4].map((k) => [[0.78 - 0.27 * k, -0.46 - 0.06 * (k === 2 ? 1 : 0)], [0.35 - 0.22 * k, -0.82 + 0.06 * k], [-0.5 - 0.1 * k, -0.6 + 0.14 * k], [-0.9, -0.2 + 0.12 * k]] as P[]) };
    if (v === "side") return { cap: c.cap, strokes: [0, 1, 2, 3, 4].map((k) => arc(-30 + 7 * k, -150 - 7 * k, () => 0.98 - 0.08 * k, 8)) };
    return { cap: c.cap, strokes: X.map((x) => [[x * 0.7, -0.84], [x * 0.94, -0.3], [x, 0.24]] as P[]) };
  } },
  // 27. beehive (1960s): tall rounded dome, smooth flips at the ears
  beehive: { name: "beehive", tags: ["long", "female", "1960s", "retro", "volume"], gen: (v) => {
    const r = (sh: number) => (a: number) => 1.06 + 0.7 * Math.pow(Math.max(0, -Math.sin((a + sh) * D2R)), 3);
    if (v === "front") return { cap: cap(arc(196, -16, r(0), 22), [[1.0, -0.2], [1.06, 0.1], [1.14, 0.26], [0.92, 0.2], [0.86, -0.2], [0.55, -0.48], ...edge([0.55, -0.48], [-0.55, -0.48], 0.04, 6), [-0.86, -0.2], [-0.92, 0.2], [-1.14, 0.26], [-1.06, 0.1]]),
      strokes: [[[-0.6, -0.92], [0, -1.22], [0.6, -0.92]], [[-0.4, -0.62], [0.0, -0.76], [0.5, -0.56]]] };
    if (v === "q") return { cap: cap(arc(200, -16, r(10), 22), [[0.96, -0.2], [1.0, 0.1], [1.06, 0.24], [0.88, 0.2], [0.82, -0.2], [0.55, -0.48], ...edge([0.55, -0.48], [-0.05, -0.55], 0.04, 4), [-0.3, -0.3], [-0.5, 0.0], [-0.7, 0.2], [-1.0, 0.15]]),
      strokes: [[[-0.5, -0.96], [0.1, -1.22], [0.6, -0.9]], [[-0.2, -0.64], [0.3, -0.74], [0.7, -0.52]]] };
    if (v === "side") return { cap: cap(arc(165, -18, r(25), 22), [[0.88, -0.32], [0.6, -0.46], [0.3, -0.3], [0.14, 0.0], [0.05, 0.22], [-0.3, 0.2], [-0.94, 0.24]]),
      strokes: [[[-0.8, -0.8], [-0.2, -1.24], [0.5, -0.96]], [[-0.6, -0.4], [0.0, -0.7], [0.6, -0.56]]] };
    return { cap: cap(arc(160, 20, r(0), 22), [[0.94, 0.3], ...edge([0.94, 0.3], [-0.94, 0.3], 0.06, 7)]), strokes: [[[0, -1.3], [0.2, -0.6], [0, 0.2]], [[-0.5, -1.0], [-0.4, -0.3], [-0.3, 0.2]]] };
  } },
  // 28. top knot / man bun: hair pulled back from the face into a small knot at the back of the crown, undercut line
  topknot: { name: "top knot", tags: ["medium", "male", "tied", "modern"], gen: (v) => {
    const knot = (cx: number, cy: number, r: number): P[] => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [cx + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 0.86] as P; });
    if (v === "front") return { cap: cap(arc(196, -16, () => 1.04, 16), [[0.96, -0.36], [0.6, -0.54], [0.0, -0.6], [-0.6, -0.54], [-0.96, -0.36]]), back: knot(0, -0.98, 0.24),
      strokes: [[[0.3, -0.62], [0.12, -0.84]], [[-0.3, -0.62], [-0.12, -0.84]], [[0.96, -0.36], [0.98, -0.1]], [[-0.96, -0.36], [-0.98, -0.1]]] };
    if (v === "q") return { cap: cap(arc(200, -16, () => 1.04, 16), [[0.92, -0.36], [0.6, -0.54], [0.1, -0.58], [-0.36, -0.36], [-0.66, -0.1], [-0.96, -0.06]]), back: knot(-0.5, -0.96, 0.24),
      strokes: [[[0.4, -0.62], [0.0, -0.8], [-0.4, -0.86]], [[0.7, -0.5], [0.2, -0.66], [-0.3, -0.74]], [[-0.62, -0.06], [-0.7, 0.14]], null] };
    if (v === "side") return { cap: cap(arc(165, -20, () => 1.04, 16), [[0.86, -0.36], [0.5, -0.46], [0.2, -0.36], [-0.3, -0.3], [-0.7, -0.24], [-0.98, -0.12]]), back: knot(-0.8, -0.86, 0.24),
      strokes: [[[0.6, -0.5], [0.0, -0.78], [-0.6, -0.84]], [[0.3, -0.38], [-0.2, -0.56], [-0.7, -0.66]], [[-0.3, -0.3], [-0.2, -0.05]], null] };
    return { cap: cap(arc(160, 20, () => 1.04, 16), [[0.96, -0.1], ...edge([0.96, -0.1], [-0.96, -0.1], 0.04, 7)]), back: knot(0, -0.72, 0.26),
      strokes: [[[0.6, -0.12], [0.3, -0.5], [0.08, -0.68]], [[-0.6, -0.12], [-0.3, -0.5], [-0.08, -0.68]], null, null] };
  } },
  // 29. side shave: one side buzzed, the other long and swept over (asymmetric)
  sideshave: { name: "side shave", tags: ["medium", "punk", "unisex", "modern"], gen: (v) => {
    const vol = (a: number) => 1.1 + 0.1 * Math.max(0, Math.cos(a * D2R)) + 0.06 * Math.max(0, -Math.sin(a * D2R));
    const F: P[] = [[-0.72, -0.62], ...arc(-130, 12, vol, 16), [1.16, 0.46], [0.96, 0.52], [0.8, 0.22], [0.56, -0.08], [0.26, -0.27], [-0.04, -0.4], [-0.34, -0.5], [-0.55, -0.58]];
    const SF: P[] = [[-0.7, -0.62], [-0.95, -0.4], [-1.03, -0.1], [-0.97, 0.12], [-0.88, 0.05], [-0.86, -0.3], [-0.6, -0.56]];
    if (v === "front") return { cap: F, shave: SF, strokes: [[[-0.5, -0.8], [0.3, -0.7], [0.8, -0.2]], [[-0.2, -0.6], [0.4, -0.4], [0.86, 0.2]], [[-0.84, -0.46], [-0.96, -0.16]]] };
    if (v === "q") return { shave: [[-0.6, -0.66], [-0.9, -0.4], [-1.03, 0.0], [-0.95, 0.2], [-0.66, 0.1], [-0.5, -0.2], [-0.45, -0.5]], cap: [[-0.6, -0.66], ...arc(-125, 12, vol, 16), [1.1, 0.4], [0.92, 0.46], [0.78, 0.14], [0.56, -0.16], [0.2, -0.4], [-0.2, -0.56], [-0.45, -0.62]],
      strokes: [[[-0.4, -0.84], [0.3, -0.72], [0.8, -0.2]], [[-0.1, -0.62], [0.4, -0.4], [0.84, 0.16]], [[-0.7, -0.4], [-0.8, -0.1]]] };
    if (v === "side") return { shave: [[-0.6, -0.75], [-0.9, -0.5], [-1.03, -0.1], [-0.9, 0.25], [-0.3, 0.2], [0.05, 0.05], [0.15, -0.25], [0.4, -0.55], [0.0, -0.7]], cap: [[-0.6, -0.75], ...arc(-128, -12, vol, 12), [0.98, -0.06], [0.86, 0.05], [0.72, -0.3], [0.4, -0.55], [0.0, -0.68], [-0.3, -0.72]],
      strokes: [[[-0.4, -0.85], [0.3, -0.8], [0.85, -0.3]], [[-0.9, -0.2], [-0.8, 0.2]], [[0.1, -0.2], [0.0, 0.1]]] };
    return { cap: F.map(([x, y]) => [-x, y] as P).reverse(), shave: SF.map(([x, y]) => [-x, y] as P).reverse(), strokes: [[[0.5, -0.8], [-0.3, -0.7], [-0.8, -0.2]], [[0.84, -0.46], [0.96, -0.16]], null] };
  } },
  // 30. curtains (1990s): centre part, two curtain bangs curving outward to the cheekbones
  curtains: { name: "curtain bangs", tags: ["medium", "unisex", "1990s"], gen: (v) => {
    const R = () => 1.08;
    if (v === "front") return { cap: [[0, -0.88], ...arc(-90, 15, R, 12), [1.04, 0.1], [0.9, 0.08], [0.78, -0.2], [0.5, -0.4], [0.2, -0.5], [0.03, -0.62], [0, -0.66], [-0.03, -0.62], [-0.2, -0.5], [-0.5, -0.4], [-0.78, -0.2], [-0.9, 0.08], [-1.04, 0.1], ...arc(165, 270, R, 12)],
      strokes: [[[0.02, -0.82], [0.4, -0.6], [0.8, -0.2]], [[-0.02, -0.82], [-0.4, -0.6], [-0.8, -0.2]]] };
    if (v === "q") return { cap: [[0.15, -0.88], ...arc(-80, 15, R, 12), [1.0, 0.1], [0.86, 0.06], [0.74, -0.2], [0.48, -0.42], [0.2, -0.6], [0.12, -0.64], [0.0, -0.55], [-0.25, -0.4], [-0.45, -0.1], [-0.65, 0.1], [-1.0, 0.12], ...arc(172, 280, R, 12)],
      strokes: [[[0.16, -0.82], [0.5, -0.6], [0.82, -0.2]], [[0.1, -0.82], [-0.2, -0.56], [-0.5, -0.14]]] };
    if (v === "side") return { cap: cap(arc(162, -14, R, 16), [[0.92, -0.2], [0.8, -0.1], [0.72, -0.34], [0.5, -0.46], [0.25, -0.3], [0.12, 0.0], [-0.2, 0.2], [-0.6, 0.32], [-0.95, 0.28]]),
      strokes: [[[0.2, -0.84], [0.6, -0.56], [0.82, -0.16]], [[-0.3, -0.8], [-0.6, -0.4], [-0.8, 0.1]]] };
    return { cap: cap(arc(160, 20, R, 16), [[0.94, 0.34], ...edge([0.94, 0.34], [-0.94, 0.34], 0.06, 8, 0.02, 4)]), strokes: [[[0, -0.86], [0, -0.3], [0, 0.3]], null] };
  } },
  // 31. shag / wolf cut: choppy layered medium length with jagged ends
  shag: { name: "choppy shag", tags: ["medium", "unisex", "1970s", "rock"], gen: (v) => {
    const r = (a: number) => 1.1 + 0.05 * Math.abs(Math.sin(a * D2R * 8));
    if (v === "front") return { cap: [...arc(190, 350, r, 24), [1.12, 0.1], [1.16, 0.55], [0.98, 0.4], [1.0, 0.7], [0.85, 0.45], [0.82, -0.1], [0.6, -0.4], ...edge([0.6, -0.4], [-0.6, -0.4], 0.04, 8, 0.06, 5), [-0.6, -0.4], [-0.82, -0.1], [-0.85, 0.45], [-1.0, 0.7], [-0.98, 0.4], [-1.16, 0.55], [-1.12, 0.1]],
      strokes: [[[-0.3, -0.86], [-0.4, -0.6], [-0.36, -0.42]], [[0.3, -0.86], [0.4, -0.6], [0.36, -0.42]], [[0.96, -0.2], [1.02, 0.2], [0.94, 0.5]]] };
    if (v === "q") return { cap: [...arc(195, 350, r, 24), [1.08, 0.1], [1.1, 0.45], [0.94, 0.35], [0.84, -0.1], [0.6, -0.4], ...edge([0.6, -0.4], [-0.05, -0.48], 0.04, 5, 0.06, 3), [-0.05, -0.48], [-0.25, -0.3], [-0.4, 0.1], [-0.5, 0.6], [-0.7, 0.5], [-0.85, 0.8], [-1.0, 0.6], [-1.2, 0.7], [-1.15, 0.3]],
      strokes: [[[0.0, -0.86], [0.2, -0.6], [0.3, -0.44]], [[-0.5, -0.6], [-0.7, 0.0], [-0.8, 0.6]], null] };
    if (v === "side") return { cap: [...arc(165, 345, r, 24), [0.92, -0.3], [0.62, -0.42], ...edge([0.62, -0.42], [0.25, -0.25], 0.02, 3, 0.05, 1.5), [0.25, -0.25], [0.14, 0.1], [0.05, 0.5], [-0.2, 0.4], [-0.35, 0.8], [-0.6, 0.6], [-0.8, 0.85], [-1.0, 0.6], [-1.2, 0.5]],
      strokes: [[[0.3, -0.8], [0.0, -0.4], [-0.1, 0.1]], [[-0.5, -0.7], [-0.7, 0.0], [-0.8, 0.6]], null] };
    return { cap: [...arc(190, 350, r, 24), [1.12, 0.3], [1.1, 0.75], [0.8, 0.6], [0.55, 0.85], [0.3, 0.65], [0.0, 0.88], [-0.3, 0.65], [-0.55, 0.85], [-0.8, 0.6], [-1.1, 0.75], [-1.12, 0.3]],
      strokes: [[[0, -0.86], [0.1, 0.0], [0.0, 0.8]], [[-0.5, -0.7], [-0.6, 0.0], [-0.6, 0.7]], [[0.5, -0.7], [0.6, 0.0], [0.6, 0.7]]] };
  } },
  // ======================= expansion batch 2 (hairstyles 32-61) =======================
  // 32. flat-top: square, bristly, flat crown
  flattop: { name: "flat-top", tags: ["short", "male", "1980s", "military"], gen: (v) => {
    const r = (a: number) => 1.1 + 0.4 * Math.pow(Math.max(0, -Math.sin(a * D2R)), 1.5), flat = (p: P[]) => p.map(([x, y]) => [x, Math.max(y, -1.02)] as P);
    const bristle = (xs: number[], dx = 0): (P[] | null)[] => xs.map((x) => [[x + dx, -1.0], [x + dx * 0.6, -0.72]] as P[]);
    if (v === "front") return { cap: flat(std(v, r, null, 22)), strokes: bristle([-0.45, 0, 0.45]) };
    if (v === "q") return { cap: flat(std(v, r, null, 22)), strokes: bristle([-0.3, 0.15, 0.6], 0.05) };
    if (v === "side") return { cap: flat(std(v, r, null, 22)), strokes: [[[-0.7, -0.96], [0.0, -0.98], [0.7, -0.96]], null, null] };
    return { cap: flat(std(v, r, null, 22)), strokes: bristle([-0.45, 0, 0.45]) };
  } },
  // 33. caesar: short, combed forward to a straight horizontal fringe
  caesar: { name: "caesar crop", tags: ["short", "male", "ancient", "modern"], gen: (v) => {
    const R = () => 1.05;
    if (v === "front") return { cap: std(v, R, [[0.97, -0.3], [0.9, -0.4], ...edge([0.9, -0.4], [-0.9, -0.4], 0, 10, 0.025, 6), [-0.9, -0.4], [-0.97, -0.3]]),
      strokes: [-0.5, 0, 0.5].map((x) => [[x * 0.7, -0.86], [x, -0.45]] as P[]) };
    if (v === "q") return { cap: std(v, R, [[0.93, -0.32], [0.86, -0.42], ...edge([0.86, -0.42], [-0.1, -0.44], 0, 6, 0.025, 4), [-0.1, -0.44], [-0.38, -0.24], [-0.66, 0.02], [-0.96, 0.04]]),
      strokes: [[[0.1, -0.86], [0.4, -0.46]], [[-0.3, -0.8], [0.0, -0.46]], [[0.45, -0.8], [0.7, -0.44]]] };
    if (v === "side") return { cap: std(v, R, [[0.9, -0.34], [0.8, -0.42], [0.5, -0.4], [0.2, -0.18], [0.06, 0.06], [-0.3, 0.22], [-0.94, 0.2]]),
      strokes: [[[-0.4, -0.8], [0.3, -0.7], [0.75, -0.44]], [[-0.7, -0.5], [0, -0.5], [0.5, -0.42]], null] };
    return { cap: std(v, R), strokes: [[[0, -0.85], [0, 0.2]], null, null] };
  } },
  // 34. faux hawk: faded sides (scalp tint) + a short tufted ridge rising toward the front
  fauxhawk: { name: "faux hawk", tags: ["short", "male", "modern", "teen"], gen: (v) => {
    const shave = std(v, () => 1.03);
    if (v === "front") return { shave, cap: [[-0.32, -0.66], [-0.3, -0.92], [-0.18, -1.08], [-0.06, -0.98], [0.0, -1.16], [0.08, -1.0], [0.2, -1.1], [0.3, -0.92], [0.32, -0.66], [0, -0.6]], strokes: [[[0, -1.1], [0, -0.7]]] };
    if (v === "q") return { shave, cap: [[-0.3, -0.72], [-0.36, -0.95], [-0.15, -1.08], [0.0, -1.0], [0.18, -1.16], [0.32, -1.02], [0.52, -1.04], [0.62, -0.78], [0.4, -0.66], [0.0, -0.66]], strokes: [[[0.1, -1.05], [0.3, -0.74]]] };
    if (v === "side") return { shave, cap: [[-0.7, -0.6], [-0.65, -0.85], [-0.4, -0.98], [-0.1, -1.02], [0.2, -1.12], [0.5, -1.0], [0.78, -0.95], [0.72, -0.7], [0.2, -0.82], [-0.3, -0.78]], strokes: [[[-0.5, -0.9], [0.1, -0.98], [0.6, -0.9]]] };
    return { shave, cap: [[-0.28, 0.0], [-0.32, -0.6], [-0.2, -0.98], [0, -1.06], [0.2, -0.98], [0.32, -0.6], [0.28, 0.0], [0, 0.05]], strokes: [[[0, -1.0], [0, -0.1]]] };
  } },
  // 35. bedhead: irregular rounded tufts every way, messy fringe
  bedhead: { name: "bedhead", tags: ["short", "unisex", "kid", "comedy"], gen: (v) => {
    const A = [0.16, 0.08, 0.22, 0.06, 0.18, 0.1];
    const r = (_a: number, t: number) => 1.07 + A[Math.min(5, Math.floor(t * 6))] * Math.pow(Math.abs(Math.sin(t * Math.PI * 6)), 4);
    if (v === "front") return { cap: std(v, r, [[0.97, -0.3], [0.86, -0.4], ...edge([0.86, -0.4], [-0.86, -0.4], -0.06, 9, 0.06, 3.5), [-0.86, -0.4], [-0.97, -0.3]], 30),
      strokes: [[[-0.5, -0.6], [-0.3, -0.85]], [[0.2, -0.62], [0.45, -0.85]], [[-0.1, -0.7], [-0.15, -0.9]]] };
    if (v === "q") return { cap: std(v, r, [[0.93, -0.3], [0.82, -0.42], ...edge([0.82, -0.42], [-0.05, -0.46], -0.04, 6, 0.06, 2.5), [-0.1, -0.46], [-0.38, -0.24], [-0.62, 0.02], [-0.96, 0.04]], 30),
      strokes: [[[0.0, -0.6], [0.2, -0.86]], [[0.5, -0.6], [0.7, -0.8]], [[-0.4, -0.6], [-0.5, -0.86]]] };
    if (v === "side") return { cap: std(v, r, null, 30), strokes: [[[-0.4, -0.6], [-0.6, -0.86]], [[0.2, -0.62], [0.3, -0.9]], null] };
    return { cap: std(v, r, null, 30), strokes: [[[-0.3, -0.5], [-0.4, -0.85]], [[0.3, -0.5], [0.4, -0.85]], null] };
  } },
  // 36. curly top, faded sides
  curlytop: { name: "curly top fade", tags: ["short", "curly", "male", "modern"], gen: (v) => {
    const b = (a: number) => 1.12 + 0.16 * Math.max(0, -Math.sin(a * D2R)) + 0.05 * Math.sin(a * D2R * 14), shave = std(v, () => 1.03);
    const top = (a0: number, a1: number, line: P[]) => cap(arc(a0, a1, b, 28), line);
    if (v === "front") return { shave, cap: top(198, -18, [[1.0, -0.3], [0.9, -0.42], ...edge([0.9, -0.42], [-0.9, -0.42], -0.08, 8, 0.04, 6), [-0.9, -0.42], [-1.0, -0.3]]), curls: ringsAlong(200, -20, 7, b, 0.8, 0.09) };
    if (v === "q") return { shave, cap: top(200, -18, [[0.96, -0.3], [0.86, -0.42], ...edge([0.86, -0.42], [-0.1, -0.5], -0.05, 6, 0.04, 4), [-0.4, -0.42], [-0.8, -0.3], [-1.0, -0.26]]), curls: ringsAlong(200, -20, 7, b, 0.84, 0.09) };
    if (v === "side") return { shave, cap: top(172, -18, [[0.9, -0.34], [0.6, -0.46], [0.2, -0.5], [-0.3, -0.5], [-0.7, -0.42], [-1.04, -0.26]]), curls: ringsAlong(175, -20, 7, b, 0.84, 0.09) };
    return { shave, cap: top(192, -12, [[1.04, -0.24], ...edge([1.04, -0.24], [-1.04, -0.24], 0.05, 8, 0.04, 6)]), curls: ringsAlong(192, -12, 7, b, 0.84, 0.09) };
  } },
  // 37. high-top fade (1990s): a tall flat-sided box
  hightop: { name: "high-top fade", tags: ["short", "male", "1990s", "volume"], gen: (v) => {
    if (v === "front") return { cap: cap([[-0.97, -0.4], [-1.0, -0.9], [-0.96, -1.45], [-0.72, -1.56], [0.72, -1.56], [0.96, -1.45], [1.0, -0.9], [0.97, -0.4]], DL(v)), strokes: [[[-0.5, -1.4], [-0.45, -0.7]], [[0.5, -1.4], [0.45, -0.7]]] };
    if (v === "q") return { cap: cap([[-0.97, -0.2], [-1.02, -0.8], [-0.92, -1.45], [-0.6, -1.56], [0.75, -1.5], [0.97, -1.38], [0.98, -0.85], [0.93, -0.42]], DL(v)), strokes: [[[-0.3, -1.4], [-0.3, -0.7]], [[0.5, -1.36], [0.5, -0.7]]] };
    if (v === "side") return { cap: cap([[-0.97, -0.1], [-1.02, -0.8], [-0.92, -1.45], [-0.6, -1.56], [0.6, -1.56], [0.92, -1.45], [0.96, -0.8], [0.88, -0.42]], DL(v)), strokes: [[[-0.4, -1.4], [-0.4, -0.7]], [[0.4, -1.4], [0.4, -0.7]]] };
    return { cap: cap([[-0.97, 0.2], [-1.0, -0.8], [-0.96, -1.45], [-0.72, -1.56], [0.72, -1.56], [0.96, -1.45], [1.0, -0.8], [0.97, 0.2]], DL(v)), strokes: [[[-0.5, -1.4], [-0.45, -0.3]], [[0.5, -1.4], [0.45, -0.3]]] };
  } },
  // 38. 360 waves: close crop with concentric ripples around the crown
  waves: { name: "360 waves", tags: ["short", "male", "textured", "modern"], gen: (v) => {
    const R = () => 1.035, rs = [0.3, 0.5, 0.7, 0.9];
    if (v === "front") return { cap: std(v, R), strokes: rs.map((r) => ripple(0, -0.98, r, 30, 150)) };
    if (v === "q") return { cap: std(v, R), strokes: rs.map((r) => ripple(-0.25, -0.92, r, 20, 160)) };
    if (v === "side") return { cap: std(v, R), strokes: rs.map((r) => ripple(-0.3, -0.82, r, 0, 180)) };
    return { cap: std(v, R), strokes: rs.map((r) => ripple(0, -0.7, r, 10, 170)) };
  } },
  // 39. widow's peak: deep V at the hairline, receding temples, swept back with lift
  widowspeak: { name: "widow's peak", tags: ["short", "male", "villain", "elder"], gen: (v) => {
    const R = () => 1.08;
    if (v === "front") return { cap: std(v, R, [[0.96, -0.32], [0.82, -0.58], [0.52, -0.64], [0.2, -0.6], [0, -0.4], [-0.2, -0.6], [-0.52, -0.64], [-0.82, -0.58], [-0.96, -0.32]]),
      strokes: [[[0, -0.46], [0.05, -0.7], [0.1, -0.88]], [[0.3, -0.64], [0.36, -0.86]], [[-0.3, -0.64], [-0.36, -0.86]]] };
    if (v === "q") return { cap: std(v, R, [[0.92, -0.32], [0.78, -0.58], [0.5, -0.64], [0.3, -0.48], [0.1, -0.6], [-0.2, -0.52], [-0.46, -0.26], [-0.66, 0.02], [-0.96, 0.04]]),
      strokes: [[[0.3, -0.52], [0.0, -0.78], [-0.4, -0.84]], [[0.6, -0.62], [0.2, -0.86], [-0.3, -0.9]], null] };
    if (v === "side") return { cap: std(v, R, [[0.84, -0.42], [0.7, -0.6], [0.45, -0.52], [0.2, -0.22], [0.06, 0.06], [-0.3, 0.2], [-0.94, 0.2]]),
      strokes: [[[0.7, -0.6], [0.0, -0.84], [-0.7, -0.6]], [[0.4, -0.5], [-0.2, -0.6], [-0.8, -0.3]], null] };
    return { cap: std(v, R), strokes: [[[0, -0.85], [0, 0.2]], null, null] };
  } },
  // 40. surfer: medium, a long fringe swept across the forehead, covers the ears, flicked nape
  surfer: { name: "surfer sweep", tags: ["medium", "male", "beach", "1990s"], gen: (v) => {
    const R = () => 1.1;
    if (v === "front") return { cap: cap(arc(196, -12, R, 16), [[1.1, 0.1], [1.06, 0.3], [0.9, 0.2], [0.86, -0.05], [0.7, -0.18], ...edge([0.7, -0.18], [-0.5, -0.32], 0.08, 6, 0.03, 3), [-0.6, -0.3], [-0.86, -0.1], [-0.95, 0.2], [-1.1, 0.3], [-1.1, 0.1]]),
      strokes: [[[-0.4, -0.84], [0.2, -0.6], [0.7, -0.24]], [[-0.7, -0.7], [-0.1, -0.5], [0.4, -0.3]]] };
    if (v === "q") return { cap: cap(arc(200, -12, R, 16), [[1.06, 0.1], [1.0, 0.28], [0.86, 0.18], [0.8, -0.05], [0.66, -0.2], ...edge([0.66, -0.2], [0.0, -0.34], 0.06, 5, 0.03, 2.5), [-0.1, -0.34], [-0.36, -0.2], [-0.5, 0.2], [-0.66, 0.42], [-0.9, 0.36], [-1.1, 0.3]]),
      strokes: [[[-0.2, -0.84], [0.3, -0.6], [0.72, -0.24]], [[-0.6, -0.4], [-0.8, 0.0], [-0.9, 0.3]]] };
    if (v === "side") return { cap: cap(arc(165, -14, R, 16), [[0.95, -0.1], [0.85, 0.0], [0.76, -0.2], [0.5, -0.32], [0.22, -0.18], [0.12, 0.1], [0.05, 0.35], [-0.25, 0.45], [-0.6, 0.52], [-0.9, 0.45], [-1.1, 0.3]]),
      strokes: [[[-0.6, -0.6], [0.2, -0.7], [0.85, -0.2]], [[-0.8, 0.0], [-0.5, 0.3], [-0.2, 0.4]]] };
    return { cap: cap(arc(165, 15, R, 16), [[1.08, 0.3], [1.06, 0.55], ...edge([1.06, 0.55], [-1.06, 0.55], 0.06, 8, 0.05, 5), [-1.06, 0.55], [-1.08, 0.3]]), strokes: [[[-0.5, -0.7], [-0.5, 0.0], [-0.6, 0.5]], [[0.5, -0.7], [0.5, 0.0], [0.6, 0.5]]] };
  } },
  // 41. grunge: chin-length, middle part, straggly ends
  grunge: { name: "grunge chin-length", tags: ["medium", "unisex", "1990s", "rock"], gen: (v) => {
    const R = () => 1.1, tips = (a: P, b: P) => edge(a, b, 0.04, 4, 0.07, 2);
    if (v === "front") return { cap: [[0, -0.9], ...arc(-90, 15, R, 10), [1.1, 0.75], ...tips([1.1, 0.75], [0.82, 0.72]), [0.82, 0.72], [0.84, 0.1], [0.7, -0.3], [0.3, -0.55], [0.02, -0.66], [0, -0.68], [-0.02, -0.66], [-0.3, -0.55], [-0.7, -0.3], [-0.84, 0.1], [-0.82, 0.72], ...tips([-0.82, 0.72], [-1.1, 0.75]), [-1.1, 0.75], ...arc(165, 270, R, 10)],
      strokes: [[[0.02, -0.84], [0.5, -0.5], [0.95, 0.5]], [[-0.02, -0.84], [-0.5, -0.5], [-0.95, 0.5]]] };
    if (v === "q") return { cap: [[0.15, -0.9], ...arc(-80, 15, R, 10), [1.06, 0.7], ...tips([1.06, 0.7], [0.84, 0.66]), [0.84, 0.66], [0.8, 0.1], [0.66, -0.3], [0.3, -0.55], [0.15, -0.66], [0.0, -0.56], [-0.3, -0.35], [-0.45, 0.2], [-0.55, 0.72], ...tips([-0.55, 0.72], [-1.14, 0.72]), [-1.14, 0.72], ...arc(168, 280, R, 10)],
      strokes: [[[0.15, -0.84], [0.6, -0.5], [0.95, 0.5]], [[-0.2, -0.6], [-0.6, 0.0], [-0.9, 0.6]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.84, -0.28], [0.5, -0.42], [0.2, -0.2], [0.12, 0.3], [0.06, 0.75], ...tips([0.06, 0.75], [-1.1, 0.72]), [-1.1, 0.72], ...arc(170, 268, R, 10)],
      strokes: [[[0.2, -0.8], [-0.2, 0.0], [-0.3, 0.6]], [[-0.5, -0.7], [-0.8, 0.0], [-0.9, 0.6]]] };
    return { cap: [...arc(195, 345, R, 18), [1.08, 0.3], [1.1, 0.75], ...tips([1.1, 0.75], [-1.1, 0.75]), [-1.1, 0.75], [-1.08, 0.3]], strokes: [[[0, -0.86], [0, 0.0], [0.05, 0.7]], [[-0.6, -0.6], [-0.7, 0.1], [-0.8, 0.7]]] };
  } },
  // 42. short twists: bumpy crown of small twisted coils
  twists: { name: "short twists", tags: ["short", "textured", "unisex", "modern"], gen: (v) => {
    const r = (_a: number, t: number) => 1.1 + 0.07 * Math.abs(Math.sin(t * Math.PI * 11));
    const tw = (pts: [number, number][]): P[][] => pts.map(([x, y]) => [[x - 0.05, y - 0.1], [x + 0.05, y - 0.03], [x - 0.04, y + 0.04], [x + 0.04, y + 0.1]] as P[]);
    if (v === "front") return { cap: std(v, r, [[0.97, -0.28], [0.86, -0.38], ...edge([0.86, -0.38], [-0.86, -0.38], -0.08, 10, 0.04, 7), [-0.86, -0.38], [-0.97, -0.28]], 40), strokes: tw([[-0.55, -0.6], [0, -0.68], [0.55, -0.6], [-0.3, -0.84], [0.3, -0.84]]) };
    if (v === "q") return { cap: std(v, r, null, 40), strokes: tw([[-0.4, -0.6], [0.2, -0.66], [0.7, -0.52], [-0.1, -0.86], [0.45, -0.82]]) };
    if (v === "side") return { cap: std(v, r, null, 40), strokes: tw([[-0.6, -0.5], [0.0, -0.6], [0.5, -0.56], [-0.3, -0.8], [0.25, -0.84]]) };
    return { cap: std(v, r, null, 40), strokes: tw([[-0.55, -0.4], [0, -0.5], [0.55, -0.4], [-0.3, -0.75], [0.3, -0.75]]) };
  } },
  // 43. mop top (1960s): rounded mop covering the ears, fringe down to the brows
  moptop: { name: "mop top", tags: ["medium", "male", "1960s", "retro"], gen: (v) => {
    const R = () => 1.14;
    if (v === "front") return { cap: cap(arc(170, 10, R, 18), [[1.12, 0.3], [0.92, 0.32], [0.9, -0.1], [0.84, -0.22], ...edge([0.84, -0.22], [-0.84, -0.22], 0.03, 9, 0.025, 5), [-0.9, -0.1], [-0.92, 0.32], [-1.12, 0.3]]),
      strokes: [[[-0.5, -0.82], [-0.55, -0.5], [-0.5, -0.26]], [[0.2, -0.88], [0.2, -0.5], [0.25, -0.25]]] };
    if (v === "q") return { cap: cap(arc(172, 12, R, 18), [[1.1, 0.28], [0.9, 0.3], [0.86, -0.1], [0.8, -0.22], ...edge([0.8, -0.22], [-0.15, -0.26], 0.03, 6, 0.025, 3), [-0.3, -0.1], [-0.42, 0.3], [-0.8, 0.42], [-1.1, 0.36]]),
      strokes: [[[0.0, -0.86], [0.1, -0.5], [0.2, -0.26]], [[-0.5, -0.6], [-0.7, 0.0], [-0.8, 0.3]]] };
    if (v === "side") return { cap: cap(arc(158, -8, () => 1.13, 18), [[1.0, -0.14], [0.84, -0.2], [0.5, -0.24], [0.3, -0.1], [0.22, 0.2], [0.1, 0.42], [-0.4, 0.5], [-0.9, 0.42], [-1.08, 0.3]]),
      strokes: [[[0.2, -0.86], [0.6, -0.5], [0.8, -0.24]], [[-0.4, -0.7], [-0.6, 0.0], [-0.7, 0.4]]] };
    return { cap: cap(arc(160, 20, R, 18), [[1.06, 0.45], ...edge([1.06, 0.45], [-1.06, 0.45], 0.05, 9, 0.04, 5)]), strokes: [[[0, -0.86], [0, 0.0], [0, 0.4]], [[-0.6, -0.6], [-0.7, 0.0], [-0.7, 0.4]]] };
  } },
  // 44. flip (1960s): bouffant crown, chin-length ends flipped outward
  flip: { name: "flipped bob", tags: ["medium", "female", "1960s", "retro"], gen: (v) => {
    const r = (a: number) => 1.14 + 0.08 * Math.max(0, -Math.sin(a * D2R));
    if (v === "front") return { cap: [[0.25, -0.98], ...arc(-78, 25, r, 12), [1.05, 0.45], [1.25, 0.55], [1.3, 0.68], [1.1, 0.68], [0.88, 0.6], [0.82, 0.1], [0.7, -0.25], [0.3, -0.5], [-0.2, -0.52], [-0.6, -0.4], [-0.82, 0.1], [-0.88, 0.6], [-1.1, 0.68], [-1.3, 0.68], [-1.25, 0.55], [-1.05, 0.45], ...arc(155, 262, r, 12)],
      strokes: [[[0.25, -0.96], [0.5, -0.7], [0.75, -0.3]], [[0.2, -0.94], [-0.3, -0.7], [-0.75, -0.3]]] };
    if (v === "q") return { cap: [[0.35, -0.98], ...arc(-72, 25, r, 12), [1.0, 0.45], [1.2, 0.55], [1.24, 0.66], [1.05, 0.66], [0.84, 0.58], [0.78, 0.1], [0.62, -0.28], [0.3, -0.5], [0.0, -0.5], [-0.3, -0.3], [-0.45, 0.1], [-0.55, 0.62], [-0.9, 0.7], [-1.3, 0.72], [-1.32, 0.6], [-1.12, 0.45], ...arc(158, 266, r, 12)],
      strokes: [[[0.35, -0.96], [0.6, -0.7], [0.8, -0.3]], [[0.2, -0.9], [-0.3, -0.6], [-0.7, 0.2]]] };
    if (v === "side") return { cap: [[0.1, -0.98], ...arc(-80, -10, r, 10), [0.82, -0.3], [0.5, -0.42], [0.28, -0.2], [0.22, 0.2], [0.2, 0.6], [0.4, 0.72], [0.1, 0.76], [-0.5, 0.7], [-1.1, 0.7], [-1.3, 0.74], [-1.28, 0.6], [-1.12, 0.45], ...arc(160, 262, r, 12)],
      strokes: [[[0.1, -0.96], [-0.4, -0.5], [-0.8, 0.4]], [[0.4, -0.8], [0.1, -0.2], [0.1, 0.5]]] };
    return { cap: [...arc(195, 345, r, 18), [1.1, 0.45], [1.28, 0.56], [1.32, 0.7], [1.1, 0.7], ...edge([1.1, 0.7], [-1.1, 0.7], 0.05, 8), [-1.1, 0.7], [-1.32, 0.7], [-1.28, 0.56], [-1.1, 0.45]], strokes: [[[0, -1.0], [0, 0.0], [0, 0.6]], null] };
  } },
  // 45. asymmetric bob: long to the jaw on one side, cropped above the ear on the other
  asymbob: { name: "asymmetric bob", tags: ["medium", "female", "modern", "fashion"], gen: (v) => {
    const R = () => 1.12;
    if (v === "front") return { cap: [[0.1, -0.9], ...arc(-85, 30, R, 12), [1.04, 0.72], [0.84, 0.74], [0.82, 0.0], [0.6, -0.4], ...edge([0.6, -0.4], [-0.5, -0.5], 0.04, 5), [-0.7, -0.4], [-0.86, -0.1], [-0.9, 0.05], [-1.06, 0.0], ...arc(178, 265, R, 12)],
      strokes: [[[0.1, -0.88], [0.6, -0.5], [0.95, 0.5]], [[0.0, -0.86], [-0.5, -0.6], [-0.9, -0.1]]] };
    if (v === "q") return { cap: [[0.2, -0.9], ...arc(-80, 30, R, 12), [1.0, 0.7], [0.82, 0.72], [0.78, 0.0], [0.56, -0.4], [0.1, -0.52], [-0.2, -0.4], [-0.45, -0.1], [-0.6, 0.12], [-0.95, 0.12], ...arc(175, 265, R, 12)],
      strokes: [[[0.2, -0.88], [0.6, -0.5], [0.92, 0.5]], [[0.0, -0.8], [-0.5, -0.4], [-0.8, 0.0]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.82, -0.3], [0.5, -0.42], [0.25, -0.22], [0.1, 0.05], [-0.3, 0.12], [-0.8, 0.2], [-1.06, 0.1], ...arc(175, 268, R, 12)],
      strokes: [[[0.2, -0.86], [-0.3, -0.5], [-0.8, 0.0]], null] };
    return { cap: [...arc(195, 345, R, 18), [1.06, 0.0], [0.9, 0.08], ...edge([0.9, 0.08], [-0.9, 0.7], 0.05, 8), [-0.9, 0.7], [-1.06, 0.72]], strokes: [[[0, -0.86], [-0.1, 0.0], [-0.2, 0.6]], null] };
  } },
  // 46. high ponytail: gathered at the crown, the tail arcs up and falls behind
  highpony: { name: "high ponytail", tags: ["long", "female", "tied", "sporty"], gen: (v) => {
    const pc = STYLES.ponytail.gen(v);
    if (v === "front") return { cap: pc.cap, extra: [oval(0, -0.98, 0.26, 0.2)], strokes: [[[0.0, -0.84], [0.4, -0.62], [0.86, -0.34]], [[0.0, -0.84], [-0.4, -0.62], [-0.86, -0.34]]] };
    if (v === "q") return { cap: pc.cap, extra: [[[-0.45, -0.85], [-0.6, -1.08], [-0.95, -1.12], [-1.25, -0.9], [-1.4, -0.4], [-1.4, 0.1], [-1.3, 0.4], [-1.22, 0.05], [-1.18, -0.4], [-1.0, -0.75], [-0.75, -0.82]]],
      strokes: [[[0.3, -0.7], [-0.1, -0.86], [-0.5, -0.9]], [[-1.0, -0.9], [-1.28, -0.4], [-1.3, 0.2]]] };
    if (v === "side") return { cap: pc.cap, extra: [[[-0.55, -0.85], [-0.7, -1.08], [-1.05, -1.12], [-1.35, -0.9], [-1.5, -0.4], [-1.5, 0.1], [-1.4, 0.42], [-1.32, 0.05], [-1.28, -0.4], [-1.1, -0.75], [-0.85, -0.82]]],
      strokes: [[[0.6, -0.6], [0.0, -0.82], [-0.6, -0.88]], [[-1.1, -0.9], [-1.4, -0.4], [-1.42, 0.2]]] };
    return { cap: pc.cap, extra: [[[-0.2, -0.9], [0.0, -1.1], [0.22, -0.9], [0.28, -0.3], [0.2, 0.4], [0.05, 0.6], [-0.1, 0.4], [-0.25, -0.3]]], strokes: [[[0.0, -0.9], [0.05, -0.2], [0.05, 0.4]], null] };
  } },
  // 47. single side braid over one shoulder
  sidebraid: { name: "side braid", tags: ["long", "female", "tied", "fantasy", "traditional"], ez: [{ front: -5, q: -5, side: -5, back: 22 }], gen: (v) => {
    const pc = STYLES.ponytail.gen(v);
    if (v === "front") return { cap: pc.cap, extra: [plait(0.85, -0.05, 0.72, 1.5)], strokes: [[[-0.3, -0.84], [0.3, -0.66], [0.8, -0.3]], plaitZig(0.85, -0.05, 0.72, 1.5)] };
    if (v === "q") return { cap: pc.cap, extra: [plait(0.9, 0.0, 0.82, 1.45)], strokes: [[[-0.1, -0.84], [0.4, -0.64], [0.84, -0.3]], plaitZig(0.9, 0.0, 0.82, 1.45)] };
    if (v === "side") return { cap: pc.cap, extra: [plait(-0.1, 0.2, 0.2, 1.45)], strokes: [[[0.6, -0.56], [0.0, -0.76], [-0.7, -0.5]], plaitZig(-0.1, 0.2, 0.2, 1.45, 0.45)] };
    return { cap: pc.cap, extra: [plait(-0.6, 0.0, -1.02, 1.15)], strokes: [[[0.0, -0.8], [-0.3, -0.3], [-0.55, 0.0]], plaitZig(-0.6, 0.0, -1.02, 1.15)] };
  } },
  // 48. chignon: side-swept hair over the ears into a low bun at the nape
  chignon: { name: "low chignon", tags: ["long", "female", "tied", "formal", "elegant"], gen: (v) => {
    const R = () => 1.08;
    if (v === "front") return { cap: [[-0.4, -0.86], ...arc(-112, 25, R, 14), [0.98, 0.3], [0.86, 0.25], [0.82, -0.05], [0.55, -0.36], [0.1, -0.48], [-0.4, -0.56], [-0.7, -0.42], [-0.86, -0.1], [-0.9, 0.25], [-1.0, 0.3], ...arc(155, 248, R, 10)],
      extra: [oval(0, 0.42, 0.34, 0.28)], strokes: [[[-0.4, -0.84], [0.2, -0.6], [0.86, 0.1]], [[-0.4, -0.84], [-0.7, -0.5], [-0.9, 0.1]]] };
    if (v === "q") return { cap: [[-0.3, -0.86], ...arc(-105, 25, R, 14), [0.94, 0.3], [0.84, 0.25], [0.78, -0.05], [0.52, -0.38], [0.1, -0.5], [-0.25, -0.4], [-0.45, -0.1], [-0.55, 0.25], [-0.98, 0.3], ...arc(160, 252, R, 10)],
      extra: [oval(-0.86, 0.42, 0.34, 0.28)], strokes: [[[-0.3, -0.84], [0.3, -0.6], [0.84, 0.1]], [[-0.4, -0.5], [-0.7, 0.0], [-0.86, 0.3]], spiral(-0.86, 0.42, 0.26)] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.82, -0.3], [0.5, -0.42], [0.25, -0.2], [0.18, 0.2], [-0.2, 0.32], [-0.8, 0.3], [-1.06, 0.2], ...arc(170, 268, R, 10)],
      extra: [oval(-1.0, 0.4, 0.36, 0.3)], strokes: [[[0.3, -0.8], [-0.3, -0.4], [-0.8, 0.2]], [[0.5, -0.5], [0.0, -0.1], [-0.6, 0.25]], spiral(-1.0, 0.4, 0.28)] };
    return { cap: cap(arc(160, 20, R, 16), [[0.94, 0.3], ...edge([0.94, 0.3], [-0.94, 0.3], 0.06, 7)]), extra: [oval(0, 0.42, 0.4, 0.3)], strokes: [[[-0.6, 0.2], [-0.3, -0.5], [0.0, -0.84]], [[0.6, 0.2], [0.3, 0.0], [0.0, 0.2]], spiral(0, 0.42, 0.3)] };
  } },
  // 49. half-up: long hair, the top section tied into a small knot at the back
  halfup: { name: "half-up knot", tags: ["long", "female", "tied", "modern"], gen: (v) => {
    const l = STYLES.long.gen(v), k = v === "front" ? oval(0, -0.96, 0.2, 0.16) : v === "q" ? oval(-0.62, -0.92, 0.2, 0.17) : v === "side" ? oval(-0.82, -0.78, 0.2, 0.18) : oval(0, -0.6, 0.22, 0.18);
    return { ...l, extra: [k], strokes: [...(l.strokes ?? []), v === "back" ? [[-0.6, -0.2], [-0.3, -0.5], [-0.1, -0.6]] : null] };
  } },
  // 50. bantu knots: parted sections twisted into small knots over the head
  bantu: { name: "bantu knots", tags: ["short", "textured", "female", "tied", "traditional"], ez: [ALLZ, ALLZ, ALLZ, ALLZ, ALLZ, ALLZ], gen: (v) => {
    const pos: Record<ViewKey, [number, number][]> = {
      front: [[-0.62, -0.72], [0, -0.84], [0.62, -0.72], [-0.34, -1.0], [0.34, -1.0], [0, -1.1]],
      q: [[-0.4, -0.74], [0.25, -0.86], [0.78, -0.62], [-0.62, -0.98], [0.05, -1.04], [-0.25, -1.12]],
      side: [[-0.7, -0.6], [-0.05, -0.9], [0.6, -0.72], [-0.45, -0.98], [0.2, -1.02], [-0.15, -1.12]],
      back: [[-0.62, -0.5], [0, -0.62], [0.62, -0.5], [-0.34, -0.9], [0.34, -0.9], [0, -1.02]] };
    const p = pos[v];
    return { cap: std(v, () => 1.035, v === "front" ? [[0.97, -0.3], ...edge([0.97, -0.3], [-0.97, -0.3], -0.14, 8)] : null), extra: p.map(([x, y]) => oval(x, y, 0.2, 0.18, 14, 0.05, 3)), strokes: p.slice(0, 3).map(([x, y]) => spiral(x, y, 0.16)) };
  } },
  // 51. 1980s perm: big shoulder-length curly volume with bangs
  perm: { name: "big perm", tags: ["long", "curly", "female", "1980s", "volume"], gen: (v) => {
    const b = (a: number) => 1.4 + 0.06 * Math.sin(a * D2R * 13);
    if (v === "front") return { cap: [...arc(185, 355, b, 30), [1.45, 0.2], [1.4, 0.6], [1.1, 0.75], [0.9, 0.6], [0.86, -0.1], [0.7, -0.32], ...edge([0.7, -0.32], [-0.7, -0.32], 0.08, 8, 0.05, 5), [-0.7, -0.32], [-0.86, -0.1], [-0.9, 0.6], [-1.1, 0.75], [-1.4, 0.6], [-1.45, 0.2]], curls: ringsAlong(190, 350, 11, b, 0.84, 0.1) };
    if (v === "q") return { cap: [...arc(188, 355, b, 30), [1.4, 0.2], [1.34, 0.58], [1.06, 0.7], [0.86, 0.58], [0.82, -0.1], [0.66, -0.32], ...edge([0.66, -0.32], [-0.1, -0.4], 0.06, 6, 0.05, 3.5), [-0.1, -0.4], [-0.35, -0.1], [-0.5, 0.5], [-0.9, 0.8], [-1.4, 0.7], [-1.45, 0.2]], curls: ringsAlong(190, 350, 11, b, 0.84, 0.1) };
    if (v === "side") return { cap: [...arc(165, 350, b, 30), [1.1, -0.3], [0.7, -0.4], [0.3, -0.25], [0.15, 0.2], [0.0, 0.7], [-0.6, 0.85], [-1.3, 0.75], [-1.45, 0.3]], curls: ringsAlong(170, 350, 11, b, 0.84, 0.1) };
    return { cap: [...arc(185, 355, b, 30), [1.45, 0.3], [1.36, 0.72], ...edge([1.36, 0.72], [-1.36, 0.72], 0.08, 10, 0.06, 6), [-1.36, 0.72], [-1.45, 0.3]], curls: ringsAlong(190, 350, 11, b, 0.84, 0.1) };
  } },
  // 52. powdered wig (18th century): smooth crown, side rolls at the ears, queue at the back
  periwig: { name: "18th-century wig", tags: ["period", "18th-century", "male", "formal"], ez: [ALLZ, ALLZ, ALLZ, ALLZ, { front: -5, q: -5, side: -5, back: 22 }], gen: (v) => {
    const roll = (x: number, y: number, s = 1) => oval(x, y, 0.22 * s, 0.13 * s, 12), R = () => 1.1;
    if (v === "front") return { cap: cap(arc(170, 10, R, 18), [[1.04, 0.3], [0.9, 0.32], [0.86, -0.2], [0.7, -0.58], [0.0, -0.66], [-0.7, -0.58], [-0.86, -0.2], [-0.9, 0.32], [-1.04, 0.3]]),
      extra: [roll(-1.0, -0.06), roll(-1.0, 0.2), roll(1.0, -0.06), roll(1.0, 0.2), [[-0.08, 0.3], [0.08, 0.3], [0.06, 0.5], [-0.06, 0.5]]], strokes: [[[-0.3, -0.66], [-0.35, -0.9]], [[0.3, -0.66], [0.35, -0.9]]] };
    if (v === "q") return { cap: cap(arc(175, 10, R, 18), [[1.0, 0.28], [0.86, 0.3], [0.82, -0.2], [0.66, -0.58], [0.2, -0.66], [-0.3, -0.5], [-0.48, -0.2], [-0.52, 0.32], [-1.02, 0.34]]),
      extra: [roll(-0.8, -0.04), roll(-0.8, 0.22), roll(0.96, -0.06, 0.8), roll(0.96, 0.18, 0.8), [[-0.98, 0.15], [-0.84, 0.15], [-0.98, 0.85], [-1.12, 0.85]]], strokes: [[[0.3, -0.66], [-0.2, -0.9]], null] };
    if (v === "side") return { cap: cap(arc(160, -18, R, 18), [[0.88, -0.36], [0.5, -0.5], [0.22, -0.3], [0.14, 0.3], [-0.5, 0.36], [-1.04, 0.28]]),
      extra: [roll(-0.3, -0.02), roll(-0.3, 0.24), roll(-0.5, -0.02, 0.9), roll(-0.5, 0.24, 0.9), [[-1.0, 0.1], [-0.86, 0.12], [-1.0, 0.85], [-1.14, 0.84]]], strokes: [[[0.5, -0.56], [-0.2, -0.84], [-0.8, -0.5]], null] };
    return { cap: cap(arc(165, 15, R, 18), [[1.06, 0.32], ...edge([1.06, 0.32], [-1.06, 0.32], 0.05, 8)]), extra: [roll(-1.02, -0.06), roll(-1.02, 0.2), roll(1.02, -0.06), roll(1.02, 0.2), [[-0.1, 0.2], [0.1, 0.2], [0.08, 0.9], [-0.08, 0.9]]], strokes: [[[0, -0.86], [0, 0.2]], null] };
  } },
  // 53. finger waves (1920s): sleek close bob with S-shaped waves and a spit curl
  fingerwave: { name: "finger waves", tags: ["short", "female", "1920s", "period", "elegant"], gen: (v) => {
    const r = (a: number) => 1.05 + 0.03 * Math.sin(a * D2R * 9);
    const S1 = (y: number, x0 = -0.8, x1 = 0.8): P[] => Array.from({ length: 7 }, (_, i) => [x0 + ((x1 - x0) * i) / 6, y + (i % 2 ? -0.09 : 0.03)] as P);
    if (v === "front") return { cap: [[-0.35, -0.86], ...arc(-115, 25, r, 14), [0.98, 0.45], [0.84, 0.42], [0.82, 0.0], [0.62, -0.3], [0.2, -0.45], [-0.3, -0.48], [-0.6, -0.35], [-0.82, 0.0], [-0.84, 0.42], [-0.98, 0.45], ...arc(155, 245, r, 10)],
      strokes: [S1(-0.62), S1(-0.78, -0.5, 0.6), [[0.92, -0.1], [0.86, 0.1], [0.94, 0.3]]], curls: [[0.48, -0.4, 0.07]] };
    if (v === "q") return { cap: [[-0.25, -0.86], ...arc(-110, 25, r, 14), [0.94, 0.42], [0.8, 0.4], [0.78, 0.0], [0.58, -0.32], [0.2, -0.46], [-0.2, -0.42], [-0.42, -0.1], [-0.55, 0.42], [-1.0, 0.45], ...arc(158, 250, r, 10)],
      strokes: [S1(-0.62, -0.7, 0.8), S1(-0.4, -0.95, -0.4), null], curls: [[0.5, -0.4, 0.07]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, r, 10), [0.82, -0.3], [0.5, -0.42], [0.25, -0.2], [0.2, 0.2], [0.1, 0.45], [-0.5, 0.45], [-1.04, 0.4], ...arc(168, 268, r, 10)],
      strokes: [S1(-0.6, -0.8, 0.6), S1(-0.2, -0.95, 0.1), null], curls: [null] };
    return { cap: [...arc(195, 345, r, 18), [1.04, 0.45], ...edge([1.04, 0.45], [-1.04, 0.45], 0.06, 8)], strokes: [S1(-0.6), S1(-0.2), null], curls: [null] };
  } },
  // 54. Victorian: tight centre part, hair smoothed over the ears to a low bun, ringlets beside the face
  victorian: { name: "Victorian ringlets", tags: ["long", "female", "victorian", "19th-century", "period"], ez: [{ front: -5, q: -5, side: 21, back: 22 }, { front: -5, q: -5, side: -5, back: 22 }, { front: -5, q: -5, side: -5, back: 22 }], gen: (v) => {
    const R = () => 1.05, ring = (x: number, y: number, dir = 1) => plait(x, y, x + dir * 0.06, y + 0.65, 0.09, 4);
    const ctr: P[] = [[0.0, -0.84], ...arc(-90, 25, R, 10), [0.96, 0.28], [0.84, 0.24], [0.82, -0.1], [0.55, -0.42], [0.15, -0.56], [0.0, -0.58], [-0.15, -0.56], [-0.55, -0.42], [-0.82, -0.1], [-0.84, 0.24], [-0.96, 0.28], ...arc(155, 270, R, 10)];
    if (v === "front") return { cap: ctr, extra: [ring(-1.0, 0.1, -1), ring(1.0, 0.1), oval(0, 0.42, 0.32, 0.26)], strokes: [[[0.0, -0.82], [0.0, -0.6]], [[0.05, -0.8], [0.5, -0.5], [0.84, 0.0]], [[-0.05, -0.8], [-0.5, -0.5], [-0.84, 0.0]]] };
    if (v === "q") return { cap: STYLES.chignon.gen(v).cap, extra: [ring(-0.62, 0.12, -1), ring(0.96, 0.08), oval(-0.86, 0.42, 0.32, 0.26)], strokes: [[[0.1, -0.84], [0.5, -0.5], [0.8, 0.0]], [[0.0, -0.8], [-0.4, -0.4], [-0.6, 0.1]], spiral(-0.86, 0.42, 0.24)] };
    if (v === "side") return { cap: STYLES.chignon.gen(v).cap, extra: [ring(0.05, 0.15), ring(-0.1, 0.12), oval(-1.0, 0.4, 0.34, 0.28)], strokes: [[[0.3, -0.8], [-0.3, -0.4], [-0.8, 0.2]], null, spiral(-1.0, 0.4, 0.26)] };
    return { cap: cap(arc(160, 20, R, 16), [[0.94, 0.3], ...edge([0.94, 0.3], [-0.94, 0.3], 0.06, 7)]), extra: [ring(-0.98, 0.1, -1), ring(0.98, 0.1), oval(0, 0.42, 0.38, 0.28)], strokes: [[[0, -0.84], [0, 0.2]], null, spiral(0, 0.42, 0.28)] };
  } },
  // 55. pageboy (medieval / 1950s): blunt fringe at the brow, straight hem at the jaw curled under
  pageboy: { name: "pageboy", tags: ["medium", "unisex", "medieval", "1950s", "period"], gen: (v) => {
    const R = () => 1.1;
    if (v === "front") return { cap: cap(arc(175, 5, R, 16), [[1.1, 0.1], [1.08, 0.62], [0.88, 0.62], [0.86, -0.36], ...edge([0.86, -0.36], [-0.86, -0.36], 0, 9), [-0.86, -0.36], [-0.88, 0.62], [-1.08, 0.62], [-1.1, 0.1]]),
      strokes: [[[0.88, 0.52], [1.07, 0.52]], [[-0.88, 0.52], [-1.07, 0.52]], [[0, -0.86], [0, -0.4]]] };
    if (v === "q") return { cap: cap(arc(178, 5, R, 16), [[1.06, 0.1], [1.04, 0.6], [0.84, 0.62], [0.82, -0.36], ...edge([0.82, -0.36], [-0.2, -0.38], 0, 6), [-0.2, -0.38], [-0.3, -0.2], [-0.42, 0.2], [-0.5, 0.62], [-1.12, 0.62], [-1.1, 0.1]]),
      strokes: [[[0.84, 0.52], [1.03, 0.52]], [[-0.5, 0.52], [-1.1, 0.52]], [[0.3, -0.86], [0.3, -0.4]]] };
    if (v === "side") return { cap: cap(arc(160, -8, R, 16), [[1.02, -0.2], [0.86, -0.36], [0.4, -0.36], [0.3, -0.1], [0.24, 0.3], [0.2, 0.62], [-1.1, 0.62], [-1.12, 0.2]]),
      strokes: [[[0.2, 0.52], [-1.1, 0.52]], null, [[0.6, -0.86], [0.7, -0.4]]] };
    return { cap: cap(arc(165, 15, R, 16), [[1.08, 0.3], [1.08, 0.62], [-1.08, 0.62], [-1.08, 0.3]]), strokes: [[[-1.0, 0.52], [1.0, 0.52]], null, [[0, -0.86], [0, 0.4]]] };
  } },
  // 56. victory rolls (1940s): two big rolls on top, shoulder-length curled hem
  victoryrolls: { name: "victory rolls", tags: ["long", "female", "1940s", "period", "retro"], ez: [ALLZ, ALLZ], gen: (v) => {
    const R = () => 1.1;
    const base: P[] = [[0, -0.86], ...arc(-90, 25, R, 12), [1.0, 0.6], [0.84, 0.62], [0.82, 0.0], [0.6, -0.4], [0.2, -0.6], [-0.2, -0.6], [-0.6, -0.4], [-0.82, 0.0], [-0.84, 0.62], [-1.0, 0.6], ...arc(155, 270, R, 12)];
    const rl = (x: number, y: number, rot: number) => oval(x, y, 0.38, 0.26, 16, 0, 0, rot);
    if (v === "front") return { cap: base, extra: [rl(-0.42, -0.84, 0.4), rl(0.42, -0.84, -0.4)], strokes: [spiral(-0.42, -0.84, 0.26), spiral(0.42, -0.84, 0.26)], curls: [[0.93, 0.5, 0.09], [-0.93, 0.5, 0.09]] };
    if (v === "q") return { cap: STYLES.flip.gen("q").cap, extra: [rl(-0.15, -0.92, 0.3), rl(0.55, -0.8, -0.5)], strokes: [spiral(-0.15, -0.92, 0.26), spiral(0.55, -0.8, 0.24)], curls: [[0.9, 0.5, 0.09], [-1.0, 0.55, 0.09]] };
    if (v === "side") return { cap: STYLES.flip.gen("side").cap, extra: [rl(0.0, -0.95, 0.1), rl(0.35, -0.84, -0.3)], strokes: [spiral(0.0, -0.95, 0.26), spiral(0.35, -0.84, 0.24)], curls: [[-0.9, 0.6, 0.09], null] };
    return { cap: STYLES.flip.gen("back").cap, extra: [rl(-0.4, -0.92, 0.3), rl(0.4, -0.92, -0.3)], strokes: [null, null], curls: [[0.9, 0.6, 0.09], [-0.9, 0.6, 0.09]] };
  } },
  // 57. tonsure: a ring of hair with a bare crown
  tonsure: { name: "tonsure", tags: ["short", "male", "medieval", "monk", "period"], gen: (v) => {
    if (v === "front") return { cap: [[-1.05, 0.05], [-1.06, -0.3], [-0.9, -0.56], [-0.5, -0.66], [0, -0.68], [0.5, -0.66], [0.9, -0.56], [1.06, -0.3], [1.05, 0.05], [0.92, 0.1], [0.9, -0.2], [0.7, -0.36], ...edge([0.7, -0.36], [-0.7, -0.36], 0, 8, 0.02, 6), [-0.7, -0.36], [-0.9, -0.2], [-0.92, 0.1]] };
    if (v === "q") return { cap: [[-0.98, -0.4], [-0.6, -0.62], [0.0, -0.68], [0.6, -0.6], [0.92, -0.46], [0.94, -0.32], [0.6, -0.38], [0.2, -0.38], [-0.2, -0.3], [-0.45, -0.05], [-0.66, 0.2], [-1.0, 0.2], [-1.06, -0.1]] };
    if (v === "side") return { cap: [[0.9, -0.5], [0.4, -0.64], [-0.3, -0.66], [-0.85, -0.56], [-1.06, -0.3], [-1.06, 0.15], [-0.8, 0.28], [-0.3, 0.22], [0.05, 0.05], [0.15, -0.2], [0.5, -0.36], [0.86, -0.36]] };
    return { cap: [[-1.06, -0.3], [-0.8, -0.58], [0, -0.66], [0.8, -0.58], [1.06, -0.3], [1.04, 0.2], [0.6, 0.3], [0, 0.32], [-0.6, 0.3], [-1.04, 0.2]] };
  } },
  // 58. cavalier wig (17th century): long cascading ringlets, centre part
  cavalier: { name: "cavalier ringlets", tags: ["long", "curly", "period", "17th-century", "unisex"], gen: (v) => {
    const b = (a: number) => 1.18 + 0.05 * Math.sin(a * D2R * 13);
    const col = (x: number, y0: number, n: number): [number, number, number][] => Array.from({ length: n }, (_, i) => [x + (i % 2 ? 0.04 : -0.04), y0 + i * 0.2, 0.09]);
    if (v === "front") return { cap: [[0, -0.92], ...arc(-90, 15, b, 14), [1.3, 0.3], [1.2, 0.8], [0.95, 0.7], [0.86, 0.1], [0.7, -0.3], [0.3, -0.55], [0, -0.62], [-0.3, -0.55], [-0.7, -0.3], [-0.86, 0.1], [-0.95, 0.7], [-1.2, 0.8], [-1.3, 0.3], ...arc(165, 270, b, 14)],
      back: drape(-1.3, 1.3, 1.45, -0.62, 0.62, 0.08, 4), curls: [...col(1.08, 0.0, 7), ...col(-1.08, 0.0, 7)] };
    if (v === "q") return { cap: [[0.15, -0.92], ...arc(-80, 15, b, 14), [1.24, 0.3], [1.14, 0.75], [0.92, 0.66], [0.8, 0.1], [0.6, -0.32], [0.15, -0.62], [-0.2, -0.45], [-0.4, 0.0], [-0.5, 0.7], [-1.0, 1.3], [-1.35, 1.2], [-1.35, 0.3], ...arc(168, 275, b, 14)],
      back: drape(-1.35, 1.2, 1.4, -0.3, 0.55, 0.08, 4), curls: [...col(1.02, 0.0, 7), ...col(-0.9, 0.1, 7)] };
    if (v === "side") return { cap: [[0, -0.92], ...arc(-88, -10, b, 10), [0.84, -0.3], [0.5, -0.42], [0.25, -0.2], [0.12, 0.3], [0.1, 1.3], [-0.9, 1.4], [-1.35, 0.9], [-1.3, 0.3], ...arc(170, 268, b, 12)],
      curls: [...col(-0.2, 0.0, 7), ...col(-0.8, 0.1, 7)] };
    return { cap: [...arc(190, 350, b, 20), [1.3, 0.3], [1.32, 1.4], ...edge([1.32, 1.4], [-1.32, 1.4], 0.06, 10, 0.08, 6), [-1.32, 1.4], [-1.3, 0.3]], curls: [...col(0.6, 0.0, 7), ...col(-0.6, 0.0, 7)] };
  } },
  // 59. baby tuft: bare head with a single curl on top and a faint fuzz
  babytuft: { name: "baby curl", tags: ["short", "baby", "kid", "unisex"], gen: (v) => {
    const t = (dx: number): P[] => [[-0.12 + dx, -0.78], [-0.18 + dx, -0.95], [-0.05 + dx, -1.08], [0.15 + dx, -1.1], [0.25 + dx, -0.98], [0.12 + dx, -0.95], [0.06 + dx, -1.0], [0.0 + dx, -0.92], [0.08 + dx, -0.78]];
    return { cap: t(v === "front" ? 0 : v === "q" ? 0.15 : v === "side" ? 0.05 : 0), strokes: [null] };
  } },
  // 60. cowlick: short kid cut with a sprig standing up at the crown
  cowlick: { name: "cowlick", tags: ["short", "kid", "male", "comedy"], gen: (v) => {
    const sprig: Record<ViewKey, P[]> = {
      front: [[0.0, -0.8], [0.05, -1.1], [0.22, -1.22], [0.15, -1.02], [0.15, -0.8]], q: [[-0.35, -0.8], [-0.4, -1.08], [-0.25, -1.2], [-0.25, -1.02], [-0.2, -0.8]],
      side: [[-0.55, -0.72], [-0.68, -1.0], [-0.55, -1.12], [-0.5, -0.95], [-0.42, -0.74]], back: [[-0.05, -0.8], [0.0, -1.1], [0.18, -1.18], [0.12, -1.0], [0.12, -0.8]] };
    const R = () => 1.06;
    return { cap: std(v, R, v === "front" ? [[0.96, -0.3], [0.8, -0.42], ...edge([0.8, -0.42], [-0.8, -0.42], -0.05, 8, 0.05, 4), [-0.8, -0.42], [-0.96, -0.3]] : null), cap2: sprig[v], strokes: [[[-0.3, -0.7], [0.1, -0.82], [0.5, -0.7]]] };
  } },
  // 61. side ponytail (1980s): tail sticking out high on one side, crimped
  sidepony: { name: "side ponytail", tags: ["long", "female", "1980s", "tied", "retro"], gen: (v) => {
    const pc = STYLES.ponytail.gen(v === "back" ? "back" : v);
    const T: P[] = [[0.7, -0.75], [1.05, -0.85], [1.35, -0.6], [1.45, -0.1], [1.4, 0.45], [1.25, 0.6], [1.22, 0.1], [1.12, -0.3], [0.95, -0.55]];
    const crimp = (x0: number, y0: number, x1: number, y1: number) => plaitZig(x0, y0, x1, y1, 0.1);
    if (v === "front") return { cap: pc.cap, extra: [T], strokes: [[[-0.3, -0.84], [0.3, -0.7], [0.7, -0.6]], crimp(1.1, -0.7, 1.32, 0.4)] };
    if (v === "q") return { cap: pc.cap, extra: [[[0.55, -0.88], [0.9, -0.98], [1.2, -0.75], [1.3, -0.25], [1.25, 0.3], [1.1, 0.45], [1.08, 0.0], [0.98, -0.4], [0.8, -0.65]]], strokes: [[[-0.1, -0.84], [0.3, -0.76], [0.6, -0.7]], crimp(0.95, -0.85, 1.18, 0.3)] };
    if (v === "side") return { cap: pc.cap, extra: [[[0.0, -0.85], [-0.1, -1.08], [-0.4, -1.15], [-0.7, -1.0], [-0.85, -0.6], [-0.7, -0.7], [-0.5, -0.85], [-0.25, -0.88]]], strokes: [[[0.6, -0.56], [0.0, -0.76], [-0.6, -0.6]], null] };
    return { cap: pc.cap, extra: [mirrorX(T)], strokes: [[[0.3, -0.84], [-0.3, -0.7], [-0.7, -0.6]], crimp(-1.1, -0.7, -1.32, 0.4)] };
  } },
  // ======================= expansion batch 4 (hairstyles 62-100) =======================
  // 62. pompadour (1950s): a big smooth rounded front roll, slick sides
  pompadour: { name: "pompadour", tags: ["short", "male", "1950s", "rockabilly", "retro"], gen: (v) => {
    const r = (sh: number) => (a: number) => 1.05 + 0.52 * Math.pow(Math.max(0, -Math.sin((a + sh) * D2R)), 2.5);
    if (v === "front") return { cap: std(v, r(0), [[0.96, -0.32], [0.7, -0.52], [0.3, -0.6], [-0.3, -0.6], [-0.7, -0.52], [-0.96, -0.32]], 22), strokes: [[[-0.5, -0.66], [-0.2, -1.0], [0.3, -1.12]], [[0.1, -0.64], [0.35, -0.95], [0.75, -0.9]]] };
    if (v === "q") return { cap: std(v, r(-25), [[0.92, -0.34], [0.7, -0.54], [0.3, -0.62], [-0.1, -0.52], [-0.4, -0.28], [-0.66, 0.0], [-0.96, 0.04]], 22), strokes: [[[-0.2, -0.66], [0.2, -1.05], [0.75, -1.0]], [[0.3, -0.62], [0.6, -0.92], [0.92, -0.78]]] };
    if (v === "side") return { cap: std(v, r(-45), [[0.9, -0.4], [0.62, -0.52], [0.36, -0.42], [0.16, -0.2], [0.06, 0.06], [-0.3, 0.2], [-0.94, 0.2]], 22), strokes: [[[0.8, -0.95], [0.1, -1.0], [-0.7, -0.6]], [[0.6, -0.55], [0.0, -0.75], [-0.8, -0.3]]] };
    return { cap: std(v, r(0), null, 22), strokes: [[[0, -1.1], [0, -0.4], [0, 0.2]], null] };
  } },
  // 63. undercut: long top slicked straight back over faded sides
  undercut: { name: "slicked undercut", tags: ["short", "male", "modern", "1920s"], gen: (v) => {
    const R = () => 1.1, shave = std(v, () => 1.03);
    if (v === "front") return { shave, cap: cap(arc(205, -25, R, 18), [[0.86, -0.48], [0.4, -0.62], [0, -0.6], [-0.4, -0.62], [-0.86, -0.48]]), strokes: [[[0.3, -0.62], [0.25, -0.95]], [[-0.2, -0.62], [-0.15, -0.95]]] };
    if (v === "q") return { shave, cap: cap(arc(205, -25, R, 18), [[0.86, -0.48], [0.4, -0.62], [0.0, -0.6], [-0.5, -0.5], [-0.95, -0.4]]), strokes: [[[0.6, -0.6], [0.0, -0.9], [-0.6, -0.7]], [[0.3, -0.62], [-0.3, -0.8], [-0.8, -0.5]]] };
    if (v === "side") return { shave, cap: cap(arc(172, -25, R, 18), [[0.86, -0.48], [0.5, -0.6], [0, -0.62], [-0.5, -0.58], [-1.02, -0.38]]), strokes: [[[0.8, -0.6], [0.0, -0.9], [-0.9, -0.55]], [[0.6, -0.55], [-0.1, -0.72], [-0.9, -0.45]]] };
    return { shave, cap: cap(arc(188, -8, R, 18), [[1.08, -0.12], ...edge([1.08, -0.12], [-1.08, -0.12], 0.06, 8)]), strokes: [[[0, -1.0], [0, -0.2]], [[-0.5, -0.85], [-0.6, -0.2]]] };
  } },
  // 64. brush-up: short sides, a crest of small bristles brushed straight up at the front
  brushup: { name: "brush-up", tags: ["short", "male", "modern", "teen"], gen: (v) => {
    const r = (sh: number) => (a: number, t: number) => 1.05 + 0.18 * Math.pow(Math.abs(Math.sin(t * Math.PI * 11)), 2) * Math.pow(Math.max(0, -Math.sin((a + sh) * D2R)), 3);
    if (v === "front") return { cap: std(v, r(0), [[0.96, -0.34], [0.7, -0.5], [0.3, -0.58], [-0.3, -0.58], [-0.7, -0.5], [-0.96, -0.34]], 44), strokes: [-0.4, -0.15, 0.1, 0.35].map((x) => [[x, -0.6], [x + 0.03, -0.92]] as P[]) };
    if (v === "q") return { cap: std(v, r(-25), null, 44), strokes: [0.0, 0.25, 0.5, 0.72].map((x) => [[x, -0.58], [x + 0.06, -0.9]] as P[]) };
    if (v === "side") return { cap: std(v, r(-50), null, 44), strokes: [0.3, 0.5, 0.7, null].map((x) => (x === null ? null : [[x, -0.55], [x + 0.08, -0.88]] as P[])) };
    return { cap: std(v, () => 1.05), strokes: [null, null, null, null] };
  } },
  // 65. locs bun: locs gathered into a big bun on top
  locbun: { name: "locs top bun", tags: ["textured", "tied", "unisex", "modern"], ez: [ALLZ], gen: (v) => {
    const b = (a: number) => 1.07 + 0.03 * Math.sin(a * D2R * 16), bun = (x: number, y: number) => oval(x, y, 0.42, 0.34, 24, 0.07, 8);
    const ropes = (pts: [number, number, number, number][]): P[][] => pts.map(([x0, y0, x1, y1]) => [[x0, y0], [(x0 + x1) / 2 + 0.04, (y0 + y1) / 2], [x1, y1]] as P[]);
    if (v === "front") return { cap: std(v, b), extra: [bun(0, -1.08)], strokes: ropes([[-0.7, -0.45, -0.2, -0.95], [0.7, -0.45, 0.2, -0.95], [0, -0.5, 0, -0.95]]) };
    if (v === "q") return { cap: std(v, b), extra: [bun(-0.2, -1.06)], strokes: ropes([[0.7, -0.48, 0.0, -0.95], [0.2, -0.55, -0.15, -0.95], [-0.6, -0.2, -0.35, -0.9]]) };
    if (v === "side") return { cap: std(v, b), extra: [bun(-0.35, -1.02)], strokes: ropes([[0.6, -0.5, -0.1, -0.95], [-0.7, -0.2, -0.45, -0.85], [0.1, -0.3, -0.25, -0.85]]) };
    return { cap: std(v, b), extra: [bun(0, -0.98)], strokes: ropes([[-0.7, 0.1, -0.2, -0.8], [0.7, 0.1, 0.2, -0.8], [0, 0.2, 0, -0.75]]) };
  } },
  // 66. floppy: medium, a floppy fringe falling over the forehead from a soft middle, covering the ears
  floppy: { name: "floppy fringe", tags: ["medium", "male", "1990s", "romantic"], gen: (v) => {
    const R = () => 1.1;
    if (v === "front") return { cap: cap(arc(194, -14, R, 16), [[1.08, 0.2], [0.9, 0.22], [0.86, -0.1], ...edge([0.86, -0.1], [0.02, -0.4], 0.06, 5, 0.03, 2), [0, -0.44], ...edge([-0.02, -0.4], [-0.86, -0.1], 0.06, 5, 0.03, 2), [-0.86, -0.1], [-0.9, 0.22], [-1.08, 0.2]]),
      strokes: [[[0, -0.86], [0.3, -0.5], [0.7, -0.15]], [[0, -0.86], [-0.3, -0.5], [-0.7, -0.15]]] };
    if (v === "q") return { cap: cap(arc(198, -14, R, 16), [[1.04, 0.2], [0.86, 0.2], [0.82, -0.1], ...edge([0.82, -0.1], [0.15, -0.42], 0.06, 5, 0.03, 2), [0.1, -0.44], [-0.2, -0.3], [-0.4, 0.0], [-0.5, 0.3], [-0.8, 0.36], [-1.06, 0.26]]), strokes: [[[0.15, -0.86], [0.45, -0.5], [0.78, -0.15]], [[0.1, -0.86], [-0.3, -0.5], [-0.55, 0.0]]] };
    if (v === "side") return { cap: cap(arc(165, -10, R, 16), [[0.98, -0.18], [0.82, -0.06], [0.7, -0.24], [0.45, -0.34], [0.22, -0.16], [0.14, 0.12], [0.06, 0.36], [-0.4, 0.42], [-0.9, 0.34], [-1.08, 0.24]]), strokes: [[[-0.3, -0.85], [0.3, -0.6], [0.8, -0.15]], [[-0.7, -0.4], [-0.5, 0.0], [-0.4, 0.35]]] };
    return { cap: cap(arc(165, 15, R, 16), [[1.06, 0.34], ...edge([1.06, 0.34], [-1.06, 0.34], 0.06, 8, 0.03, 4)]), strokes: [[[0, -0.86], [0, 0.0], [0, 0.3]], null] };
  } },
  // 67. receding long: bare crown, long straight hair from the sides and back to the shoulders
  recedinglong: { name: "receding long", tags: ["long", "elder", "male", "wizard", "rocker"], gen: (v) => {
    if (v === "front") return { cap: [[-0.9, -0.42], [-1.02, -0.2], [-1.08, 0.3], [-1.1, 0.92], [-0.9, 0.94], [-0.92, 0.3], [-0.86, -0.1], [-0.8, -0.36]], cap2: mirrorX([[-0.9, -0.42], [-1.02, -0.2], [-1.08, 0.3], [-1.1, 0.92], [-0.9, 0.94], [-0.92, 0.3], [-0.86, -0.1], [-0.8, -0.36]]), back: drape(-1.1, 1.1, 1.0, -0.62, 0.62, 0.05, 2),
      strokes: [[[-0.98, -0.2], [-1.0, 0.4], [-1.0, 0.85]], [[0.98, -0.2], [1.0, 0.4], [1.0, 0.85]]] };
    if (v === "q") return { cap: [[-0.5, -0.66], ...arc(-130, -200, () => 1.07, 8), [-1.08, 0.92], [-0.6, 0.96], [-0.5, 0.3], [-0.56, -0.2]], cap2: [[0.86, -0.4], [0.96, -0.3], [1.0, 0.3], [1.0, 0.88], [0.86, 0.88], [0.84, 0.2], [0.82, -0.2]], back: drape(-1.12, 1.02, 0.98, -0.3, 0.55, 0.05, 2),
      strokes: [[[-0.8, -0.3], [-0.85, 0.4], [-0.85, 0.85]], [[0.92, -0.2], [0.93, 0.4], [0.93, 0.8]]] };
    if (v === "side") return { cap: [[-0.2, -0.7], ...arc(-115, -205, () => 1.07, 10), [-1.05, 0.95], [-0.3, 0.96], [-0.15, 0.4], [-0.06, 0.04], [-0.1, -0.36]], strokes: [[[-0.5, -0.4], [-0.6, 0.4], [-0.6, 0.9]], [[-0.85, -0.2], [-0.95, 0.4], [-0.95, 0.9]]] };
    return { cap: [[0.92, -0.36], [1.07, 0.0], [1.08, 0.92], ...edge([1.08, 0.92], [-1.08, 0.92], 0.06, 8, 0.03, 4), [-1.08, 0.92], [-1.07, 0.0], [-0.92, -0.36], ...edge([-0.92, -0.36], [0.92, -0.36], 0.2, 8)], strokes: [[[-0.5, -0.3], [-0.5, 0.4], [-0.55, 0.85]], [[0.5, -0.3], [0.5, 0.4], [0.55, 0.85]]] };
  } },
  // 68. rocker: shoulder-length, layered, flicked-out ends, middle part
  rocker: { name: "rocker shag", tags: ["long", "male", "rock", "1970s"], gen: (v) => {
    const R = () => 1.12;
    if (v === "front") return { cap: [[0, -0.9], ...arc(-90, 15, R, 10), [1.12, 0.5], [1.28, 0.95], [1.05, 0.88], [1.12, 1.05], [0.86, 0.9], [0.84, 0.1], [0.7, -0.3], [0.3, -0.55], [0, -0.68], [-0.3, -0.55], [-0.7, -0.3], [-0.84, 0.1], [-0.86, 0.9], [-1.12, 1.05], [-1.05, 0.88], [-1.28, 0.95], [-1.12, 0.5], ...arc(165, 270, R, 10)],
      back: drape(-1.12, 1.12, 1.0, -0.62, 0.62, 0.07, 3), strokes: [[[0.02, -0.86], [0.6, -0.4], [1.0, 0.6]], [[-0.02, -0.86], [-0.6, -0.4], [-1.0, 0.6]]] };
    if (v === "q") return { cap: [[0.15, -0.9], ...arc(-80, 15, R, 10), [1.08, 0.5], [1.22, 0.95], [1.0, 0.86], [1.0, 1.0], [0.84, 0.86], [0.8, 0.1], [0.66, -0.3], [0.3, -0.55], [0.15, -0.66], [0, -0.56], [-0.3, -0.35], [-0.45, 0.2], [-0.55, 1.0], [-0.85, 0.9], [-1.0, 1.08], [-1.25, 0.95], [-1.2, 0.4], ...arc(168, 280, R, 10)],
      back: drape(-1.14, 1.06, 0.98, -0.3, 0.55, 0.07, 3), strokes: [[[0.15, -0.86], [0.7, -0.4], [1.0, 0.6]], [[-0.3, -0.6], [-0.7, 0.2], [-0.9, 0.9]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.84, -0.28], [0.5, -0.42], [0.2, -0.2], [0.12, 0.3], [0.06, 1.0], [-0.3, 0.9], [-0.6, 1.08], [-0.9, 0.92], [-1.25, 1.02], [-1.15, 0.5], ...arc(170, 268, R, 10)], strokes: [[[0.2, -0.8], [-0.2, 0.2], [-0.3, 0.9]], [[-0.6, -0.6], [-0.9, 0.2], [-1.0, 0.9]]] };
    return { cap: [...arc(195, 345, R, 18), [1.1, 0.3], [1.2, 1.0], ...edge([1.2, 1.0], [-1.2, 1.0], 0.04, 8, 0.08, 4.5), [-1.2, 1.0], [-1.1, 0.3]], strokes: [[[0, -0.86], [0, 0.2], [0.05, 0.9]], [[-0.6, -0.6], [-0.7, 0.2], [-0.8, 0.9]]] };
  } },
  // 69. emo: heavy side fringe sweeping across one eye, choppy, nape length
  emo: { name: "emo side fringe", tags: ["medium", "unisex", "2000s", "emo"], gen: (v) => {
    const R = () => 1.1;
    if (v === "front") return { cap: [[-0.55, -0.86], ...arc(-120, 15, R, 12), [1.1, 0.35], [1.0, 0.55], ...edge([1.0, 0.55], [-0.2, -0.4], -0.06, 9, 0.05, 4.5), [-0.2, -0.4], [-0.5, -0.55], [-0.75, -0.4], [-0.9, -0.1], [-0.95, 0.2], [-1.08, 0.25], ...arc(170, 240, R, 6)],
      strokes: [[[-0.5, -0.8], [0.2, -0.5], [0.9, 0.4]], [[-0.3, -0.6], [0.3, -0.25], [0.8, 0.45]]] };
    if (v === "q") return { cap: [[-0.4, -0.86], ...arc(-115, 15, R, 12), [1.06, 0.35], [0.96, 0.52], ...edge([0.96, 0.52], [0.0, -0.42], -0.06, 8, 0.05, 4), [0.0, -0.42], [-0.3, -0.4], [-0.45, -0.05], [-0.6, 0.3], [-1.1, 0.35], ...arc(170, 245, R, 6)],
      strokes: [[[-0.3, -0.8], [0.3, -0.5], [0.9, 0.4]], [[-0.1, -0.6], [0.4, -0.2], [0.85, 0.4]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -5, R, 10), [0.96, 0.0], [0.86, 0.12], [0.7, -0.2], [0.45, -0.42], [0.2, -0.3], [0.12, 0.1], [0.0, 0.5], [-0.4, 0.55], [-0.8, 0.6], [-1.1, 0.4], ...arc(170, 268, R, 10)], strokes: [[[-0.2, -0.8], [0.4, -0.5], [0.9, -0.05]], [[-0.7, -0.4], [-0.6, 0.1], [-0.6, 0.5]]] };
    return { cap: [...arc(195, 345, R, 18), [1.08, 0.3], [1.04, 0.6], ...edge([1.04, 0.6], [-1.04, 0.6], 0.04, 9, 0.07, 5), [-1.04, 0.6], [-1.08, 0.3]], strokes: [[[0, -0.86], [0, 0.0], [0.05, 0.55]], null] };
  } },
  // 70. liberty spikes (punk): long stiff spikes radiating from the crown
  liberty: { name: "liberty spikes", tags: ["punk", "1980s", "unisex", "rebel"], gen: (v) => {
    const r = (_a: number, t: number) => 1.05 + 0.62 * Math.pow(Math.abs(Math.sin(t * Math.PI * 7)), 5) * Math.min(1, Math.sin(t * Math.PI) * 2.2);
    return { cap: std(v, r, null, 84), strokes: [null] };
  } },
  // 71. hime cut: blunt bangs, cheek-length side locks, long straight back
  hime: { name: "hime cut", tags: ["long", "female", "japanese", "elegant"], gen: (v) => {
    const R = () => 1.1;
    if (v === "front") return { cap: [...arc(185, 355, R, 18), [1.1, 0.0], [1.08, 0.45], [0.84, 0.45], [0.84, -0.3], ...edge([0.84, -0.3], [-0.84, -0.3], 0, 9), [-0.84, -0.3], [-0.84, 0.45], [-1.08, 0.45], [-1.1, 0.0]], back: drape(-1.1, 1.1, 1.4, -0.62, 0.62, 0.01, 1), strokes: [[[0.96, -0.1], [0.96, 0.4]], [[-0.96, -0.1], [-0.96, 0.4]]] };
    if (v === "q") return { cap: [...arc(190, 355, R, 18), [1.06, 0.0], [1.04, 0.42], [0.82, 0.42], [0.8, -0.3], ...edge([0.8, -0.3], [-0.15, -0.32], 0, 6), [-0.15, -0.32], [-0.3, -0.1], [-0.38, 0.42], [-0.62, 0.42], [-0.7, 0.1], [-1.12, 0.2]], back: drape(-1.14, 1.06, 1.38, -0.3, 0.55, 0.01, 1), strokes: [[[0.93, -0.1], [0.93, 0.38]], [[-0.5, -0.1], [-0.5, 0.38]]] };
    if (v === "side") return { cap: [...arc(165, 355, R, 18), [0.98, -0.3], [0.84, -0.3], [0.4, -0.3], [0.3, -0.05], [0.28, 0.45], [0.06, 0.45], [0.0, 1.4], [-1.1, 1.4], [-1.12, 0.3]], strokes: [[[-0.3, -0.5], [-0.4, 0.4], [-0.4, 1.3]], [[-0.8, -0.4], [-0.9, 0.4], [-0.9, 1.3]]] };
    return { cap: [...arc(190, 350, R, 18), [1.1, 0.3], [1.1, 1.4], [-1.1, 1.4], [-1.1, 0.3]], strokes: [[[0, -0.86], [0, 0.4], [0, 1.3]], [[-0.6, -0.6], [-0.6, 0.4], [-0.6, 1.3]]] };
  } },
  // 72. high pigtails: two long tails tied high on the crown
  highpigtails: { name: "high pigtails", tags: ["long", "female", "kid", "tied", "anime"], accCol: "#e0498b", gen: (v) => {
    const tail = (x: number, y: number, d: number): P[] => [[x, y], [x + d * 0.35, y - 0.15], [x + d * 0.65, y + 0.1], [x + d * 0.75, y + 0.7], [x + d * 0.62, y + 1.4], [x + d * 0.5, y + 1.5], [x + d * 0.52, y + 0.8], [x + d * 0.42, y + 0.25], [x + d * 0.15, y + 0.08]];
    const tie = (x: number, y: number) => oval(x, y, 0.09, 0.08, 10);
    const base = STYLES.bun.gen(v).cap;
    if (v === "front") return { cap: base, extra: [tail(-0.62, -0.85, -1), tail(0.62, -0.85, 1)], acc: [tie(-0.66, -0.86), tie(0.66, -0.86)], strokes: [[[0, -0.58], [0, -0.86]]] };
    if (v === "q") return { cap: base, extra: [tail(-0.68, -0.8, -1), tail(0.5, -0.92, 1)], acc: [tie(-0.72, -0.82), tie(0.54, -0.93)], strokes: [[[0.1, -0.58], [0.04, -0.86]]] };
    if (v === "side") return { cap: base, extra: [tail(-0.42, -0.95, -1), tail(-0.2, -1.0, -1)], acc: [tie(-0.45, -0.96), null], strokes: [null] };
    return { cap: base, extra: [tail(-0.62, -0.85, -1), tail(0.62, -0.85, 1)], acc: [tie(-0.66, -0.86), tie(0.66, -0.86)], strokes: [[[0, 0.26], [0, -0.8]]] };
  } },
  // 73. long back braid: one plait down the middle of the back
  backbraid: { name: "long back braid", tags: ["long", "female", "tied", "fantasy", "traditional"], gen: (v) => {
    const pc = STYLES.ponytail.gen(v).cap;
    if (v === "front") return { cap: pc, extra: [null], strokes: [[[-0.3, -0.84], [0.2, -0.66], [0.7, -0.4]], null] };
    if (v === "q") return { cap: pc, extra: [plait(-0.92, -0.05, -1.0, 1.55, 0.13, 7)], strokes: [[[-0.1, -0.84], [0.3, -0.66], [0.72, -0.4]], plaitZig(-0.92, -0.05, -1.0, 1.55, 0.15)] };
    if (v === "side") return { cap: pc, extra: [plait(-1.0, -0.1, -1.1, 1.55, 0.13, 7)], strokes: [[[0.6, -0.56], [0.0, -0.76], [-0.7, -0.5]], plaitZig(-1.0, -0.1, -1.1, 1.55, 0.15)] };
    return { cap: pc, extra: [plait(0, -0.2, 0, 1.55, 0.15, 8)], strokes: [[[0.0, -0.8], [0.0, -0.5], [0.0, -0.25]], plaitZig(0, -0.2, 0, 1.55, 0.1)] };
  } },
  // 74. crown braid: smooth hair with a plait wrapped around the head like a halo
  crownbraid: { name: "crown braid", tags: ["medium", "female", "tied", "folk", "elegant"], ez: [ALLZ], gen: (v) => {
    const band = (a0: number, a1: number, r: number, w: number, dy = 0, n = 22): P[] => { const A = Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n);
      const o = A.map((a, i) => { const p = E(a, r + (i % 2 ? w * 1.2 : w * 0.8)); return [p[0], p[1] + dy] as P; }), inr = A.map((a, i) => { const p = E(a, r - (i % 2 ? w * 0.8 : w * 1.2)); return [p[0], p[1] + dy] as P; });
      return [...o, ...inr.reverse()]; };
    const zig = (a0: number, a1: number, r: number, dy: number, n = 16): P[] => Array.from({ length: n + 1 }, (_, i) => { const p = E(a0 + ((a1 - a0) * i) / n, r + (i % 2 ? 0.07 : -0.07)); return [p[0], p[1] + dy] as P; });
    const base = STYLES.bun.gen(v).cap;
    if (v === "front") return { cap: base, extra: [band(200, 340, 0.98, 0.12, 0.06)], strokes: [zig(202, 338, 0.98, 0.06)] };
    if (v === "q") return { cap: base, extra: [band(205, 345, 0.98, 0.12, 0.06)], strokes: [zig(207, 343, 0.98, 0.06)] };
    if (v === "side") return { cap: base, extra: [band(185, 350, 0.96, 0.12, 0.1)], strokes: [zig(187, 348, 0.96, 0.1)] };
    return { cap: base, extra: [band(195, 345, 0.98, 0.12, 0.22)], strokes: [zig(197, 343, 0.98, 0.22)] };
  } },
  // 75. Gibson girl (1900s): a big soft puffed updo all around with a small bun on top
  gibson: { name: "Gibson-girl updo", tags: ["long", "female", "1900s", "edwardian", "period"], ez: [ALLZ], gen: (v) => {
    const r = (a: number) => 1.26 + 0.06 * Math.max(0, -Math.sin(a * D2R)), bun = (x: number, y: number) => oval(x, y, 0.26, 0.2, 14);
    if (v === "front") return { cap: cap(arc(198, -18, r, 20), [[1.02, -0.22], [0.86, -0.46], [0.4, -0.62], [0, -0.64], [-0.4, -0.62], [-0.86, -0.46], [-1.02, -0.22]]), extra: [bun(0, -1.12)], strokes: [[[-0.8, -0.4], [-0.6, -0.9], [0, -1.02]], [[0.8, -0.4], [0.6, -0.9], [0, -1.02]]] };
    if (v === "q") return { cap: cap(arc(200, -18, r, 20), [[0.98, -0.24], [0.84, -0.46], [0.4, -0.62], [0.0, -0.6], [-0.4, -0.4], [-0.7, -0.1], [-1.02, 0.0]]), extra: [bun(-0.2, -1.12)], strokes: [[[-0.6, -0.3], [-0.5, -0.9], [-0.2, -1.04]], [[0.8, -0.4], [0.5, -0.9], [-0.1, -1.04]]] };
    if (v === "side") return { cap: cap(arc(165, -20, r, 20), [[0.96, -0.36], [0.6, -0.5], [0.3, -0.36], [0.12, 0.0], [-0.3, 0.16], [-1.02, 0.16]]), extra: [bun(-0.3, -1.1)], strokes: [[[0.9, -0.5], [0.3, -0.98], [-0.3, -1.0]], [[-0.9, 0.0], [-0.9, -0.6], [-0.4, -0.98]]] };
    return { cap: cap(arc(160, 20, r, 20), [[1.0, 0.3], ...edge([1.0, 0.3], [-1.0, 0.3], 0.06, 7)]), extra: [bun(0, -1.0)], strokes: [[[-0.8, 0.2], [-0.6, -0.6], [0, -0.95]], [[0.8, 0.2], [0.6, -0.6], [0, -0.95]]] };
  } },
  // 76. feathered (1970s): long layers flicked back from the face in wings
  feathered: { name: "feathered flicks", tags: ["long", "female", "1970s", "disco", "retro"], gen: (v) => {
    const R = () => 1.15, half: P[] = [[1.2, 0.2], [1.36, 0.06], [1.3, 0.4], [1.18, 0.6], [1.3, 0.8], [1.15, 1.0], [0.95, 0.95], [0.84, 0.5], [0.9, 0.1], [0.75, -0.3], [0.3, -0.55], [0.02, -0.64]];
    const wing = (s: number): (P[] | null)[] => [[[s * 0.86, 0.45], [s * 1.0, 0.1], [s * 1.25, 0.12]], [[s * 0.92, 0.85], [s * 1.05, 0.6], [s * 1.25, 0.65]]];
    if (v === "front") return { cap: [[0, -0.9], ...arc(-90, 20, R, 10), ...half, ...mirrorX(half), ...arc(160, 270, R, 10)], back: drape(-1.2, 1.2, 1.05, -0.62, 0.62, 0.08, 3), strokes: [...wing(1), ...wing(-1)] };
    if (v === "q") return { cap: [[0.15, -0.9], ...arc(-80, 20, R, 10), [1.15, 0.2], [1.3, 0.05], [1.25, 0.4], [1.12, 0.6], [1.22, 0.8], [1.08, 1.0], [0.9, 0.95], [0.82, 0.5], [0.86, 0.1], [0.7, -0.3], [0.3, -0.55], [0.15, -0.62], [0, -0.55], [-0.3, -0.35], [-0.45, 0.1], [-0.55, 0.95], [-1.0, 1.05], [-1.3, 0.8], [-1.3, 0.3], ...arc(170, 280, R, 10)],
      back: drape(-1.25, 1.12, 1.02, -0.3, 0.55, 0.08, 3), strokes: [...wing(0.95), [[-0.5, 0.2], [-0.8, 0.5], [-1.15, 0.45]], [[-0.55, 0.7], [-0.85, 0.85], [-1.2, 0.8]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.86, -0.28], [0.5, -0.42], [0.2, -0.2], [0.12, 0.3], [0.1, 0.95], [-0.6, 1.05], [-1.2, 0.9], [-1.32, 0.4], ...arc(170, 268, R, 10)], strokes: [[[0.15, 0.2], [-0.3, 0.1], [-0.8, 0.2]], [[0.12, 0.6], [-0.3, 0.5], [-0.9, 0.6]], null, null] };
    return { cap: [...arc(195, 345, R, 18), [1.15, 0.3], [1.2, 1.05], ...edge([1.2, 1.05], [-1.2, 1.05], 0.06, 9, 0.06, 6), [-1.2, 1.05], [-1.15, 0.3]], strokes: [[[0, -0.86], [0.1, 0.2], [0.05, 1.0]], [[-0.7, -0.5], [-0.8, 0.3], [-0.9, 1.0]], [[0.7, -0.5], [0.8, 0.3], [0.9, 1.0]], null] };
  } },
  // 77. long locs: waist-length locs
  longlocs: { name: "long locs, tied back", tags: ["long", "textured", "unisex", "tied"], accCol: "#c9a24a", gen: (v) => {
    const R = () => 1.1, tips = (a: P, b: P, n: number) => edge(a, b, 0.04, n, 0.06, n / 2 + 0.5);
    const rope = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [(x0 + x1) / 2 + 0.05, (y0 + y1) / 2], [x1, y1]];
    const band = (x: number, y: number, rx = 0.26, ry = 0.1) => oval(x, y, rx, ry, 12);
    if (v === "front") return { cap: cap(arc(196, -16, R, 18), [[0.98, -0.3], [0.86, -0.46], [0.5, -0.58], [0, -0.62], [-0.5, -0.58], [-0.86, -0.46], [-0.98, -0.3]]), back: drape(-1.15, 1.15, 1.95, -0.85, 0.85, 0.06, 6),
      acc: [null], strokes: [rope(-0.5, -0.58, -0.3, -0.95), rope(0, -0.62, 0, -0.98), rope(0.5, -0.58, 0.3, -0.95), rope(1.0, 0.1, 1.02, 1.8), rope(-1.0, 0.1, -1.02, 1.8)] };
    if (v === "q") return { cap: cap(arc(200, -16, R, 18), [[0.94, -0.3], [0.82, -0.46], [0.45, -0.58], [0.0, -0.55], [-0.35, -0.35], [-0.6, -0.1], [-0.95, 0.0]]),
      back: [[-0.8, -0.1], [-1.15, 0.2], [-1.25, 1.0], [-1.2, 1.9], ...tips([-1.2, 1.9], [-0.85, 1.95], 4), [-0.85, 1.95], [-0.8, 1.0], [-0.7, 0.3]], acc: [band(-0.98, 0.26)],
      strokes: [rope(0.45, -0.58, -0.1, -0.95), rope(0.0, -0.55, -0.5, -0.85), rope(-0.95, 0.35, -1.0, 1.85), rope(-1.12, 0.35, -1.12, 1.85), null] };
    if (v === "side") return { cap: cap(arc(165, -20, R, 18), [[0.88, -0.38], [0.6, -0.5], [0.3, -0.4], [0.1, -0.2], [-0.3, 0.0], [-0.9, 0.0]]),
      back: [[-0.75, -0.05], [-1.15, 0.2], [-1.3, 1.0], [-1.25, 1.9], ...tips([-1.25, 1.9], [-0.85, 1.95], 4), [-0.85, 1.95], [-0.8, 1.0], [-0.65, 0.25]], acc: [band(-1.02, 0.26)],
      strokes: [rope(0.6, -0.5, -0.2, -0.9), rope(0.2, -0.35, -0.6, -0.6), rope(-1.0, 0.35, -1.05, 1.85), rope(-1.18, 0.35, -1.18, 1.85), null] };
    return { cap: cap(arc(160, 20, R, 18), [[0.95, 0.3], ...edge([0.95, 0.3], [-0.95, 0.3], 0.05, 7)]), back: [[-0.35, 0.1], [0.35, 0.1], [0.5, 1.0], [0.45, 1.9], ...tips([0.45, 1.9], [-0.45, 1.9], 5), [-0.45, 1.9], [-0.5, 1.0]], acc: [band(0, 0.26, 0.4, 0.1)],
      strokes: [rope(-0.8, 0.2, -0.3, -0.7), rope(0.8, 0.2, 0.3, -0.7), rope(-0.25, 0.4, -0.3, 1.8), rope(0.25, 0.4, 0.3, 1.8), rope(0, 0.4, 0, 1.85)] };
  } },
  // 78. box braids: long, many thin braids, middle part
  boxbraids: { name: "box braids", tags: ["long", "braided", "textured", "female", "unisex"], gen: (v) => {
    const R = () => 1.12, z = (x: number, y0: number, y1: number) => plaitZig(x, y0, x, y1, 0);
    if (v === "front") return { cap: [[0, -0.9], ...arc(-90, 15, R, 10), [1.15, 0.3], [1.15, 1.5], [0.86, 1.5], [0.86, 0.1], [0.7, -0.32], [0.3, -0.55], [0, -0.62], [-0.3, -0.55], [-0.7, -0.32], [-0.86, 0.1], [-0.86, 1.5], [-1.15, 1.5], [-1.15, 0.3], ...arc(165, 270, R, 10)],
      back: drape(-1.15, 1.15, 1.5, -0.62, 0.62, 0.03, 6), strokes: [z(0.94, 0.1, 1.45), z(1.07, 0.1, 1.45), z(-0.94, 0.1, 1.45), z(-1.07, 0.1, 1.45), [[0, -0.88], [0, -0.64]]] };
    if (v === "q") return { cap: [[0.15, -0.9], ...arc(-80, 15, R, 10), [1.1, 0.3], [1.1, 1.48], [0.84, 1.48], [0.82, 0.1], [0.66, -0.32], [0.3, -0.55], [0.15, -0.64], [0, -0.55], [-0.3, -0.35], [-0.45, 0.1], [-0.55, 1.5], [-1.2, 1.5], [-1.2, 0.3], ...arc(168, 280, R, 10)],
      back: drape(-1.2, 1.1, 1.48, -0.3, 0.55, 0.03, 6), strokes: [z(0.95, 0.1, 1.45), z(-0.7, 0.2, 1.45), z(-0.9, 0.2, 1.45), z(-1.08, 0.2, 1.45), [[0.15, -0.88], [0.15, -0.66]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.84, -0.28], [0.5, -0.42], [0.2, -0.2], [0.12, 0.3], [0.05, 1.5], [-1.15, 1.5], [-1.2, 0.3], ...arc(170, 268, R, 10)], strokes: [z(-0.1, 0.2, 1.45), z(-0.4, -0.4, 1.45), z(-0.7, -0.5, 1.45), z(-1.0, -0.2, 1.45), null] };
    return { cap: [...arc(195, 345, R, 18), [1.15, 0.3], [1.15, 1.5], ...edge([1.15, 1.5], [-1.15, 1.5], 0.03, 9, 0.04, 9), [-1.15, 1.5], [-1.15, 0.3]], strokes: [z(-0.75, -0.6, 1.45), z(-0.25, -0.8, 1.45), z(0.25, -0.8, 1.45), z(0.75, -0.6, 1.45), null] };
  } },
  // 79. granny set: short, curled, set with volume on top
  grannyset: { name: "curled set", tags: ["short", "curly", "elder", "female", "grandma"], gen: (v) => {
    const b = (a: number) => 1.16 + 0.1 * Math.max(0, -Math.sin(a * D2R)) + 0.04 * Math.sin(a * D2R * 13);
    const inner = (pts: [number, number][]): [number, number, number][] => pts.map(([x, y]) => [x, y, 0.09]);
    if (v === "front") return { cap: std(v, b, [[0.98, -0.2], [0.86, -0.36], ...edge([0.86, -0.36], [-0.86, -0.36], -0.06, 9, 0.04, 6), [-0.86, -0.36], [-0.98, -0.2]], 26), curls: [...ringsAlong(196, -16, 9, b, 0.84, 0.1), ...inner([[-0.4, -0.7], [0, -0.82], [0.4, -0.7]])] };
    if (v === "q") return { cap: std(v, b, null, 26), curls: [...ringsAlong(200, -16, 9, b, 0.84, 0.1), ...inner([[-0.2, -0.72], [0.2, -0.84], [0.55, -0.68]])] };
    if (v === "side") return { cap: std(v, b, null, 26), curls: [...ringsAlong(165, -20, 9, b, 0.84, 0.1), ...inner([[-0.5, -0.6], [-0.1, -0.78], [0.3, -0.66]])] };
    return { cap: std(v, b, null, 26), curls: [...ringsAlong(160, 20, 9, b, 0.84, 0.1), ...inner([[-0.4, -0.5], [0, -0.62], [0.4, -0.5]])] };
  } },
  // 80. ringlets: sausage curls hanging all around to the chin (1930s kid)
  ringlets: { name: "sausage ringlets", tags: ["medium", "curly", "kid", "female", "1930s"], ez: [0, 1, 2, 3, 4, 5].map(() => ({ front: -5, q: -5, side: 21, back: 22 })), gen: (v) => {
    const rg = (x: number, y = -0.05, l = 0.7) => plait(x, y, x, y + l, 0.1, 4);
    const R = () => 1.12, top = (line: P[] | null) => std(v, R, line, 18);
    if (v === "front") return { cap: top([[0.98, -0.2], [0.86, -0.34], ...edge([0.86, -0.34], [-0.86, -0.34], -0.04, 9, 0.05, 6), [-0.86, -0.34], [-0.98, -0.2]]), extra: [rg(-1.12), rg(-0.92), rg(0.92), rg(1.12), rg(-0.5, 0.2, 0.4), rg(0.5, 0.2, 0.4)] };
    if (v === "q") return { cap: top([[0.94, -0.2], [0.82, -0.34], ...edge([0.82, -0.34], [-0.1, -0.4], -0.03, 6, 0.05, 4), [-0.3, -0.25], [-0.6, 0.0], [-1.0, 0.0]]), extra: [rg(-1.1), rg(-0.88), rg(-0.66), rg(0.94), rg(1.1), rg(-0.4, 0.2, 0.4)] };
    if (v === "side") return { cap: top(null), extra: [rg(-0.15), rg(-0.38), rg(-0.6), rg(-0.82), rg(-1.02), rg(0.05, -0.1, 0.6)] };
    return { cap: top(null), extra: [-0.95, -0.57, -0.19, 0.19, 0.57, 0.95].map((x) => rg(x, 0.0, 0.72)) };
  } },
  // 81. toddler wisps: a few fine strands on top
  toddlerwisps: { name: "toddler wisps", tags: ["short", "baby", "kid", "unisex"], freeStrokes: true, gen: (v) => {
    const dx = v === "front" ? 0 : v === "q" ? 0.15 : v === "side" ? -0.05 : 0;
    const c: P[] = [[-0.5 + dx, -0.7], [-0.25 + dx, -0.82], [0 + dx, -0.86], [0.25 + dx, -0.82], [0.5 + dx, -0.7], [0.25 + dx, -0.7], [0 + dx, -0.74], [-0.25 + dx, -0.7]];
    return { cap: c, strokes: v === "back" ? [[[-0.2, -0.8], [-0.3, -0.9], [-0.2, -0.98]], null, null] : [[[-0.1 + dx, -0.82], [-0.05 + dx, -0.98], [0.1 + dx, -1.02]], [[0.15 + dx, -0.8], [0.3 + dx, -0.92], [0.42 + dx, -0.9]], [[-0.3 + dx, -0.78], [-0.42 + dx, -0.88], [-0.36 + dx, -0.96]]] };
  } },
  // 82. waist-length straight
  verylong: { name: "waist-length, tucked", tags: ["long", "female", "fantasy", "elegant"], gen: (v) => {
    const R = () => 1.1;
    if (v === "front") return { cap: [[0, -0.9], ...arc(-90, 20, R, 10), [1.06, 0.25], [0.92, 0.2], [0.86, -0.1], [0.6, -0.45], [0.15, -0.6], [0, -0.64], [-0.15, -0.6], [-0.6, -0.45], [-0.86, -0.1], [-0.92, 0.2], [-1.06, 0.25], ...arc(160, 270, R, 10)],
      back: drape(-1.32, 1.32, 2.2, -0.86, 0.86, 0.01, 1), strokes: [[[0, -0.88], [0, -0.66]], [[1.1, 0.5], [1.16, 1.3], [1.15, 2.1]], [[-1.1, 0.5], [-1.16, 1.3], [-1.15, 2.1]]] };
    if (v === "q") return { cap: [[0.15, -0.9], ...arc(-80, 20, R, 10), [1.02, 0.25], [0.88, 0.2], [0.82, -0.1], [0.55, -0.45], [0.15, -0.62], [0, -0.56], [-0.3, -0.35], [-0.45, -0.05], [-0.5, 0.22], [-1.08, 0.3], ...arc(165, 262, R, 10)],
      back: drape(-1.36, 1.2, 2.2, -0.4, 0.8, 0.01, 1), strokes: [[[0.15, -0.88], [0.15, -0.66]], [[1.05, 0.5], [1.1, 1.3], [1.1, 2.1]], [[-1.1, 0.5], [-1.2, 1.3], [-1.2, 2.1]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.84, -0.28], [0.5, -0.42], [0.2, -0.2], [0.08, 0.15], [-0.2, 0.25], [-0.25, 2.2], [-1.2, 2.2], [-1.15, 0.6], ...arc(170, 268, R, 10)], strokes: [[[0.1, -0.86], [-0.5, -0.3], [-0.6, 2.1]], [[-0.9, 0.3], [-0.95, 1.2], [-0.95, 2.1]], null] };
    return { cap: [...arc(195, 345, R, 18), [1.1, 0.4], [1.3, 1.2], [1.32, 2.2], ...edge([1.32, 2.2], [-1.32, 2.2], 0.0, 9), [-1.32, 2.2], [-1.3, 1.2], [-1.1, 0.4]], strokes: [[[0, -0.86], [0, 1.0], [0, 2.1]], [[-0.7, -0.6], [-0.8, 1.0], [-0.9, 2.1]], [[0.7, -0.6], [0.8, 1.0], [0.9, 2.1]]] };
  } },
  // 83. curly bob: chin-length curls
  curlybob: { name: "curly bob", tags: ["medium", "curly", "female", "modern"], gen: (v) => {
    const h = STYLES.bob.gen(v), cx = h.cap.reduce((s, p) => s + p[0], 0) / h.cap.length, cy = h.cap.reduce((s, p) => s + p[1], 0) / h.cap.length;
    const out: P[] = []; h.cap.forEach((p, i) => { const q = h.cap[(i + 1) % h.cap.length], m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], dx = m[0] - cx, dy = m[1] - cy, l = Math.hypot(dx, dy) || 1; out.push([p[0] + (dx / l) * 0.06, p[1] + (dy / l) * 0.06], [m[0] + (dx / l) * 0.12, m[1] + (dy / l) * 0.12]); });
    const rings: [number, number, number][] = v === "back" ? [[-0.6, -0.4, 0.09], [0, -0.6, 0.09], [0.6, -0.4, 0.09], [-0.8, 0.3, 0.09], [0.8, 0.3, 0.09], [0, 0.4, 0.09]]
      : v === "side" ? [[-0.6, -0.5, 0.09], [0, -0.75, 0.09], [-0.9, 0.0, 0.09], [-0.5, 0.4, 0.09], [-0.2, 0.0, 0.09], [0.4, -0.6, 0.09]]
      : [[-0.9, 0.0, 0.09], [0.9, 0.0, 0.09], [-0.95, 0.45, 0.09], [0.95, 0.45, 0.09], [-0.4, -0.75, 0.09], [0.35, -0.75, 0.09]];
    return { cap: out, curls: rings };
  } },
  // 84. pin-up: very short blunt bangs, long hair with rolled curled ends
  pinup: { name: "pin-up bangs", tags: ["long", "female", "1950s", "rockabilly", "retro"], gen: (v) => {
    const R = () => 1.12;
    if (v === "front") return { cap: [[0, -0.9], ...arc(-90, 20, R, 10), [1.1, 0.3], [1.15, 0.75], [0.95, 0.85], [0.86, 0.6], [0.84, 0.0], [0.75, -0.45], [0.5, -0.52], ...edge([0.5, -0.52], [-0.5, -0.52], -0.03, 6), [-0.5, -0.52], [-0.75, -0.45], [-0.84, 0.0], [-0.86, 0.6], [-0.95, 0.85], [-1.15, 0.75], [-1.1, 0.3], ...arc(160, 270, R, 10)],
      back: drape(-1.15, 1.15, 0.95, -0.62, 0.62, 0.05, 2), curls: [[1.02, 0.72, 0.11], [-1.02, 0.72, 0.11]] };
    if (v === "q") return { cap: [[0.15, -0.9], ...arc(-80, 20, R, 10), [1.06, 0.3], [1.1, 0.72], [0.92, 0.82], [0.82, 0.6], [0.8, 0.0], [0.7, -0.45], [0.45, -0.52], ...edge([0.45, -0.52], [-0.1, -0.5], -0.03, 4), [-0.1, -0.5], [-0.35, -0.3], [-0.45, 0.1], [-0.55, 0.85], [-1.15, 0.85], [-1.15, 0.3], ...arc(168, 280, R, 10)], back: drape(-1.18, 1.08, 0.92, -0.3, 0.55, 0.05, 2), curls: [[0.98, 0.7, 0.11], [-0.85, 0.75, 0.11]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.84, -0.4], [0.5, -0.5], [0.25, -0.25], [0.12, 0.3], [0.06, 0.85], [-1.1, 0.88], [-1.2, 0.4], ...arc(170, 268, R, 10)], curls: [[-0.3, 0.75, 0.11], [-0.8, 0.78, 0.11]] };
    return { cap: [...arc(195, 345, R, 18), [1.12, 0.3], [1.15, 0.9], ...edge([1.15, 0.9], [-1.15, 0.9], 0.06, 8, 0.05, 4), [-1.15, 0.9], [-1.12, 0.3]], curls: [[0.6, 0.78, 0.11], [-0.6, 0.78, 0.11]] };
  } },
  // 85. ducktail (1950s): sides swept back to meet at the nape, a curl dropping on the forehead
  ducktail: { name: "ducktail", tags: ["short", "male", "1950s", "rockabilly", "greaser"], gen: (v) => {
    const r = (sh: number) => (a: number) => 1.06 + 0.16 * Math.pow(Math.max(0, -Math.sin((a + sh) * D2R)), 2);
    if (v === "front") return { cap: std(v, r(0), [[0.96, -0.32], [0.7, -0.5], [0.3, -0.58], [-0.3, -0.58], [-0.7, -0.5], [-0.96, -0.32]]), strokes: [[[-0.8, -0.4], [-0.5, -0.8], [0, -0.92]], [[0.8, -0.4], [0.5, -0.8], [0, -0.92]]], curls: [[0.12, -0.46, 0.1]] };
    if (v === "q") return { cap: std(v, r(-25), [[0.92, -0.34], [0.7, -0.52], [0.3, -0.6], [-0.1, -0.5], [-0.4, -0.26], [-0.66, 0.0], [-0.96, 0.04]]), strokes: [[[0.6, -0.5], [0.0, -0.75], [-0.8, -0.3]], [[0.3, -0.3], [-0.3, -0.4], [-0.9, -0.1]]], curls: [[0.35, -0.48, 0.1]] };
    if (v === "side") return { cap: std(v, r(-45)), strokes: [[[0.8, -0.5], [0.0, -0.7], [-0.9, -0.3]], [[0.4, -0.25], [-0.3, -0.35], [-0.95, 0.05]]], curls: [[0.76, -0.38, 0.09]] };
    return { cap: std(v, r(0)), strokes: [[[0, -0.7], [0, -0.2], [0, 0.22]], [[-0.85, -0.3], [-0.4, -0.05], [-0.05, 0.2]]], curls: [null] };
  } },
  // 86. single puff: all hair gathered into one big puff at the back of the crown
  singlepuff: { name: "single puff", tags: ["curly", "female", "tied", "volume", "modern"], gen: (v) => {
    const pf = (x: number, y: number) => oval(x, y, 0.55, 0.5, 28, 0.07, 9), base = STYLES.bun.gen(v).cap;
    if (v === "front") return { cap: base, extra: [pf(0, -1.05)], curls: [[-0.2, -1.2, 0.1], [0.2, -1.22, 0.1]] };
    if (v === "q") return { cap: base, extra: [pf(-0.5, -1.0)], curls: [[-0.7, -1.1, 0.1], [-0.3, -1.25, 0.1]] };
    if (v === "side") return { cap: base, extra: [pf(-0.75, -0.85)], curls: [[-0.9, -0.95, 0.1], [-0.55, -1.1, 0.1]] };
    return { cap: base, extra: [pf(0, -0.72)], curls: [[-0.25, -0.8, 0.1], [0.25, -0.65, 0.1]] };
  } },
  // 87. rat tail (1980s): short cut with one thin long tail at the nape
  rattail: { name: "rat tail", tags: ["short", "male", "1980s", "comedy"], gen: (v) => {
    const c = std(v, () => 1.05);
    if (v === "front") return { cap: c, extra: [null], strokes: [null] };
    if (v === "q") return { cap: c, extra: [[[-0.95, 0.1], [-0.85, 0.1], [-0.95, 0.92], [-1.02, 0.94]]], strokes: [null] };
    if (v === "side") return { cap: c, extra: [[[-0.98, 0.1], [-0.88, 0.12], [-1.0, 0.95], [-1.08, 0.94]]], strokes: [null] };
    return { cap: c, extra: [[[-0.06, 0.2], [0.06, 0.2], [0.04, 0.95], [-0.04, 0.95]]], strokes: [[[0, 0.3], [0, 0.9]]] };
  } },
  // 88. frohawk: faded sides, a curly ridge down the centre
  frohawk: { name: "frohawk", tags: ["short", "curly", "unisex", "punk", "modern"], gen: (v) => {
    const shave = std(v, () => 1.03), ridge = (pts: P[]) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], dx = m[0] - cx, dy = m[1] - cy, l = Math.hypot(dx, dy) || 1; return [p, [m[0] + (dx / l) * 0.07, m[1] + (dy / l) * 0.07] as P]; }); };
    if (v === "front") return { shave, cap: ridge([[-0.4, -0.6], [-0.42, -0.9], [-0.25, -1.12], [0, -1.18], [0.25, -1.12], [0.42, -0.9], [0.4, -0.6], [0, -0.56]]), curls: [[-0.18, -0.95, 0.09], [0.15, -0.98, 0.09], [0, -0.72, 0.09]] };
    if (v === "q") return { shave, cap: ridge([[-0.32, -0.66], [-0.42, -0.95], [-0.15, -1.14], [0.25, -1.16], [0.6, -1.0], [0.65, -0.7], [0.4, -0.6], [0, -0.6]]), curls: [[0.0, -0.98, 0.09], [0.35, -0.95, 0.09], [0.15, -0.72, 0.09]] };
    if (v === "side") return { shave, cap: ridge([[-0.85, -0.3], [-0.85, -0.7], [-0.5, -1.05], [0.0, -1.16], [0.5, -1.06], [0.8, -0.8], [0.7, -0.6], [0.2, -0.86], [-0.4, -0.8], [-0.7, -0.4]]), curls: [[-0.5, -0.9, 0.09], [0.0, -1.0, 0.09], [0.45, -0.92, 0.09]] };
    return { shave, cap: ridge([[-0.32, 0.2], [-0.4, -0.5], [-0.25, -1.08], [0, -1.16], [0.25, -1.08], [0.4, -0.5], [0.32, 0.2], [0, 0.26]]), curls: [[0, -0.9, 0.09], [0, -0.5, 0.09], [0, -0.1, 0.09]] };
  } },
  // 89. Dutch braids: two plaits close to the scalp from the hairline to the nape
  dutchbraids: { name: "Dutch braids", tags: ["long", "braided", "female", "sporty", "tied"], ez: [ALLZ, ALLZ], gen: (v) => {
    const base = STYLES.bun.gen(v).cap;
    if (v === "front") return { cap: base, extra: [plait(-0.34, -0.5, -0.26, -0.7, 0.12, 3), plait(0.34, -0.5, 0.26, -0.7, 0.12, 3)], strokes: [plaitZig(-0.34, -0.5, -0.26, -0.7, 0.1), plaitZig(0.34, -0.5, 0.26, -0.7, 0.1)] };
    if (v === "q") return { cap: base, extra: [plait(0.0, -0.54, -0.24, -0.74, 0.12, 3), plait(0.6, -0.46, 0.42, -0.72, 0.11, 3)], strokes: [plaitZig(0.0, -0.54, -0.24, -0.74, 0.1), plaitZig(0.6, -0.46, 0.42, -0.72, 0.1)] };
    if (v === "side") return { cap: base, extra: [plait(0.55, -0.76, -0.9, -0.3, 0.13, 8), plait(-0.9, -0.3, -1.05, 0.85, 0.12, 5)], strokes: [plaitZig(0.55, -0.76, -0.9, -0.3, 0.05), plaitZig(-0.9, -0.3, -1.05, 0.85, 0.1)] };
    return { cap: base, extra: [plait(-0.3, -0.88, -0.36, 0.9, 0.13, 9), plait(0.3, -0.88, 0.36, 0.9, 0.13, 9)], strokes: [plaitZig(-0.3, -0.88, -0.36, 0.9, 0.05), plaitZig(0.3, -0.88, 0.36, 0.9, 0.05)] };
  } },
  // 90. curlers: hair set in rollers (home / comedy)
  curlers: { name: "in curlers", tags: ["home", "comedy", "female", "grandma"], ez: [0, 1, 2, 3, 4, 5].map(() => ALLZ), accCol: "#f2a7c8", gen: (v) => {
    const pos: Record<ViewKey, [number, number, number][]> = {
      front: [[-0.62, -0.62, 0.3], [0, -0.74, 0], [0.62, -0.62, -0.3], [-0.34, -0.95, 0.15], [0.34, -0.95, -0.15], [0, -1.08, 0]],
      q: [[-0.4, -0.68, 0.2], [0.25, -0.78, 0], [0.78, -0.56, -0.3], [-0.62, -0.95, 0.3], [0.05, -1.0, 0], [-0.25, -1.1, 0.1]],
      side: [[-0.7, -0.55, 0.6], [-0.05, -0.86, 0], [0.6, -0.66, -0.4], [-0.45, -0.95, 0.3], [0.2, -1.0, -0.1], [-0.15, -1.1, 0]],
      back: [[-0.62, -0.45, -0.3], [0, -0.58, 0], [0.62, -0.45, 0.3], [-0.34, -0.85, -0.15], [0.34, -0.85, 0.15], [0, -1.0, 0]] };
    return { cap: std(v, () => 1.08, v === "front" ? [[0.97, -0.3], ...edge([0.97, -0.3], [-0.97, -0.3], -0.12, 8)] : null), acc: pos[v].map(([x, y, rot]) => oval(x, y, 0.22, 0.13, 12, 0, 0, rot)), strokes: pos[v].slice(0, 3).map(([x, y, rot]) => [[x - Math.cos(rot) * 0.1, y - Math.sin(rot) * 0.1 - 0.04], [x + Math.cos(rot) * 0.1, y + Math.sin(rot) * 0.1 - 0.04]] as P[]) };
  } },
  // 91. mad scientist: bald crown, wild wiry puffs at the sides and back
  madscientist: { name: "wild side puffs", tags: ["elder", "scientist", "comedy", "eccentric"], freeStrokes: true, gen: (v) => {
    const puff = (x: number, y: number, rx: number, ry: number) => oval(x, y, rx, ry, 30, 0.16, 10);
    if (v === "front") return { cap: puff(-1.05, -0.28, 0.42, 0.5), cap2: puff(1.05, -0.28, 0.42, 0.5), back: puff(0, -0.3, 1.3, 0.5), strokes: [[[-1.3, -0.6], [-1.45, -0.75]], [[1.3, -0.6], [1.45, -0.75]], [[-1.4, 0.0], [-1.55, 0.05]]] };
    if (v === "q") return { cap: puff(-0.85, -0.22, 0.48, 0.55), cap2: puff(1.0, -0.3, 0.3, 0.42), back: puff(-0.5, -0.3, 1.0, 0.5), strokes: [[[-1.2, -0.6], [-1.35, -0.78]], [[1.2, -0.6], [1.3, -0.72]], [[-1.3, 0.0], [-1.45, 0.08]]] };
    if (v === "side") return { cap: puff(-0.7, -0.3, 0.6, 0.62), cap2: null, strokes: [[[-1.2, -0.7], [-1.4, -0.85]], [[-1.3, -0.1], [-1.5, -0.05]], null] };
    return { cap: puff(0, -0.22, 1.28, 0.55), cap2: null, strokes: [[[-1.2, -0.6], [-1.4, -0.75]], [[1.2, -0.6], [1.4, -0.75]], [[0, -0.7], [0, -0.9]]] };
  } },
  // 92. low buns: two buns at the nape
  lowbuns: { name: "low twin buns", tags: ["medium", "female", "tied", "modern"], gen: (v) => {
    const k = (x: number, y: number) => oval(x, y, 0.28, 0.24, 14, 0.05, 3), base = STYLES.bun.gen(v).cap;
    if (v === "front") return { cap: base, extra: [k(-0.92, 0.38), k(0.92, 0.38)], strokes: [[[0, -0.58], [0, -0.86]], null] };
    if (v === "q") return { cap: base, extra: [k(-0.82, 0.42), k(0.96, 0.36)], strokes: [[[0.1, -0.58], [0.04, -0.86]], spiral(-0.82, 0.42, 0.2)] };
    if (v === "side") return { cap: base, extra: [k(-0.9, 0.38), k(-0.68, 0.42)], strokes: [null, spiral(-0.9, 0.38, 0.2)] };
    return { cap: base, extra: [k(-0.55, 0.36), k(0.55, 0.36)], strokes: [[[0, 0.26], [0, -0.8]], spiral(-0.55, 0.36, 0.2)] };
  } },
  // 93. side-swept long: all the hair brought over one shoulder
  sideswept: { name: "over one shoulder", tags: ["long", "female", "elegant", "formal"], gen: (v) => {
    const R = () => 1.12;
    if (v === "front") return { cap: [[-0.3, -0.9], ...arc(-105, 20, R, 12), [1.12, 0.3], [1.2, 0.9], [1.1, 1.5], [0.8, 1.55], [0.82, 0.9], [0.84, 0.1], [0.6, -0.4], [0.1, -0.55], [-0.4, -0.55], [-0.75, -0.3], [-0.88, 0.0], [-0.95, 0.15], [-1.04, 0.0], ...arc(178, 255, R, 8)],
      back: [[1.0, 0.0], [1.22, 0.8], [1.1, 1.5], [0.6, 1.5], [0.45, 0.55], [0, -0.6]], strokes: [[[-0.3, -0.88], [0.4, -0.5], [0.95, 0.3]], [[0.98, 0.4], [1.0, 0.9], [0.95, 1.4]]] };
    if (v === "q") return { cap: [[-0.2, -0.9], ...arc(-100, 20, R, 12), [1.08, 0.3], [1.15, 0.9], [1.05, 1.5], [0.78, 1.52], [0.8, 0.9], [0.8, 0.1], [0.55, -0.4], [0.1, -0.55], [-0.25, -0.4], [-0.45, -0.05], [-0.6, 0.15], [-1.0, 0.1], ...arc(172, 260, R, 8)],
      back: [[0.95, 0.0], [1.18, 0.8], [1.05, 1.5], [0.55, 1.5], [0.4, 0.55], [0, -0.6]], strokes: [[[-0.2, -0.88], [0.4, -0.5], [0.92, 0.3]], [[0.95, 0.4], [0.97, 0.9], [0.92, 1.4]]] };
    if (v === "side") return { cap: [[0, -0.9], ...arc(-88, -10, R, 10), [0.84, -0.28], [0.5, -0.42], [0.25, -0.2], [0.1, 0.1], [-0.4, 0.25], [-1.0, 0.3], ...arc(170, 268, R, 10)], back: [[-0.6, 0.2], [-1.1, 0.4], [-1.05, 1.3], [-0.6, 1.35], [-0.4, 0.6]], strokes: [[[0.2, -0.8], [-0.3, -0.3], [-0.8, 0.2]], [[-0.8, 0.5], [-0.85, 0.9], [-0.8, 1.3]]] };
    return { cap: [...arc(195, 345, R, 18), [1.08, 0.3], [0.5, 0.45], [-0.3, 0.9], [-0.9, 1.5], [-1.2, 1.4], [-1.15, 0.4]], strokes: [[[0.6, -0.6], [0.0, 0.2], [-0.8, 1.2]], [[0.2, -0.8], [-0.4, 0.2], [-1.0, 1.3]]] };
  } },
  // 94. viking braid: faded sides, a braided ridge over the crown and a plait down the back
  vikingbraid: { name: "viking braid", tags: ["medium", "male", "viking", "fantasy", "tied"], gen: (v) => {
    const shave = std(v, () => 1.03);
    if (v === "front") return { shave, cap: plait(0, -0.58, 0, -0.98, 0.22, 4), extra: [null], strokes: [plaitZig(0, -0.58, 0, -0.98, 0.05)] };
    if (v === "q") return { shave, cap: plait(0.25, -0.58, -0.3, -0.98, 0.2, 4), extra: [plait(-0.95, -0.1, -1.0, 1.0, 0.12, 5)], strokes: [plaitZig(0.25, -0.58, -0.3, -0.98, 0.05)] };
    if (v === "side") return { shave, cap: plait(0.6, -0.72, -0.95, -0.36, 0.18, 8), extra: [plait(-1.0, -0.25, -1.05, 1.0, 0.12, 5)], strokes: [plaitZig(0.6, -0.72, -0.95, -0.36, 0.05)] };
    return { shave, cap: plait(0, -0.95, 0, 0.3, 0.2, 7), extra: [plait(0, 0.3, 0, 1.2, 0.13, 5)], strokes: [plaitZig(0, -0.95, 0, 1.2, 0.05)] };
  } },
  // 95. Egyptian-style wig: heavy blunt bangs, straight wide sides to the shoulders
  egyptian: { name: "blunt wig with bangs", tags: ["ancient", "egyptian", "period", "unisex"], gen: (v) => {
    const R = () => 1.18;
    if (v === "front") return { cap: [...arc(185, 355, R, 18), [1.18, 0.0], [1.3, 0.95], [0.88, 0.95], [0.86, -0.28], ...edge([0.86, -0.28], [-0.86, -0.28], 0, 9), [-0.86, -0.28], [-0.88, 0.95], [-1.3, 0.95], [-1.18, 0.0]], back: drape(-1.3, 1.3, 0.95, -0.62, 0.62, 0, 1),
      strokes: [[[1.0, 0.0], [1.05, 0.9]], [[-1.0, 0.0], [-1.05, 0.9]], [[1.15, 0.1], [1.22, 0.9]], [[-1.15, 0.1], [-1.22, 0.9]]] };
    if (v === "q") return { cap: [...arc(190, 355, R, 18), [1.14, 0.0], [1.24, 0.92], [0.86, 0.92], [0.82, -0.28], ...edge([0.82, -0.28], [-0.15, -0.3], 0, 6), [-0.15, -0.3], [-0.35, -0.1], [-0.45, 0.95], [-1.3, 0.95], [-1.2, 0.0]], back: drape(-1.3, 1.24, 0.95, -0.3, 0.55, 0, 1),
      strokes: [[[0.98, 0.0], [1.02, 0.9]], [[-0.6, 0.0], [-0.65, 0.9]], [[-0.9, 0.0], [-0.95, 0.9]], [[-1.15, 0.1], [-1.2, 0.9]]] };
    if (v === "side") return { cap: [...arc(165, 355, R, 18), [1.0, -0.28], [0.4, -0.28], [0.3, 0.0], [0.25, 0.95], [-1.3, 0.95], [-1.2, 0.2]], strokes: [[[0.0, -0.3], [0.0, 0.9]], [[-0.4, -0.5], [-0.45, 0.9]], [[-0.8, -0.5], [-0.85, 0.9]], [[-1.1, -0.2], [-1.15, 0.9]]] };
    return { cap: [...arc(190, 350, R, 18), [1.18, 0.3], [1.3, 0.95], [-1.3, 0.95], [-1.18, 0.3]], strokes: [[[-0.8, -0.5], [-0.85, 0.9]], [[-0.3, -0.7], [-0.3, 0.9]], [[0.3, -0.7], [0.3, 0.9]], [[0.8, -0.5], [0.85, 0.9]]] };
  } },
  // 96. pouf (18th century): a very tall powdered pouf with side rolls
  pouf: { name: "tall pouf", tags: ["18th-century", "female", "royal", "period", "volume"], accCol: "#8fb3e8", gen: (v) => {
    // a tall cloud of curls with a pinched waist above the head, side rolls, a ribbon bow; forehead left high and bare
    const U: P[] = [[-1.1, -0.6], [-0.84, -0.93], [-0.96, -1.22], [-0.82, -1.6], [-0.52, -1.92], [-0.22, -2.14], [0, -2.2], [0.22, -2.14], [0.52, -1.92], [0.82, -1.6], [0.96, -1.22], [0.84, -0.93], [1.1, -0.6]];
    const lean = (pts: P[], dx: number, sx = 1): P[] => pts.map(([x, y]) => [x * sx + dx * Math.min(1, Math.max(0, (-y - 0.6) / 1.4)), y] as P);
    const bow = (x: number, y: number, s = 1): P[] => [[x, y], [x - 0.26 * s, y - 0.16 * s], [x - 0.3 * s, y + 0.12 * s], [x, y], [x + 0.26 * s, y - 0.16 * s], [x + 0.3 * s, y + 0.12 * s]];
    const rows = (dx: number): [number, number, number][] => [[-0.5 + dx * 0.6, -1.2, 0.12], [0 + dx * 0.6, -1.35, 0.12], [0.5 + dx * 0.6, -1.2, 0.12], [-0.28 + dx * 0.9, -1.68, 0.12], [0.28 + dx * 0.9, -1.68, 0.12], [0 + dx, -1.98, 0.11]];
    const waist = (dx: number): P[] => [[-0.8 + dx * 0.25, -0.96], [0 + dx * 0.25, -1.03], [0.8 + dx * 0.25, -0.96]];
    if (v === "front") return { cap: [[-0.98, -0.25], ...U, [0.98, -0.25], [0.8, -0.5], [0.3, -0.64], [-0.3, -0.64], [-0.8, -0.5]], acc: [bow(0.55, -1.2)], curls: [[-0.98, -0.2, 0.13], [-0.98, 0.05, 0.13], [0.98, -0.2, 0.13], [0.98, 0.05, 0.13], ...rows(0)], strokes: [waist(0)] };
    if (v === "q") return { cap: [[-1.02, 0.02], ...lean(U, -0.15), [0.94, -0.25], [0.8, -0.5], [0.35, -0.62], [-0.05, -0.55], [-0.4, -0.3], [-0.66, 0.0]], acc: [bow(0.42, -1.2, 0.9)], curls: [[-0.7, -0.15, 0.13], [-0.7, 0.1, 0.13], [0.96, -0.2, 0.11], [0.96, 0.03, 0.11], ...rows(-0.15)], strokes: [waist(-0.15)] };
    if (v === "side") return { cap: [[-1.0, 0.2], ...lean(U, -0.3, 0.95), [0.88, -0.36], [0.6, -0.5], [0.36, -0.42], [0.16, -0.2], [0.06, 0.06], [-0.3, 0.2]], acc: [bow(0.25, -1.18, 0.7)], curls: [[-0.15, -0.15, 0.13], [-0.15, 0.1, 0.13], [-0.4, -0.15, 0.13], [-0.4, 0.1, 0.13], ...rows(-0.3)], strokes: [waist(-0.3)] };
    return { cap: [[-1.0, 0.25], ...U, [1.0, 0.25], ...edge([1.0, 0.25], [-1.0, 0.25], 0.05, 7)], acc: [null], curls: [[-0.98, -0.2, 0.13], [-0.98, 0.05, 0.13], [0.98, -0.2, 0.13], [0.98, 0.05, 0.13], ...rows(0)], strokes: [waist(0)] };
  } },
  // 97. messy bun: a loose bun with escaping strands framing the face
  messybun: { name: "messy bun", tags: ["long", "female", "tied", "casual", "modern"], freeStrokes: true, gen: (v) => {
    const k = (x: number, y: number) => oval(x, y, 0.42, 0.34, 24, 0.1, 7), base = STYLES.bun.gen(v).cap;
    if (v === "front") return { cap: base, back: k(0.05, -1.1), strokes: [[[0.86, -0.32], [0.95, 0.1], [0.88, 0.45]], [[-0.86, -0.32], [-0.97, 0.1], [-0.9, 0.42]], [[0.3, -1.3], [0.42, -1.45]], [[-0.2, -1.32], [-0.32, -1.48]]] };
    if (v === "q") return { cap: base, back: k(-0.18, -1.08), strokes: [[[0.84, -0.32], [0.93, 0.1], [0.86, 0.45]], [[-0.6, 0.0], [-0.7, 0.3], [-0.65, 0.55]], [[0.1, -1.3], [0.2, -1.46]], [[-0.45, -1.3], [-0.6, -1.44]]] };
    if (v === "side") return { cap: base, back: k(-0.5, -1.0), strokes: [[[0.1, 0.05], [0.15, 0.35], [0.1, 0.6]], null, [[-0.3, -1.25], [-0.2, -1.42]], [[-0.8, -1.2], [-0.95, -1.32]]] };
    return { cap: base, back: k(0, -0.92), strokes: [[[0.6, 0.25], [0.65, 0.5]], [[-0.6, 0.25], [-0.65, 0.5]], [[0.25, -1.15], [0.38, -1.3]], [[-0.25, -1.15], [-0.38, -1.3]]] };
  } },
  // 98. short afro: compact rounded natural texture
  shortafro: { name: "short afro", tags: ["short", "curly", "textured", "unisex", "natural"], gen: (v) => {
    const b = (a: number) => 1.2 + 0.035 * Math.sin(a * D2R * 16);
    const dots = (pts: [number, number][]): [number, number, number][] => pts.map(([x, y]) => [x, y, 0.06]);
    if (v === "front") return { cap: std(v, b, [[1.0, -0.2], [0.88, -0.34], ...edge([0.88, -0.34], [-0.88, -0.34], -0.08, 10, 0.03, 7), [-0.88, -0.34], [-1.0, -0.2]], 32), curls: dots([[-0.6, -0.7], [-0.2, -0.85], [0.2, -0.85], [0.6, -0.7], [0, -0.6]]) };
    if (v === "q") return { cap: std(v, b, null, 32), curls: dots([[-0.5, -0.7], [-0.1, -0.88], [0.3, -0.85], [0.65, -0.6], [0.1, -0.62]]) };
    if (v === "side") return { cap: std(v, b, null, 32), curls: dots([[-0.7, -0.5], [-0.3, -0.8], [0.1, -0.85], [0.5, -0.65], [-0.4, -0.3]]) };
    return { cap: std(v, b, null, 32), curls: dots([[-0.6, -0.5], [-0.2, -0.75], [0.2, -0.75], [0.6, -0.5], [0, -0.3]]) };
  } },
  // 99. schoolgirl: blunt bangs, short sides, a low ponytail with a ribbon
  schoolgirl: { name: "bangs + low ponytail", tags: ["medium", "female", "kid", "school", "tied"], accCol: "#c0353a", gen: (v) => {
    const R = () => 1.08;
    const bang: P[] = [...arc(190, 350, R, 18), [1.06, 0.1], [0.9, 0.12], [0.86, -0.3], ...edge([0.86, -0.3], [-0.86, -0.3], 0, 9), [-0.86, -0.3], [-0.9, 0.12], [-1.06, 0.1]];
    const bow = (x: number, y: number): P[] => [[x, y], [x - 0.18, y - 0.1], [x - 0.2, y + 0.08], [x, y], [x + 0.18, y - 0.1], [x + 0.2, y + 0.08]];
    if (v === "front") return { cap: bang, extra: [null], acc: [null] };
    if (v === "q") return { cap: cap(arc(200, -16, R, 16), [[0.92, -0.3], [0.86, -0.32], ...edge([0.86, -0.32], [-0.1, -0.34], 0, 6), [-0.1, -0.34], [-0.3, -0.1], [-0.5, 0.15], [-1.0, 0.15]]), extra: [[[-0.92, 0.1], [-1.12, 0.3], [-1.15, 0.9], [-1.0, 1.05], [-0.92, 0.7], [-0.88, 0.25]]], acc: [bow(-0.95, 0.15)] };
    if (v === "side") return { cap: cap(arc(165, -16, R, 16), [[0.92, -0.3], [0.8, -0.3], [0.4, -0.3], [0.25, -0.1], [0.12, 0.12], [-0.4, 0.15], [-1.0, 0.15]]), extra: [[[-0.98, 0.1], [-1.18, 0.3], [-1.2, 0.9], [-1.05, 1.05], [-0.98, 0.7], [-0.94, 0.25]]], acc: [bow(-1.0, 0.15)] };
    return { cap: cap(arc(160, 20, R, 16), [[0.96, 0.2], ...edge([0.96, 0.2], [-0.96, 0.2], 0.06, 7)]), extra: [[[-0.15, 0.2], [0.15, 0.2], [0.2, 0.9], [0, 1.05], [-0.2, 0.9]]], acc: [bow(0, 0.2)] };
  } },
  // 100. shaved head: a close stubble shadow over the whole scalp
  shaved: { name: "shaved head", tags: ["short", "unisex", "military", "minimal"], shaveStrong: true, gen: (v) => ({ cap: [], shave: std(v, () => 1.025), strokes: [DL(v)] }) },
};

// ---------------------------------------------------------------- assembly into parts
const multiOf = (get: (k: ViewKey) => P[] | null | undefined, closed = true): Multi => {
  const m: Multi = {};
  for (const k of ["front", "q", "side", "back"] as ViewKey[]) { const p = get(k); m[k] = p && p.length > 2 ? S(p, closed) : null; }
  return m;
};
const curlRing = (c: [number, number, number]): P[] => { const o: P[] = []; for (let i = 0; i <= 10; i++) { const a = -0.6 + (i / 10) * Math.PI * 1.55; o.push([c[0] + Math.cos(a) * c[2], c[1] + Math.sin(a) * c[2]]); } return o; };

export const buildHair = (id: string): Part => {
  const st = STYLES[id], views = Object.fromEntries((["front", "q", "side", "back"] as ViewKey[]).map((k) => [k, st.gen(k)])) as Record<ViewKey, HairView>;
  const layers: PartLayer[] = [];
  // back mass: behind the head in front/q views, in front of the head in the back view
  if (Object.values(views).some((h) => h.back)) layers.push({ name: "back", shapes: [multiOf((k) => views[k].back ?? null)], fill: "hair", shade: true, z: { front: -5, q: -5, side: -5, back: 22 } });
  // shaved / buzzed areas: a translucent hair-coloured tint on the scalp, no outline
  if (Object.values(views).some((h) => h.shave)) layers.push({ name: "shave", shapes: [multiOf((k) => views[k].shave ?? null)], fill: st.shaveStrong ? "hairStubble" : "hairShaved", ink: 0, z: 19, mask: "hat" });
  layers.push({ name: "cap", shapes: [multiOf((k) => views[k].cap)], fill: "hair", shade: true, z: 20, mask: "hat" });
  if (Object.values(views).some((h) => h.cap2)) layers.push({ name: "cap2", shapes: [multiOf((k) => views[k].cap2 ?? null)], fill: "hair", shade: true, z: 20, mask: "hat" });
  // extra masses (pigtails, braids, puffs, buns): behind the head by default, in front in the back view; per-style z overrides
  const nE = Math.max(0, ...Object.values(views).map((h) => h.extra?.length ?? 0));
  for (let i = 0; i < nE; i++) layers.push({ name: "extra" + i, shapes: [multiOf((k) => views[k].extra?.[i] ?? null)], fill: "hair", shade: true, z: st.ez?.[i] ?? { front: -5, q: -5, side: -5, back: 22 } });
  // accessory bits that belong to the style (ribbons, hair ties, rollers): drawn on top in the style's own colour (c1)
  const nA = Math.max(0, ...Object.values(views).map((h) => h.acc?.length ?? 0));
  for (let i = 0; i < nA; i++) layers.push({ name: "acc" + i, shapes: [multiOf((k) => views[k].acc?.[i] ?? null)], fill: "c1", shade: true, z: { front: 21.5, q: 21.5, side: 21.5, back: 22.5 }, mask: "hat" });
  const nS = Math.max(0, ...Object.values(views).map((h) => h.strokes?.length ?? 0));
  for (let i = 0; i < nS; i++) layers.push({ name: "flow" + i, shapes: [multiOf((k) => views[k].strokes?.[i] ?? null, false)], fill: "hairLine", kind: "taper", width: 0.045, z: 21, mask: "hat", free: st.freeStrokes });
  const nC = Math.max(0, ...Object.values(views).map((h) => h.curls?.length ?? 0));
  for (let i = 0; i < nC; i++) layers.push({ name: "curl" + i, shapes: [multiOf((k) => { const c = views[k].curls?.[i]; return c ? curlRing(c) : null; }, false)], fill: "hairLine", kind: "taper", width: 0.04, z: 21, mask: "hat" });
  return { id: "HR_" + id, category: "hair", name: st.name, tags: st.tags, layers, views: ["front", "q", "side", "back"], defaults: st.accCol ? { c1: st.accCol } : undefined };
};
export const HAIR_IDS = Object.keys(STYLES);
/** LEFT-FACING VIEWS for asymmetric hairstyles.
 *  Left-facing views are drawn as mirrors of the right-facing ones, which flips a side part / swept fringe / side braid
 *  to the other side. For each shape we build the views of its MIRROR-IMAGE hairstyle M; mirroring M again gives the
 *  correct left-facing view of the original:
 *    - M.front and M.back are exact (the flipped authored front / back);
 *    - M.q and M.side are estimated by morph transfer: the front-view "mirror delta" (flip(F) - F, per resampled point,
 *      the same point correspondence the view morph uses) is added to the authored q view (85 %) and profile (80 %).
 *  This is generic: every hairstyle gets it, and it only changes styles that are measurably asymmetric. */
const flipS = (s: Shape): Shape => ({ ...s, pts: s.pts.map(([x, y]) => [-x, y] as P) });
const delta = (s: Shape | null): P[] | null => { if (!s) return null; const c = canon(s, N_RES), f = canon(flipS(s), N_RES); return c.map((p, i) => [f[i][0] - p[0], f[i][1] - p[1]] as P); };
const ASYM_MIN = 0.04;   // measured: 17 of the 100 styles are clearly asymmetric (side braid 0.47 ... pixie 0.042; next is 0.038)
/** asymmetry of the closed hair masses in the front view: mean distance from each outline point to the mirrored outline */
const massAsym = (p: Part): number => { const pts: P[] = [];
  for (const L of p.layers) if (L.kind !== "taper" && L.kind !== "stroke") for (const m of L.shapes) { const s = viewShape(m, "front"); if (s && s.closed !== false) pts.push(...canon(s, N_RES)); }
  let d = 0; for (const [x, y] of pts) { let b = 9; for (const [u, v] of pts) b = Math.min(b, Math.hypot(-u - x, v - y)); d += b; }
  return pts.length ? d / pts.length : 0; };
export const leftFacingHair = (p: Part): Part => {
  if (massAsym(p) < ASYM_MIN) return p;
  const layers = p.layers.map((L) => ({ ...L, shapes: L.shapes.map((m): Multi => {
    const dF = delta(viewShape(m, "front")), dB = delta(viewShape(m, "back"));
    const out: Multi = {};
    for (const k of ["front", "q", "side", "back"] as ViewKey[]) {
      const s = m[k] === undefined ? viewShape(m, k) : m[k] ?? null; if (!s) { out[k] = null; continue; }
      if (k === "front" || k === "back") { out[k] = flipS(s); continue; }
      // (front and back deltas are opposite for a side-asymmetric style, so the profile uses the front delta alone)
      const d = dF ?? dB;
      if (!d) { out[k] = s; continue; }
      // profile: the front delta is mostly lateral and does not map onto a profile, so it is applied weakly and clamped
      // (keeps the silhouette clean; see the known limitation on true left profiles)
      const w = k === "q" ? 0.85 : 0.35, cl = k === "q" ? 9 : 0.22, c = canon(s, N_RES);
      out[k] = { pts: c.map((q, i) => { let dx = d[i][0] * w, dy = d[i][1] * w; const l = Math.hypot(dx, dy); if (l > cl) { dx *= cl / l; dy *= cl / l; } return [q[0] + dx, q[1] + dy] as P; }), closed: s.closed };
    }
    return out;
  }) }));
  p.mirrorLayers = layers;
  return p;
};
export const HAIRS: Part[] = HAIR_IDS.map(buildHair).map(leftFacingHair);
void lerpP; void ({} as Shape);
