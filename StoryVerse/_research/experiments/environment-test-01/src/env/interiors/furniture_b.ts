// Furniture prototypes B: beds + storage. Lie anchors: pos = centre of the mattress top, dir = head -> feet.
import * as THREE from "three";
import { A, bx, cy, bar, lt, sph, pipe, grp, C, turnedLeg, wood, pickR, rr, PAL, prm, R, shade, type Wood, type FurBuild, mat } from "./kit";
import { regFur, book, notebook, mug } from "./furniture_a";

/** mattress + sheet + duvet + pillow (+ rumple) on a deck at y; length along z (head at -z) */
export const bedding = (g: THREE.Object3D, r: () => number, w: number, L: number, y: number, z = 0, made = r() < 0.5) => {
  const duvet = pickR(r, PAL.bedding), dm = r() < 0.25 ? mat("mat_fabric_red_plaid") : r() < 0.3 ? mat("mat_fabric_blue_cotton") : C(duvet, "fabric");
  bx(g, w, 0.16, L, C("#e8e2d2", "fabric"), 0, y, z, 0.05); // mattress
  bx(g, w + 0.004, 0.012, L + 0.004, C("#cfc6b2", "fabric"), 0, y + 0.08, z, 0); // ticking seam
  const dL = made ? L * 0.74 : L * rr(r, 0.45, 0.6), dz = z + L / 2 - dL / 2;
  bx(g, w + 0.06, 0.1, dL, dm, 0, y + 0.1, dz, 0.045);
  bx(g, w + 0.065, 0.13, 0.02, dm, 0, y + 0.02, dz + dL / 2 - 0.01, 0.008); // overhang at the foot
  if (made) bx(g, w + 0.07, 0.05, 0.2, C("#efe9dc", "fabric"), 0, y + 0.16, dz - dL / 2 + 0.1, 0.025); // folded sheet
  else sph(g, 0.22, dm, rr(r, -0.1, 0.1), y + 0.2, dz - dL / 2 + 0.08, [w * 2.1, 0.45, 1.2], 12, 8); // rumpled heap
  const pz = z - L / 2 + 0.24;
  sph(g, 0.2, C("#f2ede2", "fabric"), rr(r, -0.06, 0.06), y + 0.22, pz, [w * 1.7, 0.38, 0.85], 14, 8);
};

// ======================= 15. bunk bed =======================
const bunkBed: FurBuild = (ctx) => {
  const r = R(ctx, "bunk"), g = grp("bunk_bed"), w = wood(prm<Wood>(ctx, "wood", pickR(r, ["pine", "oak", "paint:#e6dfcf", "paint:#5d7896"] as Wood[])));
  const W = 1.04, L = 2.06, post = 0.075, yA = 0.3, yB = 1.32, top = 1.86;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    bx(g, post, top, post, w, sx * (W / 2 - post / 2), 0, sz * (L / 2 - post / 2), 0.012, undefined, true);
    sph(g, 0.045, w, sx * (W / 2 - post / 2), top + 0.02, sz * (L / 2 - post / 2), [1, 0.8, 1], 10, 8);
  }
  for (const y of [yA, yB]) {
    for (const s of [-1, 1]) { bx(g, 0.04, 0.16, L - 0.1, w, s * (W / 2 - 0.03), y - 0.12, 0, 0.008); bx(g, W - 0.1, 0.16, 0.04, w, 0, y - 0.12, s * (L / 2 - 0.03), 0.008); }
    for (let i = 0; i < 7; i++) bx(g, W - 0.12, 0.02, 0.08, mat("mat_wood_pine_boards"), 0, y - 0.03, -L / 2 + 0.17 + i * ((L - 0.34) / 6), 0.004);
  }
  // head / foot boards (two rails each level)
  for (const s of [-1, 1]) for (const y of [yA + 0.3, yB + 0.32, top - 0.12]) bx(g, W - 0.08, 0.09, 0.035, w, 0, y, s * (L / 2 - 0.035), 0.008);
  // top guard rail (front side, +x) leaving the ladder gap at the foot end
  bx(g, 0.035, 0.09, L - 0.62, w, W / 2 - 0.03, yB + 0.3, -0.24, 0.008);
  bx(g, 0.035, 0.09, L - 0.62, w, W / 2 - 0.03, yB + 0.14, -0.24, 0.008);
  bx(g, 0.035, 0.42, 0.035, w, W / 2 - 0.03, yB + 0.02, L / 2 - 0.58, 0.006, undefined, true);
  // ladder on the +x side at the foot end
  const lx = W / 2 + 0.05, lz0 = L / 2 - 0.5, lz1 = L / 2 - 0.12;
  for (const z of [lz0, lz1]) bx(g, 0.04, yB + 0.4, 0.04, w, lx, 0, z, 0.008, [0, 0, -0.06], true);
  for (let i = 1; i <= 5; i++) bar(g, [lx + 0.02 - i * 0.0, (i * (yB + 0.25)) / 6, lz0], [lx + 0.02, (i * (yB + 0.25)) / 6, lz1], 0.016, w, 8);
  bedding(g, r, W - 0.12, L - 0.12, yA - 0.01); bedding(g, r, W - 0.12, L - 0.12, yB - 0.01);
  // personal clutter on the top bunk + a hanging bag
  if (r() < 0.6) book(g, r, rr(r, -0.2, 0.1), yB + 0.25, 0.3, rr(r, -1, 1));
  if (r() < 0.5) { pipe(g, [[-W / 2 + 0.03, top - 0.1, L / 2 - 0.04], [-W / 2 + 0.03, top - 0.35, L / 2 + 0.0]], 0.006, C("#3e3a3c", "fabric")); bx(g, 0.26, 0.3, 0.12, C(pickR(r, PAL.fabric), "fabric"), -W / 2 + 0.06, top - 0.68, L / 2 + 0.06, 0.04); }
  return g;
};
regFur("fur_bunk_bed", "Bunk bed with ladder, guard rail and bedding", ["bed", "bunk", "dormitory", "bedroom", "camp", "lie", "climb"], [1.2, 1.95, 2.06],
  ["mat_wood_pine_boards", "mat_wood_oak_planks", "mat_fabric_red_plaid", "mat_fabric_blue_cotton"],
  [A.lie("bottom", 0, 0.45, 0, [0, 0, 1], 1.94), A.lie("top", 0, 1.47, 0, [0, 0, 1], 1.94), A.sit("bottom_edge", 0.62, 0.45, 0.2, [1, 0, 0]),
    A.climb("ladder", 0.95, 0, 0.72, [-1, 0, 0], 0.26, 5, 0.03), A.stand("ladder_foot", 1.1, 0.72, [-1, 0, 0])], bunkBed,
  { settings: ["interior", "school", "military"], periods: ["early20c", "midcentury", "modern"], notes: "ladder on +x at the foot end; head at -z" });

// ======================= 16. single bed =======================
const singleBed: FurBuild = (ctx) => {
  const r = R(ctx, "bed"), g = grp("single_bed"), w = wood(prm<Wood>(ctx, "wood", pickR(r, ["walnut", "oak", "paint:#e6dfcf", "paint:#6f8f7a"] as Wood[])));
  const W = 1.0, L = 2.04, yM = 0.42;
  for (const sx of [-1, 1]) { turnedLeg(g, 1.0, 0.04, w, sx * (W / 2 - 0.03), 0, -L / 2 + 0.04); turnedLeg(g, 0.68, 0.04, w, sx * (W / 2 - 0.03), 0, L / 2 - 0.04); }
  bx(g, W - 0.06, 0.5, 0.035, w, 0, 0.42, -L / 2 + 0.04, 0.01); bx(g, W - 0.04, 0.06, 0.06, w, 0, 0.92, -L / 2 + 0.04, 0.012);
  for (let i = 0; i < 5; i++) bx(g, 0.04, 0.3, 0.02, w, -0.3 + i * 0.15, 0.55, -L / 2 + 0.065, 0.005, undefined, true);
  bx(g, W - 0.06, 0.26, 0.035, w, 0, 0.36, L / 2 - 0.04, 0.01); bx(g, W - 0.04, 0.05, 0.06, w, 0, 0.62, L / 2 - 0.04, 0.01);
  for (const s of [-1, 1]) bx(g, 0.04, 0.16, L - 0.1, w, s * (W / 2 - 0.03), yM - 0.2, 0, 0.008);
  bedding(g, r, W - 0.1, L - 0.12, yM - 0.04);
  return g;
};
regFur("fur_single_bed", "Single bed with turned posts, slatted headboard, bedding", ["bed", "bedroom", "lie", "home"], [1.0, 1.04, 2.06],
  ["mat_wood_walnut", "mat_wood_oak_planks", "mat_fabric_red_plaid", "mat_fabric_blue_cotton"],
  [A.lie("bed", 0, 0.54, 0, [0, 0, 1], 1.94), A.sit("edge", 0.42, 0.48, 0.2, [1, 0, 0])], singleBed, { periods: ["victorian", "early20c", "midcentury", "modern"] });

// ======================= 17. wardrobe =======================
const wardrobe: FurBuild = (ctx) => {
  const r = R(ctx, "ward"), g = grp("wardrobe"), w = wood(prm<Wood>(ctx, "wood", pickR(r, ["walnut", "oak", "paint:#c9b48a", "paint:#6f8f7a"] as Wood[])));
  const W = 1.1, H = 2.0, D = 0.58, brass = mat("mat_metal_brass"), dark = mat("mat_wood_walnut");
  bx(g, W, 0.1, D, dark, 0, 0, 0, 0.01); // plinth
  bx(g, W - 0.02, H - 0.2, D - 0.02, w, 0, 0.1, -0.0, 0.01);
  bx(g, W + 0.08, 0.06, D + 0.06, w, 0, H - 0.1, 0.01, 0.012); bx(g, W + 0.12, 0.05, D + 0.09, dark, 0, H - 0.05, 0.015, 0.015); // cornice
  // interior back (seen through an open door) + rail + clothes
  bx(g, W - 0.08, H - 0.4, 0.01, C("#3e2a22", "matte"), 0, 0.3, D / 2 - 0.04, 0);
  const open = prm(ctx, "open", r() < 0.5 ? rr(r, 35, 80) : 0) * (Math.PI / 180);
  if (open > 0) { // hollow it: an inner floor and hanging clothes (visible when open)
    bar(g, [-W / 2 + 0.04, H - 0.38, 0.0], [W / 2 - 0.04, H - 0.38, 0.0], 0.012, mat("mat_metal_brushed"));
    for (let i = 0; i < 6; i++) { const x = -W / 2 + 0.14 + i * 0.16, c = C(pickR(r, [...PAL.fabric, "#ece4d2", "#3e4a5a"]), "fabric"); bx(g, 0.05, rr(r, 0.7, 1.05), 0.44, c, x, H - 0.4 - rr(r, 0.7, 1.05), 0.0, 0.02); }
  }
  // two panelled doors on hinges at the outer edges (the right one optionally open)
  for (const s of [-1, 1]) {
    const pv = grp("door"); pv.position.set(s * (W / 2 - 0.01), 0.14, D / 2 + 0.0); g.add(pv);
    if (s > 0) pv.rotation.y = open;
    const dw = W / 2 - 0.02, cx = -s * dw / 2;
    bx(pv, dw, H - 0.3, 0.025, w, cx, 0, 0.012, 0.008);
    for (const [y0, y1] of [[0.1, 0.7], [0.82, H - 0.45]]) bx(pv, dw - 0.14, y1 - y0, 0.012, w, cx, y0, 0.03, 0.01);
    bx(pv, 0.018, 0.14, 0.02, brass, -s * (dw - 0.05), 0.85, 0.04, 0.005);
    if (r() < 0.25 && s < 0) bx(pv, 0.016, 0.03, 0.01, brass, -s * (dw - 0.05), 1.05, 0.03, 0.003); // key
  }
  // things on top
  if (r() < 0.7) bx(g, rr(r, 0.4, 0.6), rr(r, 0.18, 0.3), 0.4, mat("mat_leather_brown"), rr(r, -0.15, 0.15), H, 0.0, 0.03);
  return g;
};
regFur("fur_wardrobe", "Two-door wardrobe (panelled, cornice, opens to show clothes)", ["wardrobe", "storage", "bedroom", "dormitory", "cupboard"], [1.18, 2.2, 0.9],
  ["mat_wood_walnut", "mat_wood_oak_planks", "mat_metal_brass", "mat_metal_brushed", "mat_leather_brown"],
  [A.open("doors", 0, 1.0, 0.75, [0, 0, -1], "wardrobe_doors"), A.stand("front", 0, 0.8, [0, 0, -1])], wardrobe,
  { periods: ["victorian", "early20c", "midcentury", "modern"], notes: "params open (deg, right door), wood" });

// ======================= 18. bookshelf with procedural books =======================
export const fillShelf = (g: THREE.Object3D, r: () => number, x0: number, x1: number, y: number, z: number, maxH: number, depth: number) => {
  let x = x0 + rr(r, 0, 0.04);
  while (x < x1 - 0.03) {
    const gapK = r();
    if (gapK < 0.06) { x += rr(r, 0.06, 0.16); continue; }
    if (gapK < 0.13 && x < x1 - 0.3) { // a horizontal stack
      const n = 2 + Math.floor(r() * 3); let yy = y;
      for (let k = 0; k < n; k++) { const t = rr(r, 0.025, 0.045), bw = rr(r, 0.16, 0.22); bx(g, bw, t, depth * rr(r, 0.75, 0.95), C(pickR(r, PAL.book), "matte"), x + 0.12, yy, z, 0.003, [0, rr(r, -0.1, 0.1), 0]); yy += t; }
      x += 0.27; continue;
    }
    const t = rr(r, 0.022, 0.06), h = Math.min(maxH - 0.02, rr(r, 0.17, 0.3)), d = depth * rr(r, 0.7, 0.95), col = pickR(r, PAL.book);
    const lean = gapK > 0.93 && x > x0 + 0.1 ? -0.25 : 0;
    bx(g, t, h, d, C(col, "matte"), x + t / 2, y, z + (depth - d) * 0.2, 0.002, [0, 0, lean]);
    if (r() < 0.55) bx(g, t + 0.002, 0.012, d * 0.6, C(r() < 0.5 ? "#d9b860" : shade(col, 3), "matte"), x + t / 2, y + h * rr(r, 0.65, 0.85), z + 0.02, 0); // spine band
    x += t + (lean ? 0.08 : 0.002);
  }
};
const bookshelf: FurBuild = (ctx) => {
  const r = R(ctx, "shelf"), g = grp("bookshelf"), w = wood(prm<Wood>(ctx, "wood", pickR(r, ["walnut", "oak", "paint:#e6dfcf"] as Wood[])));
  const W = prm(ctx, "w", 1.0), H = prm(ctx, "h", 1.95), D = 0.34, n = Math.max(3, Math.round((H - 0.2) / 0.36)), dark = mat("mat_wood_walnut");
  for (const s of [-1, 1]) bx(g, 0.03, H, D, w, s * (W / 2 - 0.015), 0, 0, 0.006, undefined, true);
  bx(g, W - 0.04, H - 0.04, 0.01, dark, 0, 0.02, -D / 2 + 0.006, 0);
  bx(g, W, 0.09, D, w, 0, 0, 0, 0.006); bx(g, W + 0.04, 0.04, D + 0.03, w, 0, H - 0.04, 0.012, 0.01);
  const sp = (H - 0.13) / n;
  for (let i = 1; i < n; i++) bx(g, W - 0.06, 0.022, D - 0.02, w, 0, 0.09 + i * sp - 0.011, 0.0, 0.004);
  const hi = (ctx.lod ?? 1) < 2;
  for (let i = 0; i < n; i++) {
    const y = 0.09 + i * sp + (i ? 0.011 : 0);
    if (!hi) { bx(g, W - 0.1, sp * 0.6, D - 0.08, C(pickR(r, PAL.book), "matte"), 0, y, 0, 0); continue; }
    if (r() < 0.12) { // ornament shelf: a jar, a frame, a small box
      lt(g, [[0.0001, 0], [0.05, 0], [0.06, 0.08], [0.04, 0.16], [0.045, 0.18], [0.0001, 0.18]], C(pickR(r, ["#3f78b3", "#c9573f", "#4f9a6a"]), "ceramic"), -W * 0.25, y, 0, 12);
      bx(g, 0.14, 0.18, 0.02, dark, W * 0.1, y, -0.06, 0.005, [-0.15, 0, 0]);
      fillShelf(g, r, W * 0.22, W / 2 - 0.04, y, -D / 2 + 0.04, sp, D - 0.06);
    } else fillShelf(g, r, -W / 2 + 0.04, W / 2 - 0.04, y, -D / 2 + 0.04, sp, D - 0.06);
  }
  return g;
};
regFur("fur_bookshelf", "Bookshelf with procedural books (stacks, leaners, ornaments)", ["bookshelf", "shelf", "storage", "library", "books", "office", "school"], [1.04, 1.95, 0.36],
  ["mat_wood_walnut", "mat_wood_oak_planks"], [A.use("browse", 0, 1.0, 0.6, [0, 0, -1], "browse")], bookshelf,
  { periods: ["victorian", "early20c", "midcentury", "modern"], notes: "params w, h, wood; lod 2 replaces books with blocks" });

// ======================= 19. filing cabinet =======================
const filing: FurBuild = (ctx) => {
  const r = R(ctx, "file"), g = grp("filing_cabinet"), col = C(pickR(r, ["#8a9090", "#6a7a6a", "#9a9070", "#5a6a7a"]), "enamel"), chrome = mat("mat_metal_brushed");
  const W = 0.46, D = 0.62, H = 1.32, n = 4, dh = (H - 0.06) / n;
  bx(g, W, H, D, col, 0, 0, 0, 0.012);
  const openI = r() < 0.4 ? Math.floor(r() * n) : -1;
  for (let i = 0; i < n; i++) {
    const y = 0.04 + i * dh, out = i === openI ? rr(r, 0.2, 0.35) : 0;
    bx(g, W - 0.04, dh - 0.02, 0.025, col, 0, y + 0.01, D / 2 + out, 0.008);
    bx(g, 0.14, 0.025, 0.03, chrome, 0, y + dh * 0.55, D / 2 + 0.03 + out, 0.008);
    bx(g, 0.08, 0.035, 0.008, C("#f2ede2", "matte"), 0, y + dh * 0.72, D / 2 + 0.026 + out, 0.002);
    if (out > 0) { bx(g, W - 0.06, dh - 0.06, out, C(shade("#8a9090", -1), "enamel"), 0, y + 0.03, D / 2 + out / 2 - 0.01, 0.004); for (let k = 0; k < 8; k++) bx(g, W - 0.1, dh - 0.08 + rr(r, -0.02, 0.03), 0.004, C(pickR(r, ["#e0c88a", "#d8b878", "#c9d8a0", "#e8e2d2"]), "matte"), 0, y + 0.06, D / 2 + 0.02 + k * (out / 9), 0); }
  }
  if (r() < 0.6) { bx(g, 0.3, 0.04, 0.24, mat("mat_paper_old"), 0, H, 0, 0.003); }
  if (r() < 0.5) lt(g, [[0.0001, 0], [0.08, 0], [0.1, 0.16], [0.0001, 0.16]], C("#4f8a5a", "ceramic"), -0.1, H, -0.12, 12);
  return g;
};
regFur("fur_filing_cabinet", "Four-drawer steel filing cabinet (label holders, drawer may be open)", ["office", "cabinet", "storage", "filing", "school", "steel"], [0.46, 1.48, 0.66],
  ["mat_metal_brushed", "mat_paper_old"], [A.open("drawer", 0, 0.9, 0.85, [0, 0, -1], "drawer")], filing, { periods: ["midcentury", "modern"] });

// ======================= 20. locker bank =======================
const lockers: FurBuild = (ctx) => {
  const r = R(ctx, "lock"), g = grp("locker_bank"), n = prm(ctx, "n", 4), hex = prm(ctx, "color", pickR(r, ["#4f6a8a", "#5f7a5a", "#a8604c", "#c49a52", "#6a7a8a"]));
  const col = C(hex, "enamel"), dark = C(shade(hex, -3), "enamel"), chrome = mat("mat_metal_brushed"), lw = 0.38, H = 1.82, D = 0.46, W = n * lw;
  bx(g, W, 0.1, D - 0.04, C("#3e3a3c", "enamel"), 0, 0, -0.02, 0.005);
  bx(g, W, H - 0.1, D, col, 0, 0.1, 0, 0.01);
  bx(g, W + 0.02, 0.03, D + 0.02, dark, 0, H, 0, 0.008);
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + lw / 2 + i * lw, open = r() < 0.2 ? rr(r, 0.6, 1.4) : 0;
    const pv = grp("door"); pv.position.set(x - lw / 2 + 0.02, 0.14, D / 2); pv.rotation.y = -open; g.add(pv);
    bx(pv, lw - 0.03, H - 0.2, 0.02, col, (lw - 0.03) / 2, 0, 0.01, 0.006);
    for (let k = 0; k < 5; k++) for (const y of [0.15, H - 0.45]) bx(pv, 0.16, 0.012, 0.004, dark, (lw - 0.03) / 2, y + k * 0.03, 0.021, 0);
    bx(pv, 0.03, 0.1, 0.02, chrome, lw - 0.08, 0.85, 0.03, 0.005);
    bx(pv, 0.07, 0.035, 0.004, C("#f2ede2", "matte"), (lw - 0.03) / 2, H - 0.55, 0.021, 0);
    if (open) { bx(g, lw - 0.06, 0.02, D - 0.06, dark, x, 1.45, 0, 0); bx(g, 0.24, 0.32, 0.14, C(pickR(r, PAL.fabric), "fabric"), x, 0.12, -0.04, 0.04); for (let k = 0; k < 3; k++) bx(g, 0.03, 0.22, 0.17, C(pickR(r, PAL.book), "matte"), x - 0.1 + k * 0.035, 1.47, -0.02, 0.003); }
  }
  return g;
};
regFur("fur_locker_bank", "Steel locker bank (louvres, number plates, a door may stand open)", ["locker", "storage", "school", "gym", "workshop", "steel"], [1.52, 1.83, 0.65],
  ["mat_metal_brushed"], [A.open("locker_1", -0.57, 1.0, 0.7, [0, 0, -1], "locker"), A.open("locker_2", -0.19, 1.0, 0.7, [0, 0, -1], "locker"), A.stand("front", 0, 0.8, [0, 0, -1])], lockers,
  { settings: ["interior", "school", "industrial"], notes: "params n (lockers), color" });

// ======================= 21. hospital bed =======================
const hospitalBed: FurBuild = (ctx) => {
  const r = R(ctx, "hosp"), g = grp("hospital_bed"), frame = C("#d8dcd8", "enamel"), steel = mat("mat_metal_brushed"), W = 0.98, L = 2.1, yM = 0.56;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cy(g, 0.02, 0.02, 0.24, steel, sx * (W / 2 - 0.06), 0.08, sz * (L / 2 - 0.08), 8); sph(g, 0.05, C("#3e3a3c", "rubber"), sx * (W / 2 - 0.06), 0.05, sz * (L / 2 - 0.08), [0.5, 1, 1], 10, 8); }
  bx(g, W - 0.04, 0.08, L - 0.1, frame, 0, 0.3, 0, 0.012); bx(g, W - 0.1, 0.16, L - 0.3, steel, 0, 0.38, 0, 0.006);
  for (const s of [-1, 1]) {
    bx(g, W, s < 0 ? 0.62 : 0.4, 0.05, C("#c9d4d8", "plastic"), 0, 0.38, s * (L / 2 - 0.02), 0.03);
    bx(g, 0.03, 0.26, L * 0.44, frame, s * (W / 2 + 0.02), yM + 0.1, -L * 0.16, 0.008); // side rails
    for (let k = 0; k < 4; k++) bar(g, [s * (W / 2 + 0.02), yM + 0.12, -L * 0.36 + k * 0.28], [s * (W / 2 + 0.02), yM + 0.34, -L * 0.36 + k * 0.28], 0.008, steel, 5);
  }
  // raised back rest section with the mattress folded up
  const bk = grp("backrest"); bk.position.set(0, yM - 0.02, -L / 2 + 0.75); bk.rotation.x = 0.4; g.add(bk);
  bx(bk, W - 0.12, 0.14, 0.7, C("#e8ecea", "fabric"), 0, 0, -0.35, 0.04); sph(bk, 0.2, C("#f2f4f0", "fabric"), 0, 0.17, -0.5, [2.0, 0.4, 0.9], 12, 8);
  bx(g, W - 0.12, 0.14, L - 0.92, C("#e8ecea", "fabric"), 0, yM - 0.02, 0.36, 0.04);
  bx(g, W - 0.06, 0.08, L - 1.0, C(pickR(r, ["#8aa8c8", "#a8c4a8", "#d8c8a0"]), "fabric"), 0, yM + 0.1, 0.42, 0.035);
  // IV pole + chart clipboard
  const px = -W / 2 - 0.2;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; bar(g, [px, 0.08, -L / 2 + 0.3], [px + Math.cos(a) * 0.22, 0.03, -L / 2 + 0.3 + Math.sin(a) * 0.22], 0.012, steel, 5); }
  cy(g, 0.012, 0.012, 1.85, steel, px, 0.05, -L / 2 + 0.3, 8); bar(g, [px - 0.12, 1.88, -L / 2 + 0.3], [px + 0.12, 1.88, -L / 2 + 0.3], 0.008, steel, 5);
  bx(g, 0.12, 0.2, 0.04, C("#d8eef0", "glass"), px + 0.1, 1.62, -L / 2 + 0.3, 0.02); pipe(g, [[px + 0.1, 1.62, -L / 2 + 0.3], [px + 0.15, 1.1, -L / 2 + 0.45], [-0.2, yM + 0.3, -0.1]], 0.004, C("#e8eef0", "plastic"), 4);
  bx(g, 0.24, 0.32, 0.015, C("#8a6a4a", "matte"), 0, 0.6, L / 2 + 0.01, 0.004); bx(g, 0.2, 0.25, 0.004, mat("mat_paper_ruled"), 0, 0.62, L / 2 + 0.02, 0);
  return g;
};
regFur("fur_hospital_bed", "Hospital bed (raised back rest, side rails, casters, IV pole)", ["hospital", "bed", "ward", "medical", "lie"], [1.42, 1.94, 2.1],
  ["mat_metal_brushed", "mat_paper_ruled"], [A.lie("bed", 0, 0.7, 0.1, [0, 0, 1], 1.9), A.sit("edge", 0.6, 0.58, 0.4, [1, 0, 0]), A.stand("visitor", 0.95, 0.0, [-1, 0, 0])], hospitalBed,
  { settings: ["interior"], periods: ["midcentury", "modern"] });

// ======================= 22. study desk (dorm / home) =======================
const studyDesk: FurBuild = (ctx) => {
  const r = R(ctx, "sdesk"), g = grp("study_desk"), w = wood(prm<Wood>(ctx, "wood", pickR(r, ["oak", "pine", "paint:#e6dfcf", "paint:#5d7896"] as Wood[]))), W = 1.1, D = 0.6, H = 0.72;
  bx(g, W, 0.035, D, w, 0, H - 0.035, 0, 0.01);
  bx(g, 0.4, H - 0.05, D - 0.04, w, W / 2 - 0.21, 0, 0, 0.008);
  for (let i = 0; i < 3; i++) { const dh = (H - 0.08) / 3; bx(g, 0.36, dh - 0.02, 0.02, w, W / 2 - 0.21, 0.02 + i * dh, D / 2 - 0.005, 0.005); cy(g, 0.012, 0.016, 0.02, mat("mat_metal_brass"), W / 2 - 0.21, 0.02 + i * dh + dh * 0.5, D / 2 + 0.005, 8, [Math.PI / 2, 0, 0]); }
  bx(g, 0.04, H - 0.035, 0.04, w, -W / 2 + 0.02, 0, D / 2 - 0.02, 0.006, undefined, true); bx(g, 0.04, H - 0.035, 0.04, w, -W / 2 + 0.02, 0, -D / 2 + 0.02, 0.006, undefined, true);
  bx(g, W - 0.44, 0.08, 0.02, w, -0.2, H - 0.115, -D / 2 + 0.02, 0.004);
  // hutch shelf + clutter
  for (const s of [-1, 1]) bx(g, 0.025, 0.42, 0.24, w, s * (W / 2 - 0.0125), H, -D / 2 + 0.12, 0.005);
  bx(g, W, 0.025, 0.26, w, 0, H + 0.42, -D / 2 + 0.13, 0.006); bx(g, W, 0.025, 0.24, w, 0, H + 0.2, -D / 2 + 0.12, 0.005);
  let x = -W / 2 + 0.05; while (x < W / 2 - 0.08) { const t = rr(r, 0.025, 0.05), h = rr(r, 0.13, 0.19); bx(g, t, h, 0.17, C(pickR(r, PAL.book), "matte"), x + t / 2, H + 0.225, -D / 2 + 0.12, 0.002); x += t + (r() < 0.1 ? 0.1 : 0.003); }
  notebook(g, r, rr(r, -0.25, -0.05), H, 0.05, rr(r, -0.3, 0.3)); if (r() < 0.6) mug(g, r, 0.3, H, 0.12);
  if (r() < 0.6) book(g, r, -0.35, H, -0.1, rr(r, -0.5, 0.5));
  return g;
};
regFur("fur_study_desk", "Study desk with drawer pedestal and book hutch", ["desk", "study", "bedroom", "dormitory", "home", "table"], [1.1, 1.17, 0.6],
  ["mat_wood_oak_planks", "mat_wood_pine_boards", "mat_metal_brass", "mat_paper_ruled", "mat_paper_old"],
  [A.place("top", -0.15, 0.72, 0.08, 0.7, 0.4), A.sit("chair", -0.15, 0.45, 0.78, [0, 0, -1])], studyDesk,
  { periods: ["midcentury", "modern"], notes: "the sitter faces -z (into the desk); place a chair at z = +0.55 yawed 180" });
void cy; void turnedLeg; void lt;
