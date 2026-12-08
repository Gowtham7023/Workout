// Architectural parts: columns (classical orders simplified, turned posts, timber posts), railings and balustrades,
// exterior steps and stairs (with `climb` data), chimneys, porches, balconies, awnings, sign boards with raised
// lettering, bell cupola, crenellated parapets. All parametric; local frames documented per function.
import * as THREE from "three";
import { M, lathe, cyl, extrude } from "../../core/geom";
import type { Anchor } from "../../core/types";
import { type MatRef, type Lod, type Rng, type V3, type P2, R, cb, cbb, cy, beam, rod, slab, jit } from "../kit";
import { coneRoof } from "./roofs";

// ---------------- columns ----------------
export type ColumnKind = "doric" | "tuscan" | "ionic" | "corinthian" | "turned" | "square" | "timber" | "chamfered" | "lacquer";
/** column standing on y = 0 with total height h (base + shaft + capital), diameter dia */
export const column = (kind: ColumnKind, h: number, dia: number, mat: MatRef, lod: Lod, capMat?: MatRef) => {
  const g = new THREE.Group(), r = dia / 2, seg = lod === 2 ? 8 : lod === 1 ? 12 : 18, cm = capMat ?? mat;
  if (kind === "square" || kind === "timber" || kind === "chamfered") {
    g.add(cbb(dia, h, dia, mat, 0, h / 2, 0, kind === "chamfered" ? dia * 0.18 : 0.015));
    if (kind !== "timber") { g.add(cbb(dia * 1.3, 0.14, dia * 1.3, cm, 0, 0.07, 0, 0.02)); g.add(cbb(dia * 1.35, 0.12, dia * 1.35, cm, 0, h - 0.06, 0, 0.02)); }
    return g;
  }
  if (kind === "turned") {
    // Victorian porch post: square base block, turned shaft with rings and a vase, square top block
    const sb = Math.min(0.8, h * 0.28), st = 0.32;
    g.add(cbb(dia * 1.25, sb, dia * 1.25, mat, 0, sb / 2, 0, 0.015));
    const L = h - sb - st, p: [number, number][] = [[r * 1.0, 0], [r * 1.05, 0.04], [r * 0.7, 0.1], [r * 0.62, 0.2], [r * 0.85, L * 0.32], [r * 0.95, L * 0.42], [r * 0.7, L * 0.52], [r * 0.55, L * 0.62],
      [r * 0.5, L * 0.82], [r * 0.8, L * 0.88], [r * 0.85, L * 0.92], [r * 0.6, L * 0.95], [r * 0.95, L]];
    const sh = M(lathe(p, seg), R(mat)); sh.position.y = sb; g.add(sh);
    g.add(cbb(dia * 1.25, st, dia * 1.25, mat, 0, h - st / 2, 0, 0.015));
    return g;
  }
  if (kind === "lacquer") { // East Asian round timber column on a stone drum
    g.add(M(lathe([[r * 1.5, 0], [r * 1.55, 0.08], [r * 1.35, 0.22], [r * 1.05, 0.26]], seg), R(cm)));
    const s = M(cyl(r, r * 1.03, h - 0.26, seg), R(mat)); s.position.y = 0.26; g.add(s);
    return g;
  }
  // classical: plinth + base mouldings, entasis shaft (fluted for doric/ionic/corinthian at lod 0), capital
  const baseH = kind === "doric" ? 0 : dia * 0.5, capH = kind === "corinthian" ? dia * 1.1 : dia * 0.5, sh = h - baseH - capH;
  if (baseH > 0) {
    g.add(cbb(dia * 1.4, dia * 0.18, dia * 1.4, cm, 0, dia * 0.09, 0, 0.01));
    g.add(M(lathe([[r * 1.3, dia * 0.18], [r * 1.32, dia * 0.24], [r * 1.18, dia * 0.32], [r * 1.12, dia * 0.38], [r * 1.22, dia * 0.42], [r * 1.0, baseH]], seg), R(cm)));
  }
  const prof: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push([r * (1 - 0.16 * Math.pow(t, 1.6)) * (1 + 0.025 * Math.sin(Math.PI * t * 0.8)), t * sh]); }
  const shaft = lathe(prof, lod === 0 && kind !== "tuscan" ? 40 : seg);
  if (lod === 0 && kind !== "tuscan") { // flutes: radial grooves
    const p = shaft.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.045 * Math.pow(Math.abs(Math.sin(a * 10)), 0.6); p.setXYZ(i, x * k, p.getY(i), z * k); }
    shaft.computeVertexNormals();
  }
  const S = M(shaft, R(mat)); S.position.y = baseH; g.add(S);
  const y0 = baseH + sh, rt = r * 0.84;
  if (kind === "doric" || kind === "tuscan") {
    g.add(M(lathe([[rt, 0], [rt * 1.04, 0.03], [rt * 1.0, 0.06], [rt * 1.3, capH * 0.55], [rt * 1.32, capH * 0.6]], seg), R(cm)).translateY(y0));
    g.add(cbb(dia * 1.25, capH * 0.4, dia * 1.25, cm, 0, y0 + capH * 0.8, 0, 0.01));
  } else if (kind === "ionic") {
    g.add(M(lathe([[rt, 0], [rt * 1.12, capH * 0.35], [rt * 1.15, capH * 0.5]], seg), R(cm)).translateY(y0));
    for (const sx of [-1, 1]) { const v = M(cyl(capH * 0.32, capH * 0.32, dia * 1.0, 12), R(cm)); v.rotation.x = Math.PI / 2; v.position.set(sx * dia * 0.55, y0 + capH * 0.48, dia * 0.5); g.add(v); }
    g.add(cbb(dia * 1.3, capH * 0.35, dia * 1.0, cm, 0, y0 + capH * 0.5, 0, 0.01));
    g.add(cbb(dia * 1.25, capH * 0.18, dia * 1.25, cm, 0, y0 + capH * 0.9, 0, 0.01));
  } else {
    g.add(M(lathe([[rt, 0], [rt * 1.05, capH * 0.3], [rt * 1.2, capH * 0.6], [rt * 1.45, capH * 0.85], [rt * 1.4, capH * 0.88]], seg), R(cm)).translateY(y0));
    if (lod < 2) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, l = M(new THREE.IcosahedronGeometry(dia * 0.16, 0), R(cm)); l.scale.set(1, 1.6, 0.6); l.position.set(Math.cos(a) * rt * 1.05, y0 + capH * 0.35 + (i % 2) * capH * 0.2, Math.sin(a) * rt * 1.05); l.rotation.y = -a; g.add(l); }
    g.add(cbb(dia * 1.4, capH * 0.15, dia * 1.4, cm, 0, y0 + capH * 0.93, 0, 0.01));
  }
  return g;
};

// ---------------- railings ----------------
export type RailKind = "baluster" | "turned" | "picket" | "iron" | "glass" | "rope" | "solid" | "lattice";
/** railing from a to b (in xz at height y0), height h; posts at ends (and every `postStep`) */
export const railing = (a: V3, b: V3, h: number, kind: RailKind, mat: MatRef, lod: Lod, opts: { postStep?: number; posts?: boolean; postMat?: MatRef; topMat?: MatRef } = {}) => {
  const g = new THREE.Group(), L = Math.hypot(b[0] - a[0], b[2] - a[2]), dir = [(b[0] - a[0]) / L, (b[2] - a[2]) / L];
  const P = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
  const tm = opts.topMat ?? mat, pm = opts.postMat ?? mat;
  if (opts.posts !== false) {
    const n = Math.max(1, Math.round(L / (opts.postStep ?? 2.4)));
    for (let i = 0; i <= n; i++) { const p = P(i / n, 0), pw = kind === "iron" || kind === "glass" ? 0.05 : 0.11; g.add(cbb(pw, h + 0.06, pw, pm, p[0], p[1] + (h + 0.06) / 2, p[2], 0.01));
      if (kind !== "iron" && kind !== "glass" && lod < 2) { const k = M(new THREE.SphereGeometry(0.06, 8, 6), R(pm)); k.position.set(p[0], p[1] + h + 0.1, p[2]); k.castShadow = true; g.add(k); } }
  }
  const topW = kind === "iron" || kind === "glass" ? 0.05 : 0.09;
  g.add(beam(P(0, h), P(1, h), topW, kind === "iron" ? 0.04 : 0.06, tm));
  if (kind !== "glass" && kind !== "solid") g.add(beam(P(0, 0.08), P(1, 0.08), topW * 0.9, 0.05, tm));
  if (kind === "glass") { const p = beam(P(0, h * 0.5), P(1, h * 0.5), 0.02, h - 0.12, "mat_glass_frosted"); g.add(p); }
  else if (kind === "solid") g.add(beam(P(0, h * 0.5 - 0.02), P(1, h * 0.5 - 0.02), 0.1, h - 0.06, mat));
  else if (kind === "rope") { g.add(rod(P(0, h * 0.55), P(1, h * 0.55), 0.02, mat)); }
  else if (kind === "lattice") {
    const m = Math.max(2, Math.round(L / 0.3));
    for (let i = 0; i < m; i++) { g.add(beam(P(i / m, 0.1), P((i + 1) / m, h - 0.04), 0.03, 0.025, mat)); g.add(beam(P((i + 1) / m, 0.1), P(i / m, h - 0.04), 0.03, 0.025, mat)); }
  } else if (lod < 2 || kind === "picket") {
    const step = kind === "iron" ? 0.12 : kind === "picket" ? 0.14 : 0.16, m = Math.max(1, Math.floor(L / step));
    const bal = kind === "turned" || kind === "baluster" ? lathe(kind === "baluster" ? [[0.05, 0], [0.05, 0.05], [0.035, 0.08], [0.06, h * 0.3], [0.035, h * 0.62], [0.03, h * 0.7], [0.045, h * 0.76], [0.04, h - 0.14]] : [[0.025, 0], [0.03, 0.05], [0.02, 0.1], [0.035, h * 0.45], [0.02, h * 0.7], [0.028, h - 0.14]], lod === 0 ? 8 : 6) : null;
    for (let i = 1; i < m; i++) {
      const p = P(i / m, 0.11);
      if (bal) { const mm = M(bal, R(mat)); mm.position.set(...p); g.add(mm); }
      else if (kind === "iron") { g.add(rod(p, [p[0], p[1] + h - 0.13, p[2]], 0.012, mat, 5)); }
      else { const pk = cbb(0.07, h + 0.1, 0.022, mat, p[0], p[1] - 0.05 + (h + 0.1) / 2, p[2], 0.008); pk.rotation.y = Math.atan2(dir[0], dir[1]) + Math.PI / 2; g.add(pk); }
    }
    if (kind === "iron" && lod === 0) for (let i = 0; i < m; i += 2) { const p = P((i + 0.5) / m, h - 0.22); const c = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 4, 10), R(mat)); c.position.set(...p); c.rotation.y = Math.atan2(dir[0], dir[1]) + Math.PI / 2; g.add(c); }
  }
  return g;
};

// ---------------- steps / stairs ----------------
/** straight exterior steps rising toward -z, front edge at z = 0, from y = 0 to `rise`; returns group + climb anchor */
export const steps = (width: number, rise: number, mat: MatRef, opts: { tread?: number; landing?: number; cheeks?: MatRef | null; rail?: RailKind | null; railMat?: MatRef; lod?: Lod } = {}) => {
  const n = Math.max(1, Math.round(rise / 0.17)), rh = rise / n, tr = opts.tread ?? 0.3, g = new THREE.Group();
  for (let k = 1; k <= n; k++) g.add(cbb(width, k * rh, tr + (k === n ? opts.landing ?? 0 : 0) + 0.02, mat, 0, (k * rh) / 2, -(k - 1) * tr - tr / 2 - (k === n ? (opts.landing ?? 0) / 2 : 0), 0.015));
  const depth = n * tr + (opts.landing ?? 0);
  if (opts.cheeks) for (const sx of [-1, 1]) {
    const prof: P2[] = [[0, 0], [depth, 0], [depth, rise + 0.12], [depth - (opts.landing ?? 0) - tr * 0.5, rise + 0.12], [0.1, 0.25], [0, 0.25]];
    const ch = slab(prof, 0.24, opts.cheeks, 0); ch.rotation.y = Math.PI / 2; ch.position.set(sx * (width / 2 + 0.12), 0, 0); g.add(ch);
  }
  if (opts.rail) for (const sx of [-1, 1]) g.add(railing([sx * (width / 2 - 0.06), 0.15, -0.1], [sx * (width / 2 - 0.06), rise, -(depth - (opts.landing ?? 0)) + 0.1], 0.85, opts.rail, opts.railMat ?? "#2e2a2c:metal", opts.lod ?? 1, { postStep: 9 }));
  const anchor: Anchor = { id: "steps", kind: "climb", pos: [0, 0, 0.25], dir: [0, 0, -1], data: { stepH: +rh.toFixed(3), stepD: tr, steps: n } };
  return { group: g, depth, anchor, n, rh };
};
/** open stringer stair (timber / steel) rising toward -z with handrails */
export const stair = (width: number, rise: number, mat: MatRef, railKind: RailKind, railMat: MatRef, lod: Lod) => {
  const n = Math.max(2, Math.round(rise / 0.18)), rh = rise / n, tr = 0.28, run = (n - 1) * tr + 0.3, g = new THREE.Group();
  for (let k = 1; k <= n; k++) g.add(cbb(width, 0.05, tr + 0.03, mat, 0, k * rh - 0.025, -(k - 1) * tr - tr / 2, 0.01));
  for (const sx of [-1, 1]) {
    g.add(beam([sx * (width / 2 + 0.03), 0.05, 0.1], [sx * (width / 2 + 0.03), rise - 0.02, -run + 0.05], 0.06, 0.26, mat));
    g.add(railing([sx * (width / 2 + 0.03), 0.18, 0.05], [sx * (width / 2 + 0.03), rise + 0.1, -run + 0.1], 0.9, railKind, railMat, lod, { postStep: 99 }));
  }
  return { group: g, run, anchor: { id: "stair", kind: "climb", pos: [0, 0, 0.3], dir: [0, 0, -1], data: { stepH: +rh.toFixed(3), stepD: tr, steps: n } } as Anchor };
};

// ---------------- chimneys ----------------
/** brick/stone stack from y0 up to top, centred at (x, z); corbelled cap and pots */
export const chimney = (x: number, z: number, y0: number, top: number, w: number, d: number, mat: MatRef, lod: Lod, r: Rng, opts: { pots?: number; capMat?: MatRef; potMat?: MatRef; shoulders?: boolean } = {}) => {
  const g = new THREE.Group(), cm = opts.capMat ?? mat;
  if (opts.shoulders) { // external gable chimney: wide base, sloped shoulders
    const bh = (top - y0) * 0.45;
    g.add(cbb(w * 1.7, bh, d * 1.25, mat, 0, y0 + bh / 2, 0, 0.02));
    g.add(beam([-w * 0.85, y0 + bh, 0], [-w * 0.5, y0 + bh + 0.6, 0], 0.08, d * 1.25, mat, [0, 0, 1]));
    g.add(beam([w * 0.85, y0 + bh, 0], [w * 0.5, y0 + bh + 0.6, 0], 0.08, d * 1.25, mat, [0, 0, 1]));
    const sh = M(slab([[-w * 0.85, 0], [w * 0.85, 0], [w * 0.5, 0.6], [-w * 0.5, 0.6]], d * 1.2, mat, 0).geometry, R(mat)); sh.position.y = y0 + bh; g.add(sh);
  }
  g.add(cbb(w, top - y0, d, mat, 0, (y0 + top) / 2, 0, 0.015));
  g.add(cbb(w + 0.12, 0.1, d + 0.12, cm, 0, top - 0.25, 0, 0.012));
  g.add(cbb(w + 0.16, 0.12, d + 0.16, cm, 0, top + 0.06, 0, 0.015));
  const n = opts.pots ?? Math.max(1, Math.round(w / 0.4));
  if (lod < 2) for (let i = 0; i < n; i++) {
    const px = -w / 2 + ((i + 0.5) * w) / n, ph = 0.35 + jit(r, 0.08);
    const pot = M(lathe([[0.1, 0], [0.12, 0.05], [0.09, ph * 0.6], [0.11, ph - 0.05], [0.1, ph], [0.07, ph]], 10), R(opts.potMat ?? "#b8684a:ceramic"));
    pot.position.set(px, top + 0.12, jit(r, 0.03)); g.add(pot);
  }
  g.position.set(x, 0, z);
  return g;
};
/** tall round industrial chimney stack on a square base */
export const stack = (h: number, rBase: number, mat: MatRef, bandMat: MatRef, lod: Lod) => {
  const g = new THREE.Group();
  g.add(cbb(rBase * 2.6, 2.2, rBase * 2.6, mat, 0, 1.1, 0, 0.03));
  g.add(cbb(rBase * 2.8, 0.25, rBase * 2.8, bandMat, 0, 2.2, 0, 0.03));
  const s = M(cyl(rBase * 0.62, rBase, h - 2.3, lod === 2 ? 10 : 18), R(mat)); s.position.y = 2.3; g.add(s);
  for (const t of [0.35, 0.65]) g.add(M(cyl(rBase * (1 - 0.38 * t) + 0.05, rBase * (1 - 0.38 * t) + 0.05, 0.18, 18), R(bandMat)).translateY(2.3 + (h - 2.3) * t));
  g.add(M(lathe([[rBase * 0.62, 0], [rBase * 0.75, 0.25], [rBase * 0.75, 0.6], [rBase * 0.62, 0.65], [rBase * 0.55, 0.65]], 18), R(bandMat)).translateY(h - 0.05));
  return g;
};

// ---------------- awnings / signs ----------------
/** striped canvas awning over width w projecting depth p from the wall (local: wall at z = 0, top at y = 0, drops down) */
export const awning = (w: number, p: number, drop: number, cols: [MatRef, MatRef], lod: Lod, frameMat: MatRef = "#2e2a2c:metal") => {
  const g = new THREE.Group(), n = Math.max(2, Math.round(w / 0.35)), sw = w / n, ang = Math.atan2(drop, p), L = Math.hypot(p, drop);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * sw, m = cols[i % 2];
    g.add(cb(sw + 0.002, 0.02, L, m, x, -drop / 2, p / 2, ang));
    // scalloped valance
    const v = lod < 2 ? slab([[-sw / 2, 0], [sw / 2, 0], [sw / 2, -0.18], [sw * 0.3, -0.24], [0, -0.26], [-sw * 0.3, -0.24], [-sw / 2, -0.18]], 0.015, m, 0) : cb(sw, 0.2, 0.015, m, 0, -0.1, 0);
    v.position.set(lod < 2 ? x : x, -drop, p + 0.005); g.add(v);
  }
  if (lod < 2) for (const sx of [-1, 1]) g.add(rod([sx * (w / 2 - 0.05), -drop, p], [sx * (w / 2 - 0.05), -drop * 0.1 - 0.5, 0.02], 0.015, frameMat));
  g.add(rod([-w / 2, -drop, p - 0.01], [w / 2, -drop, p - 0.01], 0.02, frameMat));
  return g;
};
/** sign board with raised "lettering" blocks (abstract glyph rhythm, readable as text from afar); local: on wall z = 0 */
export const signBoard = (w: number, h: number, board: MatRef, letters: MatRef, r: Rng, lod: Lod, frame?: MatRef) => {
  const g = new THREE.Group();
  g.add(cbb(w, h, 0.08, board, 0, h / 2, 0.04, 0.02));
  if (frame) g.add(...[[0, h - 0.03], [0, 0.03]].map(([x, y]) => cb(w + 0.04, 0.06, 0.1, frame, x, y, 0.05)), cb(0.06, h, 0.1, frame, -w / 2, h / 2, 0.05), cb(0.06, h, 0.1, frame, w / 2, h / 2, 0.05));
  if (lod < 2) {
    const n = Math.max(3, Math.floor((w - 0.4) / (h * 0.55))), lw = (w - 0.4) / n;
    for (let i = 0; i < n; i++) {
      if (r() < 0.12 && i > 0 && i < n - 1) continue; // word gap
      const x = -w / 2 + 0.2 + (i + 0.5) * lw, lh = h * 0.5, kind = Math.floor(r() * 4);
      if (kind === 0) g.add(cb(lw * 0.18, lh, 0.03, letters, x - lw * 0.22, h / 2, 0.095), cb(lw * 0.18, lh, 0.03, letters, x + lw * 0.22, h / 2, 0.095), cb(lw * 0.5, lh * 0.16, 0.03, letters, x, h / 2, 0.095));
      else if (kind === 1) { const t = new THREE.Mesh(new THREE.TorusGeometry(lh * 0.36, lh * 0.1, 4, 12), R(letters)); t.position.set(x, h / 2, 0.095); t.scale.set(0.8, 1, 1); g.add(t); }
      else if (kind === 2) g.add(cb(lw * 0.18, lh, 0.03, letters, x - lw * 0.2, h / 2, 0.095), cb(lw * 0.5, lh * 0.16, 0.03, letters, x, h / 2 + lh * 0.42, 0.095), cb(lw * 0.45, lh * 0.16, 0.03, letters, x, h / 2, 0.095), cb(lw * 0.5, lh * 0.16, 0.03, letters, x, h / 2 - lh * 0.42, 0.095));
      else g.add(cb(lw * 0.5, lh * 0.16, 0.03, letters, x, h / 2 + lh * 0.42, 0.095), cb(lw * 0.18, lh, 0.03, letters, x, h / 2, 0.095));
    }
  }
  return g;
};

// ---------------- bell cupola ----------------
/** square open belfry with arched openings, bell, ogee/pyramid cap and weather vane; base at y = 0 */
export const cupola = (s: number, h: number, mat: MatRef, roofMat: MatRef, trim: MatRef, lod: Lod) => {
  const g = new THREE.Group();
  g.add(cbb(s + 0.2, 0.9, s + 0.2, mat, 0, 0.45, 0, 0.02));
  g.add(cbb(s + 0.4, 0.12, s + 0.4, trim, 0, 0.96, 0, 0.02));
  const ph = h - 1.6;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cbb(0.18, ph, 0.18, trim, sx * (s / 2 - 0.09), 1.02 + ph / 2, sz * (s / 2 - 0.09), 0.02));
  for (let k = 0; k < 4; k++) { // arched spandrel on every side
    const w = s - 0.36, pts: P2[] = [[-w / 2, 0.44], [-w / 2, 0]];
    for (let i = 1; i < 10; i++) { const t = Math.PI - (i / 10) * Math.PI; pts.push([Math.cos(t) * w / 2, Math.sin(t) * 0.3]); }
    pts.push([w / 2, 0], [w / 2, 0.44]);
    const sp = slab(pts, 0.1, trim, 0); sp.position.set(0, 1.02 + ph - 0.44, s / 2 - 0.09);
    const holder = new THREE.Group(); holder.add(sp); holder.rotation.y = (k * Math.PI) / 2; g.add(holder);
  }
  g.add(cbb(s + 0.3, 0.16, s + 0.3, trim, 0, 1.02 + ph + 0.08, 0, 0.02));
  // bell
  const bell = M(lathe([[0.02, 0], [0.24, 0.0], [0.26, 0.04], [0.2, 0.16], [0.16, 0.34], [0.14, 0.42], [0.05, 0.46], [0, 0.47]], 14), R("mat_metal_brass"));
  bell.position.y = 1.02 + ph - 0.95; g.add(bell);
  g.add(cb(s - 0.2, 0.08, 0.08, "mat_wood_walnut", 0, 1.02 + ph - 0.45, 0));
  // ogee cap
  const capY = 1.02 + ph + 0.16, cs = (s + 0.3) / 2 * Math.SQRT2;
  const cap = M(lathe([[cs, 0], [cs * 0.9, 0.12], [cs * 0.55, 0.45], [cs * 0.38, 0.8], [cs * 0.15, 1.15], [0.04, 1.4], [0, 1.45]], 4), R(roofMat));
  cap.rotation.y = Math.PI / 4; cap.position.y = capY; g.add(cap);
  if (lod < 2) {
    const vy = capY + 1.4;
    g.add(rod([0, vy, 0], [0, vy + 0.9, 0], 0.015, "#2e2a2c:metal"));
    g.add(rod([-0.3, vy + 0.55, 0], [0.3, vy + 0.55, 0], 0.012, "#2e2a2c:metal"), rod([0, vy + 0.55, -0.3], [0, vy + 0.55, 0.3], 0.012, "#2e2a2c:metal"));
    const arrow = slab([[-0.35, 0], [0.25, 0], [0.25, -0.06], [0.4, 0.05], [0.25, 0.16], [0.25, 0.1], [-0.35, 0.1], [-0.45, 0.2], [-0.45, -0.1]], 0.012, "#2e2a2c:metal", 0); arrow.position.y = vy + 0.72; g.add(arrow);
  }
  return g;
};

// ---------------- crenellated parapet (castle) ----------------
/** merlon outline for a parapet of length L, height h (crenel depth cd, merlon width mw, gap gw); bottom at y = 0 */
export const crenelTop = (L: number, h: number, mw = 0.8, gw = 0.55, cd = 0.6): P2[] => {
  const n = Math.max(1, Math.round((L + gw) / (mw + gw))), m = (L - (n - 1) * gw) / n, pts: P2[] = [[-L / 2, 0], [L / 2, 0]];
  let x = L / 2;
  for (let i = 0; i < n; i++) { pts.push([x, h]); x -= m; pts.push([x, h]); if (i < n - 1) { pts.push([x, h - cd]); x -= gw; pts.push([x, h - cd]); } }
  return pts;
};
/** round tower built from flat facets (UV-continuous), radius rad, height h; optional arrow slits */
export const roundTower = (rad: number, h: number, mat: MatRef, lod: Lod, opts: { facets?: number; slits?: number[]; batter?: number } = {}) => {
  const n = opts.facets ?? (lod === 2 ? 12 : 20), g = new THREE.Group(), pw = 2 * rad * Math.sin(Math.PI / n), t = 0.5;
  const ap = rad * Math.cos(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, holes: P2[][] = [];
    if (opts.slits && i % 5 === 2) for (const y of opts.slits) holes.push([[-0.07, y], [0.07, y], [0.07, y + 0.9], [-0.07, y + 0.9]]);
    const geo = extrude([[-pw / 2 - 0.004 + i * pw, 0], [pw / 2 + 0.004 + i * pw, 0], [pw / 2 + 0.004 + i * pw, h], [-pw / 2 - 0.004 + i * pw, h]], t, 0, holes.map((hh) => hh.map(([x, y]) => [x + i * pw, y] as P2).reverse()));
    geo.translate(-i * pw, 0, -t / 2);
    const m = M(geo, R(mat)); m.position.set(Math.sin(a) * ap, 0, Math.cos(a) * ap); m.rotation.y = a; g.add(m);
    for (const hh of holes) { const back = cb(0.2, 1.0, 0.02, "#3b3431:matte", 0, hh[0][1] + 0.45, -t - 0.1); m.add(back); }
  }
  if (opts.batter) g.add(M(cyl(rad + 0.02, rad + opts.batter, 1.2, n), R(mat)));
  return g;
};
export { coneRoof };
