// Tools & workshop props: wheelbarrow, step ladder, carpenter's tool tote, garden tool rack, sawhorses with plank.
import * as THREE from "three";
import { Kit, def, C, PAL, mat, post, bbox, cyl, lathe, tube, extrude, torus, rod, beam, slatFlat, slatEdge, cylX, cylZ, nails, sitA, useA, grip, placeA, PI } from "./kit";
import { carWheel } from "./wheels";
import type { V3 } from "../core/types";

def({
  id: "prop_wheelbarrow", name: "Steel-tub wheelbarrow", tags: ["wheelbarrow", "tool", "garden", "farm", "construction", "pushable"],
  periods: ["early20c", "midcentury", "modern"], regions: ["global"], settings: ["rural", "suburban", "industrial", "school"], size: [0.7, 0.7, 1.5],
  materials: ["mat_wood_oak_planks"],
  anchors: [grip("grip_l", [0.27, 0.56, -0.7], [0, 0, 1], "push", "z", { pair: "grip_r", hand: "left" }), grip("grip_r", [-0.27, 0.56, -0.7], [0, 0, 1], "push", "z", { pair: "grip_l", hand: "right" })],
  build: (K) => {
    const paint = C(K.pick(["#3f6e5a", "#a8463a", "#c9a259", "#4f6a8a", "#8a8c88"]), "enamel"), steel = C("#4a4a4e", "metal"), wood = mat("mat_wood_oak_planks");
    // tub: tapered open box from 5 panels (sloped front for tipping)
    const t = new THREE.Group(); t.position.set(0, 0.32, 0.02); K.g.add(t);
    const bw = 0.36, bl = 0.5, tw = 0.64, tl0 = -0.42, tl1 = 0.5, H = 0.28;
    K.add(bbox(bw, 0.012, bl, 0.004), paint, [0, 0, -0.02], undefined, t);
    for (const s of [-1, 1]) { const sp = K.add(extrude([[tl0, H], [-bl / 2 - 0.02, 0], [bl / 2 - 0.02, 0], [tl1, H]], 0.012, 0.003).rotateY(-PI / 2), paint, [s * (bw / 2 + (tw - bw) / 4), 0, 0], undefined, t); sp.rotation.z = s * -0.62; }
    const back = K.add(bbox(tw * 0.9, H * 1.05, 0.012, 0.004), paint, [0, 0, -bl / 2 - 0.02], [-0.5, 0, 0], t); void back;
    const front = K.add(bbox(tw * 0.85, H * 1.25, 0.012, 0.004), paint, [0, 0, bl / 2 - 0.02], [0.85, 0, 0], t); void front;
    K.add(tube([[-tw / 2, H, tl0 + 0.02], [-tw / 2 + 0.02, H, tl1 - 0.03], [tw / 2 - 0.02, H, tl1 - 0.03], [tw / 2, H, tl0 + 0.02], [-tw / 2, H, tl0 + 0.02]], 0.012, 5, false, 40), paint, undefined, undefined, t);
    // frame: two wooden handles from wheel to grips, legs, wheel fork
    for (const s of [-1, 1]) {
      K.add(beam([s * 0.12, 0.2, 0.56], [s * 0.27, 0.56, -0.72], 0.045, 0.04), wood);
      K.add(cylZ(0.022, 0.022, 0.14, 8), C(PAL.rubber, "rubber"), [s * 0.268, 0.56, -0.72]);
      K.add(rod([s * 0.2, 0.36, -0.28], [s * 0.21, 0.0, -0.32], 0.014, 0.014, 6), steel);
      K.add(bbox(0.05, 0.015, 0.06, 0.004), steel, [s * 0.21, 0, -0.32]);
    }
    K.add(cylX(0.012, 0.012, 0.3, 6), steel, [0, 0.2, 0.56]);
    const wh = carWheel(K, 0.2, 0.09, { rim: "#c9c4b8", lugs: 4 }); wh.position.set(0, 0.2, 0.56); K.g.add(wh);
    return K.done();
  },
});

def({
  id: "prop_step_ladder", name: "Wooden A-frame step ladder", tags: ["ladder", "tool", "workshop", "farm", "school", "climbable"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["any"], size: [0.6, 1.62, 0.95],
  materials: ["mat_wood_pine_boards", "mat_wood_weathered"],
  anchors: [{ id: "climb", kind: "climb", pos: [0, 0, 0.45], dir: [0, 0, -1], data: { stepH: 0.3, stepD: 0.12, steps: 4 } }, grip("grip_rail_l", [0.24, 1.2, 0.18], [0, 0, -1], "hold", "y"), grip("grip_rail_r", [-0.24, 1.2, 0.18], [0, 0, -1], "hold", "y")],
  build: (K) => {
    const wood = mat(K.pick(["mat_wood_pine_boards", "mat_wood_weathered"])), steel = C("#4a4a4e", "metal");
    const top: V3 = [0, 1.55, 0.03];
    for (const s of [-1, 1]) {
      K.add(beam([s * 0.27, 0, 0.42], [s * 0.21, top[1], top[2] + 0.04], 0.03, 0.075), wood);
      K.add(beam([s * 0.25, 0, -0.42], [s * 0.21, top[1] - 0.04, top[2] - 0.05], 0.03, 0.05), wood);
      K.add(tube([[s * 0.235, 0.6, 0.22], [s * 0.235, 0.58, 0.0], [s * 0.235, 0.6, -0.2]], 0.006, 4), steel);      // spreader
    }
    for (let i = 0; i < 4; i++) { const k = (i + 1) / 5, y = k * top[1] - 0.02, z = 0.42 + (top[2] + 0.04 - 0.42) * k; K.add(slatFlat(0.48 - k * 0.08, 0.11, 0.025, K.r), wood, [0, y, z - 0.01]); nails(K, [[0.22 - k * 0.04, y + 0.005, z], [-0.22 + k * 0.04, y + 0.005, z]], 0.005, C(PAL.iron, "metal"), "x"); }
    for (const s of [-1, 1]) K.add(beam([s * 0.18, 1.05, -0.2], [s * 0.18, 1.2, -0.13], 0.02, 0.02), wood);
    K.add(bbox(0.5, 0.035, 0.22, 0.008), wood, [0, top[1], -0.01]);
    if (K.chance(0.6)) { K.add(cyl(0.09, 0.08, 0.12, 12), C(K.pick(["#4f6a8a", "#c9a259", "#a8463a"]), "enamel"), [0.08, top[1] + 0.035, -0.02]); K.add(cyl(0.085, 0.085, 0.004, 12), C(PAL.cream, "paint"), [0.08, top[1] + 0.15, -0.02]); }
    return K.done();
  },
});

def({
  id: "prop_tool_tote", name: "Carpenter's wooden tool tote with tools", tags: ["toolbox", "tool", "workshop", "carryable", "storytelling"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["any"], size: [0.62, 0.42, 0.3],
  materials: ["mat_wood_pine_boards", "mat_wood_oak_planks", "mat_metal_brushed"],
  anchors: [grip("grip_handle", [0, 0.31, 0], [0, -1, 0], "hang", "x")],
  build: (K) => {
    const wood = mat("mat_wood_pine_boards"), hw = mat("mat_wood_oak_planks"), steel = mat("mat_metal_brushed"), L = 0.56, D = 0.24;
    K.add(bbox(L, 0.018, D, 0.004), wood, [0, 0, 0]);
    for (const s of [-1, 1]) K.add(slatEdge(L, 0.14, 0.016, K.r), wood, [0, 0.085, s * (D / 2 - 0.008)]);
    for (const s of [-1, 1]) K.add(extrude([[-D / 2, 0], [D / 2, 0], [D / 2, 0.16], [0.04, 0.3], [-0.04, 0.3], [-D / 2, 0.16]], 0.018, 0.004).rotateY(PI / 2), wood, [s * (L / 2 - 0.009), 0.01, 0]);
    K.add(slatEdge(L - 0.03, 0.2, 0.012, K.r), wood, [0, 0.11, 0]);
    K.add(cylX(0.016, 0.016, L - 0.02, 10), hw, [0, 0.31, 0]);
    nails(K, [[L / 2 + 0.001, 0.05, 0.08], [L / 2 + 0.001, 0.05, -0.08], [-L / 2 - 0.001, 0.05, 0.08], [-L / 2 - 0.001, 0.05, -0.08]], 0.005, C(PAL.iron, "metal"), "x");
    // tools: hammer, saw handle + blade, screwdrivers, folding rule
    const hm = new THREE.Group(); hm.position.set(-0.14, 0.12, 0.06); hm.rotation.set(0.25, 0.1, 0.35); K.g.add(hm);
    K.add(cyl(0.013, 0.015, 0.28, 8), hw, [0, 0, 0], undefined, hm); K.add(bbox(0.11, 0.03, 0.03, 0.006), C("#4a4a4e", "metal"), [0.02, 0.27, 0], undefined, hm);
    K.add(bbox(0.36, 0.15, 0.003, 0.001), steel, [0.04, 0.12, -0.065], [0, 0, 0.12]);
    K.add(extrude([[0, 0], [0.11, 0], [0.11, 0.09], [0.02, 0.1], [0, 0.06]], 0.025, 0.006), C("#8a4a2a", "enamel"), [0.2, 0.2, -0.065], [0, 0, 0.12]);
    for (let i = 0; i < 2; i++) { const g = new THREE.Group(); g.position.set(0.12 + i * 0.05, 0.12, 0.07); g.rotation.set(-0.2, 0, -0.15 + i * 0.3); K.g.add(g); K.add(cyl(0.004, 0.004, 0.14, 6), steel, [0, 0, 0], undefined, g); K.add(cyl(0.014, 0.012, 0.09, 8), C(K.pick(["#c9a259", "#a8463a", "#4f6a8a"]), "plastic"), [0, 0.12, 0], undefined, g); }
    K.add(bbox(0.16, 0.012, 0.022, 0.002), C("#d8c890", "paint"), [-0.05, 0.026, 0.0], [0, 0.4, 0]);
    return K.done();
  },
});

/** long-handled garden tool, head at the bottom; origin at the BOTTOM of the head, shaft up along +y */
const gardenTool = (K: Kit, kind: "shovel" | "rake" | "fork" | "broom", len = 1.45) => {
  const g = new THREE.Group(), shaft = mat("mat_wood_oak_planks"), steel = C(K.pick(["#5a5a5e", "#6a5a50"]), "metal");
  const h0 = kind === "shovel" ? 0.3 : 0.1;
  K.add(cyl(0.017, 0.017, len - h0, 8), shaft, [0, h0, 0], undefined, g);
  if (kind === "shovel") {
    K.add(extrude([[-0.12, 0.05], [-0.11, 0.2], [-0.04, 0.27], [0.04, 0.27], [0.11, 0.2], [0.12, 0.05], [0, 0]], 0.012, 0.004), steel, [0, 0, 0], undefined, g);
    K.add(cyl(0.022, 0.03, 0.1, 8), steel, [0, 0.24, 0], undefined, g);
    K.add(tube([[-0.06, len - 0.02, 0], [-0.06, len + 0.12, 0], [0.06, len + 0.12, 0], [0.06, len - 0.02, 0]], 0.012, 5), shaft, undefined, undefined, g);
  } else if (kind === "rake") {
    K.add(cylX(0.012, 0.012, 0.42, 6), steel, [0, 0.1, 0], undefined, g);
    for (let i = 0; i < 12; i++) K.add(tube([[-0.2 + i * 0.0364, 0.1, 0], [-0.2 + i * 0.0364, 0.04, 0.02], [-0.2 + i * 0.0364, 0, 0.04]], 0.004, 3), steel, undefined, undefined, g);
  } else if (kind === "fork") {
    K.add(tube([[-0.09, 0.0, 0.02], [-0.09, 0.2, 0], [-0.05, 0.27, 0], [0.0, 0.29, 0], [0.05, 0.27, 0], [0.09, 0.2, 0], [0.09, 0.0, 0.02]], 0.007, 4), steel, undefined, undefined, g);
    K.add(rod([0, 0.29, 0], [0, 0.0, 0.02], 0.007, 0.006, 4), steel, undefined, undefined, g);
  } else {
    K.add(bbox(0.32, 0.06, 0.07, 0.01), mat("mat_wood_pine_boards"), [0, 0.1, 0], undefined, g);
    K.add(bbox(0.3, 0.1, 0.06, 0.02), C("#b8a070", "fabric"), [0, 0.0, 0], undefined, g);
  }
  return g;
};

def({
  id: "prop_garden_tool_rack", name: "Garden tool rack (shovel, rake, fork, broom)", tags: ["tools", "garden", "farm", "shed", "storytelling"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["rural", "suburban", "school"], size: [1.42, 1.5, 0.4],
  materials: ["mat_wood_weathered", "mat_wood_oak_planks", "mat_wood_pine_boards"],
  anchors: [grip("grip_shovel", [-0.45, 1.1, 0.02], [0, 0, -1], "hold", "y"), grip("grip_rake", [-0.15, 1.1, 0.02], [0, 0, -1], "hold", "y")],
  build: (K) => {
    const wood = mat("mat_wood_weathered");
    for (const x of [-0.65, 0.65]) { K.add(post(1.4, 0.08, 0.08, K.r), wood, [x, 0, -0.12]); K.add(beam([x, 0, 0.18], [x, 0.5, -0.1], 0.06, 0.05), wood); }
    K.add(slatEdge(1.42, 0.1, 0.035, K.r), wood, [0, 1.3, -0.07]);
    K.add(slatEdge(1.42, 0.08, 0.035, K.r), wood, [0, 0.3, -0.07]);
    for (let i = 0; i < 5; i++) K.add(cylZ(0.012, 0.012, 0.1, 6), wood, [-0.52 + i * 0.26, 1.31, -0.02]);
    const kinds = ["shovel", "rake", "fork", "broom"] as const;
    const order = [...kinds].sort(() => 0).map((k, i) => kinds[(i + Math.floor(K.r() * 4)) % 4]);
    order.forEach((k, i) => {
      const t = gardenTool(K, k, 1.45), down = k === "rake" || k === "fork" || K.chance(0.5);
      if (down) { t.position.set(-0.45 + i * 0.3, 0, 0.12); t.rotation.x = -0.1; }
      else { t.rotation.z = PI; t.position.set(-0.45 + i * 0.3, 1.62, 0.02); }
      K.g.add(t);
    });
    return K.done();
  },
});

def({
  id: "prop_sawhorses_plank", name: "Pair of sawhorses with plank and handsaw", tags: ["sawhorse", "workshop", "construction", "carpentry", "storytelling"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["rural", "suburban", "industrial", "any"], size: [1.75, 0.72, 0.6],
  materials: ["mat_wood_pine_boards", "mat_wood_oak_planks", "mat_metal_brushed"],
  anchors: [useA("saw", [0.3, 0, 0.55], [0, 0, -1], "saw_plank", { workY: 0.66 }), placeA("place_plank", [0, 0.68, 0], 1.6, 0.25), sitA("sit_plank", [-0.45, 0.68, 0.05])],
  build: (K) => {
    const wood = mat("mat_wood_pine_boards");
    for (const x of [-0.55, 0.55]) {
      K.add(slatEdge(0.7, 0.09, 0.07, K.r).rotateY(PI / 2), wood, [x, 0.595, 0]);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.add(beam([x + sx * 0.08, 0.6, sz * 0.25], [x + sx * 0.22, 0, sz * 0.3], 0.06, 0.035), wood);
      for (const sx of [-1, 1]) K.add(extrude([[-0.27, 0], [0.27, 0], [0.24, 0.18], [-0.24, 0.18]], 0.018, 0.004).rotateY(PI / 2), wood, [x + sx * 0.14, 0.2, 0]);
    }
    K.add(slatFlat(1.7, 0.24, 0.035, K.r), mat("mat_wood_oak_planks"), [K.j(0.05), 0.66, K.j(0.03)], [0, K.j(0.04), 0]);
    // pencil line + handsaw resting on the plank
    K.add(bbox(0.004, 0.002, 0.22), C("#3a3a40", "matte"), [0.32, 0.679, 0]);
    const saw = new THREE.Group(); saw.position.set(0.2, 0.68, 0.05); saw.rotation.y = 0.5; K.g.add(saw);
    K.add(extrude([[0, 0], [0.5, 0.03], [0.5, 0.1], [0, 0.14]], 0.002, 0).rotateX(PI / 2), mat("mat_metal_brushed"), [0, 0.003, 0], undefined, saw);
    K.add(extrude([[0, 0], [0.12, 0], [0.12, 0.1], [0.02, 0.12], [0, 0.07]], 0.025, 0.006).rotateX(PI / 2), C("#8a4a2a", "enamel"), [-0.11, 0.012, 0.02], undefined, saw);
    void cylX; void torus; void lathe;
    return K.done();
  },
});
