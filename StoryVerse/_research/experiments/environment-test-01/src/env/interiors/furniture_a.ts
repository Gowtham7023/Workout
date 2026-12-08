// Furniture prototypes A: school + seating + tables. Front faces +z; a seated character faces +z (sit dir [0,0,1])
// unless noted; sit anchors sit ~0.2 m in front of the seat centre (motion.ts sit() puts the pelvis 0.18 m behind
// the anchor), pos.y = seat height.
import * as THREE from "three";
import { register } from "../core/registry";
import type { MeshEntry, Anchor, V3, Period, Setting } from "../core/types";
import { A, bx, cy, bar, lt, sph, pipe, ex, grp, C, turnedLeg, wood, woodIds, pickR, rr, PAL, prm, R, shade, vgrain, M, box, type Wood, type FurBuild, mat, colorMat } from "./kit";

export const regFur = (id: string, name: string, tags: string[], size: V3, materials: string[], anchors: Anchor[], build: FurBuild,
  o: { periods?: Period[]; settings?: Setting[]; notes?: string; floats?: boolean } = {}) =>
  register<MeshEntry>({ kind: "mesh", id, category: "furniture", name, tags: ["furniture", ...tags], periods: o.periods ?? ["midcentury", "modern"], regions: ["global"],
    settings: o.settings ?? ["interior"], size, materials, anchors, source: "original", prototype: true, build, notes: o.notes, floats: o.floats });

// ---------- small clutter used by several builders ----------
export const book = (g: THREE.Object3D, r: () => number, x: number, y: number, z: number, ry = 0, flat = true) => {
  const w = rr(r, 0.15, 0.22), d = rr(r, 0.2, 0.27), t = rr(r, 0.018, 0.04), col = pickR(r, PAL.book);
  const b = grp("book"); b.position.set(x, y, z); b.rotation.y = ry; g.add(b);
  if (flat) { bx(b, w, t, d, C(col, "matte"), 0, 0, 0, 0.003); bx(b, w - 0.012, t - 0.008, d - 0.006, mat("mat_paper_old"), 0.007, 0.004, 0, 0); }
  return b;
};
export const notebook = (g: THREE.Object3D, r: () => number, x: number, y: number, z: number, ry = 0) => {
  const b = grp("notebook"); b.position.set(x, y, z); b.rotation.y = ry; g.add(b);
  bx(b, 0.21, 0.008, 0.28, mat("mat_paper_ruled"), 0, 0, 0, 0);
  bx(b, 0.012, 0.01, 0.28, C(pickR(r, PAL.book), "matte"), -0.1, 0, 0, 0);
  bar(b, [0.03, 0.012, -0.05], [0.12, 0.012, 0.03], 0.004, C("#d9a441", "paint"), 6);
  return b;
};
export const mug = (g: THREE.Object3D, r: () => number, x: number, y: number, z: number) => {
  const col = pickR(r, ["#c9573f", "#ece4d2", "#3f78b3", "#4f9a6a", "#e0a03a"]);
  lt(g, [[0.0001, 0], [0.036, 0], [0.04, 0.005], [0.04, 0.09], [0.036, 0.09], [0.034, 0.012], [0.0001, 0.012]], C(col, "ceramic"), x, y, z, 14);
  pipe(g, [[x + 0.038, y + 0.07, z], [x + 0.065, y + 0.055, z], [x + 0.038, y + 0.025, z]], 0.007, C(col, "ceramic"), 6);
};

// ======================= 1. school desk + chair combo =======================
const deskCombo: FurBuild = (ctx) => {
  const r = R(ctx, "desk"), g = grp("school_desk_combo"), kid = prm(ctx, "size", "kid") === "kid";
  const topH = kid ? 0.6 : 0.72, seatH = kid ? 0.34 : 0.44, frame = C(pickR(r, ["#3f5a6a", "#5f6a3a", "#7a4a3a", "#45505a"]), "enamel");
  const top = wood(pickR(r, ["oak", "pine"] as Wood[])), ply = wood("pine");
  // desk (front of the asset = the direction the pupil faces = +z)
  const dz = 0.2, tw = 0.64, td = 0.46;
  bx(g, tw, 0.03, td, top, 0, topH - 0.03, dz, 0.01);
  bx(g, tw - 0.04, 0.012, td - 0.04, mat("mat_wood_walnut"), 0, topH - 0.045, dz, 0); // under-board
  // book box (open toward the pupil)
  const bm = C(shade("#7a6a58", 1), "enamel");
  bx(g, tw - 0.06, 0.012, td - 0.06, bm, 0, topH - 0.18, dz, 0.003);
  bx(g, tw - 0.06, 0.13, 0.012, bm, 0, topH - 0.18, dz + td / 2 - 0.035, 0.003);
  for (const s of [-1, 1]) bx(g, 0.012, 0.13, td - 0.06, bm, s * (tw / 2 - 0.035), topH - 0.18, dz, 0.003);
  // tubular legs + foot rail
  for (const s of [-1, 1]) {
    bar(g, [s * 0.27, 0.0, dz - 0.17], [s * 0.27, topH - 0.05, dz - 0.17], 0.014, frame);
    bar(g, [s * 0.27, 0.0, dz + 0.17], [s * 0.27, topH - 0.05, dz + 0.17], 0.014, frame);
    bar(g, [s * 0.27, 0.03, dz - 0.19], [s * 0.27, 0.03, dz + 0.19], 0.014, frame);
    for (const z of [-0.19, 0.19]) cy(g, 0.018, 0.018, 0.02, C("#2e2a2c", "rubber"), s * 0.27, 0, dz + z, 8);
  }
  bar(g, [-0.27, 0.12, dz + 0.17], [0.27, 0.12, dz + 0.17], 0.011, frame);
  // chair behind the desk (pupil side, -z)
  const cz = -0.3, sw = 0.38, sd = 0.36;
  bx(g, sw, 0.022, sd, ply, 0, seatH - 0.022, cz, 0.008);
  for (const s of [-1, 1]) for (const z of [-1, 1]) bar(g, [s * 0.16, 0, cz + z * 0.15], [s * 0.15, seatH - 0.02, cz + z * 0.14], 0.012, frame);
  for (const s of [-1, 1]) { bar(g, [s * 0.15, seatH - 0.02, cz - 0.15], [s * 0.15, seatH + 0.36, cz - 0.19], 0.012, frame); bar(g, [s * 0.16, 0.08, cz - 0.15], [s * 0.16, 0.08, cz + 0.15], 0.01, frame); }
  // curved plywood backrest
  const arc: [number, number][] = []; for (let i = 0; i <= 10; i++) { const a = -0.5 + i / 10; arc.push([a * sw, -0.03 * Math.cos(a * Math.PI)]); } for (let i = 10; i >= 0; i--) { const a = -0.5 + i / 10; arc.push([a * sw, -0.03 * Math.cos(a * Math.PI) - 0.014]); }
  ex(g, arc, 0.13, ply, 0, seatH + 0.26, cz - 0.17, [-Math.PI / 2 + 0.12, 0, 0]);
  // clutter on the desk
  if (r() < 0.8) notebook(g, r, rr(r, -0.12, 0.05), topH, dz + rr(r, -0.04, 0.06), rr(r, -0.3, 0.3));
  if (r() < 0.55) book(g, r, rr(r, 0.12, 0.18), topH, dz - 0.05, rr(r, -0.4, 0.4));
  if (r() < 0.4) { bar(g, [0.2, topH + 0.006, dz + 0.15], [0.05, topH + 0.006, dz + 0.17], 0.005, C("#e0b040", "paint"), 6); }
  if (r() < 0.25) sph(g, 0.038, C("#b8363a", "plastic"), -0.22, topH + 0.036, dz + 0.12, [1, 0.92, 1]);
  return g;
};
regFur("fur_school_desk_combo", "School desk with separate chair (kid or teen size)", ["school", "desk", "chair", "classroom", "seat"], [0.64, 0.95, 0.95],
  ["mat_wood_oak_planks", "mat_wood_pine_boards", "mat_wood_walnut", "mat_paper_old", "mat_paper_ruled"],
  [A.sit("seat", 0, 0.34, -0.1, [0, 0, 1]), A.place("desktop", 0, 0.6, 0.2, 0.6, 0.42)], deskCombo,
  { settings: ["interior", "school"], notes: "params: size kid|teen (kid: seat 0.34 desk 0.60; teen: seat 0.44 desk 0.72 - anchors are kid size)" });

// ======================= 2. teacher's desk =======================
const teacherDesk: FurBuild = (ctx) => {
  const r = R(ctx, "tdesk"), g = grp("teacher_desk"), w = 1.4, d = 0.72, H = 0.74;
  const wd = wood(prm<Wood>(ctx, "wood", pickR(r, ["walnut", "oak"] as Wood[]))), dark = mat("mat_wood_walnut"), brass = mat("mat_metal_brass");
  bx(g, w, 0.04, d, wd, 0, H - 0.04, 0, 0.012);
  bx(g, w - 0.04, 0.012, d - 0.04, C("#3f5a4a", "fabric"), 0, H - 0.003, 0.0, 0); // leather-like blotter strip
  // two pedestals with drawers facing the teacher (-z), modesty panel to the front (+z)
  for (const s of [-1, 1]) {
    const px = s * (w / 2 - 0.22);
    bx(g, 0.42, H - 0.1, d - 0.04, wd, px, 0.06, 0, 0.01);
    bx(g, 0.44, 0.06, d - 0.02, dark, px, 0, 0, 0.008); // plinth
    const n = s < 0 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const dh = (H - 0.16) / n, y = 0.08 + i * dh, open = r() < 0.15 ? 0.12 : 0;
      bx(g, 0.38, dh - 0.02, 0.02, wd, px, y + 0.01, -d / 2 + 0.01 - open, 0.006);
      bx(g, 0.09, 0.016, 0.02, brass, px, y + dh * 0.55, -d / 2 - 0.012 - open, 0.004);
    }
  }
  bx(g, w - 0.86, 0.12, 0.02, wd, 0, H - 0.16, -d / 2 + 0.02, 0.005); // centre drawer
  bx(g, 0.1, 0.016, 0.02, brass, 0, H - 0.1, -d / 2 + 0.004, 0.004);
  bx(g, w - 0.86, H - 0.22, 0.02, wd, 0, 0.12, d / 2 - 0.04, 0.005); // modesty panel
  for (const x of [-0.18, 0.18]) bx(g, 0.24, H - 0.36, 0.006, dark, x, 0.2, d / 2 - 0.028, 0.002);
  // desk dressing: stacked books, apple, pen pot, papers
  const y = H;
  for (let i = 0; i < 2 + Math.floor(r() * 3); i++) book(g, r, -0.5 + rr(r, -0.02, 0.02), y + i * 0.03, 0.12, rr(r, -0.2, 0.2));
  sph(g, 0.042, C("#b8363a", "plastic"), 0.45, y + 0.04, 0.18, [1, 0.9, 1]); cy(g, 0.003, 0.003, 0.025, C("#5a3a22", "matte"), 0.45, y + 0.075, 0.18, 5);
  lt(g, [[0.0001, 0], [0.035, 0], [0.035, 0.1], [0.032, 0.1], [0.03, 0.006], [0.0001, 0.006]], C("#3f5a6a", "ceramic"), 0.5, y, -0.12, 12);
  for (let i = 0; i < 4; i++) bar(g, [0.5 + (i - 1.5) * 0.01, y + 0.02, -0.12], [0.5 + (i - 1.5) * 0.02, y + 0.15, -0.12 + (i % 2 ? 0.02 : -0.02)], 0.004, C(pickR(r, ["#e0b040", "#3f78b3", "#b8363a"]), "paint"), 5);
  notebook(g, r, 0.05, y, -0.05, rr(r, -0.3, 0.3));
  for (let i = 0; i < 3; i++) bx(g, 0.21, 0.003, 0.29, mat("mat_paper_old"), -0.15 + i * 0.02, y + 0.002 + i * 0.003, -0.02 + i * 0.01, 0, [0, rr(r, -0.2, 0.2), 0]);
  return g;
};
regFur("fur_teacher_desk", "Teacher's twin-pedestal desk with drawers", ["school", "desk", "office", "teacher", "table"], [1.4, 0.95, 0.76],
  ["mat_wood_walnut", "mat_wood_oak_planks", "mat_metal_brass", "mat_paper_old", "mat_paper_ruled"],
  [A.place("top", 0, 0.74, 0, 1.36, 0.68), A.stand("teacher", 0, -0.75, [0, 0, 1]), A.use("drawer", -0.48, 0.5, -0.6, [0, 0, 1], "drawer")], teacherDesk,
  { settings: ["interior", "school"], periods: ["early20c", "midcentury", "modern"], notes: "drawers face -z (the teacher's side); params: wood" });

// ======================= 3. classroom chair (adult stacking chair) =======================
const classChair: FurBuild = (ctx) => {
  const r = R(ctx, "cchair"), g = grp("classroom_chair"), sh = 0.44, frame = C(pickR(r, ["#3e3a3c", "#5a6a7a", "#2f4a5a"]), "enamel");
  const shell = C(pickR(r, ["#c9573f", "#3f78b3", "#4f8a6a", "#d9a441", "#8a6aa8"]), "plastic");
  bx(g, 0.42, 0.025, 0.4, shell, 0, sh - 0.025, 0, 0.012);
  for (const s of [-1, 1]) {
    pipe(g, [[s * 0.18, 0, 0.18], [s * 0.18, sh - 0.03, 0.17], [s * 0.18, sh - 0.03, -0.16], [s * 0.19, 0, -0.18]], 0.012, frame, 6);
    pipe(g, [[s * 0.17, sh - 0.03, -0.16], [s * 0.17, sh + 0.42, -0.22]], 0.011, frame, 6);
  }
  const arc: [number, number][] = []; for (let i = 0; i <= 10; i++) { const a = -0.5 + i / 10; arc.push([a * 0.42, -0.035 * Math.cos(a * Math.PI)]); } for (let i = 10; i >= 0; i--) { const a = -0.5 + i / 10; arc.push([a * 0.42, -0.035 * Math.cos(a * Math.PI) - 0.016]); }
  ex(g, arc, 0.2, shell, 0, sh + 0.3, -0.2, [-Math.PI / 2 + 0.14, 0, 0]);
  return g;
};
regFur("fur_classroom_chair", "Stacking classroom chair (tubular steel, moulded shell)", ["school", "chair", "seat", "office", "stacking"], [0.42, 0.88, 0.46],
  [], [A.sit("seat", 0, 0.44, 0.2)], classChair, { settings: ["interior", "school"] });

// ======================= 4. chalkboard / whiteboard on stand =======================
const boardStand: FurBuild = (ctx) => {
  const r = R(ctx, "board"), g = grp("board_stand"), white = prm(ctx, "board", r() < 0.35 ? "white" : "chalk") === "white";
  const W = 1.5, H0 = 0.75, H1 = 1.85, fr = wood("oak"), steel = C("#5a5f66", "enamel");
  const face = white ? C("#ece9e0", "ceramic") : C("#2f4a3e", "matte");
  bx(g, W, H1 - H0, 0.025, face, 0, H0, 0, 0);
  for (const y of [H0 - 0.03, H1]) bx(g, W + 0.08, 0.04, 0.045, fr, 0, y, 0, 0.008);
  for (const s of [-1, 1]) bx(g, 0.04, H1 - H0 + 0.07, 0.045, fr, s * (W / 2 + 0.02), H0 - 0.03, 0, 0.008, undefined, true);
  bx(g, W, 0.025, 0.08, fr, 0, H0 - 0.03, 0.05, 0.006); // tray
  // A-frame legs on casters
  for (const s of [-1, 1]) {
    bar(g, [s * 0.82, 0.08, -0.32], [s * 0.82, 1.95, 0], 0.016, steel); bar(g, [s * 0.82, 0.08, 0.32], [s * 0.82, 1.95, 0], 0.016, steel);
    bar(g, [s * 0.82, 0.08, -0.34], [s * 0.82, 0.08, 0.34], 0.02, steel);
    for (const z of [-0.32, 0.32]) { cy(g, 0.012, 0.012, 0.04, steel, s * 0.82, 0.04, z, 6); sph(g, 0.035, C("#2e2a2c", "rubber"), s * 0.82, 0.035, z, [0.7, 1, 1], 10, 8); }
  }
  bar(g, [-0.82, 0.4, -0.15], [0.82, 0.4, -0.15], 0.012, steel);
  // writing: chalk / marker strokes (thin raised strokes so they survive the ink pass as marks)
  const ink = white ? C("#2f5a9a", "matte") : C("#e8e4d8", "matte");
  for (let l = 0; l < 4; l++) { let x = -0.6; const y = H1 - 0.2 - l * 0.22; while (x < 0.5 - r() * 0.3) { const len = rr(r, 0.06, 0.22); bx(g, len, 0.012, 0.004, ink, x + len / 2, y + rr(r, -0.01, 0.01), 0.014, 0); x += len + 0.05; } }
  if (!white) { pipe(g, [[0.2, H0 + 0.25, 0.015], [0.35, H0 + 0.45, 0.015], [0.5, H0 + 0.25, 0.015], [0.2, H0 + 0.25, 0.015]], 0.006, ink, 4); }
  for (let i = 0; i < 3; i++) cy(g, 0.006, 0.006, 0.06, white ? C(pickR(r, ["#b8363a", "#2f5a9a", "#3f7a5a"]), "plastic") : C("#f0ece0", "matte"), -0.4 + i * 0.12, H0 + 0.003, 0.05, 6, [0, 0, Math.PI / 2]);
  bx(g, 0.13, 0.04, 0.05, C("#c9a46a", "matte"), 0.4, H0 - 0.005, 0.05, 0.008); // eraser
  return g;
};
regFur("fur_board_stand", "Chalkboard / whiteboard on a rolling A-frame stand", ["school", "board", "chalkboard", "whiteboard", "office"], [1.7, 1.96, 0.72],
  ["mat_wood_oak_planks"], [A.use("write", 0.3, 1.2, 0.55, [0, 0, -1], "write"), A.stand("presenter", -1.05, 0.5, [0, 0, 1])], boardStand,
  { settings: ["interior", "school"], notes: "params: board chalk|white" });

// ======================= 5. wooden chair (spindle back, turned legs) =======================
const woodenChair: FurBuild = (ctx) => {
  const r = R(ctx, "wchair"), g = grp("wooden_chair"), sh = 0.45;
  const w = wood(prm<Wood>(ctx, "wood", pickR(r, ["walnut", "oak", `paint:${pickR(r, PAL.paintFurniture)}`] as Wood[])));
  bx(g, 0.44, 0.035, 0.42, w, 0, sh - 0.035, 0, 0.012);
  for (const [x, z] of [[-0.19, 0.18], [0.19, 0.18]] as const) turnedLeg(g, sh - 0.035, 0.022, w, x, 0, z);
  for (const x of [-0.19, 0.19]) { bx(g, 0.04, sh + 0.5, 0.04, w, x, 0, -0.18, 0.01, [-0.06, 0, 0], true); }
  for (const [a, b] of [[[-0.19, 0.16, 0.18], [-0.19, 0.16, -0.18]], [[0.19, 0.16, 0.18], [0.19, 0.16, -0.18]], [[-0.19, 0.12, 0.0], [0.19, 0.12, 0.0]]] as const) bar(g, a as never, b as never, 0.011, w);
  // top rail (curved) + spindles
  const yT = sh + 0.42;
  bx(g, 0.44, 0.07, 0.035, w, 0, yT, -0.205, 0.012, [-0.06, 0, 0]);
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const x = -0.14 + (0.28 * i) / (n - 1); bar(g, [x, sh, -0.185], [x, yT + 0.01, -0.21], 0.009, w, 6); }
  if (r() < 0.35) { const cu = C(pickR(r, PAL.fabric), "fabric"); bx(g, 0.38, 0.045, 0.37, cu, 0, sh, 0.01, 0.02); }
  return g;
};
regFur("fur_wooden_chair", "Wooden kitchen / dining chair (spindle back, turned legs)", ["chair", "seat", "dining", "kitchen", "wood"], [0.45, 0.94, 0.47],
  ["mat_wood_walnut", "mat_wood_oak_planks"], [A.sit("seat", 0, 0.45, 0.2)], woodenChair, { periods: ["victorian", "early20c", "midcentury", "modern"] });

// ======================= 6. dining table =======================
const diningTable: FurBuild = (ctx) => {
  const r = R(ctx, "dtable"), g = grp("dining_table"), L = prm(ctx, "length", 1.6), D = prm(ctx, "depth", 0.9), H = 0.74;
  const w = wood(prm<Wood>(ctx, "wood", pickR(r, ["oak", "walnut"] as Wood[]))), dark = mat("mat_wood_walnut");
  bx(g, L, 0.045, D, w, 0, H - 0.045, 0, 0.015);
  for (const s of [-1, 1]) { bx(g, L - 0.16, 0.1, 0.025, dark, 0, H - 0.145, s * (D / 2 - 0.07), 0.005); bx(g, 0.025, 0.1, D - 0.16, dark, s * (L / 2 - 0.07), H - 0.145, 0, 0.005); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) turnedLeg(g, H - 0.045, 0.04, dark, sx * (L / 2 - 0.08), 0, sz * (D / 2 - 0.08));
  // table dressing: runner, plates, jug (seeded: set or bare)
  if (prm(ctx, "dress", true) && r() < 0.7) {
    bx(g, L * 0.75, 0.004, 0.32, C(pickR(r, ["#e8dcc0", "#b8504a", "#4f6a8a"]), "fabric"), 0, H, 0, 0);
    const pl = C("#ece6d8", "ceramic");
    for (const sx of [-1, 1]) { lt(g, [[0.0001, 0], [0.1, 0], [0.125, 0.018], [0.12, 0.02], [0.095, 0.006], [0.0001, 0.006]], pl, sx * L * 0.25, H + 0.004, D * 0.28, 18); }
    lt(g, [[0.0001, 0], [0.06, 0], [0.075, 0.08], [0.05, 0.18], [0.055, 0.22], [0.0001, 0.22]], C(pickR(r, ["#3f78b3", "#c9573f", "#e0a03a"]), "ceramic"), 0.05, H + 0.004, -0.05, 14);
  }
  return g;
};
regFur("fur_dining_table", "Dining / kitchen table (turned legs, apron)", ["table", "dining", "kitchen", "wood"], [1.6, 0.97, 0.9],
  ["mat_wood_walnut", "mat_wood_oak_planks"], [A.place("top", 0, 0.74, 0, 1.5, 0.8), A.sit("seat_n", 0, 0.45, -0.75 + 0.2 - 0.4, [0, 0, 1]), A.sit("seat_s", 0, 0.45, 0.75 - 0.2 + 0.4, [0, 0, -1])], diningTable,
  { periods: ["victorian", "early20c", "midcentury", "modern"], notes: "params length, depth, wood; seat_n/seat_s = where a chair would put a sitter" });

// ======================= 7. armchair =======================
const armchair: FurBuild = (ctx) => {
  const r = R(ctx, "arm"), g = grp("armchair"), fab = prm(ctx, "fabric", pickR(r, ["mat_fabric_green_velvet", "mat_leather_brown", "mat_fabric_red_plaid", `#${pickR(r, PAL.fabric).slice(1)}`]));
  const f = fab.startsWith("mat_") ? mat(fab) : C(fab, "fabric"), seam = C(shade(fab.startsWith("mat_") ? "#5a4a3a" : fab, -2), "fabric"), legM = mat("mat_wood_walnut");
  const W = 0.86, D = 0.84, sh = 0.43;
  for (const [x, z] of [[-0.36, 0.33], [0.36, 0.33], [-0.36, -0.33], [0.36, -0.33]] as const) lt(g, [[0.0001, 0], [0.018, 0], [0.026, 0.1], [0.03, 0.12], [0.0001, 0.12]], legM, x, 0, z, 10);
  bx(g, W, 0.2, D, f, 0, 0.12, 0, 0.04); // base
  bx(g, W - 0.24, 0.12, D - 0.14, f, 0, sh - 0.12, 0.05, 0.05); // seat cushion
  bx(g, W - 0.26, 0.012, D - 0.16, seam, 0, sh - 0.065, 0.05, 0); // piping line
  bx(g, W, 0.62, 0.2, f, 0, 0.3, -D / 2 + 0.1, 0.06, [-0.1, 0, 0]); // back
  bx(g, W - 0.24, 0.42, 0.12, f, 0, sh - 0.02, -D / 2 + 0.23, 0.05, [-0.14, 0, 0]); // back cushion
  for (const s of [-1, 1]) { bx(g, 0.14, 0.34, D - 0.04, f, s * (W / 2 - 0.07), 0.3, 0.0, 0.05); sph(g, 0.09, f, s * (W / 2 - 0.07), 0.62, D / 2 - 0.11, [0.85, 0.7, 0.7], 14, 10); }
  for (let i = 0; i < 3; i++) sph(g, 0.012, seam, -0.15 + i * 0.15, 0.68, -D / 2 + 0.2, [1, 1, 0.5], 6, 5); // tufting buttons
  if (r() < 0.5) bx(g, 0.34, 0.3, 0.12, C(pickR(r, PAL.fabric), "fabric"), rr(r, -0.12, 0.12), sh - 0.02, -0.12, 0.05, [-0.35, rr(r, -0.4, 0.4), 0.15]); // throw cushion
  return g;
};
regFur("fur_armchair", "Upholstered armchair (piping, tufted back, turned feet)", ["chair", "armchair", "seat", "living", "upholstered", "library"], [0.86, 0.94, 0.86],
  ["mat_wood_walnut", "mat_fabric_green_velvet", "mat_leather_brown", "mat_fabric_red_plaid"], [A.sit("seat", 0, 0.44, 0.24)], armchair,
  { periods: ["victorian", "early20c", "midcentury", "modern"], notes: "params fabric (mat id or #hex)" });

// ======================= 8. sofa =======================
const sofa: FurBuild = (ctx) => {
  const r = R(ctx, "sofa"), g = grp("sofa"), n = prm(ctx, "seats", 3), hex = prm(ctx, "color", pickR(r, ["#6a7a5a", "#7d4a4a", "#4f6a8a", "#a8784a", "#5a5a6a"]));
  const f = C(hex, "fabric"), seam = C(shade(hex, -3), "fabric"), legM = mat("mat_wood_walnut");
  const cw = 0.62, W = n * cw + 0.36, D = 0.9, sh = 0.44;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.022, 0.016, 0.1, legM, sx * (W / 2 - 0.08), 0, sz * (D / 2 - 0.08), 8);
  bx(g, W, 0.22, D, f, 0, 0.1, 0, 0.04);
  for (let i = 0; i < n; i++) {
    const x = -((n - 1) * cw) / 2 + i * cw, sag = rr(r, -0.01, 0.0);
    bx(g, cw - 0.02, 0.13 + sag, D - 0.22, f, x, 0.31, 0.06, 0.05);
    bx(g, cw - 0.04, 0.01, D - 0.24, seam, x, 0.375 + sag, 0.06, 0);
    bx(g, cw - 0.03, 0.44, 0.17, f, x, sh, -D / 2 + 0.2, 0.06, [-0.16, 0, 0]);
  }
  bx(g, W, 0.58, 0.18, f, 0, 0.3, -D / 2 + 0.09, 0.05);
  for (const s of [-1, 1]) { bx(g, 0.18, 0.36, D, f, s * (W / 2 - 0.09), 0.28, 0, 0.06); bx(g, 0.2, 0.008, D - 0.04, seam, s * (W / 2 - 0.09), 0.6, 0, 0); }
  for (let k = 0; k < 2; k++) if (r() < 0.75) bx(g, 0.38, 0.34, 0.12, C(pickR(r, PAL.fabric), "fabric"), (k ? 1 : -1) * (W / 2 - 0.4), sh + 0.02, -0.18, 0.05, [-0.3, (k ? -1 : 1) * 0.35, (k ? -1 : 1) * 0.12]);
  if (r() < 0.4) bx(g, 0.7, 0.04, 0.5, mat("mat_fabric_red_plaid"), rr(r, -0.3, 0.3), sh - 0.005, 0.1, 0.02, [0, rr(r, -0.3, 0.3), 0]); // folded throw
  return g;
};
regFur("fur_sofa", "Three-seat sofa (box cushions, piping, throw)", ["sofa", "seat", "living", "upholstered", "lounge"], [2.22, 0.88, 0.9],
  ["mat_wood_walnut", "mat_fabric_red_plaid"], [A.sit("seat_l", -0.62, 0.44, 0.26), A.sit("seat_c", 0, 0.44, 0.26), A.sit("seat_r", 0.62, 0.44, 0.26)], sofa,
  { periods: ["midcentury", "modern"], notes: "params seats (anchors are for 3), color" });

// ======================= 9. office chair =======================
const officeChair: FurBuild = (ctx) => {
  const r = R(ctx, "ochair"), g = grp("office_chair"), sh = 0.45, base = C("#2e2a2c", "plastic"), chrome = mat("mat_metal_brushed");
  const up = C(pickR(r, ["#3e4a5a", "#4a3e3a", "#5a6a4a", "#2e3440"]), "fabric"), yaw = rr(r, -0.35, 0.35);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3;
    bar(g, [0, 0.1, 0], [x, 0.07, z], 0.022, base, 6);
    cy(g, 0.008, 0.008, 0.03, chrome, x, 0.04, z, 6); sph(g, 0.03, base, x, 0.03, z, [0.7, 1, 1], 8, 6);
  }
  cy(g, 0.045, 0.06, 0.06, base, 0, 0.06, 0, 12); cy(g, 0.025, 0.025, sh - 0.18, chrome, 0, 0.12, 0, 10);
  const top = grp("swivel"); top.rotation.y = yaw; g.add(top);
  bx(top, 0.18, 0.04, 0.2, base, 0, sh - 0.12, 0, 0.01);
  bx(top, 0.48, 0.08, 0.46, up, 0, sh - 0.08, 0.02, 0.035);
  bar(top, [0, sh - 0.1, -0.08], [0, sh - 0.05, -0.27], 0.02, base, 6); bar(top, [0, sh - 0.05, -0.27], [0, sh + 0.12, -0.27], 0.02, base, 6);
  bx(top, 0.44, 0.5, 0.07, up, 0, sh + 0.1, -0.27, 0.035, [-0.08, 0, 0]);
  for (const s of [-1, 1]) { bar(top, [s * 0.22, sh - 0.06, 0.0], [s * 0.26, sh + 0.18, -0.02], 0.014, base, 6); bx(top, 0.06, 0.03, 0.24, base, s * 0.26, sh + 0.18, 0.02, 0.012); }
  return g;
};
regFur("fur_office_chair", "Swivel office chair (five-star base, casters, armrests)", ["chair", "seat", "office", "desk", "swivel"], [0.66, 1.08, 0.66],
  ["mat_metal_brushed"], [A.sit("seat", 0, 0.45, 0.2)], officeChair, { notes: "seat swivel varies by seed (+-20 deg); the anchor assumes facing +z" });

// ======================= 10. stool (low / counter height) =======================
const stool: FurBuild = (ctx) => {
  const r = R(ctx, "stool"), g = grp("stool"), tall = prm<string>(ctx, "height", "low") === "bar", sh = tall ? 0.72 : 0.45;
  const w = wood(prm<Wood>(ctx, "wood", pickR(r, ["oak", "walnut", "pine"] as Wood[])));
  lt(g, [[0.0001, 0], [0.17, 0], [0.18, 0.012], [0.18, 0.03], [0.165, 0.04], [0.0001, 0.042]], w, 0, sh - 0.042, 0, 20);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; bar(g, [Math.cos(a) * 0.1, sh - 0.04, Math.sin(a) * 0.1], [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], 0.016, w, 7); }
  const ry = sh * 0.38, rr0 = 0.1 + (0.07 * (sh - 0.04 - ry)) / (sh - 0.04);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, b = a + Math.PI / 2; bar(g, [Math.cos(a) * rr0, ry, Math.sin(a) * rr0], [Math.cos(b) * rr0, ry, Math.sin(b) * rr0], 0.01, w, 6); }
  void r; return g;
};
regFur("fur_stool", "Wooden stool (low or bar height)", ["stool", "seat", "workshop", "kitchen", "bar"], [0.37, 0.45, 0.37],
  ["mat_wood_oak_planks", "mat_wood_walnut", "mat_wood_pine_boards"], [A.sit("seat", 0, 0.45, 0.18)], stool,
  { periods: ["timeless"], notes: "params height low|bar (bar = 0.72 seat; anchors are for low)" });

// ======================= 11. diner booth (double bench + table) =======================
const dinerBooth: FurBuild = (ctx) => {
  const r = R(ctx, "booth"), g = grp("diner_booth"), vh = prm(ctx, "vinyl", pickR(r, PAL.vinyl)), vin = C(vh, "plastic"), seam = C(shade(vh, -3), "plastic");
  const chrome = mat("mat_metal_brushed"), W = 1.3, sh = 0.45, tz = 0;
  for (const s of [-1, 1]) {
    const z0 = s * 0.72; // bench centre; sitter faces the table (toward z = 0)
    bx(g, W, sh - 0.12, 0.5, C(shade(vh, -2), "plastic"), 0, 0, z0, 0.02);
    bx(g, W, 0.12, 0.5, vin, 0, sh - 0.12, z0 - s * 0.0, 0.04);
    bx(g, W - 0.02, 0.01, 0.5, seam, 0, sh - 0.06, z0, 0);
    bx(g, W, 0.7, 0.16, vin, 0, sh, z0 + s * 0.28, 0.05, [s * 0.08, 0, 0]);
    for (let i = 0; i < 4; i++) bx(g, 0.012, 0.6, 0.01, seam, -W / 2 + (i + 0.5) * (W / 4), sh + 0.05, z0 + s * 0.2 - s * 0.0, 0, [s * 0.08, 0, 0]); // channel tufting
    bx(g, W + 0.02, 0.05, 0.2, chrome, 0, sh + 0.68, z0 + s * 0.3, 0.015);
    bx(g, W, 0.05, 0.02, chrome, 0, 0.02, z0 - s * 0.25, 0.005); // kick plate
  }
  // table on a pedestal
  const top = C(pickR(r, ["#e9e2cf", "#d8c8a6", "#c9d8d0"]), "plastic");
  bx(g, W - 0.1, 0.035, 0.7, top, 0, 0.72, tz, 0.012); bx(g, W - 0.08, 0.035, 0.72, chrome, 0, 0.69, tz, 0.006);
  cy(g, 0.04, 0.04, 0.66, chrome, 0, 0.03, tz, 12); cy(g, 0.24, 0.26, 0.03, chrome, 0, 0, tz, 20);
  // condiments + napkin holder + menu
  const y = 0.755;
  bx(g, 0.1, 0.1, 0.06, chrome, -0.4, y, 0, 0.01); bx(g, 0.08, 0.08, 0.04, C("#f2efe6", "matte"), -0.4, y + 0.04, 0, 0.003);
  lt(g, [[0.0001, 0], [0.025, 0], [0.025, 0.14], [0.012, 0.17], [0.006, 0.2], [0.0001, 0.2]], C("#b8363a", "plastic"), -0.25, y, 0.05, 10);
  lt(g, [[0.0001, 0], [0.025, 0], [0.025, 0.14], [0.012, 0.17], [0.006, 0.2], [0.0001, 0.2]], C("#e0b040", "plastic"), -0.2, y, -0.04, 10);
  for (const [x, c] of [[-0.31, "#f2efe6"], [-0.27, "#3e3a3c"]] as const) { lt(g, [[0.0001, 0], [0.018, 0], [0.018, 0.07], [0.012, 0.085], [0.0001, 0.09]], C(c, "ceramic"), x, y, -0.12, 8); }
  if (r() < 0.6) for (const s of [-1, 1]) { lt(g, [[0.0001, 0], [0.11, 0], [0.13, 0.016], [0.1, 0.006], [0.0001, 0.006]], C("#f2efe6", "ceramic"), 0.25, y, s * 0.18, 18); }
  bx(g, 0.24, 0.01, 0.32, C("#b8363a", "plastic"), 0.45, y, 0.2, 0.003, [0, 0.3, 0]);
  return g;
};
regFur("fur_diner_booth", "Diner booth: two vinyl benches facing a pedestal table", ["diner", "booth", "seat", "table", "restaurant", "vinyl"], [1.32, 1.18, 1.98],
  ["mat_metal_brushed"],
  [A.sit("seat_s1", -0.3, 0.45, 0.62, [0, 0, -1]), A.sit("seat_s2", 0.3, 0.45, 0.62, [0, 0, -1]), A.sit("seat_n1", -0.3, 0.45, -0.62, [0, 0, 1]), A.sit("seat_n2", 0.3, 0.45, -0.62, [0, 0, 1]), A.place("table", 0, 0.755, 0, 1.2, 0.7)],
  dinerBooth, { periods: ["midcentury", "modern"], settings: ["interior", "urban"], notes: "benches along x; sitters face each other across the table; params vinyl" });

// ======================= 12. diner counter stool =======================
const counterStool: FurBuild = (ctx) => {
  const r = R(ctx, "cstool"), g = grp("counter_stool"), chrome = mat("mat_metal_brushed"), vh = prm(ctx, "vinyl", pickR(r, PAL.vinyl)), sh = 0.72;
  cy(g, 0.2, 0.22, 0.03, chrome, 0, 0, 0, 20); cy(g, 0.045, 0.06, 0.05, chrome, 0, 0.03, 0, 12);
  cy(g, 0.035, 0.035, sh - 0.15, chrome, 0, 0.08, 0, 12);
  lt(g, [[0.17, 0], [0.18, 0.01], [0.17, 0.02]], chrome, 0, 0.3, 0, 20); // foot ring
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; bar(g, [0, 0.33, 0], [Math.cos(a) * 0.17, 0.31, Math.sin(a) * 0.17], 0.008, chrome, 5); }
  cy(g, 0.18, 0.18, 0.04, chrome, 0, sh - 0.1, 0, 20);
  lt(g, [[0.0001, 0], [0.19, 0], [0.205, 0.03], [0.2, 0.06], [0.17, 0.075], [0.0001, 0.08]], C(vh, "plastic"), 0, sh - 0.07, 0, 22);
  lt(g, [[0.198, 0.0], [0.206, 0.012], [0.198, 0.024]], chrome, 0, sh - 0.07, 0, 22);
  return g;
};
regFur("fur_counter_stool", "Chrome diner counter stool (vinyl cushion, foot ring)", ["diner", "stool", "seat", "bar", "counter", "chrome"], [0.44, 0.73, 0.44],
  ["mat_metal_brushed"], [A.sit("seat", 0, 0.72, 0.17)], counterStool, { periods: ["midcentury", "modern"], settings: ["interior", "urban"] });

// ======================= 13. rug =======================
const rug: FurBuild = (ctx) => {
  const r = R(ctx, "rug"), g = grp("rug"), W = prm(ctx, "w", 2.4), D = prm(ctx, "d", 1.6);
  const pal = pickR(r, [["#9a3e34", "#e0c08a", "#2f4a6a"], ["#2f4a6a", "#d8c8a6", "#9a5a3e"], ["#4f6a4a", "#e8dcc0", "#8a3a3a"], ["#7a5a8a", "#e0c08a", "#3a4a5a"]]);
  const [a, b, c] = pal.map((h) => C(h, "fabric"));
  bx(g, W, 0.008, D, a, 0, 0, 0, 0);
  bx(g, W - 0.16, 0.004, D - 0.16, b, 0, 0.008, 0, 0);
  bx(g, W - 0.3, 0.004, D - 0.3, a, 0, 0.0115, 0, 0);
  // central medallion + corner diamonds
  const dia = (x: number, z: number, s: number, m: THREE.Material, y: number) => { const me = M(box(s, 0.004, s), m, [x, y, z], [0, Math.PI / 4, 0]); g.add(me); };
  dia(0, 0, Math.min(W, D) * 0.32, b, 0.0155); dia(0, 0, Math.min(W, D) * 0.18, c, 0.019);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) dia(sx * (W / 2 - 0.35), sz * (D / 2 - 0.35), 0.16, c, 0.0155);
  for (const s of [-1, 1]) for (let i = 0; i < Math.round(D / 0.05); i++) bx(g, 0.06, 0.004, 0.012, C("#e8dcc0", "fabric"), s * (W / 2 + 0.03), 0, -D / 2 + 0.025 + i * 0.05, 0); // fringe
  return g;
};
regFur("fur_rug", "Area rug with border, medallion and fringe", ["rug", "carpet", "floor", "living", "bedroom"], [2.52, 0.03, 1.6],
  [], [A.stand("centre", 0, 0, [0, 0, 1])], rug, { periods: ["timeless"], notes: "params w, d; walkable (place with noCollide)" });

// ======================= 14. piano (upright) =======================
const piano: FurBuild = (ctx) => {
  const r = R(ctx, "piano"), g = grp("upright_piano"), w = wood(prm<Wood>(ctx, "wood", pickR(r, ["walnut", "paint:#2e2a2c"] as Wood[]))), W = 1.48, Dp = 0.6;
  bx(g, W, 1.22, 0.36, w, 0, 0.0, -Dp / 2 + 0.18, 0.015);
  bx(g, W + 0.04, 0.04, 0.4, w, 0, 1.22, -Dp / 2 + 0.2, 0.012); // lid
  bx(g, W, 0.12, 0.56, w, 0, 0.62, -Dp / 2 + 0.28 + 0.0, 0.012); // key bed
  for (const s of [-1, 1]) { bx(g, 0.05, 0.75, 0.58, w, s * (W / 2 - 0.025), 0, -Dp / 2 + 0.29, 0.012); turnedLeg(g, 0.62, 0.035, w, s * (W / 2 - 0.08), 0, Dp / 2 - 0.08); }
  const ivory = C("#f2ecdc", "ceramic"), ebony = C("#2e2a2c", "plastic");
  bx(g, W - 0.14, 0.02, 0.15, ivory, 0, 0.74, Dp / 2 - 0.085, 0.003);
  for (let i = 0; i < 36; i++) { if ([2, 6, 9, 13, 16, 20, 23, 27, 30, 34].includes(i % 36) && false) continue; const k = i % 7; if (k === 2 || k === 6) continue; bx(g, 0.013, 0.018, 0.09, ebony, -W / 2 + 0.1 + i * ((W - 0.2) / 36), 0.76, Dp / 2 - 0.11, 0.002); }
  bx(g, W - 0.12, 0.26, 0.03, w, 0, 0.84, -Dp / 2 + 0.36, 0.01, [-0.15, 0, 0]); // music desk
  bx(g, 0.24, 0.32, 0.005, mat("mat_paper_old"), -0.13, 0.88, -Dp / 2 + 0.36 + 0.02, 0, [-0.15, 0, 0]); bx(g, 0.24, 0.32, 0.005, mat("mat_paper_old"), 0.12, 0.88, -Dp / 2 + 0.36 + 0.02, 0, [-0.15, 0.05, 0]);
  for (const x of [-0.1, 0, 0.1]) lt(g, [[0.0001, 0], [0.012, 0], [0.012, 0.05], [0.03, 0.07], [0.0001, 0.075]], mat("mat_metal_brass"), x, 0.04, -0.0, 8, [Math.PI / 2 + 0.6, 0, 0]);
  // candle sconces + framed photo on top
  bx(g, 0.18, 0.22, 0.02, mat("mat_wood_walnut"), 0.45, 1.26, -0.2, 0.006, [-0.12, 0, 0]);
  return g;
};
regFur("fur_piano", "Upright piano with music desk and pedals", ["piano", "music", "living", "parlour", "school"], [1.52, 1.27, 0.62],
  ["mat_wood_walnut", "mat_metal_brass", "mat_paper_old"], [A.use("play", 0, 0, 0.75, [0, 0, -1], "play"), A.place("top", 0, 1.26, -0.1, 1.4, 0.35)], piano,
  { periods: ["victorian", "early20c", "midcentury"], notes: "a stool or bench at z = +0.75 gives the player seat" });

export { vgrain, box };
