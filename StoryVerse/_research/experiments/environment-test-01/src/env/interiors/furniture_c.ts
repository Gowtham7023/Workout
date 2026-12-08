// Furniture prototypes C: kitchen, workshop, lamps, diner counter.
import * as THREE from "three";
import { A, bx, cy, bar, lt, sph, pipe, grp, C, glow, wood, pickR, rr, PAL, prm, R, shade, lightPool, type Wood, type FurBuild, mat } from "./kit";
import { regFur, mug } from "./furniture_a";

/** base cabinet run: doors + drawers, plinth, worktop; length along x, front +z, depth 0.6, worktop at 0.9 */
export const cabinetRun = (g: THREE.Object3D, r: () => number, L: number, frontHex: string, top: THREE.Material, opts: { sink?: number; drawersAt?: number[] } = {}) => {
  const D = 0.6, H = 0.88, fm = C(frontHex, "enamel"), carc = C(shade(frontHex, -1), "enamel"), knob = mat("mat_metal_brass");
  bx(g, L, 0.1, D - 0.06, C("#3e3a3c", "matte"), 0, 0, -0.03, 0.004);
  bx(g, L, H - 0.1, D - 0.02, carc, 0, 0.1, -0.01, 0.006);
  const n = Math.max(1, Math.round(L / 0.5)), uw = L / n;
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + uw / 2 + i * uw, drawers = opts.drawersAt?.includes(i);
    if (drawers) for (let k = 0; k < 3; k++) { const dh = (H - 0.14) / 3; bx(g, uw - 0.02, dh - 0.015, 0.022, fm, x, 0.11 + k * dh, D / 2 - 0.01, 0.006); bx(g, 0.12, 0.014, 0.02, knob, x, 0.11 + k * dh + dh * 0.6, D / 2 + 0.015, 0.004); }
    else {
      bx(g, uw - 0.02, 0.14, 0.022, fm, x, H - 0.17, D / 2 - 0.01, 0.006); bx(g, 0.1, 0.014, 0.02, knob, x, H - 0.11, D / 2 + 0.015, 0.004);
      bx(g, uw - 0.02, H - 0.33, 0.022, fm, x, 0.12, D / 2 - 0.01, 0.006);
      bx(g, uw - 0.12, H - 0.47, 0.01, C(shade(frontHex, 1), "enamel"), x, 0.19, D / 2 + 0.006, 0.004); // inset panel
      sph(g, 0.014, knob, x + (i % 2 ? -1 : 1) * (uw / 2 - 0.06), H - 0.3, D / 2 + 0.02, [1, 1, 1], 8, 6);
    }
  }
  bx(g, L + 0.02, 0.035, D + 0.02, top, 0, H, 0.0, 0.008);
  if (opts.sink !== undefined) {
    const sx = opts.sink, steel = mat("mat_metal_brushed");
    for (const [w, d, x, z] of [[0.56, 0.06, sx, -0.17], [0.56, 0.06, sx, 0.19], [0.06, 0.42, sx - 0.25, 0.01], [0.06, 0.42, sx + 0.25, 0.01]] as const) bx(g, w, 0.012, d, steel, x, H + 0.035, z, 0.003);
    bx(g, 0.44, 0.012, 0.3, C("#5a6066", "metal"), sx, H - 0.12, 0.01, 0); // basin floor (sunken look)
    for (const s of [-1, 1]) bx(g, 0.01, 0.16, 0.3, steel, sx + s * 0.22, H - 0.12, 0.01, 0); for (const s of [-1, 1]) bx(g, 0.44, 0.16, 0.01, steel, sx, H - 0.12, 0.01 + s * 0.15, 0);
    pipe(g, [[sx, H + 0.035, -0.24], [sx, H + 0.3, -0.24], [sx, H + 0.34, -0.15], [sx, H + 0.24, -0.06]], 0.014, steel, 8);
    for (const s of [-1, 1]) lt(g, [[0.0001, 0], [0.025, 0], [0.02, 0.04], [0.035, 0.05], [0.0001, 0.06]], steel, sx + s * 0.12, H + 0.035, -0.24, 10);
  }
  return { D, H };
};

// ======================= 23. kitchen counter =======================
const kitchenCounter: FurBuild = (ctx) => {
  const r = R(ctx, "kc"), g = grp("kitchen_counter"), L = prm(ctx, "length", 2.0), front = prm(ctx, "color", pickR(r, ["#6f8f7a", "#5d7896", "#c9b48a", "#a8604c", "#e6dfcf"]));
  const top = pickR(r, [mat("mat_wood_oak_planks"), C("#d8d0c0", "ceramic"), mat("mat_marble_white")]);
  const { H } = cabinetRun(g, r, L, front, top, { sink: prm(ctx, "sink", true) ? -L / 2 + 0.5 : undefined, drawersAt: [Math.round(L / 0.5) - 1] });
  // backsplash + upper shelf with jars
  bx(g, L, 0.5, 0.02, mat("mat_tile_subway"), 0, H + 0.035, -0.29, 0);
  bx(g, L * 0.7, 0.03, 0.22, wood("oak"), L * 0.15, H + 0.6, -0.19, 0.006);
  for (let i = 0; i < 5; i++) { const x = L * 0.15 - L * 0.3 + 0.12 + i * (L * 0.6 / 5); lt(g, [[0.0001, 0], [0.045, 0], [0.05, 0.12], [0.035, 0.14], [0.04, 0.16], [0.0001, 0.16]], C(pickR(r, ["#e8dcc0", "#c9d8d0", "#d8a86a", "#b8c4a0"]), "ceramic"), x, H + 0.63, -0.19, 12); cy(g, 0.043, 0.043, 0.02, C(pickR(r, ["#b8363a", "#3f78b3", "#e0b040"]), "enamel"), x, H + 0.79, -0.19, 12); }
  // counter clutter: bread board, kettle or fruit bowl, dish rack
  bx(g, 0.36, 0.025, 0.24, mat("mat_wood_walnut"), L / 2 - 0.4, H + 0.035, 0.02, 0.008, [0, rr(r, -0.2, 0.2), 0]);
  if (r() < 0.6) { lt(g, [[0.0001, 0], [0.1, 0], [0.11, 0.08], [0.09, 0.16], [0.03, 0.2], [0.0001, 0.2]], C(pickR(r, ["#b8363a", "#3f78b3", "#e0b040"]), "enamel"), L / 2 - 0.85, H + 0.035, -0.1, 16); pipe(g, [[L / 2 - 0.75, H + 0.15, -0.1], [L / 2 - 0.7, H + 0.2, -0.1], [L / 2 - 0.78, H + 0.26, -0.1]], 0.012, C("#2e2a2c", "plastic"), 6); }
  else { lt(g, [[0.0001, 0], [0.06, 0], [0.15, 0.08], [0.16, 0.09], [0.0001, 0.02]], C("#e8dcc0", "ceramic"), L / 2 - 0.85, H + 0.035, -0.05, 16); for (let i = 0; i < 4; i++) sph(g, 0.045, C(pickR(r, ["#c9573f", "#e0b040", "#7aa04a"]), "plastic"), L / 2 - 0.85 + rr(r, -0.06, 0.06), H + 0.13, -0.05 + rr(r, -0.06, 0.06)); }
  mug(g, r, -L / 2 + 1.0, H + 0.035, 0.1);
  return g;
};
regFur("fur_kitchen_counter", "Kitchen counter: base cabinets, drawers, sink + tap, tiled splashback, shelf with jars", ["kitchen", "counter", "cabinet", "sink", "home", "diner"], [2.02, 1.68, 0.62],
  ["mat_wood_oak_planks", "mat_wood_walnut", "mat_marble_white", "mat_tile_subway", "mat_metal_brushed", "mat_metal_brass"],
  [A.place("worktop", 0.4, 0.915, 0.05, 1.2, 0.5), A.use("sink", -0.5, 0, 0.65, [0, 0, -1], "sink"), A.stand("cook", 0.3, 0.65, [0, 0, -1])], kitchenCounter,
  { periods: ["early20c", "midcentury", "modern"], notes: "params length, color, sink" });

// ======================= 24. stove / range =======================
const stove: FurBuild = (ctx) => {
  const r = R(ctx, "stove"), g = grp("stove"), hex = prm(ctx, "color", pickR(r, ["#ece6d8", "#b8363a", "#5d7896", "#c9b48a"])), body = C(hex, "enamel"), chrome = mat("mat_metal_brushed"), black = C("#2e2a2c", "enamel");
  const W = 0.76, D = 0.64, H = 0.9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.025, 0.02, 0.08, chrome, sx * (W / 2 - 0.06), 0, sz * (D / 2 - 0.06), 8);
  bx(g, W, H - 0.08, D, body, 0, 0.08, 0, 0.03);
  bx(g, W - 0.02, 0.02, D - 0.02, black, 0, H, 0, 0.006);
  for (const [x, z] of [[-0.18, -0.13], [0.18, -0.13], [-0.18, 0.15], [0.18, 0.15]] as const) { lt(g, [[0.0001, 0], [0.1, 0], [0.1, 0.012], [0.0001, 0.012]], black, x, H + 0.02, z, 16); for (let k = 0; k < 4; k++) bx(g, 0.2, 0.012, 0.012, C("#4a4648", "metal"), x, H + 0.032, z, 0, [0, (k * Math.PI) / 4, 0]); }
  bx(g, W, 0.24, 0.05, body, 0, H, -D / 2 + 0.025, 0.012); // backguard
  for (let i = 0; i < 4; i++) cy(g, 0.022, 0.025, 0.03, black, -0.24 + i * 0.16, H - 0.08, D / 2 + 0.0, 12, [Math.PI / 2, 0, 0]);
  bx(g, W - 0.1, 0.48, 0.03, body, 0, 0.18, D / 2 + 0.0, 0.015); // oven door
  bx(g, W - 0.34, 0.2, 0.012, C("#3e3a40", "glass"), 0, 0.34, D / 2 + 0.018, 0.004);
  bar(g, [-0.28, 0.62, D / 2 + 0.06], [0.28, 0.62, D / 2 + 0.06], 0.014, chrome);
  for (const s of [-1, 1]) bar(g, [s * 0.27, 0.62, D / 2 + 0.06], [s * 0.27, 0.62, D / 2 + 0.015], 0.01, chrome);
  // a pot or kettle on a burner
  if (r() < 0.7) { lt(g, [[0.0001, 0], [0.13, 0], [0.13, 0.14], [0.135, 0.15], [0.0001, 0.15]], C(pickR(r, ["#c9573f", "#3f78b3", "#8a9090"]), "enamel"), -0.18, H + 0.035, 0.15, 18); bar(g, [-0.31, H + 0.14, 0.15], [-0.5, H + 0.14, 0.2], 0.01, C("#2e2a2c", "plastic")); }
  return g;
};
regFur("fur_stove", "Enamel kitchen range (four burners, oven window, knobs, backguard)", ["kitchen", "stove", "range", "oven", "appliance", "diner"], [0.76, 1.14, 0.75],
  ["mat_metal_brushed"], [A.use("cook", 0, 0.92, 0.75, [0, 0, -1], "cook"), A.open("oven", 0, 0.5, 0.7, [0, 0, -1], "oven_door")], stove, { periods: ["midcentury", "modern"] });

// ======================= 25. refrigerator =======================
const fridge: FurBuild = (ctx) => {
  const r = R(ctx, "fridge"), g = grp("refrigerator"), hex = prm(ctx, "color", pickR(r, ["#ece6d8", "#a9c4c0", "#e0c88a", "#d8a0a0"])), body = C(hex, "enamel"), chrome = mat("mat_metal_brushed");
  const W = 0.74, D = 0.7, H = 1.72;
  bx(g, W, 0.08, D - 0.04, C("#3e3a3c", "matte"), 0, 0, -0.02, 0.004);
  bx(g, W, H - 0.15, D, body, 0, 0.08, 0, 0.06); lt(g, [[W / 2 - 0.06, 0], [W / 2, 0.04], [0.0001, 0.07]], body, 0, H - 0.07, 0, 4, [0, Math.PI / 4, 0]); // rounded crown suggestion
  bx(g, W - 0.04, 0.012, 0.02, C(shade(hex, -2), "enamel"), 0, 1.18, D / 2, 0); // door split
  for (const [y0, y1] of [[0.12, 1.16], [1.2, H - 0.1]]) { bar(g, [W / 2 - 0.08, y0 + 0.1, D / 2 + 0.05], [W / 2 - 0.08, y1 - 0.1, D / 2 + 0.05], 0.016, chrome); for (const y of [y0 + 0.1, y1 - 0.1]) bar(g, [W / 2 - 0.08, y, D / 2 + 0.05], [W / 2 - 0.08, y, D / 2], 0.012, chrome); }
  bx(g, 0.22, 0.05, 0.012, chrome, 0, 1.08, D / 2 + 0.004, 0.004); // badge
  // fridge magnets + a drawing
  for (let i = 0; i < 5; i++) bx(g, 0.04, 0.04, 0.012, C(pickR(r, PAL.poster), "plastic"), rr(r, -0.25, 0.15), rr(r, 0.6, 1.55), D / 2 + 0.004, 0.006);
  bx(g, 0.2, 0.26, 0.004, mat("mat_paper_old"), -0.1, 1.28, D / 2 + 0.006, 0, [0, 0, rr(r, -0.1, 0.1)]);
  for (let i = 0; i < 3; i++) bx(g, 0.03, 0.03, 0.003, C(pickR(r, PAL.poster), "matte"), -0.15 + i * 0.05, 1.35 + i * 0.03, D / 2 + 0.009, 0);
  if (r() < 0.6) bx(g, 0.3, 0.2, 0.25, C(pickR(r, ["#c9a46a", "#8a6a4a"]), "matte"), rr(r, -0.15, 0.15), H, 0, 0.01); // box on top
  return g;
};
regFur("fur_refrigerator", "Rounded refrigerator (two doors, chrome handles, magnets and a drawing)", ["kitchen", "fridge", "refrigerator", "appliance", "home"], [0.74, 1.92, 0.75],
  ["mat_metal_brushed", "mat_paper_old"], [A.open("door", 0, 1.0, 0.85, [0, 0, -1], "fridge_door")], fridge, { periods: ["midcentury", "modern"] });

// ======================= 26. workbench with vice =======================
const workbench: FurBuild = (ctx) => {
  const r = R(ctx, "wb"), g = grp("workbench"), L = prm(ctx, "length", 2.0), D = 0.75, H = 0.88, w = wood("oak"), dark = mat("mat_wood_walnut"), steel = C("#4f6a5a", "enamel");
  bx(g, L, 0.07, D, w, 0, H - 0.07, 0, 0.01);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.09, H - 0.07, 0.09, dark, sx * (L / 2 - 0.1), 0, sz * (D / 2 - 0.08), 0.008, undefined, true);
  for (const sx of [-1, 1]) { bx(g, 0.05, 0.08, D - 0.1, dark, sx * (L / 2 - 0.1), 0.15, 0, 0.006); }
  bx(g, L - 0.12, 0.025, D - 0.12, mat("mat_wood_pine_boards"), 0, 0.2, 0, 0.004); // lower shelf
  bx(g, L - 0.1, 0.12, 0.03, dark, 0, H - 0.19, D / 2 - 0.06, 0.006); // apron
  // engineer's vice at the front-right corner
  const vx = L / 2 - 0.3, vz = D / 2 - 0.05;
  bx(g, 0.16, 0.06, 0.2, steel, vx, H, vz - 0.08, 0.01); bx(g, 0.18, 0.1, 0.06, steel, vx, H + 0.06, vz - 0.16, 0.01); bx(g, 0.18, 0.1, 0.06, steel, vx, H + 0.06, vz + 0.02, 0.01);
  bar(g, [vx, H + 0.08, vz + 0.05], [vx, H + 0.08, vz + 0.22], 0.012, C("#9a9a9a", "metal")); bar(g, [vx - 0.1, H + 0.08, vz + 0.22], [vx + 0.1, H + 0.08, vz + 0.22], 0.008, C("#9a9a9a", "metal"));
  if (prm(ctx, "pegboard", true)) {
  // pegboard back with tools
  bx(g, L - 0.1, 0.9, 0.025, C("#c9a46a", "matte"), 0, H, -D / 2 + 0.01, 0.004);
  for (const s of [-1, 1]) bx(g, 0.05, 0.95, 0.05, dark, s * (L / 2 - 0.08), H, -D / 2 + 0.02, 0.006, undefined, true);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) cy(g, 0.006, 0.006, 0.004, C("#6a5030", "matte"), -L / 2 + 0.2 + i * ((L - 0.4) / 8), H + 0.12 + j * 0.17, -D / 2 + 0.024, 6, [Math.PI / 2, 0, 0]);
  const tools = [
    () => { const t = grp("hammer"); bx(t, 0.025, 0.3, 0.02, mat("mat_wood_walnut"), 0, -0.3, 0, 0.004); bx(t, 0.11, 0.035, 0.035, C("#5a5f66", "metal"), 0, -0.02, 0, 0.006); return t; },
    () => { const t = grp("saw"); bx(t, 0.34, 0.12, 0.004, mat("mat_metal_brushed"), 0, -0.14, 0, 0); bx(t, 0.08, 0.1, 0.025, C("#a8543a", "plastic"), -0.2, -0.13, 0, 0.01); return t; },
    () => { const t = grp("wrench"); bx(t, 0.025, 0.22, 0.01, C("#9a9a9a", "metal"), 0, -0.22, 0, 0.003); bx(t, 0.05, 0.04, 0.01, C("#9a9a9a", "metal"), 0, -0.02, 0, 0.005); return t; },
    () => { const t = grp("screwdriver"); cy(t, 0.015, 0.015, 0.1, C(pickR(r, ["#b8363a", "#e0b040", "#3f78b3"]), "plastic"), 0, -0.1, 0, 8); cy(t, 0.004, 0.004, 0.12, C("#9a9a9a", "metal"), 0, -0.22, 0, 6); return t; },
    () => { const t = grp("square"); bx(t, 0.03, 0.25, 0.006, C("#9a9a9a", "metal"), 0, -0.25, 0, 0); bx(t, 0.15, 0.03, 0.012, mat("mat_wood_walnut"), 0.06, -0.03, 0, 0.003); return t; },
    () => { const t = grp("coil"); lt(t, [[0.06, 0], [0.08, 0.02], [0.06, 0.04]], C("#c9573f", "rubber"), 0, -0.12, 0, 12, [Math.PI / 2, 0, 0]); return t; },
  ];
  let x = -L / 2 + 0.25;
  while (x < L / 2 - 0.25) { const t = pickR(r, tools)(); t.position.set(x, H + 0.82 - rr(r, 0, 0.12), -D / 2 + 0.035); t.rotation.z = rr(r, -0.06, 0.06); g.add(t); x += rr(r, 0.2, 0.32); }
  }
  // on the bench: a toolbox, offcuts, a jam jar of screws, shavings
  bx(g, 0.42, 0.18, 0.2, C(pickR(r, ["#b8363a", "#3f78b3", "#4f6a5a"]), "enamel"), -L / 2 + 0.45, H, 0.05, 0.015); bar(g, [-L / 2 + 0.3, H + 0.24, 0.05], [-L / 2 + 0.6, H + 0.24, 0.05], 0.012, C("#2e2a2c", "plastic"));
  for (let i = 0; i < 3; i++) bx(g, rr(r, 0.2, 0.5), 0.03, rr(r, 0.06, 0.12), mat("mat_wood_pine_boards"), rr(r, -0.3, 0.2), H + i * 0.03, rr(r, 0.0, 0.2), 0.004, [0, rr(r, -0.5, 0.5), 0]);
  lt(g, [[0.0001, 0], [0.04, 0], [0.045, 0.1], [0.035, 0.11], [0.0001, 0.11]], C("#c9d8d0", "glass"), 0.2, H, -0.15, 10);
  for (let i = 0; i < 4; i++) bx(g, rr(r, 0.2, 0.4), 0.04, rr(r, 0.1, 0.2), C(pickR(r, ["#c9a46a", "#8a6a4a"]), "matte"), rr(r, -0.6, 0.6), 0.225, rr(r, -0.2, 0.2), 0.008, [0, rr(r, -0.4, 0.4), 0]);
  return g;
};
regFur("fur_workbench", "Workbench with vice, pegboard of tools, toolbox and offcuts", ["workshop", "workbench", "bench", "tools", "industrial", "garage"], [2.0, 1.83, 0.86],
  ["mat_wood_oak_planks", "mat_wood_walnut", "mat_wood_pine_boards", "mat_metal_brushed"],
  [A.place("top", -0.1, 0.88, 0.1, 1.6, 0.5), A.use("vice", 0.7, 0.95, 0.75, [0, 0, -1], "vice"), A.stand("worker", 0, 0.7, [0, 0, -1])], workbench,
  { settings: ["interior", "industrial", "rural"], periods: ["industrial", "early20c", "midcentury", "modern"], notes: "params length" });

// ======================= 27. floor lamp =======================
const floorLamp: FurBuild = (ctx) => {
  const r = R(ctx, "flamp"), g = grp("floor_lamp"), brass = mat("mat_metal_brass"), shadeHex = prm(ctx, "shade", pickR(r, ["#e8d4a8", "#d8b890", "#c9d8c0", "#e0c0a0"])), on = prm(ctx, "on", true);
  lt(g, [[0.0001, 0], [0.16, 0], [0.16, 0.02], [0.1, 0.05], [0.03, 0.06], [0.0001, 0.06]], brass, 0, 0, 0, 20);
  cy(g, 0.013, 0.013, 1.42, brass, 0, 0.05, 0, 8);
  lt(g, [[0.0001, 0], [0.03, 0], [0.025, 0.04], [0.0001, 0.05]], brass, 0, 0.75, 0, 10);
  const sm = on ? C(shadeHex, "emissive") : C(shadeHex, "fabric");
  const prof: [number, number][] = [[0.24, 0], [0.245, 0.01], [0.16, 0.3], [0.155, 0.305]];
  const s = lt(g, prof, sm, 0, 1.3, 0, 24); (s.material as THREE.Material).side = THREE.DoubleSide;
  lt(g, [[0.236, 0], [0.24, 0.012], [0.236, 0.02]], C(shade(shadeHex, -3), "fabric"), 0, 1.3, 0, 24);
  if (on) { sph(g, 0.05, glow("#ffe0a8", 3.0), 0, 1.4, 0); lightPool(g, [0, 0.004, 0], [0, 1, 0], 1.4, 1.4, "#ffc070", 0.22); }
  bar(g, [0.02, 1.36, 0.02], [0.03, 1.15, 0.04], 0.002, C("#2e2a2c", "matte"), 4);
  return g;
};
regFur("fur_floor_lamp", "Floor lamp (brass stem, fabric shade, lit bulb + floor light pool)", ["lamp", "light", "living", "library", "bedroom", "practical"], [1.4, 1.61, 1.4],
  ["mat_metal_brass"], [A.use("switch", 0.05, 1.15, 0.3, [0, 0, -1], "pull_cord")], floorLamp, { periods: ["early20c", "midcentury", "modern"], notes: "params on (default true), shade colour; on = emissive shade + additive floor pool (NOINK)" });

// ======================= 28. desk lamp =======================
const deskLamp: FurBuild = (ctx) => {
  const r = R(ctx, "dlamp"), g = grp("desk_lamp"), kind = prm(ctx, "kind", r() < 0.5 ? "banker" : "arm"), on = prm(ctx, "on", true);
  if (kind === "banker") {
    const brass = mat("mat_metal_brass");
    lt(g, [[0.0001, 0], [0.1, 0], [0.1, 0.015], [0.06, 0.03], [0.0001, 0.03]], brass, 0, 0, 0, 16);
    cy(g, 0.01, 0.01, 0.3, brass, 0, 0.03, -0.03, 8);
    const sh = grp("shade"); sh.position.set(0, 0.33, 0.02); g.add(sh);
    const half: [number, number][] = [[0.0001, 0.0], [0.09, 0.01], [0.13, 0.06]];
    const s = lt(sh, half, C("#2f6a4a", "enamel"), 0, 0, 0, 16, [Math.PI / 2, 0, 0]); s.scale.set(1.5, 1, 0.55); (s.material as THREE.Material).side = THREE.DoubleSide;
    if (on) { bx(sh, 0.3, 0.01, 0.06, glow("#ffe6b0", 2.4), 0, -0.05, -0.0, 0); lightPool(g, [0, 0.003, 0.18], [0, 1, 0], 0.7, 0.45, "#ffd890", 0.3); }
  } else {
    const col = C(pickR(r, ["#b8363a", "#3f78b3", "#2e2a2c", "#e0b040", "#4f8a6a"]), "enamel");
    cy(g, 0.09, 0.1, 0.03, col, 0, 0, 0, 16);
    bar(g, [0, 0.03, 0], [0.04, 0.3, -0.06], 0.011, col); sph(g, 0.02, col, 0.04, 0.3, -0.06);
    bar(g, [0.04, 0.3, -0.06], [0.05, 0.42, 0.14], 0.011, col);
    const sh = grp("shade"); sh.position.set(0.05, 0.42, 0.14); sh.rotation.x = 0.9; g.add(sh);
    const s = lt(sh, [[0.02, 0.06], [0.04, 0.04], [0.09, -0.04], [0.095, -0.05]], col, 0, 0, 0, 16); (s.material as THREE.Material).side = THREE.DoubleSide;
    if (on) { sph(sh, 0.035, glow("#ffe6b0", 3.0), 0, -0.02, 0); lightPool(g, [0.05, 0.003, 0.28], [0, 1, 0], 0.55, 0.55, "#ffd890", 0.32); }
  }
  return g;
};
regFur("fur_desk_lamp", "Desk lamp (green banker's lamp or anglepoise), lit with a desk light pool", ["lamp", "light", "desk", "office", "library", "practical"], [0.55, 0.48, 0.6],
  ["mat_metal_brass"], [A.grip("lamp", 0, 0.2, 0)], deskLamp, { periods: ["early20c", "midcentury", "modern"], notes: "params kind banker|arm, on. Base on y = 0: place it on a table top (pos.y = table height)" });

// ======================= 29. drill press (workshop machine) =======================
const drillPress: FurBuild = (ctx) => {
  const r = R(ctx, "drill"), g = grp("drill_press"), hex = prm(ctx, "color", pickR(r, ["#4f6a5a", "#5a6a7a", "#7a6a4a"])), body = C(hex, "enamel"), steel = C("#9a9ea2", "metal"), dark = C("#2e2a2c", "enamel");
  bx(g, 0.5, 0.08, 0.6, body, 0, 0, 0, 0.02);
  cy(g, 0.045, 0.045, 1.6, steel, 0, 0.08, -0.18, 14);
  bx(g, 0.34, 0.04, 0.34, body, 0, 0.75, 0.04, 0.012); cy(g, 0.07, 0.07, 0.12, body, 0, 0.7, -0.18, 14); // table + collar
  bx(g, 0.3, 0.32, 0.5, body, 0, 1.38, -0.08, 0.05); // head
  bx(g, 0.34, 0.2, 0.34, body, 0, 1.7, -0.2, 0.06); // motor housing
  cy(g, 0.04, 0.04, 0.2, steel, 0, 1.2, 0.07, 12); cy(g, 0.008, 0.004, 0.12, C("#c9c9c9", "metal"), 0, 1.08, 0.07, 8); // quill + bit
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; bar(g, [0.16, 1.48, -0.05], [0.16, 1.48 + Math.cos(a) * 0.18, -0.05 + Math.sin(a) * 0.18], 0.01, steel, 6); sph(g, 0.025, dark, 0.16, 1.48 + Math.cos(a) * 0.18, -0.05 + Math.sin(a) * 0.18, [1, 1, 1], 8, 6); }
  bx(g, 0.06, 0.08, 0.02, C("#d6453c", "plastic"), -0.15, 1.5, 0.17, 0.008); // stop button
  bx(g, 0.2, 0.04, 0.12, mat("mat_wood_pine_boards"), 0.02, 0.79, 0.06, 0.004, [0, 0.4, 0]);
  return g;
};
regFur("fur_drill_press", "Floor-standing drill press (workshop machine)", ["workshop", "machine", "tool", "industrial", "drill"], [0.5, 1.9, 0.6],
  ["mat_wood_pine_boards"], [A.use("operate", 0, 1.0, 0.7, [0, 0, -1], "operate"), A.stand("operator", 0, 0.75, [0, 0, -1])], drillPress, { settings: ["interior", "industrial"], periods: ["industrial", "early20c", "midcentury", "modern"] });

// ======================= 30. diner counter =======================
const dinerCounter: FurBuild = (ctx) => {
  const r = R(ctx, "dcounter"), g = grp("diner_counter"), L = prm(ctx, "length", 3.6), vh = prm(ctx, "color", pickR(r, ["#b8363a", "#2f6a8a", "#e0a03a"]));
  const chrome = mat("mat_metal_brushed"), front = C(vh, "enamel"), top = C(pickR(r, ["#e9e2cf", "#d8e0d8"]), "plastic"), H = 1.0, D = 0.62;
  bx(g, L, 0.1, D - 0.1, C("#2e2a2c", "matte"), 0, 0, -0.05, 0.004);
  bx(g, L, H - 0.14, D - 0.04, front, 0, 0.1, -0.02, 0.01);
  for (let i = 0; i < Math.round(L / 0.6); i++) bx(g, 0.02, H - 0.3, 0.012, chrome, -L / 2 + 0.3 + i * 0.6, 0.2, D / 2 - 0.02, 0.003); // chrome fluting
  bx(g, L, 0.03, 0.02, chrome, 0, 0.92, D / 2 - 0.02, 0.004); bx(g, L, 0.03, 0.02, chrome, 0, 0.12, D / 2 - 0.02, 0.004);
  bx(g, L + 0.06, 0.04, D + 0.1, top, 0, H - 0.04, 0.03, 0.012); bx(g, L + 0.07, 0.035, D + 0.11, chrome, 0, H - 0.075, 0.03, 0.006);
  // counter dressing: cake stand with dome, napkin dispensers, sugar pourers, coffee cups, register
  const y = H;
  lt(g, [[0.0001, 0], [0.08, 0], [0.03, 0.02], [0.03, 0.12], [0.16, 0.13], [0.16, 0.14], [0.0001, 0.14]], C("#e8eef0", "glass"), -L / 2 + 0.5, y, 0, 18);
  lt(g, [[0.12, 0], [0.12, 0.07], [0.0001, 0.075]], C("#d9a052", "matte"), -L / 2 + 0.5, y + 0.14, 0, 16);
  lt(g, [[0.15, 0], [0.15, 0.14], [0.11, 0.2], [0.03, 0.22], [0.0001, 0.24]], C("#d8eef0", "glass"), -L / 2 + 0.5, y + 0.14, 0, 18);
  for (let i = 0; i < Math.floor(L / 1.2); i++) { const x = -L / 2 + 1.2 + i * 1.2; bx(g, 0.1, 0.1, 0.06, chrome, x, y, 0.05, 0.01); lt(g, [[0.0001, 0], [0.03, 0], [0.03, 0.08], [0.012, 0.11], [0.0001, 0.12]], C("#e8eef0", "glass"), x + 0.12, y, 0.05, 10); }
  for (let i = 0; i < 3; i++) { const x = rr(r, -L / 2 + 0.9, L / 2 - 0.9); lt(g, [[0.0001, 0], [0.075, 0], [0.085, 0.01], [0.0001, 0.008]], C("#ece6d8", "ceramic"), x, y, 0.2, 14); mug(g, r, x, y + 0.008, 0.2); }
  const reg = grp("register"); reg.position.set(L / 2 - 0.35, y, -0.05); g.add(reg);
  bx(reg, 0.36, 0.14, 0.34, C("#b8a06a", "metal"), 0, 0, 0, 0.02); bx(reg, 0.32, 0.12, 0.18, C("#8a7a5a", "metal"), 0, 0.14, -0.06, 0.02, [-0.4, 0, 0]);
  for (let i = 0; i < 9; i++) cy(reg, 0.012, 0.012, 0.02, C("#ece6d8", "ceramic"), -0.08 + (i % 3) * 0.08, 0.14, 0.04 + Math.floor(i / 3) * 0.04, 8);
  return g;
};
regFur("fur_diner_counter", "Diner counter (fluted chrome front, cake stand, dispensers, register)", ["diner", "counter", "restaurant", "bar", "chrome"], [3.66, 1.38, 0.73],
  ["mat_metal_brushed"], [A.place("top", 0, 1.0, 0.03, 3.4, 0.6), A.stand("server", 0, -0.75, [0, 0, 1]), A.use("register", 1.45, 1.0, -0.7, [0, 0, 1], "register")], dinerCounter,
  { periods: ["midcentury", "modern"], settings: ["interior", "urban"], notes: "customers sit on +z (stools at z = +0.75), server works on -z; params length, color" });
void wood; void PAL; type _W = Wood;
