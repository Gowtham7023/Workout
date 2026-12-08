// Food and outdoor props: market fruit crate, bread basket, diner plate, mug set on a tray; picnic table, farm gate,
// campfire, firewood stack, canvas ridge tent, park fountain.
import * as THREE from "three";
import { Kit, def, C, PAL, mat, post, bbox, cyl, lathe, tube, extrude, blobGeo, taper, torus, hoop, rod, beam, slatFlat, slatEdge, slatUp, cylX, cylZ, sphere, nails, along, sitA, useA, grip, placeA, PI, TAU } from "./kit";
import { crate } from "./historical";
import { colorMat } from "../materials/library";
import type { Anchor, V3 } from "../core/types";

const FRUIT: Record<string, { cols: string[]; r: number; sq: V3 }> = {
  apples: { cols: ["#b4483a", "#c25a3e", "#9a3a32", "#b8803a"], r: 0.042, sq: [1, 0.9, 1] },
  oranges: { cols: ["#d68a3a", "#e09a42", "#c97a32"], r: 0.045, sq: [1, 0.95, 1] },
  pears: { cols: ["#b7b04a", "#a8a84e", "#c2a84a"], r: 0.04, sq: [0.9, 1.25, 0.9] },
  lemons: { cols: ["#d9c24e", "#cdb84a"], r: 0.036, sq: [1.25, 0.9, 0.9] },
};
/** heap of fruit inside a w x d area from y0, mounded in the middle */
const fruitHeap = (K: Kit, kind: string, w: number, d: number, y0: number, parent: THREE.Object3D) => {
  const F = FRUIT[kind], mats = F.cols.map((c) => C(c, "ceramic")), step = F.r * 1.9;
  const nx = Math.floor(w / step), nz = Math.floor(d / step), seg = K.fine ? 10 : 7;
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < nx - layer; i++) for (let j = 0; j < nz - layer; j++) {
    const x = -w / 2 + step * (i + 0.5 + layer * 0.5) + K.j(0.008), z = -d / 2 + step * (j + 0.5 + layer * 0.5) + K.j(0.008);
    if (layer > 0 && Math.hypot(x / w, z / d) > 0.42 - layer * 0.1) continue;
    const m = K.add(sphere(F.r, seg, Math.max(5, seg - 3)).scale(...F.sq), K.pick(mats), [x, y0 + F.r * 0.9 + layer * F.r * 1.55, z], [K.j(0.5), K.r() * TAU, K.j(0.5)], parent);
    if (!K.far && K.chance(0.4)) K.add(cyl(0.003, 0.004, 0.018, 4), C("#5a4030", "matte"), [0, F.r * F.sq[1] - 0.004, 0], undefined, m);
  }
};

def({
  id: "prop_fruit_crate", name: "Market crate heaped with fruit", tags: ["fruit", "food", "market", "grocer", "village", "carryable", "storytelling"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["urban", "rural", "coastal"], size: [0.58, 0.4, 0.42],
  materials: ["mat_wood_pine_boards", "mat_paper_old"],
  anchors: [grip("grip_l", [-0.29, 0.2, 0], [1, 0, 0], "two_hand", "z", { pair: "grip_r" }), grip("grip_r", [0.29, 0.2, 0], [-1, 0, 0], "two_hand", "z", { pair: "grip_l" })],
  notes: "params.fruit: apples | oranges | pears | lemons (default by seed)",
  build: (K) => {
    const kind = String(K.p("fruit", K.pick(Object.keys(FRUIT))));
    const c = crate(K, 0.55, 0.26, 0.4, mat("mat_wood_pine_boards"), false); K.g.add(c);
    fruitHeap(K, kind, 0.5, 0.36, 0.02 + 0.16, K.g);
    K.add(bbox(0.5, 0.17, 0.35, 0.01), C("#4a3a2a", "matte"), [0, 0.02, 0]);                                  // fill below the heap
    K.add(bbox(0.14, 0.09, 0.004, 0.002), mat("mat_paper_old"), [0.12, 0.11, 0.214], [0, 0, K.j(0.1)]);      // price tag
    K.add(bbox(0.06, 0.012, 0.003), C("#3a3a40", "matte"), [0.12, 0.12, 0.217]);
    return K.done();
  },
});

def({
  id: "prop_bread_basket", name: "Wicker basket with loaves and cloth", tags: ["bread", "food", "basket", "bakery", "market", "picnic", "carryable"],
  periods: ["medieval", "renaissance", "victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["any"], size: [0.5, 0.42, 0.36],
  materials: ["mat_fabric_red_plaid"],
  anchors: [grip("grip_handle", [0, 0.4, 0], [0, -1, 0], "hang", "x")],
  build: (K) => {
    const wick = C(K.pick(["#b08a52", "#a87a48", "#c09a62"]), "fabric"), wick2 = C("#8a6a3e", "fabric"), sg = K.seg(20);
    const body = lathe([[0.001, 0], [0.16, 0], [0.18, 0.02], [0.21, 0.15], [0.22, 0.17], [0.205, 0.17], [0.19, 0.03], [0.001, 0.03]], sg).scale(1, 1, 0.72);
    K.add(body, wick);
    if (!K.far) for (let i = 0; i < 6; i++) K.add(torus(0.165 + i * 0.0088, 0.006, 4, sg).scale(1, 1, 0.72), i % 2 ? wick2 : wick, [0, 0.025 + i * 0.024, 0]);
    K.add(torus(0.215, 0.012, 5, sg).scale(1, 1, 0.72), wick2, [0, 0.17, 0]);
    K.add(tube([[-0.2, 0.17, 0], [-0.16, 0.33, 0], [0, 0.4, 0], [0.16, 0.33, 0], [0.2, 0.17, 0]], 0.012, 6), wick2);
    K.add(blobGeo(0.16, 2, 0.3, K.r, [1.2, 0.22, 0.8]), mat("mat_fabric_red_plaid"), [-0.03, 0.16, 0.02]);
    const crust = [C("#b8763a", "matte"), C("#a8682e", "matte"), C("#c98a4a", "matte")];
    for (let i = 0; i < 2; i++) { const l = K.add(blobGeo(0.07, 2, 0.12, K.r, [1.5, 0.75, 1]), K.pick(crust), [-0.06 + i * 0.12, 0.2, K.j(0.03)], [0, K.j(0.5), 0]); if (!K.far) for (let s = -1; s <= 1; s++) K.add(bbox(0.006, 0.006, 0.07), C("#e0c08a", "matte"), [s * 0.03, 0.05, 0], [0, 0.4, 0], l); }
    for (let i = 0; i < 2; i++) K.add(cyl(0.024, 0.026, 0.42, 10).translate(0, -0.21, 0).rotateZ(PI / 2 - 0.5 - i * 0.15), K.pick(crust), [0.04 + i * 0.04, 0.27, -0.03 + i * 0.05], [0, 0.3 - i * 0.6, 0]);
    return K.done();
  },
});

def({
  id: "prop_diner_plate", name: "Diner plate (burger & fries or eggs & bacon)", tags: ["food", "plate", "diner", "meal", "table_top", "storytelling"],
  periods: ["midcentury", "modern"], regions: ["north_america", "global"], settings: ["interior", "urban"], size: [0.3, 0.12, 0.3],
  materials: [],
  anchors: [grip("grip_rim", [0.14, 0.02, 0], [-1, 0, 0], "hold", "z")],
  notes: "params.meal: burger | breakfast (default by seed)",
  build: (K) => {
    const meal = String(K.p("meal", K.chance(0.5) ? "burger" : "breakfast"));
    K.add(lathe([[0.001, 0], [0.09, 0], [0.1, 0.008], [0.135, 0.016], [0.15, 0.024], [0.145, 0.026], [0.1, 0.014], [0.001, 0.012]], K.seg(28)), C("#ece6d8", "ceramic"));
    K.add(torus(0.14, 0.0025, 3, K.seg(28)), C(K.pick(["#3f6a8a", "#7a2f32", "#3f6a4a"]), "ceramic"), [0, 0.022, 0]);
    if (meal === "burger") {
      const b = new THREE.Group(); b.position.set(-0.035, 0.013, 0); K.g.add(b);
      K.add(lathe([[0.001, 0], [0.055, 0], [0.058, 0.012], [0.001, 0.016]], 14), C("#c98a4a", "matte"), [0, 0, 0], undefined, b);
      K.add(blobGeo(0.064, 1, 0.3, K.r, [1, 0.08, 1]), C("#6a9a3a", "leaf"), [0, 0.018, 0], undefined, b);
      K.add(cyl(0.058, 0.06, 0.018, 14), C("#5a3a28", "matte"), [0, 0.02, 0], undefined, b);
      K.add(bbox(0.09, 0.004, 0.09, 0.001), C("#e0b040", "matte"), [0, 0.038, 0], [0, 0.5, 0], b);
      K.add(cyl(0.05, 0.05, 0.006, 14), C("#b8463a", "matte"), [0.006, 0.042, 0], undefined, b);
      K.add(lathe([[0.058, 0], [0.058, 0.012], [0.045, 0.035], [0.02, 0.045], [0.001, 0.047]], 14), C("#c98a4a", "matte"), [0, 0.048, 0], undefined, b);
      if (!K.far) for (let i = 0; i < 8; i++) K.add(sphere(0.003, 4, 3), C("#efe6d0", "matte"), [Math.cos(i * 2.3) * 0.03, 0.09 - (i % 3) * 0.004, Math.sin(i * 2.3) * 0.03], undefined, b);
      for (let i = 0; i < 14; i++) K.add(bbox(0.012, 0.012, K.range(0.06, 0.09), 0.003), C(K.pick(["#d9a84a", "#e0b456", "#c9963e"]), "matte"), [0.07 + K.j(0.025), 0.014 + (i % 3) * 0.01, K.j(0.05)], [K.j(0.3), K.r() * PI, K.j(0.3)]);
      K.add(cyl(0.012, 0.012, 0.05, 8).rotateZ(PI / 2), C("#5a7a3a", "ceramic"), [0.03, 0.03, 0.08]);
    } else {
      for (const [x, z] of [[-0.04, 0.03], [0.03, -0.04]] as const) { K.add(blobGeo(0.045, 1, 0.25, K.r, [1, 0.08, 1]), C("#ece6d8", "ceramic"), [x, 0.014, z]); K.add(sphere(0.018, 10, 6, TAU, PI / 2), C("#e0a040", "ceramic"), [x, 0.016, z]); }
      for (let i = 0; i < 3; i++) K.add(extrude(along([-0.06, 0, 0], [0.06, 0, 0], 7).map(([x], k) => [x, Math.sin(k * 1.6 + i) * 0.006] as [number, number]).concat(along([0.06, 0, 0], [-0.06, 0, 0], 7).map(([x], k) => [x, Math.sin((6 - k) * 1.6 + i) * 0.006 + 0.004] as [number, number])), 0.022, 0).rotateX(-PI / 2).rotateY(0.3), C("#a8463a", "matte"), [0.045, 0.016 + i * 0.004, 0.045 - i * 0.025]);
      K.add(bbox(0.07, 0.012, 0.05, 0.004), C("#d9a060", "matte"), [-0.06, 0.013, -0.05], [0, 0.4, 0]);
    }
    return K.done();
  },
});

def({
  id: "prop_mug_set_tray", name: "Wooden tray with mugs and coffee pot", tags: ["mugs", "cups", "coffee", "tea", "kitchen", "diner", "table_top", "carryable"],
  periods: ["early20c", "midcentury", "modern"], regions: ["global"], settings: ["interior", "any"], size: [0.46, 0.24, 0.32],
  materials: ["mat_wood_walnut"],
  anchors: [grip("grip_l", [-0.22, 0.04, 0], [1, 0, 0], "two_hand", "z", { pair: "grip_r" }), grip("grip_r", [0.22, 0.04, 0], [-1, 0, 0], "two_hand", "z", { pair: "grip_l" })],
  build: (K) => {
    const wood = mat("mat_wood_walnut"), sg = K.seg(18);
    K.add(bbox(0.44, 0.012, 0.3, 0.004), wood);
    for (const s of [-1, 1]) { K.add(bbox(0.44, 0.03, 0.012, 0.004), wood, [0, 0.01, s * 0.145]); K.add(extrude([[-0.15, 0], [0.15, 0], [0.15, 0.03], [0.05, 0.06], [-0.05, 0.06], [-0.15, 0.03]], 0.012, 0.003).rotateY(PI / 2), wood, [s * 0.214, 0.01, 0]); }
    const cols = ["#ece6d8", "#3f6a8a", "#b8463a", "#c9a259", "#5a7a5a", "#e3d6bd"];
    const mug = (x: number, z: number, col: string, ry: number) => {
      const g = new THREE.Group(); g.position.set(x, 0.012, z); g.rotation.y = ry; K.g.add(g);
      K.add(lathe([[0.001, 0], [0.034, 0], [0.037, 0.006], [0.037, 0.085], [0.032, 0.085], [0.031, 0.012], [0.001, 0.012]], sg), C(col, "ceramic"), undefined, undefined, g);
      K.add(cyl(0.031, 0.031, 0.002, sg), C(K.pick(["#3a2418", "#5a3a22", "#c9a27a"]), "ceramic"), [0, 0.068, 0], undefined, g);
      K.add(torus(0.022, 0.006, 5, 12, PI * 1.25).rotateX(-PI / 2).rotateZ(-PI * 0.62), C(col, "ceramic"), [0.04, 0.044, 0], undefined, g);
    };
    mug(-0.13, 0.07, K.pick(cols), K.r() * TAU); mug(-0.05, -0.08, K.pick(cols), K.r() * TAU); mug(0.04, 0.08, K.pick(cols), K.r() * TAU);
    if (K.chance(0.5)) mug(-0.15, -0.06, K.pick(cols), K.r() * TAU);
    // enamel coffee pot
    const pot = C(K.pick(["#3f5a8a", "#b8463a", "#5a7a5a"]), "enamel");
    K.add(lathe([[0.001, 0], [0.06, 0], [0.065, 0.02], [0.058, 0.12], [0.04, 0.15], [0.042, 0.16], [0.001, 0.16]], sg), pot, [0.13, 0.012, -0.03]);
    K.add(sphere(0.012, 8, 6), C(PAL.dark, "enamel"), [0.13, 0.18, -0.03]);
    K.add(taper([[0.075, 0.07, -0.03], [0.045, 0.12, -0.03], [0.03, 0.17, -0.03]], 0.012, 0.006, 6).translate(0, 0, 0), pot);
    K.add(torus(0.035, 0.007, 5, 12, PI).rotateX(-PI / 2).rotateZ(-PI / 2), pot, [0.19, 0.1, -0.03]);
    return K.done();
  },
});

def({
  id: "prop_picnic_table", name: "Picnic table with attached benches", tags: ["picnic", "table", "park", "camp", "school", "seat"],
  periods: ["midcentury", "modern"], regions: ["global"], settings: ["rural", "suburban", "school", "wild"], size: [1.85, 0.76, 1.6],
  materials: ["mat_wood_pine_boards", "mat_wood_weathered"],
  anchors: [placeA("place_top", [0, 0.74, 0], 1.7, 0.7), sitA("sit_n1", [-0.45, 0.44, 0.62], [0, 0, -1]), sitA("sit_n2", [0.45, 0.44, 0.62], [0, 0, -1]), sitA("sit_s1", [-0.45, 0.44, -0.62], [0, 0, 1]), sitA("sit_s2", [0.45, 0.44, -0.62], [0, 0, 1])],
  build: (K) => {
    const wood = mat(K.pick(["mat_wood_pine_boards", "mat_wood_weathered"]));
    for (let i = 0; i < 5; i++) K.add(slatFlat(1.84, 0.135, 0.035, K.r), wood, [K.j(0.006), 0.722, -0.3 + i * 0.15], [0, K.j(0.004), 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) K.add(slatFlat(1.84, 0.13, 0.035, K.r), wood, [K.j(0.006), 0.425, s * (0.55 + i * 0.14)]);
    for (const x of [-0.65, 0.65]) {
      for (const s of [-1, 1]) K.add(beam([x, 0, s * 0.62], [x, 0.705, s * 0.08], 0.05, 0.1), wood);
      K.add(slatEdge(1.5, 0.1, 0.05, K.r).rotateY(PI / 2), wood, [x, 0.35, 0]);
      K.add(slatEdge(0.75, 0.08, 0.05, K.r).rotateY(PI / 2), wood, [x, 0.665, 0]);
      for (const s of [-1, 1]) K.add(beam([x + 0.06, 0.38, s * 0.02], [x * 0.2, 0.7, s * 0.02], 0.05, 0.04), wood);
      nails(K, [[x, 0.744, -0.3], [x, 0.744, 0], [x, 0.744, 0.3]], 0.006, C(PAL.iron, "metal"), "y");
    }
    return K.done();
  },
});

def({
  id: "prop_farm_gate", name: "Five-bar farm gate between posts (opens)", tags: ["gate", "fence", "farm", "rural", "boundary", "door", "animated"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["western_europe", "north_america"], settings: ["rural"], size: [2.6, 1.35, 0.25],
  materials: ["mat_wood_weathered", "mat_wood_oak_planks"],
  anchors: [{ id: "gate", kind: "door", pos: [0, 0, 0], dir: [0, 0, 1], data: { width: 2.1, swing: "out", hinge: "left", maxDeg: 95 } } as Anchor, useA("latch", [1.05, 0, 0.45], [0, 0, -1], "open_gate", { handY: 1.0 })],
  notes: "params.open (0..1) opens the gate; obj.userData.setOpen(k) at runtime; gate leaf is a separate kept mesh group pivoting at the hinge post",
  build: (K) => {
    const wood = mat("mat_wood_weathered"), leafW = 2.1, iron = C(PAL.iron, "metal");
    for (const x of [-1.15, 1.15]) { K.add(post(1.35, 0.16, 0.16, K.r), mat("mat_wood_oak_planks"), [x, 0, 0]); K.add(cyl(0.001, 0.12, 0.06, 4).rotateY(PI / 4), mat("mat_wood_oak_planks"), [x, 1.35, 0]); }
    const leaf = new THREE.Group(); leaf.name = "gate_leaf"; leaf.position.set(-1.06, 0.12, 0); leaf.userData.keep = true; K.g.add(leaf);
    K.add(slatUp(1.1, 0.1, 0.06, K.r), wood, [0.06, 0.55, 0], undefined, leaf);
    K.add(slatUp(1.0, 0.08, 0.05, K.r), wood, [leafW - 0.05, 0.5, 0], undefined, leaf);
    for (let i = 0; i < 5; i++) K.add(slatEdge(leafW - 0.06, 0.08, 0.04, K.r), wood, [leafW / 2, 0.08 + i * 0.22, 0.02], undefined, leaf);
    K.add(beam([0.1, 0.1, 0.05], [leafW - 0.1, 0.95, 0.05], 0.08, 0.035), wood, undefined, undefined, leaf);
    for (const y of [0.15, 0.9]) { K.add(bbox(0.35, 0.03, 0.012, 0.004), iron, [0.15, y, 0.045], undefined, leaf); K.add(cyl(0.015, 0.015, 0.08, 6), iron, [-0.02, y - 0.04, 0], undefined, leaf); }
    K.add(bbox(0.12, 0.03, 0.03, 0.006), iron, [leafW + 0.02, 0.9, 0.04], undefined, leaf);
    const setOpen = (k: number) => { leaf.rotation.y = -Math.max(0, Math.min(1, k)) * 95 * (PI / 180); };
    setOpen(Number(K.p("open", 0))); K.g.userData.setOpen = setOpen;
    return K.done();
  },
});

def({
  id: "prop_campfire", name: "Campfire with stone ring, logs and a log seat", tags: ["campfire", "fire", "camp", "wild", "night", "light", "animated", "storytelling"],
  periods: ["timeless"], regions: ["global"], settings: ["wild", "rural", "coastal", "mountain"], size: [1.55, 0.58, 1.55],
  materials: ["mat_stone_rubble", "mat_bark_oak", "mat_soil", "mat_wood_weathered"],
  anchors: [sitA("sit_log", [0, 0.36, -0.75], [0, 0, 1]), useA("warm_hands", [0, 0, 0.75], [0, 0, -1], "warm_hands", { handY: 0.6 })],
  notes: "flames flicker in userData.update(t) (scale only, deterministic)",
  build: (K) => {
    const stone = mat("mat_stone_rubble"), bark = mat("mat_bark_oak"), endg = C("#c9a87a", "matte");
    K.add(cyl(0.42, 0.45, 0.02, 16), mat("mat_soil"), [0, 0, 0]);
    const n = K.far ? 9 : 13;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + K.j(0.1); K.add(blobGeo(K.range(0.08, 0.11), 1, 0.3, K.r, [1.3, 0.75, 1], true), stone, [Math.sin(a) * 0.48, 0.04, Math.cos(a) * 0.48], [0, a, 0]); }
    K.add(blobGeo(0.2, 1, 0.5, K.r, [1.4, 0.2, 1.4], true), C("#3a3434", "matte"), [0, 0.02, 0]);                 // ash bed
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + K.r() * 0.5, b: V3 = [Math.sin(a) * 0.32, 0.03, Math.cos(a) * 0.32]; K.add(taper([b, [Math.sin(a) * 0.04, 0.4, Math.cos(a) * 0.04]], 0.04, 0.02, 7), bark); K.add(cyl(0.04, 0.04, 0.01, 7), C("#2e2626", "matte"), [b[0], 0.02, b[2]]); }
    // flames: nested emissive cones (outer orange, inner yellow) + embers; flicker by scale
    const fl = new THREE.Group(); fl.userData.keep = true; K.g.add(fl);
    const outer = C("#e8803a", "emissive"), inner = C("#f6d070", "emissive");
    const tongues: THREE.Object3D[] = [];
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, r = i === 0 ? 0 : 0.08; const t = K.add(lathe([[0.001, 0], [0.09, 0.05], [0.07, 0.18], [0.03, 0.32], [0.001, 0.42]], 9).scale(0.9, i === 0 ? 1.2 : 0.8, 0.9), outer, [Math.sin(a) * r, 0.05, Math.cos(a) * r], undefined, fl); t.castShadow = false; tongues.push(t); }
    const core = K.add(lathe([[0.001, 0], [0.06, 0.04], [0.04, 0.16], [0.001, 0.3]], 8), inner, [0, 0.06, 0], undefined, fl); core.castShadow = false; tongues.push(core);
    if (!K.far) for (let i = 0; i < 6; i++) K.add(sphere(0.02, 5, 4), C("#e06a32", "emissive"), [K.j(0.15), 0.03, K.j(0.15)]);
    const ph = K.r() * 10;
    K.g.userData.update = (t: number) => tongues.forEach((o, i) => { const k = 1 + 0.18 * Math.sin(t * (7 + i * 1.3) + ph + i * 2.1) + 0.08 * Math.sin(t * 13.7 + i); o.scale.set(o.scale.x, (i === 0 ? 1.2 : i === tongues.length - 1 ? 1 : 0.8) * k, o.scale.z); });
    // log seat (split log on two chocks)
    K.add(cylX(0.15, 0.16, 1.5, 10), bark, [0, 0.21, -0.75], [0.05, 0.1, 0]);
    for (const s of [-1, 1]) { K.add(cylX(0.152, 0.152, 0.01, 10), endg, [s * 0.75, 0.21, -0.75], [0.05, 0.1, 0]); K.add(bbox(0.14, 0.08, 0.3, 0.02), mat("mat_wood_weathered"), [s * 0.5, 0, -0.75]); }
    return K.done();
  },
});

def({
  id: "prop_firewood_stack", name: "Firewood stack between end posts", tags: ["firewood", "logs", "farm", "cabin", "rural", "winter"],
  periods: ["timeless"], regions: ["global"], settings: ["rural", "wild", "mountain"], size: [1.6, 1.1, 0.5],
  materials: ["mat_bark_oak", "mat_wood_weathered"],
  anchors: [grip("grip_log", [0.3, 1.0, 0.1], [0, -1, 0], "hold", "z")],
  build: (K) => {
    const bark = mat("mat_bark_oak"), ends = [C("#c9a87a", "matte"), C("#b8946a", "matte"), C("#d6b88a", "matte")], wood = mat("mat_wood_weathered");
    for (const x of [-0.78, 0.78]) { K.add(post(1.1, 0.07, 0.07, K.r), wood, [x, 0, 0.18]); K.add(post(1.1, 0.07, 0.07, K.r), wood, [x, 0, -0.18]); }
    for (const z of [-0.12, 0.12]) K.add(slatFlat(1.6, 0.06, 0.06, K.r).rotateX(0), wood, [0, 0.03, z]);
    const L = 0.44;
    let y = 0.06;
    for (let row = 0; row < 7; row++) {
      let x = -0.72 + (row % 2) * 0.06;
      while (x < 0.7) {
        const r = K.range(0.055, 0.075), split = K.chance(0.55);
        // split logs are half/quarter rounds: extruded sector
        const prof: [number, number][] = [];
        const a0 = split ? K.r() * TAU : 0, a1 = split ? a0 + K.pick([PI, PI * 0.6]) : TAU, ns = K.fine ? 7 : 5;
        if (split) prof.push([0, 0]);
        for (let i = 0; i <= ns; i++) { const a = a0 + ((a1 - a0) * i) / ns; prof.push([Math.cos(a) * r, Math.sin(a) * r]); }
        const g = extrude(prof, L + K.j(0.03), 0);
        K.add(g, bark, [x + r, y + r, K.j(0.03)], [0, 0, 0]);
        if (!K.far) for (const s of [1]) K.add(extrude(prof.map(([a, b]) => [a * 0.92, b * 0.92] as [number, number]), 0.006, 0), K.pick(ends), [x + r, y + r, s * (L / 2 + 0.002)]);
        x += r * 2 + 0.008;
      }
      y += 0.13;
    }
    // little roof board
    K.add(slatFlat(1.7, 0.5, 0.025, K.r), wood, [0, 1.12, 0], [0.12, 0, 0]);
    return K.done();
  },
});

def({
  id: "prop_canvas_tent", name: "Canvas ridge tent with open flaps", tags: ["tent", "camp", "wild", "scouts", "military", "enterable", "storytelling"],
  periods: ["early20c", "midcentury", "modern"], regions: ["global"], settings: ["wild", "rural", "coastal", "mountain", "military"], size: [2.75, 1.6, 3.4],
  materials: ["mat_wood_weathered", "mat_fabric_red_plaid"],
  anchors: [{ id: "enter", kind: "enter", pos: [0, 0, 1.45], dir: [0, 0, -1], data: { width: 1.0, height: 1.4 } }, { id: "lie_in", kind: "lie", pos: [0, 0.05, -0.2], dir: [0, 0, 1] }],
  build: (K) => {
    const cvHex = K.pick(["#c9b98e", "#a8a070", "#b8a27a", "#8a8a5a"]), cv = C(cvHex, "fabric"), wood = mat("mat_wood_weathered"), H = 1.5, W = 1.0, L = 2.2;
    const side = (s: number) => { const g = new THREE.BufferGeometry(); const sx = s * W; g.setAttribute("position", new THREE.Float32BufferAttribute([0, H, -L / 2, sx, 0, -L / 2, sx, 0, L / 2, 0, H, L / 2], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1.8, 0, 0, L, 0, L, 1.8], 2)); g.setIndex(s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g; };
    const cvD = colorMat(cvHex, "fabric", { side: THREE.DoubleSide });
    for (const s of [-1, 1]) K.add(side(s), cvD);
    K.add(extrude([[-W, 0], [W, 0], [0, H]], 0.01, 0), cv, [0, 0, -L / 2]);
    // rolled-back door flaps and front opening triangle edges
    for (const s of [-1, 1]) { K.add(taper([[s * 0.08, H - 0.1, L / 2 + 0.02], [s * 0.45, H * 0.55, L / 2 + 0.04], [s * 0.82, 0.25, L / 2 + 0.02]], 0.05, 0.07, 7), cv); }
    // poles, ridge, pegs, guy ropes
    for (const z of [-L / 2 - 0.02, L / 2 + 0.02]) { K.add(cyl(0.022, 0.022, H + 0.12, 8), wood, [0, 0, z]); }
    K.add(cylZ(0.02, 0.02, L + 0.06, 8), wood, [0, H + 0.01, 0]);
    const peg = (p: V3) => { K.add(cyl(0.012, 0.016, 0.12, 5), wood, [p[0], 0, p[2]]); };
    for (const s of [-1, 1]) for (const z of [-0.8, 0, 0.8]) { const p: V3 = [s * (W + 0.35), 0, z]; peg(p); K.add(tube([[s * W * 0.55, H * 0.45, z], [p[0], 0.08, p[2]]], 0.005, 3), C("#d8ccb0", "fabric")); }
    for (const z of [-1, 1]) { const p: V3 = [0, 0, z * (L / 2 + 0.6)]; peg(p); K.add(tube([[0, H + 0.1, z * (L / 2 + 0.02)], [0, 0.08, p[2]]], 0.005, 3), C("#d8ccb0", "fabric")); }
    K.add(bbox(1.9, 0.01, 2.2, 0.002), C("#5a5a48", "fabric"), [0, 0, 0]);                       // ground sheet
    if (K.chance(0.6)) K.add(bbox(0.5, 0.1, 1.2, 0.04), mat("mat_fabric_red_plaid"), [0.3, 0.01, -0.2]); // bedroll
    return K.done();
  },
});

def({
  id: "prop_park_fountain", name: "Stone park fountain with two tiers", tags: ["fountain", "park", "plaza", "water", "victorian", "palace", "animated"],
  periods: ["renaissance", "victorian", "early20c", "midcentury"], regions: ["western_europe", "global"], settings: ["urban", "palace", "suburban", "school"], size: [2.7, 1.95, 2.7],
  materials: ["mat_stone_ashlar", "mat_marble_white"],
  anchors: [sitA("sit_rim_s", [0, 0.48, 1.25], [0, 0, 1]), sitA("sit_rim_w", [-1.25, 0.48, 0], [-1, 0, 0]), sitA("sit_rim_e", [1.25, 0.48, 0], [1, 0, 0]), useA("throw_coin", [0, 0, 1.65], [0, 0, -1], "throw_coin")],
  build: (K) => {
    const stone = mat("mat_stone_ashlar"), dressed = mat("mat_marble_white"), water = C(K.pick(["#6f98a8", "#7aa2b0"]), "glass"), sg = K.seg(32, 14);
    K.add(lathe([[1.15, 0], [1.33, 0], [1.33, 0.38], [1.36, 0.42], [1.36, 0.48], [1.12, 0.48], [1.12, 0.05]], sg), stone);
    K.add(cyl(1.14, 1.14, 0.02, sg), water, [0, 0.33, 0]);
    K.add(lathe([[0.001, 0], [0.35, 0], [0.32, 0.1], [0.2, 0.2], [0.15, 0.6], [0.2, 0.75], [0.12, 0.85], [0.001, 0.85]], K.seg(16)), dressed);
    K.add(lathe([[0.001, 0.85], [0.15, 0.85], [0.45, 0.98], [0.62, 1.08], [0.64, 1.14], [0.58, 1.14], [0.42, 1.06], [0.001, 1.04]], sg), dressed);
    K.add(cyl(0.58, 0.58, 0.01, sg), water, [0, 1.11, 0]);
    K.add(lathe([[0.001, 1.1], [0.09, 1.1], [0.07, 1.4], [0.12, 1.5], [0.25, 1.58], [0.26, 1.62], [0.001, 1.6]], K.seg(16)), dressed);
    K.add(lathe([[0.001, 1.62], [0.05, 1.62], [0.035, 1.75], [0.07, 1.82], [0.001, 1.92]], K.seg(12)), dressed);
    // water streams: translucent tubes from the upper bowl lip down to the basin + jet
    const stream = C("#cfe3ea", "glass");
    const ns = K.far ? 4 : 8;
    for (let i = 0; i < ns; i++) { const a = (i / ns) * TAU; K.add(tube([[Math.sin(a) * 0.63, 1.12, Math.cos(a) * 0.63], [Math.sin(a) * 0.72, 0.9, Math.cos(a) * 0.72], [Math.sin(a) * 0.78, 0.34, Math.cos(a) * 0.78]], 0.012, 4), stream).castShadow = false; }
    K.add(tube([[0, 1.9, 0], [0, 2.0, 0], [0.12, 1.85, 0], [0.22, 1.62, 0]], 0.01, 4), stream).castShadow = false;
    if (!K.far) for (let i = 0; i < 10; i++) { const a = K.r() * TAU, r = K.range(0.3, 1.0); K.add(cyl(0.012, 0.012, 0.003, 8), C(K.pick(["#c49a4a", "#a8a8a0"]), "metal"), [Math.sin(a) * r, 0.341, Math.cos(a) * r]); }  // coins
    return K.done();
  },
});

void [hoop, rod, cylZ, slatUp, useA, grip, placeA, sitA, along];
