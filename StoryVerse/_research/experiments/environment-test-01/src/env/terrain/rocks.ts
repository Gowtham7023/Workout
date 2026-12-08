// Sculpted rock geometry (terrain agent): faceted chunks, not spheres.
//  1. icosphere scaled to the requested extents (+ seeded lopsidedness);
//  2. CHISEL: k random planes cut the blob (vertices beyond a plane are projected back onto it) -> flat facets and
//     crisp edges that catch light and give the ink pass clean breaks;
//  3. STRATA: horizontal ledges (sawtooth in/out push by y band) for sedimentary rock;
//  4. noise displacement (two scales) so facets are not CG-flat;
//  5. base sunk below y = 0 (ground contact) and flattened under ground;
//  6. creased normals (sharp > 40 deg, smooth below) + vertex colours: strata tint bands, crevice / contact darkening.
// Material: blend.ts "auto" mode (rock triplanar + up-facing dusting of moss / grass / sand / snow), merge- and
// instancing-safe.
import * as THREE from "three";
import { mergeVertices, toCreasedNormals, mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng, fbm3, noise3, Rng } from "../core/rand";
import { blend, Layer } from "./blend";

export type RockOpts = { box?: number; facets?: number; facetDepth?: number; strata?: number; strataDepth?: number; rough?: number; detail?: number; sink?: number; lean?: number; topFlat?: number };

export const rockGeo = (seed: number, w: number, h: number, d: number, o: RockOpts = {}) => {
  const r = rng(seed), det = o.detail ?? 3;
  const g0 = new THREE.IcosahedronGeometry(1, det);
  const g = mergeVertices(g0.deleteAttribute("uv").deleteAttribute("normal") as THREE.BufferGeometry);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  const lop = [r() * 0.3 - 0.15, r() * 0.3 - 0.15], sd = seed % 1000;
  // shape: ellipsoid with lopsided bulges
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const bx = o.box ?? 0.78; v.set(Math.sign(v.x) * Math.abs(v.x) ** bx, Math.sign(v.y) * Math.abs(v.y) ** bx, Math.sign(v.z) * Math.abs(v.z) ** bx);
    const k = 1 + 0.3 * (fbm3(v.x * 0.9 + sd, v.y * 0.9, v.z * 0.9, 3, seed) - 0.5) * 2;
    v.multiplyScalar(k); v.x += lop[0] * v.y; v.z += lop[1] * v.y;
    p.setXYZ(i, v.x * w / 2, (v.y + 1) * h / 2, v.z * d / 2);
  }
  // chisel planes (more on the upper half: weathered blocks have flat tops / sides)
  const nf = o.facets ?? 16, fd = o.facetDepth ?? 0.45;
  for (let f = 0; f < nf; f++) {
    const th = r() * Math.PI * 2, el = (r() * 1.3 - 0.35) * (Math.PI / 2) * 0.9;
    const n = new THREE.Vector3(Math.cos(th) * Math.cos(el), Math.sin(el), Math.sin(th) * Math.cos(el)).normalize();
    const ext = Math.abs(n.x) * w / 2 + Math.abs(n.y) * h / 2 + Math.abs(n.z) * d / 2;
    const c = new THREE.Vector3(0, h / 2, 0), off = ext * (1 - fd * (0.5 + r()));
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const s = v.clone().sub(c).dot(n) - off;
      if (s > 0) { v.addScaledVector(n, -s * 0.97); p.setXYZ(i, v.x, v.y, v.z); }
    }
  }
  if (o.topFlat) for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = h * (1 - o.topFlat); if (y > t) p.setY(i, t + (y - t) * 0.12); }
  // strata ledges + noise
  const st = o.strata ?? 0, sdp = o.strataDepth ?? 0.06, rough = (o.rough ?? 0.05) * 0.7, sc = Math.max(w, h, d);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const rad = Math.hypot(v.x, v.z) || 1;
    let push = 0;
    if (st > 0) { const ph = v.y / st + 0.35 * noise3(v.x * 0.3, 0, v.z * 0.3, seed + 3); const f = ph - Math.floor(ph); push = (f < 0.85 ? f / 0.85 : (1 - f) / 0.15) * sdp * sc * 0.15 - sdp * sc * 0.07; }
    const nz = (fbm3(v.x / sc * 3 + sd, v.y / sc * 3, v.z / sc * 3, 3, seed + 7) - 0.5) * rough * sc + (noise3(v.x / sc * 11, v.y / sc * 11, v.z / sc * 11, seed + 8) - 0.5) * rough * sc * 0.3;
    const k = (rad + push + nz) / rad;
    p.setXYZ(i, v.x * k, v.y + nz * 0.4, v.z * k);
  }
  // ground contact: sink and flatten the underside
  const sink = (o.sink ?? 0.12) * h;
  for (let i = 0; i < p.count; i++) { let y = p.getY(i) - sink; if (y < 0) y = y * 0.35; p.setY(i, y); }
  if (o.lean) g.rotateZ(o.lean);
  const out = toCreasedNormals(g.toNonIndexed(), THREE.MathUtils.degToRad(32));
  return colourRock(out, seed, st, h);
};

/** vertex colours: strata bands (value / hue), crevice darkening (from normal vs local up), contact darkening */
const colourRock = (g: THREE.BufferGeometry, seed: number, strata: number, h: number) => {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), band = strata > 0 ? noise3(0.5, Math.floor(y / strata) * 1.7, 0.5, seed + 11) : 0.5;
    let k = 0.9 + 0.2 * band;
    k *= 0.8 + 0.2 * THREE.MathUtils.smoothstep(y, -0.05 * h, 0.25 * h);          // contact / base darker
    k *= 0.88 + 0.12 * Math.max(0, n.getY(i) * 0.5 + 0.5);                          // down-facing slightly darker
    const warm = strata > 0 ? (band - 0.5) * 0.08 : 0;
    c[i * 3] = k * (1 + warm); c[i * 3 + 1] = k; c[i * 3 + 2] = k * (1 - warm);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) + p.getZ(i); uv[i * 2 + 1] = p.getY(i); }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};

export type RockKind = "granite" | "sandstone" | "snowy" | "mossy" | "dry";
const ROCK_LAYERS: Record<RockKind, { layers: Layer[]; auto: { up: number; soft: number; h?: number; hSoft?: number } }> = {
  granite: { layers: [{ id: "mat_rock_granite", proj: "tri", scale: 0.6 }, { id: "mat_grass_meadow", proj: "tri", tint: [1.3, 1.12, 0.8] }], auto: { up: 0.86, soft: 0.06 } },
  mossy: { layers: [{ id: "mat_rock_granite", proj: "tri", scale: 0.6, tint: [1.15, 1.12, 1.05] }, { id: "mat_moss", proj: "tri", tint: [1.5, 1.32, 0.9] }], auto: { up: 0.84, soft: 0.1 } },
  sandstone: { layers: [{ id: "mat_rock_red", proj: "tri", scale: 0.7 }, { id: "mat_sand_desert", proj: "tri", tint: "#f0dcc8" }], auto: { up: 0.85, soft: 0.06 } },
  snowy: { layers: [{ id: "mat_rock_granite", proj: "tri", scale: 0.7, tint: "#d4d4dc" }, { id: "mat_snow", proj: "tri" }], auto: { up: 0.6, soft: 0.08 } },
  dry: { layers: [{ id: "mat_rock_granite", proj: "tri", scale: 0.6, tint: "#e8dcc8" }, { id: "mat_grass_dry", proj: "tri" }], auto: { up: 0.88, soft: 0.05 } },
};
/** cached rock material of a kind (+ optional snow line for mountains) */
export const rockMat = (kind: RockKind, snowLine?: number, far?: [number, number]) => {
  const R = ROCK_LAYERS[kind];
  const layers = snowLine !== undefined ? [...R.layers, { id: "mat_snow", proj: "tri" as const, scale: 2 }] : R.layers;
  return blend({ mode: "auto", layers, auto: { ...R.auto, h: snowLine, hSoft: 6 }, hk: 0.2, noise: 0.25, macro: 0.08, sat: 0.55, macroScale: 9, far: far ?? [30, 150], key: `rock_${kind}_${snowLine ?? "x"}_${far?.join(",") ?? ""}` });
};

/** scatter of small pebbles / stones around a base (ground contact detail), merged into one geometry */
export const pebbles = (r: Rng, cx: number, cz: number, rad: number, n: number, size: number, seed: number) => {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, dd = rad * (0.6 + r() * 0.7), s = size * (0.4 + r() * 0.8);
    const g = rockGeo(seed + i * 17, s * (0.8 + r() * 0.5), s * (0.45 + r() * 0.3), s * (0.8 + r() * 0.5), { detail: 1, facets: 4, rough: 0.04, sink: 0.25 });
    g.rotateY(r() * 6.28); g.translate(cx + Math.cos(a) * dd, 0, cz + Math.sin(a) * dd); geos.push(g);
  }
  return geos.length ? mergeGeometries(geos) : null;
};
export const mergeG = (geos: (THREE.BufferGeometry | null)[]) => mergeGeometries(geos.filter((g): g is THREE.BufferGeometry => !!g));
