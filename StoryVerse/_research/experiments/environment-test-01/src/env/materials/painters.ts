// Original procedural painters for the material library (stylised, hand-painted look: clear shapes, controlled colour
// variation, painted edge highlights, a relief height field for the normal map). Each painter fills ONE tile.
import { Painter, PaintCtx, fillAll, mottle, speckle, poly, rrect, blob, bevelH, line, wobble, jit, shade, rgba, mixHex } from "../core/tex";
import { poisson, noise2, fbm2, Rng } from "../core/rand";

const H = (v: number) => `rgb(${v},${v},${v})`;

// ---------------- wood ----------------
export type WoodP = { base: string; dark: string; plankW: number; tile: number; grain?: number; knots?: number; seam?: string; painted?: string; peel?: number; vertical?: boolean; weathered?: boolean };
export const wood = (p: WoodP): Painter => (P) => {
  const { g, W, H: Ht, ppm, r } = P;
  fillAll(P, p.dark, 60);
  const rowH = p.plankW * ppm, rows = Math.max(1, Math.round(Ht / rowH)), rh = Ht / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r() * W * 0.5;
    while (x < W) {
      const len = (0.35 + r() * 0.65) * W * (p.plankW < 0.15 ? 0.7 : 1);
      const col = jit(r, p.base, p.weathered ? 0.16 : 0.1, 5, 0.15);
      const pts = rrect(r, x + 1, j * rh + 1, len - 2, rh - 2, Math.min(4, rh * 0.15), 0.4);
      poly(P, pts, col); bevelH(P, pts, 200, 2);
      // grain: long wobbly strokes, darker, following the plank
      const nG = Math.round((p.grain ?? 1) * rh / 4);
      for (let k = 0; k < nG; k++) {
        const y = j * rh + 2 + r() * (rh - 4), amp = rh * 0.06;
        line(P, wobble(r, x + 2, y, x + len - 2, y + (r() - 0.5) * rh * 0.2, 18, amp), rgba(shade(col, 0.62), 0.18 + r() * 0.22), 0.6 + r() * 1.4, H(170), 1);
      }
      for (let k = 0; k < (p.knots ?? 0.6) * len / W * 2; k++) if (r() < 0.7) {
        const kx = x + len * (0.15 + r() * 0.7), ky = j * rh + rh * (0.3 + r() * 0.4), kr = rh * (0.08 + r() * 0.1);
        poly(P, blob(r, kx, ky, kr * 1.6, kr, 10, 0.2), rgba(shade(col, 0.5), 0.75), H(150));
        line(P, blob(r, kx, ky, kr * 2.6, kr * 1.5, 12, 0.15).concat([blob(r, kx, ky, kr * 2.6, kr * 1.5, 12, 0.15)[0]]), rgba(shade(col, 0.6), 0.35), 1);
      }
      // painted top-edge highlight and seam ink
      line(P, [[x + 3, j * rh + 2], [x + len - 3, j * rh + 2]], rgba("#ffffff", 0.12), 1.5);
      line(P, [[x + len - 1, j * rh], [x + len - 1, j * rh + rh]], p.seam ?? rgba("#2a1810", 0.7), 1.6, H(30), 2);
      x += len;
    }
    line(P, [[0, j * rh], [W, j * rh]], p.seam ?? rgba("#2a1810", 0.75), 2, H(25), 3);
  }
  mottle(P, 24, shade(p.base, 0.85), shade(p.base, 1.12), 0.18, P.seed);
  if (p.painted) {
    // paint layer with peeling patches showing the wood below
    g.save(); g.globalCompositeOperation = "source-over";
    const im = g.getImageData(0, 0, W, Ht), d = im.data, pc = new Float32Array(3);
    const c = parseInt(p.painted.slice(1), 16); pc[0] = (c >> 16) & 255; pc[1] = (c >> 8) & 255; pc[2] = c & 255;
    for (let y = 0; y < Ht; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, n = fbm2(x / 40, y / 40, 4, P.seed + 5), peel = n < (p.peel ?? 0.12) + 0.17;
      if (!peel) { const k = 0.9 + 0.1 * (d[i] / 255); d[i] = pc[0] * k; d[i + 1] = pc[1] * k; d[i + 2] = pc[2] * k; }
    }
    g.putImageData(im, 0, 0); g.restore();
  }
  speckle(P, 0.06, 0.02, 1.5);
};

// ---------------- masonry ----------------
export type BrickP = { cols: string[]; mortar: string; bw: number; bh: number; joint?: number; bond?: "running" | "flemish" | "stack"; soot?: number; burnt?: number; painted?: string };
export const brick = (p: BrickP): Painter => (P) => {
  const { W, H: Ht, ppm, r } = P, jt = (p.joint ?? 0.01) * ppm;
  fillAll(P, p.mortar, 70);
  mottle(P, 20, shade(p.mortar, 0.85), shade(p.mortar, 1.1), 0.5, P.seed + 2);
  const bh = p.bh * ppm, rows = Math.round(Ht / bh), rh = Ht / rows, bw = p.bw * ppm, cols = Math.round(W / bw), cw = W / cols;
  for (let j = 0; j < rows; j++) {
    const off = p.bond === "stack" ? 0 : (j % 2) * cw * 0.5;
    for (let i = -1; i <= cols; i++) {
      const header = p.bond === "flemish" && (i + j) % 2 === 1;
      const segs = header ? [[0, 0.5], [0.5, 1]] : [[0, 1]];
      for (const [a, b] of segs) {
        const x0 = i * cw + off + a * cw + jt / 2, x1 = i * cw + off + b * cw - jt / 2;
        let col = jit(r, p.cols[Math.floor(r() * p.cols.length)], 0.1, 4, 0.15);
        if (r() < (p.burnt ?? 0.08)) col = shade(col, 0.62);
        const pts = rrect(r, x0, j * rh + jt / 2, x1 - x0, rh - jt, Math.min(2.5, rh * 0.12), 0.6);
        poly(P, pts, col); bevelH(P, pts, 215, 1.5);
        // face texture: a lighter top edge and a few pits
        line(P, [[x0 + 2, j * rh + jt / 2 + 1.5], [x1 - 2, j * rh + jt / 2 + 1.5]], rgba("#ffffff", 0.13), 1.2);
        for (let k = 0; k < 2; k++) if (r() < 0.5) poly(P, blob(r, x0 + r() * (x1 - x0), j * rh + jt + r() * (rh - 2 * jt), 1.2 + r() * 1.5, 1 + r(), 6, 0.3), rgba(shade(col, 0.6), 0.6), H(140));
      }
    }
  }
  mottle(P, 14, "#3a2a26", "#ffffff", 0.07 + (p.soot ?? 0) * 0.2, P.seed + 9);
  if (p.painted) { P.g.save(); P.g.globalCompositeOperation = "multiply"; P.g.globalAlpha = 0.85; fillAll({ ...P, g: P.g } as PaintCtx, p.painted); P.g.restore(); }
  speckle(P, 0.08, 0.03, 1.2);
};

export type StoneP = { cols: string[]; mortar: string; kind: "ashlar" | "rubble" | "cobble" | "flag" | "pebble"; size: number; joint?: number; moss?: number };
export const stone = (p: StoneP): Painter => (P) => {
  const { W, H: Ht, ppm, r } = P;
  fillAll(P, p.mortar, 60);
  mottle(P, 18, shade(p.mortar, 0.8), shade(p.mortar, 1.12), 0.5, P.seed + 1);
  const s = p.size * ppm, jt = (p.joint ?? 0.015) * ppm;
  const stoneAt = (pts: [number, number][], cx: number, cy: number, rad: number) => {
    const col = jit(r, p.cols[Math.floor(r() * p.cols.length)], 0.12, 5, 0.2);
    poly(P, pts, col); bevelH(P, pts, 225, Math.max(2, rad * 0.25));
    // painted form shading: lit upper-left lobe, darker lower-right
    // soft painted form shading (a lit upper rim, a darker lower rim) + rare hairline cracks
    poly(P, blob(r, cx - rad * 0.1, cy - rad * 0.15, rad * 0.7, rad * 0.5, 9, 0.2), rgba("#ffffff", 0.05));
    poly(P, blob(r, cx + rad * 0.15, cy + rad * 0.3, rad * 0.65, rad * 0.35, 9, 0.2), rgba(shade(col, 0.6), 0.1));
    if (r() < 0.12) line(P, wobble(r, cx - rad * 0.4, cy - rad * 0.1, cx + rad * 0.2, cy + rad * 0.25, 6, rad * 0.06), rgba(shade(col, 0.55), 0.3), 0.8, H(100), 1.2);
  };
  if (p.kind === "ashlar" || p.kind === "flag") {
    const rows = Math.max(1, Math.round(Ht / (p.kind === "flag" ? s : s * 0.55))), rh = Ht / rows;
    for (let j = 0; j < rows; j++) {
      let x = -r() * s;
      while (x < W) {
        const w = s * (0.7 + r() * 0.8);
        const pts = rrect(r, x + jt / 2, j * rh + jt / 2, w - jt, rh - jt, Math.min(rh * 0.08, 4), p.kind === "flag" ? 2.5 : 1);
        stoneAt(pts, x + w / 2, j * rh + rh / 2, Math.min(w, rh) / 2);
        x += w;
      }
    }
  } else {
    const minD = s * (p.kind === "pebble" ? 0.75 : 0.95);
    const pts = poisson(W, Ht, minD, P.seed + 3);
    for (const [x, y] of pts) {
      const rad = minD * (p.kind === "cobble" ? 0.6 : 0.62 + r() * 0.1), rot = r() * Math.PI;
      stoneAt(blob(r, x, y, rad * (0.9 + r() * 0.3), rad * (0.75 + r() * 0.25), 12, p.kind === "rubble" ? 0.3 : 0.12, rot), x, y, rad);
    }
  }
  if (p.moss) mottle(P, 22, "#3d5a2a", "#7a9a4a", p.moss, P.seed + 11, 1.2);
  speckle(P, 0.1, 0.04, 1.3);
};

// ---------------- plaster / paint / concrete / asphalt ----------------
export type PlasterP = { base: string; stain?: number; cracks?: number; trowel?: number; streaks?: number };
export const plaster = (p: PlasterP): Painter => (P) => {
  const { W, H: Ht, r } = P;
  fillAll(P, p.base, 128);
  mottle(P, 16, shade(p.base, 0.9), shade(p.base, 1.06), 0.55, P.seed);
  mottle(P, 48, shade(p.base, 0.95), shade(p.base, 1.04), 0.4 * (p.trowel ?? 1), P.seed + 4);
  for (let k = 0; k < (p.streaks ?? 0) * 14; k++) { // rain streaks running down
    const x = r() * W, y0 = r() * Ht * 0.3, len = Ht * (0.2 + r() * 0.6);
    line(P, wobble(r, x, y0, x + (r() - 0.5) * 6, y0 + len, 10, 2), rgba(shade(p.base, 0.7), 0.06 + r() * 0.08), 3 + r() * 8);
  }
  for (let k = 0; k < (p.stain ?? 0.5) * 5; k++) poly(P, blob(r, r() * W, r() * Ht, 20 + r() * 60, 15 + r() * 40, 14, 0.4), rgba(shade(p.base, 0.82), 0.12 + r() * 0.1));
  for (let k = 0; k < (p.cracks ?? 0.3) * 6; k++) {
    let x = r() * W, y = r() * Ht; const pts: [number, number][] = [[x, y]];
    for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 30; y += 8 + r() * 18; pts.push([x, y]); }
    line(P, pts, rgba(shade(p.base, 0.45), 0.55), 1, H(60), 1.5);
  }
  speckle(P, 0.05, 0.05, 1.6);
};
export type ConcreteP = { base: string; panel?: [number, number]; ties?: boolean; stains?: number };
export const concrete = (p: ConcreteP): Painter => (P) => {
  const { W, H: Ht, ppm, r } = P;
  fillAll(P, p.base, 128);
  mottle(P, 20, shade(p.base, 0.86), shade(p.base, 1.08), 0.65, P.seed);
  if (p.panel) {
    const pw = p.panel[0] * ppm, ph = p.panel[1] * ppm;
    for (let x = 0; x <= W; x += pw) line(P, [[x, 0], [x, Ht]], rgba(shade(p.base, 0.55), 0.6), 2, H(40), 3);
    for (let y = 0; y <= Ht; y += ph) line(P, [[0, y], [W, y]], rgba(shade(p.base, 0.55), 0.6), 2, H(40), 3);
    if (p.ties) for (let x = pw / 4; x < W; x += pw / 2) for (let y = ph / 4; y < Ht; y += ph / 2) poly(P, blob(r, x, y, 3, 3, 8, 0.1), rgba(shade(p.base, 0.45), 0.8), H(30));
  }
  for (let k = 0; k < (p.stains ?? 0.5) * 8; k++) { const x = r() * W; line(P, wobble(r, x, 0, x + (r() - 0.5) * 10, Ht * (0.3 + r() * 0.6), 8, 3), rgba(shade(p.base, 0.72), 0.08), 6 + r() * 14); }
  for (let k = 0; k < 400; k++) poly(P, blob(r, r() * W, r() * Ht, 0.7 + r(), 0.6 + r() * 0.8, 6, 0.3), rgba(shade(p.base, 0.6), 0.5), H(90));
  speckle(P, 0.09, 0.05, 1.1);
};
export const asphalt = (base = "#4a4b52"): Painter => (P) => {
  const { W, H: Ht, r } = P;
  fillAll(P, base, 128);
  mottle(P, 18, shade(base, 0.82), shade(base, 1.15), 0.6, P.seed);
  for (let k = 0; k < 2200; k++) poly(P, blob(r, r() * W, r() * Ht, 0.8 + r() * 1.4, 0.7 + r(), 5, 0.3), rgba(r() < 0.5 ? "#8b8d94" : "#2c2c33", 0.55), H(r() < 0.5 ? 170 : 100));
  for (let k = 0; k < 3; k++) { let x = r() * W, y = r() * Ht; const pts: [number, number][] = [[x, y]]; for (let i = 0; i < 8; i++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; pts.push([x, y]); } line(P, pts, rgba("#1d1d22", 0.6), 1.4, H(50), 2); }
  if (r() < 0.8) poly(P, rrect(r, r() * W, r() * Ht, 60 + r() * 80, 40 + r() * 60, 6, 4), rgba(shade(base, 0.8), 0.6));
  speckle(P, 0.12, 0.06, 1);
};

// ---------------- metal / glass ----------------
export type MetalP = { base: string; kind: "painted" | "rust" | "brushed" | "corrugated" | "patina" | "seam"; chips?: number; rust?: number; pitch?: number };
export const metal = (p: MetalP): Painter => (P) => {
  const { W, H: Ht, ppm, r } = P;
  fillAll(P, p.base, 128);
  if (p.kind === "brushed") {
    for (let y = 0; y < Ht; y += 1) line(P, [[0, y], [W, y + (r() - 0.5)]], rgba(r() < 0.5 ? "#ffffff" : "#000000", 0.03 + r() * 0.04), 1);
  } else mottle(P, 18, shade(p.base, 0.85), shade(p.base, 1.1), 0.45, P.seed);
  if (p.kind === "corrugated" || p.kind === "seam") {
    const pitch = (p.pitch ?? (p.kind === "seam" ? 0.45 : 0.076)) * ppm;
    for (let x = 0; x < W; x += pitch) {
      if (p.kind === "corrugated") {
        const gr = P.g.createLinearGradient(x, 0, x + pitch, 0);
        gr.addColorStop(0, rgba("#ffffff", 0.16)); gr.addColorStop(0.5, rgba("#000000", 0.16)); gr.addColorStop(1, rgba("#ffffff", 0.16));
        P.g.fillStyle = gr; P.g.fillRect(x, 0, pitch, Ht);
        const hg = P.h.createLinearGradient(x, 0, x + pitch, 0); hg.addColorStop(0, H(220)); hg.addColorStop(0.5, H(40)); hg.addColorStop(1, H(220));
        P.h.fillStyle = hg; P.h.fillRect(x, 0, pitch, Ht);
      } else { line(P, [[x, 0], [x, Ht]], rgba(shade(p.base, 0.6), 0.8), 3, H(250), 5); line(P, [[x + 3, 0], [x + 3, Ht]], rgba("#ffffff", 0.18), 1.5); }
    }
  }
  if (p.kind === "rust" || p.rust) mottle(P, 26, "#5e3622", "#9a6440", p.kind === "rust" ? 0.8 : p.rust!, P.seed + 6, 1.3);
  if (p.kind === "patina") mottle(P, 22, "#3f8a78", "#8ec7b0", 0.55, P.seed + 6, 1.1);
  for (let k = 0; k < (p.chips ?? 0) * 60; k++) {
    const x = r() * W, y = r() * Ht, rad = 1.5 + r() * 5;
    poly(P, blob(r, x, y, rad * 1.4, rad, 8, 0.45), rgba(r() < 0.5 ? "#7a4a2a" : "#9a9ca2", 0.85), H(90));
  }
  if (p.rust && p.kind !== "rust") for (let k = 0; k < 10; k++) { const x = r() * W; line(P, wobble(r, x, r() * Ht * 0.5, x + 2, Ht, 10, 2), rgba("#8a3f1a", 0.12), 3 + r() * 5); }
  speckle(P, 0.05, 0.02, 1);
};
export const glass = (tint = "#9fc4dc", frost = 0): Painter => (P) => {
  const { g, W, H: Ht, r } = P;
  const gr = g.createLinearGradient(0, 0, 0, Ht); gr.addColorStop(0, shade(tint, 1.18)); gr.addColorStop(0.55, tint); gr.addColorStop(1, shade(tint, 0.72));
  g.fillStyle = gr; g.fillRect(0, 0, W, Ht);
  // painted reflections: two soft diagonal streaks and a horizon band
  g.save(); g.globalAlpha = 0.35 - frost * 0.2;
  for (let k = 0; k < 2; k++) { const x = W * (0.15 + 0.45 * k + r() * 0.1), w = W * (0.08 + 0.1 * r()); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - W * 0.35, Ht); g.lineTo(x - W * 0.35, Ht); g.fill(); }
  g.restore();
  g.fillStyle = rgba("#ffffff", 0.18); g.fillRect(0, Ht * 0.58, W, Ht * 0.05);
  if (frost) mottle(P, 30, "#d6e2e8", "#ffffff", frost, P.seed);
};

// ---------------- textiles / leather / paper ----------------
export type FabricP = { base: string; kind: "weave" | "canvas" | "plaid" | "stripe" | "knit" | "carpet" | "velvet"; alt?: string; scale?: number };
export const fabric = (p: FabricP): Painter => (P) => {
  const { W, H: Ht, ppm, r } = P, s = (p.scale ?? 0.006) * ppm;
  fillAll(P, p.base, 128);
  mottle(P, 14, shade(p.base, 0.9), shade(p.base, 1.08), 0.5, P.seed);
  if (p.kind === "plaid" || p.kind === "stripe") {
    const alt = p.alt ?? shade(p.base, 0.7), band = s * 14;
    for (let x = 0; x < W; x += band * 2) { P.g.fillStyle = rgba(alt, 0.55); P.g.fillRect(x, 0, band * 0.6, Ht); if (p.kind === "plaid") P.g.fillRect(0, x, W, band * 0.6); }
    for (let x = band; x < W; x += band * 2) { P.g.fillStyle = rgba("#ffffff", 0.25); P.g.fillRect(x, 0, band * 0.12, Ht); if (p.kind === "plaid") P.g.fillRect(0, x, W, band * 0.12); }
  }
  if (p.kind === "carpet" || p.kind === "velvet") speckle(P, p.kind === "carpet" ? 0.35 : 0.15, 0.25, 0.8);
  else {
    const step = Math.max(2, s);
    for (let y = 0; y < Ht; y += step) line(P, [[0, y], [W, y]], rgba("#000000", p.kind === "canvas" ? 0.08 : 0.06), step * 0.35, H(100), step * 0.4);
    for (let x = 0; x < W; x += step) line(P, [[x, 0], [x, Ht]], rgba("#ffffff", 0.05), step * 0.3, H(160), step * 0.3);
    if (p.kind === "knit") for (let y = 0; y < Ht; y += step * 2) for (let x = 0; x < W; x += step * 2) poly(P, blob(r, x, y, step * 0.8, step * 1.1, 6, 0.1, 0.4), rgba(shade(p.base, 1.1), 0.3), H(170));
  }
  speckle(P, 0.05, 0.03, 1);
};
export const leather = (base = "#7a4a2c"): Painter => (P) => {
  const { W, H: Ht, r } = P;
  fillAll(P, base, 128); mottle(P, 16, shade(base, 0.8), shade(base, 1.15), 0.6, P.seed);
  for (const [x, y] of poisson(W, Ht, 5, P.seed)) poly(P, blob(r, x, y, 2.2, 2, 6, 0.3), rgba(shade(base, 0.85), 0.35), H(110));
  for (let k = 0; k < 6; k++) { const x = r() * W, y = r() * Ht; line(P, wobble(r, x, y, x + 60 * (r() - 0.5), y + 60 * (r() - 0.5), 6, 4), rgba(shade(base, 0.6), 0.35), 1.2, H(70), 2); }
  speckle(P, 0.06, 0.03, 1);
};
export const paper = (base = "#f1e9d4", ruled = false): Painter => (P) => {
  const { W, H: Ht, r } = P;
  fillAll(P, base, 128); mottle(P, 18, shade(base, 0.93), shade(base, 1.03), 0.6, P.seed);
  for (let k = 0; k < 300; k++) { const x = r() * W, y = r() * Ht, a = r() * Math.PI; line(P, [[x, y], [x + Math.cos(a) * 6, y + Math.sin(a) * 6]], rgba(shade(base, 0.8), 0.15), 0.6); }
  if (ruled) for (let y = Ht * 0.08; y < Ht; y += Ht / 24) line(P, [[0, y], [W, y]], rgba("#7aa0d0", 0.35), 1);
  speckle(P, 0.03, 0.01, 1);
};

// ---------------- ground ----------------
export type GroundP = { kind: "soil" | "sand" | "snow" | "grass" | "mud" | "gravel" | "forest" | "rock" | "dry_grass" | "moss" | "farmland"; base?: string; alt?: string; season?: string };
export const ground = (p: GroundP): Painter => (P) => {
  const { W, H: Ht, r, ppm } = P;
  const base = p.base ?? ({ soil: "#8a6a48", sand: "#e2c896", snow: "#eef3fa", grass: "#6aa03e", mud: "#5e4a36", gravel: "#9a958a", forest: "#5c4a32", rock: "#8e8c86", dry_grass: "#b9a45c", moss: "#5d7d34", farmland: "#7a5a3a" } as Record<string, string>)[p.kind];
  fillAll(P, base, 128);
  if (p.kind === "grass" || p.kind === "dry_grass" || p.kind === "moss") {
    mottle(P, 12, shade(base, 0.78), shade(base, 1.18), 0.8, P.seed, 1.0);
    mottle(P, 40, shade(base, 0.88), shade(base, 1.1), 0.45, P.seed + 3, 0.8);
    const tones = [shade(base, 0.72), shade(base, 0.86), shade(base, 1.12), mixHex(base, "#d8e06a", 0.25), shade(base, 1.25)];
    const n = Math.round(W * Ht / (p.kind === "moss" ? 60 : 26));
    for (let k = 0; k < n; k++) { // short blade strokes leaning with a wind field
      const x = r() * W, y = r() * Ht, lean = (noise2(x / 120, y / 120, P.seed) - 0.5) * 1.6, len = (p.kind === "moss" ? 2 : 4) + r() * (p.kind === "moss" ? 2 : 6);
      const col = tones[Math.floor(r() * tones.length)];
      line(P, [[x, y], [x + lean * len * 0.6, y - len]], rgba(col, 0.55 + r() * 0.35), 0.9 + r() * 0.9, H(150 + Math.floor(r() * 70)), 1);
    }
    if (p.kind === "grass") for (let k = 0; k < 40; k++) { // clover / small flowers and bare specks
      const x = r() * W, y = r() * Ht;
      if (r() < 0.4) poly(P, blob(r, x, y, 2.4, 2.2, 7, 0.3), rgba(r() < 0.5 ? "#f7f3e4" : "#f5d34a", 0.9), H(200));
      else poly(P, blob(r, x, y, 6 + r() * 10, 4 + r() * 6, 10, 0.3), rgba("#8a6e44", 0.18));
    }
  } else if (p.kind === "sand") {
    mottle(P, 14, shade(base, 0.9), shade(base, 1.07), 0.7, P.seed);
    for (let y = 0; y < Ht; y += 0.09 * ppm + r() * 0.06 * ppm) line(P, wobble(r, 0, y, W, y + (r() - 0.5) * 14, 30, 6), rgba(shade(base, 0.86), 0.14), 2.5, H(100), 4);
    speckle(P, 0.16, 0.08, 0.7);
  } else if (p.kind === "snow") {
    mottle(P, 12, "#d6e2f2", "#ffffff", 0.75, P.seed, 1.2);
    for (let k = 0; k < 6; k++) poly(P, blob(r, r() * W, r() * Ht, 50 + r() * 90, 20 + r() * 30, 14, 0.4), rgba("#c3d2ea", 0.18), H(100));
    for (let k = 0; k < 120; k++) poly(P, blob(r, r() * W, r() * Ht, 0.8, 0.8, 5, 0.1), rgba("#ffffff", 0.9), H(180));
    speckle(P, 0.04, 0.05, 2);
  } else if (p.kind === "rock") {
    mottle(P, 10, shade(base, 0.75), shade(base, 1.15), 0.8, P.seed, 1.3);
    for (let y = 0; y < Ht; y += 18 + r() * 30) line(P, wobble(r, 0, y, W, y + (r() - 0.5) * 30, 24, 6), rgba(shade(base, 0.55), 0.35), 1.6 + r() * 2, H(60), 3);
    for (let k = 0; k < 14; k++) { let x = r() * W, y = r() * Ht; const pts: [number, number][] = [[x, y]]; for (let i = 0; i < 5; i++) { x += (r() - 0.5) * 30; y += 5 + r() * 20; pts.push([x, y]); } line(P, pts, rgba(shade(base, 0.4), 0.6), 1.2, H(30), 2); }
    speckle(P, 0.14, 0.1, 1);
  } else {
    // soil, mud, gravel, forest floor, farmland
    mottle(P, 12, shade(base, 0.78), shade(base, 1.15), 0.75, P.seed, 1.1);
    if (p.kind === "farmland") for (let y = 0; y < Ht; y += 0.5 * ppm) { line(P, wobble(r, 0, y, W, y, 30, 2), rgba(shade(base, 0.6), 0.55), 0.12 * ppm, H(40), 0.14 * ppm); line(P, wobble(r, 0, y + 0.22 * ppm, W, y + 0.22 * ppm, 30, 2), rgba(shade(base, 1.18), 0.35), 0.08 * ppm, H(220), 0.1 * ppm); }
    const nC = p.kind === "gravel" ? 3500 : 900;
    for (let k = 0; k < nC; k++) {
      const x = r() * W, y = r() * Ht, rad = p.kind === "gravel" ? 1.5 + r() * 3 : 1 + r() * 3.5;
      const col = p.kind === "gravel" ? jit(r, pick3(r, ["#a9a397", "#8a8378", "#c2bcae"]), 0.12) : jit(r, shade(base, r() < 0.5 ? 0.75 : 1.2), 0.1);
      poly(P, blob(r, x, y, rad, rad * 0.8, 7, 0.3, r() * 3), rgba(col, 0.85), H(140 + Math.floor(r() * 80)));
    }
    if (p.kind === "mud") for (let k = 0; k < 10; k++) poly(P, blob(r, r() * W, r() * Ht, 20 + r() * 40, 10 + r() * 20, 12, 0.35), rgba("#3a2e24", 0.35), H(60));
    if (p.kind === "mud") for (let k = 0; k < 8; k++) poly(P, blob(r, r() * W, r() * Ht, 6 + r() * 10, 3 + r() * 5, 10, 0.3), rgba("#a8b8c0", 0.25)); // wet sheen
    if (p.kind === "forest") for (let k = 0; k < 700; k++) {
      const x = r() * W, y = r() * Ht, s = 0.02 * ppm + r() * 0.025 * ppm, col = pick3(r, ["#a8662a", "#c98a3a", "#7a4a22", "#8a7a3a", "#6a4a2e", "#9a8a4a"]);
      poly(P, blob(r, x, y, s, s * 0.5, 8, 0.15, r() * Math.PI), rgba(col, 0.85), H(170));
    }
    if (p.kind === "forest") for (let k = 0; k < 40; k++) { const x = r() * W, y = r() * Ht, a = r() * Math.PI; line(P, [[x, y], [x + Math.cos(a) * 20, y + Math.sin(a) * 20]], rgba("#4a3420", 0.8), 1.5, H(200), 2); }
    speckle(P, 0.12, 0.06, 1);
  }
};
const pick3 = (r: Rng, a: string[]) => a[Math.floor(r() * a.length) % a.length];

// ---------------- roofing / floors / special ----------------
export type RoofP = { kind: "clay" | "slate" | "shingle" | "thatch" | "wood_shake"; base: string; alt?: string; course: number; width: number };
export const roof = (p: RoofP): Painter => (P) => {
  const { W, H: Ht, ppm, r } = P;
  fillAll(P, shade(p.base, 0.55), 40);
  if (p.kind === "thatch") {
    mottle(P, 10, shade(p.base, 0.75), shade(p.base, 1.1), 1, P.seed);
    const n = Math.round(W * Ht / 18);
    for (let k = 0; k < n; k++) { const x = r() * W, y = r() * Ht, len = 10 + r() * 22; line(P, [[x, y], [x + (r() - 0.5) * 3, y + len]], rgba(jit(r, pick3(r, [p.base, shade(p.base, 1.2), shade(p.base, 0.7)]), 0.1), 0.7), 1 + r(), H(120 + Math.floor(r() * 100)), 1.2); }
    for (let y = 0; y < Ht; y += p.course * ppm) line(P, wobble(r, 0, y, W, y, 20, 3), rgba(shade(p.base, 0.45), 0.45), 3, H(30), 4);
    speckle(P, 0.06, 0.04, 1); return;
  }
  const ch = p.course * ppm, rows = Math.round(Ht / ch), rh = Ht / rows, tw = p.width * ppm, cols = Math.round(W / tw), cw = W / cols;
  for (let j = rows - 1; j >= 0; j--) {
    const off = (j % 2) * cw * 0.5;
    for (let i = -1; i <= cols; i++) {
      const x0 = i * cw + off + 1, col = jit(r, r() < 0.15 && p.alt ? p.alt : p.base, 0.12, 4, 0.2), y0 = j * rh;
      let pts: [number, number][];
      if (p.kind === "clay") { pts = []; for (let k = 0; k <= 10; k++) { const a = Math.PI * (k / 10); pts.push([x0 + cw / 2 - Math.cos(a) * cw * 0.48, y0 + rh * 0.05 + Math.sin(a) * rh * 0.25 + rh * 0.75]); } pts.push([x0 + cw * 0.98, y0], [x0 + cw * 0.02, y0]); }
      else pts = rrect(r, x0, y0, cw - 2, rh * 1.02, p.kind === "slate" ? 2 : 1, p.kind === "wood_shake" ? 1.5 : 0.6);
      poly(P, pts, col);
      bevelH(P, pts, 220, 2);
      const gr = P.g.createLinearGradient(0, y0, 0, y0 + rh); gr.addColorStop(0, rgba("#000000", 0.18)); gr.addColorStop(0.7, rgba("#000000", 0)); gr.addColorStop(1, rgba("#ffffff", 0.12));
      poly(P, pts, null); P.g.fillStyle = gr; P.g.beginPath(); pts.forEach(([x, y], k) => (k ? P.g.lineTo(x, y) : P.g.moveTo(x, y))); P.g.closePath(); P.g.fill();
      if (p.kind === "clay") line(P, [[x0 + cw * 0.3, y0 + 2], [x0 + cw * 0.3, y0 + rh * 0.9]], rgba("#ffffff", 0.18), cw * 0.08);
      if (p.kind === "wood_shake") for (let k = 0; k < 3; k++) { const x = x0 + r() * cw; line(P, [[x, y0 + 2], [x + (r() - 0.5) * 2, y0 + rh]], rgba(shade(col, 0.6), 0.4), 0.8); }
    }
    line(P, [[0, j * rh + rh], [W, j * rh + rh]], rgba("#1a1010", 0.5), 1.6, H(20), 2.5);
  }
  mottle(P, 16, "#3a3a30", "#ffffff", 0.1, P.seed + 3);
  if (p.kind === "slate" || p.kind === "shingle") mottle(P, 22, "#4a5a3a", "#7a8a5a", 0.06, P.seed + 7);
  speckle(P, 0.07, 0.03, 1.2);
};
export type TileP = { a: string; b?: string; grout: string; size: number; kind: "square" | "checker" | "subway" | "hex" | "herring"; gloss?: boolean };
export const tiles = (p: TileP): Painter => (P) => {
  const { W, H: Ht, ppm, r } = P, s = p.size * ppm;
  fillAll(P, p.grout, 50);
  const tile = (pts: [number, number][], col: string, cx: number, cy: number) => {
    poly(P, pts, jit(r, col, 0.05, 2, 0.08)); bevelH(P, pts, 220, 1.5);
    if (p.gloss) poly(P, blob(r, cx - s * 0.15, cy - s * 0.15, s * 0.22, s * 0.08, 8, 0.2, -0.6), rgba("#ffffff", 0.25));
  };
  if (p.kind === "subway") {
    const th = s * 0.5, rows = Math.round(Ht / th), rh = Ht / rows, cols = Math.round(W / s), cw = W / cols;
    for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) { const x = i * cw + (j % 2) * cw / 2; tile(rrect(r, x + 1.5, j * rh + 1.5, cw - 3, rh - 3, 2), p.a, x + cw / 2, j * rh + rh / 2); }
  } else if (p.kind === "hex") {
    const R = s / 2, dx = R * Math.sqrt(3), cols = Math.round(W / dx), rows = Math.round(Ht / (1.5 * R)), cw = W / cols, rh = Ht / rows;
    for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) { const cx = i * cw + (j % 2 ? cw / 2 : 0), cy = j * rh, pts: [number, number][] = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; pts.push([cx + Math.cos(a) * (R - 1.5), cy + Math.sin(a) * (R - 1.5)]); } tile(pts, ((i + j) % 3 === 0 && p.b) ? p.b : p.a, cx, cy); }
  } else if (p.kind === "herring") {
    // herringbone: pairs of planks alternating horizontal / vertical in a stepped diagonal
    const w = s / 3, L = s;
    for (let k = -Math.ceil(Ht / w) - 4; k < Math.ceil(W / w) + 4; k++) for (let j = -2; j < Math.ceil(Ht / L) * 2 + 4; j++) {
      const x = k * w * 2 + j * w, y = j * w * 2 - k * 0;
      tile(rrect(r, x + 1, y + 1, L - 2, w - 2, 1.5), p.a, x + L / 2, y + w / 2);
      tile(rrect(r, x + L - w + 1, y + w + 1, w - 2, L - 2, 1.5), p.b ?? p.a, x + L - w / 2, y + w + L / 2);
    }
  } else {
    const cols = Math.round(W / s), rows = Math.round(Ht / s), cw = W / cols, rh = Ht / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) tile(rrect(r, i * cw + 1.5, j * rh + 1.5, cw - 3, rh - 3, 2.5), p.kind === "checker" && (i + j) % 2 && p.b ? p.b : p.a, i * cw + cw / 2, j * rh + rh / 2);
  }
  mottle(P, 18, "#5a5040", "#ffffff", 0.06, P.seed);
  speckle(P, 0.04, 0.02, 1);
};
export const marble = (base = "#ece8df", vein = "#8a8a94"): Painter => (P) => {
  const { W, H: Ht, r } = P;
  fillAll(P, base, 128); mottle(P, 12, shade(base, 0.94), shade(base, 1.03), 0.6, P.seed);
  for (let k = 0; k < 9; k++) { const x = r() * W, y = r() * Ht; line(P, wobble(r, x, y, x + (r() - 0.3) * W * 0.8, y + (r() - 0.5) * Ht * 0.8, 30, 18), rgba(vein, 0.25 + r() * 0.35), 0.8 + r() * 2.5); }
  speckle(P, 0.02, 0.01, 2);
};
export const bark = (base = "#5a4632", kind: "rough" | "smooth" | "birch" | "pine" = "rough"): Painter => (P) => {
  const { W, H: Ht, r } = P;
  fillAll(P, base, 128);
  mottle(P, 12, shade(base, 0.7), shade(base, 1.2), 0.7, P.seed, 1.4);
  if (kind === "birch") {
    for (let k = 0; k < 60; k++) { const x = r() * W, y = r() * Ht; line(P, [[x, y], [x + 8 + r() * 30, y + (r() - 0.5) * 2]], rgba("#2a2420", 0.75), 1.5 + r() * 2.5, H(60), 2); }
  } else {
    const n = kind === "smooth" ? 14 : 40;
    for (let k = 0; k < n; k++) { const x = r() * W; line(P, wobble(r, x, 0, x + (r() - 0.5) * 20, Ht, 24, kind === "pine" ? 4 : 8), rgba(shade(base, 0.45), 0.55), 1.5 + r() * (kind === "smooth" ? 1 : 4), H(30), 3 + r() * 3); }
    if (kind === "pine") for (const [x, y] of poisson(W, Ht, 26, P.seed)) poly(P, rrect(r, x - 10, y - 6, 20, 12, 3, 2), rgba(jit(r, "#8a5a3a", 0.1), 0.55), H(200));
  }
  speckle(P, 0.1, 0.06, 1);
};
