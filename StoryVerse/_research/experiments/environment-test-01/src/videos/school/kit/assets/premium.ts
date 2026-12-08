// Premium costumes and finish upgrades (Phase 9H polish). Original designs, built from the finish toolkit (finish.ts)
// following the reference study (analysis/polish_refs/GARMENTS.md). Two parts:
//   1. upgrades of existing hand-made outfits (same ids, more finish: gold buttons, big buckles, trims, epaulettes...)
//   2. new hero costumes for royal, historical, military, fantasy and professional characters (adds to the library,
//      never replaces anything).
import { P, Multi, S, ell } from "../shape";
import { Part, PartLayer } from "../types";
import { OUTFITS, wrap } from "./outfits";
import { skirtExt, gownExt, robeExt } from "./wardrobe";
import { oneSided } from "../side";
import * as FIN from "./finish";

const L = (shapes: Multi[], fill: string | null, z = 1, extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, ...extra });
const W = (p: P[], closed = true) => wrap(p, closed);
const R = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const AS = 0.42;
const byId = (id: string) => OUTFITS.find((o) => o.id === id)!;
const addLayers = (id: string, layers: PartLayer[], ext: PartLayer[] = []) => { const o = byId(id); o.layers.push(...layers); o.outfit!.extend!.push(...ext); };
const dropLayers = (id: string, pred: (L: PartLayer) => boolean) => { const o = byId(id); o.layers = o.layers.filter((L) => !pred(L)); };

// ---------------------------------------------------------------- 1. upgrades of hand-made outfits
// sea captain coat (pirate captains): gold front piping, double gold buttons, big star buckle, gold hem trim + coat-tail trim
dropLayers("O_seacoat", (L) => L.fill === "metal");
addLayers("O_seacoat", [FIN.piping(0.42, 0.06, 1.06, "metal"), ...FIN.buttons2([-0.48, 0.48], [0.34, 0.5, 0.66], "metal", 0.045), ...FIN.bigBelt(0.8, "dark", "star")],
  [FIN.extHemTrim(1.27, 1.1, "metal", 0.8), FIN.pleats(3, 1.0, 1.3, 0.2)]);
// army uniform: epaulettes, gold buttons v2
dropLayers("O_uniform", (L) => L.fill === "metal" && L.z === 2);
addLayers("O_uniform", [...FIN.epaulettes("metal"), ...FIN.buttons2([0.0], [0.24, 0.4, 0.56, 0.72], "metal", 0.042)]);
// victorian waistcoat: bead watch chain + pocket welts, gold buttons v2
dropLayers("O_waistcoat", (L) => L.fill === "metal");
addLayers("O_waistcoat", [...FIN.watchChain("metal"), ...FIN.buttons2([0.02], [0.52, 0.66, 0.8, 0.94], "metal", 0.04)]);
// medieval tunic: wavy embroidery band at the hem of the skirt
addLayers("O_tunic", [], [FIN.extHemTrim(1.18, 1.05, "c2", 0.72)]);
// long coat: tone pleats on the coat skirt
addLayers("O_longcoat", [], [FIN.pleats(3, 1.0, 1.32, 0.3)]);
// lab coat: back vent and side seams (tone lines)
addLayers("O_labcoat", [], [FIN.pleats(2, 1.0, 1.3, 0.2, "whiteShade")]);

// ---------------------------------------------------------------- 2. new hero costumes
const OUT = (id: string, name: string, tags: string[], torso: string, layers: PartLayer[], extend: PartLayer[], defaults: Record<string, string>, period: string[]): Part =>
  oneSided({ id, category: "outfit", name, tags, layers, outfit: { torso, extend }, defaults, period });
/** ermine: white fur band with small black tails */
const ermine = (pts: P[], tails: [number, number][]): PartLayer[] => [L([W(pts)], "white", 3.5, { ink: 0.6 }),
  L(tails.map(([x, y]) => W([[x, y - 0.03], [x + 0.02, y + 0.03], [x - 0.02, y + 0.03]])), "dark", 3.55, { ink: 0 })];
/** per-view gown extension sized for royal gowns (wider, longer, with a short train in profile) */
const royalExt = (): PartLayer[] => [...gownExt(), FIN.extPanel(0.62, 1.95, 0.16, 0.42, "c3"), FIN.pleats(6, 1.0, 1.9, 1.4), FIN.extHemTrim(1.88, 1.5, "metal", 1.05)];

export const PREMIUM: Part[] = [
  // royal gown: lace collar, dotted stomacher, gold waist trim, centre underskirt panel, embroidered hem, pleats
  OUT("O_royalgown", "royal gown", ["royal", "queen", "princess", "period", "formal"], "c1", [
    L([W([[-0.46, -0.1], [0.46, -0.1], [0.4, 0.14], [-0.4, 0.14]])], "skin", 0.9, { ink: 0.6 }), ...FIN.stomacher("c3", "metal"), FIN.laceCollar("white", 7, 0.52),
    FIN.hemTrim(0.5, "metal", 0.06), FIN.wavyBand(0.62, "metal", 0.02), ...FIN.buttons2([0], [0.58], "c4", 0.06)],
    royalExt(), { c1: "#a3243a", c2: "#e2b64a", c3: "#f2ead8", c4: "#3a6fb0" }, ["16th-century", "18th-century", "fantasy", "victorian"]),
  // king's robe: ermine-trimmed mantle front, gold chain of office, centre panel
  OUT("O_kingrobe", "king's robe", ["royal", "king", "period", "fantasy"], "c1", [
    FIN.centrePanel("c3", 0.26, -0.1, 1.06), ...ermine([[-0.42, -0.12], [-0.2, -0.12], [-0.2, 1.06], [-0.4, 1.06]], [[-0.3, 0.2], [-0.32, 0.5], [-0.3, 0.8]]),
    ...ermine([[0.42, -0.12], [0.2, -0.12], [0.2, 1.06], [0.4, 1.06]], [[0.3, 0.2], [0.32, 0.5], [0.3, 0.8]]), ...ermine([[-0.9, -0.14], [0.9, -0.14], [0.86, 0.06], [-0.86, 0.06]], [[-0.6, -0.04], [-0.2, -0.02], [0.2, -0.02], [0.6, -0.04]]),
    L(Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = -0.36 + 0.72 * t, y = 0.08 + 0.16 * Math.sin(t * Math.PI); return W(ell(x, y, 0.03, 0.03 * AS * 1.6, 6)); }), "metal", 3.7, { ink: 0.3 }),
    L([W(ell(0, 0.3, 0.07, 0.07 * AS * 1.6, 12))], "metal", 3.75, { ink: 0.6 })],
    [...robeExt(), FIN.extPanel(1.0, 1.95, 0.22, 0.3, "c3"), FIN.extHemTrim(1.9, 1.08, "white", 0.8), FIN.pleats(4, 1.05, 1.9, 0.3)],
    { c1: "#8a1f2e", c2: "#e2b64a", c3: "#3a2a6a" }, ["medieval", "16th-century", "fantasy"]),
  // officer's dress uniform: epaulettes, gold frogging, gold buttons, sash belt, short coat tails with gold trim
  OUT("O_officer", "officer's dress uniform", ["military", "officer", "napoleonic", "parade", "period"], "c1", [
    ...FIN.neckV("white", 0.26, 0.18), L([W(R(-0.3, -0.12, 0.3, 0.02))], "c2", 2.2, { ink: 0.6 }), ...FIN.epaulettes("metal"), FIN.frogging(4, 0.22, 0.13, 0.46, "metal"),
    ...FIN.buttons2([-0.5, 0.5], [0.22, 0.35, 0.48, 0.61], "metal", 0.035), ...FIN.bigBelt(0.76, "c2", "plain"), FIN.hemTrim(0.95, "metal", 0.03)],
    [skirtExt(0.88, 1.18, 0.06, "c1", true), FIN.extHemTrim(1.15, 1.02, "metal", 0.7)],
    { c1: "#1f2f5a", c2: "#c0353a", c4: "#e2b64a" }, ["napoleonic", "19th-century", "modern"]),
  // knight surcoat over scale armour: lamellar rows, tabard with emblem, sword belt, tabard skirt
  OUT("O_knight", "knight's surcoat", ["knight", "medieval", "armour", "fantasy"], "c4", [
    ...FIN.lamellar("c4", 0.0, 0.95), L([W([[-0.52, -0.1], [0.52, -0.1], [0.56, 1.06], [-0.56, 1.06]]), wrap([[-0.52, -0.1], [0.52, -0.1], [0.56, 1.06], [-0.56, 1.06]], true, "back")], "c1", 1.8, { ink: 0.6, shade: true }),
    L([W([[0, 0.24], [0.16, 0.3], [0.16, 0.5], [0, 0.62], [-0.16, 0.5], [-0.16, 0.3]])], "c2", 2.0, { ink: 0.6 }), L([W(R(-0.03, 0.3, 0.03, 0.56)), W(R(-0.12, 0.36, 0.12, 0.42))], "c3", 2.05, { ink: 0 }),
    ...FIN.bigBelt(0.74, "dark", "plain")],
    [skirtExt(0.85, 1.3, 0.05, "c1", true), FIN.extHemTrim(1.25, 0.62, "c2", 0.5)],
    { c1: "#f2ead8", c2: "#b0283a", c3: "#f2ead8", c4: "#9aa3ad" }, ["medieval", "fantasy"]),
  // wizard robe: star-embroidered hem, gold front piping, rope belt, wide sleeves implied by a cape-collar
  OUT("O_wizardrobe", "wizard robe", ["wizard", "fantasy", "mage"], "c1", [
    L([W([[-0.7, -0.12], [0.7, -0.12], [0.6, 0.22], [0, 0.34], [-0.6, 0.22]])], "c1Shade", 2.2, { ink: 0.6, shade: true }), FIN.piping(0.04, 0.3, 1.06, "metal"),
    L([W(R(-1.2, 0.62, 1.2, 0.68))], "c2", 2.6, { ink: 0.4 }), L([W([[0.1, 0.65], [0.16, 0.95], [0.1, 0.98]], false), W([[0.14, 0.65], [0.24, 0.92]], false)], "c2", 2.65, { kind: "stroke", width: 0.03 }),
    L([[-0.6, 0.45], [0.55, 0.4], [-0.4, 0.85], [0.5, 0.86]].map(([x, y]) => W(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? 0.03 : 0.07; return [x + Math.cos(a) * q, y + Math.sin(a) * q * AS * 1.6] as P; }))), "metal", 2.5, { ink: 0 })],
    [...robeExt(), FIN.extHemTrim(1.86, 1.08, "metal", 0.8), FIN.pleats(4, 1.05, 1.9, 0.3)],
    { c1: "#3b2f7a", c2: "#c9a24a" }, ["fantasy", "medieval"]),
  // court scholar robe: white cross-collar, wide waist sash, horizontal seam above the hem
  OUT("O_courtrobe", "court scholar robe", ["scholar", "court", "traditional", "period"], "c1", [
    FIN.crossCollar("white"), FIN.sashBand(0.56, "c2", 0.14), L([W(R(-0.08, 0.7, 0.08, 1.06))], "c2", 2.7, { ink: 0.4 })],
    [...robeExt(), FIN.extHemTrim(1.6, 1.06, "c1Shade", 0.78), FIN.extHemTrim(1.9, 1.08, "c2", 0.8)],
    { c1: "#2f4f8a", c2: "#c9a24a" }, ["period", "medieval"]),
  // ringmaster tailcoat: red tailcoat, gold frogging, white plastron, tails
  OUT("O_ringmaster", "ringmaster tailcoat", ["circus", "showman", "victorian", "performer"], "c1", [
    FIN.centrePanel("white", 0.2, -0.1, 0.7), L([W([[-0.04, -0.06], [0.04, -0.06], [0.08, 0.06], [-0.08, 0.06]])], "dark", 2.3, { ink: 0.4 }),
    FIN.frogging(4, 0.2, 0.14, 0.62, "metal"), ...FIN.buttons2([-0.32, 0.32], [0.2, 0.34, 0.48, 0.62], "metal", 0.035), FIN.hemTrim(0.96, "metal", 0.03)],
    [skirtExt(0.9, 1.45, 0.02, "c1", true), FIN.extHemTrim(1.4, 1.0, "metal", 0.7)],
    { c1: "#b0222f", c2: "#e2b64a" }, ["victorian", "modern"]),
  // pirate captain's coat v2: long coat with gold-piped lapels, big buckle, gold buttons, embroidered hem
  OUT("O_piratecoat", "pirate captain's coat", ["pirate", "captain", "1700s", "period"], "c1", [
    ...FIN.neckV("white", 0.36, 0.5), L([W([[0.06, -0.06], [0.52, -0.06], [0.46, 0.22], [0.22, 0.42], [0.08, 0.6]]), W([[-0.06, -0.06], [-0.52, -0.06], [-0.46, 0.22], [-0.22, 0.42], [-0.08, 0.6]])], "c1", 3, { ink: 0.7, shade: true }),
    FIN.piping(0.1, 0.6, 1.06, "metal"), ...FIN.buttons2([-0.3, 0.3], [0.62, 0.72], "metal", 0.04), ...FIN.bigBelt(0.8, "dark", "star"),
    L([W([[-0.9, 0.06], [-0.6, 0.0], [0.86, 0.7], [0.8, 0.86]])], "c2", 3.2, { ink: 0.6, shade: true })],
    [skirtExt(0.88, 1.42, 0.14, "c1", true), FIN.extHemTrim(1.38, 1.14, "metal", 0.8), FIN.pleats(3, 1.0, 1.4, 0.4)],
    { c1: "#8a1f2e", c2: "#3a2a20" }, ["1700s", "18th-century"]),
];
