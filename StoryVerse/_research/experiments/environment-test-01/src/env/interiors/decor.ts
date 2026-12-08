// Room dressing (decor) used by the interior templates: wall-mounted story props and floor clutter. Not registered on
// their own (the props agent owns `prop_*`); templates use a props-agent asset instead when one exists (optional()).
// Wall items: origin on the wall surface at the item's bottom centre, facing +z (into the room); y is absolute height.
import * as THREE from "three";
import { bx, cy, bar, lt, sph, pipe, ex, grp, C, glow, pickR, rr, PAL, shade, mat, lightPool, M, box, optional, type P3 } from "./kit";
import { fillShelf } from "./furniture_b";
import { NOINK } from "../../videos/school/ink";

type G = THREE.Object3D;
/** paper poster with a seeded graphic (blocks, a sun disc, headline bars), taped corners */
export const poster = (g: G, r: () => number, w = 0.6, h = 0.85, y = 1.4) => {
  const p = grp("poster"); p.position.y = y; g.add(p);
  const bg = pickR(r, ["#e8d8b0", "#2e5a6a", "#d6453c", "#f0e6d0", "#3f78b3", "#e0a03a", "#4f7a5a"]);
  bx(p, w, h, 0.004, C(bg, "matte"), 0, 0, 0.002, 0);
  const style = Math.floor(r() * 4), acc = pickR(r, PAL.poster.filter((c) => c !== bg)), acc2 = pickR(r, PAL.poster);
  if (style === 0) { sph(p, w * 0.22, C(acc, "matte"), 0, h * 0.62, 0.006, [1, 1, 0.05], 18, 6); bx(p, w * 0.8, h * 0.18, 0.004, C(acc2, "matte"), 0, h * 0.12, 0.006, 0); }
  else if (style === 1) { for (let i = 0; i < 3; i++) bx(p, w * 0.8, h * 0.12, 0.004, C(i % 2 ? acc : acc2, "matte"), 0, h * (0.2 + i * 0.22), 0.006, 0); }
  else if (style === 2) { ex(p, [[-w * 0.35, h * 0.25], [w * 0.35, h * 0.25], [0, h * 0.8]], 0.004, C(acc, "matte"), 0, 0, 0.006); bx(p, w * 0.7, h * 0.08, 0.004, C(acc2, "matte"), 0, h * 0.1, 0.006, 0); }
  else { bx(p, w * 0.7, h * 0.45, 0.004, C(acc, "matte"), 0, h * 0.42, 0.006, 0); for (let i = 0; i < 3; i++) bx(p, w * rr(r, 0.4, 0.7), 0.025, 0.004, C(shade(bg, bg < "#8" ? 6 : -6), "matte"), 0, h * (0.08 + i * 0.08), 0.006, 0); }
  bx(p, w * 0.6, 0.05, 0.004, C(shade(bg, bg < "#8" ? 7 : -7), "matte"), 0, h * 0.88, 0.006, 0); // headline
  for (const sx of [-1, 1]) for (const sy of [0, 1]) bx(p, 0.06, 0.025, 0.003, C("#e8e0c8", "matte"), sx * (w / 2 - 0.02), sy * h - 0.0125, 0.007, 0, [0, 0, sx * (sy ? -0.7 : 0.7)]);
  return p;
};
/** framed picture (walnut or gilt frame, cream mat, a little painted landscape) */
export const framed = (g: G, r: () => number, w = 0.5, h = 0.4, y = 1.6, gilt = r() < 0.4) => {
  const p = grp("frame"); p.position.y = y; g.add(p);
  const fm = gilt ? mat("mat_metal_brass") : mat("mat_wood_walnut"), fw = 0.05;
  for (const s of [-1, 1]) { bx(p, fw, h, 0.035, fm, s * (w / 2 - fw / 2), 0, 0.0175, 0.008); bx(p, w, fw, 0.035, fm, 0, s < 0 ? 0 : h - fw, 0.0175, 0.008); }
  bx(p, w - 2 * fw, h - 2 * fw, 0.01, C("#ece4d2", "matte"), 0, fw, 0.005, 0);
  const iw = w - 2 * fw - 0.06, ih = h - 2 * fw - 0.06, y0 = fw + 0.03;
  bx(p, iw, ih, 0.012, C(pickR(r, ["#8fbbe6", "#e8b48a", "#a9cdea"]), "matte"), 0, y0, 0.006, 0);
  ex(p, [[-iw / 2, 0], [iw / 2, 0], [iw / 2, ih * 0.35], [iw * 0.1, ih * 0.55], [-iw * 0.25, ih * 0.38], [-iw / 2, ih * 0.5]], 0.004, C(pickR(r, ["#5f9050", "#7a8a4a", "#4f7a6a"]), "matte"), 0, y0, 0.014);
  sph(p, ih * 0.1, C("#f0d070", "matte"), iw * 0.25, y0 + ih * 0.75, 0.014, [1, 1, 0.1], 12, 6);
  return p;
};
export const clock = (g: G, r: () => number, y = 2.5, R0 = 0.17) => {
  const p = grp("clock"); p.position.y = y; g.add(p);
  lt(p, [[0.0001, 0], [R0, 0], [R0 + 0.015, 0.02], [R0, 0.05], [0.0001, 0.05]], C(pickR(r, ["#2e2a2c", "#8a3a3a", "#3f5a6a"]), "enamel"), 0, 0, 0, 28, [Math.PI / 2, 0, 0]);
  cy(p, R0 - 0.015, R0 - 0.015, 0.01, C("#f2ede0", "ceramic"), 0, 0, 0.04, 28, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; bx(p, 0.008, i % 3 ? 0.02 : 0.035, 0.004, C("#2e2a2c", "matte"), Math.sin(a) * (R0 - 0.04), Math.cos(a) * (R0 - 0.04) - 0.01, 0.052, 0, [0, 0, -a]); }
  const hh = r() * Math.PI * 2, mm = r() * Math.PI * 2;
  bx(p, 0.012, R0 * 0.5, 0.004, C("#2e2a2c", "matte"), 0, 0, 0.056, 0, [0, 0, -hh]); bx(p, 0.008, R0 * 0.78, 0.004, C("#2e2a2c", "matte"), 0, 0, 0.06, 0, [0, 0, -mm]);
  return p;
};
export const corkboard = (g: G, r: () => number, w = 1.0, h = 0.7, y = 1.3) => {
  const p = grp("corkboard"); p.position.y = y; g.add(p);
  bx(p, w, h, 0.02, mat("mat_wood_oak_planks"), 0, 0, 0.01, 0.005); bx(p, w - 0.06, h - 0.06, 0.012, C("#b8874a", "matte"), 0, 0.03, 0.016, 0);
  for (let i = 0; i < 6 + Math.floor(r() * 5); i++) {
    const nw = rr(r, 0.1, 0.22), nh = rr(r, 0.1, 0.2), x = rr(r, -w / 2 + 0.1, w / 2 - 0.1), yy = rr(r, 0.06, h - nh - 0.06);
    bx(p, nw, nh, 0.003, C(pickR(r, ["#f4ecc0", "#e8e4d8", "#f0c8c0", "#c8e0d0", "#c8d8f0"]), "matte"), x, yy, 0.024, 0, [0, 0, rr(r, -0.15, 0.15)]);
    sph(p, 0.01, C(pickR(r, ["#d6453c", "#3f78b3", "#e0b040"]), "plastic"), x, yy + nh - 0.02, 0.03, [1, 1, 1], 6, 4);
  }
  return p;
};
/** wall-mounted chalkboard (or whiteboard) with chalk writing, tray, alphabet strip above */
export const wallBoard = (g: G, r: () => number, w = 3.2, y = 0.9, h = 1.25, chalk = true) => {
  const p = grp("wall_board"); p.position.y = y; g.add(p);
  const fm = mat("mat_wood_oak_planks"), face = chalk ? C("#2f4a3e", "matte") : C("#ece9e0", "ceramic"), ink = chalk ? C("#e8e4d8", "matte") : C("#2f5a9a", "matte");
  bx(p, w, h, 0.02, face, 0, 0, 0.012, 0);
  for (const s of [-1, 1]) { bx(p, 0.06, h + 0.1, 0.04, fm, s * (w / 2 + 0.02), -0.05, 0.02, 0.008); }
  bx(p, w + 0.1, 0.06, 0.04, fm, 0, h, 0.02, 0.008); bx(p, w + 0.1, 0.04, 0.1, fm, 0, -0.06, 0.05, 0.008);
  for (let l = 0; l < 4; l++) { let x = -w / 2 + 0.2; const yy = h - 0.22 - l * 0.24; const end = w / 2 - 0.3 - r() * 0.9; while (x < end) { const len = rr(r, 0.07, 0.3); bx(p, len, 0.02, 0.004, ink, x + len / 2, yy + rr(r, -0.012, 0.012), 0.024, 0); x += len + 0.07; } }
  pipe(p, [[w * 0.18, 0.2, 0.024], [w * 0.28, 0.55, 0.024], [w * 0.38, 0.2, 0.024], [w * 0.18, 0.2, 0.024]], 0.008, ink, 4); // a triangle sketch
  pipe(p, [[w * 0.3, 0.75, 0.024], [w * 0.34, 0.82, 0.024], [w * 0.4, 0.78, 0.024], [w * 0.42, 0.88, 0.024]], 0.007, ink, 4);
  for (let i = 0; i < 4; i++) cy(p, 0.006, 0.006, 0.07, C(pickR(r, ["#f0ece0", "#f0c8c8", "#c8e0f0"]), "matte"), -w * 0.3 + i * 0.12, -0.02, 0.06, 6, [0, 0, Math.PI / 2]);
  bx(p, 0.14, 0.045, 0.05, C("#c9a46a", "matte"), w * 0.2, -0.02, 0.06, 0.008);
  // alphabet / number strip of small cards above
  const n = Math.floor(w / 0.2);
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.1 + i * (w / n); bx(p, 0.16, 0.2, 0.004, C(PAL.poster[i % PAL.poster.length], "matte"), x, h + 0.14, 0.004, 0); bx(p, 0.06, 0.1, 0.003, C("#f4efe4", "matte"), x, h + 0.19, 0.007, 0); }
  return p;
};
export const wallShelf = (g: G, r: () => number, w = 1.0, y = 1.7, kind: "books" | "jars" | "plates" | "mixed" = "mixed") => {
  const p = grp("wall_shelf"); p.position.y = y; g.add(p);
  const wd = mat("mat_wood_oak_planks");
  bx(p, w, 0.03, 0.22, wd, 0, 0, 0.11, 0.006);
  for (const s of [-1, 1]) ex(p, [[0, 0], [0.16, 0], [0, -0.16]], 0.02, C("#3e3a3c", "enamel"), s * (w / 2 - 0.1), 0, 0.0, [0, -Math.PI / 2, 0]);
  if (kind === "books") fillShelf(p, r, -w / 2 + 0.03, w / 2 - 0.03, 0.03, 0.02, 0.3, 0.18);
  else {
    let x = -w / 2 + 0.08;
    while (x < w / 2 - 0.08) {
      const k = kind === "mixed" ? Math.floor(r() * 3) : kind === "jars" ? 0 : 1;
      if (k === 0) { const jh = rr(r, 0.12, 0.2); lt(p, [[0.0001, 0], [0.045, 0], [0.05, jh * 0.8], [0.035, jh], [0.0001, jh]], C(pickR(r, ["#c9d8d0", "#e8dcc0", "#d8a86a", "#a8c4a0", "#c9573f"]), "ceramic"), x, 0.03, 0.11, 12); x += 0.12; }
      else if (k === 1) { cy(p, 0.11, 0.11, 0.012, C(pickR(r, ["#ece6d8", "#3f78b3", "#c9573f"]), "ceramic"), x, 0.12, 0.05, 18, [Math.PI / 2 - 0.25, 0, 0]); x += 0.24; }
      else { for (let k2 = 0; k2 < 3; k2++) bx(p, 0.03, rr(r, 0.16, 0.22), 0.15, C(pickR(r, PAL.book), "matte"), x + k2 * 0.034, 0.03, 0.11, 0.002); x += 0.14; }
    }
  }
  return p;
};
export const coatHooks = (g: G, r: () => number, n = 5, y = 1.55) => {
  const p = grp("coat_hooks"); p.position.y = y; g.add(p);
  const w = n * 0.3; bx(p, w, 0.1, 0.025, mat("mat_wood_walnut"), 0, 0, 0.0125, 0.008);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.15 + i * 0.3; pipe(p, [[x, 0.05, 0.02], [x, 0.04, 0.08], [x, 0.09, 0.1]], 0.008, mat("mat_metal_brass"), 6);
    const k = r();
    if (k < 0.45) { bx(p, 0.26, 0.32, 0.12, C(pickR(r, PAL.fabric), "fabric"), x, -0.32, 0.08, 0.05); bx(p, 0.2, 0.1, 0.03, C(pickR(r, PAL.fabric), "fabric"), x, -0.24, 0.15, 0.015); pipe(p, [[x - 0.06, -0.02, 0.06], [x, 0.06, 0.07], [x + 0.06, -0.02, 0.06]], 0.008, C("#3e3a3c", "fabric"), 4); }
    else if (k < 0.75) { const c = C(pickR(r, [...PAL.fabric, "#3e4a5a"]), "fabric"); bx(p, 0.34, 0.75, 0.1, c, x, -0.74, 0.07, 0.05); sph(p, 0.08, c, x, 0.0, 0.07, [2, 0.6, 0.8], 8, 6); }
    else if (k < 0.85) { cy(p, 0.13, 0.15, 0.1, C(pickR(r, ["#3f5a4a", "#8a3a3a", "#c9a46a"]), "fabric"), x, -0.05, 0.12, 14); }
  }
  return p;
};
/** globe on a small stand (props agent's globe if registered) */
export const globe = (g: G, r: () => number, x: number, y: number, z: number) => {
  const o = optional(["prop_globe", "prop_desk_globe", "prop_school_globe"], 7);
  if (o) { o.position.set(x, y, z); g.add(o); return o; }
  const p = grp("globe"); p.position.set(x, y, z); g.add(p);
  lt(p, [[0.0001, 0], [0.09, 0], [0.08, 0.02], [0.02, 0.05], [0.02, 0.1], [0.0001, 0.1]], mat("mat_wood_walnut"), 0, 0, 0, 14);
  const s = grp("ball"); s.position.y = 0.27; s.rotation.z = 0.41; p.add(s);
  sph(s, 0.16, C("#4f86b8", "plastic"), 0, 0, 0, [1, 1, 1], 20, 14);
  for (let i = 0; i < 5; i++) { const a = r() * Math.PI * 2, b = (r() - 0.5) * 1.6; sph(s, rr(r, 0.04, 0.08), C(pickR(r, ["#8ab060", "#c9b060", "#7aa050"]), "plastic"), Math.cos(a) * Math.cos(b) * 0.155, Math.sin(b) * 0.155, Math.sin(a) * Math.cos(b) * 0.155, [1, 0.8, 0.4], 8, 6).lookAt(0, 0.27, 0); }
  pipe(s, Array.from({ length: 9 }, (_, i) => { const a = -1.4 + (i / 8) * 2.8; return [Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0] as P3; }), 0.008, mat("mat_metal_brass"), 5);
  return p;
};
/** potted plant (vegetation agent's if registered; else a simple leafy pot) */
export const plant = (g: G, r: () => number, x: number, y: number, z: number, s = 1) => {
  const o = optional(["veg_potted_plant", "veg_houseplant", "veg_pot_fern", "prop_potted_plant"], Math.floor(r() * 1000));
  if (o) { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; }
  const p = grp("plant"); p.position.set(x, y, z); p.scale.setScalar(s); g.add(p);
  lt(p, [[0.0001, 0], [0.08, 0], [0.11, 0.18], [0.12, 0.2], [0.0001, 0.2]], C(pickR(r, ["#b8603e", "#c9b48a", "#3f78b3", "#ece6d8"]), "ceramic"), 0, 0, 0, 14);
  cy(p, 0.1, 0.1, 0.01, mat("mat_soil"), 0, 0.18, 0, 12);
  const lc = pickR(r, ["#5f9050", "#4f8048", "#6a9a4a"]);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + r(), L = rr(r, 0.18, 0.34); const tip: P3 = [Math.cos(a) * L * 0.6, 0.2 + L, Math.sin(a) * L * 0.6]; pipe(p, [[0, 0.19, 0], [tip[0] * 0.4, 0.19 + L * 0.7, tip[2] * 0.4], tip], 0.006, C("#4a7040", "leaf"), 4); sph(p, 0.06, C(lc, "leaf"), tip[0], tip[1], tip[2], [1, 0.35, 0.6], 8, 5).lookAt(0, 0, 0); }
  return p;
};
/** floor clutter: clothes pile, sneakers, backpack, ball, bin, box stack */
export const clutter = (g: G, r: () => number, kind: "clothes" | "shoes" | "backpack" | "ball" | "bin" | "boxes" | "barrel" | "crate", x: number, z: number, ry = 0) => {
  const p = grp(kind); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p);
  if (kind === "clothes") { // a heap of dropped garments: a shirt, trousers with legs splayed, a sock, a towel
    let y = 0;
    for (let i = 0; i < 4; i++) { const c = C(pickR(r, [...PAL.fabric, "#ece4d2", "#3e4a5a", "#d9a441"]), "fabric"), w = rr(r, 0.35, 0.55), d = rr(r, 0.25, 0.4);
      bx(p, w, 0.035, d, c, rr(r, -0.12, 0.12), y, rr(r, -0.12, 0.12), 0.015, [rr(r, -0.12, 0.12), rr(r, 0, 3), rr(r, -0.12, 0.12)]);
      if (i === 1) for (const s of [-1, 1]) bx(p, 0.13, 0.03, 0.42, c, s * 0.08, y, 0.3, 0.012, [0, s * 0.25, 0]);
      y += 0.03; }
    bx(p, 0.08, 0.02, 0.18, C("#ece4d2", "fabric"), 0.4, 0, -0.1, 0.008, [0, 0.8, 0]);
  }
  else if (kind === "shoes") for (const s of [-1, 1]) { const sh = grp("shoe"); sh.position.set(s * 0.08, 0, s * 0.03); sh.rotation.y = rr(r, -0.4, 0.4); p.add(sh); bx(sh, 0.09, 0.03, 0.26, C("#ece6d8", "rubber"), 0, 0, 0, 0.012); bx(sh, 0.085, 0.07, 0.17, C(pickR(r, ["#b8363a", "#3f78b3", "#2e2a2c"]), "fabric"), 0, 0.03, -0.03, 0.03); }
  else if (kind === "backpack") { const c = C(pickR(r, PAL.fabric), "fabric"); bx(p, 0.32, 0.4, 0.16, c, 0, 0, 0, 0.06, [-0.15, 0, 0]); bx(p, 0.24, 0.16, 0.06, C(pickR(r, PAL.fabric), "fabric"), 0, 0.05, 0.1, 0.025, [-0.15, 0, 0]); pipe(p, [[-0.1, 0.38, -0.04], [0, 0.48, -0.06], [0.1, 0.38, -0.04]], 0.012, c, 5); }
  else if (kind === "ball") sph(p, 0.12, C(pickR(r, ["#d9773a", "#ece6d8", "#b8363a"]), "rubber"), 0, 0.12, 0, [1, 1, 1], 16, 10);
  else if (kind === "bin") { lt(p, [[0.0001, 0], [0.13, 0], [0.16, 0.36], [0.155, 0.36], [0.125, 0.01], [0.0001, 0.01]], C(pickR(r, ["#5a6a7a", "#3f5a4a", "#8a8a8a"]), "enamel"), 0, 0, 0, 16); for (let i = 0; i < 3; i++) sph(p, 0.05, C("#ece4d2", "matte"), rr(r, -0.06, 0.06), 0.34, rr(r, -0.06, 0.06), [1, 0.8, 1], 6, 5); }
  else if (kind === "boxes") { let y = 0; for (let i = 0; i < 2 + Math.floor(r() * 2); i++) { const s = rr(r, 0.35, 0.5); bx(p, s, s * 0.7, s * 0.85, C(pickR(r, ["#c9a46a", "#b8945a", "#d6b47a"]), "matte"), rr(r, -0.04, 0.04), y, 0, 0.01, [0, rr(r, -0.2, 0.2), 0]); bx(p, s + 0.002, 0.05, 0.03, C("#d8c8a0", "matte"), 0, y + s * 0.7 - 0.05, 0, 0); y += s * 0.7; } }
  else if (kind === "barrel") { lt(p, [[0.0001, 0], [0.27, 0], [0.31, 0.2], [0.32, 0.45], [0.31, 0.7], [0.27, 0.88], [0.0001, 0.88]], C(pickR(r, ["#3f5a7a", "#7a3a2a", "#4f6a4a"]), "enamel"), 0, 0, 0, 20); for (const yy of [0.18, 0.7]) lt(p, [[0.315, 0], [0.33, 0.02], [0.315, 0.04]], C("#4a4a4a", "metal"), 0, yy, 0, 20); }
  else if (kind === "crate") { const s = rr(r, 0.5, 0.65), w = mat("mat_wood_pine_boards"); bx(p, s, s * 0.8, s, w, 0, 0, 0, 0.01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(p, 0.05, s * 0.8, 0.05, w, sx * (s / 2 - 0.0), 0, sz * (s / 2 - 0.0), 0.006, undefined); bx(p, s + 0.02, 0.07, s + 0.02, w, 0, s * 0.4 - 0.035, 0, 0.006); }
  return p;
};
/** string of warm bulbs (practical) hung between two points in sag */
export const stringLights = (g: G, a: P3, b: P3, n = 12, sag = 0.2) => {
  const pts: P3[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
  pipe(g, pts, 0.004, C("#2e2a2c", "matte"), 4);
  for (let i = 1; i < n; i++) { const t = i / n, p: P3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - 0.04, a[2] + (b[2] - a[2]) * t]; sph(g, 0.022, glow(["#ffd890", "#ffb070", "#fff0c0", "#ff9a8a"][i % 4], 3.0), p[0], p[1], p[2], [1, 1.3, 1], 8, 6); }
};
export const pennant = (g: G, r: () => number, y = 2.0, w = 0.7) => {
  const p = grp("pennant"); p.position.y = y; g.add(p);
  ex(p, [[-w / 2, 0.12], [-w / 2, -0.12], [w / 2, 0]], 0.004, C(pickR(r, ["#8c2f3a", "#2f4f7a", "#3f6a4a", "#d9a441"]), "matte"), 0, 0, 0.003);
  bx(p, 0.03, 0.26, 0.006, C("#ece4d2", "matte"), -w / 2 + 0.015, -0.13, 0.004, 0);
  for (let i = 0; i < 4; i++) bx(p, 0.05, 0.07, 0.003, C("#ece4d2", "matte"), -w / 2 + 0.12 + i * 0.08, -0.035, 0.007, 0);
  return p;
};
/** menu board (diner) with lit header */
export const menuBoard = (g: G, r: () => number, w = 2.0, h = 0.9, y = 1.85) => {
  const p = grp("menu"); p.position.y = y; g.add(p);
  bx(p, w + 0.08, h + 0.08, 0.04, mat("mat_metal_brushed"), 0, -0.04, 0.02, 0.01); bx(p, w, h, 0.02, C("#2e2a2c", "matte"), 0, 0, 0.04, 0);
  bx(p, w * 0.7, 0.12, 0.02, glow("#ffd890", 2.0), 0, h - 0.17, 0.052, 0);
  for (let c = 0; c < 2; c++) for (let l = 0; l < 5; l++) { const x0 = -w / 2 + 0.1 + c * (w / 2); bx(p, rr(r, 0.3, 0.55), 0.03, 0.004, C("#ece4d2", "matte"), x0 + 0.3, h - 0.32 - l * 0.11, 0.052, 0); bx(p, 0.1, 0.03, 0.004, C("#e0b040", "matte"), x0 + w / 2 - 0.2, h - 0.32 - l * 0.11, 0.052, 0); }
  return p;
};
/** neon sign: emissive tube shapes on a backing board (blooms) */
export const neon = (g: G, y = 2.3, col = "#ff6a6a") => {
  const p = grp("neon"); p.position.y = y; g.add(p);
  bx(p, 1.3, 0.5, 0.03, C("#2e2a2c", "enamel"), 0, 0, 0.015, 0.01);
  const m = glow(col, 3.2), tubes = grp("tubes"); p.add(tubes);
  const L = (pts: [number, number][], mm = m) => pipe(tubes, pts.map(([x, y]) => [x, y, 0.05] as P3), 0.018, mm, 6);
  L([[-0.38, 0.1], [-0.52, 0.1], [-0.52, 0.4], [-0.38, 0.4]]); L([[-0.52, 0.25], [-0.42, 0.25]]); // E
  const m2 = glow("#ffe08a", 3.2); L([[-0.2, 0.1], [-0.09, 0.4], [0.02, 0.1]], m2); L([[-0.16, 0.2], [-0.02, 0.2]], m2); // A
  L([[0.2, 0.4], [0.44, 0.4]]); L([[0.32, 0.4], [0.32, 0.1]]); // T
  tubes.traverse((c) => { c.layers.set(NOINK); c.castShadow = false; c.userData.keep = true; });
  lightPool(p, [0, 0.25, 0.006], [0, 0, 1], 2.2, 1.4, col, 0.3);
  return p;
};
export const mirror = (g: G, w = 0.5, h = 0.7, y = 1.3) => {
  const p = grp("mirror"); p.position.y = y; g.add(p);
  bx(p, w, h, 0.03, mat("mat_metal_brass"), 0, 0, 0.015, 0.01); bx(p, w - 0.06, h - 0.06, 0.01, C("#bcd0dc", "glass"), 0, 0.03, 0.03, 0);
  return p;
};
/** wallpaper stripes (geometry, so pattern edges are crisp): thin vertical bands on the wall face */
export const stripes = (g: G, w: number, y0: number, y1: number, col: string, step = 0.24, bw = 0.07) => {
  const m = C(col, "matte");
  for (let x = -w / 2 + step / 2; x < w / 2; x += step) g.add(M(box(bw, y1 - y0, 0.003), m, [x, y0, 0.0015]));
};
export const fireExt = (g: G, y = 0.0) => {
  const p = grp("extinguisher"); p.position.y = y; g.add(p);
  lt(p, [[0.0001, 0], [0.08, 0], [0.08, 0.45], [0.05, 0.52], [0.0001, 0.53]], C("#c9373a", "enamel"), 0, 0.02, 0.1, 14);
  bx(p, 0.06, 0.05, 0.04, C("#2e2a2c", "plastic"), 0, 0.55, 0.1, 0.01); pipe(p, [[0.03, 0.55, 0.12], [0.1, 0.4, 0.17], [0.07, 0.2, 0.17]], 0.01, C("#2e2a2c", "rubber"), 5);
  bx(p, 0.12, 0.14, 0.004, C("#f2efe6", "matte"), 0, 0.2, 0.181, 0);
  return p;
};
/** place a decor item on a room wall: (room wallPt / wallYaw), returns the wall-frame group */
export const onWall = (root: G, pt: THREE.Vector3, yaw: number) => { const w = grp("wall_item"); w.position.set(pt.x, 0, pt.z); w.rotation.y = yaw; root.add(w); return w; };
void bar;
