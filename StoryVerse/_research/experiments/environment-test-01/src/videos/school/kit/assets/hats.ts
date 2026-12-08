// Hats and headwear, expansion batch 3 (Phase 9H). Original designs.
// Construction: most hats are built ONCE in a small 3D space and projected into the four kit views, so every hat turns
// consistently with the head (no per-view guesswork):
//   u = across the head (+ = the character's left = screen right in the front view), y = down (head units, H01 crown at
//   -0.8), v = toward the camera in the front view. View yaw psi: front 0, q 25 deg, side 90 deg, back 180 deg.
//   Projection: x = u cos psi + v sin psi;  depth d = v cos psi - u sin psi;  screen y = y + K d (a slightly raised camera,
//   so the top of a crown and the near side of a brim are seen).
// Pieces: revolved crowns (profile of radius vs height), brims (full or partial: visors, upturned / wavy / pinned),
// bands, surface features (badges, ears, flaps; placed at an angle on the crown and foreshortened as it turns),
// free 3D loops, tubes (horns, feathers, floppy tips), balls (pompoms, bells, ear muffs) and per-view authored shapes
// for wraps that hug the head (hoods, scarves, bonnets). Depth decides whether a piece is drawn in front of or behind
// the crown in each view.
import { P, Multi, S, ViewKey } from "../shape";
import { Part, PartLayer, ZSpec } from "../types";
import { arc } from "./hair";

type V3 = [number, number, number];
const D = Math.PI / 180, K = 0.15;
const VW: [ViewKey, number][] = [["front", 0], ["q", 25], ["side", 90], ["back", 180]];
const proj = (p: V3, psi: number): [number, number, number] => { const c = Math.cos(psi * D), s = Math.sin(psi * D), x = p[0] * c + p[2] * s, d = p[2] * c - p[0] * s; return [x, p[1] + K * d, d]; };
const around = (a0: number, a1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n);

type Out = { pts: P[] | null; z: number };
type Piece = { gen: (psi: number, v: ViewKey) => Out; perView?: boolean; fill: string | null; closed?: boolean; kind?: PartLayer["kind"]; width?: number; shade?: boolean; ink?: number };

// ---------------------------------------------------------------- pieces
type Profile = [number, number][];   // [radius, y] from the base ring up to the top ring
const arcF = (r: number, y: number, n = 14): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [r * Math.cos(a), y + K * r * Math.sin(a)] as P; });
/** revolved crown: silhouette = sides + top ring (far half) + base ring (near half); the same in every view */
const crown = (pf: Profile, fill = "c1", z = 30, o: Partial<Piece> = {}): Piece => {
  const out: P[] = [];
  for (const [r, y] of pf) out.push([-r, y]);
  const [rt, yt] = pf[pf.length - 1]; for (let i = 1; i < 12; i++) { const a = Math.PI + (i / 12) * Math.PI; out.push([rt * Math.cos(a), yt + K * rt * Math.sin(a)]); }
  for (const [r, y] of pf.slice().reverse()) out.push([r, y]);
  const [r0, y0] = pf[0]; for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; out.push([r0 * Math.cos(a), y0 + K * r0 * Math.sin(a)]); }
  return { gen: () => ({ pts: out, z }), fill, ...o };
};
/** a band around a revolved surface between two heights (the near half, seen in every view) */
const band = (ra: number, ya: number, rb: number, yb: number, fill = "c2", z = 30.3, o: Partial<Piece> = {}): Piece => ({ gen: () => ({ pts: [...arcF(ra, ya), ...arcF(rb, yb).reverse()], z }), fill, ...o });
/** brim (or visor when `span` is given): outer edge R(phi), y(phi); inner edge on the crown base ring (r0, y0) */
type BrimSpec = { R: number | ((phi: number) => number); y: number | ((phi: number) => number); r0: number; y0: number; span?: [number, number]; trim?: string };
const brimPieces = (b: BrimSpec, fill = "c1", o: Partial<Piece> = {}): Piece[] => {
  const R = typeof b.R === "number" ? () => b.R as number : b.R, Y = typeof b.y === "number" ? () => b.y as number : b.y;
  const outer = (phi: number): V3 => [R(phi) * Math.sin(phi * D), Y(phi), R(phi) * Math.cos(phi * D)], inner = (phi: number): V3 => [b.r0 * Math.sin(phi * D), b.y0, b.r0 * Math.cos(phi * D)];
  const seg = (a0: number, a1: number, psi: number): P[] => { const n = Math.max(6, Math.round(Math.abs(a1 - a0) / 8)); const A = around(a0, a1, n); return [...A.map((a) => proj(outer(a), psi)), ...A.slice().reverse().map((a) => proj(inner(a), psi))].map(([x, y]) => [x, y] as P); };
  const back: Piece = { gen: (psi) => ({ pts: b.span ? seg(b.span[0], b.span[1], psi) : around(0, 360, 40).map((a) => { const [x, y] = proj(outer(a), psi); return [x, y] as P; }), z: 29.6 }), fill, ...o };
  // the near half is drawn over the crown with NO outline along its inner ring / cut ends (that read as a loose flap
  // when the hat is seen from behind); only its outer edge gets an ink line
  // the near half faces the camera where cos(phi + psi) > 0: phi in (-90 - psi, 90 - psi). A full brim uses that range as is
  // (angles past +-180 are fine, the brim functions are periodic); a partial brim (visor) uses its largest overlap with it
  const nearSpan = (psi: number): [number, number] | null => {
    if (!b.span) return [-90 - psi, 90 - psi];
    const [s0, s1] = b.span; let best: [number, number] | null = null;
    for (const k of [-720, -360, 0, 360, 720]) { const a0 = Math.max(s0, -90 - psi + k), a1 = Math.min(s1, 90 - psi + k); if (a1 - a0 > 4 && (!best || a1 - a0 > best[1] - best[0])) best = [a0, a1]; }
    return best; };
  const front: Piece = { gen: (psi) => { const sp = nearSpan(psi); return { pts: sp ? seg(sp[0], sp[1], psi) : null, z: 30.6 }; }, fill, ...o, ink: 0 };
  const edge: Piece = { gen: (psi) => { const sp = nearSpan(psi); if (!sp) return { pts: null, z: 30.62 };
    const n = Math.max(6, Math.round((sp[1] - sp[0]) / 8)); return { pts: around(sp[0], sp[1], n).map((a) => { const [x, y] = proj(outer(a), psi); return [x, y] as P; }), z: 30.62 }; },
    fill: "ink", closed: false, kind: "stroke", width: 0.045, shade: false };
  if (!b.trim) return [back, front, edge];
  // optional trim colour (gold piping) along the outer edge: near half over the brim, far half behind the crown
  const trimNear: Piece = { ...edge, fill: b.trim, width: 0.035, gen: (psi) => { const o = edge.gen(psi, "front"); return { pts: o.pts, z: 30.64 }; } };
  const trimFar: Piece = { fill: b.trim, closed: false, kind: "stroke", width: 0.035, shade: false, gen: (psi) => { const sp = nearSpan(psi); const a0 = sp ? sp[1] : 90 - psi, a1 = (sp ? sp[0] : -90 - psi) + 360;
    const n = Math.max(6, Math.round((a1 - a0) / 8)); return { pts: around(a0, a1, n).map((a) => { const [x, y] = proj(outer(a), psi); return [x, y] as P; }), z: 29.65 }; } };
  return [back, trimFar, front, edge, trimNear];
};
/** a flat feature on the crown surface: local 2D points [s across, t down] placed at angle phi, height y, radius r */
const feat = (phi: number, y: number, r: number, pts: P[], fill: string, o: Partial<Piece> & { zf?: number; zb?: number; lean?: number } = {}): Piece => ({ gen: (psi) => {
  const lean = o.lean ?? 0; // >0 tilts the feature outward at its top (ear flaps, ears)
  const q = pts.map(([s, t]): V3 => { const rr = r + lean * -t; return [rr * Math.sin(phi * D) + s * Math.cos(phi * D), y + t, rr * Math.cos(phi * D) - s * Math.sin(phi * D)]; });
  const P2 = q.map((p) => proj(p, psi)), d = P2.reduce((a, p) => a + p[2], 0) / P2.length;
  if (o.zb === undefined && d < 0.2 * Math.abs(r)) return { pts: null, z: 29.2 }; // on the far side or edge-on: hidden by the crown
  return { pts: P2.map(([x, yy]) => [x, yy] as P), z: d > -0.08 ? (o.zf ?? 30.8) : (o.zb ?? 29.2) };
}, fill, ...o });
/** free 3D loop or polyline */
const loop = (pts: V3[], fill: string | null, o: Partial<Piece> & { zf?: number; zb?: number; zfix?: number } = {}): Piece => ({ gen: (psi) => {
  const P2 = pts.map((p) => proj(p, psi)), d = P2.reduce((a, p) => a + p[2], 0) / P2.length;
  if (o.zfix === undefined && o.zb === undefined && d < -0.05) return { pts: null, z: 29.2 };
  return { pts: P2.map(([x, y]) => [x, y] as P), z: o.zfix ?? (d > -0.05 ? (o.zf ?? 30.9) : (o.zb ?? 29.2)) };
}, fill, ...o });
const line3 = (pts: V3[], fill: string, width = 0.04, o: Partial<Piece> & { zf?: number; zb?: number; zfix?: number } = {}) => loop(pts, fill, { closed: false, kind: "stroke", width, shade: false, ...o });
/** a tube along a 3D centreline (horns, feathers, floppy tips, plumes): ribbon built after projection */
/** densify a 3D polyline (smooth ribbons for tubes) */
const dense = (c: V3[], per = 6): V3[] => { const o: V3[] = []; for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < per; k++) { const t = k / per; o.push([c[i][0] + (c[i + 1][0] - c[i][0]) * t, c[i][1] + (c[i + 1][1] - c[i][1]) * t, c[i][2] + (c[i + 1][2] - c[i][2]) * t]); } o.push(c[c.length - 1]); return o; };
const tube = (c: V3[], w0: number, w1: number, fill: string, o: Partial<Piece> & { zf?: number; zb?: number; zfix?: number; wave?: number; waves?: number } = {}): Piece => ({ gen: (psi) => {
  const P2 = dense(c).map((p) => proj(p, psi)), n = P2.length, L: P[] = [], R: P[] = [];
  P2.forEach((p, i) => { const a = P2[Math.max(0, i - 1)], b = P2[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1);
    const w = (w0 + (w1 - w0) * t) * (1 + (o.wave ?? 0) * Math.abs(Math.sin(t * Math.PI * (o.waves ?? 6)))) * (o.wave ? Math.min(1, t * 6, (1 - t) * 4 + 0.25) : 1);
    L.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); R.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]); });
  const d = P2.reduce((a, p) => a + p[2], 0) / n;
  return { pts: [...L, ...R.reverse()], z: o.zfix ?? (d > -0.05 ? (o.zf ?? 30.9) : (o.zb ?? 29.2)) };
}, fill, ...o });
/** 2D convex hull (monotone chain) */
const hull2 = (pts: P[]): P[] => { const q = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P[] = [], up: P[] = []; for (const p of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of q.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return [...lo.slice(0, -1), ...up.slice(0, -1)]; };
/** a curved surface given by sample points: its silhouette in each view is the hull of the projected samples
 *  (the projected boundary alone misses the bulging interior of a curved plate seen edge-on) */
const surf = (samples: V3[], fill: string, o: Partial<Piece> & { zf?: number; zb?: number } = {}): Piece => ({ gen: (psi) => {
  const P2 = samples.map((p) => proj(p, psi)), d = P2.reduce((a, p) => a + p[2], 0) / P2.length;
  return { pts: hull2(P2.map(([x, y]) => [x, y] as P)), z: d > -0.05 ? (o.zf ?? 30.9) : (o.zb ?? 29.2) };
}, fill, ...o });
/** a ball (pompom, bell, muff, jewel): always a circle on screen, optional bumps */
const ball = (c: V3, r: number, fill: string, bumps = 0, o: Partial<Piece> & { zf?: number; zb?: number; zfix?: number } = {}): Piece => ({ gen: (psi) => {
  const [x, y, d] = proj(c, psi), n = bumps ? bumps * 3 : 14;
  return { pts: Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = 1 + (bumps ? 0.12 * Math.max(0, Math.cos(a * bumps)) : 0); return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k] as P; }), z: o.zfix ?? (d > -0.05 ? (o.zf ?? 31) : (o.zb ?? 29.2)) };
}, fill, ...o });
/** per-view authored shapes (wraps that hug the head: hoods, scarves, bonnets) */
const views = (m: Partial<Record<ViewKey, P[] | null>>, fill: string, z: number | Partial<Record<ViewKey, number>>, o: Partial<Piece> = {}): Piece => ({ gen: (_psi, v) => ({ pts: m[v] ?? null, z: typeof z === "number" ? z : z[v] ?? 30 }), perView: true, fill, ...o });

// ---------------------------------------------------------------- assembly
const coverAbove = (y: number): Multi => { const c: P[] = [[-1.3, y], ...arc(180, 0, () => 1.3, 10).map(([x, yy]) => [x, Math.min(yy, y)] as P), [1.3, y]]; return { front: S(c), q: S(c), side: S(c), back: S(c) }; };
const hat = (id: string, name: string, tags: string[], defaults: Record<string, string>, cover: number | null, pieces: (Piece | Piece[])[], period?: string[]): Part => {
  // mirrored (left-facing) views: 3D pieces are projected at -psi and pre-mirrored, so one-sided details (feathers,
  // flowers, plumes, badges off-centre) stay on the same side of the hat when the character turns the other way
  const build = (mirror: boolean) => pieces.flat().map((pc): PartLayer => {
    const m: Multi = {}, z: Partial<Record<ViewKey, number>> = {};
    for (const [v, psi] of VW) { const flip = mirror && !pc.perView, o = pc.gen(flip ? -psi : psi, v), pts = o.pts && flip ? o.pts.map(([x, y]) => [-x, y] as P) : o.pts; m[v] = pts && pts.length > 1 ? S(pts, pc.closed !== false) : null; z[v] = o.z; }
    const zs: ZSpec = Object.values(z).every((q) => q === z.front) ? z.front! : z;
    return { shapes: [m], fill: pc.fill, z: zs, shade: pc.shade ?? (pc.fill !== null && !String(pc.fill).startsWith("rgba")), kind: pc.kind, width: pc.width, ink: pc.ink };
  });
  // live projection at the exact angle (cached per degree): 3D pieces are projected at psi, per-view wraps keep their keys
  const cache = new Map<number, PartLayer[]>(), keyed = [build(false), build(true)];
  const live = (psi: number, mirror: boolean): PartLayer[] => {
    const k = Math.round(psi) * 2 + (mirror ? 1 : 0); let c = cache.get(k); if (c) return c;
    const a = Math.abs(Math.round(psi)), pr = mirror ? -a : a;
    c = pieces.flat().map((pc, i): PartLayer => {
      if (pc.perView) return keyed[mirror ? 1 : 0][i];
      const o = pc.gen(pr, a < 12 ? "front" : a < 67 ? "q" : a < 135 ? "side" : "back"), pts = o.pts && mirror ? o.pts.map(([x, y]) => [-x, y] as P) : o.pts;
      const sh = pts && pts.length > 1 ? S(pts, pc.closed !== false) : null;
      return { shapes: [{ front: sh, q: sh, side: sh, back: sh }], fill: pc.fill, z: o.z, shade: pc.shade ?? (pc.fill !== null && !String(pc.fill).startsWith("rgba")), kind: pc.kind, width: pc.width, ink: pc.ink };
    });
    cache.set(k, c); return c;
  };
  return { id: "HT_" + id, category: "hat", name, tags, layers: keyed[0], mirrorLayers: keyed[1], live, covers: cover === null ? undefined : coverAbove(cover), defaults, period };
};
/** sphere profile (helmets, bubbles) */
const sphere = (R: number, cy: number, yBot: number, n = 12): Profile => Array.from({ length: n + 1 }, (_, i) => { const y = yBot + ((cy - R - yBot) * i) / n; return [Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)), y] as [number, number]; });
/** crown radius at height y (linear between profile rings) */
const rAt = (pf: Profile, y: number) => { for (let i = 1; i < pf.length; i++) { const [r0, y0] = pf[i - 1], [r1, y1] = pf[i]; if ((y <= y0 && y >= y1) || (y >= y0 && y <= y1)) return r0 + ((r1 - r0) * (y - y0)) / ((y1 - y0) || 1); } return pf[pf.length - 1][0]; };
const ringPts = (r: number, y: number, a0: number, a1: number, n = 16): V3[] => around(a0, a1, n).map((a) => [r * Math.sin(a * D), y, r * Math.cos(a * D)] as V3);
const star = (rad: number, n = 5): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? rad * 0.45 : rad; return [Math.cos(a) * r, Math.sin(a) * r] as P; });
const shield = (w: number, h: number): P[] => [[-w, -h], [w, -h], [w, h * 0.2], [0, h], [-w, h * 0.2]];
const rect = (w: number, h0: number, h1: number): P[] => [[-w, h0], [w, h0], [w, h1], [-w, h1]];
const oval2 = (rx: number, ry: number, n = 12, cy = 0): P[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * rx, cy + Math.sin(a) * ry] as P; });
const tri = (w: number, h: number): P[] => [[-w, 0], [w, 0], [w * 0.1, -h]];
const fur = (n: number) => (phi: number) => 1 + 0.04 * Math.sin(phi * D * n);

// hood-like wraps: per-view frames around the face (front / q / side / back), in H01 head units
const R1 = (r: number) => () => r;
// the hood is peaked at the back of the crown (so it never reads as a featureless blob from behind)
const HOOD = {
  front: [...arc(190, 350, R1(1.2), 20), [1.2, 0.3], [1.15, 0.78], [0.95, 0.72], [0.9, 0.1], [0.76, -0.36], [0, -0.56], [-0.76, -0.36], [-0.9, 0.1], [-0.95, 0.72], [-1.15, 0.78], [-1.2, 0.3]] as P[],
  q: [[-1.26, 0.3], [-1.3, -0.3], [-1.16, -0.92], [-0.78, -1.3], [-0.22, -1.1], ...arc(262, 350, R1(1.2), 10), [1.15, 0.3], [1.1, 0.72], [0.92, 0.68], [0.86, 0.1], [0.7, -0.36], [0.25, -0.56], [-0.2, -0.42], [-0.42, 0.0], [-0.5, 0.72], [-1.25, 0.82]] as P[],
  side: [[-1.32, 0.3], [-1.33, -0.3], [-1.2, -0.94], [-0.86, -1.34], [-0.32, -1.12], ...arc(255, 350, R1(1.2), 10), [1.0, -0.2], [0.8, -0.42], [0.36, -0.38], [0.2, 0.1], [0.16, 0.78], [-1.2, 0.86]] as P[],
  back: [[0, -1.42], [0.46, -1.2], [0.94, -0.86], [1.2, -0.32], [1.26, 0.4], [1.3, 1.0], [0.6, 1.06], [0, 1.08], [-0.6, 1.06], [-1.3, 1.0], [-1.26, 0.4], [-1.2, -0.32], [-0.94, -0.86], [-0.46, -1.2]] as P[],
};
const capeBack: P[] = [[1.2, 0.0], [1.36, 0.9], [1.05, 1.32], [-1.05, 1.32], [-1.36, 0.9], [-1.2, 0.0], [0, -0.9]];

/** bicorne plate depth: the two plates bulge apart low at the centre (around the crown) and meet at the ridge and the horn tips */
const bicV = (sg: number, u: number, y: number) => sg * (0.05 + 0.52 * (1 - (u / 1.55) ** 2) * Math.pow(1 - Math.min(1, Math.max(0, (-0.46 - y) / 0.66)), 0.8));
/** samples over one felt plate of the bicorne: from the bottom edge up to the half-moon top edge */
const BICORNE = (sg: number): V3[] => around(180, 0, 24).flatMap((a) => { const u = Math.cos(a * D) * 1.55, yt = -0.52 - Math.sin(a * D) * 0.62, yb = -0.46 - 0.02 * (u / 1.55) ** 2;
  return around(0, 1, 6).map((t) => { const y = yb + (yt - yb) * t; return [u, y, bicV(sg, u, y)] as V3; }); });
const TURBAN: Profile = [[1.02, -0.3], [1.12, -0.55], [1.1, -0.82], [0.9, -1.0], [0.5, -1.1], [0, -1.12]];

// ---------------------------------------------------------------- the hats (68)
// ---- ornate hats v2 (reference study G10-G12): same ids as the retired 2D versions
const triH = (p: number) => 0.58 * (1 - Math.abs(Math.cos(1.5 * p * D))); // brim turned up between three corners (front, back-left, back-right)
const TRICORNE_V2 = hat("tricorne", "three-corner hat", ["1700s", "pirate", "colonial", "period"], { c1: "#232a40", c2: "#e2b64a", c3: "#f2ead8" }, -0.46,
  [brimPieces({ R: (p) => 1.42 - 0.12 * (1 - Math.abs(Math.cos(1.5 * p * D))), y: (p) => -0.44 - triH(p), r0: 0.98, y0: -0.46, trim: "c2" }),
    crown([[0.98, -0.46], [0.98, -0.78], [0.86, -0.98], [0.5, -1.08], [0, -1.1]], "c1", 29.9),
    feat(0, -0.78, 0.99, oval2(0.16, 0.15, 14), "c3", { zf: 30.75 }), feat(0, -0.78, 1.0, oval2(0.1, 0.09, 12), "c2", { zf: 30.78 }),
    feat(0, -0.8, 1.01, [[-0.05, -0.02], [-0.02, -0.05], [0.02, -0.05], [0.05, -0.02], [0.02, 0.02], [-0.02, 0.02]], "c3", { zf: 30.8, ink: 0.3 }),
    loop(around(-140, -60, 10).map((a) => [0.97 * Math.sin(a * D) * 0.98, -0.96 + 0.08 * Math.cos((a + 100) * D * 2), 0.97 * Math.cos(a * D) * 0.98] as V3), "rgba(255,255,255,0.55)", { closed: false, kind: "stroke", width: 0.03, shade: false, zf: 30.1, zb: 29.2 })], ["18th-century"]);
const CROWN_PTS = 7;
const CROWN_V2 = hat("crown", "jewelled crown", ["royal", "king", "queen", "fantasy", "medieval"], { c1: "#e2b64a", c2: "#b9871f", c3: "#c0262f", c4: "#2f6db0" }, null,
  [crown([[0.8, -0.6], [0.8, -0.84], [0.79, -0.86]], "c1", 30), band(0.8, -0.6, 0.8, -0.66, "c2", 30.2),
    ...around(0, 360 - 360 / CROWN_PTS, CROWN_PTS - 1).map((a) => feat(a, -0.84, 0.8, [[-0.2, 0.02], [0.2, 0.02], [0.04, -0.3], [0, -0.32], [-0.04, -0.3]], "c1", { zf: 30.5, zb: 29.6 })),
    ...around(0, 360 - 360 / CROWN_PTS, CROWN_PTS - 1).map((a) => ball([0.8 * Math.sin(a * D), -1.17, 0.8 * Math.cos(a * D)], 0.055, "white", 0, { zf: 30.55, zb: 29.65 })),
    feat(0, -0.74, 0.81, [[0, -0.07], [0.06, 0], [0, 0.07], [-0.06, 0]], "c3", { zf: 30.6 }), feat(-40, -0.74, 0.81, oval2(0.05, 0.05, 10), "c4", { zf: 30.6 }), feat(40, -0.74, 0.81, oval2(0.05, 0.05, 10), "c4", { zf: 30.6 })]);
export const HATS2: Part[] = [TRICORNE_V2, CROWN_V2, 
  hat("bowler", "bowler", ["victorian", "1900s", "gentleman", "formal"], { c1: "#2a2428", c2: "#4a3a40" }, -0.4,
    [brimPieces({ R: 1.3, y: (p) => -0.4 - 0.08 * Math.sin(p * D) ** 2, r0: 0.98, y0: -0.4 }), crown([[0.98, -0.4], [1.0, -0.6], [0.96, -0.8], [0.84, -0.98], [0.6, -1.1], [0.3, -1.15], [0, -1.16]]), band(0.98, -0.4, 1.0, -0.54)]),
  hat("boater", "straw boater", ["1920s", "summer", "barbershop"], { c1: "#e6c98a", c2: "#2b3a66" }, -0.42,
    [brimPieces({ R: 1.5, y: -0.42, r0: 0.98, y0: -0.42 }), crown([[0.98, -0.42], [0.98, -0.78], [0.96, -0.8]]), band(0.98, -0.42, 0.98, -0.58), line3(ringPts(1.25, -0.42, -90, 90), "c1Shade", 0.025)]),
  hat("cowboy", "cowboy hat", ["western", "ranch"], { c1: "#9a6a3e", c2: "#4a3020" }, -0.42,
    [brimPieces({ R: 1.6, y: (p) => -0.42 - 0.36 * Math.sin(p * D) ** 2 + 0.05 * Math.cos(p * D) ** 2, r0: 0.96, y0: -0.42 }), crown([[0.96, -0.42], [0.98, -0.72], [0.92, -0.98], [0.6, -1.08], [0.0, -0.98]]), band(0.96, -0.42, 0.98, -0.56)]),
  hat("bucket", "bucket hat", ["modern", "fishing", "1990s"], { c1: "#7d8a5a" }, -0.4,
    [brimPieces({ R: 1.32, y: -0.22, r0: 1.0, y0: -0.4 }), crown([[1.0, -0.4], [0.95, -0.75], [0.85, -0.95], [0, -0.98]]), line3(ringPts(1.18, -0.29, -90, 90), "c1Shade", 0.025)]),
  hat("sunhat", "floppy sun hat", ["summer", "beach", "fashion"], { c1: "#f1d9a6", c2: "#d8607a" }, -0.42,
    [brimPieces({ R: (p) => 1.95 + 0.07 * Math.sin(p * D * 8), y: (p) => -0.3 + 0.05 * Math.sin(p * D * 5), r0: 0.98, y0: -0.42 }), crown([[0.98, -0.42], [0.96, -0.7], [0.7, -0.9], [0, -0.94]]), band(0.98, -0.42, 0.97, -0.56),
      feat(70, -0.5, 1.0, [[-0.05, 0], [0.3, -0.18], [0.32, 0.16], [0.05, 0.02], [-0.3, 0.18], [-0.32, -0.16]], "c2")]),
  hat("chef", "chef's toque", ["chef", "kitchen", "work"], { c1: "#f7f5f0" }, -0.42,
    [crown([[0.98, -0.42], [0.98, -0.72], [1.2, -0.95], [1.3, -1.3], [1.15, -1.62], [0.8, -1.76], [0.3, -1.8], [0, -1.8]]), band(0.98, -0.42, 0.98, -0.72, "c1"),
      ...[-50, -20, 10, 40].map((a) => line3([[0.99 * Math.sin(a * D), -0.46, 0.99 * Math.cos(a * D)], [0.99 * Math.sin(a * D), -0.7, 0.99 * Math.cos(a * D)]], "c1Shade", 0.025)),
      ...[-40, 0, 40].map((a) => line3([[1.1 * Math.sin(a * D), -0.95, 1.1 * Math.cos(a * D)], [1.25 * Math.sin(a * D), -1.35, 1.25 * Math.cos(a * D)], [0.9 * Math.sin(a * D), -1.65, 0.9 * Math.cos(a * D)]], "c1Shade", 0.025))]),
  hat("graduation", "graduation cap", ["school", "graduation", "academic"], { c1: "#23232b", c2: "#e2b64a" }, -0.44,
    [crown([[1.0, -0.42], [0.98, -0.72], [0.9, -0.76]]), loop([[0, -0.8, 1.75], [1.75, -0.8, 0], [0, -0.8, -1.75], [-1.75, -0.8, 0]], "c1", { zfix: 31.5 }),
      line3([[0, -0.82, 0], [0.9, -0.83, 0.9], [1.1, -0.45, 1.0]], "c2", 0.03, { zfix: 31.6 }), ball([0, -0.83, 0], 0.07, "c2", 0, { zfix: 31.7 }), tube([[1.1, -0.5, 1.0], [1.1, -0.2, 1.0]], 0.07, 0.11, "c2", { zfix: 31.6 })]),
  hat("peaked", "peaked uniform cap", ["police", "uniform", "pilot", "work"], { c1: "#2c3550", c2: "#1d1f26", c3: "#e2b64a" }, -0.42,
    [brimPieces({ R: 1.36, y: -0.36, r0: 1.0, y0: -0.42, span: [-72, 72] }, "c2"), crown([[1.0, -0.42], [1.03, -0.62], [1.16, -0.8], [1.12, -0.88], [0, -0.9]]), band(1.0, -0.42, 1.03, -0.6, "c2"), feat(0, -0.72, 1.08, shield(0.1, 0.12), "c3")]),
  hat("sailor", "sailor cap", ["navy", "sailor", "uniform"], { c1: "#f7f5f0" }, -0.4,
    [brimPieces({ R: 1.16, y: -0.62, r0: 1.0, y0: -0.4 }), crown([[1.0, -0.4], [0.98, -0.75], [0.9, -0.86], [0, -0.88]])]),
  hat("fez", "fez", ["traditional", "north-africa", "magician"], { c1: "#a3242f", c2: "#1d1a1c" }, -0.42,
    [crown([[0.9, -0.42], [0.72, -1.05], [0.7, -1.06]]), line3([[0, -1.08, 0], [0.5, -1.06, 0.2], [0.74, -0.7, 0.1]], "c2", 0.03), tube([[0.74, -0.72, 0.1], [0.76, -0.42, 0.1]], 0.04, 0.1, "c2")]),
  hat("kufi", "kufi cap", ["traditional", "west-africa", "cultural"], { c1: "#f2eee4", c2: "#c9a24a" }, -0.46,
    [crown([[0.98, -0.46], [0.98, -0.72], [0.94, -0.78], [0, -0.8]]), band(0.98, -0.5, 0.98, -0.62, "c2"),
      line3(around(-90, 90, 24).map((a, i) => [0.99 * Math.sin(a * D), i % 2 ? -0.52 : -0.6, 0.99 * Math.cos(a * D)] as V3), "c1", 0.02)]),
  hat("beret", "beret", ["french", "artist", "military"], { c1: "#b8283a" }, -0.5,
    [crown([[0.98, -0.5], [1.22, -0.72], [1.2, -0.84], [0.7, -0.98], [0, -1.0]]), tube([[0, -1.0, 0], [0.04, -1.1, 0]], 0.04, 0.02, "c1Shade", { zfix: 31 })]),
  hat("cloche", "cloche", ["1920s", "flapper", "fashion"], { c1: "#6b4f7a", c2: "#2e2232", c3: "#e8a0b8" }, -0.25,
    [brimPieces({ R: 1.2, y: -0.14, r0: 1.04, y0: -0.25 }), crown([[1.04, -0.25], [1.05, -0.5], [0.98, -0.78], [0.75, -0.98], [0.4, -1.06], [0, -1.08]]), band(1.04, -0.28, 1.05, -0.42, "c2"),
      feat(50, -0.36, 1.07, oval2(0.14, 0.12, 10), "c3"), feat(50, -0.36, 1.08, oval2(0.05, 0.05, 8), "c2", { zf: 30.85 })]),
  hat("pillbox", "pillbox hat", ["1960s", "fashion", "formal"], { c1: "#2f6db0" }, null,
    [crown([[0.62, -0.78], [0.62, -1.0], [0.6, -1.02]])]),
  hat("turban", "wrapped turban", ["traditional", "cultural", "south-asia"], { c1: "#e9a23b" }, -0.3,
    [crown(TURBAN),
      ...[0, 1, 2].map((k) => line3(around(-88, 88, 12).map((a) => { const y = -0.38 - 0.18 * k - 0.2 * ((a + 88) / 176); return [rAt(TURBAN, y) * 1.01 * Math.sin(a * D), y, rAt(TURBAN, y) * 1.01 * Math.cos(a * D)] as V3; }), "c1Shade", 0.03)),
      feat(0, -0.62, 1.12, [[0, -0.12], [0.08, 0], [0, 0.1], [-0.08, 0]], "c1Shade")]),
  hat("party", "party hat", ["party", "kid", "birthday"], { c1: "#3fa7d6", c2: "#f2d24b" }, null,
    [crown([[0.55, -0.72], [0.02, -1.62], [0, -1.64]]),
      ...[0, 1, 2].map((k) => feat(0, -0.92 - k * 0.24, 0.42 - k * 0.12, oval2(0.07 - k * 0.012, 0.06, 8), "c2")),
      ball([0, -1.68, 0], 0.16, "c2", 6, { zfix: 31 }), line3([[-0.5, -0.74, 0.2], [-0.9, -0.1, 0.4], [-0.6, 0.6, 0.5]], "c1Shade", 0.015)]),
  hat("jester", "jester hat", ["jester", "medieval", "comedy", "circus"], { c1: "#7a2f8c", c2: "#e2b64a", c3: "#2f8a4c" }, -0.36,
    [crown([[1.02, -0.36], [1.02, -0.62], [0.8, -0.92], [0.3, -1.02], [0, -1.04]]), band(1.02, -0.36, 1.02, -0.5, "c2"),
      tube([[-0.5, -0.9, 0], [-1.1, -1.25, 0], [-1.55, -1.05, 0], [-1.7, -0.6, 0]], 0.3, 0.05, "c1", { zfix: 29.8 }), tube([[0.5, -0.9, 0], [1.1, -1.25, 0], [1.55, -1.05, 0], [1.7, -0.6, 0]], 0.3, 0.05, "c3", { zfix: 29.8 }),
      tube([[0, -0.95, -0.3], [0, -1.45, -0.6], [0, -1.55, -1.0], [0, -1.25, -1.35]], 0.28, 0.05, "c3"),
      ball([-1.7, -0.55, 0], 0.11, "c2", 0, { zfix: 29.9 }), ball([1.7, -0.55, 0], 0.11, "c2", 0, { zfix: 29.9 }), ball([0, -1.2, -1.38], 0.11, "c2")]),
  hat("viking", "horned helmet", ["viking", "fantasy", "medieval"], { c1: "#9aa3ad", c2: "#6a5240", c3: "#efe6d0" }, -0.38,
    [crown([[1.02, -0.38], [1.02, -0.6], [0.86, -0.9], [0.5, -1.06], [0, -1.1]]), band(1.02, -0.38, 1.02, -0.5, "c2"),
      ...[-60, -30, 0, 30, 60].map((a) => feat(a, -0.44, 1.03, oval2(0.035, 0.035, 6), "c1Shade", { zf: 30.5 })),
      tube([[-0.95, -0.62, 0], [-1.3, -0.78, 0.05], [-1.55, -1.08, 0.1], [-1.56, -1.4, 0.1]], 0.13, 0.015, "c3", { zfix: 29.8 }), tube([[0.95, -0.62, 0], [1.3, -0.78, 0.05], [1.55, -1.08, 0.1], [1.56, -1.4, 0.1]], 0.13, 0.015, "c3", { zfix: 29.8 })]),
  hat("knight", "great helm", ["knight", "medieval", "armour"], { c1: "#a9b0ba", c2: "#2a2630" }, 1.2,
    [crown([[1.08, 0.95], [1.12, 0.5], [1.12, -0.4], [1.0, -0.8], [0.6, -1.0], [0, -1.04]], "c1", 35), loop([...ringPts(1.13, -0.14, -42, 42, 10), ...ringPts(1.13, -0.06, 42, -42, 10)], "c2", { zf: 35.5, zb: 34 }),
      ...[-0.25, -0.1, 0.1, 0.25].map((s) => feat(0, 0.35, 1.13, oval2(0.035, 0.035, 6).map(([x, y]) => [x + s, y] as P), "c2", { zf: 35.5, zb: 34 })), line3([[0, -1.0, 1.0], [0, 0.9, 1.12]], "c1Shade", 0.03, { zf: 35.4, zb: 34 })]),
  hat("roman", "crested helmet", ["roman", "ancient", "soldier"], { c1: "#c9a24a", c2: "#b8283a" }, -0.3,
    [crown([[1.02, -0.3], [1.02, -0.6], [0.85, -0.92], [0.45, -1.06], [0, -1.08]]), feat(-80, -0.3, 1.0, [[-0.22, 0], [0.22, 0], [0.18, 0.6], [-0.1, 0.65]], "c1", { zf: 30.9, zb: 29.2 }), feat(80, -0.3, 1.0, [[-0.22, 0], [0.22, 0], [0.1, 0.65], [-0.18, 0.6]], "c1", { zf: 30.9, zb: 29.2 }),
      tube([[0, -1.05, 0.75], [0, -1.32, 0.45], [0, -1.4, 0], [0, -1.32, -0.45], [0, -1.05, -0.8]], 0.14, 0.12, "c2", { zfix: 29.9 })]),
  hat("space", "space helmet", ["space", "sci-fi", "astronaut"], { c1: "#f2f0ea", c2: "#c9ccd4" }, null,
    [crown(sphere(1.3, -0.05, 0.92), "rgba(200,228,255,0.28)", 36, { shade: false }), band(1.02, 0.88, 1.0, 1.04, "c1", 36.2), line3([[-0.75, -0.6, 0.9], [-0.95, -0.15, 0.85]], "rgba(255,255,255,0.8)", 0.05, { zfix: 36.3 })]),
  hat("firefighter", "firefighter helmet", ["firefighter", "rescue", "work"], { c1: "#c0392b", c2: "#e2b64a" }, -0.4,
    [brimPieces({ R: (p) => 1.2 + 0.45 * Math.max(0, -Math.cos(p * D)), y: (p) => -0.4 + 0.12 * (1 - Math.cos(p * D)) / 2, r0: 1.0, y0: -0.4 }), crown([[1.0, -0.4], [1.0, -0.62], [0.82, -0.95], [0.4, -1.08], [0, -1.1]]),
      feat(0, -0.78, 1.0, shield(0.18, 0.2), "c2"), line3([[0, -1.04, 0.5], [0, -1.12, 0], [0, -1.04, -0.5]], "c1Shade", 0.05, { zfix: 30.4 })]),
  hat("pith", "pith helmet", ["explorer", "safari", "colonial"], { c1: "#e8dcc0", c2: "#6a5240" }, -0.4,
    [brimPieces({ R: 1.42, y: -0.26, r0: 1.02, y0: -0.4 }), crown([[1.02, -0.4], [1.02, -0.66], [0.86, -0.96], [0.45, -1.1], [0, -1.12]]), band(1.02, -0.42, 1.02, -0.54, "c2"), ball([0, -1.14, 0], 0.07, "c1", 0, { zfix: 30.5 })]),
  hat("bike", "bike helmet", ["sport", "cycling", "modern", "kid"], { c1: "#2bb3a3", c2: "#1d1f26" }, -0.3,
    [crown([[1.02, -0.3], [1.08, -0.62], [0.92, -0.98], [0.5, -1.12], [0, -1.14]]), ...[-40, 0, 40].map((a) => feat(a, -0.9, 0.95, [[-0.06, 0], [0.06, 0], [0.04, 0.24], [-0.04, 0.24]], "c2")),
      line3([[-0.98, -0.3, 0.1], [-0.82, 0.3, 0.2], [-0.55, 0.78, 0.3]], "c2", 0.03), line3([[0.98, -0.3, 0.1], [0.82, 0.3, 0.2], [0.55, 0.78, 0.3]], "c2", 0.03)]),
  hat("nurse", "nurse cap", ["nurse", "medical", "1950s"], { c1: "#f7f5f0", c2: "#5b8fd1" }, null,
    [crown([[0.78, -0.6], [0.84, -0.86], [0.8, -0.9]]), band(0.8, -0.64, 0.82, -0.72, "c2")]),
  hat("headband", "sweatband", ["sport", "1980s", "fitness"], { c1: "#d63a3a", c2: "#f7f5f0" }, null,
    [band(1.03, -0.3, 1.03, -0.5, "c1", 30.5), band(1.031, -0.37, 1.031, -0.43, "c2", 30.6, { ink: 0 })]),
  hat("tiara", "tiara", ["royal", "princess", "wedding"], { c1: "#e2b64a", c2: "#5ac8e0" }, null,
    [loop([...ringPts(0.92, -0.6, -62, 62, 12), ...around(62, -62, 24).map((a) => { const k = Math.abs(a) / 62, spike = Math.max(0, Math.cos(a * D * 6)) ** 3; return [0.9 * Math.sin(a * D), -0.66 - 0.1 * (1 - k) - 0.16 * spike * (1 - k), 0.9 * Math.cos(a * D)] as V3; })], "metal", { zf: 30.9 }), feat(0, -0.76, 0.91, oval2(0.06, 0.07, 10), "c2", { zf: 31 })]),
  hat("circlet", "jewelled circlet", ["fantasy", "elf", "royal"], { c1: "#c9ccd4", c2: "#3fbf7f" }, null,
    [band(1.03, -0.38, 1.03, -0.44, "c1", 30.5), feat(0, -0.36, 1.05, [[0, -0.1], [0.07, 0], [0, 0.12], [-0.07, 0]], "c2", { zf: 30.7 })]),
  hat("laurel", "laurel wreath", ["roman", "ancient", "champion"], { c1: "#6f9a3a", c2: "#e2b64a" }, null,
    [band(1.02, -0.44, 1.02, -0.47, "c1Shade", 30.4), ...around(-80, 80, 8).flatMap((a) => [feat(a, -0.46, 1.03, oval2(0.07, 0.13, 8).map(([x, y]) => [x + 0.04, y - 0.06] as P), "c1", { zf: 30.6, lean: 0.2 }), feat(a + 8, -0.44, 1.03, oval2(0.07, 0.12, 8).map(([x, y]) => [x, y + 0.08] as P), "c1", { zf: 30.55 })])]),
  hat("flowercrown", "flower crown", ["festival", "spring", "fantasy"], { c1: "#e86b8a", c2: "#f2d24b", c3: "#8fb3e8" }, null,
    [band(1.02, -0.46, 1.02, -0.5, "c1Shade", 30.4), ...around(-75, 75, 6).map((a, i) => feat(a, -0.48, 1.04, oval2(0.11, 0.1, 10), ["c1", "c2", "c3"][i % 3], { zf: 30.6 })), ...around(-75, 75, 6).map((a) => feat(a, -0.48, 1.05, oval2(0.035, 0.035, 6), "white", { zf: 30.65 }))]),
  hat("halo", "halo", ["angel", "fantasy", "costume"], { c1: "#f2d24b" }, null,
    [loop(ringPts(0.75, -1.25, 0, 360, 30), "c1", { closed: true, kind: "stroke", width: 0.09, shade: false, zfix: 31.5 })]),
  hat("catears", "cat-ear headband", ["costume", "kid", "party"], { c1: "#2e2a33", c2: "#f2a7b8" }, null,
    [band(0.92, -0.62, 0.92, -0.66, "c1", 30.4), feat(-42, -0.66, 0.88, tri(0.2, 0.42), "c1", { zf: 30.7, zb: 30.7 }), feat(42, -0.66, 0.88, tri(0.2, 0.42), "c1", { zf: 30.7, zb: 30.7 }),
      feat(-42, -0.68, 0.89, tri(0.1, 0.26), "c2", { zf: 30.75, zb: 30.75 }), feat(42, -0.68, 0.89, tri(0.1, 0.26), "c2", { zf: 30.75, zb: 30.75 })]),
  hat("bunnyears", "bunny-ear headband", ["costume", "spring", "party"], { c1: "#f4f0ea", c2: "#f2a7b8" }, null,
    [band(0.92, -0.62, 0.92, -0.66, "c1", 30.4), feat(-25, -0.66, 0.88, oval2(0.14, 0.42, 12, -0.4), "c1", { zf: 30.7, zb: 30.7 }), feat(25, -0.66, 0.88, oval2(0.14, 0.42, 12, -0.4), "c1", { zf: 30.7, zb: 30.7 }),
      feat(-25, -0.7, 0.89, oval2(0.06, 0.3, 10, -0.36), "c2", { zf: 30.75, zb: 30.75 }), feat(25, -0.7, 0.89, oval2(0.06, 0.3, 10, -0.36), "c2", { zf: 30.75, zb: 30.75 })]),
  hat("antlers", "reindeer antlers", ["costume", "festive", "winter"], { c1: "#8a5a34", c2: "#2e2a33" }, null,
    [band(0.92, -0.62, 0.92, -0.66, "c2", 30.4), ...[-1, 1].flatMap((sg) => [tube([[sg * 0.55, -0.76, 0], [sg * 0.75, -1.1, 0], [sg * 1.0, -1.45, 0]], 0.07, 0.03, "c1", { zfix: 30.7 }),
      tube([[sg * 0.72, -1.05, 0], [sg * 1.05, -1.15, 0], [sg * 1.2, -1.32, 0]], 0.05, 0.02, "c1", { zfix: 30.7 }), tube([[sg * 0.88, -1.3, 0], [sg * 0.82, -1.55, 0]], 0.045, 0.02, "c1", { zfix: 30.7 })])]),
  hat("devilhorns", "devil horns", ["costume", "halloween", "villain"], { c1: "#c0262f", c2: "#2e2a33" }, null,
    [band(0.92, -0.62, 0.92, -0.66, "c2", 30.4), tube([[-0.5, -0.74, 0.1], [-0.6, -0.98, 0.12], [-0.52, -1.16, 0.12]], 0.1, 0.01, "c1", { zfix: 30.7 }), tube([[0.5, -0.74, 0.1], [0.6, -0.98, 0.12], [0.52, -1.16, 0.12]], 0.1, 0.01, "c1", { zfix: 30.7 })]),
  hat("earmuffs", "earmuffs", ["winter", "kid", "cozy"], { c1: "#e86b8a", c2: "#c9ccd4" }, null,
    [line3(around(-90, 90, 14).map((a) => [Math.sin(a * D) * 1.04, -0.05 - Math.cos(a * D) * 0.9, 0] as V3), "c2", 0.05, { zfix: 30.4 }), ball([-1.04, 0.0, 0], 0.24, "c1", 7, { zf: 31, zb: 29.2 }), ball([1.04, 0.0, 0], 0.24, "c1", 7, { zf: 31, zb: 29.2 })]),
  hat("hood", "cloak hood", ["medieval", "fantasy", "mystery", "winter"], { c1: "#5b4a70", c2: "#3a2f48" }, 1.0,
    [views(HOOD, "c1", 30), views({ front: capeBack, q: capeBack.map(([x, y]) => [x * 0.95 - 0.08, y] as P), side: [[0.1, 0.0], [0.2, 0.9], [-0.2, 1.32], [-1.3, 1.3], [-1.5, 0.6], [-1.6, -0.3], [-1.2, -0.6], [0, -0.9]],
        back: null }, "c1", { front: -6, q: -6, side: -6, back: 21 }),
      // construction details: the centre seam running over the crown to the peak, soft folds, a lining edge around the face
      views({ front: [[-0.86, 0.6], [-0.92, 0.05], [-0.74, -0.42], [0, -0.64], [0.74, -0.42], [0.92, 0.05], [0.86, 0.6]], q: [[-0.44, 0.6], [-0.48, 0.0], [-0.24, -0.48], [0.25, -0.64], [0.72, -0.44], [0.9, 0.05], [0.88, 0.6]],
        side: [[0.24, 0.7], [0.28, 0.1], [0.4, -0.46], [0.82, -0.5], [1.04, -0.24]], back: null }, "c2", 30.4, { closed: false, kind: "stroke", width: 0.07, shade: false }),
      views({ front: null, q: [[-0.78, -1.26], [-1.12, -0.7], [-1.22, 0.1]], side: [[-0.84, -1.24], [-0.3, -1.03], [0.4, -0.86]], back: [[0, -1.36], [0, -0.3], [0.02, 0.98]] }, "c1Shade", 30.5, { closed: false, kind: "stroke", width: 0.035, shade: false }),
      views({ front: null, q: [[-1.0, 0.0], [-1.06, 0.5], [-1.0, 0.8]], side: [[-1.0, -0.4], [-1.1, 0.2], [-1.05, 0.8]], back: [[-0.62, -0.7], [-0.78, 0.1], [-0.74, 0.96]] }, "c1Shade", 30.5, { closed: false, kind: "stroke", width: 0.03, shade: false }),
      views({ front: null, q: null, side: null, back: [[0.62, -0.7], [0.78, 0.1], [0.74, 0.96]] }, "c1Shade", 30.5, { closed: false, kind: "stroke", width: 0.03, shade: false }),
    ]),
  hat("hijab", "hijab", ["cultural", "modest", "modern"], { c1: "#5a7f6c" }, 1.0,
    [views({ front: [...arc(192, 348, R1(1.1), 16), [1.1, 0.1], [1.0, 0.5], [0.86, 0.5], [0.84, 0.0], [0.7, -0.4], [0, -0.56], [-0.7, -0.4], [-0.84, 0.0], [-0.86, 0.5], [-1.0, 0.5], [-1.1, 0.1]],
        q: [...arc(195, 348, R1(1.1), 16), [1.06, 0.1], [0.96, 0.48], [0.84, 0.48], [0.8, 0.0], [0.66, -0.4], [0.25, -0.56], [-0.2, -0.42], [-0.38, 0.0], [-0.45, 0.6], [-1.15, 0.6], [-1.15, 0.1]],
        side: [...arc(165, 348, R1(1.1), 16), [0.92, -0.3], [0.7, -0.42], [0.34, -0.36], [0.18, 0.1], [0.16, 0.62], [-1.12, 0.62], [-1.16, 0.1]], back: [...arc(190, 350, R1(1.1), 16), [1.1, 0.4], [1.1, 0.7], [-1.1, 0.7], [-1.1, 0.4]] }, "c1", 30),
      views({ front: [[1.1, 0.0], [1.3, 0.8], [1.15, 1.4], [0, 1.5], [-1.15, 1.4], [-1.3, 0.8], [-1.1, 0.0], [0, -0.9]], q: [[1.05, 0.0], [1.25, 0.8], [1.05, 1.4], [-0.2, 1.5], [-1.3, 1.3], [-1.35, 0.6], [-1.15, 0.0], [0, -0.9]],
        side: [[0.7, 0.4], [0.9, 0.95], [0.7, 1.45], [-0.6, 1.45], [-1.25, 1.0], [-1.25, 0.2], [0, -0.6]], back: [[1.1, 0.4], [1.3, 1.0], [1.1, 1.45], [-1.1, 1.45], [-1.3, 1.0], [-1.1, 0.4]] }, "c1", { front: -6, q: -6, side: -6, back: 22 }),
      views({ front: [[0.95, 0.55], [1.05, 0.95], [0.95, 1.3]], q: [[0.9, 0.55], [1.0, 0.95], [0.9, 1.3]], side: [[-0.5, 0.7], [-0.7, 1.0], [-0.8, 1.3]], back: null }, "c1Shade", 30.2, { closed: false, kind: "stroke", width: 0.03, shade: false })]),
  hat("trapper", "trapper hat", ["winter", "arctic", "russia"], { c1: "#6b4a3a", c2: "#d9c8b0" }, -0.35,
    [crown([[1.05, -0.35], [1.05, -0.62], [0.9, -0.92], [0.5, -1.04], [0, -1.06]]), brimPieces({ R: (p) => 1.14 * fur(9)(p), y: -0.62, r0: 1.05, y0: -0.35, span: [-62, 62] }, "c2"),
      feat(-76, -0.38, 1.07, [[-0.28, 0], [0.28, 0], [0.26, 0.62], [0, 0.75], [-0.26, 0.62]], "c2", { zb: 29.2 }), feat(76, -0.38, 1.07, [[-0.28, 0], [0.28, 0], [0.26, 0.62], [0, 0.75], [-0.26, 0.62]], "c2", { zb: 29.2 })]),
  hat("visor", "sun visor", ["sport", "tennis", "summer"], { c1: "#f7f5f0", c2: "#3fa7d6" }, null,
    [band(1.03, -0.36, 1.03, -0.52, "c1", 30.5), brimPieces({ R: 1.45, y: -0.32, r0: 1.03, y0: -0.36, span: [-70, 70] }, "c2")]),
  hat("bicorne", "bicorne", ["napoleonic", "18th-century", "military", "admiral"], { c1: "#1f1c24", c2: "#e2b64a", c3: "#c0262f" }, -0.48,
    [crown([[0.9, -0.46], [0.86, -0.7], [0.5, -0.8], [0, -0.82]]), ...[-1, 1].map((sg) => surf(BICORNE(sg), "c1", sg < 0 ? { zf: 29.7, zb: 29.7 } : { zf: 30.8, zb: 29.3 })),
      line3(around(170, 10, 14).map((a) => { const u = Math.cos(a * D) * 1.5, y = -0.54 - Math.sin(a * D) * 0.56; return [u, y, bicV(1, u, y) + 0.01] as V3; }), "c2", 0.035, { zf: 30.85, zb: 29.25 }),
      loop(oval2(0.13, 0.13, 12).map(([x, y]) => [x + 0.55, y - 0.82, bicV(1, 0.55, -0.82) + 0.02] as V3), "c3", { zf: 30.9, zb: 29.2 })]),
  hat("shako", "shako", ["military", "napoleonic", "band", "parade"], { c1: "#1f2a44", c2: "#e2b64a", c3: "#c0262f" }, -0.42,
    [brimPieces({ R: 1.26, y: -0.38, r0: 0.92, y0: -0.42, span: [-70, 70] }, "dark"), crown([[0.92, -0.42], [1.0, -1.22], [0.98, -1.26]]), band(0.99, -1.12, 1.0, -1.22, "c2"),
      feat(0, -0.84, 0.96, shield(0.16, 0.18), "c2"), tube([[0, -1.24, 0.82], [0, -1.55, 0.86], [0, -1.7, 0.86]], 0.08, 0.13, "c3", { zfix: 31 })]),
  hat("bearskin", "bearskin", ["guard", "parade", "military"], { c1: "#1a1618", c2: "#e2b64a" }, -0.42,
    [crown([[0.98, -0.42], [1.12, -0.9], [1.14, -1.5], [0.92, -1.86], [0.5, -1.98], [0, -2.0]]), ...[-30, 10, 45].map((a) => line3([[1.1 * Math.sin(a * D), -0.7, 1.1 * Math.cos(a * D)], [1.14 * Math.sin(a * D), -1.4, 1.14 * Math.cos(a * D)]], "c1Shade", 0.03)),
      line3([[-0.98, -0.42, 0.1], [-0.6, 0.6, 0.4], [0, 0.82, 0.5], [0.6, 0.6, 0.4], [0.98, -0.42, 0.1]], "c2", 0.03, { zfix: 30.9 })]),
  hat("witch", "witch hat", ["halloween", "witch", "fantasy"], { c1: "#2e2a36", c2: "#7a3fa0", c3: "#e2b64a" }, -0.46,
    [brimPieces({ R: (p) => 1.72 + 0.06 * Math.sin(p * D * 6), y: (p) => -0.46 + 0.05 * Math.sin(p * D * 4), r0: 0.9, y0: -0.46 }), crown([[0.9, -0.46], [0.62, -0.92], [0.36, -1.35], [0.12, -1.66], [0.06, -1.7]]),
      tube([[0.04, -1.68, 0], [0.3, -1.92, -0.05], [0.65, -1.95, -0.1]], 0.1, 0.01, "c1", { zfix: 30.1 }), band(0.9, -0.48, 0.84, -0.62, "c2"), feat(0, -0.55, 0.88, [[-0.1, -0.07], [0.1, -0.07], [0.1, 0.07], [-0.1, 0.07]], "c3")]),
  hat("propeller", "propeller beanie", ["kid", "comedy", "nerd"], { c1: "#d63a3a", c2: "#f2d24b", c3: "#2f6db0" }, -0.38,
    [crown([[1.02, -0.38], [1.0, -0.7], [0.7, -0.98], [0, -1.06]]), brimPieces({ R: 1.22, y: -0.34, r0: 1.02, y0: -0.38, span: [-50, 50] }, "c3"),
      ...[-60, 0, 60].map((a) => line3([[1.0 * Math.sin(a * D), -0.42, 1.0 * Math.cos(a * D)], [0.75 * Math.sin(a * D), -0.95, 0.75 * Math.cos(a * D)], [0, -1.06, 0]], "c1Shade", 0.025)),
      line3([[0, -1.06, 0], [0, -1.26, 0]], "dark", 0.035, { zfix: 31 }), loop([[-0.62, -1.27, -0.04], [0, -1.24, 0.08], [0.62, -1.27, 0.04], [0, -1.3, -0.08]], "c2", { zfix: 31.1 }), ball([0, -1.27, 0], 0.05, "c3", 0, { zfix: 31.2 })]),
  hat("deerstalker", "deerstalker", ["detective", "victorian", "hunting"], { c1: "#a88a5c", c2: "#6a5240" }, -0.4,
    [brimPieces({ R: 1.28, y: -0.32, r0: 1.0, y0: -0.4, span: [-55, 55] }), brimPieces({ R: 1.25, y: -0.32, r0: 1.0, y0: -0.4, span: [125, 235] }), crown([[1.0, -0.4], [1.0, -0.7], [0.85, -0.95], [0.45, -1.06], [0, -1.08]]),
      ...[-70, -30, 10, 50].map((a) => line3([[1.0 * Math.sin(a * D), -0.42, 1.0 * Math.cos(a * D)], [0.6 * Math.sin(a * D), -1.0, 0.6 * Math.cos(a * D)]], "c2", 0.02)),
      feat(-80, -0.86, 0.9, rect(0.22, -0.08, 0.08), "c1", { lean: -0.3, zb: 29.2 }), feat(80, -0.86, 0.9, rect(0.22, -0.08, 0.08), "c1", { lean: -0.3, zb: 29.2 }), ball([0, -1.1, 0], 0.08, "c2", 0, { zfix: 30.5 })]),
  hat("conical", "conical straw hat", ["farmer", "rain", "east-asia", "traditional"], { c1: "#e2c98d", c2: "#8a6a3c" }, -0.46,
    [crown([[1.9, -0.46], [1.3, -0.72], [0.6, -1.02], [0.04, -1.28], [0, -1.29]]), ...[-50, -20, 10, 40].map((a) => line3([[1.85 * Math.sin(a * D), -0.48, 1.85 * Math.cos(a * D)], [0.1 * Math.sin(a * D), -1.26, 0.1 * Math.cos(a * D)]], "c1Shade", 0.02, { zfix: 30.2 })),
      line3([[-0.95, -0.46, 0.2], [-0.6, 0.6, 0.4], [0, 0.82, 0.5], [0.6, 0.6, 0.4], [0.95, -0.46, 0.2]], "c2", 0.025, { zfix: 30.9 })]),
  hat("hennin", "hennin with veil", ["medieval", "princess", "fairy-tale"], { c1: "#d86aa3", c2: "#e2b64a" }, -0.55,
    [loop([[0.08, -2.05, -0.05], [0.7, -1.0, -0.8], [0.9, 0.6, -1.1], [0, 0.8, -1.2], [-0.9, 0.6, -1.1], [-0.7, -1.0, -0.8], [-0.08, -2.05, -0.05]], "rgba(255,250,245,0.5)", { shade: false, zf: 22, zb: -6 }),
      crown([[0.72, -0.55], [0.32, -1.3], [0, -2.1]]), band(0.72, -0.55, 0.66, -0.68, "c2")]),
  hat("headscarf", "tied headscarf", ["farmer", "grandma", "folk", "cleaning"], { c1: "#c0392b", c2: "#f7f5f0" }, 0.2,
    [views({ front: [...arc(190, 350, R1(1.1), 16), [1.08, 0.2], [0.95, 0.6], [0.55, 0.9], [0.3, 0.98], [0.5, 0.72], [0.82, 0.3], [0.84, 0.0], [0.7, -0.38], [0, -0.5], [-0.7, -0.38], [-0.84, 0.0], [-0.82, 0.3], [-0.5, 0.72], [-0.3, 0.98], [-0.55, 0.9], [-0.95, 0.6], [-1.08, 0.2]],
        q: [...arc(195, 350, R1(1.1), 16), [1.04, 0.2], [0.9, 0.6], [0.6, 0.88], [0.45, 0.96], [0.6, 0.72], [0.82, 0.3], [0.8, 0.0], [0.66, -0.38], [0.25, -0.5], [-0.2, -0.4], [-0.4, 0.0], [-0.42, 0.4], [-0.75, 0.5], [-1.12, 0.3]],
        side: [...arc(165, 350, R1(1.1), 16), [0.92, -0.3], [0.7, -0.42], [0.34, -0.36], [0.18, 0.1], [0.3, 0.6], [0.6, 0.9], [0.3, 0.86], [-0.3, 0.4], [-1.0, 0.36], [-1.12, 0.1]],
        back: [...arc(190, 350, R1(1.1), 16), [1.08, 0.2], [0.3, 0.5], [0, 0.85], [-0.3, 0.5], [-1.08, 0.2]] }, "c1", 30),
      views({ front: [[0.18, 0.92], [0.42, 0.88], [0.5, 1.04], [0.2, 1.06]], q: [[0.4, 0.92], [0.62, 0.88], [0.7, 1.04], [0.42, 1.06]], side: [[0.5, 0.86], [0.75, 0.84], [0.8, 1.0], [0.52, 1.02]], back: null }, "c1", 30.5),
      ...[[-0.5, -0.8], [0.1, -0.9], [0.55, -0.7], [-0.2, -0.62], [0.35, -0.5]].map(([x, y]) => views({ front: oval2(0.05, 0.05, 8).map(([a, b]) => [a + x, b + y] as P), q: oval2(0.045, 0.05, 8).map(([a, b]) => [a + x * 0.9 + 0.08, b + y] as P), side: oval2(0.04, 0.05, 8).map(([a, b]) => [a + x * 0.6 - 0.1, b + y] as P), back: oval2(0.05, 0.05, 8).map(([a, b]) => [a - x, b + y] as P) }, "c2", 30.3, { shade: false, ink: 0 }))]),
  hat("hairbow", "big hair bow", ["kid", "fashion", "cute"], { c1: "#e0498b", c2: "#b8306a" }, null,
    [feat(-35, -0.76, 0.86, [[0, 0], [-0.42, -0.24], [-0.48, 0.02], [-0.4, 0.24]], "c1", { lean: 0.3 }), feat(-35, -0.76, 0.86, [[0, 0], [0.42, -0.24], [0.48, 0.02], [0.4, 0.24]], "c1", { lean: 0.3 }), feat(-35, -0.76, 0.87, oval2(0.09, 0.1, 10), "c2", { zf: 30.85 })]),
  hat("nightcap", "nightcap", ["sleep", "home", "comedy", "victorian"], { c1: "#5a7fc4", c2: "#f7f5f0" }, -0.4,
    [crown([[1.02, -0.4], [0.9, -0.8], [0.5, -1.05], [0, -1.1]]), tube([[0, -1.04, 0], [0.42, -1.32, -0.32], [0.88, -1.18, -0.68], [1.06, -0.62, -0.86]], 0.42, 0.06, "c1", { zf: 30.1, zb: 29.4 }), band(1.04, -0.36, 1.04, -0.52, "c2", 30.4),
      ball([1.07, -0.52, -0.87], 0.16, "c2", 6, { zf: 30.2, zb: 29.5 })]),
  hat("diving", "diving helmet", ["diver", "steampunk", "sea"], { c1: "#c9913a", c2: "#9a6a28", c3: "rgba(190,225,240,0.45)" }, 1.2,
    [crown(sphere(1.3, -0.1, 0.92), "c1", 35), feat(0, -0.1, 1.3, oval2(0.55, 0.5, 18), "c2", { zf: 35.3, zb: 34 }), feat(0, -0.1, 1.31, oval2(0.45, 0.4, 18), "c3", { zf: 35.4, zb: 34, shade: false }),
      feat(-90, -0.1, 1.29, oval2(0.25, 0.25, 12), "c3", { zf: 35.4, zb: 34, shade: false }), feat(90, -0.1, 1.29, oval2(0.25, 0.25, 12), "c3", { zf: 35.4, zb: 34, shade: false }), band(1.06, 0.88, 1.1, 1.06, "c2", 35.2)]),
  hat("motorcycle", "full-face motorcycle helmet", ["biker", "racing", "modern"], { c1: "#d63a3a", c2: "#2a2f3a" }, 1.2,
    [crown([[1.0, 0.78], [1.12, 0.3], [1.14, -0.3], [1.0, -0.8], [0.6, -1.04], [0, -1.08]], "c1", 35),
      loop([...ringPts(1.15, -0.4, -72, 72, 14), ...ringPts(1.13, 0.12, 72, -72, 14)], "c2", { zf: 35.3, zb: 34 }),
      line3([[-0.6, -0.36, 0.95], [-0.2, -0.38, 1.12]], "rgba(255,255,255,0.7)", 0.04, { zf: 35.4, zb: 34 })]),
  hat("feathercap", "feathered cap", ["medieval", "archer", "adventurer"], { c1: "#3f7a3a", c2: "#c0392b" }, -0.4,
    [brimPieces({ R: 1.3, y: -0.4, r0: 0.98, y0: -0.4, span: [-40, 40] }), brimPieces({ R: 1.1, y: -0.62, r0: 0.98, y0: -0.4, span: [100, 260] }), crown([[0.98, -0.4], [0.9, -0.8], [0.4, -1.12], [0, -1.16]]),
      tube([[0.8, -0.62, -0.3], [1.0, -1.0, -0.45], [1.15, -1.45, -0.6]], 0.11, 0.02, "c2", { zfix: 30.7 }), line3([[0.8, -0.62, -0.3], [1.0, -1.0, -0.45], [1.15, -1.45, -0.6]], "c2Shade", 0.02, { zfix: 30.8 })]),
  hat("cavalier", "plumed cavalier hat", ["17th-century", "musketeer", "pirate"], { c1: "#3b2a4a", c2: "#f7f5f0", c3: "#c0262f" }, -0.45,
    [brimPieces({ R: 1.7, y: (p) => -0.45 - 0.95 * Math.max(0, Math.sin(p * D)) ** 4, r0: 0.95, y0: -0.45 }), crown([[0.95, -0.45], [0.98, -0.85], [0.7, -1.02], [0, -1.05]]),
      tube([[0.95, -0.82, 0.12], [0.55, -1.25, 0.1], [-0.2, -1.42, 0.02], [-0.85, -1.22, -0.08], [-1.15, -0.85, -0.12]], 0.1, 0.16, "c2", { zfix: 30.95, wave: 0.55, waves: 7 }),
      line3([[0.95, -0.82, 0.12], [0.55, -1.25, 0.1], [-0.2, -1.42, 0.02], [-0.85, -1.22, -0.08], [-1.1, -0.9, -0.12]], "c2Shade", 0.025, { zfix: 31 }),
      tube([[0.9, -0.8, 0.0], [0.6, -1.12, -0.25], [0.1, -1.25, -0.55], [-0.35, -1.05, -0.8]], 0.07, 0.11, "c3", { zfix: 30.9, wave: 0.5, waves: 5 })]),
  hat("antenna", "antenna headband", ["costume", "alien", "kid"], { c1: "#6fd36a", c2: "#2e2a33" }, null,
    [band(0.92, -0.62, 0.92, -0.66, "c2", 30.4), tube([[-0.36, -0.74, 0], [-0.5, -1.15, 0], [-0.62, -1.42, 0]], 0.03, 0.025, "c2", { zfix: 30.6 }), tube([[0.36, -0.74, 0], [0.5, -1.15, 0], [0.62, -1.42, 0]], 0.03, 0.025, "c2", { zfix: 30.6 }),
      ball([-0.62, -1.5, 0], 0.13, "c1", 0, { zfix: 30.7 }), ball([0.62, -1.5, 0], 0.13, "c1", 0, { zfix: 30.7 })]),
  hat("unicorn", "unicorn horn headband", ["costume", "fantasy", "kid"], { c1: "#f7f5f0", c2: "#e2b64a", c3: "#f2a7b8" }, null,
    [band(0.92, -0.6, 0.92, -0.64, "c3", 30.4), tube([[0, -0.72, 0.55], [0, -1.12, 0.72], [0, -1.55, 0.9]], 0.15, 0.005, "c2", { zfix: 30.9 }),
      line3([[0.12, -0.8, 0.6], [-0.1, -0.95, 0.65], [0.08, -1.12, 0.73], [-0.06, -1.28, 0.8], [0.03, -1.42, 0.86]], "c2Shade", 0.02, { zfix: 31 }),
      feat(-55, -0.64, 0.88, tri(0.13, 0.25), "c1", { zf: 30.7, zb: 30.7 }), feat(55, -0.64, 0.88, tri(0.13, 0.25), "c1", { zf: 30.7, zb: 30.7 })]),
  hat("aviator", "aviator cap + goggles", ["pilot", "1920s", "adventurer", "steampunk"], { c1: "#7a5234", c2: "#3a3430", c3: "rgba(160,200,220,0.85)" }, 0.4,
    [views({ front: [...arc(192, 348, R1(1.07), 16), [1.04, 0.1], [0.98, 0.5], [0.84, 0.46], [0.84, 0.0], [0.7, -0.38], [0, -0.48], [-0.7, -0.38], [-0.84, 0.0], [-0.84, 0.46], [-0.98, 0.5], [-1.04, 0.1]],
        q: [...arc(195, 348, R1(1.07), 16), [1.0, 0.1], [0.94, 0.48], [0.82, 0.44], [0.8, 0.0], [0.66, -0.38], [0.25, -0.48], [-0.2, -0.38], [-0.38, 0.0], [-0.4, 0.5], [-0.75, 0.55], [-1.08, 0.2]],
        side: [...arc(165, 348, R1(1.07), 16), [0.9, -0.3], [0.68, -0.42], [0.34, -0.36], [0.16, 0.0], [0.2, 0.55], [-0.15, 0.6], [-0.9, 0.3], [-1.08, 0.1]], back: [...arc(190, 350, R1(1.07), 16), [1.06, 0.3], [-1.06, 0.3]] }, "c1", 30),
      band(1.08, -0.52, 1.08, -0.6, "c2", 30.4), feat(-26, -0.62, 1.06, oval2(0.24, 0.2, 14), "c2", { zf: 30.8 }), feat(26, -0.62, 1.06, oval2(0.24, 0.2, 14), "c2", { zf: 30.8 }),
      feat(-26, -0.62, 1.08, oval2(0.17, 0.14, 12), "c3", { zf: 30.9, shade: false }), feat(26, -0.62, 1.08, oval2(0.17, 0.14, 12), "c3", { zf: 30.9, shade: false })]),
  hat("chullo", "knit chullo", ["winter", "andes", "knit", "traditional"], { c1: "#c0392b", c2: "#f2d24b", c3: "#2d4a7a" }, -0.36,
    [crown([[1.02, -0.36], [1.0, -0.7], [0.75, -0.98], [0.35, -1.12], [0, -1.15]]), band(1.02, -0.42, 1.01, -0.6, "c3"),
      line3(around(-90, 90, 20).map((a, i) => [1.02 * Math.sin(a * D), i % 2 ? -0.44 : -0.58, 1.02 * Math.cos(a * D)] as V3), "c2", 0.025),
      feat(-76, -0.38, 1.04, [[-0.24, 0], [0.24, 0], [0.12, 0.5], [0, 0.56], [-0.12, 0.5]], "c1", { zb: 29.2 }), feat(76, -0.38, 1.04, [[-0.24, 0], [0.24, 0], [0.12, 0.5], [0, 0.56], [-0.12, 0.5]], "c1", { zb: 29.2 }),
      line3([[-1.0, 0.18, 0.25], [-1.0, 0.6, 0.25]], "c2", 0.03, { zf: 30.9, zb: 29.2 }), line3([[1.0, 0.18, 0.25], [1.0, 0.6, 0.25]], "c2", 0.03, { zf: 30.9, zb: 29.2 }), ball([0, -1.2, 0], 0.15, "c2", 6, { zfix: 30.6 })]),
  hat("bridalveil", "bridal veil", ["wedding", "bride", "formal"], { c1: "rgba(255,255,255,0.42)", c2: "#e2b64a" }, null,
    [loop([[0.88, -0.66, -0.2], [1.25, 0.2, -0.6], [1.28, 1.3, -0.9], [0, 1.4, -1.1], [-1.28, 1.3, -0.9], [-1.25, 0.2, -0.6], [-0.88, -0.66, -0.2], [0, -0.86, -0.1]], "c1", { shade: false, zf: 22, zb: -6, ink: 0.4 }),
      feat(0, -0.66, 0.9, [[-0.55, 0.04], [-0.55, -0.02], [-0.3, -0.1], [0, -0.2], [0.3, -0.1], [0.55, -0.02], [0.55, 0.04]], "c2", { zf: 30.9 })]),
  hat("babybonnet", "baby bonnet", ["baby", "kid", "vintage"], { c1: "#f6d5e0", c2: "#f7f5f0" }, 1.0,
    [views({ front: [...arc(188, 352, R1(1.1), 16), [1.1, 0.2], [1.02, 0.42], [0.88, 0.3], ...around(-10, 190, 18).map((a) => [Math.cos(a * D) * 0.86 * (1 + 0.04 * Math.cos(a * D * 14)), -0.06 - Math.sin(a * D) * 0.5] as P), [-0.88, 0.3], [-1.02, 0.42], [-1.1, 0.2]],
        q: [...arc(192, 352, R1(1.1), 16), [1.06, 0.2], [0.98, 0.42], [0.84, 0.3], ...around(-10, 160, 16).map((a) => [0.18 + Math.cos(a * D) * 0.7 * (1 + 0.04 * Math.cos(a * D * 14)), -0.06 - Math.sin(a * D) * 0.5] as P), [-0.5, 0.2], [-0.75, 0.42], [-1.12, 0.2]],
        side: [...arc(168, 350, R1(1.1), 16), [0.95, -0.3], [0.7, -0.5], [0.4, -0.45], [0.25, -0.1], [0.22, 0.3], [-0.2, 0.42], [-0.9, 0.3], [-1.12, 0.1]], back: [...arc(190, 350, R1(1.1), 16), [1.1, 0.3], [-1.1, 0.3]] }, "c1", 30),
      views({ front: [[0.86, 0.32], [0.5, 0.85], [0.1, 1.0]], q: [[0.82, 0.32], [0.6, 0.85], [0.3, 1.0]], side: [[0.2, 0.32], [0.4, 0.85], [0.6, 1.0]], back: null }, "c2", 30.5, { closed: false, kind: "stroke", width: 0.05, shade: false }),
      views({ front: [[-0.86, 0.32], [-0.5, 0.85], [-0.1, 1.0]], q: [[-0.5, 0.25], [0.0, 0.85], [0.2, 1.0]], side: null, back: null }, "c2", 30.5, { closed: false, kind: "stroke", width: 0.05, shade: false })]),
  hat("pokebonnet", "poke bonnet", ["victorian", "19th-century", "pioneer"], { c1: "#e8d6a8", c2: "#7a3048" }, 1.0,
    [views({ front: [...around(200, 340, 16).map((a) => [Math.cos(a * D) * 1.32, -0.3 + Math.sin(a * D) * 0.95] as P), [1.28, 0.2], [1.16, 0.4], [0.98, 0.3], ...around(-10, 190, 16).map((a) => [Math.cos(a * D) * 0.94, -0.06 - Math.sin(a * D) * 0.6] as P), [-0.98, 0.3], [-1.16, 0.4], [-1.28, 0.2]],
        q: [...around(205, 335, 16).map((a) => [0.25 + Math.cos(a * D) * 1.25, -0.34 + Math.sin(a * D) * 0.98] as P), [1.46, 0.0], [1.38, 0.3], [1.2, 0.36], [1.12, 0.0], ...around(-5, 170, 14).map((a) => [0.36 + Math.cos(a * D) * 0.74, -0.08 - Math.sin(a * D) * 0.6] as P), [-0.42, 0.3], [-0.75, 0.42], [-1.1, 0.3]],
        side: [...arc(168, 292, R1(1.1), 14), [0.72, -1.02], [1.12, -0.98], [1.42, -0.74], [1.52, -0.36], [1.46, 0.02], [1.32, 0.24], [1.22, 0.12], [1.24, -0.3], [1.1, -0.6], [0.82, -0.72], [0.48, -0.6], [0.3, -0.3], [0.22, 0.28], [-0.4, 0.42], [-0.95, 0.32], [-1.12, 0.1]], back: [...arc(190, 350, R1(1.12), 16), [1.12, 0.3], [-1.12, 0.3]] }, "c1", 30),
      views({ front: [[1.0, 0.32], [0.7, 0.9], [0.25, 1.02]], q: [[1.1, 0.34], [0.8, 0.9], [0.45, 1.02]], side: [[0.3, 0.32], [0.5, 0.88], [0.72, 1.0]], back: null }, "c2", 30.5, { closed: false, kind: "stroke", width: 0.07, shade: false }),
      views({ front: null, q: [[1.3, -0.7], [1.38, -0.2], [1.3, 0.2]], side: [[1.12, -0.86], [1.36, -0.5], [1.38, 0.05]], back: null }, "c1Shade", 30.4, { closed: false, kind: "stroke", width: 0.03, shade: false })]),
  hat("mobcap", "mob cap", ["18th-century", "maid", "colonial", "grandma"], { c1: "#f7f5f0", c2: "#8fb3e8" }, -0.42,
    [brimPieces({ R: (p) => 1.18 * (1 + 0.04 * Math.sin(p * D * 14)), y: -0.38, r0: 1.04, y0: -0.42 }), crown([[1.04, -0.42], [1.2, -0.7], [1.05, -0.98], [0.6, -1.12], [0, -1.15]]), band(1.06, -0.46, 1.1, -0.54, "c2"),
      feat(-60, -0.52, 1.12, [[-0.05, 0], [-0.22, -0.12], [-0.22, 0.1], [0.22, -0.1], [0.22, 0.12]], "c2", { zf: 30.9 })]),
  hat("flapper", "flapper headband", ["1920s", "flapper", "party"], { c1: "#1d1a1c", c2: "#e2b64a", c3: "#f7f5f0" }, null,
    [band(1.04, -0.32, 1.04, -0.4, "c1", 30.5), feat(-65, -0.36, 1.05, oval2(0.07, 0.07, 10), "c2", { zf: 30.8 }), tube([[-0.98, -0.38, 0.4], [-1.08, -0.75, 0.35], [-1.0, -1.1, 0.25]], 0.05, 0.13, "c3", { zfix: 30.85 })]),
  hat("headlamp", "headlamp", ["miner", "caver", "camping"], { c1: "#2e2a33", c2: "#f2f0ea", c3: "#f7e27a" }, null,
    [band(1.04, -0.34, 1.04, -0.46, "c1", 30.5), feat(0, -0.4, 1.06, rect(0.18, -0.12, 0.12), "c2", { zf: 30.8 }), feat(0, -0.4, 1.08, oval2(0.1, 0.09, 12), "c3", { zf: 30.9, shade: false })]),
  hat("showercap", "shower cap", ["home", "comedy", "bath"], { c1: "rgba(180,220,235,0.85)", c2: "#f7f5f0" }, -0.3,
    [crown([[1.08, -0.3], [1.14, -0.62], [1.0, -0.95], [0.55, -1.1], [0, -1.12]], "c1", 30, { shade: false }), brimPieces({ R: (p) => 1.14 * (1 + 0.03 * Math.sin(p * D * 18)), y: -0.26, r0: 1.08, y0: -0.3 }, "c1", { shade: false }),
      ...[[-40, -0.6], [10, -0.8], [50, -0.55], [-10, -0.45]].map(([a, y]) => feat(a, y, 1.1, oval2(0.05, 0.05, 8), "c2", { zf: 30.7, ink: 0 }))]),
  hat("bobby", "custodian helmet", ["police", "british", "uniform"], { c1: "#1f2a44", c2: "#c9ccd4" }, -0.42,
    [brimPieces({ R: 1.14, y: -0.36, r0: 1.0, y0: -0.42 }), crown([[1.0, -0.42], [1.02, -0.8], [0.92, -1.2], [0.6, -1.42], [0.25, -1.5], [0.1, -1.58], [0, -1.6]]), feat(0, -0.95, 0.98, star(0.24, 8), "c2", { ink: 0.5 }), ball([0, -1.62, 0], 0.06, "c2", 0, { zfix: 30.5 })]),
  hat("army", "steel helmet", ["military", "soldier", "1940s"], { c1: "#5f6b42", c2: "#3a3430" }, -0.25,
    [brimPieces({ R: 1.24, y: -0.2, r0: 1.12, y0: -0.25 }), crown([[1.12, -0.25], [1.14, -0.45], [1.0, -0.85], [0.6, -1.04], [0, -1.08]]),
      line3([[-1.1, -0.25, 0.1], [-0.8, 0.4, 0.3], [-0.4, 0.85, 0.45]], "c2", 0.03), line3([[1.1, -0.25, 0.1], [0.8, 0.4, 0.3], [0.4, 0.85, 0.45]], "c2", 0.03)]),
];
