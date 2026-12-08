// Accessories, expansion batch 6 (Phase 9H). Original designs. 90 new parts in six families:
//   glasses (16, category "glasses": the character's glasses slot), face (12), ears (10), hair (12) -- head units of the
//   H01 reference head, fitted to every head by the renderer -- and neck (18) and torso (22) -- torso space, wrapped
//   around the body (`wrap`), or authored per view for things that hang off the body.
// Side conventions (match the existing earrings): the character's RIGHT side is screen-left in the front view and is
// the side that faces the camera in the three-quarter and profile views (ear at x -0.62 / -0.18, near eye at 0.5 / 0.72).
// Torso parts may use `behind: true`: drawn only OUTSIDE the torso silhouette (backpacks, capes, quivers seen past the body).
import { P, Multi, S, ell } from "../shape";
import { Part, PartLayer } from "../types";
import { arc } from "./hair";
import { wrap } from "./outfits";
import { setOther, oneSided } from "../side";

type V = P[] | null;
const M = (f: V, q: V, s: V, b: V, closed = true): Multi => ({ front: f ? S(f, closed) : null, q: q ? S(q, closed) : null, side: s ? S(s, closed) : null, back: b ? S(b, closed) : null });
const L = (shapes: Multi[], fill: string | null, z: number, extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, shade: fill !== null, ...extra });
const ST = (shapes: Multi[], fill: string, z: number, width = 0.04, extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, kind: "stroke", width, shade: false, ...extra });
const sh = (p: P[], dx: number, dy = 0, s = 1): P[] => p.map(([x, y]) => [x * s + dx, y * s + dy] as P);
const R = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const star = (cx: number, cy: number, r: number, n = 5, k = 0.45, sy = 1): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * k : r; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * sy] as P; });
const heart = (cx: number, cy: number, r: number, sy = 1): P[] => [[cx, cy + r * sy], [cx - r, cy - r * 0.1 * sy], [cx - r * 0.75, cy - r * 0.85 * sy], [cx - r * 0.3, cy - r * 0.85 * sy], [cx, cy - r * 0.4 * sy], [cx + r * 0.3, cy - r * 0.85 * sy], [cx + r * 0.75, cy - r * 0.85 * sy], [cx + r, cy - r * 0.1 * sy]];
/** torso prints are anisotropic (y spans the torso length): round things in torso space use sy = AS */
const AS = 0.42;
const acc = (id: string, name: string, tags: string[], layers: PartLayer[], defaults: Record<string, string> = {}, attach: "head" | "torso" = "head"): Part => ({ id, category: "accessory", name, tags, layers, defaults, attach });

// ---------------------------------------------------------------- face wrap (front-authored, as for facial hair)
const D2R = Math.PI / 180;
const fwrap = (v: "q" | "side", [x, y]: P, t: number): P => {
  const cx = Math.max(-1, Math.min(1, x)), ex = x - cx, th = Math.asin(cx);
  if (v === "q") { const a = Math.min(th + 20 * D2R, 90 * D2R); let X = Math.sin(a); if (X < 0) X *= 0.7; return [X + ex * Math.cos(a) + t * Math.cos(th) * 0.3, y]; }
  const n = Math.min(cx, 0); return [0.78 * Math.pow(1 + n, 0.85) + t * Math.cos(Math.asin(n)), y];
};
const FM = (f: P[], t = 0.08, closed = true): Multi => setOther({ front: S(f, closed), q: S(f.map((p) => fwrap("q", p, t)), closed), side: S(f.map((p) => fwrap("side", p, t)), closed), back: null }, () => FM(f.map(([x, y]) => [-x, y] as P), t, closed));
/** something on the character's right eye: front (-0.28), near eye in 3/4 (0.5) and profile (0.72) */
/** ... and on the character's left eye: front 0.28, far eye in 3/4 (-0.04, foreshortened), hidden in profile */
// the character's right eye follows face-anchor eye 0: front -0.28, three-quarter -0.04 (far, 0.82 wide), hidden in the right
// profile; its counterpart (the left eye) follows eye 1: 0.28, 0.5, 0.72
const EYE = (shape: (cx: number, cy: number, sx: number) => P[]): Multi => setOther(M(shape(-0.28, -0.02, 1), shape(-0.04, -0.02, 0.82), null, null), () => M(shape(0.28, -0.02, 1), shape(0.5, -0.02, 1), shape(0.72, -0.02, 0.6), null));
/** something on the ears: [far ear (front / back only), near ear (all views)] */
const EARS = (shape: (x: number, y: number) => P[], closed = true): Multi[] => [M(shape(0.98, 0.24), null, null, shape(-0.98, 0.24), closed), M(shape(-0.98, 0.24), shape(-0.62, 0.26), shape(-0.18, 0.26), shape(0.98, 0.24), closed)];
const NEAR_EAR = (shape: (x: number, y: number) => P[], closed = true): Multi => setOther(M(shape(-0.98, 0.24), shape(-0.62, 0.26), shape(-0.18, 0.26), shape(0.98, 0.24), closed), () => M(shape(0.98, 0.24), null, null, shape(-0.98, 0.24), closed));

// ---------------------------------------------------------------- glasses (16)
const LENS_F: [number, number][] = [[-0.28, 1], [0.28, 1]];
type LensFn = (cx: number, cy: number, sx: number, sg: number) => P[];
const glasses = (id: string, name: string, tags: string[], lens: LensFn, o: { tint?: string | null; frame?: string; fw?: number; cy?: number; arms?: boolean; bridge?: boolean; extra?: PartLayer[]; defaults?: Record<string, string>; tintR?: string } = {}): Part => {
  const cy = o.cy ?? -0.02, fw = o.fw ?? 0.04, frame = o.frame ?? "c2";
  const lensL = M(lens(LENS_F[0][0], cy, 1, -1), lens(-0.04, cy, 0.82, -1), null, null), lensR = M(lens(LENS_F[1][0], cy, 1, 1), lens(0.5, cy, 1, 1), lens(0.72, cy, 0.6, 1), null);
  const layers: PartLayer[] = [];
  if (o.tintR) { layers.push(L([lensL], o.tint ?? null, 24, { shade: false, ink: 0 }), L([lensR], o.tintR, 24, { shade: false, ink: 0 })); }
  else if (o.tint !== null) layers.push(L([lensL, lensR], o.tint ?? "c1", 24, { shade: false, ink: 0 }));
  layers.push(ST([lensL, lensR], frame, 24.4, fw));
  if (o.bridge !== false) layers.push(ST([M([[-0.12, cy - 0.02], [0, cy - 0.07], [0.12, cy - 0.02]], [[0.1, cy - 0.02], [0.22, cy - 0.06], [0.34, cy - 0.02]], null, null, false)], frame, 24.5, fw * 0.9));
  if (o.arms !== false) layers.push(ST([M([[0.45, cy - 0.03], [0.96, cy - 0.1]], [[0.67, cy - 0.03], [0.94, cy - 0.1]], [[0.62, cy - 0.03], [-0.2, cy - 0.1]], null, false), M([[-0.45, cy - 0.03], [-0.96, cy - 0.1]], null, null, null, false)], frame, 24.5, fw * 0.9));
  return { id: "GL_" + id, category: "glasses", name, tags, layers: [...layers, ...(o.extra ?? [])], defaults: { c1: "rgba(60,52,70,0.75)", c2: "#2a2230", ...(o.defaults ?? {}) } };
};
const rr = (cx: number, cy: number, w: number, h: number, r: number, n = 3): P[] => { const o: P[] = []; const c: [number, number, number][] = [[cx + w - r, cy - h + r, -90], [cx + w - r, cy + h - r, 0], [cx - w + r, cy + h - r, 90], [cx - w + r, cy - h + r, 180]];
  for (const [x, y, a0] of c) for (let i = 0; i <= n; i++) { const a = (a0 + (90 * i) / n) * D2R; o.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; };
const GLASSES: Part[] = [
  glasses("aviator", "aviator sunglasses", ["pilot", "cool", "1970s"], (cx, cy, sx, sg) => [[cx - 0.18 * sx * sg, cy - 0.12], [cx + 0.18 * sx * sg, cy - 0.13], [cx + 0.17 * sx * sg, cy + 0.02], [cx + 0.04 * sx * sg, cy + 0.16], [cx - 0.12 * sx * sg, cy + 0.12], [cx - 0.2 * sx * sg, cy - 0.02]].map(([x, y]) => [x, y] as P), { tint: "c1", frame: "metal", fw: 0.025, defaults: { c1: "rgba(70,60,40,0.8)" } }),
  glasses("cateye", "cat-eye glasses", ["1950s", "fashion", "retro"], (cx, cy, sx, sg) => [[cx - 0.17 * sx * sg, cy - 0.06], [cx + 0.1 * sx * sg, cy - 0.12], [cx + 0.26 * sx * sg, cy - 0.2], [cx + 0.2 * sx * sg, cy + 0.04], [cx + 0.02 * sx * sg, cy + 0.12], [cx - 0.15 * sx * sg, cy + 0.08]], { tint: "rgba(255,255,255,0.18)", fw: 0.055, defaults: { c2: "#c0353a" } }),
  glasses("halfmoon", "half-moon readers", ["elder", "reading", "professor"], (cx, cy, sx) => [[cx - 0.17 * sx, cy + 0.02], [cx + 0.17 * sx, cy + 0.02], [cx + 0.12 * sx, cy + 0.12], [cx, cy + 0.15], [cx - 0.12 * sx, cy + 0.12]], { tint: "rgba(255,255,255,0.15)", frame: "metal", fw: 0.03, cy: 0.02 }),
  { id: "GL_monocle", category: "glasses", name: "monocle", tags: ["victorian", "gentleman", "villain"], defaults: { c2: "#e2b64a" },
    layers: [L([EYE((cx, cy, sx) => ell(cx, cy, 0.17 * sx, 0.16, 16))], "rgba(255,255,255,0.18)", 24, { shade: false, ink: 0 }), ST([EYE((cx, cy, sx) => ell(cx, cy, 0.17 * sx, 0.16, 16))], "c2", 24.4, 0.04),
      ST([M([[-0.32, 0.14], [-0.4, 0.5], [-0.3, 0.9]], [[0.48, 0.14], [0.4, 0.5], [0.5, 0.9]], [[0.68, 0.14], [0.6, 0.5], [0.66, 0.9]], null, false)], "c2", 24.3, 0.02)] },
  { id: "GL_skigoggles", category: "glasses", name: "ski goggles", tags: ["winter", "sport", "snow"], defaults: { c1: "#e88a2a", c2: "#2a2230", c3: "#3a3d4a" },
    layers: [ST([M([[-0.72, -0.04], [-1.02, -0.1]], [[-0.3, -0.04], [-0.6, -0.12]], [[0.4, -0.06], [-0.9, -0.16]], [[-1.0, -0.12], ...arc(190, 350, () => 1.02, 10).map(([x, y]) => [x, y * 0.3 - 0.06] as P), [1.0, -0.12]], false), M([[0.72, -0.04], [1.02, -0.1]], null, null, null, false)], "c3", 24.2, 0.09),
      L([M(rr(0, -0.03, 0.74, 0.18, 0.12), rr(0.27, -0.03, 0.62, 0.18, 0.12), rr(0.7, -0.03, 0.28, 0.18, 0.1), null)], "c2", 24.3, { ink: 0.8 }),
      L([M(rr(0, -0.03, 0.66, 0.13, 0.1), rr(0.29, -0.03, 0.55, 0.13, 0.1), rr(0.72, -0.03, 0.22, 0.13, 0.08), null)], "c1", 24.4, { ink: 0, shade: false }),
      ST([M([[-0.45, -0.1], [-0.2, -0.12]], [[0.0, -0.1], [0.25, -0.12]], [[0.6, -0.1], [0.78, -0.12]], null, false)], "rgba(255,255,255,0.7)", 24.5, 0.03)] },
  glasses("3d", "3D glasses", ["cinema", "comedy", "retro"], (cx, cy, sx) => rr(cx, cy, 0.17 * sx, 0.12, 0.03), { tint: "rgba(224,58,58,0.75)", tintR: "rgba(58,138,224,0.75)", frame: "white", fw: 0.06 }),
  glasses("heart", "heart-shaped sunglasses", ["party", "fashion", "summer"], (cx, cy, sx) => heart(cx, cy, 0.18 * sx), { tint: "c1", frame: "c2", fw: 0.04, defaults: { c1: "rgba(220,60,110,0.8)", c2: "#e8609a" } }),
  glasses("star", "star-shaped glasses", ["party", "rockstar", "costume"], (cx, cy, sx) => star(cx, cy, 0.21 * sx, 5, 0.55), { tint: "c1", frame: "c2", fw: 0.04, defaults: { c1: "rgba(80,60,160,0.75)", c2: "#e2b64a" } }),
  { id: "GL_safety", category: "glasses", name: "safety goggles", tags: ["lab", "workshop", "scientist"], defaults: { c2: "#3a3d4a" },
    layers: [L([M(rr(0, -0.02, 0.72, 0.17, 0.12), rr(0.28, -0.02, 0.62, 0.17, 0.12), rr(0.68, -0.02, 0.3, 0.17, 0.1), null)], "rgba(200,235,245,0.35)", 24, { shade: false, ink: 0 }),
      ST([M(rr(0, -0.02, 0.72, 0.17, 0.12), rr(0.28, -0.02, 0.62, 0.17, 0.12), rr(0.68, -0.02, 0.3, 0.17, 0.1), null)], "c2", 24.4, 0.05),
      ST([M([[-0.72, -0.02], [-1.0, -0.06]], [[-0.34, -0.02], [-0.6, -0.08]], [[0.38, -0.02], [-0.6, -0.1]], [[-1.0, -0.08], [1.0, -0.08]], false), M([[0.72, -0.02], [1.0, -0.06]], null, null, null, false)], "c2", 24.3, 0.05),
      ST([M([[-0.45, -0.12], [-0.25, -0.14]], [[0.0, -0.12], [0.2, -0.14]], [[0.6, -0.12], [0.76, -0.14]], null, false)], "rgba(255,255,255,0.8)", 24.5, 0.025)] },
  { id: "GL_pincenez", category: "glasses", name: "pince-nez", tags: ["victorian", "professor", "1900s"], defaults: { c2: "#3a3430" },
    layers: [L([M(ell(-0.25, 0.0, 0.13, 0.12, 14), ell(-0.02, 0.0, 0.11, 0.12, 14), null, null), M(ell(0.25, 0.0, 0.13, 0.12, 14), ell(0.46, 0.0, 0.13, 0.12, 14), ell(0.72, 0.0, 0.08, 0.12, 14), null)], "rgba(255,255,255,0.15)", 24, { shade: false, ink: 0 }),
      ST([M(ell(-0.25, 0.0, 0.13, 0.12, 14), ell(-0.02, 0.0, 0.11, 0.12, 14), null, null), M(ell(0.25, 0.0, 0.13, 0.12, 14), ell(0.46, 0.0, 0.13, 0.12, 14), ell(0.72, 0.0, 0.08, 0.12, 14), null)], "c2", 24.4, 0.03),
      ST([M([[-0.12, -0.02], [0, -0.07], [0.12, -0.02]], [[0.09, -0.02], [0.2, -0.07], [0.33, -0.02]], null, null, false)], "c2", 24.5, 0.03),
      ST([M([[0.38, 0.04], [0.55, 0.4], [0.7, 0.85]], [[0.59, 0.04], [0.7, 0.4], [0.8, 0.85]], [[0.8, 0.04], [0.75, 0.4], [0.66, 0.85]], null, false)], "c2", 24.3, 0.018)] },
  glasses("oversized", "oversized round glasses", ["fashion", "nerd", "owl"], (cx, cy, sx) => ell(cx, cy, 0.24 * sx, 0.22, 18), { tint: "rgba(255,255,255,0.15)", fw: 0.05, defaults: { c2: "#6a4a3a" } }),
  glasses("thinrect", "thin rectangular glasses", ["office", "modern", "smart"], (cx, cy, sx) => rr(cx, cy, 0.18 * sx, 0.08, 0.02), { tint: "rgba(255,255,255,0.12)", fw: 0.025, defaults: { c2: "#3a3d4a" } }),
  glasses("hexagon", "hexagonal glasses", ["fashion", "hipster", "modern"], (cx, cy, sx) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [cx + Math.cos(a) * 0.17 * sx, cy + Math.sin(a) * 0.15] as P; }), { tint: "rgba(255,255,255,0.12)", frame: "metal", fw: 0.03 }),
  glasses("tinted", "small round tinted specs", ["1960s", "musician", "hippie"], (cx, cy, sx) => ell(cx, cy, 0.12 * sx, 0.11, 14), { tint: "c1", frame: "metal", fw: 0.025, defaults: { c1: "rgba(60,110,160,0.85)" } }),
  { id: "GL_wraparound", category: "glasses", name: "sport wraparound shades", tags: ["sport", "cool", "1990s"], defaults: { c1: "#2a2a36", c2: "#d63a3a" },
    layers: [L([M([[-0.62, -0.1], [0.62, -0.1], [0.58, 0.08], [0.2, 0.1], [0.08, 0.04], [-0.08, 0.04], [-0.2, 0.1], [-0.58, 0.08]], [[-0.25, -0.1], [0.82, -0.1], [0.8, 0.08], [0.5, 0.1], [0.36, 0.04], [0.22, 0.04], [0.12, 0.1], [-0.22, 0.08]], [[0.42, -0.1], [0.96, -0.1], [0.94, 0.06], [0.6, 0.1], [0.42, 0.06]], null)], "c1", 24.2, { ink: 0.7 }),
      ST([M([[-0.62, -0.08], [-0.98, -0.12]], [[-0.25, -0.08], [-0.55, -0.12]], [[0.42, -0.08], [-0.25, -0.12]], null, false), M([[0.62, -0.08], [0.98, -0.12]], null, null, null, false)], "c2", 24.3, 0.05),
      ST([M([[-0.45, -0.05], [-0.2, -0.06]], [[0.0, -0.05], [0.3, -0.06]], [[0.55, -0.05], [0.8, -0.06]], null, false)], "rgba(255,255,255,0.6)", 24.4, 0.025)] },
  { id: "GL_shield", category: "glasses", name: "shield visor shades", tags: ["futuristic", "sci-fi", "cool"], defaults: { c1: "rgba(120,200,230,0.75)", c2: "#c9ccd4" },
    layers: [L([M([[-0.75, -0.16], [0.75, -0.16], [0.72, 0.06], [0, 0.14], [-0.72, 0.06]], [[-0.38, -0.16], [0.88, -0.16], [0.86, 0.04], [0.32, 0.14], [-0.34, 0.06]], [[0.36, -0.16], [0.98, -0.16], [0.97, 0.04], [0.5, 0.12]], null)], "c1", 24.2, { ink: 0.6, shade: false }),
      ST([M([[-0.75, -0.16], [0.75, -0.16]], [[-0.38, -0.16], [0.88, -0.16]], [[0.36, -0.16], [0.98, -0.16]], null, false)], "c2", 24.3, 0.05),
      ST([M([[-0.75, -0.12], [-1.0, -0.16]], [[-0.38, -0.12], [-0.6, -0.16]], [[0.36, -0.12], [-0.25, -0.16]], null, false), M([[0.75, -0.12], [1.0, -0.16]], null, null, null, false)], "c2", 24.3, 0.04)] },
];

// ---------------------------------------------------------------- face (12)
const FACE: Part[] = [
  acc("AC_eyepatch", "eyepatch", ["pirate", "tough", "villain"], [L([EYE((cx, cy, sx) => ell(cx, cy + 0.02, 0.17 * sx, 0.15, 14))], "c1", 16, { ink: 0.8, occludesEyes: true }),
    ST([M([[-0.42, -0.08], [-0.75, -0.3], [-1.0, -0.36]], [[0.36, -0.08], [0.0, -0.3], [-0.6, -0.4]], [[0.62, -0.08], [0.2, -0.3], [-0.4, -0.42]], null, false), M([[-0.14, -0.08], [0.4, -0.3], [1.0, -0.36]], [[0.64, -0.08], [0.9, -0.2]], null, [[-1.0, -0.36], [0, -0.42], [1.0, -0.36]], false)], "c1", 16.5, 0.035)], { c1: "#1d1a1c" }),
  acc("AC_clownnose", "clown nose", ["clown", "circus", "comedy"], [L([M(ell(0, 0.14, 0.13, 0.12, 14), ell(0.42, 0.14, 0.13, 0.12, 14), ell(0.98, 0.14, 0.12, 0.12, 14), null)], "c1", 17, { ink: 0.7 }), L([M(ell(-0.04, 0.1, 0.035, 0.03, 8), ell(0.38, 0.1, 0.035, 0.03, 8), ell(0.95, 0.1, 0.03, 0.03, 8), null)], "white", 17.5, { ink: 0, shade: false })], { c1: "#e03a3a" }),
  acc("AC_surgicalmask", "face mask", ["medical", "doctor", "modern"], [L([FM([[-0.7, 0.12], [-0.2, 0.06], [0, 0.08], [0.2, 0.06], [0.7, 0.12], [0.72, 0.42], [0.4, 0.64], [0, 0.7], [-0.4, 0.64], [-0.72, 0.42]], 0.06)], "c1", 16, { ink: 0.7 }),
    ST([FM([[-0.6, 0.26], [0.6, 0.26]], 0.06, false), FM([[-0.6, 0.4], [0.6, 0.4]], 0.06, false)], "c1Shade", 16.3, 0.02), ST([M([[-0.72, 0.16], [-0.96, 0.18]], [[-0.4, 0.16], [-0.62, 0.2]], [[0.28, 0.16], [-0.18, 0.2]], null, false)], "c1Shade", 16.2, 0.025)], { c1: "#a8d4e8" }),
  acc("AC_bandanamask", "bandana face mask", ["western", "outlaw", "biker"], [L([FM([[-0.88, 0.1], [0, 0.06], [0.88, 0.1], [0.6, 0.6], [0, 0.98], [-0.6, 0.6]], 0.08)], "c1", 16, { ink: 0.7 }),
    L(Array.from({ length: 5 }, (_, i) => FM(ell(-0.4 + i * 0.2, 0.3 + (i % 2) * 0.16, 0.04, 0.04, 8), 0.08)), "white", 16.3, { ink: 0, shade: false })], { c1: "#c0353a" }),
  acc("AC_dominomask", "domino mask", ["superhero", "masquerade", "thief"], [L([FM([[-0.58, -0.16], [-0.1, -0.12], [0, -0.06], [0.1, -0.12], [0.58, -0.16], [0.6, 0.06], [0.4, 0.14], [0.12, 0.08], [0, 0.12], [-0.12, 0.08], [-0.4, 0.14], [-0.6, 0.06]], 0.04)], "c1", 16, { ink: 0.7 }),
    L([FM(ell(-0.28, -0.02, 0.12, 0.08, 12), 0.04), FM(ell(0.28, -0.02, 0.12, 0.08, 12), 0.04)], "white", 16.2, { ink: 0.5, shade: false })], { c1: "#1d1a1c" }),
  acc("AC_nosering", "nose ring", ["punk", "fashion"], [ST([M(ell(-0.06, 0.2, 0.04, 0.04, 10), ell(0.36, 0.2, 0.04, 0.04, 10), ell(0.92, 0.2, 0.035, 0.04, 10), null)], "metal", 17, 0.025)]),
  acc("AC_bindi", "bindi", ["cultural", "festive", "south-asia"], [L([M(ell(0, -0.24, 0.045, 0.05, 10), ell(0.34, -0.24, 0.04, 0.05, 10), ell(0.86, -0.24, 0.025, 0.05, 10), null)], "c1", 17, { ink: 0.3 })], { c1: "#c0262f" }),
  acc("AC_facepaint", "face paint stripes", ["sport", "warrior", "festival"], [L([FM([[-0.75, 0.04], [-0.3, 0.02], [-0.3, 0.08], [-0.75, 0.1]], 0.04), FM([[-0.75, 0.16], [-0.3, 0.14], [-0.3, 0.2], [-0.75, 0.22]], 0.04), FM([[0.75, 0.04], [0.3, 0.02], [0.3, 0.08], [0.75, 0.1]], 0.04), FM([[0.75, 0.16], [0.3, 0.14], [0.3, 0.2], [0.75, 0.22]], 0.04)], "c1", 11, { ink: 0, shade: false })], { c1: "#2f6db0" }),
  acc("AC_heartsticker", "cheek heart sticker", ["kid", "cute", "festival"], [L([M(heart(-0.55, 0.16, 0.1), heart(0.18, 0.18, 0.1), heart(0.42, 0.18, 0.07), null)], "c1", 11.5, { ink: 0.4 })], { c1: "#e8609a" }),
  acc("AC_pacifier", "pacifier", ["baby"], [L([M(ell(0, 0.36, 0.22, 0.09, 14), ell(0.38, 0.36, 0.2, 0.09, 14), R(0.9, 0.28, 0.98, 0.44), null)], "c1", 17, { ink: 0.6 }), ST([M(ell(0, 0.45, 0.08, 0.06, 10), ell(0.38, 0.45, 0.08, 0.06, 10), ell(1.04, 0.36, 0.06, 0.08, 10), null)], "c1", 17.2, 0.03)], { c1: "#8fc4e8" }),
  acc("AC_gumbubble", "bubble-gum bubble", ["kid", "teen", "comedy"], [L([M(ell(0.02, 0.4, 0.22, 0.2, 18), ell(0.44, 0.4, 0.2, 0.2, 18), ell(1.0, 0.38, 0.18, 0.2, 18), null)], "c1", 17, { ink: 0.6 }), L([M(ell(-0.06, 0.32, 0.05, 0.04, 8), ell(0.36, 0.32, 0.05, 0.04, 8), ell(0.94, 0.3, 0.04, 0.04, 8), null)], "white", 17.3, { ink: 0, shade: false })], { c1: "#f28fb8" }),
  acc("AC_grassstem", "grass stem", ["farmer", "country", "relaxed"], [ST([M([[0.1, 0.36], [0.5, 0.3], [0.8, 0.18]], [[0.5, 0.36], [0.85, 0.3], [1.1, 0.18]], [[0.9, 0.36], [1.2, 0.3], [1.4, 0.2]], null, false)], "c1", 17, 0.03), L([M([[0.8, 0.18], [0.88, 0.1], [0.92, 0.16]], [[1.1, 0.18], [1.18, 0.1], [1.22, 0.16]], [[1.4, 0.2], [1.48, 0.12], [1.52, 0.18]], null)], "c1", 17.1, { ink: 0.4 })], { c1: "#8aa23a" }),
];

// ---------------------------------------------------------------- ears (10)
const EAR: Part[] = [
  acc("AC_studs", "stud earrings", ["fashion", "simple"], [L(EARS((x, y) => ell(x, y + 0.03, 0.06, 0.06, 10)), "c1", 23, { ink: 0.5 })], { c1: "#e8e8f0" }),
  acc("AC_pearldrops", "pearl drop earrings", ["elegant", "formal"], [ST(EARS((x, y) => [[x, y], [x, y + 0.14]], false), "metal", 23, 0.03), L(EARS((x, y) => ell(x, y + 0.21, 0.085, 0.09, 12)), "white", 23.2, { ink: 0.6 })]),
  acc("AC_dangles", "long dangle earrings", ["fashion", "boho"], [ST(EARS((x, y) => [[x, y], [x, y + 0.22]], false), "metal", 23, 0.03), L(EARS((x, y) => [[x, y + 0.2], [x + 0.1, y + 0.36], [x, y + 0.54], [x - 0.1, y + 0.36]]), "c1", 23.2, { ink: 0.6 })], { c1: "#3fa79b" }),
  acc("AC_bighoops", "big hoop earrings", ["fashion", "1990s"], [ST(EARS((x, y) => ell(x, y + 0.2, 0.17, 0.2, 18)), "c1", 23, 0.045)], { c1: "#c9ccd4" }),
  acc("AC_earcuff", "ear cuff", ["punk", "fashion"], [ST([NEAR_EAR((x, y) => [[x - 0.08, y - 0.18], [x + 0.02, y - 0.3], [x + 0.1, y - 0.16]], false), NEAR_EAR((x, y) => [[x - 0.06, y - 0.06], [x + 0.03, y - 0.14], [x + 0.1, y - 0.04]], false)], "metal", 23, 0.05)]),
  acc("AC_earbuds", "wireless earbuds", ["modern", "teen", "music"], [L(EARS((x, y) => ell(x + (x < 0 ? 0.03 : -0.03), y - 0.02, 0.05, 0.06, 10)), "white", 23, { ink: 0.5 }), ST(EARS((x, y) => [[x, y + 0.04], [x, y + 0.14]], false), "white", 23.1, 0.03)]),
  acc("AC_hearingaid", "hearing aid", ["elder"], [L([NEAR_EAR((x, y) => [[x + 0.02, y - 0.16], [x + 0.1, y - 0.06], [x + 0.06, y + 0.06], [x, y]])], "c1", 23, { ink: 0.4 })], { c1: "#d9b89a" }),
  acc("AC_headset", "headset with mic", ["call-centre", "gamer", "pilot"], [ST([M(arc(185, 355, () => 1.08, 14), arc(190, 352, () => 1.08, 14), arc(200, 340, () => 1.06, 14), arc(185, 355, () => 1.08, 14), false)], "c1", 30.5, 0.05),
    L(EARS((x, y) => ell(x, y - 0.04, 0.09, 0.12, 12)), "c1", 30.6, { ink: 0.6 }), ST([M([[-0.98, 0.06], [-0.7, 0.36], [-0.32, 0.42]], [[-0.62, 0.06], [-0.1, 0.38], [0.24, 0.42]], [[-0.18, 0.06], [0.3, 0.36], [0.72, 0.42]], null, false)], "c1", 30.7, 0.03),
    L([M(ell(-0.3, 0.42, 0.05, 0.04, 8), ell(0.26, 0.42, 0.05, 0.04, 8), ell(0.74, 0.42, 0.05, 0.04, 8), null)], "c1", 30.8, { ink: 0.4 })], { c1: "#2e2a33" }),
  acc("AC_pencilear", "pencil behind the ear", ["artist", "carpenter", "office"], [L([NEAR_EAR((x, y) => [[x - 0.12, y - 0.3], [x + 0.18, y + 0.1], [x + 0.14, y + 0.14], [x - 0.16, y - 0.26]])], "c1", 26, { ink: 0.6 }), L([NEAR_EAR((x, y) => [[x - 0.12, y - 0.3], [x - 0.16, y - 0.26], [x - 0.22, y - 0.36], [x - 0.18, y - 0.38]])], "c2", 26.1, { ink: 0.5 })], { c1: "#f0c419", c2: "#e8a0b0" }),
  acc("AC_featherear", "feather earring", ["boho", "festival", "western"], [ST([NEAR_EAR((x, y) => [[x, y], [x, y + 0.12]], false)], "metal", 23, 0.03), L([NEAR_EAR((x, y) => [[x, y + 0.12], [x + 0.1, y + 0.26], [x + 0.07, y + 0.58], [x, y + 0.66], [x - 0.07, y + 0.58], [x - 0.1, y + 0.26]])], "c1", 23.2, { ink: 0.6 }),
    ST([NEAR_EAR((x, y) => [[x, y + 0.16], [x, y + 0.62]], false)], "c1Shade", 23.3, 0.018)], { c1: "#c9874a" }),
];

// ---------------------------------------------------------------- hair (12): on the crown, above the hair (z 26)
const hb = (r = 1.04): Multi => M(arc(200, 340, () => r, 14), arc(205, 345, () => r, 14), arc(195, 325, () => r, 14), arc(200, 340, () => r, 14), false);
const atNear = (f: (x: number, y: number) => P[]): Multi => setOther(M(f(-0.62, -0.68), f(-0.45, -0.75), f(-0.3, -0.82), null), () => M(f(0.62, -0.68), f(0.7, -0.66), null, null));
const bow = (x: number, y: number, s = 1): P[] => [[x, y], [x - 0.2 * s, y - 0.12 * s], [x - 0.22 * s, y + 0.1 * s], [x, y], [x + 0.2 * s, y - 0.12 * s], [x + 0.22 * s, y + 0.1 * s]];
const HAIRACC: Part[] = [
  acc("AC_headband", "plain headband", ["school", "sport", "simple"], [ST([hb()], "c1", 26, 0.09)], { c1: "#3f7a9c" }),
  acc("AC_aliceband", "headband with bow", ["kid", "school", "cute"], [ST([hb()], "c1", 26, 0.08), L([atNear((x, y) => bow(x, y, 1))], "c1", 26.5, { ink: 0.6 }), L([atNear((x, y) => ell(x, y, 0.05, 0.05, 8))], "c1Shade", 26.6, { ink: 0.4 })], { c1: "#e0498b" }),
  acc("AC_hairclips", "pair of hair clips", ["kid", "teen", "simple"], [L([M(R(-0.7, -0.6, -0.42, -0.55), R(-0.5, -0.62, -0.24, -0.57), R(-0.4, -0.7, -0.14, -0.65), null), M(R(-0.66, -0.48, -0.38, -0.43), R(-0.46, -0.5, -0.2, -0.45), R(-0.34, -0.58, -0.08, -0.53), null)], "c1", 26, { ink: 0.5 })], { c1: "#f2d24b" }),
  acc("AC_hairsticks", "hair sticks", ["bun", "traditional", "elegant"], [ST([M([[-0.05, -0.9], [-0.55, -1.32]], [[-0.25, -0.9], [-0.7, -1.3]], [[-0.4, -0.85], [-0.85, -1.2]], [[-0.05, -0.85], [-0.55, -1.25]], false), M([[0.05, -0.9], [0.55, -1.32]], [[-0.1, -0.9], [0.35, -1.32]], [[-0.3, -0.88], [0.05, -1.3]], [[0.05, -0.85], [0.55, -1.25]], false)], "c1", -4.5, 0.045),
    L([M(ell(-0.55, -1.32, 0.05, 0.05, 8), ell(-0.7, -1.3, 0.05, 0.05, 8), ell(-0.85, -1.2, 0.05, 0.05, 8), ell(-0.55, -1.25, 0.05, 0.05, 8))], "c2", -4.4, { ink: 0.4 })], { c1: "#3a2a24", c2: "#c0353a" }),
  acc("AC_hairfeather", "feather in the hair", ["boho", "festival", "adventurer"], [L([atNear((x, y) => [[x, y + 0.08], [x - 0.12, y - 0.2], [x - 0.22, y - 0.5], [x - 0.18, y - 0.56], [x - 0.04, y - 0.3], [x + 0.04, y]])], "c1", 26, { ink: 0.5 }), ST([atNear((x, y) => [[x, y + 0.06], [x - 0.18, y - 0.5]])], "c1Shade", 26.2, 0.015)], { c1: "#5ab0a0" }),
  acc("AC_butterflyclip", "butterfly clip", ["kid", "1990s", "cute"], [L([atNear((x, y) => [[x, y], [x - 0.2, y - 0.16], [x - 0.18, y + 0.02], [x, y], [x + 0.2, y - 0.16], [x + 0.18, y + 0.02], [x, y], [x + 0.14, y + 0.16], [x - 0.14, y + 0.16]])], "c1", 26, { ink: 0.6 }), ST([atNear((x, y) => [[x, y - 0.1], [x, y + 0.12]])], "c2", 26.2, 0.03)], { c1: "#a87ad8", c2: "#2e2a33" }),
  acc("AC_shadesonhead", "sunglasses on the head", ["summer", "cool", "beach"], [L([M(rr(-0.3, -0.74, 0.18, 0.09, 0.05), rr(-0.02, -0.78, 0.15, 0.09, 0.05), rr(0.42, -0.82, 0.12, 0.08, 0.04), rr(-0.3, -0.7, 0.17, 0.08, 0.04)), M(rr(0.3, -0.74, 0.18, 0.09, 0.05), rr(0.44, -0.76, 0.18, 0.09, 0.05), null, rr(0.3, -0.7, 0.17, 0.08, 0.04))], "c1", 26, { ink: 0.7 }), ST([M([[-0.12, -0.76], [0.12, -0.76]], [[0.13, -0.78], [0.26, -0.78]], null, null, false)], "c1", 26.1, 0.03)], { c1: "#2a2230" }),
  acc("AC_foreheadgoggles", "goggles on the forehead", ["steampunk", "pilot", "inventor"], [ST([hb(1.03)], "c2", 26, 0.08),
    L([M(ell(-0.3, -0.68, 0.17, 0.14, 14), ell(-0.05, -0.72, 0.15, 0.14, 14), ell(0.42, -0.78, 0.1, 0.13, 12), null), M(ell(0.3, -0.68, 0.17, 0.14, 14), ell(0.42, -0.7, 0.17, 0.14, 14), null, null)], "c1", 26.3, { ink: 0.7 }),
    L([M(ell(-0.3, -0.68, 0.1, 0.08, 12), ell(-0.05, -0.72, 0.09, 0.08, 12), ell(0.42, -0.78, 0.06, 0.08, 12), null), M(ell(0.3, -0.68, 0.1, 0.08, 12), ell(0.42, -0.7, 0.1, 0.08, 12), null, null)], "rgba(150,200,215,0.9)", 26.4, { ink: 0.4, shade: false })], { c1: "#b5862a", c2: "#5a3b26" }),
  acc("AC_ribbonband", "ribbon tied in the hair", ["vintage", "cute", "1960s"], [ST([hb(1.05)], "c1", 26, 0.07), L([M(bow(0.0, -0.98, 1.3), bow(0.15, -0.98, 1.2), bow(-0.2, -1.0, 0.9), bow(0.0, -0.95, 1.3))], "c1", 26.5, { ink: 0.6 }),
    L([M([[-0.04, -0.98], [0.04, -0.98], [0.22, -0.7], [0.12, -0.7]], [[0.12, -0.98], [0.18, -0.98], [0.34, -0.72], [0.26, -0.7]], null, [[-0.04, -0.95], [0.04, -0.95], [0.18, -0.6], [0.08, -0.6]])], "c1", 26.4, { ink: 0.5 })], { c1: "#d03a4a" }),
  acc("AC_haircomb", "jewelled hair comb", ["elegant", "wedding", "period"], [L([atNear((x, y) => rr(x, y, 0.2, 0.06, 0.03))], "metal", 26, { ink: 0.5 }), L([atNear((x, y) => ell(x - 0.1, y - 0.01, 0.03, 0.03, 8)), atNear((x, y) => ell(x + 0.02, y - 0.03, 0.035, 0.035, 8)), atNear((x, y) => ell(x + 0.12, y - 0.01, 0.03, 0.03, 8))], "c1", 26.2, { ink: 0.3 })], { c1: "#5ac8e0" }),
  acc("AC_starclips", "star hair clips", ["kid", "party", "cute"], [L([atNear((x, y) => star(x, y, 0.08)), atNear((x, y) => star(x + 0.22, y - 0.1, 0.07))], "c1", 26, { ink: 0.5 })], { c1: "#f2d24b" }),
  acc("AC_scrunchie", "scrunchie", ["1990s", "ponytail", "casual"], [L([M(null, ell(-0.92, -0.32, 0.12, 0.15, 18), ell(-0.98, -0.4, 0.12, 0.15, 18), ell(0, -0.55, 0.22, 0.12, 18))], "c1", 22.5, { ink: 0.6 })], { c1: "#e86b8a" }),
];

// ---------------------------------------------------------------- neck (18): torso space, wrapped around the body
const W = (p: P[], closed = true) => wrap(p, closed);
const chainV = (d = 0.3, w = 0.32): P[] => [[-w, -0.05], [-w * 0.6, d * 0.6], [0, d], [w * 0.6, d * 0.6], [w, -0.05]];
const along = (pts: P[], n: number, f: (x: number, y: number, i: number) => P[]): Multi[] => { const o: Multi[] = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, k = t * (pts.length - 1), a = Math.floor(k), u = k - a, p = pts[a], q = pts[Math.min(a + 1, pts.length - 1)]; o.push(W(f(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, i))); } return o; };
const NECK: Part[] = [
  acc("AC_pearls", "pearl necklace", ["elegant", "grandma", "formal"], [L(along(chainV(0.28), 11, (x, y) => ell(x, y, 0.05, 0.05 * AS * 1.4, 10)), "white", 5, { ink: 0.4 })], {}, "torso"),
  acc("AC_goldchain", "gold chain", ["bling", "rapper", "fashion"], [ST([W(chainV(0.36), false)], "metal", 5, 0.05), ST([W(chainV(0.36), false)], "metalShade", 5.1, 0.015)], {}, "torso"),
  acc("AC_locket", "locket pendant", ["vintage", "romantic"], [ST([W(chainV(0.3, 0.28), false)], "metal", 5, 0.015), L([W(ell(0, 0.36, 0.07, 0.07 * AS * 1.4, 12))], "metal", 5.2, { ink: 0.5 }), L([W(heart(0, 0.36, 0.035, AS * 1.4))], "metalShade", 5.3, { ink: 0 })], {}, "torso"),
  acc("AC_medal", "medal on a ribbon", ["champion", "military", "sport"], [L([W([[-0.3, -0.06], [-0.18, -0.06], [0.02, 0.34], [-0.06, 0.36]]), W([[0.3, -0.06], [0.18, -0.06], [-0.02, 0.34], [0.06, 0.36]])], "c1", 5, { ink: 0.5 }), L([W(ell(0, 0.42, 0.1, 0.1 * AS * 1.4, 14))], "metal", 5.2, { ink: 0.6 }), L([W(star(0, 0.42, 0.05, 5, 0.45, AS * 1.4))], "metalShade", 5.3, { ink: 0 })], { c1: "#2f6db0" }, "torso"),
  acc("AC_bowtie", "bow tie", ["formal", "waiter", "nerd"], [L([W([[0, 0.14], [-0.26, 0.04], [-0.26, 0.24], [0, 0.14], [0.26, 0.04], [0.26, 0.24]])], "c1", 5, { ink: 0.6 }), L([W(R(-0.05, 0.09, 0.05, 0.19))], "c1Shade", 5.1, { ink: 0.4 })], { c1: "#c0353a" }, "torso"),
  acc("AC_necktie", "necktie", ["office", "formal", "school"], [L([W([[-0.07, 0.0], [0.07, 0.0], [0.05, 0.06], [0.12, 0.6], [0, 0.72], [-0.12, 0.6], [-0.05, 0.06]])], "c1", 5, { ink: 0.6 }), L([W([[-0.07, 0.0], [0.07, 0.0], [0.05, 0.07], [-0.05, 0.07]])], "c1Shade", 5.1, { ink: 0.5 }), ST([W([[-0.1, 0.3], [0.1, 0.24]], false), W([[-0.11, 0.46], [0.11, 0.4]], false)], "c2", 5.2, 0.025)], { c1: "#2f4a7c", c2: "#e2b64a" }, "torso"),
  acc("AC_lanyard", "lanyard with ID card", ["office", "conference", "staff"], [ST([W([[-0.3, -0.06], [-0.06, 0.42]], false), W([[0.3, -0.06], [0.06, 0.42]], false)], "c1", 5, 0.04), L([W(R(-0.14, 0.42, 0.14, 0.64))], "white", 5.2, { ink: 0.6 }), L([W(R(-0.1, 0.46, -0.01, 0.56))], "c1", 5.3, { ink: 0 }), ST([W([[0.02, 0.48], [0.1, 0.48]], false), W([[0.02, 0.54], [0.1, 0.54]], false)], "dark", 5.3, 0.015)], { c1: "#c0353a" }, "torso"),
  acc("AC_camera", "camera on a strap", ["tourist", "photographer"], [ST([W([[-0.36, -0.06], [-0.28, 0.4]], false), W([[0.36, -0.06], [0.28, 0.4]], false)], "dark", 5, 0.04), L([W(R(-0.3, 0.38, 0.3, 0.62))], "c1", 5.2, { ink: 0.7 }), L([W(ell(0, 0.5, 0.11, 0.11 * AS * 1.6, 14))], "dark", 5.3, { ink: 0.5 }), L([W(ell(0, 0.5, 0.06, 0.06 * AS * 1.6, 10))], "rgba(120,170,210,0.9)", 5.4, { ink: 0, shade: false }), L([W(R(0.14, 0.4, 0.24, 0.44))], "white", 5.3, { ink: 0 })], { c1: "#3a3d4a" }, "torso"),
  acc("AC_whistle", "whistle on a cord", ["coach", "referee", "lifeguard"], [ST([W(chainV(0.36, 0.3), false)], "c1", 5, 0.025), L([W([[-0.08, 0.36], [0.14, 0.36], [0.14, 0.44], [0.0, 0.46], [-0.08, 0.44]])], "metal", 5.2, { ink: 0.5 })], { c1: "#c0353a" }, "torso"),
  acc("AC_choker", "choker", ["fashion", "goth", "1990s"], [L([W([[-0.42, 0.0], [0, 0.08], [0.42, 0.0], [0.42, 0.06], [0, 0.14], [-0.42, 0.06]])], "c1", 5, { ink: 0.5 }), L([W([[0, 0.12], [0.06, 0.18], [0, 0.26], [-0.06, 0.18]])], "metal", 5.2, { ink: 0.4 })], { c1: "#1d1a1c" }, "torso"),
  acc("AC_neckbandana", "neck bandana", ["western", "scout", "biker"], [L([W([[-0.36, -0.06], [0.36, -0.06], [0.0, 0.34]])], "c1", 5, { ink: 0.6 }), L([W(ell(0, 0.0, 0.08, 0.05, 10))], "c1Shade", 5.2, { ink: 0.5 })], { c1: "#c0353a" }, "torso"),
  acc("AC_jabot", "lace jabot", ["18th-century", "judge", "period"], [L([W([[-0.14, -0.04], [0.14, -0.04], [0.2, 0.12], [0.14, 0.14], [0.22, 0.3], [0.14, 0.32], [0.18, 0.46], [0, 0.5], [-0.18, 0.46], [-0.14, 0.32], [-0.22, 0.3], [-0.14, 0.14], [-0.2, 0.12]])], "white", 5, { ink: 0.6 }), ST([W([[-0.12, 0.14], [0.12, 0.14]], false), W([[-0.14, 0.31], [0.14, 0.31]], false)], "whiteShade", 5.1, 0.02)], {}, "torso"),
  acc("AC_lei", "flower lei", ["hawaii", "beach", "celebration"], [L(along([[-0.42, -0.06], [-0.3, 0.3], [0, 0.48], [0.3, 0.3], [0.42, -0.06]], 11, (x, y, i) => ell(x, y, 0.09, 0.09 * AS * 1.4, 10)), "c1", 5, { ink: 0.4 }),
    L(along([[-0.42, -0.06], [-0.3, 0.3], [0, 0.48], [0.3, 0.3], [0.42, -0.06]], 11, (x, y) => ell(x, y, 0.03, 0.03 * AS * 1.4, 8)), "c2", 5.1, { ink: 0 })], { c1: "#e86b8a", c2: "#f2d24b" }, "torso"),
  acc("AC_amulet", "gem amulet", ["fantasy", "wizard", "mystic"], [ST([W(chainV(0.32, 0.3), false)], "metal", 5, 0.02), L([W([[0, 0.3], [0.1, 0.38], [0, 0.5], [-0.1, 0.38]])], "metal", 5.2, { ink: 0.6 }), L([W([[0, 0.33], [0.06, 0.38], [0, 0.46], [-0.06, 0.38]])], "c1", 5.3, { ink: 0, shade: false })], { c1: "#3fbf7f" }, "torso"),
  acc("AC_dogtags", "dog tags", ["military", "soldier"], [ST([W(chainV(0.34, 0.3), false)], "metal", 5, 0.015), L([W(R(-0.08, 0.34, 0.04, 0.5)), W(R(0.0, 0.36, 0.12, 0.52))], "metal", 5.2, { ink: 0.5 })], {}, "torso"),
  acc("AC_ruff", "Elizabethan ruff", ["16th-century", "royal", "period"], [L([M(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, k = i % 2 ? 0.86 : 1; return [Math.cos(a) * 1.0 * k, 0.06 + Math.sin(a) * 0.16 * k] as P; }),
    Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, k = i % 2 ? 0.86 : 1; return [0.06 + Math.cos(a) * 0.94 * k, 0.06 + Math.sin(a) * 0.16 * k] as P; }),
    Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, k = i % 2 ? 0.86 : 1; return [0.1 + Math.cos(a) * 0.72 * k, 0.06 + Math.sin(a) * 0.16 * k] as P; }),
    Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, k = i % 2 ? 0.86 : 1; return [Math.cos(a) * 1.0 * k, 0.06 + Math.sin(a) * 0.16 * k] as P; }))], "white", 5.6, { ink: 0.6 })], {}, "torso"),
  acc("AC_bolotie", "bolo tie", ["western", "ranch"], [ST([W([[-0.28, -0.06], [-0.04, 0.16], [-0.06, 0.6]], false), W([[0.28, -0.06], [0.04, 0.16], [0.06, 0.6]], false)], "dark", 5, 0.025), L([W(ell(0, 0.17, 0.08, 0.08 * AS * 1.6, 12))], "c1", 5.2, { ink: 0.6 }), L([W(R(-0.08, 0.6, -0.03, 0.66)), W(R(0.03, 0.6, 0.08, 0.66))], "metal", 5.2, { ink: 0.3 })], { c1: "#3fa7b0" }, "torso"),
  acc("AC_chunkybeads", "chunky bead necklace", ["boho", "fashion", "tribal"], [L(along(chainV(0.34, 0.34), 9, (x, y) => ell(x, y, 0.07, 0.07 * AS * 1.4, 10)), "c1", 5, { ink: 0.5 }), L(along(chainV(0.34, 0.34), 9, (x, y) => ell(x, y, 0.07, 0.07 * AS * 1.4, 10)).filter((_, i) => i % 2 === 1), "c2", 5.1, { ink: 0.5 })], { c1: "#e88a2a", c2: "#3f7a9c" }, "torso"),
];

// ---------------------------------------------------------------- torso (22)
const BEH: Partial<PartLayer> = { behind: true };
const WB = (p: P[], closed = true) => wrap(p, closed, "back");
/** a belt band all the way round (front + back halves) */
const beltRound = (y0: number, y1: number): Multi[] => [W(R(-1.2, y0, 1.2, y1)), WB(R(-1.2, y0, 1.2, y1))];
/** a diagonal strap from one shoulder to the opposite hip, continuing across the back */
const strapBack = (pts: P[]): Multi => WB(pts.map(([x, y]) => [-x, y] as P));
const TORSO: Part[] = [
  acc("AC_backpack", "backpack", ["school", "hiking", "travel"], [
    ST([W([[-0.55, -0.06], [-0.6, 0.78]], false), W([[0.55, -0.06], [0.6, 0.78]], false)], "c1Shade", 5, 0.08),
    L([M(null, rr(-1.0, 0.42, 0.28, 0.4, 0.14), rr(-0.86, 0.44, 0.42, 0.42, 0.16), null)], "c1", 4.8, { ink: 0.7, ...BEH }),
    L([M(null, null, null, rr(0, 0.44, 0.62, 0.42, 0.16))], "c1", 5, { ink: 0.7 }), L([M(null, null, null, rr(0, 0.62, 0.42, 0.18, 0.1))], "c1Shade", 5.1, { ink: 0.5 }), ST([M(null, null, null, [[-0.5, 0.2], [0, 0.12], [0.5, 0.2]], false)], "c2", 5.2, 0.03)], { c1: "#d0503a", c2: "#f2d24b" }, "torso"),
  acc("AC_messengerbag", "messenger bag", ["courier", "student", "travel"], [L([W([[-0.86, 0.02], [-0.72, -0.04], [0.92, 0.7], [0.82, 0.78]]), strapBack([[-0.86, 0.02], [-0.72, -0.04], [0.92, 0.7], [0.82, 0.78]])], "c1Shade", 5, { ink: 0.5 }),
    L([M(rr(0.86, 0.82, 0.3, 0.18, 0.06), rr(0.74, 0.82, 0.28, 0.18, 0.06), rr(0.1, 0.82, 0.3, 0.18, 0.06), null)], "c1", 5.3, { ink: 0.7 }), L([M(rr(0.86, 0.74, 0.3, 0.1, 0.05), rr(0.74, 0.74, 0.28, 0.1, 0.05), rr(0.1, 0.74, 0.3, 0.1, 0.05), null)], "c1Shade", 5.4, { ink: 0.5 }),
    L([M(null, null, null, rr(-0.86, 0.82, 0.3, 0.18, 0.06))], "c1", 5.3, { ink: 0.7 })], { c1: "#6a7f4a" }, "torso"),
  acc("AC_fannypack", "bum bag", ["1990s", "tourist", "festival"], [L(beltRound(0.78, 0.84), "dark", 5, { ink: 0.4 }), L([W(rr(0, 0.86, 0.36, 0.1, 0.05))], "c1", 5.2, { ink: 0.6 }), ST([W([[-0.3, 0.84], [0.3, 0.84]], false)], "metal", 5.3, 0.015)], { c1: "#a87ad8" }, "torso"),
  acc("AC_toolbelt", "tool belt", ["builder", "handyman", "work"], [L(beltRound(0.76, 0.84), "c1", 5, { ink: 0.5 }), L([W(R(-0.7, 0.8, -0.36, 1.02)), W(R(0.36, 0.8, 0.72, 1.0))], "c1Shade", 5.2, { ink: 0.6 }),
    ST([W([[0.5, 0.82], [0.44, 0.6]], false)], "dark", 5.1, 0.04), L([W(R(0.36, 0.56, 0.56, 0.62))], "metal", 5.15, { ink: 0.5 }), ST([W([[-0.6, 0.8], [-0.62, 0.66]], false), W([[-0.48, 0.8], [-0.46, 0.68]], false)], "c2", 5.1, 0.03)], { c1: "#8a5a34", c2: "#d0503a" }, "torso"),
  acc("AC_holster", "holster belt", ["western", "cowboy", "sheriff"], [L(beltRound(0.78, 0.86), "c1", 5, { ink: 0.5 }), L([W(R(-0.08, 0.77, 0.08, 0.87))], "metal", 5.1, { ink: 0.4 }),
    L([M([[0.82, 0.8], [1.06, 0.8], [1.04, 1.16], [0.88, 1.2]], [[0.78, 0.8], [0.98, 0.8], [0.96, 1.14], [0.82, 1.18]], [[-0.1, 0.82], [0.14, 0.82], [0.12, 1.18], [-0.04, 1.2]], [[-1.06, 0.8], [-0.82, 0.8], [-0.88, 1.2], [-1.04, 1.16]])], "c1Shade", 5.3, { ink: 0.6, hang: true })], { c1: "#6a4a2e" }, "torso"),
  acc("AC_bandolier", "bandolier", ["adventurer", "western", "soldier"], [L([W([[-0.86, 0.0], [-0.66, -0.06], [0.92, 0.78], [0.78, 0.86]]), strapBack([[-0.86, 0.0], [-0.66, -0.06], [0.92, 0.78], [0.78, 0.86]])], "c1", 5, { ink: 0.6 }),
    L(Array.from({ length: 7 }, (_, i) => { const t = 0.12 + i * 0.12, x = -0.76 + t * 1.6, y = -0.03 + t * 0.85; return W(R(x - 0.04, y - 0.06, x + 0.04, y + 0.02)); }), "metal", 5.2, { ink: 0.4 })], { c1: "#5a3b26" }, "torso"),
  acc("AC_pageantsash", "pageant sash", ["pageant", "celebration", "royal"], [L([W([[-0.82, -0.02], [-0.56, -0.08], [0.98, 0.76], [0.8, 0.9]]), strapBack([[-0.82, -0.02], [-0.56, -0.08], [0.98, 0.76], [0.8, 0.9]])], "c1", 5, { ink: 0.6 }), ST([W([[-0.74, 0.0], [0.86, 0.8]], false)], "c2", 5.2, 0.02), L([W([[0.78, 0.86], [0.98, 0.76], [1.0, 1.0], [0.9, 0.94], [0.84, 1.02]])], "c1", 5.1, { ink: 0.6 })], { c1: "#e0498b", c2: "#f2d24b" }, "torso"),
  acc("AC_nametag", "name tag sticker", ["office", "conference", "party"], [L([W(R(0.3, 0.24, 0.66, 0.42))], "white", 5, { ink: 0.6 }), L([W(R(0.3, 0.24, 0.66, 0.3))], "c1", 5.1, { ink: 0 }), ST([W([[0.36, 0.36], [0.6, 0.35]], false)], "dark", 5.2, 0.02)], { c1: "#c0353a" }, "torso"),
  acc("AC_pinbadges", "pin badges", ["teen", "punk", "collector"], [L([W(ell(0.38, 0.28, 0.09, 0.09 * AS * 1.4, 12))], "c1", 5, { ink: 0.5 }), L([W(ell(0.6, 0.36, 0.08, 0.08 * AS * 1.4, 12))], "c2", 5, { ink: 0.5 }), L([W(ell(0.42, 0.46, 0.07, 0.07 * AS * 1.4, 12))], "c3", 5, { ink: 0.5 }), L([W(star(0.38, 0.28, 0.05, 5, 0.45, AS * 1.4))], "white", 5.1, { ink: 0 })], { c1: "#2f6db0", c2: "#f2d24b", c3: "#3fa79b" }, "torso"),
  acc("AC_braces", "braces", ["1930s", "office", "farmer"], [ST([W([[-0.44, -0.06], [-0.38, 1.0]], false), W([[0.44, -0.06], [0.38, 1.0]], false)], "c1", 5, 0.06), ST([wrap([[-0.44, -0.06], [0, 0.4], [0.44, -0.06]], false, "back"), wrap([[0, 0.4], [0, 1.0]], false, "back")], "c1", 5, 0.06), L([W(R(-0.42, 0.94, -0.32, 1.02)), W(R(0.32, 0.94, 0.42, 1.02))], "metal", 5.1, { ink: 0.4 })], { c1: "#c0353a" }, "torso"),
  acc("AC_cape", "cape", ["superhero", "royal", "vampire", "fantasy"], [
    L([M([[-0.95, -0.02], [0.95, -0.02], [1.32, 1.08], [0.6, 1.14], [0, 1.16], [-0.6, 1.14], [-1.32, 1.08]], [[-1.28, -0.02], [0.2, -0.02], [0.3, 0.6], [0.2, 1.04], [-1.3, 1.1]], [[-1.4, 0.0], [0.0, -0.04], [0.0, 1.0], [-1.0, 1.25], [-1.55, 1.1]], null)], "c1", 4.6, { ink: 0.7, ...BEH }),
    L([M(null, null, null, [[-1.2, -0.06], [1.2, -0.06], [1.3, 1.45], [0.4, 1.5], [-0.4, 1.5], [-1.3, 1.45]])], "c1", 5.4, { ink: 0.7 }), ST([M(null, null, null, [[-0.4, 0.2], [-0.5, 1.45]], false), M(null, null, null, [[0.4, 0.2], [0.5, 1.45]], false)], "c1Shade", 5.5, 0.03),
    L([W(ell(-0.36, 0.0, 0.07, 0.07 * AS * 1.4, 10)), W(ell(0.36, 0.0, 0.07, 0.07 * AS * 1.4, 10))], "metal", 5.2, { ink: 0.5 }), ST([W([[-0.36, 0.0], [0, 0.04], [0.36, 0.0]], false)], "metal", 5.1, 0.02)], { c1: "#b0283a" }, "torso"),
  acc("AC_quiver", "quiver of arrows", ["archer", "fantasy", "medieval"], [ST([W([[0.7, -0.06], [-0.8, 0.86]], false), WB([[-0.7, -0.06], [0.8, 0.86]], false)], "c1Shade", 5, 0.06),
    L([M([[0.92, -0.02], [1.08, -0.02], [1.28, -0.62], [1.12, -0.66]], [[0.8, -0.02], [0.96, -0.02], [1.18, -0.6], [1.02, -0.64]], null, null)], "c1", 4.5, { ink: 0.6, ...BEH }),
    ...[0, 1, 2].map((k) => L([M([[1.16 + k * 0.07, -0.6], [1.12 + k * 0.07, -0.74], [1.19 + k * 0.07, -0.79], [1.23 + k * 0.07, -0.63]], [[1.06 + k * 0.07, -0.58], [1.02 + k * 0.07, -0.72], [1.09 + k * 0.07, -0.77], [1.13 + k * 0.07, -0.61]], null, null)], "c2", 4.55, { ink: 0.5, ...BEH })),
    L([M(null, [[-1.2, -0.3], [-0.96, -0.4], [-0.7, 0.9], [-0.9, 0.96]], [[-1.0, -0.36], [-0.72, -0.42], [-0.5, 0.86], [-0.72, 0.92]], null)], "c1", 4.7, { ink: 0.6, ...BEH }),
    L([M(null, null, null, [[-0.55, -0.4], [-0.82, -0.3], [0.5, 0.95], [0.72, 0.86]])], "c1", 5.3, { ink: 0.6 }), L([M(null, null, null, [[-0.5, -0.45], [-0.74, -0.58], [-0.88, -0.38], [-0.66, -0.3]])], "c2", 5.2, { ink: 0.5 })], { c1: "#7a5234", c2: "#c0353a" }, "torso"),
  acc("AC_swordbelt", "sword on a belt", ["knight", "pirate", "adventurer"], [L([W([[-1.2, 0.7], [1.2, 0.84], [1.2, 0.92], [-1.2, 0.78]]), strapBack([[-1.2, 0.7], [1.2, 0.84], [1.2, 0.92], [-1.2, 0.78]])], "c1", 5, { ink: 0.5 }),
    L([M([[-1.0, 0.74], [-0.86, 0.74], [-0.94, 1.5], [-1.04, 1.5]], [[-0.9, 0.74], [-0.76, 0.74], [-0.9, 1.48], [-1.0, 1.46]], [[-0.3, 0.76], [-0.16, 0.76], [-0.5, 1.46], [-0.62, 1.42]], [[0.86, 0.74], [1.0, 0.74], [1.04, 1.5], [0.94, 1.5]])], "c1Shade", 5.2, { ink: 0.6, hang: true }),
    L([M(R(-1.06, 0.66, -0.8, 0.72), R(-0.96, 0.66, -0.7, 0.72), R(-0.36, 0.68, -0.1, 0.74), R(0.8, 0.66, 1.06, 0.72))], "metal", 5.3, { ink: 0.5 }), ST([M([[-0.93, 0.66], [-0.93, 0.52]], [[-0.83, 0.66], [-0.83, 0.52]], [[-0.23, 0.68], [-0.2, 0.54]], [[0.93, 0.66], [0.93, 0.52]], false)], "dark", 5.3, 0.04)], { c1: "#4a3428" }, "torso"),
  acc("AC_lifevest", "life vest", ["boat", "sea", "rescue"], [L([W([[-0.9, -0.06], [-0.2, -0.06], [-0.12, 0.85], [-0.9, 0.85]]), W([[0.9, -0.06], [0.2, -0.06], [0.12, 0.85], [0.9, 0.85]])], "c1", 4.9, { ink: 0.6 }), L([wrap(R(-0.9, -0.06, 0.9, 0.85), true, "back")], "c1", 4.9, { ink: 0.6 }),
    ST([W([[-1.2, 0.3], [1.2, 0.3]], false), W([[-1.2, 0.6], [1.2, 0.6]], false)], "dark", 5.1, 0.05), L([W(R(-0.06, 0.26, 0.06, 0.34)), W(R(-0.06, 0.56, 0.06, 0.64))], "metal", 5.2, { ink: 0.4 })], { c1: "#f07a2a" }, "torso"),
  acc("AC_hivis", "hi-vis vest", ["construction", "traffic", "work"], [L([W([[-0.95, -0.06], [-0.3, -0.06], [-0.05, 0.4], [-0.05, 1.0], [-0.95, 1.0]]), W([[0.95, -0.06], [0.3, -0.06], [0.05, 0.4], [0.05, 1.0], [0.95, 1.0]]), wrap(R(-0.95, -0.06, 0.95, 1.0), true, "back")], "c1", 4.9, { ink: 0.5, shade: false }),
    L([W(R(-1.2, 0.6, 1.2, 0.68)), W(R(-1.2, 0.8, 1.2, 0.88)), wrap(R(-1.2, 0.6, 1.2, 0.68), true, "back"), wrap(R(-1.2, 0.8, 1.2, 0.88), true, "back")], "c2", 5.1, { ink: 0 })], { c1: "#d8e83a", c2: "#c9ccd4" }, "torso"),
  acc("AC_corsage", "corsage", ["prom", "wedding", "formal"], [L([W(ell(0.4, 0.3, 0.1, 0.1 * AS * 1.4, 10)), W(ell(0.52, 0.34, 0.09, 0.09 * AS * 1.4, 10)), W(ell(0.44, 0.4, 0.09, 0.09 * AS * 1.4, 10))], "c1", 5, { ink: 0.5 }), L([W([[0.48, 0.42], [0.62, 0.5], [0.52, 0.52]])], "c2", 4.9, { ink: 0.5 })], { c1: "#f2f0ea", c2: "#5c8a4f" }, "torso"),
  acc("AC_pocketwatch", "pocket watch chain", ["victorian", "gentleman", "steampunk"], [ST([W([[-0.12, 0.56], [0.1, 0.66], [0.36, 0.62]], false)], "metal", 5, 0.025), L([W(ell(-0.14, 0.56, 0.04, 0.04 * AS * 1.4, 8)), W(ell(0.38, 0.62, 0.05, 0.05 * AS * 1.4, 8))], "metal", 5.1, { ink: 0.4 })], {}, "torso"),
  acc("AC_pocketsquare", "pocket square", ["formal", "dapper"], [L([W([[0.36, 0.3], [0.46, 0.22], [0.52, 0.28], [0.6, 0.2], [0.64, 0.3]])], "c1", 5, { ink: 0.5 }), ST([W([[0.34, 0.3], [0.66, 0.3]], false)], "dark", 5.1, 0.02)], { c1: "#f2d24b" }, "torso"),
  acc("AC_radio", "shoulder radio", ["police", "security", "ranger"], [L([W(R(0.5, 0.04, 0.72, 0.24))], "c1", 5, { ink: 0.6 }), L([W(R(0.54, 0.08, 0.68, 0.14))], "c1Shade", 5.1, { ink: 0 }), ST([W([[0.68, 0.04], [0.7, -0.14]], false)], "c1", 5.1, 0.03), ST([W([[0.6, 0.24], [0.3, 0.5], [0.35, 0.8]], false)], "c1", 5.05, 0.02)], { c1: "#2e2a33" }, "torso"),
  acc("AC_ribbonbar", "ribbon bar", ["military", "veteran", "officer"], [L([0, 1, 2].flatMap((i) => [0, 1].map((j) => W(R(-0.72 + i * 0.14, 0.22 + j * 0.06, -0.6 + i * 0.14, 0.27 + j * 0.06)))), "c1", 5, { ink: 0.3 }),
    L([0, 1, 2].map((i) => W(R(-0.68 + i * 0.14, 0.22, -0.64 + i * 0.14, 0.33))), "c2", 5.1, { ink: 0 })], { c1: "#2f6db0", c2: "#c0353a" }, "torso"),
  acc("AC_sheriffstar", "sheriff star", ["western", "sheriff", "law"], [L([W(star(0.48, 0.32, 0.16, 6, 0.55, AS * 1.4))], "metal", 5, { ink: 0.6 }), L(Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return W(ell(0.48 + Math.cos(a) * 0.16, 0.32 + Math.sin(a) * 0.16 * AS * 1.4, 0.025, 0.025 * AS * 1.4, 6)); }), "metal", 5.1, { ink: 0.4 }),
    L([W(ell(0.48, 0.32, 0.05, 0.05 * AS * 1.4, 10))], "metalShade", 5.1, { ink: 0 })], {}, "torso"),
  acc("AC_ropecoil", "coil of rope", ["climber", "adventurer", "sailor"], [ST([W([[-0.8, -0.04], [-0.2, 0.3], [0.5, 0.72], [0.9, 0.9]], false), W([[-0.7, -0.08], [-0.1, 0.28], [0.6, 0.68], [0.96, 0.84]], false), W([[-0.9, 0.0], [-0.3, 0.34], [0.4, 0.76], [0.84, 0.96]], false)], "c1", 5, 0.05),
    ST([wrap([[-0.8, -0.04], [0.0, 0.4], [0.9, 0.9]], false, "back"), wrap([[-0.7, -0.08], [0.1, 0.36], [0.96, 0.84]], false, "back")], "c1", 5, 0.05)], { c1: "#c9a26a" }, "torso"),
];

const ENLARGE: Record<string, number> = { AC_pocketwatch: 1.6, AC_ribbonbar: 1.5, AC_sheriffstar: 1.35, AC_pinbadges: 1.45, AC_nametag: 1.3, AC_corsage: 1.45, AC_pocketsquare: 1.4, AC_radio: 1.3, AC_hearingaid: 1.5, AC_locket: 1.35, AC_dogtags: 1.3, AC_whistle: 1.35 };
for (const p of [...TORSO, ...NECK, ...EAR]) { const k = ENLARGE[p.id]; if (!k) continue;
  for (const v of ["front", "q", "side", "back"] as const) {
    const all = p.layers.flatMap((L) => L.shapes.map((m) => m[v]?.pts ?? [])).flat(); if (!all.length) continue;
    const cx = all.reduce((a, q) => a + q[0], 0) / all.length, cy = all.reduce((a, q) => a + q[1], 0) / all.length;
    for (const L of p.layers) { for (const m of L.shapes) { const sh0 = m[v]; if (sh0) m[v] = { ...sh0, pts: sh0.pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k] as P) }; } if (L.kind === "stroke" && L.width) L.width *= Math.sqrt(k); }
  }
}
const ONE_SIDED = new Set(["GL_monocle", "AC_eyepatch", "AC_heartsticker", "AC_grassstem", "AC_nosering", "AC_earcuff", "AC_hearingaid", "AC_pencilear", "AC_featherear",
  "AC_aliceband", "AC_hairclips", "AC_hairfeather", "AC_butterflyclip", "AC_haircomb", "AC_starclips", "AC_locket",
  "AC_messengerbag", "AC_holster", "AC_swordbelt", "AC_quiver", "AC_bandolier", "AC_pageantsash", "AC_pinbadges", "AC_sheriffstar", "AC_nametag", "AC_pocketsquare",
  "AC_corsage", "AC_radio", "AC_ribbonbar", "AC_pocketwatch", "AC_toolbelt", "AC_ropecoil", "AC_camera", "AC_lanyard"]);
// attachment points used by the renderer's generic rules (ear items go under hair from behind; face items follow the face)
const EAR_IDS = ["AC_studs", "AC_pearldrops", "AC_dangles", "AC_bighoops", "AC_earcuff", "AC_earbuds", "AC_hearingaid", "AC_pencilear", "AC_featherear"];
const FACE_IDS = ["AC_eyepatch", "AC_clownnose", "AC_surgicalmask", "AC_bandanamask", "AC_dominomask", "AC_nosering", "AC_bindi", "AC_facepaint", "AC_heartsticker", "AC_pacifier", "AC_gumbubble", "AC_grassstem"];
for (const p of [...EAR, ...FACE]) p.anchor = EAR_IDS.includes(p.id) ? "ear" : FACE_IDS.includes(p.id) ? "face" : p.anchor;
export const ACCESSORIES2: Part[] = [...GLASSES, ...FACE, ...EAR, ...HAIRACC, ...NECK, ...TORSO].map((p) => (ONE_SIDED.has(p.id) ? oneSided(p) : p));
for (const g of GLASSES) g.anchor = "face";
