// Windows and doors: real units set into real wall openings. Local frame: opening bottom-centre at the origin, wall
// outer face at z = 0 (wall body behind, to z = -t), +z out of the wall. Every unit returns its hole outline so the
// wall panel can be cut, and a group containing frame, sashes/leaves, glazing bars, glass, sill, head and shutters.
import * as THREE from "three";
import { G } from "../../core/geom";
import { type MatRef, type Lod, type Rng, type P2, type Shape, R, cb, cbb, cy, beam, bar2, ring, slab, outline, inset, clipBox, clipLine, bboxOf, jit } from "../kit";

export type WindowType = "sash" | "casement" | "fixed" | "storefront" | "ribbon" | "leaded" | "industrial" | "lattice" | "slit" | "porthole";
export type HeadType = "none" | "lintel" | "keystone" | "pediment" | "hood" | "voussoir" | "soldier" | "label";
export type WindowSpec = {
  type: WindowType; w: number; h: number; shape?: Shape; rise?: number;
  cols?: number; rows?: number;               // glazing bars per sash / leaf (sash: panes across x down)
  frame: MatRef; glass?: MatRef; reveal?: number;
  sill?: MatRef | null; head?: HeadType; headMat?: MatRef;
  shutters?: { mat: MatRef; louvred?: boolean } | null;
  casing?: MatRef | null; casingW?: number;
  leaves?: number;                            // casement leaves
};
export type WindowState = { open: number; curtain: string | null; curtainK: number; blind: number; shutter: "open" | "closed" | "half" | "none"; dark: boolean; flowers: boolean };

const GLASS = "mat_glass_clear", DARK_GLASS = "#4a5660:glass", ROOM = "#3b3431:matte";
export const CURTAINS = ["#a9473f:fabric", "#c9b68a:fabric", "#5d7fb4:fabric", "#e8e0cc:fabric", "#6f8a5a:fabric", "#b88a4a:fabric"];

/** seeded window state: curtains, blinds, open sashes, shutter positions (natural variety without randomness in layout) */
export const windowState = (r: Rng, k: { open?: number; shutterClosed?: number; curtains?: number; dark?: number } = {}): WindowState => {
  const sr = r();
  return {
    open: r() < (k.open ?? 0.12) ? 0.25 + r() * 0.5 : 0,
    curtain: r() < (k.curtains ?? 0.55) ? CURTAINS[Math.floor(r() * CURTAINS.length)] : null,
    curtainK: 0.2 + r() * 0.25,
    blind: r() < 0.3 ? 0.15 + r() * 0.4 : 0,
    shutter: sr < (k.shutterClosed ?? 0.06) ? "closed" : sr < (k.shutterClosed ?? 0.06) + 0.08 ? "half" : "open",
    dark: r() < (k.dark ?? 0.25),
    flowers: r() < 0.22,
  };
};

export type Unit = { group: THREE.Group; hole: P2[] };

/** glazing bars over a convex region (cols x rows), plus optional diagonal (leaded) bars */
const bars = (g: THREE.Group, reg: P2[], cols: number, rows: number, bw: number, bd: number, m: MatRef, z: number, diag = 0) => {
  const b = bboxOf(reg);
  for (let i = 1; i < cols; i++) { const x = b.x0 + ((b.x1 - b.x0) * i) / cols, s = clipLine(reg, [x, 0], [0, 1]); if (s) g.add(bar2(s[0], s[1], bw, bd, m, z)); }
  for (let j = 1; j < rows; j++) { const y = b.y0 + ((b.y1 - b.y0) * j) / rows, s = clipLine(reg, [0, y], [1, 0]); if (s) g.add(bar2(s[0], s[1], bw, bd, m, z)); }
  if (diag > 0) for (const dir of [[1, 1], [1, -1]] as P2[]) {
    const n = Math.ceil((b.x1 - b.x0 + b.y1 - b.y0) / diag);
    for (let i = -n; i <= n; i++) { const s = clipLine(reg, [b.x0 + i * diag, (b.y0 + b.y1) / 2], [dir[0] / Math.SQRT2, dir[1] / Math.SQRT2]); if (s) g.add(bar2(s[0], s[1], bw, bd, m, z)); }
  }
};
/** a glazed sash / leaf: frame ring + glass + bars; returns group (local) */
const sash = (reg: P2[], stile: number, depth: number, frame: MatRef, glass: MatRef, cols: number, rows: number, lod: Lod, curtain: WindowState | null, diag = 0) => {
  const g = new THREE.Group();
  g.add(ring(reg, stile, depth, frame, 0));
  const inner = inset(reg, stile * 0.8);
  g.add(slab(inner, 0.01, glass, -depth * 0.3));
  if (lod < 2) bars(g, inset(reg, stile), cols, rows, 0.024, depth * 0.7, frame, 0, diag);
  if (curtain && lod < 2) {
    const b = bboxOf(inner), z = -depth * 0.3 + 0.008;
    if (curtain.curtain) {
      const cw = (b.x1 - b.x0) * curtain.curtainK;
      for (const s of [-1, 1]) {
        const c = clipBox(inner, s < 0 ? b.x0 : b.x1 - cw, s < 0 ? b.x0 + cw : b.x1, b.y0, b.y1);
        if (c.length > 2) g.add(slab(c, 0.006, curtain.curtain, z));
      }
    }
    if (curtain.blind > 0) {
      const c = clipBox(inner, b.x0, b.x1, b.y1 - (b.y1 - b.y0) * curtain.blind, b.y1);
      if (c.length > 2) g.add(slab(c, 0.006, "#e6dcc4:fabric", z + 0.002));
    }
  }
  return g;
};

/** window unit */
export const windowUnit = (s: WindowSpec, st: WindowState, lod: Lod, r: Rng, wallT = 0.3): Unit => {
  const g = new THREE.Group(), shape = s.shape ?? "rect", segs = lod === 2 ? 5 : lod === 1 ? 8 : 12;
  const hole = outline(shape, s.w, s.h, s.rise, segs);
  const rev = s.reveal ?? 0.1, fd = 0.09, ft = s.type === "ribbon" || s.type === "storefront" ? 0.05 : s.type === "slit" ? 0 : 0.065;
  const glass = st.dark ? DARK_GLASS : s.glass ?? GLASS;
  const zf = -rev - fd / 2;
  // dark room behind the opening (seen through open sashes / leaves / slits)
  g.add(cb(s.w + 0.2, s.h + 0.2, 0.02, ROOM, 0, s.h / 2, -wallT - 0.25));
  if (s.type === "slit") {
    g.add(slab(hole, 0.02, ROOM, -wallT * 0.6));
  } else {
    g.add(ring(hole, ft, fd, s.frame, zf));
    const inner = inset(hole, ft), b = bboxOf(inner);
    const cols = s.cols ?? 1, rows = s.rows ?? 1;
    if (s.type === "sash") {
      const mid = b.y0 + (Math.min(b.y1, s.h - (shape === "rect" ? 0 : s.w * 0.15)) - b.y0) * 0.5;
      const up = clipBox(inner, -9, 9, mid - 0.025, 99), lo = clipBox(inner, -9, 9, -9, mid + 0.025);
      const lift = st.open * (mid - b.y0) * 0.8;
      const U = sash(up, 0.05, 0.045, s.frame, glass, cols, rows, lod, st); U.position.z = zf - 0.01; g.add(U);
      const L = sash(lo, 0.05, 0.045, s.frame, glass, cols, rows, lod, null); L.position.set(0, lift, zf + 0.035); g.add(L);
    } else if (s.type === "casement" || s.type === "leaded" || s.type === "lattice") {
      const n = s.leaves ?? (s.w > 0.75 ? 2 : 1), transom = s.h > 1.5 && shape === "rect" ? b.y1 - 0.38 : b.y1;
      if (transom < b.y1) { g.add(bar2([b.x0, transom], [b.x1, transom], 0.05, fd * 0.8, s.frame, zf)); const t = clipBox(inner, -9, 9, transom + 0.025, 99); g.add(sash(t, 0.0001, 0.04, s.frame, glass, Math.max(1, Math.round(cols)), 1, lod, null, s.type === "leaded" ? 0.13 : 0)); g.children[g.children.length - 1].position.z = zf; }
      const lw = (b.x1 - b.x0) / n;
      for (let i = 0; i < n; i++) {
        const x0 = b.x0 + i * lw, reg = clipBox(inner, x0 + 0.004, x0 + lw - 0.004, -9, transom - 0.025);
        if (reg.length < 3) continue;
        const leaf = sash(reg.map(([x, y]) => [x - x0 - (i < n / 2 ? 0 : lw), y] as P2), 0.045, 0.04, s.frame, glass, cols, rows, lod, i === 0 ? st : null, s.type === "leaded" ? 0.13 : 0);
        const hinge = new THREE.Group(); hinge.position.set(x0 + (i < n / 2 ? 0 : lw), 0, zf + 0.02); hinge.add(leaf);
        if (st.open > 0 && shape === "rect" && (i === 0 || r() < 0.5)) hinge.rotation.y = (i < n / 2 ? -1 : 1) * st.open * 1.6;
        g.add(hinge);
      }
    } else if (s.type === "storefront" || s.type === "ribbon" || s.type === "fixed" || s.type === "industrial" || s.type === "porthole") {
      const riser = s.type === "storefront" ? 0.45 : 0;
      if (riser) { const kp = clipBox(inner, -9, 9, -9, b.y0 + riser); g.add(slab(kp, 0.05, s.frame, zf)); }
      const transom = s.type === "storefront" && s.h > 2.2 ? b.y1 - 0.45 : b.y1;
      const reg = clipBox(inner, -9, 9, b.y0 + riser, transom);
      const c = s.cols ?? Math.max(1, Math.round((b.x1 - b.x0) / (s.type === "ribbon" ? 1.3 : 1.1)));
      g.add(sash(reg, 0.03, 0.05, s.frame, glass, c, s.rows ?? 1, lod, st));
      g.children[g.children.length - 1].position.z = zf;
      if (transom < b.y1) { const t = clipBox(inner, -9, 9, transom + 0.04, 99); const T = sash(t, 0.03, 0.05, s.frame, glass, c * 2, 1, lod, null); T.position.z = zf; g.add(T); g.add(bar2([b.x0, transom], [b.x1, transom], 0.08, fd, s.frame, zf)); }
      if (s.type === "industrial" && st.open > 0 && lod < 2) { // one pivoting pane
        const pw = (b.x1 - b.x0) / c, ph = (transom - b.y0) / (s.rows ?? 1), p = cb(pw - 0.03, ph - 0.03, 0.03, glass, b.x0 + pw * 1.5, b.y0 + ph * 2.5, zf + 0.02, -0.5);
        g.add(p);
      }
    }
  }
  // ---- sill ----
  if (s.sill !== null && s.type !== "slit") {
    const sm = s.sill ?? s.frame, sw = s.w + 0.16, sd = rev + 0.08;
    g.add(cbb(sw, 0.07, sd, sm, 0, -0.035, -rev + sd / 2, 0.012, 0.06));
  }
  // ---- head ----
  const hm = s.headMat ?? s.sill ?? s.frame, head = s.head ?? "none", top = bboxOf(hole).y1;
  if (head === "lintel" || head === "keystone" || head === "label") {
    const lw = s.w + (head === "label" ? 0.24 : 0.2), lh = head === "label" ? 0.12 : 0.2;
    g.add(cbb(lw, lh, 0.06, hm, 0, top + lh / 2 + 0.01, 0.03, 0.01));
    if (head === "label") for (const sx of [-1, 1]) g.add(cb(0.12, 0.25, 0.06, hm, sx * (lw / 2 - 0.06), top - 0.1, 0.03));
    if (head === "keystone") g.add(cbb(0.18, 0.3, 0.09, hm, 0, top + 0.12, 0.045, 0.01));
  } else if (head === "soldier") {
    g.add(cb(s.w + 0.12, 0.22, 0.03, hm, 0, top + 0.11, 0.015));
  } else if (head === "hood" || head === "pediment") {
    const lw = s.w + 0.34;
    g.add(cbb(lw, 0.09, 0.2, hm, 0, top + 0.2, 0.1, 0.015));
    g.add(cb(s.w + 0.2, 0.12, 0.05, hm, 0, top + 0.1, 0.025));
    if (head === "pediment") {
      const ph = lw * 0.22, tri: P2[] = [[-lw / 2, 0], [lw / 2, 0], [0, ph]];
      g.add(slab(tri, 0.1, hm, 0.06)); g.children[g.children.length - 1].position.y = top + 0.245;
      g.add(beam([-lw / 2 - 0.02, top + 0.25, 0.12], [0.01, top + 0.25 + ph + 0.03, 0.12], 0.06, 0.08, hm, [0, 0, 1]));
      g.add(beam([lw / 2 + 0.02, top + 0.25, 0.12], [-0.01, top + 0.25 + ph + 0.03, 0.12], 0.06, 0.08, hm, [0, 0, 1]));
    } else for (const sx of [-1, 1]) g.add(cb(0.08, 0.2, 0.16, hm, sx * (lw / 2 - 0.08), top + 0.06, 0.08));
  } else if (head === "voussoir") voussoirs(g, hole, hm, lod, r);
  // ---- casing (architrave on the wall face) ----
  if (s.casing) { const cw = s.casingW ?? 0.11; g.add(ring(inset(hole, -cw), cw, 0.035, s.casing, 0.0175)); }
  // ---- shutters ----
  if (s.shutters && st.shutter !== "none" && shape !== "circle") {
    const sw = s.w / 2, sh = s.h - (shape === "rect" ? 0 : s.w * 0.12), louv = s.shutters.louvred ?? true;
    for (const sx of [-1, 1]) {
      const p = new THREE.Group(), x0 = sx * (s.w / 2 + (s.casing ? (s.casingW ?? 0.11) : 0.02));
      const leaf = new THREE.Group();
      leaf.add(ring([[0, 0], [sw, 0], [sw, sh], [0, sh]], 0.06, 0.035, s.shutters.mat, 0));
      if (lod === 0 && louv) { for (let y = 0.1; y < sh - 0.08; y += 0.075) leaf.add(cb(sw - 0.1, 0.06, 0.012, s.shutters.mat, sw / 2, y, 0, -0.5)); leaf.add(cb(sw - 0.1, 0.05, 0.035, s.shutters.mat, sw / 2, sh * 0.5, 0)); }
      else { leaf.add(cb(sw - 0.1, sh - 0.1, 0.02, s.shutters.mat, sw / 2, sh / 2, -0.005)); if (lod < 2) for (const yy of [0.27, 0.72]) leaf.add(cb(sw - 0.2, sh * 0.36, 0.03, s.shutters.mat, sw / 2, sh * yy, 0.005)); }
      // hinge at the opening edge: theta 0 = closed over the opening, pi = folded back flat on the wall
      const th = st.shutter === "open" ? Math.PI - 0.02 : st.shutter === "half" ? Math.PI * (0.5 + r() * 0.2) : 0;
      leaf.scale.x = -sx; leaf.position.z = sx * 0 + 0.02;
      p.add(leaf); p.position.set(x0, 0, 0.045); p.rotation.y = sx * th; p.rotation.z = jit(r, 0.004);
      g.add(p);
    }
  }
  // ---- flower box (hero only) ----
  if (st.flowers && lod === 0 && s.sill !== null && s.type !== "slit" && s.type !== "storefront" && s.type !== "ribbon") {
    g.add(cbb(s.w * 0.9, 0.16, 0.2, "#7a5236:paint", 0, -0.16, 0.13, 0.015));
    const n = Math.max(3, Math.round(s.w * 6));
    for (let i = 0; i < n; i++) {
      const x = -s.w * 0.42 + (i / (n - 1)) * s.w * 0.84, leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075 + r() * 0.03, 0), R("#5d7d3a:leaf"));
      leaf.position.set(x, 0.01 + r() * 0.04, 0.13 + jit(r, 0.04)); leaf.castShadow = leaf.receiveShadow = true; g.add(leaf);
      if (r() < 0.6) g.add(cy(0.03, 0.03, 0.04, r() < 0.5 ? "#c9504a:paint" : "#e0b84a:paint", x + jit(r, 0.03), 0.08, 0.15, 6));
    }
  }
  return { group: g, hole };
};

/** voussoir ring over an arched / segmental opening (individual wedge stones, raised keystone) */
const voussoirs = (g: THREE.Group, hole: P2[], m: MatRef, lod: Lod, r: Rng) => {
  const b = bboxOf(hole), arch = hole.filter((p) => p[1] > b.y1 - (b.x1 - b.x0) * 0.6 && p[1] > 0.01 && Math.abs(p[1] - b.y1) < (b.x1 - b.x0));
  const pts = arch.filter((p) => !(Math.abs(Math.abs(p[0]) - (b.x1 - b.x0) / 2) < 1e-3 && p[1] < b.y1 - (b.x1 - b.x0) * 0.5));
  if (pts.length < 3) { g.add(cbb(b.x1 - b.x0 + 0.2, 0.22, 0.06, m, 0, b.y1 + 0.11, 0.03, 0.01)); return; }
  // resample along the curve
  const L: number[] = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1], n = Math.max(3, Math.round(tot / 0.2) | 1), at = (d: number): P2 => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const t = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
  const cx = 0, cyy = b.y1 - (b.x1 - b.x0) * 0.5;
  for (let i = 0; i < n; i++) {
    const d = ((i + 0.5) / n) * tot, p = at(d), q = at(Math.min(tot, d + 0.01)), ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const key = i === (n - 1) / 2, h = key ? 0.34 : 0.24 + (lod === 0 ? jit(r, 0.02) : 0), nx = -Math.sin(ang), ny = Math.cos(ang);
    const sgn = (p[0] - cx) * nx + (p[1] - cyy) * ny > 0 ? 1 : -1;
    g.add(lod === 0 ? cbb(tot / n - 0.015, h, key ? 0.09 : 0.06, m, p[0] + nx * sgn * h / 2, p[1] + ny * sgn * h / 2, key ? 0.045 : 0.03, 0.008, 0, 0, ang) : cb(tot / n - 0.015, h, key ? 0.09 : 0.06, m, p[0] + nx * sgn * h / 2, p[1] + ny * sgn * h / 2, key ? 0.045 : 0.03, 0, 0, ang));
  }
};

// ---------------- doors ----------------
export type DoorType = "panel" | "double" | "barn" | "shop" | "castle" | "glazed" | "plank" | "garage";
export type DoorSpec = {
  type: DoorType; w: number; h: number; shape?: Shape; rise?: number; transom?: number;
  leaf: MatRef; frame: MatRef; reveal?: number; casing?: MatRef | null; casingW?: number;
  head?: HeadType; headMat?: MatRef; hood?: "none" | "flat" | "bracketed" | "pediment" | "canopy"; hoodMat?: MatRef;
  hardware?: MatRef; open?: number;
};
/** door unit; hole outline includes transom/fanlight. Returns door anchor data too. */
export const doorUnit = (s: DoorSpec, lod: Lod, r: Rng, wallT = 0.3): Unit & { width: number } => {
  const g = new THREE.Group(), shape = s.shape ?? "rect", tr = s.transom ?? 0, H = s.h + tr, segs = lod === 2 ? 6 : 12;
  const hole = outline(shape, s.w, H, s.rise, segs), rev = s.reveal ?? 0.12, ft = 0.08, fd = 0.11, zf = -rev - fd / 2;
  const hw = s.hardware ?? "mat_metal_brass";
  g.add(cb(s.w + 0.2, H + 0.1, 0.02, ROOM, 0, H / 2, -wallT - 0.4));
  if (s.type !== "barn" && s.type !== "garage") g.add(ring(hole, ft, fd, s.frame, zf));
  const inner = inset(hole, s.type === "barn" || s.type === "garage" ? 0 : ft), b = bboxOf(inner);
  const leafTop = tr > 0 ? s.h - 0.02 : b.y1 + 1;
  if (tr > 0) { // fanlight / transom
    g.add(bar2([b.x0, s.h], [b.x1, s.h], 0.08, fd, s.frame, zf));
    const t = clipBox(inner, -9, 9, s.h + 0.04, 99);
    if (t.length > 2) { const T = sash(t, 0.02, 0.04, s.frame, GLASS, shape === "rect" ? 3 : 4, 1, lod, null); T.position.z = zf; g.add(T); if (shape !== "rect" && lod < 2) for (let k = 1; k < 4; k++) { const a = (k / 4) * Math.PI; g.add(bar2([0, s.h + 0.04], [Math.cos(a) * s.w * 0.45, s.h + 0.04 + Math.sin(a) * Math.min(s.w * 0.45, tr - 0.06)], 0.02, 0.03, s.frame, zf)); } }
  }
  const leafReg = clipBox(inner, -9, 9, -9, leafTop), lb = bboxOf(leafReg);
  const n = s.type === "double" || s.type === "castle" && s.w > 1.4 || s.type === "barn" ? 2 : 1, lw = (lb.x1 - lb.x0) / n;
  for (let i = 0; i < n; i++) {
    const x0 = lb.x0 + i * lw, reg = clipBox(leafReg, x0 + 0.003, x0 + lw - 0.003, -9, 99), hinge = new THREE.Group(), L = new THREE.Group();
    const hx = i === 0 ? x0 : x0 + lw, loc = reg.map(([x, y]) => [x - hx, y] as P2), lbb = bboxOf(loc);
    const cx = (lbb.x0 + lbb.x1) / 2, w = lbb.x1 - lbb.x0, hh = lbb.y1 - lbb.y0;
    L.add(slab(loc, 0.05, s.leaf, 0));
    if (s.type === "panel" || s.type === "double" || s.type === "glazed") {
      if (lod < 2) {
        const rows = s.type === "glazed" ? 2 : 3, pw = (w - 0.12 * (n === 1 ? 3 : 2)) / (n === 1 ? 2 : 1);
        const cols = n === 1 ? 2 : 1;
        for (let c = 0; c < cols; c++) for (let j = 0; j < rows; j++) {
          const ph = j === rows - 1 ? hh * 0.36 : (hh * 0.64 - 0.12 * (rows + 0.5)) / (rows - 1), py = j === rows - 1 ? hh * 0.58 + ph / 2 : 0.15 + j * (ph + 0.12) + ph / 2;
          const px = lbb.x0 + 0.12 + c * (pw + 0.12) + pw / 2;
          if (s.type === "glazed" && j === rows - 1) { L.add(cb(pw, ph, 0.02, GLASS, px, py, 0.015)); L.add(cb(0.025, ph, 0.03, s.leaf, px, py, 0.03)); }
          else { L.add(cbb(pw, ph, 0.03, s.leaf, px, py, 0.03, 0.012)); }
        }
      }
      const kx = i === 0 ? lbb.x1 - 0.09 : lbb.x0 + 0.09;
      if (lod < 2) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), R(hw)); k.position.set(kx, 1.0, 0.07); k.castShadow = true; L.add(k); L.add(cb(0.05, 0.14, 0.012, hw, kx, 1.0, 0.03)); }
    } else if (s.type === "shop") {
      L.add(cb(w - 0.16, hh - 0.5, 0.02, GLASS, cx, 0.3 + (hh - 0.5) / 2 + 0.08, 0.02));
      L.add(cb(w * 0.6, 0.04, 0.04, "mat_metal_brushed", cx, 1.0, 0.07));
    } else if (s.type === "plank" || s.type === "castle") {
      if (lod < 2) for (let x = lbb.x0 + 0.11; x < lbb.x1 - 0.05; x += 0.16) { const sp = clipLine(loc, [x, 0], [0, 1]); if (sp) L.add(bar2(sp[0], sp[1], 0.15, 0.03, s.leaf, 0.02)); }
      for (const y of s.type === "castle" ? [0.35, hh * 0.45, hh * 0.75] : [0.3, hh - 0.35]) { const sp = clipLine(loc, [0, y], [1, 0]); if (sp) L.add(bar2([sp[0][0] + 0.03, y], [sp[1][0] - 0.03, y], 0.07, 0.025, s.type === "castle" ? "#2e2a2c:metal" : s.leaf, 0.045)); }
      if (s.type === "castle" && lod === 0) {
        const stud = new THREE.SphereGeometry(0.022, 6, 4);
        for (let y = 0.2; y < hh - 0.15; y += 0.24) for (let x = lbb.x0 + 0.12; x < lbb.x1 - 0.08; x += 0.2) {
          if (!clipLine(loc, [x, y], [0, 1])) continue; const sp = clipLine(loc, [0, y], [1, 0]); if (!sp || x < sp[0][0] + 0.05 || x > sp[1][0] - 0.05) continue;
          const m = new THREE.Mesh(stud, R("#2e2a2c:metal")); m.position.set(x, y, 0.05); L.add(m);
        }
        const ring0 = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 5, 12), R("#2e2a2c:metal")); ring0.position.set(i === 0 ? lbb.x1 - 0.15 : lbb.x0 + 0.15, 1.05, 0.07); L.add(ring0);
      } else if (s.type === "plank" && lod < 2) { const sp = clipLine(loc, [0, 0.3], [1, 0]); if (sp) L.add(beam([sp[0][0] + 0.06, 0.34, 0.05], [sp[1][0] - 0.06, hh - 0.38, 0.05], 0.1, 0.025, s.leaf, [0, 0, 1])); const k = cy(0.02, 0.02, 0.12, hw, i === 0 ? lbb.x1 - 0.1 : lbb.x0 + 0.1, 1.0, 0.07, 6); k.rotation.x = Math.PI / 2; L.add(k); }
    } else if (s.type === "barn" || s.type === "garage") {
      // braced board leaf with a white frame and Z/X brace
      const fm = s.frame;
      L.add(ring([[lbb.x0, 0], [lbb.x1, 0], [lbb.x1, hh], [lbb.x0, hh]], 0.12, 0.04, fm, 0.035));
      L.add(beam([lbb.x0 + 0.1, 0.1, 0.04], [lbb.x1 - 0.1, hh - 0.1, 0.04], 0.12, 0.035, fm, [0, 0, 1]));
      if (s.type === "barn") L.add(beam([lbb.x1 - 0.1, 0.1, 0.04], [lbb.x0 + 0.1, hh - 0.1, 0.04], 0.12, 0.035, fm, [0, 0, 1]));
    }
    hinge.position.set(hx, 0, zf + 0.03);
    if (s.type !== "barn" && s.type !== "garage") hinge.userData.doorLeaf = { leaf: i, sign: i === 0 ? 1 : -1, width: w, handle: [i === 0 ? lbb.x1 - 0.09 : lbb.x0 + 0.09, 1.0, 0.07] };
    L.position.z = 0;
    hinge.add(L);
    const open = s.open ?? 0;
    if (open && s.type !== "barn" && s.type !== "garage") hinge.rotation.y = (i === 0 ? 1 : -1) * open * 1.4;
    if (s.type === "barn") { hinge.position.z = 0.1; hinge.position.x = hx + (i === 0 ? -1 : 1) * open * lw; }
    g.add(hinge);
  }
  if (s.type === "barn") { const tb = bboxOf(hole); g.add(cb(s.w * 2.1, 0.08, 0.06, "#2e2a2c:metal", 0, tb.y1 + 0.08, 0.16)); }
  // threshold
  g.add(cbb(s.w + 0.1, 0.05, rev + 0.05, "mat_stone_ashlar", 0, 0.025, -rev / 2 + 0.02, 0.01));
  // head / casing / hood
  const top = bboxOf(hole).y1, hm = s.headMat ?? s.frame;
  if (s.head === "voussoir") voussoirs(g, hole, hm, lod, r);
  else if (s.head === "keystone" || s.head === "lintel") { g.add(cbb(s.w + 0.24, 0.22, 0.06, hm, 0, top + 0.12, 0.03, 0.01)); if (s.head === "keystone") g.add(cbb(0.2, 0.32, 0.09, hm, 0, top + 0.14, 0.045, 0.01)); }
  if (s.casing) { const cw = s.casingW ?? 0.13; g.add(ring(inset(hole, -cw), cw, 0.04, s.casing, 0.02)); }
  const hood = s.hood ?? "none", hmm = s.hoodMat ?? s.casing ?? s.frame, ww = s.w + 0.5, ht = top + (s.casing ? 0.16 : 0.08);
  if (hood === "flat" || hood === "bracketed" || hood === "pediment") {
    g.add(cbb(ww, 0.1, 0.4, hmm, 0, ht + 0.05, 0.2, 0.02));
    if (hood !== "flat") for (const sx of [-1, 1]) {
      const br = slab([[0, 0], [0.36, 0], [0.36, -0.05], [0.1, -0.12], [0, -0.42]], 0.08, hmm, 0);
      br.rotation.set(0, -Math.PI / 2, 0); br.position.set(sx * (ww / 2 - 0.1), ht, 0.02); g.add(br);
    }
    if (hood === "pediment") { const tri: P2[] = [[-ww / 2, 0], [ww / 2, 0], [0, ww * 0.24]]; const p = slab(tri, 0.36, hmm, 0.2); p.position.y = ht + 0.1; g.add(p); }
  } else if (hood === "canopy") {
    const c = beam([-ww / 2 - 0.1, ht + 0.35, 0.02], [ww / 2 + 0.1, ht + 0.35, 0.02], 0.9, 0.06, hmm, [0, 0, 1]); void c;
    const roof = cb(ww + 0.3, 0.06, 1.0, hmm, 0, ht + 0.12, 0.5, 0.18); g.add(roof);
    for (const sx of [-1, 1]) g.add(beam([sx * ww / 2, ht - 0.15, 0.02], [sx * ww / 2, ht + 0.2, 0.9], 0.04, 0.04, "#2e2a2c:metal"));
  }
  return { group: g, hole, width: s.w };
};
