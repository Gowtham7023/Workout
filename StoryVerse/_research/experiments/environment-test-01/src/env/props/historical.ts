// Historical, village and farmyard props: oil lantern, roofed well, leaning cart wheel, barrel, crate stack, hay bale,
// anvil on stump, amphora, wooden bucket, sack pile, fence section.
import * as THREE from "three";
import { Kit, def, C, PAL, mat, post, bbox, cyl, lathe, tube, extrude, blobGeo, torus, hoop, rod, beam, plank, slatFlat, slatEdge, slatUp, cylX, sphere, nails, along, glassMat, sitA, useA, grip, PI, TAU } from "./kit";
import { woodWheel } from "./wheels";
import type { V3 } from "../core/types";

/** swap a lathe's UVs so library wood grain (and its painted boards) runs VERTICALLY = barrel/bucket staves */
const staveUV = (g: THREE.BufferGeometry) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) + 0.3, uv.getX(i) + 0.02); return g; };

/** stave vessel (barrel / bucket / tub): faceted lathe body with stave-aligned grain, hoops, sunk head */
export const staveVessel = (K: Kit, H: number, r: (t: number) => number, staves: number, wood: THREE.Material, hoopsAt: number[], hoopMat: THREE.Material, head = true, parent?: THREE.Object3D) => {
  const n = 10, prof: [number, number][] = [];
  for (let i = 0; i <= n; i++) prof.push([r(i / n), (i / n) * H]);
  const inner: [number, number][] = [[r(1) - 0.018, H], [r(0.96) - 0.02, H * 0.96]];
  K.add(staveUV(lathe([[0.001, 0.0], [r(0) - 0.01, 0], ...prof, ...inner, [0.001, H * 0.955]], staves)), wood, undefined, undefined, parent);
  for (const t of hoopsAt) { const y = t * H, rr = r(t) * Math.cos(PI / staves) + 0.004; K.add(hoop(rr, H * 0.045, 0.007, Math.max(staves * 2, 16)), hoopMat, [0, y - H * 0.022, 0], undefined, parent); }
  if (head) { K.add(cyl(r(0.96) - 0.022, r(0.96) - 0.022, 0.02, staves), wood, [0, H * 0.94, 0], undefined, parent); }
};

def({
  id: "prop_oil_lantern", name: "Hurricane oil lantern", tags: ["lantern", "light", "carryable", "historical", "rural", "victorian"],
  periods: ["victorian", "industrial", "early20c"], regions: ["global"], settings: ["rural", "wild", "interior", "industrial", "any"], size: [0.2, 0.42, 0.2],
  materials: ["mat_metal_rust"],
  anchors: [grip("grip_bail", [0, 0.4, 0], [0, -1, 0], "hang", "x")],
  build: (K) => {
    const tin = C(K.pick(["#a8463a", "#3f5a4a", "#4f6a8a", "#8a7a5a"]), "enamel"), wire = C("#5a5650", "metal"), sg = K.seg(16);
    K.add(lathe([[0.001, 0], [0.075, 0], [0.085, 0.01], [0.085, 0.05], [0.07, 0.075], [0.05, 0.085], [0.001, 0.085]], sg), tin);
    K.add(lathe([[0.04, 0.08], [0.06, 0.11], [0.068, 0.17], [0.06, 0.23], [0.042, 0.255]], sg), glassMat("#f0e6cc", 0.38));
    K.add(cyl(0.012, 0.016, 0.06, 8), C("#f6d48a", "emissive"), [0, 0.11, 0]);                    // flame
    K.add(lathe([[0.045, 0.25], [0.065, 0.27], [0.06, 0.3], [0.035, 0.32], [0.02, 0.34], [0.001, 0.34]], sg), tin);
    for (const y of [0.12, 0.2]) K.add(torus(0.074, 0.003, 4, sg), wire, [0, y, 0]);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; K.add(tube([[Math.sin(a) * 0.07, 0.085, Math.cos(a) * 0.07], [Math.sin(a) * 0.077, 0.17, Math.cos(a) * 0.077], [Math.sin(a) * 0.062, 0.26, Math.cos(a) * 0.062]], 0.003, 4), wire); }
    K.add(tube([[-0.06, 0.29, 0], [-0.055, 0.37, 0], [0, 0.405, 0], [0.055, 0.37, 0], [0.06, 0.29, 0]], 0.003, 4), wire);
    K.add(cylX(0.008, 0.008, 0.06, 6), C(PAL.rubber, "matte"), [0, 0.404, 0]);
    K.add(cylX(0.012, 0.012, 0.02, 8), wire, [0.09, 0.06, 0]);                                      // wick knob
    return K.done();
  },
});

def({
  id: "prop_well_roofed", name: "Village well with shingle roof and windlass", tags: ["well", "water", "village", "medieval", "rural", "storytelling"],
  periods: ["medieval", "renaissance", "victorian", "early20c"], regions: ["western_europe", "global"], settings: ["rural", "palace"], size: [1.9, 2.6, 1.7],
  materials: ["mat_stone_rubble", "mat_stone_ashlar", "mat_wood_weathered", "mat_roof_wood_shake", "mat_wood_oak_planks"],
  anchors: [useA("crank", [0.95, 0, 0.35], [-1, 0, 0], "turn_windlass", { handY: 1.15 }), { id: "lean_rim", kind: "lean", pos: [0, 0.72, 0.8], dir: [0, 0, -1] }],
  build: (K) => {
    const stone = mat("mat_stone_rubble"), cope = mat("mat_stone_ashlar"), wood = mat("mat_wood_weathered"), sg = K.seg(20, 10);
    K.add(lathe([[0.55, 0], [0.72, 0], [0.7, 0.62], [0.55, 0.62], [0.55, 0]], sg), stone);
    K.add(lathe([[0.52, 0.62], [0.76, 0.62], [0.78, 0.66], [0.76, 0.72], [0.52, 0.72], [0.52, 0.62]], sg), cope);
    K.add(cyl(0.53, 0.53, 0.02, sg), C("#2f3a44", "glass"), [0, 0.32, 0]);                         // dark water far down
    // irregular stones proud of the wall
    if (!K.far) for (let i = 0; i < 9; i++) { const a = K.r() * TAU, y = K.range(0.08, 0.55); K.add(blobGeo(K.range(0.06, 0.09), 1, 0.25, K.r, [1.3, 0.8, 0.6]), stone, [Math.sin(a) * 0.71, y, Math.cos(a) * 0.71], [0, a, 0]); }
    for (const x of [-0.7, 0.7]) { K.add(post(2.2, 0.1, 0.12, K.r), wood, [x, 0.6, 0]); K.add(beam([x, 0.62, 0.25], [x, 0.62, -0.25], 0.1, 0.08), wood); }
    // gable roof
    const rh = 2.1, span = 0.62, ang = 0.62;
    for (const s of [-1, 1]) {
      const slab = K.add(bbox(1.9, 0.04, 0.85, 0.01), mat("mat_roof_wood_shake"), [0, rh + 0.24, s * span * 0.5]);
      slab.rotation.x = s * ang;
    }
    K.add(beam([-0.95, 2.6, 0], [0.95, 2.6, 0], 0.08, 0.08), wood);
    for (const x of [-0.75, 0.75]) for (const s of [-1, 1]) K.add(beam([x, 2.15, s * 0.6], [x, 2.6, 0], 0.06, 0.05), wood);
    K.add(beam([-0.75, 2.15, 0], [0.75, 2.15, 0], 0.07, 0.07), wood);
    // windlass: drum, rope coils, crank
    const ax = 1.2;
    K.add(cylX(0.08, 0.08, 1.3, K.seg(12)), mat("mat_wood_oak_planks"), [0, ax, 0]);
    if (!K.far) for (let i = 0; i < 6; i++) K.add(torus(0.088, 0.012, 4, 12).rotateZ(PI / 2), C("#b49a6a", "fabric"), [-0.2 + i * 0.026, ax, 0]);
    K.add(cylX(0.02, 0.02, 0.18, 6), C(PAL.iron, "metal"), [0.82, ax, 0]);
    K.add(beam([0.9, ax, 0], [0.9, ax - 0.05, 0.25], 0.03, 0.03), C(PAL.iron, "metal"));
    K.add(cylX(0.022, 0.022, 0.14, 8), mat("mat_wood_oak_planks"), [0.96, ax - 0.05, 0.25]);
    // rope down to a bucket resting on the coping
    K.add(tube([[-0.06, ax - 0.08, 0.06], [-0.1, 0.95, 0.35], [-0.15, 0.95, 0.55]], 0.01, 4), C("#b49a6a", "fabric"));
    const bk = new THREE.Group(); bk.position.set(-0.15, 0.72, 0.6); K.g.add(bk);
    staveVessel(K, 0.26, (t) => 0.12 + t * 0.03, 10, mat("mat_wood_oak_planks"), [0.15, 0.8], C(PAL.iron, "metal"), false, bk);
    K.add(tube([[-0.15, 0.25, 0], [0, 0.36, 0], [0.15, 0.25, 0]], 0.006, 4), C(PAL.iron, "metal"), undefined, undefined, bk);
    void along;
    return K.done();
  },
});

def({
  id: "prop_cart_wheel_leaning", name: "Spare cart wheel leaning on a stake", tags: ["wheel", "cart", "farm", "village", "historical", "rural"],
  periods: ["medieval", "renaissance", "victorian", "industrial", "early20c"], regions: ["global"], settings: ["rural", "industrial"], size: [0.55, 1.25, 1.15],
  materials: ["mat_wood_oak_planks", "mat_wood_weathered", "mat_stone_rubble"],
  anchors: [grip("grip_rim_l", [0, 1.0, -0.3], [0, 0, 1], "two_hand", "z", { pair: "grip_rim_r" }), grip("grip_rim_r", [0, 1.0, 0.3], [0, 0, -1], "two_hand", "z", { pair: "grip_rim_l" })],
  build: (K) => {
    const r = 0.55, w = 0.07, th = 0.24 + K.j(0.04);
    const wh = woodWheel(K, r, w, K.pick([10, 12]), K.pick(["mat_wood_oak_planks", "mat_wood_weathered"]), mat);
    wh.rotation.z = -th; wh.rotation.x = K.j(0.3);
    wh.position.set(Math.sin(th) * r * 0.5 + 0.02, r * Math.cos(th) + w * 0.5 * Math.sin(th) + 0.01, 0);
    K.g.add(wh);
    // stake it leans on
    const st = K.add(post(1.15, 0.08, 0.08, K.r), mat("mat_wood_weathered"), [-0.12 - Math.sin(th) * r * 0.5, 0, 0]); st.rotation.z = 0.05;
    K.add(blobGeo(0.1, 1, 0.3, K.r, [1.2, 0.6, 1], true), mat("mat_stone_rubble"), [0.3, 0.03, 0.25]);
    return K.done();
  },
});

def({
  id: "prop_barrel_oak", name: "Coopered oak barrel", tags: ["barrel", "storage", "village", "historical", "harbour", "tavern", "carryable"],
  periods: ["medieval", "renaissance", "victorian", "industrial", "early20c"], regions: ["global"], settings: ["rural", "urban", "coastal", "industrial", "interior"], size: [0.62, 0.9, 0.62],
  materials: ["mat_wood_oak_planks", "mat_wood_weathered", "mat_metal_rust"],
  anchors: [grip("grip_l", [-0.3, 0.6, 0], [1, 0, 0], "two_hand", "z", { pair: "grip_r" }), grip("grip_r", [0.3, 0.6, 0], [-1, 0, 0], "two_hand", "z", { pair: "grip_l" }), { id: "place_top", kind: "place", pos: [0, 0.9, 0], data: { w: 0.45, d: 0.45 } }, sitA("sit_top", [0, 0.9, 0])],
  build: (K) => {
    const H = 0.9, Re = 0.25, Rm = 0.305, wood = mat(K.pick(["mat_wood_oak_planks", "mat_wood_oak_planks", "mat_wood_weathered"]));
    const rust = K.chance(0.4) ? mat("mat_metal_rust") : C(K.pick([PAL.iron, "#4a4440"]), "metal");
    staveVessel(K, H, (t) => Re + (Rm - Re) * Math.sin(PI * t), K.far ? 12 : 18, wood, [0.06, 0.2, 0.8, 0.94], rust);
    // head boards + bung
    if (!K.far) {
      for (let i = -2; i <= 2; i++) K.add(bbox(0.005, 0.004, Math.sqrt(Math.max(0.01, 0.23 ** 2 - (i * 0.09) ** 2)) * 2), C("#3a2a20", "matte"), [i * 0.09 + 0.045, H * 0.96, 0]);
      K.add(cyl(0.025, 0.028, 0.03, 10), C("#6a4a30", "matte"), [0.1, H * 0.955, 0.08]);
      K.add(cyl(0.02, 0.022, 0.02, 10).rotateX(PI / 2), C("#6a4a30", "matte"), [0, H * 0.5, Rm]);
    }
    return K.done();
  },
});

/** slatted crate group: corner posts, side slats with gaps, bottom, optional lid; origin bottom centre */
export const crate = (K: Kit, w: number, h: number, d: number, wood: THREE.Material, lid: boolean) => {
  const g = new THREE.Group(), cp = 0.045, nS = Math.max(2, Math.round(h / 0.11)), sw = (h - 0.02) / nS - 0.014;
  for (const x of [-1, 1]) for (const z of [-1, 1]) K.add(post(h, cp, cp, K.r, 0.004), wood, [x * (w / 2 - cp / 2), 0, z * (d / 2 - cp / 2)], undefined, g);
  for (let i = 0; i < nS; i++) {
    const y = 0.01 + i * (sw + 0.014) + sw / 2;
    for (const s of [-1, 1]) {
      K.add(slatEdge(w - 0.005, sw, 0.016, K.r), wood, [0, y, s * (d / 2 + 0.006)], [0, 0, K.j(0.006)], g);
      K.add(slatEdge(d - 0.005, sw, 0.016, K.r).rotateY(PI / 2), wood, [s * (w / 2 + 0.006), y, 0], undefined, g);
    }
    if (!K.far && K.fine) nails(K, [[-w / 2 + 0.02, y, d / 2 + 0.015], [w / 2 - 0.02, y, d / 2 + 0.015]], 0.005, C(PAL.iron, "metal"), "z", g);
  }
  K.add(bbox(w - 0.02, 0.016, d - 0.02, 0.003), wood, [0, 0.005, 0], undefined, g);
  if (lid) for (let i = 0; i < 3; i++) K.add(slatFlat(w + 0.01, d / 3 - 0.01, 0.018, K.r), wood, [0, h + 0.009, -d / 3 + i * (d / 3)], [0, K.j(0.01), 0], g);
  return g;
};

def({
  id: "prop_crate_stack", name: "Stack of slatted wooden crates", tags: ["crate", "storage", "market", "harbour", "village", "carryable", "warehouse"],
  periods: ["victorian", "industrial", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["rural", "urban", "coastal", "industrial"], size: [1.3, 0.95, 0.75],
  materials: ["mat_wood_pine_boards", "mat_wood_weathered", "mat_fabric_canvas", "mat_roof_thatch"],
  anchors: [grip("grip_top_l", [-0.12, 0.85, 0.25], [0, 0, -1], "two_hand", "x", { pair: "grip_top_r" }), grip("grip_top_r", [0.42, 0.85, 0.25], [0, 0, -1], "two_hand", "x", { pair: "grip_top_l" }), sitA("sit_low", [-0.45, 0.47, 0.1])],
  build: (K) => {
    const wd = () => mat(K.pick(["mat_wood_pine_boards", "mat_wood_pine_boards", "mat_wood_weathered"]));
    const a = crate(K, 0.62, 0.45, 0.45, wd(), true); a.position.set(-0.32, 0, K.j(0.04)); a.rotation.y = K.j(0.06); K.g.add(a);
    const b = crate(K, 0.62, 0.45, 0.45, wd(), K.chance(0.6)); b.position.set(0.33, 0, 0.12 + K.j(0.04)); b.rotation.y = K.j(0.08); K.g.add(b);
    const c = crate(K, 0.55, 0.4, 0.42, wd(), false); c.position.set(0.15 + K.j(0.06), 0.465, 0.05); c.rotation.y = K.j(0.25); K.g.add(c);
    // straw packing poking out of the open top crate
    K.add(blobGeo(0.22, 1, 0.35, K.r, [1.1, 0.35, 0.85], true), mat("mat_roof_thatch"), [0.15, 0.465 + 0.36, 0.05]);
    if (K.chance(0.5)) K.add(bbox(0.25, 0.08, 0.004, 0.002), mat("mat_fabric_canvas"), [-0.32, 0.25, 0.24]); // shipping label
    return K.done();
  },
});

def({
  id: "prop_hay_bale", name: "Square hay bale with twine", tags: ["hay", "farm", "rural", "seat", "storytelling"],
  periods: ["industrial", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["rural"], size: [1.1, 0.48, 0.85],
  materials: ["mat_roof_thatch", "mat_grass_dry"],
  anchors: [sitA("sit", [0, 0.47, 0.05]), grip("grip_twine_l", [-0.25, 0.47, 0], [0, -1, 0], "two_hand", "z", { pair: "grip_twine_r" }), grip("grip_twine_r", [0.25, 0.47, 0], [0, -1, 0], "two_hand", "z", { pair: "grip_twine_l" })],
  build: (K) => {
    const straw = mat("mat_roof_thatch"), w = 0.95 + K.j(0.04), h = 0.44, d = 0.48;
    const g = bbox(w, h, d, 0.07, 2), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.025 * Math.sin(x * 23 + z * 7) * Math.sin(y * 19); p.setXYZ(i, x * k, y < 0.01 ? y : y * (1 + 0.02 * Math.sin(x * 11)), z * k); }
    g.computeVertexNormals(); K.add(g, straw, undefined, [0, K.j(0.05), 0]);
    for (const x of [-0.25, 0.25]) {
      const pts: V3[] = [[x, 0.01, d / 2 + 0.005], [x, h + 0.005, d / 2 + 0.005], [x, h + 0.008, 0], [x, h + 0.005, -d / 2 - 0.005], [x, 0.01, -d / 2 - 0.005]];
      K.add(tube(pts, 0.006, 4, false, 16), C("#8a6a3a", "fabric"));
    }
    // loose straw tufts at the cut ends and on the ground
    if (!K.far) for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; K.add(blobGeo(K.range(0.05, 0.09), 1, 0.4, K.r, [0.5, 1.2, 1.2]), straw, [s * (w / 2 + 0.01), K.range(0.08, 0.38), K.range(-0.18, 0.18)]); }
    if (!K.far) for (let i = 0; i < 3; i++) K.add(blobGeo(0.08, 1, 0.5, K.r, [1.6, 0.18, 1.2], true), mat("mat_grass_dry"), [K.range(-0.6, 0.6), 0.005, K.pick([-1, 1]) * K.range(0.3, 0.42)]);
    return K.done();
  },
});

def({
  id: "prop_anvil_stump", name: "Blacksmith anvil on an oak stump with hammer", tags: ["anvil", "blacksmith", "forge", "medieval", "village", "tool"],
  periods: ["medieval", "renaissance", "victorian", "industrial"], regions: ["global"], settings: ["rural", "industrial"], size: [0.8, 0.95, 0.55],
  materials: ["mat_bark_oak", "mat_metal_rust", "mat_wood_oak_planks"],
  anchors: [useA("strike", [0, 0, 0.55], [0, 0, -1], "hammer", { workY: 0.9 }), grip("grip_hammer", [0.3, 0.92, 0.14], [0, 0, 1], "hold", "z")],
  build: (K) => {
    const iron = C("#3d3b3e", "metal"), sg = K.seg(14);
    K.add(lathe([[0.001, 0], [0.27, 0], [0.25, 0.08], [0.23, 0.5], [0.235, 0.55], [0.001, 0.55]], sg), mat("mat_bark_oak"));
    K.add(cyl(0.225, 0.225, 0.012, sg), C("#b08a5a", "matte"), [0, 0.545, 0]);
    if (!K.far) for (const r of [0.08, 0.15]) K.add(torus(r, 0.003, 3, sg), C("#8a6a44", "matte"), [0, 0.558, 0]);
    // anvil body: side profile (x = length) extruded across its width
    const prof: [number, number][] = [[-0.2, 0], [0.18, 0], [0.16, 0.05], [0.09, 0.08], [0.08, 0.2], [0.17, 0.23], [0.2, 0.3], [-0.24, 0.3], [-0.26, 0.24], [-0.12, 0.2], [-0.1, 0.08], [-0.18, 0.05]];
    K.add(extrude(prof, 0.15, 0.008), iron, [0, 0.555, 0]);
    K.add(cyl(0.012, 0.07, 0.26, sg).rotateZ(-PI / 2).translate(0.16, 0, 0), iron, [0, 0.555 + 0.232, 0]); // horn
    K.add(bbox(0.42, 0.012, 0.13, 0.003), C("#8a8c90", "metal"), [-0.02, 0.555 + 0.3, 0]);              // worn face
    K.add(bbox(0.025, 0.014, 0.025), C(PAL.dark, "matte"), [-0.18, 0.555 + 0.306, 0]);
    for (const x of [-0.17, 0.15]) K.add(tube([[x, 0.56, -0.1], [x, 0.52, -0.2], [x, 0.4, -0.24]], 0.008, 4), mat("mat_metal_rust"));
    // hammer resting on the stump
    const hm = new THREE.Group(); hm.position.set(0.12, 0.56, 0.14); hm.rotation.y = 0.3 + K.j(0.3);
    K.add(cylX(0.016, 0.014, 0.34, 8), mat("mat_wood_oak_planks"), [0.12, 0.018, 0], undefined, hm);
    K.add(bbox(0.05, 0.05, 0.12, 0.008), iron, [-0.06, -0.006, 0], undefined, hm);
    K.g.add(hm);
    return K.done();
  },
});

def({
  id: "prop_amphora", name: "Terracotta amphora on a ring stand", tags: ["amphora", "pottery", "ancient", "mediterranean", "storage", "carryable"],
  periods: ["ancient", "medieval"], regions: ["mediterranean"], settings: ["rural", "coastal", "palace", "interior"], size: [0.45, 0.95, 0.4],
  materials: ["mat_wood_weathered"],
  anchors: [grip("grip_l", [-0.16, 0.86, 0], [1, 0, 0], "two_hand", "y", { pair: "grip_r" }), grip("grip_r", [0.16, 0.86, 0], [-1, 0, 0], "two_hand", "y", { pair: "grip_l" })],
  build: (K) => {
    const clay = C(K.pick(["#b8653e", "#c27a4a", "#a85a3a", "#c98a5a"]), "matte"), sg = K.seg(20), y0 = 0.08;
    const prof: [number, number][] = [[0.001, 0], [0.03, 0.005], [0.06, 0.05], [0.13, 0.17], [0.17, 0.32], [0.175, 0.45], [0.15, 0.6], [0.08, 0.7], [0.055, 0.76], [0.055, 0.82], [0.068, 0.84], [0.065, 0.87], [0.05, 0.87], [0.045, 0.8]];
    K.add(lathe(prof, sg), clay, [0, y0, 0]);
    if (K.chance(0.6)) { K.add(hoop(0.172, 0.05, 0.002, sg), C("#2e2a2c", "ceramic"), [0, y0 + 0.36, 0]); K.add(hoop(0.163, 0.015, 0.002, sg), C("#2e2a2c", "ceramic"), [0, y0 + 0.5, 0]); }
    for (const s of [-1, 1]) K.add(tube([[s * 0.06, y0 + 0.8, 0], [s * 0.14, y0 + 0.81, 0], [s * 0.15, y0 + 0.72, 0], [s * 0.12, y0 + 0.62, 0]], 0.014, 6), clay);
    // three-legged ring stand
    const st = mat("mat_wood_weathered");
    K.add(torus(0.11, 0.015, 5, K.seg(16)), st, [0, 0.13, 0]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; K.add(rod([Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16], [Math.sin(a) * 0.11, 0.14, Math.cos(a) * 0.11], 0.014, 0.012, 6), st); }
    return K.done();
  },
});

def({
  id: "prop_bucket_wood", name: "Wooden pail with iron bail", tags: ["bucket", "pail", "farm", "village", "carryable", "water"],
  periods: ["medieval", "renaissance", "victorian", "industrial", "early20c"], regions: ["global"], settings: ["rural", "coastal", "any"], size: [0.36, 0.42, 0.33],
  materials: ["mat_wood_oak_planks", "mat_wood_weathered"],
  anchors: [grip("grip_bail", [0, 0.4, 0], [0, -1, 0], "hang", "x")],
  build: (K) => {
    const wood = mat(K.pick(["mat_wood_oak_planks", "mat_wood_weathered"])), iron = C(K.pick([PAL.iron, "#5a4a40"]), "metal");
    staveVessel(K, 0.3, (t) => 0.13 + t * 0.035, K.far ? 10 : 14, wood, [0.12, 0.82], iron, false);
    K.add(cyl(0.155, 0.155, 0.01, K.seg(16)), C(K.pick(["#6a8a96", "#5a7a86"]), "glass"), [0, 0.22, 0]);   // water
    for (const s of [-1, 1]) K.add(bbox(0.03, 0.06, 0.03, 0.008), wood, [s * 0.165, 0.25, 0]);
    K.add(tube([[-0.17, 0.27, 0], [-0.13, 0.37, 0], [0, 0.405, 0], [0.13, 0.37, 0], [0.17, 0.27, 0]], 0.006, 5), iron);
    return K.done();
  },
});

def({
  id: "prop_sack_pile", name: "Pile of tied burlap sacks", tags: ["sack", "grain", "farm", "market", "harbour", "mill", "carryable"],
  periods: ["medieval", "renaissance", "victorian", "industrial", "early20c", "midcentury"], regions: ["global"], settings: ["rural", "coastal", "industrial", "urban"], size: [1.1, 0.6, 0.75],
  materials: ["mat_fabric_canvas"],
  anchors: [grip("grip_neck", [0.25, 0.42, -0.08], [0, -1, 0], "hang", "y"), sitA("sit_sacks", [-0.3, 0.42, 0.15])],
  build: (K) => {
    const cv = mat("mat_fabric_canvas"), tie = C("#8a6a3a", "fabric");
    const sack = (x: number, y: number, z: number, ry: number, lying: boolean) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
      if (lying) { g.rotation.z = PI / 2 * 0.96; }
      K.add(blobGeo(0.22, K.fine ? 3 : 2, 0.1, K.r, [1.15, 1.1, 0.95], true), cv, [0, 0.085, 0], undefined, g);
      K.add(cyl(0.05, 0.11, 0.1, 10), cv, [0, 0.32, 0], undefined, g);
      K.add(torus(0.052, 0.012, 4, 10), tie, [0, 0.34, 0], undefined, g);
      K.add(blobGeo(0.06, 1, 0.5, K.r, [1.3, 0.8, 1.3]), cv, [0, 0.43, 0], undefined, g);
      K.g.add(g);
    };
    sack(-0.3, 0, 0.1, K.j(0.4), false);
    sack(0.25, 0, -0.08, K.j(0.4), false);
    sack(0.2, 0.36, 0.03, 0.15, true);
    if (K.chance(0.6)) K.add(blobGeo(0.12, 1, 0.5, K.r, [1.5, 0.18, 1.2], true), C("#d6c08a", "matte"), [0.45, 0.005, 0.3]); // spilled grain
    return K.done();
  },
});

def({
  id: "prop_fence_section", name: "Timber fence section (split rail or picket)", tags: ["fence", "farm", "garden", "village", "suburban", "boundary"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["rural", "suburban", "school"], size: [2.1, 1.05, 0.14],
  materials: ["mat_wood_weathered", "mat_wood_painted_white"],
  anchors: [{ id: "lean", kind: "lean", pos: [0, 0.95, 0.12], dir: [0, 0, -1] }],
  notes: "params.style: 'rail' | 'picket' (default by seed). Tiles every 2.0 m along x.",
  build: (K) => {
    const style = K.p("style", K.chance(0.5) ? "picket" : "rail");
    const wood = mat(style === "picket" ? "mat_wood_painted_white" : "mat_wood_weathered");
    for (const x of [-1.0, 1.0]) { const p = K.add(post(1.05, 0.1, 0.1, K.r), wood, [x, 0, 0]); p.rotation.z = K.j(0.02); K.add(cyl(0.001, 0.075, 0.05, 4).rotateY(PI / 4), wood, [x, 1.05, 0]); }
    if (style === "picket") {
      for (const y of [0.28, 0.72]) K.add(slatEdge(2.0, 0.07, 0.035, K.r), wood, [0, y, 0.065]);
      for (let i = 0; i < 13; i++) {
        const x = -0.9 + i * 0.15, h = 0.9 + K.j(0.015);
        K.add(slatUp(h, 0.08, 0.02, K.r, 0.004), wood, [x, 0.06 + h / 2, 0.095], [0, 0, K.j(0.015)]);
        K.add(extrude([[-0.04, 0], [0.04, 0], [0, 0.06]], 0.02, 0.003), wood, [x, 0.06 + h, 0.095]);
        nails(K, [[x, 0.3, 0.106], [x, 0.74, 0.106]], 0.004, C(PAL.iron, "metal"));
      }
    } else {
      for (const y of [0.35, 0.65, 0.92]) { const s = K.add(slatEdge(2.12, 0.1, 0.05, K.r), wood, [0, y + K.j(0.03), 0.07]); s.rotation.z = K.j(0.03); }
      for (const x of [-1.0, 1.0]) nails(K, [[x, 0.35, 0.1], [x, 0.65, 0.1], [x, 0.92, 0.1]], 0.007, C(PAL.iron, "metal"));
    }
    return K.done();
  },
});

void [plank, sphere, along];
