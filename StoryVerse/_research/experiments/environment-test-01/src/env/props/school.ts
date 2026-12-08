// School equipment: floor globe, stack of books, school backpack, roofed notice board, yard bell in a timber frame,
// flag pole with an animated flag.
import * as THREE from "three";
import { Kit, def, C, PAL, mat, post, bbox, cyl, lathe, tube, extrude, blobGeo, torus, rod, beam, slatEdge, cylX, cylZ, sphere, nails, sitA, useA, grip, placeA, PI, TAU, D2R } from "./kit";
import { vcolor } from "../core/geom";
import { colorMat } from "../materials/library";

def({
  id: "prop_globe_floor", name: "Floor-standing classroom globe", tags: ["globe", "school", "classroom", "study", "library"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["school", "interior"], size: [0.62, 1.05, 0.55],
  materials: ["mat_wood_walnut", "mat_metal_brass"],
  anchors: [useA("spin", [0, 0, 0.55], [0, 0, -1], "spin_globe", { handY: 0.8 })],
  build: (K) => {
    const wood = mat("mat_wood_walnut"), brass = mat("mat_metal_brass"), R = 0.24, cy = 0.78, tilt = 23.5 * D2R;
    const ocean = C(K.pick(["#6f93a8", "#7a9eb0", "#c8b88a"]), "matte"), lands = [C("#9aa86a", "matte"), C("#c9a46a", "matte"), C("#b8865a", "matte")];
    const gl = new THREE.Group(); gl.position.set(0, cy, 0); gl.rotation.z = tilt; K.g.add(gl);
    const spin = new THREE.Group(); spin.rotation.y = K.r() * TAU; gl.add(spin);
    K.add(sphere(R, K.seg(28, 12), K.seg(18, 8)), ocean, undefined, undefined, spin);
    // continents: flattened blobs hugging the sphere
    const n = K.far ? 5 : 11;
    for (let i = 0; i < n; i++) {
      const th = K.range(0.35, 2.6), ph = K.r() * TAU, s = K.range(0.05, 0.11);
      const b = blobGeo(s, 1, 0.45, K.r, [1.4, 0.12, 1.0]);
      const m = K.add(b, K.pick(lands), [Math.sin(th) * Math.cos(ph) * R * 0.985, Math.cos(th) * R * 0.985, Math.sin(th) * Math.sin(ph) * R * 0.985], undefined, spin);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), m.position.clone().normalize()); m.rotateY(K.r() * TAU);
    }
    // meridian half ring + axis pins
    K.add(torus(R + 0.03, 0.009, 5, K.seg(32), PI * 1.15).rotateX(PI / 2).rotateZ(PI * 0.42), brass, undefined, undefined, gl);
    for (const s of [-1, 1]) K.add(cyl(0.008, 0.008, 0.06, 6), brass, [0, s * (R + 0.01) - 0.03, 0], undefined, gl);
    // stand: horizon ring on three turned legs
    K.add(torus(R + 0.07, 0.016, 5, K.seg(32)), wood, [0, cy, 0]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.3; K.add(tube([[Math.sin(a) * (R + 0.07), cy, Math.cos(a) * (R + 0.07)], [Math.sin(a) * 0.2, 0.4, Math.cos(a) * 0.2], [Math.sin(a) * 0.28, 0.02, Math.cos(a) * 0.28]], 0.018, 6), wood); K.add(sphere(0.03, 8, 6), wood, [Math.sin(a) * 0.29, 0.025, Math.cos(a) * 0.29]); }
    K.add(torus(0.17, 0.012, 5, K.seg(20)), wood, [0, 0.32, 0]);
    K.add(rod([0, 0.32, 0], [0, cy - R - 0.05, 0], 0.015, 0.012, 6), brass);
    return K.done();
  },
});

/** one hardback book (cover + page block + spine bands), lying flat, origin bottom centre */
const book = (K: Kit, w: number, d: number, t: number, col: string, parent: THREE.Object3D) => {
  const cov = C(col, "matte"), pg = mat("mat_paper_old"), g = new THREE.Group(); parent.add(g);
  K.add(bbox(w, 0.006, d, 0.002), cov, [0, 0, 0], undefined, g);
  K.add(bbox(w, 0.006, d, 0.002), cov, [0, t - 0.006, 0], undefined, g);
  K.add(bbox(w - 0.012, t - 0.01, d - 0.012, 0.002), pg, [0.004, 0.005, 0], undefined, g);
  K.add(cyl(t / 2, t / 2, d, 10, false).translate(0, -d / 2, 0).rotateX(PI / 2).scale(0.45, 1, 1).translate(-w / 2 + 0.002, t / 2, 0), cov, undefined, undefined, g);
  if (!K.far) for (const z of [-d * 0.32, d * 0.32]) K.add(bbox(0.006, t * 0.9, 0.012, 0.002), C(PAL.brass, "metal"), [-w / 2 - 0.005, t * 0.05, z], undefined, g);
  return g;
};

def({
  id: "prop_book_stack", name: "Stack of hardback books", tags: ["books", "school", "library", "study", "carryable", "storytelling"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["school", "interior"], size: [0.3, 0.22, 0.34],
  materials: ["mat_paper_old"],
  anchors: [grip("grip_l", [-0.15, 0.1, 0], [1, 0, 0], "two_hand", "z", { pair: "grip_r" }), grip("grip_r", [0.15, 0.1, 0], [-1, 0, 0], "two_hand", "z", { pair: "grip_l" }), placeA("place_top", [0, 0.24, 0], 0.2, 0.26)],
  build: (K) => {
    const cols = ["#7a2f32", "#2f4a6a", "#3f5a3a", "#6a4a2a", "#5a3a5a", "#a87a3a", "#2e3a40", "#8a6a4a"];
    let y = 0; const n = 5 + Math.floor(K.r() * 3);
    for (let i = 0; i < n; i++) {
      const w = K.range(0.17, 0.24), d = K.range(0.23, 0.31), t = K.range(0.025, 0.05);
      const b = book(K, w, d, t, K.pick(cols), K.g); b.position.set(K.j(0.02), y, K.j(0.02)); b.rotation.y = K.j(0.18) + (K.chance(0.3) ? PI : 0); y += t;
    }
    if (K.chance(0.5)) K.add(bbox(0.004, 0.05, 0.02), C("#a8463a", "fabric"), [0.03, y - 0.04, 0.14]);    // ribbon bookmark
    return K.done();
  },
});

def({
  id: "prop_school_backpack", name: "Canvas school backpack", tags: ["backpack", "bag", "school", "kid", "carryable"],
  periods: ["midcentury", "modern"], regions: ["global"], settings: ["school", "interior", "any"], size: [0.34, 0.45, 0.36],
  materials: ["mat_leather_brown"],
  anchors: [grip("grip_loop", [0, 0.44, -0.04], [0, -1, 0], "hang", "x"), grip("grip_strap", [0.08, 0.3, -0.1], [0, -1, 0], "shoulder", "y")],
  build: (K) => {
    const main = K.pick(["#a8463a", "#3f6a8a", "#4f7a4a", "#c9a259", "#6a4a7a"]), acc = K.pick(["#2e3440", "#e3d6bd", "#5a4a3a"]);
    const body = new THREE.Group(); body.rotation.x = -0.12; body.position.z = 0.02; K.g.add(body);
    K.add(bbox(0.32, 0.4, 0.15, 0.06, 3), C(main, "fabric"), [0, 0, 0], undefined, body);
    K.add(bbox(0.24, 0.17, 0.07, 0.035, 2), C(main, "fabric"), [0, 0.04, 0.09], undefined, body);              // front pocket
    K.add(bbox(0.25, 0.012, 0.075, 0.004), C(acc, "fabric"), [0, 0.2, 0.095], undefined, body);                 // pocket zip
    K.add(extrude([[-0.15, 0], [0.15, 0], [0.14, 0.15], [0.1, 0.2], [-0.1, 0.2], [-0.14, 0.15]], 0.02, 0.008).rotateX(-PI / 2 + 0.25), C(acc, "fabric"), [0, 0.39, 0.04], undefined, body); // top flap
    for (const s of [-1, 1]) {
      K.add(bbox(0.035, 0.07, 0.012, 0.004), mat("mat_leather_brown"), [s * 0.07, 0.24, 0.122], undefined, body);     // buckle straps
      K.add(bbox(0.03, 0.02, 0.016, 0.003), C(PAL.chrome, "metal"), [s * 0.07, 0.22, 0.13], undefined, body);
      K.add(tube([[s * 0.09, 0.36, -0.08], [s * 0.11, 0.25, -0.13], [s * 0.12, 0.1, -0.12], [s * 0.12, 0.03, -0.08]], 0.016, 5).scale(1, 1, 1), C(acc, "fabric"), undefined, undefined, body);
    }
    K.add(tube([[-0.04, 0.39, -0.04], [0, 0.44, -0.04], [0.04, 0.39, -0.04]], 0.008, 5), C(acc, "fabric"), undefined, undefined, body);
    if (K.chance(0.6)) K.add(cylX(0.022, 0.022, 0.015, 10), C(K.pick(["#d9c24e", "#e3d6bd", "#7fa8b8"]), "enamel"), [0.12, 0.02, 0.13], [0, 0, 0], body); // badge
    return K.done();
  },
});

def({
  id: "prop_notice_board", name: "Roofed school notice board", tags: ["notice_board", "school", "village", "campus", "sign", "storytelling"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["school", "rural", "suburban"], size: [1.5, 2.2, 0.55],
  materials: ["mat_wood_oak_planks", "mat_roof_slate", "mat_paper_old", "mat_paper_ruled"],
  anchors: [{ id: "read", kind: "look", pos: [0, 1.35, 0.06] }, { id: "stand_read", kind: "stand", pos: [0, 0, 0.75], dir: [0, 0, -1] }],
  build: (K) => {
    const wood = mat("mat_wood_oak_planks"), trim = C(K.pick(["#3f5a4a", "#4f6a8a", "#7a2f32", "#5a4a3a"]), "paint");
    for (const x of [-0.66, 0.66]) K.add(post(2.0, 0.09, 0.09, K.r), wood, [x, 0, 0]);
    K.add(bbox(1.26, 0.9, 0.04, 0.006), C("#b08a5a", "matte"), [0, 0.92, 0.01]);                             // cork
    for (const [x, y, w, h] of [[0, 0.92, 1.36, 0.06], [0, 1.82, 1.36, 0.06], [-0.65, 0.92, 0.06, 0.96], [0.65, 0.92, 0.06, 0.96]] as const)
      K.add(bbox(w, h, 0.07, 0.01), trim, [x, y - (h > 0.5 ? 0 : 0.03), 0.02]);
    // roof
    for (const s of [-1, 1]) { const r = K.add(bbox(1.62, 0.03, 0.34, 0.008), mat("mat_roof_slate"), [0, 2.0, s * 0.14]); r.rotation.x = s * 0.5; }
    K.add(beam([-0.8, 2.12, 0], [0.8, 2.12, 0], 0.05, 0.05), trim);
    // pinned papers (seeded layout) with pins
    const papers = ["mat_paper_old", "mat_paper_ruled"], tint = ["#ece6d8", "#e8d8a8", "#cfe0d8", "#e6c9b8"];
    const n = 5 + Math.floor(K.r() * 4);
    for (let i = 0; i < n; i++) {
      const w = K.range(0.18, 0.3), h = K.range(0.22, 0.34), x = K.range(-0.48, 0.48), y = K.range(1.08, 1.62);
      const m = i % 3 === 2 ? C(K.pick(tint), "matte") : mat(K.pick(papers));
      K.add(bbox(w, h, 0.004, 0.001), m, [x, y - h / 2, 0.033 + i * 0.0012], [0, 0, K.j(0.08)]);
      K.add(sphere(0.008, 6, 4), C(K.pick(["#a8463a", "#3f6a8a", "#c9a259"]), "plastic"), [x, y - 0.03, 0.04 + i * 0.0012]);
      if (!K.far && i % 3 !== 2) for (let l = 0; l < 4; l++) K.add(bbox(w * 0.7, 0.006, 0.002), C("#5a5a60", "matte"), [x, y - 0.08 - l * 0.035, 0.036 + i * 0.0012], [0, 0, K.j(0.08)]);
    }
    return K.done();
  },
});

def({
  id: "prop_school_bell_frame", name: "Schoolyard bell in a timber frame", tags: ["bell", "school", "village", "church", "storytelling"],
  periods: ["victorian", "early20c", "midcentury"], regions: ["north_america", "western_europe"], settings: ["school", "rural"], size: [1.3, 2.6, 0.9],
  materials: ["mat_wood_weathered", "mat_metal_brass", "mat_stone_ashlar"],
  anchors: [useA("ring", [0.25, 0, 0.45], [0, 0, -1], "pull_rope", { handY: 1.1 })],
  build: (K) => {
    const wood = mat("mat_wood_weathered"), brass = mat("mat_metal_brass");
    for (const x of [-0.55, 0.55]) {
      K.add(bbox(0.26, 0.16, 0.26, 0.02), mat("mat_stone_ashlar"), [x, 0, 0]);
      K.add(post(2.3, 0.11, 0.11, K.r), wood, [x, 0.16, 0]);
      for (const s of [-1, 1]) K.add(beam([x, 0.16, s * 0.42], [x, 1.0, s * 0.04], 0.07, 0.06), wood);
    }
    K.add(slatEdge(1.36, 0.14, 0.12, K.r), wood, [0, 2.45, 0]);
    for (const s of [-1, 1]) K.add(beam([s * 0.55, 2.0, 0], [s * 0.3, 2.38, 0], 0.06, 0.06), wood);
    // bell with yoke and wheel-less pull lever
    const bell = new THREE.Group(); bell.position.set(0, 2.38, 0); bell.rotation.x = K.j(0.15); K.g.add(bell);
    K.add(bbox(0.36, 0.1, 0.12, 0.015), wood, [0, -0.1, 0], undefined, bell);
    K.add(lathe([[0.001, -0.12], [0.11, -0.12], [0.13, -0.18], [0.15, -0.3], [0.22, -0.44], [0.23, -0.47], [0.2, -0.47], [0.19, -0.44], [0.001, -0.44]], K.seg(24)), brass, undefined, undefined, bell);
    K.add(sphere(0.035, 8, 6), C(PAL.iron, "metal"), [0, -0.43, 0], undefined, bell);
    K.add(cylX(0.022, 0.022, 1.1, 8), C(PAL.iron, "metal"), [0, -0.05, 0], undefined, bell);
    K.add(beam([0.26, -0.05, 0], [0.26, -0.05, 0.4], 0.03, 0.03), wood, undefined, undefined, bell);
    K.add(tube([[0.26, 2.33, 0.4], [0.27, 1.6, 0.44], [0.25, 0.95, 0.45]], 0.01, 4), C("#b49a6a", "fabric"));
    K.add(torus(0.025, 0.01, 4, 8).rotateX(PI / 2), C("#b49a6a", "fabric"), [0.25, 0.93, 0.45]);
    return K.done();
  },
});

def({
  id: "prop_flag_pole", name: "Flag pole with waving flag", tags: ["flag", "pole", "school", "campus", "civic", "animated"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["school", "urban", "military", "palace"], size: [1.45, 6.2, 0.8],
  materials: ["mat_concrete_cast", "mat_metal_brushed"],
  anchors: [useA("hoist", [0.3, 0, 0.3], [-1, 0, -1], "hoist_flag", { handY: 1.1 })],
  notes: "params.wind (0..1) scales the flag wave; userData.update(t) animates it deterministically.",
  build: (K) => {
    const steel = mat("mat_metal_brushed"), H = 6.0;
    K.add(lathe([[0.001, 0], [0.4, 0], [0.4, 0.12], [0.3, 0.16], [0.12, 0.2], [0.001, 0.2]], K.seg(8, 6)).rotateY(PI / 8), mat("mat_concrete_cast"));
    K.add(cyl(0.035, 0.06, H, K.seg(14)), steel, [0, 0.18, 0]);
    K.add(sphere(0.07, 12, 8), C(PAL.brass, "metal"), [0, H + 0.24, 0]);
    K.add(cyl(0.05, 0.05, 0.04, 10), steel, [0, H + 0.17, 0]);
    K.add(rod([0.05, 1.1, 0.0], [0.05, H + 0.12, 0.0], 0.004, 0.004, 4), C("#d8d2c4", "fabric"));
    K.add(bbox(0.03, 0.1, 0.04, 0.005), steel, [0.07, 1.05, 0]);
    // flag: subdivided plane with banded vertex colours, waving in userData.update
    const fw = 1.35, fh = 0.85, nx = K.fine ? 18 : 10, ny = 6;
    const geo = new THREE.PlaneGeometry(fw, fh, nx, ny).translate(fw / 2 + 0.06, 0, 0);
    const bands = [K.pick(["#a8463a", "#3f5a8a", "#3f6a4a"]), "#ece6d8", K.pick(["#c9a259", "#3f5a8a", "#a8463a"])];
    vcolor(geo, (_x, y) => { const c = new THREE.Color(bands[Math.min(2, Math.floor(((y + fh / 2) / fh) * 3))]).convertSRGBToLinear(); return [c.r, c.g, c.b]; });
    const flag = K.add(geo, colorMatVC(), [0, H - fh / 2 + 0.05, 0]); flag.userData.keep = true;
    const base = Float32Array.from((geo.attributes.position as THREE.BufferAttribute).array as Float32Array), wind = Number(K.p("wind", 0.6)), ph = K.r() * 6;
    const wave = (t: number) => {
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], k = Math.max(0, x - 0.06) / fw; p.setXYZ(i, x - k * k * 0.06, y - k * 0.05 * (1 - wind), Math.sin(x * 4.2 - t * 5.5 + ph + y * 0.8) * 0.09 * k * (0.3 + wind) + Math.sin(x * 9 - t * 9 + ph) * 0.02 * k); }
      p.needsUpdate = true; geo.computeVertexNormals();
    };
    wave(0); K.g.userData.update = wave;
    return K.done();
  },
});
const colorMatVC = () => colorMat("#ffffff", "fabric", { vertexColors: true, side: THREE.DoubleSide });

void [nails, cylZ, sitA, rod];
