// Interiors kit: small local helpers shared by the room kit, the furniture prototypes and the interior templates.
// Everything is deterministic (seeded) and uses only library materials (mat / colorMat) through M() from core/geom.
import * as THREE from "three";
import { M, box, bbox, cyl, lathe, tube, extrude } from "../core/geom";
import { mat, colorMat, type Finish } from "../materials/library";
import { rng, type Rng } from "../core/rand";
import type { Anchor, V3, BuildCtx } from "../core/types";
import { get } from "../core/registry";

export type P3 = [number, number, number];
export const D2R = Math.PI / 180;
export const grp = (name?: string) => { const g = new THREE.Group(); if (name) g.name = name; return g; };

/** swap U and V (wood grain along the long vertical axis of legs, stiles, posts) */
export const vgrain = <T extends THREE.BufferGeometry>(g: T): T => {
  const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
  if (uv) for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i), u); }
  return g;
};

/** bevelled (or plain when bev = 0) box, bottom-centre at (x, y, z) */
export const bx = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, bev = 0.012, rot?: P3, grain = false) => {
  let geo = bev > 0 ? bbox(w, h, d, bev, 1) : box(w, h, d);
  if (grain) geo = vgrain(geo);
  const me = M(geo, m, [x, y, z], rot); g.add(me); return me;
};
/** cylinder / cone, bottom-centre at (x, y, z) */
export const cy = (g: THREE.Object3D, rT: number, rB: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 12, rot?: P3) => {
  const me = M(cyl(rT, rB, h, seg), m, [x, y, z], rot); g.add(me); return me;
};
/** cylinder from a to b (tubular frames, rods, rails) */
export const bar = (g: THREE.Object3D, a: P3, b: P3, r: number, m: THREE.Material, seg = 8) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), L = va.distanceTo(vb);
  const geo = cyl(r, r, L, seg); geo.translate(0, -L / 2, 0);
  const me = M(geo, m); me.position.copy(va).add(vb).multiplyScalar(0.5);
  me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  g.add(me); return me;
};
/** bent tube through points */
export const pipe = (g: THREE.Object3D, pts: P3[], r: number, m: THREE.Material, seg = 8) => { const me = M(tube(pts, r, seg), m); g.add(me); return me; };
/** lathe profile [[r, y]...] at (x, y, z) */
export const lt = (g: THREE.Object3D, prof: [number, number][], m: THREE.Material, x = 0, y = 0, z = 0, seg = 16, rot?: P3) => {
  const me = M(lathe(prof, seg), m, [x, y, z], rot); g.add(me); return me;
};
/** extruded 2D profile (x, y) of depth d along z, placed at (x, y, z) */
export const ex = (g: THREE.Object3D, pts: [number, number][], d: number, m: THREE.Material, x = 0, y = 0, z = 0, rot?: P3, bev = 0) => {
  const me = M(extrude(pts, d, bev), m, [x, y, z], rot); g.add(me); return me;
};
/** sphere (squashable) centred at (x, y, z) */
export const sph = (g: THREE.Object3D, r: number, m: THREE.Material, x = 0, y = 0, z = 0, sc: P3 = [1, 1, 1], ws = 14, hs = 10) => {
  const geo = new THREE.SphereGeometry(r, ws, hs); const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * r, uv.getY(i) * Math.PI * r);
  const me = M(geo, m, [x, y, z], undefined, sc); g.add(me); return me;
};
/** turned leg (lathe) of height h, max radius r */
export const turnedLeg = (g: THREE.Object3D, h: number, r: number, m: THREE.Material, x: number, y: number, z: number, seg = 10) => lt(g, [
  [0.0001, 0], [r * 0.62, 0], [r * 0.7, h * 0.04], [r * 0.55, h * 0.1], [r * 0.62, h * 0.55], [r * 0.85, h * 0.62], [r * 0.6, h * 0.68],
  [r * 0.9, h * 0.74], [r, h * 0.78], [r, h], [0.0001, h]], m, x, y, z, seg);

/** no-shadow flag for a whole subtree (ceilings, light fittings, glass) */
export const noCast = <T extends THREE.Object3D>(o: T): T => { o.traverse((c) => { c.castShadow = false; }); return o; };
export const keep = <T extends THREE.Object3D>(o: T): T => { o.userData.keep = true; return o; };

// ---------------- colour + materials ----------------
/** colour material with a hex nudged in lightness by k steps (quantised so the material cache stays small) */
export const shade = (hex: string, k: number) => {
  const c = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(0.92, Math.max(0.06, hsl.l + k * 0.045)));
  return "#" + c.getHexString();
};
export const C = (hex: string, f: Finish = "paint") => colorMat(hex, f);
export const glow = (hex: string, k = 2.6) => colorMat(hex, "emissive", { emissiveK: k });
export const pickR = <T,>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length) % a.length];
export const rr = (r: Rng, a: number, b: number) => a + (b - a) * r();

/** wood by name: walnut (furniture), oak (planked, warm), pine (pale, knotty), weathered, or a painted colour */
export type Wood = "walnut" | "oak" | "pine" | "weathered" | `paint:${string}` | `enamel:${string}`;
export const wood = (w: Wood): THREE.Material => {
  if (w === "walnut") return mat("mat_wood_walnut");
  if (w === "oak") return mat("mat_wood_oak_planks");
  if (w === "pine") return mat("mat_wood_pine_boards");
  if (w === "weathered") return mat("mat_wood_weathered");
  if (w.startsWith("enamel:")) return colorMat(w.slice(7), "enamel");
  return colorMat(w.slice(6), "paint");
};
export const woodIds = (w: Wood) => w === "walnut" ? ["mat_wood_walnut"] : w === "oak" ? ["mat_wood_oak_planks"] : w === "pine" ? ["mat_wood_pine_boards"] : w === "weathered" ? ["mat_wood_weathered"] : [];

/** calibrated palettes (muted, slightly warm: ENV guide "Calibrated colour") */
export const PAL = {
  paintWarm: ["#c9b48a", "#d8c7a0", "#b9c4a4", "#a9bfc2", "#d6b49a", "#c4a6a0", "#b4b89a"],
  paintFurniture: ["#6f8f7a", "#5d7896", "#a8604c", "#c49a52", "#7d6a8a", "#4f7a78", "#b8836a", "#8a9a5c"],
  fabric: ["#7d4a4a", "#4f6a8a", "#5f7a52", "#a8784a", "#6a5a7a", "#9a5a3e", "#4a6a6a", "#b89a6a"],
  bedding: ["#5d7fb4", "#a84f4a", "#6f9a6a", "#c9a75a", "#7a6aa0", "#4f8a8a", "#c97a5a"],
  book: ["#8c2f3a", "#2f4f7a", "#3f6a4a", "#b8863a", "#5a3a5a", "#2e5a6a", "#a8543a", "#d6c49a", "#4a4440", "#7a8a3a", "#c4a66a", "#6a2a2a"],
  metalPaint: ["#5f7a6a", "#6a7a8a", "#8a6a4a", "#7a5a5a", "#5a6a7a", "#9a9070"],
  vinyl: ["#b8363a", "#2f6a8a", "#3f7a5a", "#c98a3a"],
  poster: ["#d6453c", "#e0a03a", "#3f78b3", "#4f9a6a", "#8a5aa8", "#e8d8b0", "#2e5a6a", "#c96a8a"],
} as const;

// ---------------- anchors ----------------
export const A = {
  sit: (id: string, x: number, seatH: number, z: number, dir: V3 = [0, 0, 1], extra: Record<string, number | string> = {}): Anchor => ({ id, kind: "sit", pos: [x, seatH, z], dir, data: { seatH, ...extra } }),
  lie: (id: string, x: number, y: number, z: number, dir: V3, len = 1.9): Anchor => ({ id, kind: "lie", pos: [x, y, z], dir, data: { surfaceH: +y.toFixed(3), length: len } }),
  place: (id: string, x: number, y: number, z: number, w: number, d: number): Anchor => ({ id, kind: "place", pos: [x, y, z], data: { w, d } }),
  open: (id: string, x: number, y: number, z: number, dir: V3 = [0, 0, -1], what = "door"): Anchor => ({ id, kind: "open", pos: [x, y, z], dir, data: { what } }),
  use: (id: string, x: number, y: number, z: number, dir: V3 = [0, 0, -1], what = "use"): Anchor => ({ id, kind: "use", pos: [x, y, z], dir, data: { what } }),
  stand: (id: string, x: number, z: number, dir: V3 = [0, 0, -1]): Anchor => ({ id, kind: "stand", pos: [x, 0, z], dir }),
  climb: (id: string, x: number, y: number, z: number, dir: V3, stepH: number, steps: number, stepD = 0.04): Anchor => ({ id, kind: "climb", pos: [x, y, z], dir, data: { stepH, stepD, steps } }),
  door: (id: string, x: number, y: number, z: number, dir: V3, width: number, swing: "in" | "out", hinge: "left" | "right"): Anchor => ({ id, kind: "door", pos: [x, y, z], dir, data: { width, swing, hinge } }),
  grip: (id: string, x: number, y: number, z: number): Anchor => ({ id, kind: "grip", pos: [x, y, z] }),
  spawn: (id: string, x: number, z: number, dir: V3 = [0, 0, -1]): Anchor => ({ id, kind: "spawn", pos: [x, 0, z], dir }),
  cam: (id: string, pos: V3, look: V3, fov: number, note = ""): Anchor => {
    const d = new THREE.Vector3(look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]).normalize();
    return { id, kind: "cam", pos, dir: [+d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3)], data: { lookX: look[0], lookY: look[1], lookZ: look[2], fov, aspect: "9:16", note } };
  },
};
/** transform anchors by a placement (x, z, yaw radians, y) and prefix ids */
export const moveAnchors = (list: Anchor[], prefix: string, x: number, y: number, z: number, yaw: number): Anchor[] => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return list.map((a) => ({
    ...a, id: `${prefix}:${a.id}`,
    pos: [+(x + a.pos[0] * c + a.pos[2] * s).toFixed(3), +(y + a.pos[1]).toFixed(3), +(z - a.pos[0] * s + a.pos[2] * c).toFixed(3)] as V3,
    dir: a.dir ? [+(a.dir[0] * c + a.dir[2] * s).toFixed(3), a.dir[1], +(-a.dir[0] * s + a.dir[2] * c).toFixed(3)] as V3 : undefined,
  }));
};

// ---------------- builder plumbing ----------------
export type FurBuild = (ctx: BuildCtx) => THREE.Object3D;
/** read a typed param with default */
export const prm = <T,>(ctx: BuildCtx, k: string, d: T): T => (ctx.params && ctx.params[k] !== undefined ? ctx.params[k] as T : d);
export const R = (ctx: BuildCtx, salt: string | number) => rng((ctx.seed * 7919 + (typeof salt === "number" ? salt : [...salt].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7))) >>> 0);

/** optional registry asset (props / vegetation agents): built if registered, otherwise null */
export const optional = (ids: string[], seed: number, params?: Record<string, unknown>): THREE.Object3D | null => {
  for (const id of ids) { const e = get(id); if (e && e.kind === "mesh") { try { return e.build({ seed, lod: 1, params }); } catch { /* fall through */ } } }
  return null;
};
export type { Anchor, V3, BuildCtx, Rng };
export { M, box, bbox, cyl, lathe, tube, extrude, mat, colorMat };

// ---------------- light pools (P1-4): soft additive decals, NOINK, never cast / receive shadows ----------------
// Environment meshes only: the frozen P3 lighting is untouched. A pool is an elliptical radial falloff added on top
// of a wall / floor (pos = centre, normal = facing). Additive + depthWrite off, so it only brightens what is behind it.
import { NOINK } from "../../videos/school/ink";
const POOL_VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const POOL_FS = `uniform vec3 uCol; uniform float uK; uniform float uSoft; uniform float uCone; varying vec2 vUv;
  void main(){ vec2 p = vUv * 2.0 - 1.0;
    // optional cone (wall sconce: brighter, wider going up and down from the lamp): uCone > 0 stretches the top
    float r = length(vec2(p.x * mix(1.0, 1.0 + 0.6 * abs(p.y), uCone), p.y));
    float a = 1.0 - smoothstep(1.0 - uSoft, 1.0, r);
    a *= a; a *= 1.0 - 0.35 * smoothstep(0.0, 0.25, -r + 0.25) * 0.0;
    gl_FragColor = vec4(uCol * uK * a, 1.0); }`;
const poolMats = new Map<string, THREE.ShaderMaterial>();
export const poolMat = (hex: string, k: number, soft = 0.9, cone = 0) => {
  const key = `${hex}_${k}_${soft}_${cone}`;
  let m = poolMats.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(hex) }, uK: { value: k }, uSoft: { value: soft }, uCone: { value: cone } },
      vertexShader: POOL_VS, fragmentShader: POOL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: true });
    m.name = "light_pool"; poolMats.set(key, m);
  }
  return m;
};
/** light pool decal: w x h ellipse at pos, facing `normal` (floor: [0,1,0]); k = strength (0.15 subtle .. 0.6 strong) */
export const lightPool = (g: THREE.Object3D, pos: P3, normal: P3, w: number, h: number, hex = "#ffc878", k = 0.35, cone = 0) => {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), poolMat(hex, k, 0.95, cone));
  me.position.set(...pos);
  me.lookAt(pos[0] + normal[0], pos[1] + normal[1], pos[2] + normal[2]);
  me.castShadow = false; me.receiveShadow = false; me.layers.set(NOINK); me.renderOrder = 2;
  me.userData.keep = true; me.userData.pool = true; // not merged (own material, additive)
  g.add(me); return me;
};
