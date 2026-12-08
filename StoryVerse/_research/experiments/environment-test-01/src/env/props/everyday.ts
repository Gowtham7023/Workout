// Everyday street & park props: mailbox, park bench, slatted litter bin, Victorian street lamp, fire hydrant,
// newspaper vending box, bus stop sign.
import * as THREE from "three";
import { def, C, PAL, mat, post, bbox, cyl, lathe, tube, extrude, torus, hoop, rod, beam, slatFlat, slatUp, archPts, cylX, cylZ, sphere, nails, along, glassMat, sitA, useA, grip, PI, TAU } from "./kit";

const IRON = () => C(PAL.iron, "enamel");

def({
  id: "prop_mailbox_rural", name: "Rural curbside mailbox on a timber post", tags: ["mailbox", "street", "everyday", "suburban", "rural", "storytelling"],
  periods: ["early20c", "midcentury", "modern"], regions: ["north_america"], settings: ["suburban", "rural"], size: [0.28, 1.3, 0.62],
  materials: ["mat_wood_weathered"],
  anchors: [useA("open_door", [0, 1.12, 0.62], [0, 0, -1], "open_mailbox"), { id: "stand", kind: "stand", pos: [0, 0, 0.75], dir: [0, 0, -1] }],
  build: (K) => {
    const body = K.pick(["#4f6a8a", "#a8463a", "#4b5a52", "#8f8a80", "#3f4a5a"]), wood = mat("mat_wood_weathered");
    const pst = K.add(post(1.02, 0.095, 0.095, K.r), wood); pst.rotation.z = K.j(0.02);
    K.add(bbox(0.13, 0.05, 0.5, 0.006), wood, [0, 0.99, 0.04]);                        // support board
    K.add(beam([0, 0.75, 0.04], [0, 0.98, 0.2], 0.05, 0.04), wood);                      // knee brace
    const box = extrude(archPts(0.22, 0.25, 12), 0.5, 0.008); K.add(box, C(body, "enamel"), [0, 1.025, 0.05]);
    K.add(extrude(archPts(0.235, 0.265, 12), 0.018, 0.004), C(body, "enamel"), [0, 1.018, 0.305]); // door
    K.add(bbox(0.05, 0.02, 0.03, 0.006), C(PAL.chrome, "metal"), [0, 1.2, 0.322]);       // latch
    // ribs along the barrel
    for (const z of [-0.1, 0.12]) K.add(torus(0.111, 0.004, 4, 12, PI).rotateX(-PI / 2).rotateY(0).translate(0, 1.025 + 0.25 - 0.111, z), C(body, "enamel"));
    // red flag (up or down by seed)
    const up = K.chance(0.5), flag = new THREE.Group(); flag.position.set(0.118, 1.12, -0.12); flag.rotation.x = up ? 0 : -PI / 2 + 0.1;
    K.add(bbox(0.012, 0.2, 0.025, 0.003), C("#b8463a", "enamel"), [0, 0, 0], undefined, flag);
    K.add(bbox(0.012, 0.07, 0.09, 0.003), C("#b8463a", "enamel"), [0, 0.13, 0.05], undefined, flag);
    K.add(cylX(0.012, 0.012, 0.012, 8), C(PAL.chrome, "metal"), [0, 0, 0], undefined, flag); K.g.add(flag);
    // house number plate + letters poking out (seeded)
    K.add(bbox(0.006, 0.06, 0.16, 0.002), C(PAL.cream, "paint"), [-0.114, 1.13, 0.05]);
    if (K.chance(0.5)) K.add(bbox(0.16, 0.004, 0.12), mat("mat_paper_old"), [0, 1.04, 0.34], [0.15, K.j(0.2), 0]);
    nails(K, [[0, 1.0, 0.27], [0, 1.0, -0.17]], 0.008, C(PAL.iron, "metal"), "y");
    return K.done();
  },
});

def({
  id: "prop_park_bench", name: "Park bench (cast-iron ends, timber slats)", tags: ["bench", "seat", "park", "street", "everyday", "victorian"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["urban", "suburban", "school", "any"], size: [1.7, 0.86, 0.66],
  materials: ["mat_wood_oak_planks", "mat_wood_weathered"],
  anchors: [sitA("sit_l", [-0.42, 0.44, 0.04]), sitA("sit_r", [0.42, 0.44, 0.04]), placeHint()],
  build: (K) => {
    const wood = mat(K.pick(["mat_wood_oak_planks", "mat_wood_weathered"])), iron = C(K.pick([PAL.iron, "#3f5a4a", "#4a3a34"]), "enamel"), r = 0.018;
    for (const x of [-0.72, 0.72]) {
      const at = (p: [number, number][]) => p.map(([z, y]) => [x, y, z] as [number, number, number]);
      K.add(tube(at([[0.27, 0.0], [0.23, 0.18], [0.25, 0.32], [0.24, 0.41]]), r, 7), iron);
      K.add(tube(at([[-0.27, 0.0], [-0.22, 0.2], [-0.21, 0.41], [-0.24, 0.62], [-0.3, 0.84]]), r, 7), iron);
      K.add(tube(at([[-0.23, 0.6], [0.0, 0.63], [0.2, 0.62], [0.29, 0.58], [0.3, 0.52], [0.26, 0.5]]), r * 0.9, 7), iron);
      K.add(tube(at([[0.26, 0.5], [0.24, 0.45]]), r * 0.8, 6), iron);
      K.add(beam([x, 0.405, 0.27], [x, 0.405, -0.23], 0.035, 0.03), iron);
      for (const z of [0.27, -0.27]) K.add(bbox(0.05, 0.02, 0.09, 0.006), iron, [x, 0, z]);
    }
    for (let i = 0; i < 5; i++) K.add(slatFlat(1.66, 0.075, 0.03, K.r), wood, [K.j(0.005), 0.425, 0.21 - i * 0.1], [0, K.j(0.004), 0]);
    for (let i = 0; i < 3; i++) { const y = 0.56 + i * 0.11, z = -0.235 - i * 0.025; K.add(slatFlat(1.66, 0.08, 0.026, K.r).rotateX(PI / 2 - 0.28), wood, [0, y, z]); }
    if (!K.far) for (const x of [-0.72, 0.72]) for (let i = 0; i < 5; i++) nails(K, [[x, 0.442, 0.21 - i * 0.1]], 0.006, C(PAL.iron, "metal"), "y");
    if (K.chance(0.35)) K.add(bbox(0.28, 0.012, 0.2, 0.004), mat("mat_paper_old"), [K.range(-0.5, 0.5), 0.446, 0.05], [0, K.j(0.5), 0]); // left-behind newspaper
    return K.done();
  },
});
function placeHint() { return { id: "place_seat", kind: "place" as const, pos: [0, 0.44, 0.05] as [number, number, number], data: { w: 1.5, d: 0.4 } }; }

def({
  id: "prop_litter_bin", name: "Slatted park litter bin with dome lid", tags: ["bin", "trash", "street", "park", "everyday"],
  periods: ["midcentury", "modern"], regions: ["global"], settings: ["urban", "suburban", "school"], size: [0.62, 1.0, 0.62],
  materials: ["mat_wood_pine_boards", "mat_metal_painted_green"],
  anchors: [useA("drop", [0, 0.95, 0.35], [0, 0, -1], "drop_litter")],
  build: (K) => {
    const wood = mat("mat_wood_pine_boards"), steel = mat("mat_metal_painted_green"), R = 0.275;
    K.add(cyl(0.25, 0.24, 0.82, K.seg(18)), C(PAL.dark, "metal"), [0, 0.06, 0]);
    const n = K.far ? 10 : 16;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; K.add(slatUp(0.78, 0.085, 0.022, K.r).rotateY(a), wood, [Math.sin(a) * R, 0.47, Math.cos(a) * R]); }
    for (const y of [0.16, 0.72]) K.add(hoop(R + 0.011, 0.05, 0.008, K.seg(28)), steel, [0, y, 0]);
    K.add(lathe([[0.001, 0.86], [0.3, 0.86], [0.305, 0.9], [0.27, 0.93], [0.2, 0.98], [0.1, 1.0], [0.001, 1.0]], K.seg(24)), steel);
    // throw slot under the lid (dark band)
    K.add(cyl(0.262, 0.262, 0.06, K.seg(24), true), C(PAL.dark, "matte"), [0, 0.81, 0]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; K.add(bbox(0.06, 0.07, 0.06, 0.008), steel, [Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22]); }
    if (K.chance(0.5)) K.add(bbox(0.1, 0.006, 0.08, 0.002), mat("mat_paper_old"), [0.18, 0.004, 0.32], [0, 0.6, 0]);
    return K.done();
  },
});

def({
  id: "prop_street_lamp_victorian", name: "Victorian cast-iron street lamp", tags: ["lamp", "street", "light", "victorian", "everyday"],
  periods: ["victorian", "early20c", "midcentury"], regions: ["western_europe", "north_america"], settings: ["urban", "suburban", "palace"], size: [0.7, 3.8, 0.5],
  materials: ["mat_metal_brass"],
  anchors: [{ id: "lean", kind: "lean", pos: [0, 1.0, 0.12], dir: [0, 0, 1] }],
  build: (K) => {
    const iron = C(K.pick([PAL.iron, "#2f4a40", "#3a3550"]), "enamel"), sg = K.seg(10, 8);
    K.add(lathe([[0.001, 0], [0.22, 0], [0.22, 0.08], [0.18, 0.12], [0.16, 0.42], [0.12, 0.47], [0.1, 0.56], [0.075, 0.6], [0.001, 0.6]], sg), iron);
    for (const y of [0.2, 0.32]) K.add(torus(0.172, 0.012, 5, sg), iron, [0, y, 0]);
    K.add(cyl(0.048, 0.062, 2.6, K.seg(12)), iron, [0, 0.6, 0]);
    if (!K.far) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; K.add(cyl(0.008, 0.008, 1.4, 4), iron, [Math.sin(a) * 0.058, 0.75, Math.cos(a) * 0.058]); }
    for (const y of [2.1, 3.1]) K.add(torus(0.05, 0.014, 5, sg), iron, [0, y, 0]);
    // ladder bar with ball ends
    K.add(cylX(0.016, 0.016, 0.62, 8), iron, [0, 2.95, 0]);
    for (const x of [-0.31, 0.31]) K.add(sphere(0.028, 8, 6), iron, [x, 2.95, 0]);
    K.add(lathe([[0.04, 3.2], [0.12, 3.24], [0.15, 3.28], [0.001, 3.3]], sg), iron);
    // lantern: 4 panes, corner posts, roof, finial, warm lamp core
    const h0 = 3.3, h1 = 3.62, w0 = 0.12, w1 = 0.17;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + PI / 4;
      K.add(rod([Math.sin(a) * w0 * 1.414, h0, Math.cos(a) * w0 * 1.414], [Math.sin(a) * w1 * 1.414, h1, Math.cos(a) * w1 * 1.414], 0.01, 0.01, 5), iron);
    }
    K.add(cyl(w1 * 1.414, w0 * 1.414, h1 - h0, 4, true).rotateY(PI / 4), glassMat("#f0e2c0", 0.5), [0, h0, 0]);
    K.add(sphere(0.055, 10, 8), C("#f4dca0", "emissive"), [0, 3.43, 0]);
    K.add(cyl(0.012, 0.012, 0.08, 6), C(PAL.brass, "metal"), [0, 3.32, 0]);
    K.add(cyl(0.04, 0.27, 0.16, 4).rotateY(PI / 4), iron, [0, h1, 0]);
    K.add(lathe([[0.05, 0], [0.05, 0.03], [0.03, 0.06], [0.035, 0.09], [0.001, 0.14]], sg), iron, [0, h1 + 0.15, 0]);
    return K.done();
  },
});

def({
  id: "prop_fire_hydrant", name: "Fire hydrant (pillar type)", tags: ["hydrant", "street", "everyday", "urban"],
  periods: ["early20c", "midcentury", "modern"], regions: ["north_america"], settings: ["urban", "suburban"], size: [0.42, 0.74, 0.36],
  materials: [],
  anchors: [useA("open_valve", [0, 0.72, 0.25], [0, 0, -1], "open_hydrant")],
  build: (K) => {
    const col = C(K.pick(["#b8463a", "#c9a259", "#a8463a", "#5b7aa4"]), "enamel"), cap = C(K.pick([PAL.chrome, "#c9a259", PAL.cream]), "enamel"), sg = K.seg(16);
    K.add(lathe([[0.001, 0], [0.15, 0], [0.15, 0.035], [0.12, 0.05], [0.105, 0.08], [0.1, 0.5], [0.12, 0.52], [0.125, 0.56], [0.1, 0.57], [0.001, 0.57]], sg), col);
    K.add(lathe([[0.105, 0], [0.1, 0.04], [0.075, 0.09], [0.04, 0.12], [0.001, 0.125]], sg), cap, [0, 0.56, 0]);
    K.add(cyl(0.022, 0.026, 0.04, 5), cap, [0, 0.675, 0]);
    if (!K.far) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; K.add(cyl(0.01, 0.01, 0.02, 6), C(PAL.iron, "metal"), [Math.sin(a) * 0.135, 0.035, Math.cos(a) * 0.135]); }
    for (const s of [-1, 1]) {
      K.add(cylX(0.04, 0.045, 0.09, 12), col, [s * 0.13, 0.38, 0]);
      K.add(cylX(0.046, 0.046, 0.03, 12), cap, [s * 0.185, 0.38, 0]);
      K.add(cylX(0.02, 0.02, 0.02, 5), cap, [s * 0.205, 0.38, 0]);
      if (!K.far) K.add(tube([[s * 0.19, 0.34, 0.03], [s * 0.15, 0.3, 0.09], [s * 0.1, 0.33, 0.1]], 0.005, 4), C(PAL.iron, "metal"));
    }
    K.add(cylZ(0.055, 0.06, 0.1, 14), col, [0, 0.33, 0.12]);
    K.add(cylZ(0.062, 0.062, 0.035, 14), cap, [0, 0.33, 0.175]);
    K.add(cylZ(0.024, 0.024, 0.025, 5), cap, [0, 0.33, 0.2]);
    return K.done();
  },
});

def({
  id: "prop_newspaper_box", name: "Coin-operated newspaper vending box", tags: ["newspaper", "street", "everyday", "urban", "storytelling"],
  periods: ["midcentury", "modern"], regions: ["north_america"], settings: ["urban", "suburban"], size: [0.5, 1.1, 0.46],
  materials: ["mat_paper_old", "mat_metal_brushed"],
  anchors: [useA("buy", [0, 0.86, 0.35], [0, 0, -1], "buy_paper"), { id: "stand", kind: "stand", pos: [0, 0, 0.6], dir: [0, 0, -1] }],
  build: (K) => {
    const col = C(K.pick(["#3f7f86", "#a8463a", "#c9a259", "#4f6a8a", "#5d6f7e"]), "enamel"), steel = mat("mat_metal_brushed"), paper = mat("mat_paper_old");
    for (const x of [-0.19, 0.19]) for (const z of [-0.14, 0.14]) K.add(bbox(0.035, 0.36, 0.035, 0.004), steel, [x, 0, z]);
    K.add(bbox(0.44, 0.02, 0.34, 0.006), steel, [0, 0.33, 0]);
    K.add(bbox(0.48, 0.6, 0.4, 0.02), col, [0, 0.35, 0]);
    K.add(extrude([[-0.2, 0], [0.2, 0], [0.2, 0.1], [-0.2, 0.16]], 0.5, 0.012).rotateY(-PI / 2), col, [0, 0.95, 0]);
    // window door with paper inside
    K.add(bbox(0.42, 0.34, 0.02, 0.01), C(PAL.dark, "matte"), [0, 0.55, 0.19]);
    K.add(bbox(0.36, 0.28, 0.008, 0.002), glassMat(), [0, 0.58, 0.205]);
    K.add(bbox(0.32, 0.26, 0.01, 0.002), paper, [0, 0.58, 0.185], [-0.05, 0, 0]);
    if (!K.far) for (let i = 0; i < 4; i++) K.add(bbox(0.22 - (i % 2) * 0.08, 0.012, 0.004), C("#4a4a50", "matte"), [-0.03, 0.8 - i * 0.04, 0.192]);
    K.add(bbox(0.26, 0.04, 0.03, 0.008), C(PAL.chrome, "metal"), [0, 0.49, 0.215]);           // pull handle
    K.add(bbox(0.12, 0.16, 0.06, 0.01), steel, [0.12, 0.96, 0.17]);                            // coin mech
    K.add(bbox(0.03, 0.005, 0.01), C(PAL.dark, "matte"), [0.12, 1.06, 0.2]);
    K.add(bbox(0.46, 0.06, 0.005, 0.002), C(PAL.cream, "paint"), [0, 0.42, 0.2]);              // brand band
    return K.done();
  },
});

def({
  id: "prop_bus_stop_sign", name: "Bus stop sign with timetable case", tags: ["bus_stop", "sign", "street", "everyday", "urban", "storytelling"],
  periods: ["midcentury", "modern"], regions: ["global"], settings: ["urban", "suburban", "school"], size: [0.6, 2.9, 0.45],
  materials: ["mat_concrete_cast", "mat_paper_old", "mat_metal_brushed"],
  anchors: [{ id: "wait", kind: "stand", pos: [0.45, 0, 0.35], dir: [0, 0, 1] }, { id: "look_timetable", kind: "look", pos: [0, 1.45, 0.08] }],
  build: (K) => {
    const steel = mat("mat_metal_brushed"), face = K.pick(["#c9a259", "#3f7f86", "#a8463a", "#4f6e52"]);
    K.add(lathe([[0.001, 0], [0.22, 0], [0.22, 0.06], [0.16, 0.09], [0.001, 0.09]], K.seg(16)), mat("mat_concrete_cast"));
    K.add(cyl(0.035, 0.035, 2.72, K.seg(12)), steel, [0, 0.08, 0]);
    K.add(sphere(0.04, 10, 6, TAU, PI / 2), steel, [0, 2.8, 0]);
    // round sign: rim ring + face + pictogram plate
    const sy = 2.45;
    K.add(cylZ(0.29, 0.29, 0.03, K.seg(28)), C(PAL.cream, "enamel"), [0, sy, 0.05]);
    K.add(torus(0.28, 0.018, 5, K.seg(28)).rotateX(PI / 2), C(face, "enamel"), [0, sy, 0.07]);
    K.add(torus(0.28, 0.018, 5, K.seg(28)).rotateX(PI / 2), C(face, "enamel"), [0, sy, 0.03]);
    K.add(bbox(0.5, 0.11, 0.015, 0.004), C(face, "enamel"), [0, sy - 0.055, 0.07]);
    // bus pictogram (body, windows, wheels)
    const pic = C("#2e3440", "matte");
    K.add(bbox(0.2, 0.11, 0.01, 0.015), pic, [0, sy + 0.08, 0.071]);
    for (let i = 0; i < 3; i++) K.add(bbox(0.045, 0.035, 0.012, 0.004), C(PAL.cream, "enamel"), [-0.06 + i * 0.06, sy + 0.14, 0.073]);
    for (const x of [-0.06, 0.06]) K.add(cylZ(0.022, 0.022, 0.012, 10), pic, [x, sy + 0.08, 0.074]);
    for (const y of [sy - 0.2, sy + 0.2]) K.add(bbox(0.1, 0.03, 0.06, 0.006), steel, [0, y, 0.02]);
    // timetable case
    K.add(bbox(0.34, 0.48, 0.06, 0.01), C(face, "enamel"), [0, 1.2, 0.05]);
    K.add(bbox(0.28, 0.4, 0.01, 0.002), mat("mat_paper_old"), [0, 1.24, 0.082]);
    if (!K.far) for (let i = 0; i < 8; i++) K.add(bbox(0.2, 0.008, 0.003), C("#5a5a60", "matte"), [0, 1.56 - i * 0.04, 0.088]);
    K.add(bbox(0.3, 0.42, 0.006, 0.002), glassMat(), [0, 1.23, 0.092]);
    return K.done();
  },
});

void [cylX, along, grip, rod, IRON];
