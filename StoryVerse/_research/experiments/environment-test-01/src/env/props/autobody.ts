// Profile-based automotive body builder (sedan, pickup, van, bus). The side profile (x = length, front +x; y = up)
// is a polygon with real wheel-arch notches; it is CLIPPED into nose / tail / floor / door pieces and each piece is
// extruded across the width with a bevel (rounded body edges, natural panel gaps at the cuts). The profile space is
// rotated so +x(profile) = +z(world, front) and +z(profile width) = -x(world). Doors are separate pivot groups hinged
// at their front edge (userData.setDoor(name, k)); glass is the transparent library glass so seats and seated
// characters read through the windows; wheels are separate kept groups spun by userData.update(t).
import * as THREE from "three";
import { Kit, C, PAL, mat, bbox, cyl, lathe, tube, extrude, torus, rod, beam, cylX, cylZ, sphere, glassMat, PI, TAU } from "./kit";
import { carWheel, spinner } from "./wheels";
import type { Anchor, V3 } from "../core/types";

type P2 = [number, number];
/** Sutherland-Hodgman clip of a (possibly concave) polygon against f(p) >= 0 */
export const clip = (P: P2[], f: (p: P2) => number): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
};
const band = (P: P2[], x0: number, x1: number, y0 = -9, y1 = 9) => clip(clip(clip(clip(P, (p) => p[0] - x0), (p) => x1 - p[0]), (p) => p[1] - y0), (p) => y1 - p[1]);

export type DoorSpec = { name: string; x0: number; x1: number; side: 1 | -1 };
export type AutoSpec = {
  L: number; W: number; bottom: number; belt: number; sill: number;
  wheelR: number; wheelW: number; track: number; axles: number[]; archR: number;
  /** top edge of the lower body from the FRONT face to the REAR face (x descending), incl. both faces */
  top: P2[];
  /** greenhouse: windshield base xa, roof front xb, roof rear xc, rear glass base xd, roof height */
  cabin: { xa: number; xb: number; xc: number; xd: number; roof: number; inset?: number; pillars?: number[] };
  doors: DoorSpec[];
  rows: { x: number; seatH: number; w?: number }[];
  bevel?: number;
};
/** profile polygon (CCW) with wheel-arch notches */
export const profile = (S: AutoSpec): P2[] => {
  const pts: P2[] = [], rear = S.top[S.top.length - 1], front = S.top[0], wy = S.wheelR;
  pts.push([rear[0] + 0.08, S.bottom]);
  for (const ax of [...S.axles].sort((a, b) => a - b)) {
    const s = Math.max(-0.99, Math.min(0.99, (S.bottom - wy) / S.archR)), a0 = PI - Math.asin(s), a1 = Math.asin(s), n = 14;
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([ax + Math.cos(a) * S.archR, wy + Math.sin(a) * S.archR]); }
  }
  pts.push([front[0] - 0.08, S.bottom]);
  for (const p of S.top) pts.push(p);
  return pts;
};

export type Built = { body: THREE.Group; doors: Record<string, THREE.Group>; wheels: { o: THREE.Object3D; r: number }[] };
/** build the shared automotive shell into K.g; returns the profile-space group for vehicle-specific details */
export const autoBody = (K: Kit, S: AutoSpec, paint: THREE.Material, o: { trim?: THREE.Material; interior?: string; seat?: string; noTail?: boolean; tailTop?: number; whitewall?: boolean; rim?: string } = {}): Built => {
  const B = new THREE.Group(); B.rotation.y = -PI / 2; K.g.add(B);
  const P = profile(S), b = S.bevel ?? 0.045, W = S.W - 2 * b;
  const xf = Math.max(...S.doors.map((d) => d.x1)), xr = Math.min(...S.doors.map((d) => d.x0));
  const ext = (poly: P2[], depth: number, bev: number) => extrude(poly.map(([x, y]) => [x, y] as P2), depth, bev);
  // nose, tail, floor tub
  K.add(ext(clip(P, (p) => p[0] - xf - 0.01), W, b), paint, undefined, undefined, B);
  if (!o.noTail) K.add(ext(clip(o.tailTop !== undefined ? clip(P, (p) => o.tailTop! - p[1]) : P, (p) => xr - 0.01 - p[0]), W, b), paint, undefined, undefined, B);
  K.add(ext(band(P, xr - 0.02, xf + 0.02, -9, S.sill), W, b * 0.6), paint, undefined, undefined, B);
  const inner = C(o.interior ?? "#5a4a40", "fabric");
  K.add(bbox(xf - xr, 0.02, W - 0.16, 0.004), C("#3a3438", "fabric"), [(xf + xr) / 2, S.sill + 0.005, 0], undefined, B);
  // dashboard + wheel arches inside the cabin
  K.add(bbox(0.22, 0.2, W - 0.12, 0.04), inner, [xf - 0.08, S.belt - 0.2, 0], undefined, B);
  // doors: profile band, extruded thin, hinged at the front edge
  const doors: Record<string, THREE.Group> = {};
  for (const d of S.doors) {
    const poly = band(P, d.x0 + 0.012, d.x1 - 0.012, S.sill + 0.005, S.belt + 0.04);
    const piv = new THREE.Group(); piv.name = d.name; piv.position.set(d.x1, 0, d.side * (S.W / 2 - 0.035)); piv.userData.keep = true; B.add(piv);
    K.add(ext(poly.map(([x, y]) => [x - d.x1, y] as P2), 0.07, 0.016), paint, [0, 0, 0], undefined, piv);
    K.add(ext(band(P, d.x0 + 0.06, d.x1 - 0.06, S.sill + 0.06, S.belt - 0.04).map(([x, y]) => [x - d.x1, y] as P2), 0.012, 0), inner, [0, 0, -d.side * 0.042], undefined, piv);
    K.add(bbox(0.13, 0.025, 0.03, 0.008), C(PAL.chrome, "metal"), [d.x0 - d.x1 + 0.17, S.belt - 0.1, d.side * 0.045], undefined, piv);
    doors[d.name] = piv;
  }
  // greenhouse: transparent library glass solid, painted roof, pillars
  const c = S.cabin, inset = c.inset ?? 0.1, Wg = S.W - 2 * inset;
  K.add(ext([[c.xa, S.belt - 0.02], [c.xb, c.roof], [c.xc, c.roof], [c.xd, S.belt - 0.02]], Wg, 0), glassMat(), undefined, undefined, B).castShadow = false;
  K.add(ext([[c.xb - 0.06, c.roof - 0.03], [c.xc + 0.06, c.roof - 0.03], [c.xc + 0.02, c.roof + 0.05], [c.xb - 0.02, c.roof + 0.05]], Wg + 0.06, 0.03), paint, undefined, undefined, B);
  const pw = 0.075;
  for (const s of [-1, 1]) {
    const z = s * (Wg / 2 + 0.005);
    K.add(beam([c.xa, S.belt - 0.02, z], [c.xb, c.roof, z], pw, 0.03), paint, undefined, undefined, B);
    K.add(beam([c.xd, S.belt - 0.02, z], [c.xc, c.roof, z], pw * 1.6, 0.03), paint, undefined, undefined, B);
    for (const px of c.pillars ?? []) K.add(beam([px, S.belt - 0.02, z], [px, c.roof, z], pw, 0.03), paint, undefined, undefined, B);
    K.add(beam([c.xa + 0.02, S.belt, z], [c.xd - 0.02, S.belt, z], 0.03, 0.035).translate(0, 0, 0), C(PAL.chrome, "metal"), undefined, undefined, B); // window sill chrome
  }
  for (const xx of [c.xa, c.xd]) K.add(beam([xx, S.belt - 0.02, -Wg / 2], [xx, S.belt - 0.02, Wg / 2], 0.04, 0.04), paint, undefined, undefined, B);
  // seats (bench rows): cushion + raked back
  const seat = C(o.seat ?? "#8a5a42", "fabric");
  for (const r of S.rows) {
    const sw = r.w ?? W - 0.22;
    K.add(bbox(0.5, r.seatH - S.sill - 0.02, sw, 0.05), seat, [r.x, S.sill + 0.01, 0], undefined, B);
    const back = K.add(bbox(0.13, 0.62, sw, 0.05), seat, [r.x - 0.3, r.seatH - 0.08, 0], undefined, B); back.rotation.z = 0.2;
  }
  // wheels (world space, axle along x)
  const wheels: { o: THREE.Object3D; r: number }[] = [];
  for (const ax of S.axles) for (const s of [-1, 1] as const) {
    const w = carWheel(K, S.wheelR, S.wheelW, { side: s === 1 ? 1 : -1, rim: o.rim ?? "#d9d4c8", whitewall: !!o.whitewall }); w.name = `wheel_${ax > 0 ? "f" : "r"}${s > 0 ? "l" : "r"}`;
    w.position.set(s * S.track / 2, S.wheelR, ax); K.g.add(w); wheels.push({ o: w, r: S.wheelR });
  }
  return { body: B, doors, wheels };
};

/** wire up runtime controls: doors (setDoor(name, k 0..1), params.doors = { name: k }), wheel spin */
export const controls = (K: Kit, built: Built, maxDeg = 62) => {
  const setDoor = (name: string, k: number) => { const d = built.doors[name]; if (!d) return; const side = Math.sign(d.position.z) || 1; d.rotation.y = side * Math.max(0, Math.min(1, k)) * maxDeg * (PI / 180); };
  K.g.userData.setDoor = setDoor; K.g.userData.doors = Object.keys(built.doors);
  const init = (K.params.doors ?? {}) as Record<string, number>;
  for (const [n, k] of Object.entries(init)) setDoor(n, Number(k));
  if (K.params.open) for (const n of Object.keys(built.doors)) setDoor(n, Number(K.params.open));
  spinner(K.g, built.wheels, Number(K.params.speed ?? 0));
};

/** anchors for a profile vehicle: sit per row seat position, enter + door per door. Profile (px, py, pz) -> world (-pz, py, px) */
export const autoAnchors = (S: AutoSpec, seatsPerRow = 2, maxDeg = 62): Anchor[] => {
  const out: Anchor[] = [];
  S.rows.forEach((r, i) => {
    const off = seatsPerRow === 1 ? [0] : seatsPerRow === 2 ? [-0.42, 0.42] : [-0.5, 0, 0.5];
    off.forEach((pz, j) => out.push({ id: i === 0 && j === 0 ? "sit_driver" : `sit_r${i}_${j}`, kind: "sit", pos: [-pz, r.seatH, r.x], dir: [0, 0, 1], data: { seatH: r.seatH, floorY: S.sill, row: i } }));
  });
  for (const d of S.doors) {
    const wx = -d.side * (S.W / 2 + 0.45), mid = (d.x0 + d.x1) / 2;
    out.push({ id: `enter_${d.name}`, kind: "enter", pos: [wx, 0, mid - 0.15], dir: [d.side, 0, 0], data: { door: d.name, hinge: "front", side: d.side < 0 ? "left" : "right", width: +(d.x1 - d.x0).toFixed(2), swing: "out", maxDeg, hingeZ: d.x1, hingeX: -d.side * (S.W / 2 - 0.035) } });
  }
  return out;
};

/** chrome bumper bar wrapping round the corners at profile x = xEnd (front or rear) */
export const bumper = (K: Kit, B: THREE.Object3D, xEnd: number, y: number, W: number, dir: 1 | -1, m = C(PAL.chrome, "metal")) => {
  const e = xEnd + dir * 0.04;
  K.add(tube([[e - dir * 0.3, y, -W / 2 - 0.02], [e - dir * 0.02, y, -W / 2 + 0.12], [e, y, 0], [e - dir * 0.02, y, W / 2 - 0.12], [e - dir * 0.3, y, W / 2 + 0.02]], 0.06, 8, false, 24).scale(1, 1.3, 1), m, undefined, undefined, B);
  void cyl; void lathe; void torus; void rod; void cylX; void sphere; void mat; void TAU;
};
/** round headlight (bezel + lens) or tail light at profile point, facing dir */
export const lamp = (K: Kit, B: THREE.Object3D, p: V3, r: number, dir: 1 | -1, lens: string) => {
  K.add(cylX(r * 1.18, r * 1.18, 0.05, 16), C(PAL.chrome, "metal"), [p[0], p[1], p[2]], undefined, B);
  K.add(sphere(r, 14, 8, TAU, PI / 2).rotateZ(-dir * PI / 2), C(lens, lens === "#f4ead0" ? "emissive" : "ceramic"), [p[0] + dir * 0.02, p[1], p[2]], undefined, B);
};
void cylZ;
