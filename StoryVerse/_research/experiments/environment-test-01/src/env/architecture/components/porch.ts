// Porches / verandas and balconies. Local frame: building wall face at z = 0, the porch extends towards +z.
import * as THREE from "three";
import type { Anchor } from "../../core/types";
import { type MatRef, type Lod, type Rng, type P2, cb, cbb, slab, jit } from "../kit";
import { column, railing, steps, type ColumnKind, type RailKind } from "./parts";
import { buildRoof } from "./roofs";

export type PorchSpec = {
  w: number; depth: number; floorY: number; eaveY: number;
  post: ColumnKind; postDia: number; postMat: MatRef;
  rail: RailKind | null; railMat: MatRef; deckMat: MatRef; skirt?: MatRef | null;
  roofMat: MatRef; pitch?: number; fascia?: MatRef; ceiling?: MatRef;
  stepsX?: number[]; stepsW?: number; stepsMat?: MatRef;
  brackets?: MatRef | null; posts?: number;
};
/** porch with deck, posts/columns, railing, shed roof, steps; returns anchors (climb on every step run) */
export const porch = (s: PorchSpec, lod: Lod, r: Rng) => {
  const g = new THREE.Group(), anchors: Anchor[] = [], D = s.depth, fy = s.floorY;
  // deck + skirt
  g.add(cb(s.w, 0.1, D, s.deckMat, 0, fy - 0.05, D / 2));
  g.add(cb(s.w + 0.04, 0.16, 0.06, s.fascia ?? s.postMat, 0, fy - 0.12, D + 0.01));
  for (const sx of [-1, 1]) g.add(cb(0.06, 0.16, D, s.fascia ?? s.postMat, sx * (s.w / 2 + 0.01), fy - 0.12, D / 2));
  if (fy > 0.25) {
    if (s.skirt !== null) {
      g.add(cb(s.w - 0.1, fy - 0.2, 0.03, "#3b3431:matte", 0, (fy - 0.2) / 2, D - 0.15));
      if (lod < 2) g.add(railing([-s.w / 2 + 0.05, 0.02, D - 0.1], [s.w / 2 - 0.05, 0.02, D - 0.1], fy - 0.25, "lattice", s.skirt ?? s.postMat, lod, { posts: false }));
    }
    for (let x = -s.w / 2 + 0.2; x <= s.w / 2 - 0.19; x += (s.w - 0.4) / Math.max(1, Math.round(s.w / 2.4))) g.add(cb(0.2, fy - 0.2, 0.2, "mat_brick_red", x, (fy - 0.2) / 2, D - 0.2));
  }
  // posts
  const n = s.posts ?? Math.max(2, Math.round(s.w / 2.6) + 1), ph = s.eaveY - fy - 0.22, xs: number[] = [];
  for (let i = 0; i < n; i++) xs.push(-s.w / 2 + 0.18 + (i * (s.w - 0.36)) / (n - 1));
  for (const x of xs) { const c = column(s.post, ph, s.postDia, s.postMat, lod); c.position.set(x + jit(r, 0.01), fy, D - 0.2); g.add(c);
    if (s.brackets && lod < 2) for (const sx of [-1, 1]) { if ((x === xs[0] && sx < 0) || (x === xs[xs.length - 1] && sx > 0)) continue; const b = slab([[0, 0], [0.42, 0], [0.42, -0.05], [0.12, -0.08], [0.02, -0.42], [0, -0.42]] as P2[], 0.04, s.brackets, 0); b.scale.x = sx; b.position.set(x + sx * s.postDia * 0.5, s.eaveY - 0.22, D - 0.2); g.add(b); } }
  // beam / frieze
  g.add(cbb(s.w + 0.1, 0.24, 0.2, s.fascia ?? s.postMat, 0, s.eaveY - 0.11, D - 0.2, 0.015));
  // roof
  const rf = buildRoof({ kind: "shed", pitch: s.pitch ?? 14, overhang: 0.25, gableOverhang: 0.15, thick: 0.12, mat: s.roofMat, soffit: s.ceiling ?? "mat_wood_painted_white", fascia: s.fascia ?? s.postMat }, s.w / 2, (D + 0.1) / 2, s.eaveY, lod, r);
  rf.group.position.z = (D + 0.1) / 2 - 0.05; g.add(rf.group);
  if (lod < 2) g.add(cb(s.w, 0.03, D, s.ceiling ?? "mat_wood_painted_white", 0, s.eaveY - 0.02, D / 2));
  // railings between posts (gaps at steps)
  const sw = s.stepsW ?? 1.8, stepsX = s.stepsX ?? [0];
  if (s.rail) for (let i = 0; i < xs.length - 1; i++) {
    let a = xs[i] + s.postDia * 0.6, b = xs[i + 1] - s.postDia * 0.6;
    const gap = stepsX.find((x) => x > a - 0.1 && x < b + 0.1);
    const segs: [number, number][] = gap !== undefined ? [[a, gap - sw / 2], [gap + sw / 2, b]] : [[a, b]];
    for (const [p, q] of segs) if (q - p > 0.3) g.add(railing([p, fy, D - 0.2], [q, fy, D - 0.2], 0.9, s.rail, s.railMat, lod, { posts: false }));
    void a; void b; a = b;
  }
  if (s.rail) for (const sx of [-1, 1]) g.add(railing([sx * (s.w / 2 - 0.18), fy, 0.15], [sx * (s.w / 2 - 0.18), fy, D - 0.35], 0.9, s.rail, s.railMat, lod, { posts: false }));
  // steps
  for (const x of stepsX) {
    if (fy < 0.1) continue;
    const st = steps(sw, fy, s.stepsMat ?? s.deckMat, { tread: 0.3, lod, cheeks: null });
    st.group.position.set(x, 0, D + st.depth); g.add(st.group);
    anchors.push({ ...st.anchor, id: `porch_steps_${anchors.length}`, pos: [x, 0, D + st.depth + 0.3] });
  }
  return { group: g, anchors };
};

/** balcony: slab on brackets with railing on three sides; floor at y = 0, wall face z = 0 */
export const balcony = (w: number, depth: number, floorMat: MatRef, rail: RailKind, railMat: MatRef, lod: Lod, brackets: MatRef | null = floorMat) => {
  const g = new THREE.Group();
  g.add(cbb(w, 0.14, depth, floorMat, 0, -0.07, depth / 2, 0.02));
  if (brackets) for (const x of [-w / 2 + 0.25, w / 2 - 0.25, ...(w > 3 ? [0] : [])]) {
    const b = slab([[0, 0], [depth * 0.85, 0], [depth * 0.85, -0.08], [0.15, -0.5], [0, -0.55]], 0.12, brackets, 0);
    b.rotation.y = -Math.PI / 2; b.position.set(x, -0.14, 0); g.add(b);
  }
  g.add(railing([-w / 2 + 0.05, 0, depth - 0.06], [w / 2 - 0.05, 0, depth - 0.06], 0.95, rail, railMat, lod, { postStep: 1.6 }));
  for (const sx of [-1, 1]) g.add(railing([sx * (w / 2 - 0.05), 0, 0.05], [sx * (w / 2 - 0.05), 0, depth - 0.06], 0.95, rail, railMat, lod, { posts: false }));
  return g;
};
