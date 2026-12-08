// Hats, facial hair, glasses and head accessories (authored per view in H01 head units). Original designs.
import { P, Multi, S, ell, ViewKey } from "../shape";
import { Part, PartLayer } from "../types";
import { E, arc } from "./hair";
import { oneSided } from "../side";

const M = (f: P[] | null, q: P[] | null, s: P[] | null, b?: P[] | null, closed = true): Multi =>
  ({ front: f ? S(f, closed) : null, q: q ? S(q, closed) : null, side: s ? S(s, closed) : null, back: b === undefined ? (f ? S(f.map(([x, y]) => [-x, y] as P), closed) : null) : b ? S(b, closed) : null });
const L = (shapes: Multi[], fill: string | null, z: PartLayer["z"], extra: Partial<PartLayer> = {}): PartLayer => ({ shapes, fill, z, shade: fill !== null, ...extra });
const dome = (bot: number, top: number, w: number, cx = 0, n = 12): P[] => { const o: P[] = []; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; o.push([cx + Math.cos(a) * w, bot + Math.sin(a) * (bot - top)]); } return o; };
const box = (x0: number, y0: number, x1: number, y1: number, r = 0.06): P[] => [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]];
const shift = (pts: P[], dx: number, sx = 1): P[] => pts.map(([x, y]) => [x * sx + dx, y] as P);
/** covers for the hair mask: the head above a line (y) */
const coverAbove = (y: number, lift = 0): Multi => { const c: P[] = [[-1.3, y], ...arc(180, 0, () => 1.3, 10).map(([x, yy]) => [x, Math.min(yy, y) - lift] as P), [1.3, y]]; return M(c, c, c, c); };

// ---------------------------------------------------------------- hats
const cap = (): Part => {
  const crownF = [...dome(-0.42, -0.98, 1.0, 0, 14)], crownQ = shift(crownF, -0.04, 0.98), crownS = shift(crownF, -0.06, 0.97);
  return { id: "HT_cap", category: "hat", name: "baseball cap", tags: ["modern", "casual", "sport"], covers: coverAbove(-0.42),
    layers: [L([M(crownF, crownQ, crownS)], "c1", 30), L([M(ell(0, -0.42, 0.86, 0.11, 14), ell(0.36, -0.42, 0.82, 0.12, 14), [[0.6, -0.48], [1.5, -0.44], [1.52, -0.36], [0.62, -0.36]], null)], "c2", { front: 31, q: 31, side: 31 }),
      L([M([[-0.02, -0.98], [0.02, -0.98], [0.02, -0.9], [-0.02, -0.9]], [[0.06, -0.98], [0.1, -0.98], [0.1, -0.9], [0.06, -0.9]], [[-0.04, -0.98], [0.0, -0.98], [0.0, -0.9], [-0.04, -0.9]])], "c2", 31.5, { shade: false })],
    defaults: { c1: "#c8443c", c2: "#9e2f2a" } };
};
const beanie = (): Part => {
  const c = dome(-0.36, -1.02, 1.04, 0, 16), cuff = box(-1.08, -0.5, 1.08, -0.3, 0.08);
  const rib = (x: number): P[] => [[x, -0.95 + Math.abs(x) * 0.25], [x * 1.06, -0.56]];
  return { id: "HT_beanie", category: "hat", name: "beanie", tags: ["modern", "winter", "casual"], covers: coverAbove(-0.36),
    layers: [L([M(c, shift(c, -0.03, 0.97), shift(c, -0.05, 0.96))], "c1", 30), L([M(cuff, shift(cuff, -0.03, 0.97), shift(cuff, -0.05, 0.96))], "c1", 30.5),
      ...[-0.6, -0.2, 0.2, 0.6].map((x) => L([M(rib(x), rib(x * 0.9 + 0.08), rib(x * 0.8 - 0.02), rib(-x), false)], "c1Shade", 30.6, { kind: "stroke", width: 0.035, shade: false })),
      L([M(ell(0, -1.06, 0.18, 0.16, 12), ell(-0.04, -1.06, 0.18, 0.16, 12), ell(-0.1, -1.04, 0.18, 0.16, 12))], "c2", 31)],
    defaults: { c1: "#3f7a5a", c2: "#f1ece0" } };
};
const fedora = (): Part => {
  const crown: P[] = [[-0.66, -0.5], [-0.62, -1.1], [-0.2, -1.2], [0, -1.1], [0.2, -1.2], [0.62, -1.1], [0.66, -0.5]];
  const band = box(-0.66, -0.66, 0.66, -0.5, 0.02);
  return { id: "HT_fedora", category: "hat", name: "fedora", tags: ["1920s", "1940s", "detective", "formal"], covers: coverAbove(-0.5),
    layers: [L([M(ell(0, -0.5, 1.34, 0.14, 16), ell(0.04, -0.5, 1.3, 0.17, 16), ell(0.02, -0.5, 1.36, 0.12, 16))], "c1", 29.5),
      L([M(crown, shift(crown, 0.02), shift(crown, -0.02, 0.96))], "c1", 30), L([M(band, shift(band, 0.02), shift(band, -0.02, 0.96))], "c2", 30.5)],
    defaults: { c1: "#4a3a30", c2: "#8c3b4a" } };
};
const tophat = (): Part => {
  const crown: P[] = [[-0.56, -0.5], [-0.6, -1.5], [0.6, -1.5], [0.56, -0.5]];
  return { id: "HT_tophat", category: "hat", name: "top hat", tags: ["victorian", "formal", "1800s"], covers: coverAbove(-0.5),
    layers: [L([M(ell(0, -0.5, 1.06, 0.12, 16), ell(0.03, -0.5, 1.02, 0.15, 16), ell(0, -0.5, 1.08, 0.1, 16))], "c1", 29.5), L([M(crown, shift(crown, 0.03), shift(crown, 0, 0.94))], "c1", 30),
      L([M(box(-0.57, -0.72, 0.57, -0.56, 0.01), box(-0.54, -0.72, 0.6, -0.56, 0.01), box(-0.54, -0.72, 0.54, -0.56, 0.01))], "c2", 30.5)],
    defaults: { c1: "#2e2a36", c2: "#7a3048" } };
};
const tricorne = (): Part => {
  const f: P[] = [[-1.22, -0.66], [-0.7, -0.5], [0, -0.46], [0.7, -0.5], [1.22, -0.66], [0.9, -0.96], [0.4, -1.14], [0, -1.18], [-0.4, -1.14], [-0.9, -0.96]];
  const s: P[] = [[-1.0, -0.6], [-0.3, -0.48], [0.5, -0.48], [1.2, -0.66], [0.9, -0.98], [0.2, -1.18], [-0.6, -1.08], [-1.1, -0.86]];
  return { id: "HT_tricorne", category: "hat", name: "three-corner hat", tags: ["1700s", "pirate", "colonial"], covers: coverAbove(-0.5),
    layers: [L([M(f, shift(f, 0.04, 0.96), s)], "c1", 30), L([M([[-1.18, -0.66], [-0.7, -0.52], [0, -0.48], [0.7, -0.52], [1.18, -0.66]], shift([[-1.18, -0.66], [-0.7, -0.52], [0, -0.48], [0.7, -0.52], [1.18, -0.66]], 0.04, 0.96), [[-0.98, -0.62], [-0.3, -0.5], [0.5, -0.5], [1.18, -0.68]], undefined, false)], "c2", 30.5, { kind: "stroke", width: 0.06, shade: false })],
    defaults: { c1: "#2b3550", c2: "#e2b64a" } };
};
const crown = (): Part => {
  const c: P[] = [[-0.7, -0.62], [-0.78, -1.2], [-0.42, -0.94], [0, -1.28], [0.42, -0.94], [0.78, -1.2], [0.7, -0.62]];
  return { id: "HT_crown", category: "hat", name: "crown", tags: ["royal", "fantasy", "medieval"],
    layers: [L([M(c, shift(c, 0.06, 0.9), shift(c, -0.1, 0.7))], "metal", 30), L([M(ell(0, -0.78, 0.09, 0.09, 10), ell(0.08, -0.78, 0.08, 0.09, 10), ell(-0.04, -0.78, 0.06, 0.09, 10))], "c1", 30.5, { shade: false })],
    defaults: { c1: "#d03a4a" } };
};
const wizard = (): Part => {
  const f: P[] = [[-0.82, -0.52], [-0.3, -1.1], [0.1, -1.7], [0.44, -1.86], [0.24, -1.4], [0.5, -0.9], [0.82, -0.52]];
  return { id: "HT_wizard", category: "hat", name: "pointed hat", tags: ["fantasy", "wizard"], covers: coverAbove(-0.52),
    layers: [L([M(ell(0, -0.52, 1.3, 0.15, 16), ell(0.03, -0.52, 1.26, 0.18, 16), ell(0, -0.52, 1.32, 0.12, 16))], "c1", 29.5), L([M(f, shift(f, 0.02), shift(f, -0.06, 0.92))], "c1", 30),
      L([M(ell(-0.2, -0.86, 0.08, 0.08, 8), ell(-0.1, -0.86, 0.07, 0.08, 8), ell(-0.3, -0.86, 0.05, 0.08, 8))], "metal", 30.5, { shade: false })],
    defaults: { c1: "#4b3a8c" } };
};
const hardhat = (): Part => {
  const c = dome(-0.44, -1.06, 1.0, 0, 14);
  return { id: "HT_hardhat", category: "hat", name: "hard hat", tags: ["modern", "construction", "work"], covers: coverAbove(-0.44),
    layers: [L([M(ell(0, -0.44, 1.14, 0.1, 16), ell(0.06, -0.44, 1.14, 0.12, 16), [[-1.0, -0.5], [1.3, -0.48], [1.3, -0.4], [-1.0, -0.4]])], "c1", 29.5),
      L([M(c, shift(c, 0.02, 0.98), shift(c, -0.04, 0.98))], "c1", 30), L([M([[0, -1.04], [0, -0.48]], [[0.16, -1.04], [0.2, -0.48]], [[0.3, -1.0], [0.6, -0.5]], [[0, -1.04], [0, -0.48]], false)], "c1Shade", 30.5, { kind: "stroke", width: 0.06, shade: false })],
    defaults: { c1: "#f0b72e" } };
};
const bandana = (): Part => {
  const f: P[] = [[-1.0, -0.36], ...arc(190, 350, () => 1.06, 12), [1.0, -0.36], [0.6, -0.46], [0, -0.5], [-0.6, -0.46]];
  return { id: "HT_bandana", category: "hat", name: "bandana", tags: ["pirate", "casual", "worker"], covers: coverAbove(-0.42),
    layers: [L([M(f, shift(f, -0.03, 0.97), shift(f, -0.05, 0.96))], "c1", 30),
      L([M(null, [[-0.98, -0.2], [-1.3, 0.05], [-1.18, 0.2], [-0.96, -0.04]], [[-0.96, -0.2], [-1.36, 0.05], [-1.24, 0.24], [-0.94, -0.02]], [[0, -0.2], [-0.3, 0.2], [0.3, 0.2]])], "c1", { front: -4, q: 29, side: 29, back: 31 }),
      ...[[-0.5, -0.8], [0.1, -0.92], [0.6, -0.72], [-0.2, -0.62]].map(([x, y]) => L([M(ell(x, y, 0.06, 0.05, 8), ell(x * 0.96 - 0.03, y, 0.05, 0.05, 8), ell(x * 0.9 - 0.08, y, 0.04, 0.05, 8), ell(-x, y, 0.06, 0.05, 8))], "white", 30.5, { shade: false, ink: 0 }))],
    defaults: { c1: "#c0353a" } };
};
const strawhat = (): Part => {
  const c = dome(-0.5, -1.0, 0.7, 0, 12);
  return { id: "HT_straw", category: "hat", name: "straw sun hat", tags: ["summer", "farmer", "beach"], covers: coverAbove(-0.5),
    layers: [L([M(ell(0, -0.5, 1.5, 0.18, 18), ell(0.04, -0.5, 1.46, 0.22, 18), ell(0, -0.5, 1.52, 0.14, 18))], "c1", 29.5), L([M(c, shift(c, 0.03), shift(c, -0.03, 0.96))], "c1", 30),
      L([M(box(-0.7, -0.66, 0.7, -0.52, 0.02), box(-0.66, -0.66, 0.74, -0.52, 0.02), box(-0.7, -0.66, 0.66, -0.52, 0.02))], "c2", 30.5)],
    defaults: { c1: "#e3c57c", c2: "#c0353a" } };
};
const flatcap = (): Part => {
  const c: P[] = [[-1.04, -0.42], ...arc(190, 345, () => 1.07, 12), [1.08, -0.4], [1.3, -0.4]];
  return { id: "HT_flatcap", category: "hat", name: "flat cap", tags: ["1920s", "worker", "uncle"], covers: coverAbove(-0.42),
    layers: [L([M(c.slice(0, -1), shift(c.slice(0, -1), -0.03, 0.97), [[-1.0, -0.4], ...arc(195, 340, () => 1.06, 12), [1.42, -0.42], [1.4, -0.34]])], "c1", 30),
      L([M(ell(0, -0.42, 0.82, 0.09, 14), ell(0.3, -0.42, 0.8, 0.1, 14), null, null)], "c1Shade", 30.5)],
    defaults: { c1: "#6a5a48" } };
};
const crownCover = coverAbove(-0.9);
void crownCover;

// ---------------------------------------------------------------- facial hair
const beardFull = (): Part => {
  const f: P[] = [[-0.98, -0.06], [-0.86, 0.5], [-0.56, 0.98], [0, 1.16], [0.56, 0.98], [0.86, 0.5], [0.98, -0.06], [0.84, 0.18], [0.5, 0.42], [0.22, 0.5], [0, 0.56], [-0.22, 0.5], [-0.5, 0.42], [-0.84, 0.18]];
  const q: P[] = [[-0.6, 0.0], [-0.54, 0.5], [-0.2, 0.96], [0.34, 1.12], [0.86, 0.92], [1.02, 0.46], [0.98, 0.02], [0.84, 0.24], [0.56, 0.44], [0.34, 0.52], [0.1, 0.5], [-0.2, 0.4], [-0.44, 0.2]];
  const s: P[] = [[-0.1, 0.0], [-0.06, 0.5], [0.24, 0.96], [0.66, 1.1], [0.98, 0.82], [0.98, 0.46], [0.88, 0.4], [0.64, 0.5], [0.38, 0.4], [0.16, 0.2]];
  return { id: "FH_fullbeard", category: "facialhair", name: "full beard", tags: ["adult", "rugged", "pirate", "wizard"],
    layers: [L([M(f, q, s, null)], "facial", 9), L([M([[-0.3, 0.7], [-0.36, 0.9]], [[0.1, 0.7], [0.08, 0.9]], [[0.5, 0.7], [0.5, 0.9]], null, false), M([[0.3, 0.7], [0.36, 0.9]], [[0.5, 0.7], [0.56, 0.9]], [[0.74, 0.7], [0.8, 0.88]], null, false)], "facialLine", 9.5, { kind: "taper", width: 0.04, shade: false })] };
};
const stubble = (): Part => {
  const f: P[] = [[-0.94, 0.0], [-0.8, 0.46], [-0.46, 0.74], [0, 0.8], [0.46, 0.74], [0.8, 0.46], [0.94, 0.0], [0.7, 0.3], [0.3, 0.44], [0, 0.48], [-0.3, 0.44], [-0.7, 0.3]];
  return { id: "FH_stubble", category: "facialhair", name: "stubble", tags: ["adult", "casual"],
    layers: [{ shapes: [M(f, shift(f, 0.3, 0.8), shift(f, 0.5, 0.5), null)], fill: "stubble", z: 9, ink: 0 }] };
};
const goatee = (): Part => {
  const f: P[] = [[-0.16, 0.52], [0.16, 0.52], [0.2, 0.72], [0, 0.9], [-0.2, 0.72]];
  return { id: "FH_goatee", category: "facialhair", name: "goatee", tags: ["adult"], layers: [L([M(f, shift(f, 0.32, 0.8), shift(f, 0.72, 0.6), null)], "facial", 9)] };
};
const moustache = (style: "classic" | "curly" | "walrus"): Part => {
  const f: P[] = style === "walrus" ? [[-0.36, 0.22], [0, 0.18], [0.36, 0.22], [0.4, 0.42], [0.2, 0.36], [0, 0.4], [-0.2, 0.36], [-0.4, 0.42]]
    : style === "curly" ? [[-0.04, 0.24], [-0.3, 0.26], [-0.5, 0.18], [-0.56, 0.06], [-0.44, 0.12], [-0.3, 0.34], [0, 0.32], [0.3, 0.34], [0.44, 0.12], [0.56, 0.06], [0.5, 0.18], [0.3, 0.26], [0.04, 0.24]]
      : [[-0.3, 0.3], [-0.1, 0.22], [0, 0.25], [0.1, 0.22], [0.3, 0.3], [0.2, 0.34], [0, 0.31], [-0.2, 0.34]];
  return { id: "FH_moustache_" + style, category: "facialhair", name: style + " moustache", tags: ["adult", style === "curly" ? "victorian" : "classic"],
    layers: [L([M(f, shift(f, 0.32, 0.82), shift(f.map(([x, y]) => [x * 0.5, y] as P), 0.76, 1), null)], "facial", 15)] };
};
const sideburns = (): Part => {
  const sb = (sg: number): P[] => [[sg * 0.92, -0.3], [sg * 1.0, -0.1], [sg * 0.98, 0.34], [sg * 0.84, 0.4], [sg * 0.86, -0.1]];
  return { id: "FH_sideburns", category: "facialhair", name: "mutton-chop sideburns", tags: ["victorian", "1800s"],
    layers: [L([M(sb(1), sb(1).map(([x, y]) => [x * 0.9 + 0.04, y] as P), null, sb(-1)), M(sb(-1), [[-0.9, -0.3], [-0.98, -0.1], [-0.96, 0.34], [-0.82, 0.4], [-0.84, -0.1]], [[-0.1, -0.3], [-0.02, -0.1], [-0.04, 0.34], [0.12, 0.4], [0.1, -0.1]], sb(1))], "facial", 14)] };
};

// ---------------------------------------------------------------- glasses + head accessories
const glasses = (kind: "round" | "square" | "sun"): Part => {
  const lens = (cx: number, sx: number): P[] => kind === "square" ? [[cx - 0.17 * sx, -0.14], [cx + 0.17 * sx, -0.14], [cx + 0.17 * sx, 0.1], [cx - 0.17 * sx, 0.1]] : ell(cx, -0.02, 0.17 * sx, kind === "sun" ? 0.12 : 0.15, 14);
  const bridge = (a: number, b: number): P[] => [[a, -0.04], [(a + b) / 2, -0.08], [b, -0.04]];
  const fill = kind === "sun" ? "c1" : null;
  return { id: "GL_" + kind, category: "glasses", name: kind + " glasses", tags: kind === "sun" ? ["cool", "summer"] : ["smart", "elder"],
    layers: [L([M(lens(-0.28, 1), lens(-0.04, 0.82), null, null), M(lens(0.28, 1), lens(0.5, 1), lens(0.72, 0.6), null)], fill, 24, { shade: false, ink: 0.7 }),
      L([M(bridge(-0.11, 0.11), bridge(0.1, 0.34), null, null, false), M([[0.45, -0.05], [0.96, -0.12]], [[0.67, -0.05], [0.94, -0.12]], [[0.62, -0.05], [-0.2, -0.12]], null, false)], "ink", 24.5, { kind: "stroke", width: 0.035, shade: false })],
    defaults: { c1: "#262230" } };
};
const earring = (): Part => ({ id: "AC_earring", category: "accessory", name: "gold hoop earring", tags: ["pirate", "fashion"],
  layers: [L([M(ell(0.98, 0.24, 0.07, 0.08, 10), null, null, ell(-0.98, 0.24, 0.07, 0.08, 10), false), M(ell(-0.98, 0.24, 0.07, 0.08, 10), ell(-0.62, 0.26, 0.06, 0.08, 10), ell(-0.18, 0.26, 0.06, 0.08, 10), ell(0.98, 0.24, 0.07, 0.08, 10), false)], "metal", 23, { kind: "stroke", width: 0.035, shade: false })] });
const flower = (): Part => ({ id: "AC_flower", category: "accessory", name: "hair flower", tags: ["summer", "fashion"],
  layers: [L([M(ell(0.62, -0.62, 0.16, 0.14, 10), ell(0.52, -0.66, 0.15, 0.14, 10), ell(0.0, -0.72, 0.13, 0.14, 10), null)], "c1", 26), L([M(ell(0.62, -0.62, 0.05, 0.05, 8), ell(0.52, -0.66, 0.05, 0.05, 8), ell(0.0, -0.72, 0.05, 0.05, 8), null)], "metal", 26.5, { shade: false })],
  defaults: { c1: "#e8607a" } });
const bandage = (): Part => ({ id: "AC_bandage", category: "accessory", name: "cheek plaster", tags: ["kid", "tough"],
  layers: [L([M([[0.42, 0.06], [0.62, 0.0], [0.66, 0.1], [0.46, 0.16]], [[0.62, 0.06], [0.8, 0.0], [0.84, 0.1], [0.66, 0.16]], [[0.76, 0.06], [0.86, 0.02], [0.88, 0.12], [0.78, 0.16]], null)], "#f1d2b0", 12, { shade: false, ink: 0.5 })] });
const headphones = (): Part => ({ id: "AC_headphones", category: "accessory", name: "headphones", tags: ["modern", "teen", "music"],
  layers: [L([M(arc(185, 355, () => 1.1, 14), arc(190, 352, () => 1.1, 14), arc(200, 340, () => 1.08, 14), arc(185, 355, () => 1.1, 14), false)], "c1", 31, { kind: "stroke", width: 0.09, shade: false }),
    L([M(box(-1.14, -0.18, -0.92, 0.22, 0.08), box(-1.12, -0.18, -0.94, 0.22, 0.08), null, box(0.92, -0.18, 1.14, 0.22, 0.08)), M(box(0.92, -0.18, 1.14, 0.22, 0.08), box(0.82, -0.18, 1.0, 0.22, 0.08), box(-0.26, -0.22, 0.06, 0.24, 0.1), box(-1.14, -0.18, -0.92, 0.22, 0.08))], "c1", 31.5)],
  defaults: { c1: "#3a3d4a" } });

// tricorne and crown were re-implemented in 3D with gold piping, cockade, pearls and gems (hats.ts, same ids)
export const HATS: Part[] = [cap(), beanie(), fedora(), tophat(), wizard(), hardhat(), bandana(), strawhat(), flatcap()];
void tricorne; void crown;
export const FACIAL: Part[] = [beardFull(), stubble(), goatee(), moustache("classic"), moustache("curly"), moustache("walrus"), sideburns()];
export const GLASSES: Part[] = [glasses("round"), glasses("square"), glasses("sun")];
export const HEAD_ACC: Part[] = [{ ...earring(), anchor: "ear" }, oneSided(flower(), false), { ...oneSided(bandage(), false), anchor: "face" }, headphones()];
for (const g of GLASSES) g.anchor = "face";
for (const f of FACIAL) f.anchor = "face";
void ({} as ViewKey);
