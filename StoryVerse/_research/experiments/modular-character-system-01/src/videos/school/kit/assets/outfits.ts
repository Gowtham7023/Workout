// Outfits, body accessories and footwear. Surface details (collars, lapels, buttons, belts, ties, pockets, stripes) are
// authored ONCE on the front of the torso and WRAPPED around the torso for the q / side / back views (a cylinder-like
// mapping), so they stay attached and consistent while turning. Silhouette extensions (skirts, coat tails, robes,
// capes) are authored per view. Torso space: x in torso half-widths, y 0 (shoulders) .. 1 (torso bottom). Original designs.
import { P, Multi, S, ell, ViewKey } from "../shape";
import { Part, PartLayer } from "../types";
import { setOther, oneSided } from "../side";

const VIEW_YAW: Record<ViewKey, number> = { front: 0, q: Math.PI / 4, side: Math.PI / 2, back: Math.PI };
const VIEW_W: Record<ViewKey, number> = { front: 1, q: 0.92, side: 0.64, back: 1 };
/** wrap a front-authored detail around the torso. face: "front" details live on the front, "back" on the back */
export const wrap = (pts: P[], closed = true, face: "front" | "back" = "front", minVis = 0.15): Multi => {
  const m: Multi = {}, src = pts;
  setOther(m, () => wrap(src.map(([x, y]) => [-x, y] as P), closed, face, minVis));
  // densify the edges first: a full-width band authored as 4 corners must still curve around the body, and must still
  // count as visible in the front view (its corners sit at the silhouette edge, its middle faces the camera)
  const n = pts.length, dense: P[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = pts[i], c = pts[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.12)); for (let j = 0; j < k; j++) dense.push([a[0] + ((c[0] - a[0]) * j) / k, a[1] + ((c[1] - a[1]) * j) / k]); }
  if (!closed) dense.push(pts[n - 1]);
  pts = dense;
  for (const k of ["front", "q", "side", "back"] as ViewKey[]) {
    const psi = VIEW_YAW[k] + (face === "back" ? Math.PI : 0), w = VIEW_W[k];
    let vis = 0;
    const o = pts.map(([u, y]) => { const phi = Math.asin(Math.max(-1, Math.min(1, u))) * 0.98; let a = Math.atan2(Math.sin(phi + psi), Math.cos(phi + psi)); if (Math.cos(a) > 0.05) vis++;
      a = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, a)); // the hidden part of the surface collapses onto the silhouette edge (no folded, self-cancelling bands)
      return [Math.sin(a) * w, y] as P; });
    m[k] = vis / pts.length > minVis ? S(o, closed) : null;
  }
  return m;
};
/** extensions start with their two top corners at the same height: add a slightly higher centre point so the topmost
 *  point (where every view's resampling starts) is unique and lies on the centre line in every view, including the
 *  mirrored back. Without it the side and back views start at opposite corners and the morph twists at 135 degrees. */
export const topC = (p: P[] | null): P[] | null => (p && p.length > 2 ? [p[0], [(p[0][0] + p[1][0]) / 2, Math.min(p[0][1], p[1][1]) - 0.02] as P, ...p.slice(1)] : p);
const per0 = (f: P[] | null, q: P[] | null, s: P[] | null, b?: P[] | null): Multi => ({ front: f ? S(f) : null, q: q ? S(q) : null, side: s ? S(s) : null, back: b === undefined ? (f ? S(f.map(([x, y]) => [-x, y] as P)) : null) : b ? S(b) : null });
const per = (f: P[] | null, q: P[] | null, s: P[] | null, b?: P[] | null): Multi => per0(topC(f), topC(q), topC(s), b === undefined || b === null ? b : topC(b));
/** per-view silhouette with hard corners (hems) */
const perS = (f0: P[] | null, q0: P[] | null, s0: P[] | null): Multi => { const f = topC(f0), q = topC(q0), s = topC(s0); const sh = (p: P[] | null) => (p ? { pts: p, closed: true, sharp: p.map((_, i) => i) } : null);
  return { front: sh(f), q: sh(q), side: sh(s), back: f ? sh(f.map(([x, y]) => [-x, y] as P)) : null }; };
const L = (shapes: Multi[], fill: string | null, z = 1, extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, ...extra });
/** the front opening of a long coat continuing below the torso (front / 3/4 only), drawn inside the coat extension */
const COAT_OPEN = (xf: number, xq: number, fill: string): PartLayer => L([{ front: S([[xf, 0.86], [xf, 1.33]], false), q: S([[xq + 0.2, 0.86], [xq + 0.24, 1.31]], false), side: null, back: null }], fill, -0.9, { kind: "stroke", width: 0.03 });
const R = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const buttons = (n: number, x: number, y0: number, y1: number, r = 0.045): Multi[] => Array.from({ length: n }, (_, i) => wrap(ell(x, y0 + ((y1 - y0) * i) / Math.max(1, n - 1), r, r * 1.05, 10)));
const vneck = (w: number, d: number): P[] => [[-w, -0.1], [w, -0.1], [w * 0.55, 0.02], [0, d], [-w * 0.55, 0.02]];
const lapel = (sg: number, len: number): P[] => [[sg * 0.06, -0.06], [sg * 0.5, -0.06], [sg * 0.46, 0.16], [sg * 0.24, 0.34], [sg * 0.08, len]];
const belt = (y: number, h = 0.08): Multi => wrap(R(-1.2, y, 1.2, y + h));
const buckle = (y: number, h = 0.08): Multi => wrap(R(-0.1, y - 0.01, 0.1, y + h + 0.01));
const stripe = (y: number, h = 0.06): Multi => wrap(R(-1.2, y, 1.2, y + h));
const seam = (): Multi => wrap([[0, 0.05], [0, 0.98]], false, "back");

const OUT = (id: string, name: string, tags: string[], torso: string, layers: PartLayer[], extend: PartLayer[] = [], defaults: Record<string, string> = {}, period: string[] = ["modern"]): Part =>
  ({ id, category: "outfit", name, tags, layers, outfit: { torso, extend }, defaults, period });

export const OUTFITS: Part[] = [
  OUT("O_blank", "blank base", ["base"], "#e3e5ee", []),
  // 1 t-shirt: round neck + sleeve hem line (arms stay lines), small chest pocket
  OUT("O_tshirt", "t-shirt", ["casual", "modern", "unisex"], "c1", [L([wrap(ell(0, -0.04, 0.34, 0.14, 14))], "c1Shade", 1, { ink: 0.7 }), L([wrap([[0.34, 0.3], [0.62, 0.3], [0.6, 0.48], [0.36, 0.48]])], "c1Shade", 1, { ink: 0.5 }), L([seam()], "c1Shade", 1, { kind: "stroke", width: 0.03 })], [], { c1: "#5f9ed6" }),
  // 2 suit + tie
  OUT("O_suit", "suit and tie", ["formal", "office", "modern", "1950s"], "c1", [
    L([wrap(vneck(0.36, 0.62))], "white", 1, { ink: 0.6 }), L([wrap([[-0.06, 0.02], [0.06, 0.02], [0.1, 0.5], [0, 0.6], [-0.1, 0.5]])], "c2", 2, { ink: 0.6, shade: true }),
    L([wrap(lapel(1, 0.62)), wrap(lapel(-1, 0.62))], "c1", 3, { ink: 0.7, shade: true }), ...[0.68, 0.84].map((y) => L([wrap(ell(0.12, y, 0.04, 0.04, 8))], "dark", 3, { ink: 0 })),
    L([wrap([[0.5, 0.72], [0.82, 0.72]], false), wrap([[-0.5, 0.72], [-0.82, 0.72]], false)], "c1Shade", 3, { kind: "stroke", width: 0.035 }), L([seam()], "c1Shade", 1, { kind: "stroke", width: 0.03 })],
    [], { c1: "#3d4558", c2: "#a8343e" }, ["modern", "1950s", "1920s"]),
  // 3 hoodie: kangaroo pocket, drawstrings, hood behind the neck
  OUT("O_hoodie", "hoodie", ["casual", "teen", "modern"], "c1", [
    L([wrap([[-0.64, 0.56], [0.64, 0.56], [0.76, 0.9], [-0.76, 0.9]])], "c1Shade", 1, { ink: 0.6 }), L([wrap([[-0.12, 0.0], [-0.14, 0.36]], false), wrap([[0.12, 0.0], [0.14, 0.36]], false)], "white", 2, { kind: "taper", width: 0.05 }),
    L([wrap(ell(0, -0.02, 0.46, 0.16, 14))], "c1Shade", 1, { ink: 0.7 }), L([wrap([[-0.6, 0.02], [0, 0.42], [0.6, 0.02], [0.4, 0.3], [-0.4, 0.3]], true, "back")], "c1Shade", 1, { ink: 0.6 })],
    [], { c1: "#e0a03a" }),
  // 4 school blazer (The Wrong School): navy blazer, crest pocket, shirt + striped tie
  OUT("O_blazer", "school blazer", ["school", "uniform", "kid", "teen"], "c1", [
    L([wrap(vneck(0.32, 0.5))], "white", 1, { ink: 0.6 }), L([wrap([[-0.06, 0.02], [0.06, 0.02], [0.09, 0.42], [0, 0.5], [-0.09, 0.42]])], "c2", 2, { ink: 0.5 }),
    L([wrap([[-0.06, 0.12], [0.06, 0.08]], false), wrap([[-0.07, 0.26], [0.07, 0.22]], false)], "c3", 2.5, { kind: "stroke", width: 0.03 }),
    L([wrap(lapel(1, 0.5)), wrap(lapel(-1, 0.5))], "c1", 3, { ink: 0.7, shade: true }), L([wrap([[-0.66, 0.3], [-0.36, 0.3], [-0.38, 0.5], [-0.51, 0.56], [-0.64, 0.5]])], "c3", 3, { ink: 0.5, shade: true }),
    ...buttons(2, 0.1, 0.62, 0.8, 0.04).map((m) => L([m], "metal", 3, { ink: 0.4 })), L([seam()], "c1Shade", 1, { kind: "stroke", width: 0.03 })],
    [], { c1: "#2f4a7c", c2: "#c8443c", c3: "#e2b64a" }, ["modern"]),
  // 5 dress: fitted top with a round collar, flared skirt extension
  OUT("O_dress", "dress", ["female", "casual", "1950s"], "c1", [L([wrap(ell(0, -0.04, 0.36, 0.13, 14))], "white", 1, { ink: 0.6 }), L([stripe(0.56, 0.06)], "c2", 1, { ink: 0.5 }), ...buttons(3, 0, 0.12, 0.42, 0.035).map((m) => L([m], "white", 2, { ink: 0.4 }))],
    [L([per([[-0.94, 0.56], [0.94, 0.56], [1.3, 1.32], [0.6, 1.4], [0, 1.42], [-0.6, 1.4], [-1.3, 1.32]], [[-0.86, 0.56], [0.9, 0.56], [1.26, 1.3], [0.6, 1.38], [-0.2, 1.4], [-0.9, 1.36], [-1.16, 1.28]], [[-0.6, 0.56], [0.64, 0.56], [1.0, 1.32], [0.4, 1.4], [-0.1, 1.42], [-0.6, 1.38], [-0.96, 1.3]])], "c1", -1, { shade: true }),
     L([per([[-0.5, 0.7], [-0.7, 1.36]], [[-0.4, 0.7], [-0.6, 1.34]], [[0.0, 0.7], [-0.1, 1.38]], [[0.5, 0.7], [0.7, 1.36]]), per([[0.5, 0.7], [0.7, 1.36]], [[0.5, 0.7], [0.7, 1.34]], null, [[-0.5, 0.7], [-0.7, 1.36]])].map((m) => { for (const k of ["front", "q", "side", "back"] as ViewKey[]) if (m[k]) m[k] = { ...m[k]!, closed: false }; return m; }), "c1Shade", 1, { kind: "stroke", width: 0.03 })],
    { c1: "#c25a7a", c2: "#f1ece0" }, ["modern", "1950s"]),
  // 6 overalls / dungarees over a shirt
  OUT("O_overalls", "overalls", ["worker", "farmer", "kid"], "c2", [
    L([wrap([[-0.56, 0.32], [0.56, 0.32], [0.62, 1.1], [-0.62, 1.1]])], "c1", 1, { ink: 0.7, shade: true }), L([wrap([[-0.5, -0.06], [-0.36, -0.06], [-0.36, 0.34], [-0.5, 0.34]]), wrap([[0.36, -0.06], [0.5, -0.06], [0.5, 0.34], [0.36, 0.34]])], "c1", 1.5, { ink: 0.6 }),
    L([wrap([[-0.26, 0.44], [0.26, 0.44], [0.24, 0.66], [-0.24, 0.66]])], "c1Shade", 2, { ink: 0.5 }), ...[-0.43, 0.43].map((x) => L([wrap(ell(x, 0.36, 0.05, 0.05, 8))], "metal", 3, { ink: 0.4 })),
    L([wrap(R(-0.56, 0.1, 0.56, 0.4), true, "back")], "c1", 1, { ink: 0.6 })],
    [], { c1: "#3f6fb0", c2: "#e8dcc6" }, ["modern", "1930s"]),
  // 7 victorian waistcoat over a white shirt, cravat, watch chain
  OUT("O_waistcoat", "waistcoat", ["victorian", "1800s", "formal"], "white", [
    L([wrap([[-0.7, 0.1], [-0.1, 0.42], [0.1, 0.42], [0.7, 0.1], [0.86, 0.6], [0.6, 1.08], [0.12, 1.12], [0, 1.02], [-0.12, 1.12], [-0.6, 1.08], [-0.86, 0.6]])], "c1", 1, { ink: 0.7, shade: true }),
    L([wrap([[-0.16, -0.02], [0.16, -0.02], [0.08, 0.2], [0, 0.32], [-0.08, 0.2]])], "c2", 2, { ink: 0.5, shade: true }), ...buttons(4, 0.02, 0.5, 0.92, 0.035).map((m) => L([m], "metal", 2, { ink: 0.4 })),
    L([wrap([[0.06, 0.72], [0.3, 0.8], [0.5, 0.7]], false)], "metal", 2.5, { kind: "stroke", width: 0.025 }), L([wrap(R(-0.9, 0.1, 0.9, 1.1), true, "back")], "c1Shade", 1, { ink: 0.5 })],
    [], { c1: "#6a4a6e", c2: "#e8dcc6" }, ["1800s", "victorian"]),
  // 8 medieval tunic: V-lace collar, rope belt, tunic skirt extension
  OUT("O_tunic", "medieval tunic", ["medieval", "peasant", "fantasy"], "c1", [
    L([wrap([[-0.22, -0.08], [0.22, -0.08], [0, 0.34]])], "skin", 1, { ink: 0.6 }), L([wrap([[-0.1, 0.08], [0.1, 0.14]], false), wrap([[-0.06, 0.2], [0.06, 0.24]], false)], "dark", 2, { kind: "stroke", width: 0.025 }),
    L([belt(0.74, 0.07)], "c2", 2, { ink: 0.5 })],
    [L([perS([[-0.98, 0.8], [0.98, 0.8], [1.08, 1.24], [0.4, 1.2], [0, 1.26], [-0.4, 1.2], [-1.08, 1.24]], [[-0.92, 0.8], [0.94, 0.8], [1.04, 1.22], [0.4, 1.19], [-0.05, 1.25], [-0.5, 1.2], [-1.04, 1.22]], [[-0.62, 0.8], [0.66, 0.8], [0.74, 1.24], [0.25, 1.2], [-0.1, 1.24], [-0.45, 1.2], [-0.7, 1.24]])], "c1", -1, { shade: true })],
    { c1: "#7a8a4a", c2: "#8a6a3a" }, ["medieval"]),
  // 9 lab / doctor coat: white coat over a blue shirt, pockets, pen
  OUT("O_labcoat", "lab coat", ["doctor", "scientist", "modern"], "white", [
    L([wrap(vneck(0.3, 0.46))], "c1", 1, { ink: 0.6 }), L([wrap(lapel(1, 0.46)), wrap(lapel(-1, 0.46))], "white", 3, { ink: 0.6, shade: true }),
    L([wrap([[0.36, 0.3], [0.64, 0.3], [0.62, 0.46], [0.38, 0.46]]), wrap([[-0.7, 0.7], [-0.36, 0.7], [-0.38, 0.92], [-0.68, 0.92]])], "whiteShade", 3, { ink: 0.5 }), L([wrap([[0.44, 0.22], [0.46, 0.38]], false)], "c2", 3.5, { kind: "stroke", width: 0.035 }),
    L([wrap([[0.03, 0.46], [0.03, 1.1]], false)], "whiteShade", 2, { kind: "stroke", width: 0.03 })],
    [L([perS([[-0.98, 0.88], [0.98, 0.88], [1.08, 1.32], [0.4, 1.33], [0.03, 1.34], [-0.4, 1.33], [-1.08, 1.32]], [[-0.9, 0.88], [0.92, 0.88], [1.02, 1.3], [0.45, 1.31], [0.08, 1.32], [-0.45, 1.31], [-1.0, 1.3]], [[-0.62, 0.88], [0.66, 0.88], [0.78, 1.32], [0.4, 1.33], [0.0, 1.33], [-0.4, 1.33], [-0.74, 1.32]])], "white", -1, { shade: true }), COAT_OPEN(0.03, 0.08, "whiteShade")],
    { c1: "#8ab4e0", c2: "#2f4a7c" }, ["modern"]),
  // 10 long coat (trench / captain): double-breasted, belt, coat tails
  OUT("O_longcoat", "long coat", ["1940s", "detective", "captain", "winter"], "c1", [
    L([wrap(vneck(0.3, 0.4))], "c2", 1, { ink: 0.6 }), L([wrap(lapel(1, 0.4)), wrap(lapel(-1, 0.4))], "c1", 3, { ink: 0.7, shade: true }),
    ...buttons(3, 0.28, 0.46, 0.74, 0.04).map((m) => L([m], "dark", 3, { ink: 0 })), ...buttons(3, -0.28, 0.46, 0.74, 0.04).map((m) => L([m], "dark", 3, { ink: 0 })),
    L([belt(0.8, 0.08)], "c1Shade", 3, { ink: 0.6 }), L([buckle(0.8, 0.08)], "metal", 3.5, { ink: 0.5 })],
    [L([perS([[-0.98, 0.88], [0.98, 0.88], [1.12, 1.36], [0.4, 1.37], [0.0, 1.38], [-0.4, 1.37], [-1.12, 1.36]], [[-0.9, 0.88], [0.92, 0.88], [1.06, 1.34], [0.45, 1.35], [0.06, 1.36], [-0.45, 1.35], [-1.04, 1.34]], [[-0.62, 0.88], [0.66, 0.88], [0.8, 1.36], [0.4, 1.37], [0.0, 1.37], [-0.4, 1.37], [-0.78, 1.36]])], "c1", -1, { shade: true }), COAT_OPEN(0.0, 0.06, "c1Shade")],
    { c1: "#b59a6a", c2: "#2e2a33" }, ["1940s", "modern"]),
  // 11 knit sweater with chest stripes
  OUT("O_sweater", "striped sweater", ["casual", "winter", "unisex"], "c1", [L([wrap(ell(0, -0.04, 0.34, 0.12, 14))], "c1Shade", 1, { ink: 0.6 }), L([stripe(0.3), stripe(0.42)], "c2", 1, { ink: 0 }), L([stripe(0.9, 0.08)], "c1Shade", 1, { ink: 0.5 })],
    [], { c1: "#d9c27a", c2: "#c0353a" }),
  // 12 sailor / pirate coat: open coat over a striped shirt, sash
  OUT("O_seacoat", "sea captain coat", ["pirate", "sailor", "1700s"], "c1", [
    L([wrap(vneck(0.36, 0.86))], "white", 1, { ink: 0.6 }), L([wrap(R(-0.36, 0.2, 0.36, 0.28)), wrap(R(-0.3, 0.42, 0.3, 0.5)), wrap(R(-0.24, 0.64, 0.24, 0.72))], "c3", 1.5, { ink: 0 }),
    L([wrap(lapel(1, 0.86)), wrap(lapel(-1, 0.86))], "c1", 3, { ink: 0.7, shade: true }), L([wrap([[-0.9, 0.06], [-0.6, 0.0], [0.86, 0.7], [0.8, 0.86]])], "c2", 4, { ink: 0.6, shade: true }),
    ...buttons(3, 0.46, 0.4, 0.8, 0.04).map((m) => L([m], "metal", 3, { ink: 0.4 }))],
    [L([perS([[-0.98, 0.88], [0.98, 0.88], [1.1, 1.32], [-1.1, 1.32]], [[-0.92, 0.88], [0.94, 0.88], [1.06, 1.3], [-1.04, 1.32]], [[-0.62, 0.88], [0.66, 0.88], [0.8, 1.32], [-0.82, 1.32]])], "c1", -1, { shade: true }), COAT_OPEN(0.0, 0.06, "c1Shade")],
    { c1: "#2b5a6a", c2: "#c0353a", c3: "#2e3e5c" }, ["1700s"]),
  // 13 cardigan over a blouse (mothers, grandmothers, teachers)
  OUT("O_cardigan", "cardigan", ["casual", "elder", "teacher"], "c1", [
    L([wrap(vneck(0.26, 0.36))], "c2", 1, { ink: 0.6 }), ...buttons(4, 0.06, 0.42, 0.9, 0.035).map((m) => L([m], "c2", 2, { ink: 0.4 })),
    L([wrap([[0.03, 0.36], [0.03, 1.1]], false)], "c1Shade", 1.5, { kind: "stroke", width: 0.03 }), L([stripe(0.94, 0.08)], "c1Shade", 1, { ink: 0.4 })],
    [], { c1: "#a5768f", c2: "#f1ece0" }),
  // 14 soldier tunic (WW-era style): pockets, belt, shoulder strap
  OUT("O_uniform", "army uniform", ["military", "1940s", "uniform"], "c1", [
    L([wrap(vneck(0.22, 0.2))], "c1Shade", 1, { ink: 0.6 }), L([wrap([[-0.66, 0.28], [-0.3, 0.28], [-0.3, 0.5], [-0.66, 0.5]]), wrap([[0.3, 0.28], [0.66, 0.28], [0.66, 0.5], [0.3, 0.5]])], "c1Shade", 2, { ink: 0.5 }),
    ...buttons(4, 0.0, 0.24, 0.72, 0.035).map((m) => L([m], "metal", 2, { ink: 0.4 })), L([belt(0.78, 0.08)], "c2", 3, { ink: 0.6 }), L([buckle(0.78, 0.08)], "metal", 3.5, { ink: 0.5 }),
    L([wrap([[-0.8, 0.02], [-0.66, -0.04], [0.8, 0.74], [0.74, 0.82]])], "c2", 3, { ink: 0.5 })],
    [], { c1: "#6b6f45", c2: "#5a3b26" }, ["1940s"]),
];

// footwear lives in ./footwear.ts (foot-local designs drawn by the renderer)
// ---------------------------------------------------------------- body accessories (torso space, drawn over the outfit)
export const BODY_ACC: Part[] = [
  { id: "AC_stethoscope", category: "accessory", name: "stethoscope", tags: ["doctor"], layers: [L([wrap([[-0.3, -0.04], [-0.32, 0.3], [-0.1, 0.5], [0.1, 0.52], [0.2, 0.62]], false)], "dark", 5, { kind: "stroke", width: 0.035, clipTorso: false }), L([wrap(ell(0.22, 0.66, 0.07, 0.07, 10))], "metal", 5.5, { ink: 0.5 })] },
  { id: "AC_satchel", category: "accessory", name: "satchel strap", tags: ["school", "travel"], layers: [L([wrap([[-0.86, 0.02], [-0.7, -0.04], [0.9, 0.8], [0.84, 0.9]])], "c1", 5, { ink: 0.5, shade: true })], defaults: { c1: "#8a5a34" } },
  { id: "AC_scarf", category: "accessory", name: "scarf", tags: ["winter"], layers: [L([wrap([[-0.5, -0.08], [0.5, -0.08], [0.46, 0.08], [-0.46, 0.08]])], "c1", 5, { ink: 0.6, shade: true }), L([wrap([[0.18, 0.04], [0.34, 0.04], [0.36, 0.42], [0.2, 0.44]])], "c1", 5.5, { ink: 0.6, shade: true })], defaults: { c1: "#c0353a" } },
  { id: "AC_badge", category: "accessory", name: "badge", tags: ["police", "uniform"], layers: [L([wrap([[0.42, 0.26], [0.5, 0.22], [0.58, 0.26], [0.58, 0.36], [0.5, 0.42], [0.42, 0.36]])], "metal", 5, { ink: 0.5 })] },
];
for (const a of BODY_ACC) { a.attach = "torso"; oneSided(a); }
for (const o of OUTFITS) oneSided(o);
import { FOOTWEAR } from "./footwear";
export { FOOTWEAR };
export const ALL_OUTFIT_PARTS = [...OUTFITS, ...FOOTWEAR, ...BODY_ACC];
