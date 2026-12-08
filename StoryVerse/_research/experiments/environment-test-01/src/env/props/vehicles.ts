// Vehicle prototypes (category "vehicle"): 1960s sedan, 1950s pickup, delivery van, yellow school bus (profile
// autobody), bicycle, motor scooter, farm wagon, rowboat, vintage tractor. Front faces +z; driver on the LEFT (+x).
import * as THREE from "three";
import { Kit, def, C, PAL, mat, bbox, cyl, lathe, tube, extrude, blobGeo, torus, hoop, rod, beam, slatFlat, slatEdge, slatUp, cylX, cylZ, sphere, nails, along, glassMat, grip, sitA, useA, PI, TAU } from "./kit";
import { autoBody, autoAnchors, controls, bumper, lamp, clip, profile, type AutoSpec } from "./autobody";
import { carWheel, wireWheel, woodWheel, lugWheel, spinner } from "./wheels";
import { mesh as meshOf } from "../core/registry";
import type { Anchor, V3 } from "../core/types";

type P2 = [number, number];
const VMAT = ["mat_glass_clear", "mat_wood_oak_planks"];

// ============================== 1960s sedan ==============================
const SEDAN: AutoSpec = {
  L: 4.95, W: 1.96, bottom: 0.27, belt: 0.98, sill: 0.4, wheelR: 0.36, wheelW: 0.24, track: 1.62, axles: [1.5, -1.45], archR: 0.5,
  top: [[2.43, 0.4], [2.48, 0.6], [2.47, 0.84], [2.36, 0.93], [1.6, 0.96], [0.95, 0.98], [-1.5, 0.98], [-2.25, 0.98], [-2.45, 0.95], [-2.48, 0.72], [-2.42, 0.4]],
  cabin: { xa: 0.92, xb: 0.28, xc: -0.92, xd: -1.5, roof: 1.78, pillars: [-0.11] },
  doors: [{ name: "door_fl", x0: -0.1, x1: 0.9, side: -1 }, { name: "door_fr", x0: -0.1, x1: 0.9, side: 1 }, { name: "door_rl", x0: -1.12, x1: -0.12, side: -1 }, { name: "door_rr", x0: -1.12, x1: -0.12, side: 1 }],
  rows: [{ x: 0.22, seatH: 0.6 }, { x: -0.72, seatH: 0.6 }],
};
def({
  id: "veh_sedan_1960s", name: "1960s American four-door sedan (finned, two-tone)", tags: ["car", "sedan", "family", "midcentury", "suburban", "road", "enterable"],
  periods: ["midcentury"], regions: ["north_america"], settings: ["suburban", "urban", "rural"], size: [2.1, 1.85, 5.15],
  materials: VMAT, anchors: [...autoAnchors(SEDAN), useA("trunk", [0, 0, -2.85], [0, 0, 1], "open_trunk", { handY: 0.95 })],
  notes: "the V3 parents' car, rebuilt. params: speed (m/s wheel spin), doors {door_fl: 0..1}, open (all doors), color, roof (two-tone colour)",
  build: (K) => {
    const col = String(K.p("color", K.pick(PAL.car))), paint = C(col, "enamel"), roofCol = String(K.p("roof", K.chance(0.6) ? "#e3dccb" : col));
    const built = autoBody(K, SEDAN, paint, { interior: "#6a5448", seat: K.pick(["#8a5a42", "#b8a27a", "#7a3a3a", "#4a5a6a"]), whitewall: true });
    const B = built.body, chrome = C(PAL.chrome, "metal"), W = SEDAN.W;
    // two-tone roof cap
    const c = SEDAN.cabin;
    K.add(extrude([[c.xb - 0.05, c.roof + 0.0], [c.xc + 0.05, c.roof + 0.0], [c.xc + 0.03, c.roof + 0.06], [c.xb - 0.03, c.roof + 0.06]], W - 0.14, 0.03), C(roofCol, "enamel"), undefined, undefined, B);
    // tail fins with tail lights
    for (const s of [-1, 1]) {
      K.add(extrude([[-1.3, 0.97], [-2.46, 1.1], [-2.5, 1.06], [-2.48, 0.9], [-1.6, 0.95]], 0.07, 0.02), paint, [0, 0, s * (W / 2 - 0.06)], undefined, B);
      K.add(cylX(0.06, 0.07, 0.1, 12).rotateZ(PI / 2 * 0).translate(0, 0, 0), C("#b8463a", "ceramic"), [-2.49, 0.98, s * (W / 2 - 0.06)], [0, 0, 0], B);
      K.add(cylX(0.065, 0.065, 0.02, 12), chrome, [-2.44, 0.98, s * (W / 2 - 0.06)], undefined, B);
      // side spear chrome trim
      K.add(beam([2.3, 0.72, s * (W / 2 + 0.002)], [-2.3, 0.7, s * (W / 2 + 0.002)], 0.025, 0.02).translate(0, 0, 0), chrome, undefined, undefined, B);
      // dual headlights in chrome pods
      for (const zz of [0.58, 0.79]) lamp(K, B, [2.47, 0.76, s * zz], 0.075, 1, "#f4ead0");
      K.add(bbox(0.04, 0.26, 0.5, 0.02), chrome, [2.46, 0.63, s * 0.7], undefined, B);
      // mirror on the door top (front doors)
    }
    // grille: dark recess with chrome bars
    K.add(bbox(0.06, 0.26, 1.0, 0.01), C(PAL.dark, "metal"), [2.46, 0.5, 0], undefined, B);
    if (!K.far) for (let i = 0; i < 4; i++) K.add(bbox(0.03, 0.022, 1.02, 0.006), chrome, [2.5, 0.53 + i * 0.055, 0], undefined, B);
    K.add(bbox(0.03, 0.05, 0.08, 0.01), chrome, [2.36, 0.95, 0], [0, 0, -0.4], B);                                 // hood ornament
    bumper(K, B, 2.47, 0.42, W, 1); bumper(K, B, -2.48, 0.44, W, -1);
    for (const [x, d] of [[2.55, 1], [-2.56, -1]] as const) K.add(bbox(0.01, 0.13, 0.3, 0.004), C("#e3d6bd", "paint"), [x, 0.3 + (d < 0 ? 0.32 : 0.2), 0], undefined, B);  // plates
    // steering wheel, rear-view mirror, side mirror
    const sw = new THREE.Group(); sw.position.set(0.62, 1.0, -0.42); sw.rotation.z = 0.55; B.add(sw);
    K.add(torus(0.17, 0.014, 6, K.seg(24)).rotateZ(PI / 2), C("#e3d6bd", "plastic"), undefined, undefined, sw);
    K.add(cylX(0.012, 0.012, 0.3, 6), C(PAL.dark, "plastic"), [0.15, 0, 0], undefined, sw);
    K.add(bbox(0.03, 0.05, 0.18, 0.01), C(PAL.dark, "plastic"), [0.6, c.roof - 0.12, 0], undefined, B);
    K.add(cylX(0.04, 0.04, 0.03, 10), chrome, [0.82, 1.06, -W / 2 - 0.05], undefined, B);
    K.add(rod([0.85, 0.99, -W / 2 + 0.01], [0.82, 1.06, -W / 2 - 0.05], 0.008, 0.008, 4), chrome, undefined, undefined, B);
    K.add(rod([-2.2, 0.98, W / 2 - 0.2], [-2.3, 1.75, W / 2 - 0.2], 0.004, 0.003, 4), chrome, undefined, undefined, B);           // antenna
    controls(K, built);
    return K.done();
  },
});

// ============================== 1950s pickup ==============================
const PICKUP: AutoSpec = {
  L: 4.75, W: 1.95, bottom: 0.3, belt: 1.0, sill: 0.42, wheelR: 0.37, wheelW: 0.25, track: 1.6, axles: [1.45, -1.4], archR: 0.52,
  top: [[2.3, 0.42], [2.36, 0.62], [2.33, 0.86], [2.15, 0.98], [1.0, 1.0], [-0.3, 1.0], [-2.32, 1.0], [-2.37, 0.95], [-2.37, 0.45]],
  cabin: { xa: 0.94, xb: 0.52, xc: -0.22, xd: -0.3, roof: 1.84 },
  doors: [{ name: "door_l", x0: -0.28, x1: 0.92, side: -1 }, { name: "door_r", x0: -0.28, x1: 0.92, side: 1 }],
  rows: [{ x: 0.22, seatH: 0.62 }],
};
def({
  id: "veh_pickup_1950s", name: "1950s pickup truck with loaded bed", tags: ["truck", "pickup", "farm", "rural", "midcentury", "enterable", "storytelling"],
  periods: ["midcentury", "early20c"], regions: ["north_america"], settings: ["rural", "suburban"], size: [2.2, 1.9, 4.95],
  materials: VMAT, deps: ["prop_hay_bale", "prop_crate_stack", "prop_barrel_oak"],
  anchors: [...autoAnchors(PICKUP), { id: "place_bed", kind: "place", pos: [0, 0.74, -1.3], data: { w: 1.5, d: 1.9 } }, useA("tailgate", [0, 0, -2.75], [0, 0, 1], "open_tailgate", { handY: 0.95 })],
  notes: "params.load: hay | crates | barrels | empty",
  build: (K) => {
    const col = String(K.p("color", K.pick(["#6e8a5a", "#a8463a", "#5b7aa4", "#c9a76a", "#7a8a8a"]))), paint = C(col, "enamel"), W = PICKUP.W;
    const built = autoBody(K, PICKUP, paint, { tailTop: 0.72, interior: "#5a4a40", seat: "#7a5a42" });
    const B = built.body, chrome = C(PAL.chrome, "metal"), bedFloor = 0.72;
    // bed: side walls from the profile, front wall, tailgate, wooden floor slats
    const P = profile(PICKUP);
    const wall = clip(clip(clip(P, (p) => -0.34 - p[0]), (p) => p[1] - bedFloor + 0.02), (p) => PICKUP.belt + 0.05 - p[1]);
    for (const s of [-1, 1]) { K.add(extrude(wall, 0.06, 0.02), paint, [0, 0, s * (W / 2 - 0.03)], undefined, B); K.add(cylX(0.025, 0.025, 2.0, 8), paint, [-1.33, PICKUP.belt + 0.04, s * (W / 2 - 0.03)], undefined, B); }
    K.add(bbox(0.06, PICKUP.belt - bedFloor + 0.04, W - 0.06, 0.02), paint, [-0.36, bedFloor - 0.02, 0], undefined, B);
    K.add(bbox(0.06, PICKUP.belt - bedFloor - 0.02, W - 0.12, 0.02), paint, [-2.34, bedFloor + 0.0, 0], undefined, B);
    for (let i = 0; i < 6; i++) K.add(slatFlat(1.95, 0.26, 0.02, K.r), mat("mat_wood_oak_planks"), [-1.35, bedFloor + 0.01, -0.72 + i * 0.29], undefined, B);
    // bulbous front fenders + round headlights, grille, bumpers, step boards
    for (const s of [-1, 1]) {
      K.add(blobGeo(0.42, 2, 0.02, K.r, [1.35, 0.6, 0.55]), paint, [1.55, 0.78, s * (W / 2 - 0.14)], undefined, B);
      lamp(K, B, [2.12, 0.92, s * 0.62], 0.1, 1, "#f4ead0");
      K.add(bbox(0.5, 0.04, 0.22, 0.01), C(PAL.dark, "rubber"), [0.32, 0.4, s * (W / 2 + 0.06)], undefined, B);
      K.add(cylX(0.04, 0.04, 0.03, 10), chrome, [0.86, 1.1, s * (W / 2 + 0.06)], undefined, B);
      K.add(rod([0.88, 1.0, s * (W / 2 - 0.02)], [0.86, 1.1, s * (W / 2 + 0.06)], 0.008, 0.008, 4), chrome, undefined, undefined, B);
      K.add(cylX(0.05, 0.05, 0.04, 10), C("#b8463a", "ceramic"), [-2.38, 0.85, s * (W / 2 - 0.12)], undefined, B);
    }
    K.add(bbox(0.05, 0.36, 1.0, 0.03), chrome, [2.33, 0.48, 0], undefined, B);
    if (!K.far) for (let i = 0; i < 5; i++) K.add(bbox(0.04, 0.03, 0.9, 0.008), C(PAL.dark, "metal"), [2.36, 0.52 + i * 0.065, 0], undefined, B);
    bumper(K, B, 2.36, 0.4, W, 1); bumper(K, B, -2.38, 0.42, W, -1, C("#3a3a3e", "metal"));
    const sw = new THREE.Group(); sw.position.set(0.62, 1.02, -0.42); sw.rotation.z = 0.5; B.add(sw);
    K.add(torus(0.18, 0.015, 6, K.seg(24)).rotateZ(PI / 2), C(PAL.dark, "plastic"), undefined, undefined, sw);
    // load in the bed (uses the registered props)
    const load = String(K.p("load", K.pick(["hay", "crates", "barrels", "empty"])));
    const put = (id: string, x: number, z: number, ry: number, seed: number) => { const o = meshOf(id).build({ seed, lod: K.lod === 0 ? 1 : K.lod }); o.position.set(x, bedFloor + 0.02, z); o.rotation.y = ry; K.g.add(o); };
    if (load === "hay") { put("prop_hay_bale", 0, -0.9, PI / 2, 3); put("prop_hay_bale", 0, -1.95, PI / 2, 4); }
    else if (load === "crates") put("prop_crate_stack", 0.0, -1.3, PI / 2, 5);
    else if (load === "barrels") { put("prop_barrel_oak", 0.4, -0.85, 0, 6); put("prop_barrel_oak", -0.35, -1.1, 1, 7); }
    controls(K, built);
    return K.done();
  },
});

// ============================== delivery van ==============================
const VAN: AutoSpec = {
  L: 4.7, W: 2.0, bottom: 0.3, belt: 1.05, sill: 0.45, wheelR: 0.36, wheelW: 0.24, track: 1.68, axles: [1.55, -1.4], archR: 0.5,
  top: [[2.3, 0.42], [2.36, 0.7], [2.32, 0.9], [2.15, 1.02], [1.65, 1.05], [-2.3, 1.05], [-2.35, 1.0], [-2.35, 0.45]],
  cabin: { xa: 1.62, xb: 1.32, xc: 0.62, xd: 0.6, roof: 2.22 },
  doors: [{ name: "door_l", x0: 0.62, x1: 1.6, side: -1 }, { name: "door_r", x0: 0.62, x1: 1.6, side: 1 }],
  rows: [{ x: 1.05, seatH: 0.72, w: 1.6 }],
};
def({
  id: "veh_delivery_van", name: "Rounded delivery van (bakery / milk / post)", tags: ["van", "delivery", "commercial", "urban", "midcentury", "enterable", "storytelling"],
  periods: ["midcentury", "early20c"], regions: ["global"], settings: ["urban", "suburban"], size: [2.0, 2.3, 4.85],
  materials: VMAT,
  anchors: [...autoAnchors(VAN), { id: "enter_rear", kind: "enter", pos: [0, 0, -2.9], dir: [0, 0, 1], data: { door: "rear_doors", width: 1.4, swing: "out", hinge: "both" } }, useA("unload", [0, 0, -2.8], [0, 0, 1], "unload", { handY: 0.9 })],
  build: (K) => {
    const col = String(K.p("color", K.pick(["#c9a76a", "#5b7aa4", "#e3d6bd", "#a8463a", "#6e8a5a"]))), paint = C(col, "enamel"), band = C(K.pick(["#e3d6bd", "#3f5a6a", "#7a2f32"]), "enamel"), W = VAN.W;
    const built = autoBody(K, VAN, paint, { interior: "#4a4a4e", seat: "#5a4a40" });
    const B = built.body, chrome = C(PAL.chrome, "metal");
    // cargo box behind the cab, up to the roof, rounded edges
    K.add(extrude([[0.6, 1.0], [0.62, 2.22], [-2.22, 2.22], [-2.35, 2.1], [-2.36, 1.0]], W, 0.08), paint, undefined, undefined, B);
    K.add(extrude([[1.34, 2.18], [0.6, 2.18], [0.6, 2.3], [1.3, 2.28]], W - 0.1, 0.04), paint, undefined, undefined, B);
    for (const s of [-1, 1]) {
      K.add(bbox(2.6, 0.42, 0.02, 0.01), band, [-0.85, 1.38, s * (W / 2 + 0.005)], undefined, B);                     // sign panel
      if (!K.far) for (let i = 0; i < 2; i++) K.add(bbox(1.6 - i * 0.5, 0.06, 0.01, 0.003), C(PAL.dark, "matte"), [-0.85, 1.62 - i * 0.12, s * (W / 2 + 0.016)], undefined, B);
      lamp(K, B, [2.3, 0.86, s * 0.66], 0.1, 1, "#f4ead0");
      K.add(cylX(0.05, 0.05, 0.03, 10), C("#b8463a", "ceramic"), [-2.38, 0.9, s * 0.8], undefined, B);
      K.add(cylX(0.045, 0.045, 0.03, 10), chrome, [1.62, 1.22, s * (W / 2 + 0.08)], undefined, B);
    }
    // rear double doors (panels + handles + windows)
    for (const s of [-1, 1]) {
      K.add(bbox(0.03, 1.5, 0.86, 0.01), paint, [-2.38, 0.55, s * 0.45], undefined, B);
      K.add(bbox(0.02, 0.36, 0.6, 0.01), glassMat(), [-2.4, 1.6, s * 0.45], undefined, B).castShadow = false;
      K.add(bbox(0.04, 0.05, 0.14, 0.01), chrome, [-2.41, 1.15, s * 0.1], undefined, B);
    }
    K.add(bbox(0.03, 1.52, 0.015, 0.004), C(PAL.dark, "matte"), [-2.395, 0.55, 0], undefined, B);
    K.add(bbox(0.04, 0.3, 1.2, 0.03), chrome, [2.34, 0.48, 0], undefined, B);
    bumper(K, B, 2.36, 0.4, W, 1); bumper(K, B, -2.38, 0.42, W, -1);
    // roof rack with a few crates
    for (const z of [-0.8, 0.8]) K.add(cylX(0.015, 0.015, 2.4, 6), chrome, [-0.8, 2.36, z], undefined, B);
    controls(K, built);
    return K.done();
  },
});

// ============================== yellow school bus ==============================
const BUS: AutoSpec = {
  L: 7.7, W: 2.3, bottom: 0.38, belt: 1.25, sill: 0.62, wheelR: 0.48, wheelW: 0.3, track: 1.95, axles: [2.7, -2.0], archR: 0.64,
  top: [[3.78, 0.5], [3.85, 0.85], [3.82, 1.05], [3.6, 1.16], [2.75, 1.22], [2.55, 1.25], [-3.72, 1.25], [-3.8, 1.2], [-3.8, 0.5]],
  cabin: { xa: 2.52, xb: 2.3, xc: -3.62, xd: -3.75, roof: 2.12, inset: 0.06, pillars: [1.6, 0.85, 0.1, -0.65, -1.4, -2.15, -2.9] },
  doors: [{ name: "door_front", x0: 1.62, x1: 2.45, side: 1 }, { name: "door_driver", x0: 1.62, x1: 2.45, side: -1 }],
  rows: [{ x: 2.0, seatH: 1.02, w: 0.6 }, { x: 0.9, seatH: 1.02 }, { x: 0.1, seatH: 1.02 }, { x: -0.7, seatH: 1.02 }, { x: -1.5, seatH: 1.02 }, { x: -2.3, seatH: 1.02 }, { x: -3.1, seatH: 1.02 }],
};
def({
  id: "veh_school_bus", name: "Yellow conventional school bus", tags: ["bus", "school", "kids", "midcentury", "road", "enterable", "storytelling"],
  periods: ["midcentury", "modern"], regions: ["north_america"], settings: ["school", "suburban", "rural", "urban"], size: [2.9, 2.5, 7.95],
  materials: VMAT,
  anchors: [...autoAnchors(BUS).filter((a) => a.id !== "enter_door_driver"), { id: "climb_steps", kind: "climb", pos: [-1.6, 0, 2.05], dir: [1, 0, 0], data: { stepH: 0.21, stepD: 0.28, steps: 3 } }],
  notes: "front entry door on the curb (right, -x) side; benches every 0.8 m; stop arm on the driver side",
  build: (K) => {
    const yel = C(K.p("color", "#d9a43a") as string, "enamel"), black = C("#2e2a2c", "enamel"), W = BUS.W, chrome = C(PAL.chrome, "metal");
    const built = autoBody(K, BUS, yel, { interior: "#8a8a80", seat: "#4a6a8a", rim: "#e3d6bd" });
    const B = built.body;
    // upper body band + rounded roof
    K.add(extrude([[2.32, 2.08], [-3.66, 2.08], [-3.74, 2.3], [2.28, 2.32]], W - 0.02, 0.12), yel, undefined, undefined, B);
    K.add(bbox(6.2, 0.03, W - 0.4, 0.01), C("#e3d6bd", "enamel"), [-0.65, 2.42, 0], undefined, B);
    // black rub rails + lettering board
    for (const y of [0.62, 0.95, 1.2]) for (const s of [-1, 1]) K.add(bbox(y > 1.1 ? 6.2 : 7.4, 0.035, 0.02, 0.008), black, [y > 1.1 ? -0.65 : -0.05, y, s * (W / 2 + 0.008)], undefined, B);
    for (const x of [2.45, -3.82]) { K.add(bbox(0.03, 0.2, 1.4, 0.02), black, [x, 2.15, 0], undefined, B); if (!K.far) K.add(bbox(0.02, 0.06, 1.0, 0.005), C("#d9a43a", "matte"), [x + Math.sign(x) * 0.02, 2.19, 0], undefined, B); }
    for (const s of [-1, 1]) {
      lamp(K, B, [3.85, 0.92, s * 0.7], 0.1, 1, "#f4ead0");
      for (const x of [2.47, -3.84]) { K.add(cylX(0.07, 0.07, 0.04, 12), C(x > 0 ? "#d9a43a" : "#b8463a", "emissive"), [x, 2.15, s * 0.82], undefined, B); }
      K.add(cylX(0.06, 0.06, 0.04, 10), C("#b8463a", "ceramic"), [-3.83, 0.9, s * 0.85], undefined, B);
      K.add(beam([2.7, 1.5, s * (W / 2)], [3.0, 1.55, s * (W / 2 + 0.3)], 0.02, 0.02), chrome, undefined, undefined, B);
      K.add(bbox(0.04, 0.3, 0.16, 0.02), black, [3.0, 1.45, s * (W / 2 + 0.32)], undefined, B);
    }
    K.add(bbox(0.05, 0.42, 1.1, 0.03), black, [3.85, 0.45, 0], undefined, B);
    if (!K.far) for (let i = 0; i < 6; i++) K.add(bbox(0.04, 0.025, 1.0, 0.005), chrome, [3.88, 0.48 + i * 0.06, 0], undefined, B);
    bumper(K, B, 3.86, 0.42, W, 1, black); bumper(K, B, -3.82, 0.45, W, -1, black);
    // stop arm (driver side) and entry steps
    K.add(cylX(0.18, 0.18, 0.02, 8), C("#b8463a", "enamel"), [1.9, 1.05, -(W / 2 + 0.04)], [PI / 2, 0, 0], B);
    for (let i = 0; i < 3; i++) K.add(bbox(0.8, 0.04, 0.28, 0.01), black, [2.03, 0.2 + i * 0.21, W / 2 - 0.2 - i * 0.06], undefined, B);
    const sw = new THREE.Group(); sw.position.set(2.2, 1.35, -0.6); sw.rotation.z = 1.0; B.add(sw);
    K.add(torus(0.22, 0.016, 6, K.seg(24)).rotateZ(PI / 2), C(PAL.dark, "plastic"), undefined, undefined, sw);
    controls(K, built, 85);
    return K.done();
  },
});

// ============================== bicycle ==============================
def({
  id: "veh_bicycle_roadster", name: "Roadster bicycle with front basket", tags: ["bicycle", "bike", "kid", "adult", "street", "rideable", "storytelling"],
  periods: ["early20c", "midcentury", "modern"], regions: ["global"], settings: ["urban", "suburban", "rural", "school"], size: [0.62, 1.0, 1.5],
  materials: ["mat_leather_brown", "mat_wood_pine_boards"],
  anchors: [sitA("sit_saddle", [0, 0.64, -0.17], [0, 0, 1], { ride: "bicycle", pedalY: 0.24 }), grip("grip_bar_l", [0.27, 0.9, 0.22], [0, 0, 1], "steer", "x", { pair: "grip_bar_r" }), grip("grip_bar_r", [-0.27, 0.9, 0.22], [0, 0, 1], "steer", "x", { pair: "grip_bar_l" }), { id: "enter_side", kind: "enter", pos: [0.55, 0, -0.1], dir: [-1, 0, 0], data: { mount: "step_over" } }],
  notes: "scaled to the V3 adults (hip 0.51 m): saddle 0.64 m, 0.54 m wheels. params.speed spins the wheels",
  build: (K) => {
    const frameC = C(String(K.p("color", K.pick(["#3f5a8a", "#7a2f32", "#3f6a4a", "#2e3440", "#c9a76a"]))), "enamel"), chrome = C(PAL.chrome, "metal"), R = 0.27, tr = 0.018;
    const rearA: V3 = [0, R, -0.45], frontA: V3 = [0, R, 0.45], bb: V3 = [0, 0.22, -0.04], seat: V3 = [0, 0.6, -0.14], headT: V3 = [0, 0.76, 0.27], headB: V3 = [0, 0.6, 0.31];
    const tubeR = 0.016;
    for (const [a, b] of [[bb, seat], [seat, headT], [bb, headB], [headB, headT]] as [V3, V3][]) K.add(rod(a, b, tubeR, tubeR, 8), frameC);
    for (const s of [-1, 1]) { K.add(rod([s * 0.04, rearA[1], rearA[2]], [s * 0.025, bb[1], bb[2]], 0.01, 0.01, 6), frameC); K.add(rod([s * 0.04, rearA[1], rearA[2]], [s * 0.02, seat[1], seat[2]], 0.01, 0.01, 6), frameC); }
    for (const s of [-1, 1]) K.add(tube([[s * 0.02, headB[1], headB[2]], [s * 0.04, 0.42, 0.38], [s * 0.045, R, frontA[2]]], 0.011, 6), frameC);
    const wr = wireWheel(K, R, tr, 28), wf = wireWheel(K, R, tr, 28); wr.position.set(...rearA); wf.position.set(...frontA); wr.name = "wheel_r"; wf.name = "wheel_f"; K.g.add(wr, wf);
    // mudguards
    for (const [c, a0, a1] of [[rearA, 0.6, 2.9], [frontA, 0.2, 2.4]] as [V3, number, number][]) K.add(torus(R + 0.02, 0.022, 4, 18, a1 - a0).rotateY(PI / 2).rotateX(0).rotateX(a0).scale(1, 1, 1), frameC, c, [0, 0, 0]);
    // seat post + sprung leather saddle
    K.add(rod(seat, [0, 0.62, -0.16], 0.012, 0.012, 6), chrome);
    K.add(blobGeo(0.1, 2, 0.05, K.r, [0.7, 0.25, 1.25]), mat("mat_leather_brown"), [0, 0.64, -0.17]);
    for (const s of [-1, 1]) K.add(tube([[s * 0.04, 0.62, -0.24], [s * 0.05, 0.6, -0.25], [s * 0.04, 0.58, -0.24]], 0.006, 4), chrome);
    // stem, swept-back handlebars, grips, bell, lamp
    K.add(rod(headT, [0, 0.86, 0.26], 0.012, 0.012, 6), chrome);
    K.add(tube([[-0.27, 0.9, 0.2], [-0.2, 0.88, 0.26], [0, 0.86, 0.28], [0.2, 0.88, 0.26], [0.27, 0.9, 0.2]], 0.01, 6), chrome);
    for (const s of [-1, 1]) K.add(cylX(0.016, 0.016, 0.09, 8), C("#4a3020", "rubber"), [s * 0.27, 0.9, 0.2], [0, s * 0.5, 0]);
    K.add(lathe([[0.001, 0], [0.022, 0], [0.018, 0.015], [0.001, 0.022]], 10), chrome, [0.12, 0.875, 0.28]);
    // crank, chainring, pedals, chain
    K.add(torus(0.085, 0.008, 4, 18).rotateZ(PI / 2), chrome, [-0.05, bb[1], bb[2]]);
    K.add(torus(0.035, 0.006, 4, 10).rotateZ(PI / 2), chrome, [-0.05, rearA[1], rearA[2]]);
    K.add(tube([[-0.05, bb[1] + 0.085, bb[2]], [-0.05, rearA[1] + 0.035, rearA[2]]], 0.004, 3), C("#3a3a3e", "metal"));
    K.add(tube([[-0.05, bb[1] - 0.085, bb[2]], [-0.05, rearA[1] - 0.035, rearA[2]]], 0.004, 3), C("#3a3a3e", "metal"));
    const ca = K.r() * TAU;
    for (const s of [-1, 1]) { const e: V3 = [s * 0.07, bb[1] + Math.sin(ca) * 0.12 * s, bb[2] + Math.cos(ca) * 0.12 * s]; K.add(rod([s * 0.05, bb[1], bb[2]], e, 0.008, 0.008, 5), chrome); K.add(bbox(0.08, 0.02, 0.05, 0.005), C(PAL.dark, "rubber"), [s * 0.11, e[1] - 0.01, e[2]]); }
    // wicker basket on the front + kickstand
    K.add(bbox(0.3, 0.2, 0.22, 0.02), C("#b08a52", "fabric"), [0, 0.68, 0.46]);
    K.add(bbox(0.27, 0.02, 0.19, 0.005), C("#6a4a30", "fabric"), [0, 0.87, 0.46]);
    if (K.chance(0.6)) K.add(blobGeo(0.07, 1, 0.3, K.r, [1.2, 0.9, 1]), C(K.pick(["#b8763a", "#6a9a3a", "#b4483a"]), "matte"), [0.05, 0.9, 0.45]);
    K.add(rod([0.03, 0.2, -0.1], [0.14, 0.0, -0.22], 0.008, 0.008, 4), chrome);
    spinner(K.g, [{ o: wr, r: R }, { o: wf, r: R }], Number(K.p("speed", 0)));
    return K.done();
  },
});

// ============================== motor scooter ==============================
def({
  id: "veh_motor_scooter", name: "1950s motor scooter (step-through)", tags: ["scooter", "motorbike", "urban", "mediterranean", "midcentury", "rideable"],
  periods: ["midcentury"], regions: ["mediterranean", "western_europe", "global"], settings: ["urban", "coastal", "suburban"], size: [0.72, 1.12, 1.6],
  materials: ["mat_leather_brown"],
  anchors: [sitA("sit_rider", [0, 0.6, -0.28], [0, 0, 1], { ride: "scooter", footY: 0.22 }), sitA("sit_pillion", [0, 0.62, -0.55], [0, 0, 1], { ride: "scooter" }), grip("grip_l", [0.33, 0.98, 0.42], [0, 0, 1], "steer", "x", { pair: "grip_r" }), grip("grip_r", [-0.33, 0.98, 0.42], [0, 0, 1], "steer", "x", { pair: "grip_l" })],
  build: (K) => {
    const col = C(String(K.p("color", K.pick(["#8fb0a8", "#c9a76a", "#a8463a", "#7fa0c0", "#e3d6bd"]))), "enamel"), chrome = C(PAL.chrome, "metal"), R = 0.2, W = 0.36;
    const B = new THREE.Group(); B.rotation.y = -PI / 2; K.g.add(B);   // profile space: +x = front
    // floorboard + leg shield + cowl, from side profiles extruded across the width
    K.add(extrude([[-0.3, 0.17], [0.42, 0.17], [0.48, 0.24], [-0.3, 0.24]], W, 0.03), col, undefined, undefined, B);
    K.add(extrude([[0.38, 0.17], [0.52, 0.17], [0.6, 0.6], [0.56, 0.92], [0.48, 0.92], [0.46, 0.6]], W + 0.14, 0.05), col, undefined, undefined, B);
    K.add(extrude([[-0.78, 0.25], [-0.22, 0.2], [-0.12, 0.3], [-0.16, 0.52], [-0.4, 0.58], [-0.68, 0.55], [-0.82, 0.42]], W + 0.12, 0.12), col, undefined, undefined, B);
    K.add(bbox(0.55, 0.08, 0.3, 0.04), mat("mat_leather_brown"), [-0.42, 0.55, 0], undefined, B);
    K.add(cylZ(0.04, 0.04, 0.08, 10), chrome, [-0.84, 0.42, 0], undefined, B);
    K.add(cylZ(0.035, 0.035, 0.06, 10).rotateY(PI / 2), C("#b8463a", "ceramic"), [-0.86, 0.48, 0], undefined, B);
    // front fender, fork, headset with round headlamp + bars
    K.add(torus(R + 0.03, 0.05, 6, 14, PI * 0.9).rotateY(PI / 2).rotateZ(0).rotateX(0), col, [0.62, R, 0], [0, 0, 0.15], B);
    K.add(rod([0.62, R, 0], [0.54, 0.92, 0], 0.025, 0.025, 8), C("#3a3a3e", "metal"), undefined, undefined, B);
    K.add(bbox(0.16, 0.12, 0.2, 0.05), col, [0.54, 0.9, 0], undefined, B);
    lamp(K, B, [0.62, 0.98, 0], 0.07, 1, "#f4ead0");
    K.add(cylZ(0.016, 0.016, 0.62, 8), chrome, [0.52, 0.98, 0], undefined, B);
    for (const s of [-1, 1]) K.add(cylZ(0.022, 0.022, 0.1, 8), C(PAL.dark, "rubber"), [0.52, 0.98, s * 0.33], undefined, B);
    for (const s of [-1, 1]) K.add(cylX(0.03, 0.03, 0.03, 8), chrome, [0.5, 1.08, s * 0.2], undefined, B);
    // wheels (world space)
    const wf = carWheel(K, R, 0.1, { lugs: 4, rim: "#d9d4c8" }), wr = carWheel(K, R, 0.1, { lugs: 4, rim: "#d9d4c8" });
    wf.position.set(0, R, 0.62); wr.position.set(0, R, -0.52); wf.name = "wheel_f"; wr.name = "wheel_r"; K.g.add(wf, wr);
    K.add(rod([0.08, 0.02, -0.15], [0.12, 0.17, -0.1], 0.01, 0.01, 4), chrome);   // stand
    K.add(cylZ(0.03, 0.035, 0.3, 8), chrome, [-0.18, 0.2, -0.62]);                  // exhaust
    spinner(K.g, [{ o: wf, r: R }, { o: wr, r: R }], Number(K.p("speed", 0)));
    return K.done();
  },
});

// ============================== farm wagon ==============================
def({
  id: "veh_farm_wagon", name: "Wooden farm wagon (no animal), loaded", tags: ["wagon", "cart", "farm", "village", "historical", "rural", "storytelling"],
  periods: ["medieval", "renaissance", "victorian", "industrial", "early20c"], regions: ["global"], settings: ["rural"], size: [1.7, 1.7, 4.4],
  materials: ["mat_wood_oak_planks", "mat_wood_weathered"], deps: ["prop_hay_bale", "prop_barrel_oak", "prop_sack_pile", "prop_crate_stack"],
  anchors: [sitA("sit_driver", [0.25, 1.28, 0.85], [0, 0, 1], { climb: 1 }), sitA("sit_passenger", [-0.25, 1.28, 0.85], [0, 0, 1], { climb: 1 }), { id: "climb_front", kind: "climb", pos: [0.95, 0, 0.75], dir: [-1, 0, 0], data: { stepH: 0.4, stepD: 0.2, steps: 3 } }, { id: "place_bed", kind: "place", pos: [0, 0.86, -0.4], data: { w: 1.1, d: 2.0 } }],
  notes: "params.load: hay | barrels | sacks | crates | empty; params.speed spins the wheels",
  build: (K) => {
    const wood = mat(K.pick(["mat_wood_oak_planks", "mat_wood_weathered"])), iron = C(PAL.iron, "metal"), bedY = 0.82, L = 2.5, BW = 1.2;
    // undercarriage: axles, bolsters, reach pole
    const wheels: { o: THREE.Object3D; r: number }[] = [];
    for (const [z, r] of [[0.6, 0.4], [-1.25, 0.5]] as const) {
      K.add(cylX(0.04, 0.04, 1.45, 8), iron, [0, r, z]);
      K.add(bbox(1.3, 0.12, 0.14, 0.02), wood, [0, r + 0.03, z]);
      K.add(bbox(1.25, bedY - r - 0.15, 0.12, 0.02), wood, [0, r + 0.15, z]);
      for (const s of [-1, 1]) { const w = woodWheel(K, r, 0.07, r > 0.45 ? 14 : 12, "mat_wood_oak_planks", mat); w.position.set(s * 0.72, r, z); w.name = `wheel_${z > 0 ? "f" : "r"}${s > 0 ? "l" : "r"}`; K.g.add(w); wheels.push({ o: w, r }); }
    }
    K.add(beam([0, 0.42, 0.6], [0, 0.5, -1.25], 0.08, 0.06), wood);
    // tongue resting on the ground with a yoke bar
    K.add(beam([0, 0.42, 0.65], [0, 0.04, 2.15], 0.08, 0.07), wood);
    K.add(cylX(0.03, 0.03, 0.7, 8), wood, [0, 0.07, 2.1]);
    // bed floor, side boards with stakes, tailboard
    for (let i = 0; i < 8; i++) K.add(slatFlat(BW, L / 8 - 0.005, 0.04, K.r), wood, [0, bedY, -0.3 - L / 2 + (i + 0.5) * (L / 8)], undefined);
    for (const s of [-1, 1]) {
      for (const y of [0.15, 0.38]) K.add(slatEdge(L, 0.18, 0.035, K.r).rotateY(PI / 2), wood, [s * (BW / 2 + 0.02), bedY + y, -0.3]);
      for (const z of [-1.5, -0.7, 0.1, 0.9]) { K.add(slatUp(0.62, 0.06, 0.05, K.r), wood, [s * (BW / 2 + 0.06), bedY + 0.27, z]); nails(K, [[s * (BW / 2 + 0.09), bedY + 0.25, z], [s * (BW / 2 + 0.09), bedY + 0.47, z]], 0.008, iron, "x"); }
    }
    K.add(slatEdge(BW, 0.4, 0.04, K.r), wood, [0, bedY + 0.25, -1.55]);
    K.add(slatEdge(BW, 0.45, 0.04, K.r), wood, [0, bedY + 0.27, 0.95]);
    // driver bench + footboard + brake lever
    K.add(slatFlat(1.1, 0.3, 0.05, K.r), wood, [0, 1.26, 0.85]);
    for (const s of [-1, 1]) K.add(bbox(0.06, 0.4, 0.28, 0.01), wood, [s * 0.5, bedY + 0.04, 0.85]);
    K.add(slatFlat(1.1, 0.3, 0.035, K.r).rotateX(0.5), wood, [0, 0.95, 1.18]);
    K.add(rod([0.62, 0.7, 0.75], [0.66, 1.4, 0.82], 0.02, 0.015, 6), iron);
    // load
    const load = String(K.p("load", K.pick(["hay", "barrels", "sacks", "crates"])));
    const put = (id: string, x: number, z: number, ry: number, seed: number, y = bedY + 0.02) => { const o = meshOf(id).build({ seed, lod: K.lod === 0 ? 1 : K.lod }); o.position.set(x, y, z); o.rotation.y = ry; K.g.add(o); };
    if (load === "hay") { put("prop_hay_bale", 0, -0.2, PI / 2, 11); put("prop_hay_bale", 0, -1.15, PI / 2, 12); put("prop_hay_bale", 0, -0.7, PI / 2, 13, bedY + 0.5); }
    else if (load === "barrels") { put("prop_barrel_oak", 0.28, -0.3, 0, 14); put("prop_barrel_oak", -0.28, -0.6, 1, 15); put("prop_barrel_oak", 0.2, -1.2, 2, 16); }
    else if (load === "sacks") put("prop_sack_pile", 0, -0.6, PI / 2, 17);
    else if (load === "crates") put("prop_crate_stack", 0, -0.6, PI / 2, 18);
    spinner(K.g, wheels, Number(K.p("speed", 0)));
    return K.done();
  },
});

// ============================== rowboat ==============================
/** lofted hull surface: u along length (stern -> bow), v round the section (port gunwale -> keel -> starboard) */
const hullGeo = (L: number, Wm: number, H: number, k: number, nu: number, nv: number, inset = 0) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, t = u * 2 - 1, z = t * L / 2;
    const hw = Math.max(0.004, (Wm / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t + 0.12 * (1 - t * t)), t > 0 ? 2.2 : 3.2)), 0.55)) - inset;
    const sheer = H + 0.14 * t * t + (t > 0 ? 0.05 * t : 0), keel = 0.06 + 0.12 * Math.pow(Math.abs(t), 3) + inset * 1.5;
    for (let j = 0; j <= nv; j++) {
      const ph = -PI / 2 + (j / nv) * PI, x = Math.max(0.0, hw) * Math.sin(ph), y = sheer - (sheer - keel) * Math.pow(Math.cos(ph), k);
      pos.push(x, y, z); uv.push(z, ((j / nv) * 2 - 1) * (H + Wm / 2));
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; if (inset > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
def({
  id: "veh_rowboat", name: "Clinker rowboat with oars", tags: ["boat", "rowboat", "lake", "river", "coastal", "water", "enterable", "storytelling"],
  periods: ["victorian", "early20c", "midcentury", "modern"], regions: ["global"], settings: ["coastal", "wild", "rural"], size: [1.4, 0.75, 3.4],
  materials: ["mat_wood_oak_planks", "mat_wood_weathered"],
  anchors: [sitA("sit_rower", [0, 0.36, -0.1], [0, 0, -1], { ride: "row" }), sitA("sit_stern", [0, 0.4, -1.1], [0, 0, 1]), sitA("sit_bow", [0, 0.42, 0.9], [0, 0, -1]), grip("grip_oar_l", [0.32, 0.55, -0.35], [0, 0, 1], "row", "x", { pair: "grip_oar_r" }), grip("grip_oar_r", [-0.32, 0.55, -0.35], [0, 0, 1], "row", "x", { pair: "grip_oar_l" }), { id: "enter", kind: "enter", pos: [0.95, 0, 0], dir: [-1, 0, 0], data: { step: "over_gunwale" } }],
  notes: "keel at y = 0; float it with absY at the water line (~0.18 m draught). Clinker strakes are geometric steps on the outer hull.",
  build: (K) => {
    const L = 3.1, Wm = 1.25, H = 0.5, nu = K.seg(24, 10), nv = K.seg(14, 8);
    const outC = C(String(K.p("color", K.pick(["#3f6a8a", "#a8463a", "#3f6a4a", "#e3d6bd", "#c9a76a"]))), "paint"), inner = mat("mat_wood_oak_planks");
    const og = hullGeo(L, Wm, H, 1.6, nu, nv);
    // clinker steps: quantise the section height into strakes (outer only)
    const p = og.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const s = Math.floor(y / 0.09); const f = (y / 0.09 - s); p.setX(i, x * (1 + 0.025 * f)); }
    og.computeVertexNormals();
    K.add(og, outC);
    K.add(hullGeo(L, Wm, H, 1.6, nu, nv, 0.03), inner);
    // gunwale rail, keel strip, stem, transom, thwarts, oarlocks, oars
    const rail: V3[] = []; const n = 16;
    for (let s = -1; s <= 1; s += 2) { rail.length = 0; for (let i = 1; i < n; i++) { const u = i / n, t = u * 2 - 1, hw = (Wm / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t + 0.12 * (1 - t * t)), t > 0 ? 2.2 : 3.2)), 0.55); rail.push([s * hw, H + 0.14 * t * t + (t > 0 ? 0.05 * t : 0), (t * L) / 2]); } K.add(tube(rail, 0.025, 5), mat("mat_wood_weathered")); }
    K.add(beam([0, 0.02, -L / 2 + 0.2], [0, 0.02, L / 2 - 0.3], 0.05, 0.05), mat("mat_wood_weathered"));
    K.add(extrude([[-0.28, 0.2], [0.28, 0.2], [0.36, 0.62], [-0.36, 0.62]], 0.04, 0.01), inner, [0, 0, -L / 2 + 0.05]);
    for (const [z, y, w] of [[-0.1, 0.33, 1.05], [-1.05, 0.38, 0.75], [0.85, 0.4, 0.75]] as const) K.add(slatFlat(w, 0.22, 0.035, K.r), inner, [0, y, z]);
    for (const s of [-1, 1]) {
      K.add(tube([[s * 0.6, 0.56, -0.16], [s * 0.62, 0.62, -0.1], [s * 0.6, 0.56, -0.04]], 0.008, 4), C("#8a8c90", "metal"));
      const oar = new THREE.Group(); oar.position.set(s * 0.3, 0.36, -0.2); oar.rotation.y = s * -0.06; K.g.add(oar);
      K.add(cylZ(0.02, 0.02, 1.9, 8), mat("mat_wood_weathered"), [0, 0, 0.2], undefined, oar);
      K.add(bbox(0.12, 0.012, 0.45, 0.005), mat("mat_wood_weathered"), [0, -0.006, 1.2], undefined, oar);
    }
    K.add(torus(0.12, 0.02, 5, 12), C("#b49a6a", "fabric"), [0, 0.12, 1.2]);   // coiled painter rope
    return K.done();
  },
});

// ============================== vintage tractor ==============================
def({
  id: "veh_tractor_vintage", name: "Vintage farm tractor (1940s-50s)", tags: ["tractor", "farm", "rural", "midcentury", "rideable", "storytelling"],
  periods: ["early20c", "midcentury"], regions: ["global"], settings: ["rural"], size: [2.1, 1.95, 2.8],
  materials: ["mat_metal_rust"],
  anchors: [sitA("sit_driver", [0, 1.12, -0.75], [0, 0, 1], { climb: 1, footY: 0.6 }), { id: "climb", kind: "climb", pos: [0.95, 0, -0.35], dir: [-1, 0, 0], data: { stepH: 0.3, stepD: 0.15, steps: 3 } }, grip("grip_wheel", [0, 1.42, -0.32], [0, 0, 1], "steer", "x")],
  notes: "params.speed spins the wheels; rear lug tyres, narrow front tricycle-style pair",
  build: (K) => {
    const red = C(String(K.p("color", K.pick(["#a8463a", "#5a7a4a", "#8a8c88", "#c9a259", "#3f5a8a"]))), "enamel"), steelC = C("#4a4a4e", "metal"), rim = K.pick(["#e3d6bd", "#c9a259", "#8a8c88"]);
    // engine + hood + radiator
    K.add(bbox(0.56, 0.55, 1.5, 0.06), red, [0, 0.62, 0.45]);
    K.add(bbox(0.5, 0.42, 1.1, 0.03), steelC, [0, 0.3, 0.4]);
    K.add(bbox(0.62, 0.72, 0.16, 0.05), red, [0, 0.42, 1.22]);
    K.add(bbox(0.46, 0.5, 0.03, 0.01), C(PAL.dark, "metal"), [0, 0.52, 1.3]);
    if (!K.far) for (let i = 0; i < 8; i++) K.add(bbox(0.44, 0.012, 0.02, 0.003), C("#6a6a6e", "metal"), [0, 0.56 + i * 0.055, 1.315]);
    K.add(cyl(0.04, 0.045, 0.75, 10), C("#3a3a3e", "metal"), [0.18, 1.1, 0.85]);                    // exhaust stack
    K.add(cyl(0.06, 0.05, 0.08, 10), C("#3a3a3e", "metal"), [0.18, 1.82, 0.85]);
    K.add(cyl(0.07, 0.07, 0.35, 10), red, [-0.18, 1.12, 0.95]);                                     // air cleaner
    if (K.chance(0.5)) K.add(hoop(0.072, 0.06, 0.002, 10), mat("mat_metal_rust"), [-0.18, 1.3, 0.95]);
    // transmission housing, fenders, seat, steering
    K.add(bbox(0.6, 0.6, 0.6, 0.06), red, [0, 0.38, -0.55]);
    for (const s of [-1, 1]) {
      K.add(torus(0.7, 0.025, 4, 18, PI * 0.75).rotateY(PI / 2).rotateX(PI * 0.12), red, [s * 0.58, 0.66, -0.72]);
      K.add(extrude([[-0.62, 0], [0.42, 0], [0.42, 0.06], [-0.62, 0.06]], 0.42, 0.02).rotateY(PI / 2), red, [s * 0.58, 1.38, -0.72], [0, 0, 0]);
    }
    for (const s of [-1, 1]) K.add(tube([[s * 0.58, 1.39, -0.3], [s * 0.58, 1.3, 0.0], [s * 0.58, 1.0, 0.1]], 0.012, 4), red);
    K.add(rod([0, 0.68, -0.6], [0, 1.08, -0.78], 0.03, 0.03, 6), steelC);
    K.add(extrude([[-0.2, 0], [0.2, 0], [0.22, 0.05], [0.18, 0.2], [0.1, 0.22], [-0.2, 0.05]], 0.4, 0.03).rotateY(PI / 2), C(PAL.dark, "enamel"), [0, 1.08, -0.78]);
    K.add(rod([0, 0.95, 0.2], [0, 1.42, -0.3], 0.02, 0.02, 6), steelC);
    const sw = new THREE.Group(); sw.position.set(0, 1.42, -0.32); sw.rotation.x = -0.9; K.g.add(sw);
    K.add(torus(0.19, 0.016, 6, K.seg(20)), C(PAL.dark, "plastic"), undefined, undefined, sw);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; K.add(rod([0, 0, 0], [Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19], 0.008, 0.008, 4), C(PAL.dark, "plastic"), undefined, undefined, sw); }
    for (const s of [-1, 1]) K.add(bbox(0.25, 0.03, 0.3, 0.01), steelC, [s * 0.42, 0.58, -0.25]);   // foot plates
    K.add(bbox(0.3, 0.06, 0.12, 0.01), steelC, [0, 0.35, -0.95]);                                  // drawbar
    // wheels
    const wheels: { o: THREE.Object3D; r: number }[] = [];
    for (const s of [-1, 1]) {
      const rw = lugWheel(K, 0.66, 0.32, rim); rw.position.set(s * 0.68, 0.66, -0.72); rw.name = `wheel_r${s > 0 ? "l" : "r"}`; K.g.add(rw); wheels.push({ o: rw, r: 0.66 });
      const fw = carWheel(K, 0.32, 0.14, { rim, lugs: 5, side: s > 0 ? 1 : -1 }); fw.position.set(s * 0.42, 0.32, 0.95); fw.name = `wheel_f${s > 0 ? "l" : "r"}`; K.g.add(fw); wheels.push({ o: fw, r: 0.32 });
    }
    K.add(cylX(0.04, 0.04, 0.95, 8), steelC, [0, 0.32, 0.95]);
    for (const s of [-1, 1]) lampSmall(K, [s * 0.22, 1.0, 1.22]);
    spinner(K.g, wheels, Number(K.p("speed", 0)));
    return K.done();
  },
});
const lampSmall = (K: Kit, p: V3) => { K.add(cylZ(0.06, 0.06, 0.06, 12), C(PAL.chrome, "metal"), p); K.add(cylZ(0.05, 0.05, 0.01, 12), C("#f4ead0", "emissive"), [p[0], p[1], p[2] + 0.035]); };

void [hoop, slatUp, along, glassMat, cyl, sphere, extrude, PI];
