// Industrial equipment and travel objects: oil drum, pallet of sacks, gas cylinder rack, pipe manifold with valves,
// pillar drill press; vintage suitcase, steamer trunk, direction signpost.
import * as THREE from "three";
import { Kit, def, C, PAL, mat, post, bbox, cyl, lathe, tube, extrude, blobGeo, torus, hoop, rod, beam, slatFlat, slatEdge, cylX, cylZ, sphere, nails, along, sitA, useA, grip, placeA, PI, TAU } from "./kit";
import type { V3 } from "../core/types";

/** 55-gallon steel drum: rolled hoops, chimes, bungs; origin bottom centre */
const drum = (K: Kit, col: string, rusty: boolean, parent: THREE.Object3D) => {
  const sg = K.seg(22), R = 0.29, H = 0.88, paint = C(col, "enamel");
  K.add(lathe([[0.001, 0.01], [R - 0.01, 0.01], [R, 0.0], [R + 0.008, 0.02], [R, 0.04], [R, H - 0.04], [R + 0.008, H - 0.02], [R, H], [R - 0.01, H - 0.01], [0.001, H - 0.01]], sg), paint, undefined, undefined, parent);
  for (const y of [0.29, 0.59]) K.add(torus(R + 0.004, 0.012, 5, sg), paint, [0, y, 0], undefined, parent);
  if (rusty) { K.add(hoop(R + 0.003, 0.16, 0.002, sg), mat("mat_metal_rust"), [0, 0.03, 0], undefined, parent); K.add(torus(R + 0.004, 0.0125, 5, sg), mat("mat_metal_rust"), [0, H - 0.015, 0], undefined, parent); }
  for (const [x, z, r] of [[0.17, 0.06, 0.03], [-0.15, -0.1, 0.02]] as const) K.add(cyl(r, r, 0.012, 6), C("#8a8c90", "metal"), [x, H - 0.012, z], undefined, parent);
  if (!K.far) K.add(hoop(R + 0.002, 0.07, 0.001, sg), C("#cfc3a6", "matte"), [0, 0.42, 0], undefined, parent);   // stencil band
};

def({
  id: "prop_oil_drum", name: "Steel oil drum (55 gal)", tags: ["drum", "barrel", "industrial", "harbour", "garage", "carryable"],
  periods: ["early20c", "midcentury", "modern"], regions: ["global"], settings: ["industrial", "urban", "coastal", "military"], size: [0.6, 0.89, 0.6],
  materials: ["mat_metal_rust"],
  anchors: [grip("grip_chime_l", [-0.28, 0.87, 0], [1, 0, 0], "two_hand", "z", { pair: "grip_chime_r" }), grip("grip_chime_r", [0.28, 0.87, 0], [-1, 0, 0], "two_hand", "z", { pair: "grip_chime_l" }), placeA("place_top", [0, 0.89, 0], 0.45, 0.45)],
  build: (K) => { drum(K, K.pick(["#3f5a8a", "#a8463a", "#3f6a4a", "#c9a259", "#5a5a5e"]), K.chance(0.6), K.g); K.g.rotation.y = K.r() * TAU; return K.done(); },
});

/** shipping pallet: 3 stringers, 7 top boards, 3 bottom boards; origin bottom centre, top at y = 0.144 */
export const pallet = (K: Kit, w = 1.2, d = 1.0, wood = mat("mat_wood_pine_boards"), parent: THREE.Object3D = K.g) => {
  for (let i = 0; i < 3; i++) K.add(slatFlat(d, 0.1, 0.022, K.r).rotateY(PI / 2), wood, [-w / 2 + 0.05 + i * (w / 2 - 0.05), 0.011, 0], undefined, parent);
  for (let i = 0; i < 3; i++) K.add(bbox(0.1, 0.1, d, 0.005), wood, [-w / 2 + 0.05 + i * (w / 2 - 0.05), 0.022, 0], undefined, parent);
  for (let i = 0; i < 7; i++) { const z = -d / 2 + 0.05 + i * ((d - 0.1) / 6); K.add(slatFlat(w, 0.1, 0.022, K.r), wood, [K.j(0.005), 0.133, z], [0, K.j(0.01), 0], parent); if (K.fine) nails(K, [-w / 2 + 0.05, 0, w / 2 - 0.05].map((x) => [x, 0.145, z] as V3), 0.005, C(PAL.iron, "metal"), "y", parent); }
};

def({
  id: "prop_pallet_sacks", name: "Pallet stacked with flour / feed sacks", tags: ["pallet", "sack", "warehouse", "industrial", "market", "harbour", "mill"],
  periods: ["early20c", "midcentury", "modern"], regions: ["global"], settings: ["industrial", "urban", "coastal", "rural"], size: [1.25, 0.75, 1.05],
  materials: ["mat_wood_pine_boards", "mat_fabric_canvas"],
  anchors: [grip("grip_sack", [0.25, 0.7, 0.2], [0, -1, 0], "two_hand", "x"), sitA("sit_sacks", [0, 0.72, 0.3])],
  build: (K) => {
    pallet(K);
    const cv = mat("mat_fabric_canvas"), band = C(K.pick(["#3f5a8a", "#a8463a", "#3f6a4a"]), "matte");
    const sack = (x: number, y: number, z: number, ry: number) => {
      const g = bbox(0.52, 0.16, 0.36, 0.07, 2), p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i); const bulge = 1 + 0.06 * Math.cos((px / 0.26) * PI * 0.5) * Math.cos((pz / 0.18) * PI * 0.5); p.setXYZ(i, px, py * bulge, pz); }
      g.computeVertexNormals();
      const m = K.add(g, cv, [x, y, z], [0, ry, 0]);
      if (!K.far) K.add(bbox(0.04, 0.12, 0.365, 0.01), band, [x + Math.cos(ry) * 0.1, y + 0.02, z - Math.sin(ry) * 0.1], [0, ry, 0]);
      return m;
    };
    let y = 0.144;
    for (let layer = 0; layer < 3; layer++) {
      const alt = layer % 2 === 1;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        if (layer === 2 && K.chance(0.35)) continue;
        if (alt) sack(-0.29 + j * 0.56 + K.j(0.02), y, -0.22 + i * 0.44 + K.j(0.02), K.j(0.06));
        else sack(-0.29 + i * 0.56 + K.j(0.02), y, -0.22 + j * 0.44 + K.j(0.02), K.j(0.06));
      }
      y += 0.165;
    }
    return K.done();
  },
});

def({
  id: "prop_gas_cylinders", name: "Gas cylinders chained in a rack", tags: ["gas", "cylinder", "industrial", "workshop", "lab", "hospital"],
  periods: ["early20c", "midcentury", "modern"], regions: ["global"], settings: ["industrial", "urban"], size: [0.95, 1.5, 0.45],
  materials: ["mat_metal_painted_green", "mat_metal_brushed"],
  anchors: [useA("valve", [0, 0, 0.6], [0, 0, -1], "open_valve", { handY: 1.4 })],
  build: (K) => {
    const frame = mat("mat_metal_painted_green"), steel = mat("mat_metal_brushed"), sg = K.seg(16);
    for (const x of [-0.45, 0.45]) { K.add(bbox(0.04, 1.2, 0.04, 0.005), frame, [x, 0, -0.18]); K.add(beam([x, 0, 0.15], [x, 0.5, -0.17], 0.035, 0.035), frame); }
    for (const y of [0.4, 1.0]) K.add(bbox(0.94, 0.04, 0.04, 0.005), frame, [0, y, -0.18]);
    K.add(bbox(0.94, 0.03, 0.36, 0.005), frame, [0, 0, -0.02]);
    const cols = ["#3f5a8a", "#a8463a", "#3f6a4a", "#8a8c90", "#c9a259"];
    for (let i = 0; i < 3; i++) {
      const x = -0.28 + i * 0.28, c = C(K.pick(cols), "enamel"), h = 1.25 + K.j(0.04), g = new THREE.Group(); g.position.set(x, 0.03, -0.02); g.rotation.set(K.j(0.02), K.r() * TAU, K.j(0.02)); K.g.add(g);
      K.add(lathe([[0.001, 0], [0.1, 0], [0.11, 0.03], [0.11, h - 0.12], [0.09, h - 0.05], [0.05, h - 0.01], [0.03, h], [0.001, h]], sg), c, undefined, undefined, g);
      K.add(hoop(0.111, 0.04, 0.002, sg), C(PAL.cream, "paint"), [0, h - 0.2, 0], undefined, g);
      K.add(cyl(0.022, 0.022, 0.08, 8), mat("mat_metal_brass"), [0, h, 0], undefined, g);
      K.add(cylX(0.012, 0.012, 0.07, 6), mat("mat_metal_brass"), [0.03, h + 0.05, 0], undefined, g);
      K.add(cyl(0.025, 0.025, 0.012, 10), steel, [0, h + 0.08, 0], undefined, g);
    }
    // chains across the cylinders
    for (const y of [0.42, 1.02]) K.add(tube([[-0.45, y, -0.16], [-0.3, y - 0.02, 0.1], [0, y - 0.03, 0.115], [0.3, y - 0.02, 0.1], [0.45, y, -0.16]], 0.006, 4), steel);
    return K.done();
  },
});

/** pipe flange with bolts (axis y), origin at its centre */
const flange = (K: Kit, r: number, parent: THREE.Object3D, pos: V3, rot: V3 = [0, 0, 0]) => {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g);
  K.add(cyl(r * 1.7, r * 1.7, 0.03, 12), C("#5a5a5e", "metal"), [0, -0.015, 0], undefined, g);
  if (!K.far) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; K.add(cyl(0.008, 0.008, 0.045, 6), C(PAL.iron, "metal"), [Math.sin(a) * r * 1.45, -0.022, Math.cos(a) * r * 1.45], undefined, g); }
};
/** gate valve with handwheel; stem along +y from `pos` */
const valve = (K: Kit, r: number, parent: THREE.Object3D, pos: V3, wheelCol: string) => {
  const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
  K.add(bbox(r * 2.6, r * 2.4, r * 2.6, r * 0.5), C("#4a4a4e", "metal"), [0, -r * 1.2, 0], undefined, g);
  K.add(cyl(0.012, 0.012, 0.22, 6), C(PAL.chrome, "metal"), [0, r * 1.2, 0], undefined, g);
  K.add(torus(0.1, 0.012, 5, K.seg(18)), C(wheelCol, "enamel"), [0, r * 1.2 + 0.2, 0], undefined, g);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.3; K.add(rod([0, r * 1.2 + 0.2, 0], [Math.sin(a) * 0.1, r * 1.2 + 0.2, Math.cos(a) * 0.1], 0.007, 0.007, 4), C(wheelCol, "enamel"), undefined, undefined, g); }
};

def({
  id: "prop_pipe_manifold", name: "Pipe manifold with gate valves and gauge", tags: ["pipes", "valve", "industrial", "factory", "boiler", "storytelling"],
  periods: ["industrial", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["industrial"], size: [1.7, 1.55, 0.6],
  materials: ["mat_concrete_cast", "mat_metal_painted_green", "mat_metal_rust"],
  anchors: [useA("turn_valve_a", [-0.45, 0, 0.55], [0, 0, -1], "turn_valve", { handY: 1.05 }), useA("read_gauge", [0.4, 0, 0.6], [0, 0, -1], "read_gauge", { lookY: 1.35 })],
  build: (K) => {
    const pipe = K.chance(0.5) ? mat("mat_metal_painted_green") : C(K.pick(["#8a6a4a", "#6a7a8a", "#a8463a"]), "enamel"), rp = 0.06;
    K.add(bbox(1.7, 0.1, 0.55, 0.02), mat("mat_concrete_cast"), [0, 0, 0]);
    for (const x of [-0.6, 0.0, 0.6]) {
      K.add(cyl(rp, rp, 1.0, K.seg(12)), pipe, [x, 0.1, 0]);
      flange(K, rp, K.g, [x, 0.13, 0]); flange(K, rp, K.g, [x, 0.75, 0]);
      K.add(lathe([[0.001, 0], [rp * 1.2, 0], [rp * 1.2, 0.07], [0.001, 0.07]], 12), pipe, [x, 1.1, 0]);
    }
    K.add(cylX(rp, rp, 1.32, K.seg(12)), pipe, [0, 1.17, 0]);
    for (const x of [-0.6, 0.6]) K.add(sphere(rp * 1.18, 10, 8), pipe, [x, 1.17, 0]);
    K.add(cylZ(rp * 0.8, rp * 0.8, 0.45, K.seg(10)), pipe, [0, 1.17, -0.22]);
    valve(K, rp, K.g, [-0.6, 0.55, 0], "#a8463a"); valve(K, rp, K.g, [0.6, 0.55, 0], K.pick(["#a8463a", "#c9a259"]));
    // pressure gauge on a riser
    K.add(cyl(0.012, 0.012, 0.2, 6), C(PAL.chrome, "metal"), [0.3, 1.17, 0]);
    K.add(cylZ(0.08, 0.08, 0.05, 16), mat("mat_metal_brass"), [0.3, 1.43, 0.0]);
    K.add(cylZ(0.068, 0.068, 0.006, 16), C(PAL.cream, "ceramic"), [0.3, 1.43, 0.027]);
    K.add(bbox(0.006, 0.055, 0.004), C(PAL.dark, "matte"), [0.3, 1.43, 0.032], [0, 0, K.range(-1.2, 1.2)]);
    if (K.chance(0.6)) K.add(hoop(rp + 0.002, 0.25, 0.002, 12), mat("mat_metal_rust"), [0, 0.15, 0]);
    // warning tag on the left valve
    K.add(bbox(0.08, 0.12, 0.004, 0.002), C("#c9a259", "paint"), [-0.6, 0.6, 0.09], [0, 0, 0.1]);
    return K.done();
  },
});

def({
  id: "prop_drill_press", name: "Floor-standing pillar drill press", tags: ["machine", "drill", "workshop", "factory", "industrial"],
  periods: ["industrial", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["industrial", "school"], size: [0.6, 1.7, 0.85],
  materials: ["mat_metal_brushed"],
  anchors: [useA("operate", [0, 0, 0.6], [0, 0, -1], "drill", { handY: 1.1 }), grip("grip_feed", [0.28, 1.2, 0.12], [0, 0, -1], "hold", "x")],
  build: (K) => {
    const paint = C(K.pick(["#5a7a6a", "#4f6a8a", "#6a6a60", "#7a5a40"]), "enamel"), steel = mat("mat_metal_brushed"), sg = K.seg(16);
    K.add(bbox(0.46, 0.07, 0.6, 0.02), paint, [0, 0, 0.02]);
    K.add(bbox(0.3, 0.012, 0.3, 0.004), steel, [0, 0.07, 0.12]);
    K.add(cyl(0.045, 0.045, 1.5, sg), steel, [0, 0.07, -0.18]);
    K.add(cyl(0.07, 0.07, 0.08, sg), paint, [0, 0.07, -0.18]);
    // table on a collar arm
    K.add(cyl(0.065, 0.065, 0.1, sg), paint, [0, 0.72, -0.18]);
    K.add(bbox(0.08, 0.06, 0.26, 0.01), paint, [0, 0.72, -0.05]);
    K.add(cyl(0.17, 0.17, 0.04, K.seg(20)), paint, [0, 0.76, 0.1]);
    if (!K.far) for (const x of [-0.05, 0.05]) K.add(bbox(0.016, 0.008, 0.3), C(PAL.dark, "matte"), [x, 0.797, 0.1]);
    // head, motor, belt guard
    K.add(bbox(0.26, 0.28, 0.42, 0.04), paint, [0, 1.2, -0.06]);
    K.add(cylZ(0.11, 0.11, 0.26, sg), paint, [0, 1.3, -0.34]);
    K.add(cylZ(0.09, 0.09, 0.02, sg), C("#3a3a3e", "metal"), [0, 1.3, -0.48]);
    K.add(extrude([[-0.15, 0], [0.15, 0], [0.15, 0.09], [-0.15, 0.09]], 0.62, 0.03).rotateY(PI / 2).scale(1, 1, 1), paint, [0, 1.48, -0.17]);
    // quill, chuck, bit
    K.add(cyl(0.03, 0.03, 0.12, 12), steel, [0, 1.08, 0.08]);
    K.add(lathe([[0.03, 0.0], [0.035, -0.02], [0.025, -0.08], [0.01, -0.1]], 12), steel, [0, 1.08, 0.08]);
    K.add(cyl(0.004, 0.004, 0.1, 6), C("#3a3a3e", "metal"), [0, 0.88, 0.08]);
    // feed handles
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; const e: V3 = [0.16 + Math.cos(a) * 0.0, 1.2 + Math.sin(a) * 0.17, 0.05 + Math.cos(a) * 0.17]; K.add(rod([0.14, 1.2, 0.05], e, 0.009, 0.009, 6), steel); K.add(sphere(0.022, 8, 6), C(PAL.dark, "plastic"), e); }
    K.add(cylX(0.04, 0.04, 0.04, 12), steel, [0.14, 1.2, 0.05]);
    K.add(bbox(0.04, 0.06, 0.02, 0.006), C("#a8463a", "plastic"), [0.1, 1.28, 0.15]);    // switch
    K.add(bbox(0.12, 0.05, 0.004, 0.002), C(PAL.cream, "paint"), [0, 1.36, 0.152]);       // maker plate
    return K.done();
  },
});

def({
  id: "prop_suitcase_vintage", name: "Vintage strapped suitcase", tags: ["suitcase", "luggage", "travel", "carryable", "storytelling"],
  periods: ["early20c", "midcentury"], regions: ["global"], settings: ["any"], size: [0.62, 0.5, 0.21],
  materials: ["mat_leather_brown", "mat_metal_brass"],
  anchors: [grip("grip_handle", [0, 0.485, 0], [0, -1, 0], "hang", "x")],
  build: (K) => {
    const shell = K.chance(0.5) ? mat("mat_leather_brown") : C(K.pick(["#8a5a3a", "#5a6a7a", "#7a3f3a", "#b8956a"]), "fabric"), brass = mat("mat_metal_brass"), L = 0.6, H = 0.42, D = 0.19;
    K.add(bbox(L, H, D, 0.03, 2), shell, [0, 0.01, 0]);
    K.add(bbox(L + 0.006, 0.014, D + 0.006, 0.004), C("#4a3020", "matte"), [0, 0.01 + H * 0.5, 0]);     // lid seam band
    for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) K.add(bbox(0.05, 0.05, 0.05, 0.012), brass, [x * (L / 2 - 0.02), 0.002 + y * (H - 0.04), z * (D / 2 - 0.02)]);
    for (const x of [-0.18, 0.18]) {
      K.add(tube([[x, 0.012, D / 2 + 0.004], [x, H + 0.012, D / 2 + 0.004], [x, H + 0.016, 0], [x, H + 0.012, -D / 2 - 0.004], [x, 0.012, -D / 2 - 0.004]], 0.004, 3).scale(1, 1, 1), C("#5a3a22", "matte"));
      K.add(bbox(0.05, 0.03, 0.012, 0.004), brass, [x, H * 0.78, D / 2 + 0.008]);
    }
    for (const x of [-0.08, 0.08]) K.add(bbox(0.035, 0.025, 0.014, 0.004), brass, [x, H + 0.01, 0]);
    K.add(tube([[-0.07, H + 0.02, 0], [-0.05, H + 0.07, 0], [0.05, H + 0.07, 0], [0.07, H + 0.02, 0]], 0.012, 6), C("#4a3020", "matte"));
    if (!K.far) for (let i = 0; i < 2 + Math.floor(K.r() * 3); i++) K.add(bbox(K.range(0.08, 0.12), K.range(0.06, 0.09), 0.003, 0.002), C(K.pick(["#e3d6bd", "#c9a259", "#7fa8b8", "#c97a5a"]), "matte"), [K.range(-0.22, 0.22), K.range(0.08, 0.32), D / 2 + 0.003], [0, 0, K.j(0.3)]);
    return K.done();
  },
});

def({
  id: "prop_steamer_trunk", name: "Steamer trunk with slats and leather handles", tags: ["trunk", "luggage", "travel", "attic", "storage", "storytelling"],
  periods: ["victorian", "early20c"], regions: ["global"], settings: ["interior", "any"], size: [0.95, 0.62, 0.58],
  materials: ["mat_wood_oak_planks", "mat_metal_brass", "mat_leather_brown", "mat_fabric_canvas"],
  anchors: [sitA("sit", [0, 0.6, 0.05]), grip("grip_l", [-0.5, 0.42, 0], [1, 0, 0], "two_hand", "z", { pair: "grip_r" }), grip("grip_r", [0.5, 0.42, 0], [-1, 0, 0], "two_hand", "z", { pair: "grip_l" }), useA("open_lid", [0, 0, 0.55], [0, 0, -1], "open_lid")],
  build: (K) => {
    const cover = C(K.pick(["#3f5a6a", "#6a3a32", "#4f5a3a", "#5a4a3a"]), "fabric"), wood = mat("mat_wood_oak_planks"), brass = mat("mat_metal_brass"), L = 0.9, H = 0.56, D = 0.52;
    K.add(bbox(L, H, D, 0.015), cover, [0, 0.01, 0]);
    // wooden slats: horizontal bands + vertical battens
    for (const y of [0.05, 0.32, 0.5]) for (const s of [-1, 1]) K.add(slatEdge(L + 0.01, 0.06, 0.016, K.r), wood, [0, y + 0.03, s * (D / 2 + 0.006)]);
    for (const x of [-0.25, 0.25]) for (const s of [-1, 1]) K.add(slatEdge(H - 0.02, 0.06, 0.018, K.r).rotateZ(PI / 2), wood, [x, 0.02 + (H - 0.02) / 2, s * (D / 2 + 0.014)]);
    for (const x of [-0.25, 0.25]) K.add(slatFlat(D + 0.02, 0.06, 0.016, K.r).rotateY(PI / 2), wood, [x, H + 0.018, 0]);
    // lid line, corners, lock, handles
    K.add(bbox(L + 0.01, 0.012, D + 0.01, 0.003), C("#2e2a2c", "matte"), [0, 0.4, 0]);
    for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) K.add(bbox(0.07, 0.07, 0.07, 0.01), brass, [x * (L / 2 - 0.025), 0.005 + y * (H - 0.06), z * (D / 2 - 0.025)]);
    K.add(bbox(0.08, 0.1, 0.02, 0.006), brass, [0, 0.36, D / 2 + 0.02]);
    for (const s of [-1, 1]) { K.add(tube([[s * (L / 2 + 0.005), 0.42, -0.08], [s * (L / 2 + 0.05), 0.4, 0], [s * (L / 2 + 0.005), 0.42, 0.08]], 0.012, 5), mat("mat_leather_brown")); for (const z of [-0.09, 0.09]) K.add(bbox(0.012, 0.05, 0.04, 0.004), brass, [s * (L / 2 + 0.006), 0.42, z]); }
    if (!K.far) nails(K, along([-L / 2 + 0.05, 0.08, D / 2 + 0.015], [L / 2 - 0.05, 0.08, D / 2 + 0.015], 9), 0.006, brass);
    return K.done();
  },
});

def({
  id: "prop_signpost_arrows", name: "Direction signpost with arrow boards", tags: ["signpost", "sign", "travel", "crossroads", "village", "rural", "storytelling"],
  periods: ["medieval", "renaissance", "victorian", "early20c", "midcentury"], regions: ["global"], settings: ["rural", "wild", "mountain", "coastal"], size: [1.2, 2.4, 0.8],
  materials: ["mat_wood_weathered", "mat_stone_rubble"],
  anchors: [{ id: "read", kind: "look", pos: [0, 1.8, 0] }, { id: "stand", kind: "stand", pos: [0.3, 0, 0.8], dir: [0, 0, -1] }],
  build: (K) => {
    const wood = mat("mat_wood_weathered"), board = C(K.pick(["#d8c8a0", "#c9b48a", "#e3d6bd"]), "paint");
    K.add(post(2.3, 0.11, 0.11, K.r), wood, [0, 0, 0]);
    K.add(cyl(0.001, 0.1, 0.1, 4).rotateY(PI / 4), wood, [0, 2.3, 0]);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + K.j(0.3); K.add(blobGeo(K.range(0.1, 0.15), 1, 0.3, K.r, [1.2, 0.7, 1], true), mat("mat_stone_rubble"), [Math.sin(a) * 0.2, 0.04, Math.cos(a) * 0.2]); }
    const n = 3 + Math.floor(K.r() * 2);
    for (let i = 0; i < n; i++) {
      const y = 2.05 - i * 0.24, yaw = K.r() * TAU, len = K.range(0.55, 0.7), right = K.chance(0.5) ? 1 : -1;
      const g = new THREE.Group(); g.position.set(0, y, 0); g.rotation.y = yaw; g.rotation.z = K.j(0.04); K.g.add(g);
      const pts: [number, number][] = [[0.02, -0.075], [len - 0.1, -0.075], [len, 0], [len - 0.1, 0.075], [0.02, 0.075]];
      K.add(extrude(pts.map(([x, yy]) => [x * right, yy] as [number, number]), 0.025, 0.004), board, [0, 0, 0.07], undefined, g);
      K.add(extrude(pts.map(([x, yy]) => [x * right * 1.02 - right * 0.004, yy * 1.18] as [number, number]), 0.02, 0.003), wood, [0, 0, 0.06], undefined, g);
      if (!K.far) for (let l = 0; l < 2; l++) K.add(bbox(len * K.range(0.4, 0.6), 0.018, 0.004, 0.001), C("#3a2e28", "matte"), [right * len * 0.45, 0.022 - l * 0.044, 0.085], undefined, g);
      nails(K, [[right * 0.06, 0, 0.087]], 0.007, C(PAL.iron, "metal"), "z", g);
    }
    return K.done();
  },
});

void [cylX, rod, beam, sitA];
