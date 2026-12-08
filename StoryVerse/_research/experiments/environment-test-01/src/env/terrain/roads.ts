// Phase 11D ROADS / PATHWAYS (category "road", ids road_*). Built along params.path (polyline [x,y,z]; y ignored),
// params.width, conforming to params.ground(x,z) (terrain height; default flat 0).
// Ribbon cross-sections (columns: offset, lift, across-coordinate a):
//  - "drape" columns follow the ground under each vertex (+ a small lift) - soft paths;
//  - "deck" columns sit on a level cross-section at the smoothed highest ground under the road (+ lift) - paved
//    roads, sidewalks, boardwalks; embankment / kerb skirts take them back down into the ground.
// Edges never end in a hard ribbon: the outermost column is sunk 6 cm below the ground (the ribbon INTERSECTS the
// terrain, so the ink pass sees no depth step) and the road material (blend.ts "road" mode) breaks the core ->
// shoulder -> terrain transitions with multi-scale noise and discards the outer shoulder in a ragged line.
// Metre UVs along (u) and across (v) the path. Road ribbons are flagged userData.keep (custom attribute aRoad).
import * as THREE from "three";
import { register } from "../core/registry";
import type { BuildCtx, MeshEntry, V3 } from "../core/types";
import { rng, fbm2, Rng } from "../core/rand";
import { bbox } from "../core/geom";
import { mat, colorMat } from "../materials/library";
import { blend, Layer } from "./blend";
import { rockGeo, rockMat, mergeG } from "./rocks";
import { NOINK } from "../../videos/school/ink";

type Ground = (x: number, z: number) => number;
type Smp = { x: number; z: number; tx: number; tz: number; nx: number; nz: number; s: number };
type Col = { o: number; lift: number; a?: number; deck?: boolean };

const DEFAULT_PATH: V3[] = [[-11, 0, 3], [-5, 0, -1.5], [2, 0, 1.5], [11, 0, -2.5]];

/** smooth + resample a polyline at ~step metres (centripetal Catmull-Rom in xz) */
export const resample = (path: V3[], step = 0.5): Smp[] => {
  const pts = path.map((p) => new THREE.Vector3(p[0], 0, p[2]));
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, "centripetal") : new THREE.LineCurve3(pts[0], pts[pts.length - 1]);
  const L = curve.getLength(), n = Math.max(2, Math.ceil(L / step)), sp = curve.getSpacedPoints(n);
  return sp.map((p, i) => {
    const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
    return { x: p.x, z: p.z, tx: tx / l, tz: tz / l, nx: -tz / l, nz: tx / l, s: (i / n) * L };
  });
};

/** level deck height per sample: highest ground across [-half, half], smoothed along the path (no bumps) */
const deckLine = (S: Smp[], g: Ground, half: number, k = 6) => {
  const raw = S.map((p) => Math.max(...[-1, -0.5, 0, 0.5, 1].map((t) => g(p.x + p.nx * half * t, p.z + p.nz * half * t))));
  return raw.map((_, i) => { let s = 0, w = 0; for (let j = -k; j <= k; j++) { const q = raw[Math.min(raw.length - 1, Math.max(0, i + j))], ww = 1 - Math.abs(j) / (k + 1); s += q * ww; w += ww; } return Math.max(s / w, raw[i] - 0.02); });
};

/** ribbon through samples [i0, i1] with cross-section columns; aRoad = (a, wear) */
const ribbon = (S: Smp[], cols: Col[], g: Ground, deck: number[] | null, wear: (s: number) => number, i0 = 0, i1 = S.length - 1) => {
  const nc = cols.length, n = i1 - i0 + 1, pos = new Float32Array(n * nc * 3), uv = new Float32Array(n * nc * 2), ar = new Float32Array(n * nc * 2), idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = S[i0 + i], wv = wear(p.s);
    cols.forEach((c, j) => {
      const x = p.x + p.nx * c.o, z = p.z + p.nz * c.o, y = (c.deck && deck ? deck[i0 + i] : g(x, z)) + c.lift, k = i * nc + j;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = p.s; uv[k * 2 + 1] = c.o; ar[k * 2] = c.a ?? 0; ar[k * 2 + 1] = wv;
    });
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + 1, c = a + nc, d = c + 1; idx.push(a, b, d, a, d, c); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("aRoad", new THREE.BufferAttribute(ar, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  // the winding depends on the side convention; make the normals face up
  const nr = geo.attributes.normal as THREE.BufferAttribute;
  let up = 0; for (let i = 0; i < nr.count; i++) up += nr.getY(i);
  if (up < 0) { const ix = geo.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } geo.computeVertexNormals(); }
  return geo;
};
/** standard soft-edged profile: core |o| <= half (a 0..1), shoulder out to half + verge (a 1..2), outer column sunk */
const softCols = (half: number, verge: number, liftC = 0.03, deck = false): Col[] => {
  const side = (s: number) => [
    { o: s * half * 0.55, lift: liftC - 0.004, a: 0.55, deck }, { o: s * half * 0.9, lift: liftC - 0.007, a: 0.9, deck }, { o: s * half, lift: liftC - 0.008, a: 1, deck },
    { o: s * (half + verge * 0.35), lift: 0.022, a: 1.35 }, { o: s * (half + verge * 0.7), lift: 0.016, a: 1.7 }, { o: s * (half + verge * 0.86), lift: 0.01, a: 1.86 }, { o: s * (half + verge), lift: -0.06, a: 2 },
  ];
  return [...side(-1).reverse(), { o: 0, lift: liftC, a: 0, deck }, ...side(1)];
};
const roadMat = (core: Layer, shoulder: Layer, edgeNoise = 0.6, disc = 1.78) =>
  blend({ mode: "road", layers: [core, shoulder], road: { edgeNoise, discard: disc }, sat: 0.5, contrast: 1.4, noise: 0.35, band: 0.12, hk: 0.3, macro: 0.1, macroScale: 12, far: [25, 120], vertexColors: false, key: `road_${core.id}_${core.tint}_${shoulder.id}_${shoulder.tint}_${edgeNoise}_${disc}` });
/** soft ribbons live on NOINK like the terrain (the ink pass would otherwise outline them against the un-inked ground) */
const ribbonMesh = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.receiveShadow = true; o.castShadow = false; o.userData.keep = true; o.layers.set(NOINK); return o; };

/** oriented pieces along the path (kerbs, edging, plank rows): fn(i, sample, y) -> geometry in local frame (x along) */
const along = (S: Smp[], every: number, fn: (k: number, p: Smp) => THREE.BufferGeometry | null) => {
  const out: THREE.BufferGeometry[] = []; let next = 0, k = 0;
  for (const p of S) { if (p.s + 1e-6 < next) continue; next = p.s + every; const g = fn(k++, p); if (!g) continue; g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-p.tz, p.tx)).setPosition(p.x, 0, p.z)); out.push(g); }
  return out;
};
const sampleAt = (S: Smp[], s: number) => S[Math.min(S.length - 1, Math.max(0, Math.round((s / (S[S.length - 1].s || 1)) * (S.length - 1))))];

type Ctx = { S: Smp[]; g: Ground; W: number; r: Rng; lod: number; seed: number; P: Record<string, unknown> };
const wearFn = (seed: number) => (s: number) => fbm2(s / 7, 0.5, 3, seed);

// ---------------- builders ----------------
const dirtPath = (c: Ctx) => {
  const half = c.W / 2, geo = ribbon(c.S, softCols(half, Math.max(0.6, c.W * 0.55), 0.025), c.g, null, wearFn(c.seed));
  return [ribbonMesh(geo, roadMat({ id: "mat_soil", proj: "uv", tint: [1.55, 1.42, 1.22], scale: 0.8 }, { id: "mat_grass_dry", proj: "xz", tint: [1.05, 1.05, 0.8], hb: 0.05 }, 1.3, 1.72))];
};
const farmTrack = (c: Ctx) => {
  // two wheel ruts with a grass median: a = 0 in the ruts, > 1 (shoulder layer = grass) in the median and margins
  const half = c.W / 2, rut = 0.45, cols: Col[] = [];
  const add = (o: number, a: number, lift: number) => cols.push({ o, a, lift });
  add(-half - 0.7, 2, -0.06); add(-half - 0.45, 1.85, 0.012); add(-half - 0.15, 1.3, 0.02); add(-half + 0.1, 0.5, 0.018); add(-half + rut / 2 + 0.1, 0, 0.012); add(-half + rut + 0.1, 0.5, 0.018);
  add(-0.25, 1.25, 0.035); add(0, 1.45, 0.045); add(0.25, 1.25, 0.035);
  add(half - rut - 0.1, 0.5, 0.018); add(half - rut / 2 - 0.1, 0, 0.012); add(half - 0.1, 0.5, 0.018); add(half + 0.15, 1.3, 0.02); add(half + 0.45, 1.85, 0.012); add(half + 0.7, 2, -0.06);
  const geo = ribbon(c.S, cols, c.g, null, wearFn(c.seed));
  return [ribbonMesh(geo, roadMat({ id: "mat_soil", proj: "uv", tint: "#e0d0b8" }, { id: "mat_grass_meadow", proj: "xz", tint: "#e0e0c0", hb: 0.06 }, 0.55, 1.8))];
};
const gravelPath = (c: Ctx) => {
  const half = c.W / 2, geo = ribbon(c.S, softCols(half + 0.06, 0.45, 0.03), c.g, null, wearFn(c.seed));
  const out: THREE.Object3D[] = [ribbonMesh(geo, roadMat({ id: "mat_gravel", proj: "uv", scale: 0.8 }, { id: "mat_soil", proj: "xz", tint: "#d8c8b0" }, 0.45, 1.7))];
  // timber edging boards, ~1.9 m segments, top 4 cm proud of the gravel, slightly irregular
  const boards = along(c.S, 1.95, (k, p) => {
    const gs: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) { const o = s * (half + 0.04), y = c.g(p.x + p.nx * o, p.z + p.nz * o); const b = bbox(1.9, 0.16, 0.05, 0.01); b.rotateY((c.r() - 0.5) * 0.02); b.translate(0.95, y - 0.1 + (c.r() - 0.5) * 0.02, -o); gs.push(b); }
    return mergeG(gs);
  });
  const m = new THREE.Mesh(mergeG(boards), mat("mat_wood_weathered")); m.castShadow = m.receiveShadow = true; out.push(m);
  return out;
};
const cobbleStreet = (c: Ctx) => {
  const half = c.W / 2, sw = Number(c.P.sidewalk ?? 1.8), deck = deckLine(c.S, c.g, half + sw);
  const cols: Col[] = [{ o: -half, lift: 0.0, deck: true, a: 0.7 }, { o: -half * 0.5, lift: 0.035, deck: true, a: 0 }, { o: 0, lift: 0.05, deck: true, a: 0 }, { o: half * 0.5, lift: 0.035, deck: true, a: 0 }, { o: half, lift: 0.0, deck: true, a: 0.7 }];
  const road = ribbonMesh(ribbon(c.S, cols, c.g, deck, wearFn(c.seed)), roadMat({ id: "mat_stone_cobble", proj: "uv" }, { id: "mat_stone_cobble", proj: "uv", tint: "#c8c4bc" }, 0.2, 9));
  const out: THREE.Object3D[] = [road, ...sidewalks(c, half + 0.15, sw, deck, "mat_stone_flagstone")];
  out.push(kerbs(c, half, deck, "#a8a49c"));
  return out;
};
const asphaltRoad = (c: Ctx) => {
  const half = c.W / 2, sw = Number(c.P.sidewalk ?? 2.0), deck = deckLine(c.S, c.g, half + sw);
  const cols: Col[] = [{ o: -half, lift: 0.0, deck: true, a: 0.6 }, { o: -half + 0.5, lift: 0.025, deck: true, a: 0.1 }, { o: 0, lift: 0.06, deck: true, a: 0 }, { o: half - 0.5, lift: 0.025, deck: true, a: 0.1 }, { o: half, lift: 0.0, deck: true, a: 0.6 }];
  const out: THREE.Object3D[] = [ribbonMesh(ribbon(c.S, cols, c.g, deck, wearFn(c.seed)), roadMat({ id: "mat_asphalt", proj: "uv", tint: [1.6, 1.6, 1.55] }, { id: "mat_asphalt", proj: "uv", tint: [1.4, 1.4, 1.36] }, 0.25, 9))];
  // markings: dashed centre line (3 m dash / 3 m gap), solid edge lines; painted, slightly worn (warm off-white)
  const L = c.S[c.S.length - 1].s, paint = colorMat("#ddd6c4", "paint"), yel = colorMat("#d4b45a", "paint");
  const yAt = (i: number, o: number) => deck[i] + 0.06 * (1 - (Math.abs(o) / half) ** 2) + 0.006;
  const strip = (o: number, w: number, s0: number, s1: number) => {
    const i0 = c.S.indexOf(sampleAt(c.S, s0)), i1 = c.S.indexOf(sampleAt(c.S, s1)); if (i1 - i0 < 1) return null;
    const pos: number[] = [], idx: number[] = [], uv: number[] = [];
    for (let i = i0; i <= i1; i++) { const p = c.S[i]; for (const d of [-w / 2, w / 2]) { pos.push(p.x + p.nx * (o + d), yAt(i, o + d), p.z + p.nz * (o + d)); uv.push(p.s, o + d); } }
    for (let i = 0; i < i1 - i0; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if ((g.attributes.normal as THREE.BufferAttribute).getY(0) < 0) { g.setIndex(idx.map((_, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); }
    return g;
  };
  const dashes: THREE.BufferGeometry[] = [];
  for (let s = 1; s < L - 3; s += 6) { const g = strip(0, 0.12, s, s + 3); if (g) dashes.push(g); }
  const edges = [strip(-half + 0.35, 0.1, 0.2, L - 0.2), strip(half - 0.35, 0.1, 0.2, L - 0.2)];
  const mk = (g: THREE.BufferGeometry | null | undefined, m: THREE.Material) => { const o = new THREE.Mesh(g ?? new THREE.BufferGeometry(), m); o.receiveShadow = true; o.layers.set(NOINK); return o; };
  if (dashes.length) out.push(mk(mergeG(dashes), yel));
  out.push(mk(mergeG(edges), paint));
  out.push(...sidewalks(c, half + 0.15, sw, deck, "mat_concrete_pavement"), kerbs(c, half, deck, "#b4b0a6"));
  return out;
};
/** raised sidewalks (deck, +0.15) with a skirt face down into the ground at the outer edge */
const sidewalks = (c: Ctx, inner: number, sw: number, deck: number[], id: string) => {
  const out: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const cols: Col[] = [{ o: s * inner, lift: 0.15, deck: true }, { o: s * (inner + sw), lift: 0.14, deck: true }, { o: s * (inner + sw + 0.03), lift: -0.12 }];
    const g = ribbon(c.S, cols, c.g, deck, () => 0); g.deleteAttribute("aRoad");
    const m = new THREE.Mesh(g, mat(id)); m.receiveShadow = true; m.castShadow = true; out.push(m);
  }
  return out;
};
/** kerb stones ~1 m long along both road edges: bevelled, tiny jitter, top 0.15-0.16 above the road edge */
const kerbs = (c: Ctx, half: number, deck: number[], hex: string) => {
  const geos = along(c.S, 1.0, (k, p) => {
    const i = c.S.indexOf(p), y = deck[i], gs: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) { const b = bbox(0.98 + (c.r() - 0.5) * 0.04, 0.32, 0.16, 0.025); b.rotateY((c.r() - 0.5) * 0.015); b.translate(0.5, y - 0.15 + (c.r() - 0.5) * 0.008, -s * (half + 0.07)); gs.push(b); }
    return mergeG(gs);
  });
  const m = new THREE.Mesh(mergeG(geos), colorMat(hex, "matte")); m.castShadow = m.receiveShadow = true; return m;
};
const boardwalk = (c: Ctx) => {
  const half = c.W / 2, deck = deckLine(c.S, c.g, half + 0.3, 8).map((y) => y + Number(c.P.clearance ?? 0.35));
  const planks = along(c.S, 0.17, (k, p) => {
    const i = c.S.indexOf(p), w = 0.15 + (c.r() - 0.5) * 0.01, len = c.W + (c.r() - 0.5) * 0.08;
    if (c.r() < 0.015) return null;                                                  // a missing board here and there
    const b = bbox(w, 0.045, len, 0.008); b.rotateY((c.r() - 0.5) * 0.03); b.rotateX((c.r() - 0.5) * 0.02); b.translate(w / 2, deck[i] - 0.045 + (c.r() - 0.5) * 0.008, (c.r() - 0.5) * 0.05); return b;
  });
  const frame = along(c.S, 1.8, (k, p) => {
    const i = c.S.indexOf(p), gs: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) {
      const o = s * (half - 0.12), gy = c.g(p.x + p.nx * o, p.z + p.nz * o);
      const post = bbox(0.12, deck[i] - gy + 0.25, 0.12, 0.015); post.translate(0, gy - 0.25, -o); gs.push(post);        // posts sunk 25 cm
      const str = bbox(1.85, 0.12, 0.07, 0.01); str.translate(0.92, deck[i] - 0.17, -o); gs.push(str);                  // stringers
    }
    return mergeG(gs);
  });
  const wm = mat("mat_wood_weathered");
  const a = new THREE.Mesh(mergeG(planks), wm), b = new THREE.Mesh(mergeG(frame), mat("mat_wood_weathered"));
  a.castShadow = a.receiveShadow = b.castShadow = b.receiveShadow = true;
  // trodden ground under / beside it (no hard ribbon: soft shoulder only)
  const under = ribbonMesh(ribbon(c.S, softCols(half * 0.7, 0.9, 0.02), c.g, null, wearFn(c.seed)), roadMat({ id: "mat_mud", proj: "uv", tint: "#d0c8b8" }, { id: "mat_soil", proj: "xz", tint: "#c8bca8" }, 0.9, 1.6));
  return [a, b, under];
};
const steppingStones = (c: Ctx) => {
  const stones = along(c.S, 0.72, (k, p) => {
    const off = (c.r() - 0.5) * c.W * 0.35, x = p.x + p.nx * off, z = p.z + p.nz * off, y = c.g(x, z), s = 0.48 + c.r() * 0.16;
    const g = rockGeo(c.seed * 31 + k, s * (1.1 + c.r() * 0.3), 0.16, s, { detail: c.lod === 2 ? 1 : 2, facets: 7, facetDepth: 0.1, topFlat: 0.4, rough: 0.03, sink: 0.45 });
    g.rotateY(c.r() * 6.28); g.translate(0, y + 0.015, off); return g;
  });
  const m = new THREE.Mesh(mergeG(stones), rockMat("dry")); m.castShadow = m.receiveShadow = true;
  const worn = ribbonMesh(ribbon(c.S, softCols(c.W * 0.32, 0.7, 0.02), c.g, null, wearFn(c.seed)), roadMat({ id: "mat_soil", proj: "uv", tint: "#e6d8c0" }, { id: "mat_grass_dry", proj: "xz", tint: "#d8d4b0" }, 1.1, 1.55));
  return [m, worn];
};

type RDef = { id: string; name: string; tags: string[]; width: number; size: V3; mats: string[]; build: (c: Ctx) => THREE.Object3D[]; settings: MeshEntry["settings"]; periods: MeshEntry["periods"]; notes?: string };
const RDEFS: RDef[] = [
  { id: "road_dirt_footpath", name: "Dirt footpath (worn ragged edges, dry-grass verge)", tags: ["path", "dirt", "footpath", "trail"], width: 1.3, size: [22.5, 0.1, 7.5], mats: ["mat_soil", "mat_grass_dry"], build: dirtPath, settings: ["rural", "wild", "school", "suburban"], periods: ["timeless"] },
  { id: "road_farm_track", name: "Farm track (two wheel ruts, grass median)", tags: ["track", "dirt", "farm", "ruts"], width: 2.6, size: [22.5, 0.12, 8.5], mats: ["mat_soil", "mat_grass_meadow"], build: farmTrack, settings: ["rural"], periods: ["timeless"] },
  { id: "road_gravel_path", name: "Gravel path with timber edging", tags: ["path", "gravel", "garden", "park"], width: 1.6, size: [22.5, 0.18, 7.5], mats: ["mat_gravel", "mat_soil", "mat_wood_weathered"], build: gravelPath, settings: ["suburban", "rural", "school", "palace"], periods: ["victorian", "early20c", "midcentury", "modern"] },
  { id: "road_cobble_street", name: "Cobblestone street (kerbs, flagstone sidewalks)", tags: ["street", "cobblestone", "kerb", "sidewalk", "old_town"], width: 5.5, size: [24, 0.5, 15], mats: ["mat_stone_cobble", "mat_stone_flagstone"], build: cobbleStreet, settings: ["urban"], periods: ["medieval", "renaissance", "victorian", "early20c"], notes: "params.sidewalk (m, default 1.8)" },
  { id: "road_asphalt_street", name: "Asphalt road (lane markings, kerbs, concrete sidewalks)", tags: ["road", "asphalt", "street", "lanes", "kerb", "sidewalk"], width: 6.5, size: [24, 0.5, 16.5], mats: ["mat_asphalt", "mat_concrete_pavement"], build: asphaltRoad, settings: ["urban", "suburban", "school"], periods: ["midcentury", "modern"], notes: "params.sidewalk (m, default 2.0); centre dashes 3 m / 3 m" },
  { id: "road_boardwalk", name: "Wooden boardwalk on posts (marsh, dunes)", tags: ["boardwalk", "wood", "path", "marsh", "beach"], width: 1.6, size: [22.5, 0.7, 7.5], mats: ["mat_wood_weathered", "mat_wood_pine_boards", "mat_mud", "mat_soil"], build: boardwalk, settings: ["coastal", "wild", "rural"], periods: ["early20c", "midcentury", "modern"], notes: "params.clearance (deck above highest ground, default 0.35 m)" },
  { id: "road_stepping_stones", name: "Stepping stones over a worn trail", tags: ["path", "stones", "garden", "trail"], width: 1.2, size: [22.5, 0.12, 7.5], mats: ["mat_rock_granite", "mat_grass_dry", "mat_soil"], build: steppingStones, settings: ["rural", "wild", "suburban"], periods: ["timeless"] },
];
for (const D of RDEFS) {
  register({
    kind: "mesh", id: D.id, category: "road", name: D.name, tags: ["road", ...D.tags], periods: D.periods, regions: ["global"], settings: D.settings, size: D.size, materials: D.mats, anchors: [], source: "original", prototype: true,
    notes: (D.notes ? D.notes + "; " : "") + "params: path [[x,y,z]...], width, ground(x,z)",
    build: (ctx: BuildCtx) => {
      const P = (ctx.params ?? {}) as Record<string, unknown>, path = (P.path as V3[] | undefined) ?? DEFAULT_PATH, W = Number(P.width ?? D.width);
      const g = (P.ground as Ground | undefined) ?? (() => 0), lod = ctx.lod ?? 1;
      const S = resample(path, lod === 2 ? 1.0 : lod === 1 ? 0.5 : 0.33);
      const root = new THREE.Group(); root.name = D.id;
      for (const o of D.build({ S, g, W, r: rng(ctx.seed), lod, seed: ctx.seed, P })) root.add(o);
      root.userData.path = S.map((p) => [p.x, p.z]); root.userData.width = W;
      return root;
    },
  } as MeshEntry);
}
export const ROAD_IDS = RDEFS.map((d) => d.id);
