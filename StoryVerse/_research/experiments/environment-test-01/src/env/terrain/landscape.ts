// Phase 11D LANDSCAPE FORMATIONS (category "landscape", ids land_*). Sculpted, faceted rock (rocks.ts) with strata,
// ground contact (sunk bases, talus and pebbles), triplanar rock + up-facing dusting (blend.ts auto mode). Hills and
// the islet reuse the heightfield terrain builder (their outer rim dips below y = 0 so they sink into any host terrain).
import * as THREE from "three";
import { register } from "../core/registry";
import type { BuildCtx, MeshEntry, Setting } from "../core/types";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng, fbm2, fbm3, noise3, ridged2, Rng } from "../core/rand";
import { rockGeo, rockMat, pebbles, mergeG, RockKind } from "./rocks";
import { buildTerrain, over } from "./terrain";
import { blend } from "./blend";
import { colorMat } from "../materials/library";
import { smooth as sm } from "./relief";

const mesh = (g: THREE.BufferGeometry | null | undefined, m: THREE.Material) => { const o = new THREE.Mesh(g ?? new THREE.BufferGeometry(), m); o.castShadow = true; o.receiveShadow = true; return o; };
const lodDet = (ctx: BuildCtx, d0: number) => Math.max(1, d0 - (ctx.lod === 2 ? 2 : ctx.lod === 1 ? 1 : 0));

/** a ring of talus blocks + pebbles along a line or around a point (ground contact) */
const talus = (r: Rng, seed: number, pts: [number, number][], size: number, n: number, det: number) => {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[Math.floor(r() * pts.length)], s = size * (0.35 + r() * 0.9);
    const g = rockGeo(seed + 300 + i * 13, s * (1 + r() * 0.6), s * (0.5 + r() * 0.4), s * (0.9 + r() * 0.5), { detail: det, facets: 6, rough: 0.05, sink: 0.2 });
    g.rotateY(r() * 6.28); g.translate(x + (r() - 0.5) * size * 2, 0, z + (r() - 0.5) * size * 2); geos.push(g);
  }
  return mergeG(geos);
};

// ---------------- boulder cluster ----------------
const boulders = (ctx: BuildCtx) => {
  const r = rng(ctx.seed), P = ctx.params ?? {}, kind = (P.kind as RockKind) ?? "mossy", det = lodDet(ctx, 3);
  const n = 3 + Math.floor(r() * 3), geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const big = i === 0, s = big ? 1.9 + r() * 0.5 : 0.7 + r() * 0.9, a = (i / n) * 6.28 + r() * 0.8, dd = big ? 0 : 1.1 + r() * 1.0;
    const g = rockGeo(ctx.seed * 7 + i, s * (1.1 + r() * 0.5), s * (0.75 + r() * 0.35), s * (0.9 + r() * 0.4), { detail: det, facets: 8 + Math.floor(r() * 5), rough: 0.05, sink: 0.14, strata: r() < 0.4 ? s * 0.22 : 0, strataDepth: 0.05 });
    g.rotateY(r() * 6.28); g.translate(Math.cos(a) * dd, 0, Math.sin(a) * dd * 0.8); geos.push(g);
  }
  const peb = pebbles(r, 0, 0, 2.2, 14, 0.28, ctx.seed + 99);
  return new THREE.Group().add(mesh(mergeG([...geos, peb]), rockMat(kind)));
};

// ---------------- cliff face / escarpment ----------------
const cliff = (ctx: BuildCtx) => {
  const r = rng(ctx.seed), P = ctx.params ?? {}, W = Number(P.width ?? 22), H = Number(P.height ?? 8), D = Number(P.depth ?? 7);
  const kind = (P.kind as RockKind) ?? "granite", strata = Number(P.strata ?? 0.7), sd = ctx.seed % 997;
  const du = ctx.lod === 2 ? 0.9 : ctx.lod === 1 ? 0.5 : 0.33;
  const nu = Math.ceil(W / du), prof: [number, number][] = [];
  // cross-section (z, y): buried toe -> face (slightly leaning back) -> lip -> plateau sloping back into the ground
  const nf = Math.ceil(H / du);
  prof.push([1.6, -0.5]);
  for (let i = 0; i <= nf; i++) { const t = i / nf; prof.push([0.6 - t * 1.2 + 0.25 * Math.sin(t * 3.1), t * H]); }
  for (let i = 1; i <= 8; i++) { const t = i / 8; prof.push([-0.6 - t * D * 0.55, H + 0.25 * Math.sin(t * 2.5) - t * 0.2]); }
  for (let i = 1; i <= 6; i++) { const t = i / 6; prof.push([-0.6 - D * 0.55 - t * D * 0.45, H * (1 - sm(0, 1, t)) - 0.4 * t]); }
  const nv = prof.length, pos = new Float32Array((nu + 1) * nv * 3);
  for (let i = 0; i <= nu; i++) {
    const x = -W / 2 + (W * i) / nu, env = sm(0, W * 0.22, W / 2 - Math.abs(x));     // dies into the ground at the ends
    const lean = (fbm2(x / 9 + sd, 0.5, 3, ctx.seed) - 0.5) * 2.2;
    for (let j = 0; j < nv; j++) {
      let [z, y] = prof[j];
      y *= env * (0.85 + 0.3 * fbm2(x / 14 + sd, 2.5, 2, ctx.seed + 1));
      const face = y > 0.2 && j <= nf + 1 ? 1 : 0.3;
      const ph = y / strata + 0.25 * noise3(x * 0.15, 0, 0, ctx.seed + 3), f = ph - Math.floor(ph);
      const ledge = (f < 0.75 ? f / 0.75 : (1 - f) / 0.25) * 0.35 * face;
      const nz = (fbm3(x / 3.5 + sd, y / 3.5, z / 3.5, 4, ctx.seed + 5) - 0.5) * 1.4 + (noise3(x / 1.1, y / 1.1, z, ctx.seed + 6) - 0.5) * 0.3;
      // columnar breaks: vertical faceting every ~2-3 m on the face
      const col = Math.abs(((x / 2.6 + noise3(0, y / 6, 0, ctx.seed + 7)) % 1 + 1) % 1 - 0.5) * 0.6 * face;
      z += (ledge + nz * face + col + lean * face * (y / H)) * env;
      const k = ((j * (nu + 1)) + i) * 3; pos[k] = x; pos[k + 1] = y + (face < 1 ? nz * 0.3 : 0); pos[k + 2] = z;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = toCreasedNormals(g, THREE.MathUtils.degToRad(50));
  // vertex colours (strata bands + base darkening) and uvs
  const p = ng.attributes.position as THREE.BufferAttribute, c = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), band = noise3(0.5, Math.floor(y / strata) * 1.7, 0.5, ctx.seed + 11), k = (0.9 + 0.2 * band) * (0.8 + 0.2 * sm(-0.2, 1.5, y)); c[i * 3] = k * (1 + (band - 0.5) * 0.06); c[i * 3 + 1] = k; c[i * 3 + 2] = k * (1 - (band - 0.5) * 0.06); uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); }
  ng.setAttribute("color", new THREE.BufferAttribute(c, 3)); ng.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const tal = talus(r, ctx.seed, Array.from({ length: 12 }, (_, i) => [-W * 0.4 + (W * 0.8 * i) / 11, 1.4 + r() * 1.2] as [number, number]), 0.9, ctx.lod === 2 ? 6 : 16, lodDet(ctx, 2));
  const m = rockMat(kind);
  return new THREE.Group().add(mesh(ng, m), mesh(tal, m));
};

// ---------------- distant mountain range backdrop (layered silhouettes, atmospheric perspective) ----------------
const range = (ctx: BuildCtx) => {
  const P = ctx.params ?? {}, layers = Number(P.layers ?? 4), dist = Number(P.distance ?? 160), H = Number(P.height ?? 70), sd = ctx.seed % 991;
  const group = new THREE.Group();
  const hazes = [[1, 1, 1], [1.1, 1.14, 1.24], [1.2, 1.28, 1.48], [1.3, 1.42, 1.7], [1.4, 1.52, 1.85]];
  for (let L = 0; L < layers; L++) {
    const zc = -L * dist * 0.75, Wd = 900 + L * 500, depth = 70 + L * 30, hh = H * (0.65 + L * 0.35), step = 6 + L * 4 + (ctx.lod ?? 1) * 2;
    const nu = Math.ceil(Wd / step), nv = 8, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const hz = hazes[Math.min(L, hazes.length - 1)];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const x = -Wd / 2 + (Wd * i) / nu, t = j / nv, z = zc + depth / 2 - t * depth;
      const ridge = ridged2(x / (160 + L * 60) + sd + L * 3.1, L * 1.7, 5, ctx.seed + L) * 0.8 + fbm2(x / 60 + L, sd, 3, ctx.seed + 9) * 0.25;
      const prof = Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.8;                    // rises from the front, falls behind the crest
      const y = (hh * ridge * prof - 4 * (1 - prof)) * (0.6 + 0.4 * sm(Wd / 2, Wd * 0.3, Math.abs(x)));
      pos.push(x, y, z); col.push(hz[0], hz[1], hz[2]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, d, b, a, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = mesh(g, rockMat("snowy", hh * 0.55, [200, 1500]));
    m.castShadow = false; group.add(m);
  }
  group.position.z = (layers - 1) * dist * 0.75 / 2;
  return group;
};

// ---------------- natural rock arch ----------------
const arch = (ctx: BuildCtx) => {
  const r = rng(ctx.seed), P = ctx.params ?? {}, span = Number(P.span ?? 7), rise = Number(P.rise ?? 5.5), thick = Number(P.thick ?? 1.5), sd = ctx.seed % 997;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = Math.PI * (1 - t); pts.push(new THREE.Vector3(Math.cos(a) * span / 2, -0.8 + Math.sin(a) * (rise + 0.8) + (r() - 0.5) * 0.05, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const seg = ctx.lod === 2 ? 30 : 70, rad = ctx.lod === 2 ? 8 : 14;
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const s = Math.floor(i / (rad + 1)) / seg; curve.getPointAt(s, c);
    v.fromBufferAttribute(p, i).sub(c);
    const legK = 1 + 0.9 * (1 - Math.sin(s * Math.PI)) ** 2;                         // legs thicker than the crown
    const strata = Math.abs((((c.y + v.y) / 0.6) % 1 + 1) % 1 - 0.5) * 0.18;
    const n = (fbm3((c.x + v.x) / 2 + sd, (c.y + v.y) / 2, v.z / 2, 4, ctx.seed) - 0.5) * 0.9;
    v.x *= thick * legK * (1 + n + strata); v.y *= thick * 0.75 * (1 + n); v.z *= thick * 1.25 * legK * (1 + n * 0.8 + strata);
    v.add(c); if (v.y < 0) v.y *= 0.3; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  const ag = toCreasedNormals(mergeVertices(g), THREE.MathUtils.degToRad(45));
  const pp = ag.attributes.position as THREE.BufferAttribute, col = new Float32Array(pp.count * 3), uv = new Float32Array(pp.count * 2);
  for (let i = 0; i < pp.count; i++) { const y = pp.getY(i), b = noise3(0.5, Math.floor(y / 0.6) * 1.9, 0.5, ctx.seed + 4), k = (0.88 + 0.22 * b) * (0.82 + 0.18 * sm(-0.2, 1.5, y)); col[i * 3] = k * (1 + (b - 0.5) * 0.1); col[i * 3 + 1] = k; col[i * 3 + 2] = k * (1 - (b - 0.5) * 0.1); }
  ag.setAttribute("color", new THREE.BufferAttribute(col, 3)); ag.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const tal = talus(r, ctx.seed, [[-span / 2, 1.5], [span / 2, -1.5], [-span / 2 - 1, -1], [span / 2 + 1, 1.2]], 0.8, 10, lodDet(ctx, 2));
  const m = rockMat((P.kind as RockKind) ?? "sandstone");
  return new THREE.Group().add(mesh(ag, m), mesh(tal, m));
};

// ---------------- mesa / butte ----------------
const mesa = (ctx: BuildCtx) => {
  const r = rng(ctx.seed), P = ctx.params ?? {}, W = Number(P.width ?? 16), H = Number(P.height ?? 11);
  const body = rockGeo(ctx.seed, W, H * 1.12, W * 0.7, { box: 0.3, detail: lodDet(ctx, 5), facets: 10, facetDepth: 0.1, topFlat: 0.16, strata: H / 9, strataDepth: 0.09, rough: 0.035, sink: 0.04 });
  const pts = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.28; return [Math.cos(a) * W * 0.52, Math.sin(a) * W * 0.38] as [number, number]; });
  const tal = talus(r, ctx.seed, pts, 1.3, ctx.lod === 2 ? 8 : 22, lodDet(ctx, 2));
  const m = rockMat((P.kind as RockKind) ?? "sandstone");
  return new THREE.Group().add(mesh(body, m), mesh(tal, m));
};

// ---------------- cave entrance ----------------
const cave = (ctx: BuildCtx) => {
  const r = rng(ctx.seed), P = ctx.params ?? {}, ow = Number(P.openW ?? 2.6), oh = Number(P.openH ?? 2.8), depth = 4.5, sd = ctx.seed % 997;
  // portal: blobby outline with an arched opening, extruded 4.5 m deep, then noise-sculpted
  const outer: [number, number][] = [], hole: [number, number][] = [];
  for (let i = 0; i < 28; i++) { const a = Math.PI * (i / 27); const R0 = 1 + 0.15 * (fbm2(i * 0.4 + sd, 1, 2, ctx.seed) - 0.5) * 2; outer.push([Math.cos(a) * 5.2 * R0, -0.6 + Math.sin(a) * 5.4 * R0]); }
  for (let i = 0; i < 20; i++) { const a = Math.PI * (i / 19); hole.push([Math.cos(a) * ow / 2 * (1 + 0.08 * Math.sin(i * 2.3)), -0.6 + Math.sin(a) ** 0.7 * (oh + 0.6)]); }
  const shape = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(hole.slice().reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: ctx.lod === 2 ? 3 : 8, curveSegments: 6 });
  g.translate(0, 0, -depth); g.deleteAttribute("normal"); g.deleteAttribute("uv");
  // subdivide-free sculpt: noise pushes along the outward direction from the opening axis
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = (fbm3(v.x / 2 + sd, v.y / 2, v.z / 2, 4, ctx.seed) - 0.5) * 0.7, rad = Math.hypot(v.x, v.y + 0.6) || 1;
    const inHole = rad < Math.max(ow, oh) * 0.75;
    const k = inHole ? 1 - Math.max(0, n) * 0.08 : 1 + n * 0.25;
    v.x *= k; v.y = (v.y + 0.6) * k - 0.6; v.z += n * 0.5 * (inHole ? 0.2 : 1);
    if (v.y < 0) v.y *= 0.3;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g = toCreasedNormals(mergeVertices(g), THREE.MathUtils.degToRad(45));
  const pp = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(pp.count * 3);
  for (let i = 0; i < pp.count; i++) { const z = pp.getZ(i), rad = Math.hypot(pp.getX(i), pp.getY(i) + 0.6), inside = rad < Math.max(ow, oh) * 0.8 ? sm(-0.2, -3.5, z) : 0, k = (1 - 0.75 * inside) * (0.85 + 0.15 * sm(-0.2, 1.5, pp.getY(i))); col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k * 1.02; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(pp.count * 2), 2));
  // mound of blocks over / around the portal hides the extrusion's regularity
  const geos: THREE.BufferGeometry[] = [];
  const spots: [number, number, number, number][] = [[-4.6, 0, -1.5, 2.6], [4.4, 0, -1.8, 2.8], [-2.5, 3.6, -3.2, 3.0], [2.6, 3.8, -2.6, 2.7], [0, 4.6, -4.5, 3.4], [-5.5, 0, -4.5, 2.4], [5.8, 0, -4.2, 2.2], [0, 1.5, -7, 4.5]];
  spots.forEach(([x, y, z, s], i) => { const gg = rockGeo(ctx.seed * 3 + i, s * 1.3, s, s * 1.1, { detail: lodDet(ctx, 3), facets: 9, rough: 0.05, sink: 0.1, strata: s * 0.2 }); gg.rotateY(r() * 6.28); gg.translate(x, y * 0.85, z); geos.push(gg); });
  const tal = talus(r, ctx.seed, [[-3, 1.5], [3, 1.6], [-4.5, 0.8], [4.6, 0.6]], 0.6, 10, lodDet(ctx, 2));
  // dark interior: back wall + floor (calm near-black, never pure black)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(ow * 1.6, oh * 1.6), colorMat("#2e2a2c", "matte")); back.position.set(0, oh * 0.6, -depth + 0.3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ow * 1.2, depth), colorMat("#3a3430", "matte")); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.02, -depth / 2);
  back.receiveShadow = floor.receiveShadow = true;
  const m = rockMat((P.kind as RockKind) ?? "mossy");
  return new THREE.Group().add(mesh(g, m), mesh(mergeG([...geos, tal]), m), back, floor);
};

// ---------------- islet (terrain builder) + hill with outcrops ----------------
const islet = (ctx: BuildCtx) => {
  const P = ctx.params ?? {}, R0 = Number(P.radius ?? 11), sd = ctx.seed % 997;
  const t = buildTerrain({
    size: [R0 * 2.6, R0 * 2.6], centre: false,
    height: (x, z) => { const a = Math.atan2(z, x), rr = Math.hypot(x, z) / (R0 * (0.85 + 0.3 * fbm2(Math.cos(a) * 1.3 + sd, Math.sin(a) * 1.3, 3, ctx.seed))); return -2 + 4.6 * Math.exp(-rr * rr * 1.6) + (fbm2(x / 4 + sd, z / 4, 3, ctx.seed + 1) - 0.5) * 0.5 * sm(1.3, 0.6, rr); },
    layers: [{ id: "mat_sand", name: "sand" }, { id: "mat_sand", name: "wet_sand", tint: "#9e9a90" }, { id: "mat_grass_meadow", name: "grass", hb: 0.06 }, { id: "mat_rock_granite", name: "rock", proj: "tri", hb: 0.1 }],
    rule: (c) => { const w = [1, 0, 0, 0]; over(w, 1, sm(0.3, 0.0, c.h)); over(w, 2, sm(0.9, 1.4, c.h + (c.n(4, 1) - 0.5) * 0.8)); over(w, 3, sm(22, 32, c.slope) + sm(0.78, 0.85, c.n(5, 2)) * 0.8); return w; },
    tint: { amount: 0.06, cavity: 0.4 }, blend: { noise: 0.3 },
  }, { ...ctx, lod: ctx.lod === 0 ? 1 : ctx.lod, params: {} });
  const r = rng(ctx.seed), geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = R0 * (0.55 + r() * 0.35), x = Math.cos(a) * d, z = Math.sin(a) * d, y = t.userData.height(x, z) as number, s = 0.8 + r() * 1.3; const g = rockGeo(ctx.seed + i * 5, s * 1.4, s, s * 1.2, { detail: lodDet(ctx, 3), facets: 8, sink: 0.25, rough: 0.05 }); g.rotateY(r() * 6.28); g.translate(x, y, z); geos.push(g); }
  t.add(mesh(mergeG(geos), rockMat("granite")));
  return t;
};
const hill = (ctx: BuildCtx) => {
  const P = ctx.params ?? {}, R0 = Number(P.radius ?? 18), H = Number(P.height ?? 6), sd = ctx.seed % 997;
  const hf = (x: number, z: number) => { const rr = Math.hypot(x, z * 1.2) / R0; return -0.4 + (H + 0.4) * Math.exp(-rr * rr * 2.2) * (0.85 + 0.3 * fbm2(x / 9 + sd, z / 9, 3, ctx.seed)) + (fbm2(x / 3 + sd, z / 3, 3, ctx.seed + 2) - 0.5) * 0.25; };
  const t = buildTerrain({
    size: [R0 * 2.4, R0 * 2.4], centre: false, height: hf,
    layers: [{ id: "mat_grass_meadow", name: "grass" }, { id: "mat_grass_dry", name: "dry_grass", scale: 1.3 }, { id: "mat_soil", name: "soil" }, { id: "mat_rock_granite", name: "rock", proj: "tri", hb: 0.1 }],
    rule: (c) => { const w = [1, 0, 0, 0]; over(w, 1, sm(-0.04, -0.12, c.curv) * 0.7); over(w, 2, sm(0.72, 0.8, c.n(4, 2)) * 0.7); over(w, 3, sm(24, 34, c.slope)); return w; },
    tint: { amount: 0.1 },
  }, { ...ctx, lod: ctx.lod === 0 ? 1 : ctx.lod, params: {} });
  const r = rng(ctx.seed), geos: THREE.BufferGeometry[] = [];
  // outcrops: tilted strata slabs breaking through the crest and flank (half buried, same dip direction)
  const dip = r() * 6.28;
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28, d = R0 * (i === 0 ? 0.05 : 0.15 + r() * 0.4), x = Math.cos(a) * d, z = Math.sin(a) * d * 0.85, y = t.userData.height(x, z) as number, s = i === 0 ? 3.2 : 1.2 + r() * 1.6;
    const g = rockGeo(ctx.seed + i * 11, s * 1.6, s, s * 0.9, { detail: lodDet(ctx, 3), facets: 10, sink: 0.35, strata: s * 0.18, strataDepth: 0.08, rough: 0.04, lean: 0.35 });
    g.rotateY(dip + (r() - 0.5) * 0.5); g.translate(x, y, z); geos.push(g);
  }
  t.add(mesh(mergeG(geos), rockMat("granite")));
  return t;
};

type LDef = { id: string; name: string; tags: string[]; settings: Setting[]; size: [number, number, number]; mats: string[]; build: (c: BuildCtx) => THREE.Object3D; notes?: string; floats?: boolean };
const LDEFS: LDef[] = [
  { id: "land_boulder_cluster", name: "Boulder cluster (faceted, mossy tops, pebbles)", tags: ["rock", "boulder", "cluster"], settings: ["wild", "rural", "mountain"], size: [5.5, 2.0, 5], mats: ["mat_rock_granite", "mat_moss"], build: boulders, notes: "params.kind: granite|mossy|sandstone|snowy|dry" },
  { id: "land_cliff_escarpment", name: "Cliff face / escarpment (strata ledges, columnar breaks, talus)", tags: ["cliff", "escarpment", "rock", "wall"], settings: ["wild", "mountain", "coastal"], size: [22, 8.5, 9.5], mats: ["mat_rock_granite", "mat_grass_meadow"], build: cliff, notes: "front (+z) is the face; plateau slopes back into the ground; ends taper; params width/height/depth/strata/kind" },
  { id: "land_mountain_range_backdrop", name: "Distant mountain range backdrop (layered silhouettes, aerial perspective)", tags: ["mountain", "backdrop", "distant", "range", "skyline"], settings: ["mountain", "wild", "rural", "any"], size: [2400, 104, 530], mats: ["mat_rock_granite", "mat_snow"], build: range, notes: "place 300-900 m behind the set; layers fade lighter / bluer; params layers/distance/height" },
  { id: "land_rock_arch", name: "Natural rock arch (sandstone, strata)", tags: ["arch", "rock", "desert", "landmark"], settings: ["desert", "wild", "coastal"], size: [10.5, 7.5, 7.5], mats: ["mat_rock_red", "mat_sand_desert"], build: arch, notes: "opening ~5 m wide x ~4.5 m clear; params span/rise/thick/kind" },
  { id: "land_mesa_butte", name: "Mesa / butte (flat top, strata bands, talus apron)", tags: ["mesa", "butte", "rock", "desert", "landmark"], settings: ["desert", "wild"], size: [19, 11.5, 14], mats: ["mat_rock_red", "mat_sand_desert"], build: mesa },
  { id: "land_cave_entrance", name: "Cave entrance (rock portal, dark interior, boulder mound)", tags: ["cave", "rock", "entrance"], settings: ["wild", "mountain", "coastal"], size: [14, 7.5, 11.5], mats: ["mat_rock_granite", "mat_moss"], build: cave, notes: "opening 2.6 m wide x 3.4 m tall (characters can enter); interior 4.5 m deep, faces +z" },
  { id: "land_islet", name: "Small islet (sand shore, wet edge, grassy crown, rocks)", tags: ["island", "islet", "sea", "lake"], settings: ["coastal", "wild"], size: [28.6, 4.5, 28.6], mats: ["mat_sand", "mat_grass_meadow", "mat_rock_granite"], build: islet, notes: "waterline at y = 0 (shore below 0); base at -2 m" },
  { id: "land_hill_outcrops", name: "Grassy hill with rock outcrops (tilted strata)", tags: ["hill", "rock", "outcrop", "grass"], settings: ["rural", "wild", "mountain"], size: [43, 9, 43], mats: ["mat_grass_meadow", "mat_grass_dry", "mat_soil", "mat_rock_granite"], build: hill, notes: "rim dips 0.4 m below y = 0 to sink into a host terrain" },
];
for (const D of LDEFS) {
  const e: MeshEntry = { kind: "mesh", id: D.id, category: "landscape", name: D.name, tags: ["landscape", ...D.tags], periods: ["timeless"], regions: ["global"], settings: D.settings, size: D.size, materials: D.mats, anchors: [], source: "original", prototype: true, notes: D.notes, floats: D.floats, build: D.build };
  register(e);
}
export const LANDSCAPE_IDS = LDEFS.map((d) => d.id);
void blend;
