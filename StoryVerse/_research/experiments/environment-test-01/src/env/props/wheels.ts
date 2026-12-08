// Wheels shared by props and vehicles. Every wheel is built centred at its hub with the AXLE ALONG X (wheel plane yz),
// so a vehicle rotates the wheel group about x to roll it (spin = distance / radius).
import * as THREE from "three";
import { Kit, C, PAL, torus, lathe, cyl, cylX, bbox, rod, PI, TAU } from "./kit";

/** rubber tyre + pressed steel rim + chrome hubcap + lug nuts (cars, trucks, bus, van). side = +1 outer face at +x */
export const carWheel = (K: Kit, r: number, w: number, o: { rim?: string; cap?: string; whitewall?: boolean; side?: 1 | -1; lugs?: number } = {}) => {
  const g = new THREE.Group(), side = o.side ?? 1, seg = K.seg(28, 12);
  const tr = r * 0.36; // tyre section height
  // tyre: rounded section revolved about the axle
  const prof: [number, number][] = [];
  const n = K.fine ? 10 : 6;
  for (let i = 0; i <= n; i++) { const a = -PI / 2 + (i / n) * PI; prof.push([r - tr * 0.5 + Math.cos(a) * tr * 0.5, Math.sin(a) * w * 0.5]); }
  const tyre = lathe([[r - tr, -w * 0.42], ...prof, [r - tr, w * 0.42]], seg).rotateZ(PI / 2);
  K.add(tyre, C(PAL.rubber, "rubber"), undefined, undefined, g);
  if (o.whitewall) K.add(torus(r - tr * 0.55, tr * 0.16, 6, seg).rotateZ(PI / 2).translate(side * w * 0.45, 0, 0), C("#e6e0d2", "rubber"), undefined, undefined, g);
  // rim dish
  const rimR = r - tr * 0.92, rim = lathe([[rimR, -w * 0.38], [rimR, w * 0.4], [rimR * 0.82, w * 0.36], [rimR * 0.55, w * 0.22], [0.001, w * 0.2]], seg).rotateZ(side > 0 ? -PI / 2 : PI / 2);
  K.add(rim, C(o.rim ?? "#d9d4c8", "enamel"), undefined, undefined, g);
  // hubcap dome
  const cap = lathe([[rimR * 0.62, 0], [rimR * 0.6, 0.02], [rimR * 0.4, 0.045], [0.001, 0.055]], seg).rotateZ(side > 0 ? -PI / 2 : PI / 2).translate(side * w * 0.2, 0, 0);
  K.add(cap, C(o.cap ?? PAL.chrome, "metal"), undefined, undefined, g);
  if (!K.far) {
    const L = o.lugs ?? 5;
    for (let i = 0; i < L; i++) { const a = (i / L) * TAU; K.add(cylX(0.014, 0.014, 0.03, 6), C(PAL.iron, "metal"), [side * w * 0.21, Math.cos(a) * rimR * 0.72, Math.sin(a) * rimR * 0.72], undefined, g); }
  }
  return g;
};

/** wooden cart wheel: iron tyre, felloe, tapered spokes, turned hub (wagons, cart wheel prop) */
export const woodWheel = (K: Kit, r: number, w: number, spokes = 12, wood = "mat_wood_oak_planks", m: (id: string) => THREE.Material) => {
  const g = new THREE.Group(), seg = K.seg(32, 14), W = m(wood);
  K.add(torus(r - 0.012, 0.016, 6, seg).rotateZ(PI / 2), C(PAL.iron, "metal"), undefined, undefined, g);                     // iron tyre
  // felloe: wide wooden ring (lathe rectangle)
  const fr0 = r - 0.075, fr1 = r - 0.02;
  K.add(lathe([[fr0, -w / 2], [fr1, -w / 2], [fr1, w / 2], [fr0, w / 2], [fr0, -w / 2]], seg).rotateZ(PI / 2), W, undefined, undefined, g);
  // felloe joints (dark seams) + nail heads
  if (!K.far) for (let i = 0; i < spokes / 2; i++) { const a = (i / (spokes / 2)) * TAU + 0.13; K.add(bbox(w * 1.02, 0.008, 0.06, 0.002), C("#3a2a20", "matte"), [0, Math.cos(a) * (fr0 + 0.028) - 0.004, Math.sin(a) * (fr0 + 0.028)], [-a, 0, 0], g); }
  // hub (nave)
  const hubR = r * 0.16;
  K.add(lathe([[0.001, -w * 1.1], [hubR * 0.6, -w * 1.1], [hubR, -w * 0.5], [hubR * 1.05, 0], [hubR, w * 0.5], [hubR * 0.6, w * 1.1], [0.001, w * 1.1]], K.seg(14)).rotateZ(PI / 2), W, undefined, undefined, g);
  K.add(torus(hubR * 0.98, 0.008, 5, K.seg(14)).rotateZ(PI / 2).translate(w * 0.5, 0, 0), C(PAL.iron, "metal"), undefined, undefined, g);
  K.add(torus(hubR * 0.98, 0.008, 5, K.seg(14)).rotateZ(PI / 2).translate(-w * 0.5, 0, 0), C(PAL.iron, "metal"), undefined, undefined, g);
  K.add(cylX(hubR * 0.35, hubR * 0.35, w * 2.4, 8), C(PAL.iron, "metal"), undefined, undefined, g);
  // spokes (slightly dished)
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU, c = Math.cos(a), s = Math.sin(a);
    K.add(rod([0.01, c * hubR * 0.9, s * hubR * 0.9], [0, c * (fr0 + 0.01), s * (fr0 + 0.01)], 0.022, 0.015, K.fine ? 7 : 5), W, undefined, undefined, g);
  }
  return g;
};

/** bicycle / motorbike wheel: tyre, thin rim, hub and wire spokes (spokes skipped at lod 2) */
export const wireWheel = (K: Kit, r: number, tyreR: number, spokes = 24, rimCol = PAL.chrome) => {
  const g = new THREE.Group(), seg = K.seg(32, 14);
  K.add(torus(r - tyreR, tyreR, 8, seg).rotateZ(PI / 2), C(PAL.rubber, "rubber"), undefined, undefined, g);
  const rr = r - tyreR * 2.1;
  K.add(lathe([[rr - 0.012, -0.012], [rr, -0.014], [rr, 0.014], [rr - 0.012, 0.012], [rr - 0.012, -0.012]], seg).rotateZ(PI / 2), C(rimCol, "metal"), undefined, undefined, g);
  K.add(cylX(0.024, 0.024, 0.09, 10), C(rimCol, "metal"), undefined, undefined, g);
  if (!K.far) for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU, s = i % 2 ? 1 : -1;
    K.add(rod([s * 0.035, Math.cos(a + 0.2) * 0.02, Math.sin(a + 0.2) * 0.02], [0, Math.cos(a) * (rr - 0.01), Math.sin(a) * (rr - 0.01)], 0.0022, 0.0022, 3), C("#b9bdc0", "metal"), undefined, undefined, g);
  }
  return g;
};

/** solid tractor / industrial wheel with chunky lugs (rear tractor tyres) */
export const lugWheel = (K: Kit, r: number, w: number, rim = "#b8463a") => {
  const g = new THREE.Group(), seg = K.seg(30, 14), tr = r * 0.3;
  K.add(lathe([[r - tr, -w / 2], [r - 0.02, -w / 2], [r, -w * 0.4], [r, w * 0.4], [r - 0.02, w / 2], [r - tr, w / 2]], seg).rotateZ(PI / 2), C(PAL.rubber, "rubber"), undefined, undefined, g);
  const nl = K.far ? 0 : 18;
  for (let i = 0; i < nl; i++) {
    const a = (i / nl) * TAU;
    for (const s of [-1, 1]) K.add(bbox(w * 0.42, 0.05, 0.07, 0.01).translate(s * w * 0.24, -0.025, 0).rotateY(s * 0.35).translate(0, r + 0.01, 0).rotateX(a), C(PAL.rubber, "rubber"), undefined, undefined, g);
  }
  K.add(lathe([[r - tr, -w * 0.3], [r - tr, w * 0.3], [(r - tr) * 0.4, w * 0.2], [0.001, w * 0.25]], seg).rotateZ(-PI / 2), C(rim, "enamel"), undefined, undefined, g);
  K.add(lathe([[r - tr, w * 0.3], [r - tr, -w * 0.3], [(r - tr) * 0.4, -w * 0.2], [0.001, -w * 0.25]], seg).rotateZ(-PI / 2), C(rim, "enamel"), undefined, undefined, g);
  if (!K.far) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; K.add(cylX(0.02, 0.02, w * 0.6, 6), C(PAL.iron, "metal"), [0, Math.cos(a) * (r - tr) * 0.55, Math.sin(a) * (r - tr) * 0.55], undefined, g); }
  void cyl;
  return g;
};

/** wheel spin helper for vehicles: rolls every registered wheel group by speed (m/s) * t / radius */
export const spinner = (root: THREE.Object3D, wheels: { o: THREE.Object3D; r: number }[], speed: number) => {
  for (const w of wheels) w.o.userData.keep = true;
  root.userData.wheels = wheels.map((w) => w.o.name);
  root.userData.update = (t: number) => { const s = Number(root.userData.speed ?? speed); for (const w of wheels) w.o.rotation.x = (s * t) / w.r; };
};
