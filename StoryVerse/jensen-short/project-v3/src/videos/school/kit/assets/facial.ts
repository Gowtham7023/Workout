// Facial hair, expansion batch 2 (Phase 9H). Original designs.
// Designs are authored ONCE in the front view (H01 head units: mouth at y 0.34, chin about 0.85). The three-quarter
// and side views are derived by wrapping each point around the face the same way the face anchors turn
// (q: about 20 degrees, eyes -0.04 / 0.5, mouth 0.34; side: profile, near half spread from the ear at 0 to the
// mouth line at 0.78, far half folded onto the profile), plus a forward "depth"
// for volume (beards stick out in profile). Facial hair is hidden from the back.
import { P, Multi, S, ell } from "../shape";
import { Part, PartLayer } from "../types";
import { plait, plaitZig } from "./hair";

const D2R = Math.PI / 180;
/** wrap a front-view point to the q / side view; t = forward depth of the hair at that point */
const wrap = (v: "q" | "side", [x, y]: P, t: number): P => {
  const cx = Math.max(-1, Math.min(1, x)), ex = x - cx, th = Math.asin(cx);
  if (v === "q") { const a = Math.min(th + 20 * D2R, 90 * D2R); let X = Math.sin(a); if (X < 0) X *= 0.7; return [X + ex * Math.cos(a) + t * Math.cos(th) * 0.3, y]; }
  // profile: the near half spreads from the ear (x 0) to the mouth line (0.78); the jaw stays back toward the neck
  const n = Math.min(cx, 0); return [0.78 * Math.pow(1 + n, 0.85) + t * Math.cos(Math.asin(n)), y];
};
const FM = (f: P[], t = 0.12, closed = true): Multi => ({ front: S(f, closed), q: S(f.map((p) => wrap("q", p, t)), closed), side: S(f.map((p) => wrap("side", p, t)), closed), back: null });
const mirror = (half: P[]): P[] => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y] as P)];
const L = (shapes: Multi[], fill: string, z: number, extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, shade: fill !== "stubble" && fill !== "stubbleHeavy", ...extra });
const flow = (lines: P[][], t = 0.14): PartLayer => ({ shapes: lines.map((l) => FM(l, t, false)), fill: "facialLine", z: 9.5, kind: "taper", width: 0.035, shade: false });
/** push the midpoints of an outline outward from its centre: a bushy, tufted edge */
const bumpy = (pts: P[], amp = 0.05): P[] => {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, o: P[] = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], dx = m[0] - cx, dy = m[1] - cy, l = Math.hypot(dx, dy) || 1; o.push(p, [m[0] + (dx / l) * amp, m[1] + (dy / l) * amp]); });
  return o;
};
type Kind = "round" | "point" | "square" | "fork";
/** a full beard outline (front view): sideburns from `top`, jaw, chin shape `kind` at depth B, cheek line, under-lip line */
const beard = (B: number, kind: Kind, o: { w?: number; top?: number; cheek?: number; under?: number } = {}): P[] => {
  const w = o.w ?? 1, t = o.top ?? -0.06, c = o.cheek ?? 0.18, u = o.under ?? 0.52, mid = 0.5 + (B - 1.16) * 0.3;
  const bot: P[] = kind === "point" ? [[-0.3 * w, B - 0.3], [0, B], [0.3 * w, B - 0.3]] : kind === "square" ? [[-0.52 * w, B], [0.52 * w, B]]
    : kind === "fork" ? [[-0.44 * w, B], [-0.2 * w, B - 0.02], [0, B - 0.3], [0.2 * w, B - 0.02], [0.44 * w, B]] : [[-0.36 * w, B - 0.06], [0, B], [0.36 * w, B - 0.06]];
  return [[-0.98 * w, t], [-0.92 * w, mid], [-0.64 * w, Math.min(0.98, B - 0.18)], ...bot, [0.64 * w, Math.min(0.98, B - 0.18)], [0.92 * w, mid], [0.98 * w, t],
    [0.84, c], [0.5, c + 0.24], [0.22, u], [0, u + 0.04], [-0.22, u], [-0.5, c + 0.24], [-0.84, c]];
};
/** moustache shapes (front view) */
const MO = {
  classic: [[-0.3, 0.3], [-0.1, 0.22], [0, 0.25], [0.1, 0.22], [0.3, 0.3], [0.2, 0.34], [0, 0.31], [-0.2, 0.34]] as P[],
  upturn: [[-0.36, 0.22], [-0.2, 0.24], [0, 0.27], [0.2, 0.24], [0.36, 0.22], [0.5, 0.12], [0.42, 0.28], [0.2, 0.34], [0, 0.32], [-0.2, 0.34], [-0.42, 0.28], [-0.5, 0.12]] as P[],
  handlebar: [[-0.04, 0.23], [-0.3, 0.23], [-0.56, 0.2], [-0.68, 0.1], [-0.62, 0.02], [-0.54, 0.06], [-0.6, 0.11], [-0.52, 0.17], [-0.3, 0.36], [0, 0.33], [0.3, 0.36], [0.52, 0.17], [0.6, 0.11], [0.54, 0.06], [0.62, 0.02], [0.68, 0.1], [0.56, 0.2], [0.3, 0.23], [0.04, 0.23]] as P[],
};
const part = (id: string, name: string, tags: string[], layers: PartLayer[]): Part => ({ id, category: "facialhair", name, tags, layers });
const beardL = (pts: P[], t = 0.16) => L([FM(pts, t)], "facial", 9);
const moL = (pts: P[], t = 0.08) => L([FM(pts, t)], "facial", 15);
const chinFlow = (B: number) => flow([[[-0.3, 0.7], [-0.34, B - 0.12]], [[0.3, 0.7], [0.34, B - 0.12]], [[0, 0.66], [0, B - 0.06]]]);

export const FACIAL2: Part[] = [
  part("FH_boxed", "short boxed beard", ["adult", "office", "modern"], [beardL(beard(0.98, "square", { w: 0.97 }), 0.1)]),
  part("FH_wizard", "long wizard beard", ["elder", "wizard", "fantasy"], [beardL(beard(1.95, "point", { w: 1.04 }), 0.22), flow([[[-0.3, 0.7], [-0.2, 1.3], [-0.06, 1.75]], [[0.3, 0.7], [0.2, 1.3], [0.06, 1.75]], [[0, 0.66], [0, 1.5]]])]),
  part("FH_forked", "forked beard", ["adult", "viking", "fantasy"], [beardL(beard(1.5, "fork"), 0.2), flow([[[-0.24, 0.7], [-0.3, 1.36]], [[0.24, 0.7], [0.3, 1.36]]])]),
  part("FH_braided", "braided beard", ["adult", "pirate", "fantasy"], [beardL(beard(1.0, "round"), 0.16), L([FM(plait(0, 0.9, 0, 1.7, 0.11, 5), 0.2)], "facial", 9.2), flow([plaitZig(0, 0.9, 0, 1.7, 0.2)], 0.2)]),
  part("FH_chinstrap", "chin strap", ["adult", "modern"], [L([FM([[-0.98, -0.06], [-0.92, 0.45], [-0.62, 0.88], [0, 1.02], [0.62, 0.88], [0.92, 0.45], [0.98, -0.06], [0.86, -0.06], [0.8, 0.42], [0.54, 0.76], [0, 0.88], [-0.54, 0.76], [-0.8, 0.42], [-0.86, -0.06]], 0.06)], "facial", 9)]),
  part("FH_chincurtain", "chin curtain", ["elder", "victorian", "1800s", "farmer"], [L([FM([[-0.98, -0.06], [-0.94, 0.5], [-0.64, 0.98], [0, 1.16], [0.64, 0.98], [0.94, 0.5], [0.98, -0.06], [0.82, 0.08], [0.74, 0.42], [0.46, 0.66], [0, 0.72], [-0.46, 0.66], [-0.74, 0.42], [-0.82, 0.08]], 0.12)], "facial", 9), chinFlow(1.12)]),
  part("FH_ducktail", "duck-tail beard", ["adult", "rugged"], [beardL(beard(1.36, "point"), 0.18), chinFlow(1.3)]),
  part("FH_bushy", "bushy beard", ["adult", "rugged", "outdoor"], [beardL(bumpy(beard(1.3, "round", { w: 1.14 }), 0.06), 0.22), flow([[[-0.5, 0.7], [-0.5, 1.1]], [[0.5, 0.7], [0.5, 1.1]], [[0, 0.7], [0, 1.2]], [[-0.8, 0.3], [-0.84, 0.7]], [[0.8, 0.3], [0.84, 0.7]]])]),
  part("FH_viking", "twin-braid beard", ["adult", "viking", "fantasy", "medieval"], [beardL(beard(1.02, "round"), 0.16), L([FM(plait(-0.3, 0.9, -0.36, 1.72, 0.1, 5), 0.2), FM(plait(0.3, 0.9, 0.36, 1.72, 0.1, 5), 0.2)], "facial", 9.2), flow([plaitZig(-0.3, 0.9, -0.36, 1.72, 0.2), plaitZig(0.3, 0.9, 0.36, 1.72, 0.2)], 0.2)]),
  part("FH_soulpatch", "soul patch", ["adult", "musician", "1950s"], [L([FM([[-0.07, 0.46], [0.07, 0.46], [0.0, 0.62]], 0.04)], "facial", 9)]),
  part("FH_chinpuff", "chin puff", ["adult", "quirky"], [L([FM(ell(0, 0.86, 0.2, 0.13, 14), 0.1)], "facial", 9)]),
  part("FH_anchor", "anchor beard", ["adult", "sailor", "villain"], [L([FM([[-0.62, 0.62], [-0.3, 0.7], [-0.14, 0.5], [0.14, 0.5], [0.3, 0.7], [0.62, 0.62], [0.4, 0.78], [0.12, 0.84], [0, 1.12], [-0.12, 0.84], [-0.4, 0.78]], 0.1)], "facial", 9), moL(MO.classic)]),
  part("FH_vandyke", "van dyke", ["adult", "17th-century", "artist", "villain"], [L([FM([[-0.16, 0.5], [0.16, 0.5], [0.22, 0.7], [0, 1.1], [-0.22, 0.7]], 0.12)], "facial", 9), moL(MO.upturn)]),
  part("FH_circle", "circle beard", ["adult", "office", "modern"], [L([FM([[-0.36, 0.3], [-0.24, 0.3], [-0.2, 0.5], [0, 0.6], [0.2, 0.5], [0.24, 0.3], [0.36, 0.3], [0.38, 0.55], [0.22, 0.82], [0, 0.88], [-0.22, 0.82], [-0.38, 0.55]], 0.08)], "facial", 9), moL([[-0.36, 0.3], [-0.2, 0.21], [0, 0.23], [0.2, 0.21], [0.36, 0.3], [0.2, 0.33], [0, 0.31], [-0.2, 0.33]])]),
  part("FH_neckbeard", "neck beard", ["adult", "comedy", "nerd"], [L([FM([[-0.86, 0.5], [-0.6, 0.98], [0, 1.12], [0.6, 0.98], [0.86, 0.5], [0.7, 0.74], [0.4, 0.9], [0, 0.94], [-0.4, 0.9], [-0.7, 0.74]], 0.04)], "facial", 9)]),
  part("FH_heavystubble", "five o'clock shadow", ["adult", "tired", "detective", "rugged"], [{ shapes: [FM([[-0.94, 0.0], [-0.8, 0.46], [-0.46, 0.76], [0, 0.84], [0.46, 0.76], [0.8, 0.46], [0.94, 0.0], [0.7, 0.18], [0.36, 0.17], [0, 0.15], [-0.36, 0.17], [-0.7, 0.18]], 0.02)], fill: "stubbleHeavy", z: 9, ink: 0 }]),
  part("FH_handlebar", "big handlebar", ["adult", "victorian", "circus", "1800s"], [moL(MO.handlebar)]),
  part("FH_pencil", "pencil moustache", ["adult", "1930s", "1940s", "suave"], [{ shapes: [FM([[-0.28, 0.27], [-0.1, 0.24], [0, 0.25], [0.1, 0.24], [0.28, 0.27]], 0.04, false)], fill: "facial", z: 15, kind: "taper", width: 0.045 }]),
  part("FH_horseshoe", "horseshoe moustache", ["adult", "biker", "1970s"], [moL([[-0.3, 0.2], [0, 0.18], [0.3, 0.2], [0.42, 0.3], [0.44, 0.86], [0.32, 0.87], [0.3, 0.36], [0, 0.3], [-0.3, 0.36], [-0.32, 0.87], [-0.44, 0.86], [-0.42, 0.3]])]),
  part("FH_droop", "long drooping moustache", ["adult", "elder", "wise", "fantasy"], [moL([[-0.3, 0.22], [0, 0.2], [0.3, 0.22], [0.38, 0.4], [0.42, 1.0], [0.35, 1.02], [0.3, 0.46], [0.2, 0.31], [0, 0.29], [-0.2, 0.31], [-0.3, 0.46], [-0.35, 1.02], [-0.42, 1.0], [-0.38, 0.4]])]),
  part("FH_chevron", "chevron moustache", ["adult", "1980s", "cop"], [moL([[-0.42, 0.2], [0, 0.13], [0.42, 0.2], [0.44, 0.33], [0.2, 0.34], [0, 0.32], [-0.2, 0.34], [-0.44, 0.33]])]),
  part("FH_imperial", "imperial", ["adult", "19th-century", "military", "royal"], [moL([[-0.3, 0.24], [0, 0.26], [0.3, 0.24], [0.48, 0.12], [0.56, 0.0], [0.58, 0.1], [0.5, 0.24], [0.3, 0.34], [0, 0.32], [-0.3, 0.34], [-0.5, 0.24], [-0.58, 0.1], [-0.56, 0.0], [-0.48, 0.12]]), L([FM([[-0.06, 0.48], [0.06, 0.48], [0.04, 0.72], [0, 0.78], [-0.04, 0.72]], 0.06)], "facial", 9)]),
  part("FH_english", "english moustache", ["adult", "1900s", "gentleman"], [moL([[-0.2, 0.24], [0, 0.22], [0.2, 0.24], [0.68, 0.21], [0.2, 0.3], [0, 0.28], [-0.2, 0.3], [-0.68, 0.21]])]),
  part("FH_dali", "upswept spikes", ["adult", "artist", "eccentric"], [moL([[-0.15, 0.25], [0, 0.23], [0.15, 0.25], [0.38, 0.14], [0.5, 0.02], [0.44, 0.16], [0.2, 0.31], [0, 0.29], [-0.2, 0.31], [-0.44, 0.16], [-0.5, 0.02], [-0.38, 0.14]], 0.06)]),
  part("FH_friendlychops", "friendly mutton chops", ["adult", "victorian", "1800s", "elder"], [L([FM([[-0.92, -0.3], [-1.0, 0.0], [-0.98, 0.45], [-0.7, 0.56], [-0.4, 0.42], [-0.3, 0.36], [0, 0.33], [0.3, 0.36], [0.4, 0.42], [0.7, 0.56], [0.98, 0.45], [1.0, 0.0], [0.92, -0.3], [0.84, 0.0], [0.7, 0.3], [0.4, 0.25], [0.2, 0.21], [0, 0.19], [-0.2, 0.21], [-0.4, 0.25], [-0.7, 0.3], [-0.84, 0.0]], 0.1)], "facial", 9)]),
  part("FH_longsideburns", "long sideburns", ["adult", "1970s", "rock"], [L([FM([[-0.92, -0.3], [-1.0, -0.3], [-0.98, 0.44], [-0.9, 0.46]], 0.02), FM([[0.92, -0.3], [1.0, -0.3], [0.98, 0.44], [0.9, 0.46]], 0.02)], "facial", 9)]),
  part("FH_longgoatee", "long goatee", ["adult", "wizard", "villain", "fantasy"], [L([FM([[-0.14, 0.5], [0.14, 0.5], [0.17, 0.8], [0.07, 1.42], [0, 1.5], [-0.07, 1.42], [-0.17, 0.8]], 0.14)], "facial", 9), flow([[[0, 0.6], [0, 1.36]]])]),
  part("FH_mountainman", "mountain-man beard", ["adult", "elder", "outdoor", "hermit"], [beardL(bumpy(beard(1.75, "round", { w: 1.1, top: -0.1 }), 0.08), 0.26), moL(bumpy(MO.classic, 0.03)), flow([[[-0.6, 0.7], [-0.62, 1.4]], [[0.6, 0.7], [0.62, 1.4]], [[-0.2, 0.7], [-0.24, 1.6]], [[0.2, 0.7], [0.24, 1.6]], [[-0.86, 0.2], [-0.95, 0.9]], [[0.86, 0.2], [0.95, 0.9]]], 0.2)]),
  part("FH_garibaldi", "garibaldi", ["adult", "19th-century", "explorer"], [beardL(bumpy(beard(1.38, "round", { w: 1.08 }), 0.035), 0.2), moL(MO.classic), chinFlow(1.3)]),
  part("FH_hipster", "full beard + handlebar", ["adult", "modern", "barista"], [beardL(beard(1.24, "round"), 0.18), moL(MO.handlebar.map(([x, y]) => [x * 0.86, y + 0.02] as P)), chinFlow(1.18)]),
  part("FH_balbo", "balbo", ["adult", "modern", "villain"], [L([FM([[-0.5, 0.5], [-0.2, 0.5], [0, 0.56], [0.2, 0.5], [0.5, 0.5], [0.56, 0.8], [0.3, 1.02], [0, 1.08], [-0.3, 1.02], [-0.56, 0.8]], 0.12)], "facial", 9), moL(MO.classic.map(([x, y]) => [x * 1.15, y - 0.02] as P))]),
  part("FH_shortbeard", "short trimmed beard", ["adult", "modern", "dad"], [beardL(beard(0.96, "round", { w: 0.97 }), 0.08), moL([[-0.34, 0.24], [0, 0.2], [0.34, 0.24], [0.3, 0.3], [0, 0.28], [-0.3, 0.3]], 0.05)]),
  part("FH_patchy", "patchy teen beard", ["teen", "young", "comedy"], [L([FM(ell(-0.82, 0.42, 0.1, 0.16, 10), 0.03), FM(ell(0.82, 0.42, 0.1, 0.16, 10), 0.03), FM(ell(0, 0.84, 0.12, 0.07, 10), 0.06), FM(ell(-0.4, 0.7, 0.07, 0.05, 8), 0.04)], "facial", 9, { ink: 0.5 }),
    { shapes: [FM([[-0.24, 0.27], [-0.06, 0.24]], 0.04, false), FM([[0.06, 0.24], [0.24, 0.27]], 0.04, false)], fill: "facial", z: 15, kind: "taper", width: 0.03 }]),
];
for (const f of FACIAL2) f.anchor = "face";
