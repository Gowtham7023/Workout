// Geometry helpers for environment assets. Conventions: metres, +y up, assets face +z, origin at the centre of the
// footprint on the ground (y = 0). Every UV is in METRES so the material library's `tile` gives consistent texel scale.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { V3 } from "./types";
import { Rng } from "./rand";

/** a shadow-casting, shadow-receiving mesh */
export const M = (geo: THREE.BufferGeometry, mat: THREE.Material, pos?: V3, rot?: V3, scale?: V3) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  return m;
};
export const G = (...children: THREE.Object3D[]) => { const g = new THREE.Group(); for (const c of children) g.add(c); return g; };
export const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };

/** box with metre UVs on every face. Origin: bottom centre unless `centre` */
export const box = (w: number, h: number, d: number, centre = false) => {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const [su, sv] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  if (!centre) g.translate(0, h / 2, 0);
  return g;
};
/** extrude UV generator: caps use (x, y); side walls run their HORIZONTAL extent along u and the vertical along v
 *  (three's default puts the extrusion depth on v, which turns bricks and planks sideways on box sides) */
export const METRE_UV = {
  generateTopUV: (_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number) => [new THREE.Vector2(v[a * 3], v[a * 3 + 1]), new THREE.Vector2(v[b * 3], v[b * 3 + 1]), new THREE.Vector2(v[c * 3], v[c * 3 + 1])],
  generateSideWallUV: (_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number, d: number) => {
    const P = [a, b, c, d].map((i) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]]);
    const dx = Math.abs(P[0][0] - P[1][0]), dy = Math.abs(P[0][1] - P[1][1]);
    // edge mostly vertical in the shape (y): wall stands up -> u = z (depth), v = y; edge horizontal -> floor/ceiling -> u = x, v = z
    return dy > dx ? P.map((p) => new THREE.Vector2(p[2], p[1])) : P.map((p) => new THREE.Vector2(p[0], p[2]));
  },
};
/** bevelled box (rounded edges catch the light and give the ink pass clean silhouettes); metre UVs; origin bottom centre */
export const bbox = (w: number, h: number, d: number, bevel = 0.02, segs = 2) => {
  const b = Math.min(bevel, w * 0.3, h * 0.3, d * 0.3);
  if (b <= 0.0005) return box(w, h, d);
  const s = new THREE.Shape(); const x = w / 2 - b, y = h / 2 - b;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: segs, curveSegments: 4, UVGenerator: METRE_UV });
  g.translate(0, h / 2, -(d - 2 * b) / 2);
  g.computeVertexNormals();
  return g;
};
/** cylinder / cone with metre UVs (u = arc length, v = height). Origin bottom centre */
export const cyl = (rTop: number, rBot: number, h: number, seg = 16, open = false) => {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
  const uv = g.attributes.uv as THREE.BufferAttribute, C = Math.PI * Math.max(rTop, rBot) * 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * C, uv.getY(i) * h);
  g.translate(0, h / 2, 0);
  return g;
};
/** lathe from a profile [[r, y], ...] with metre UVs */
export const lathe = (profile: [number, number][], seg = 20) => {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg);
  const uv = g.attributes.uv as THREE.BufferAttribute, maxR = Math.max(...profile.map((p) => p[0]));
  let L = 0; for (let i = 1; i < profile.length; i++) L += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * maxR, uv.getY(i) * L);
  return g;
};
/** extrude a 2D polygon (x, y) along z by `depth` (centred on z), metre UVs via three's world UV generator */
export const extrude = (pts: [number, number][], depth: number, bevel = 0, holes: [number, number][][] = [], opts: { uv?: typeof METRE_UV } = {}) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8, UVGenerator: opts.uv ?? METRE_UV });
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  g.computeVertexNormals();
  return g;
};
/** tube through points (railings, pipes, branches, cables), metre UVs */
export const tube = (pts: V3[], r: number, seg = 8, closed = false, tubSegs?: number) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, "centripetal");
  const L = curve.getLength();
  const g = new THREE.TubeGeometry(curve, tubSegs ?? Math.max(4, Math.ceil(L / 0.15)), r, seg, closed);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * Math.PI * 2 * r);
  return g;
};
/** tapered tube (branches, horns, cables): radius goes r0 -> r1 along the curve */
export const taper = (pts: V3[], r0: number, r1: number, seg = 7, steps?: number) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  const L = curve.getLength(), n = steps ?? Math.max(3, Math.ceil(L / 0.12));
  const frames = curve.computeFrenetFrames(n, false), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), r = r0 + (r1 - r0) * t, N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nz = c * N.z + s * B.z;
      pos.push(p.x + r * nx, p.y + r * ny, p.z + r * nz); nor.push(nx, ny, nz); uv.push((j / seg) * Math.PI * 2 * Math.max(r0, 0.02), t * L);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
};
/** organic blob (foliage clumps, rocks, bushes): icosphere displaced by seeded noise; vertex colours optional */
export const blobGeo = (r: number, detail: number, rough: number, rnd: Rng, squash: V3 = [1, 1, 1], flatBottom = false) => {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position as THREE.BufferAttribute, o = [rnd() * 100, rnd() * 100, rnd() * 100];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1;
    const n = Math.sin(x / r * 2.1 + o[0]) * Math.sin(y / r * 2.3 + o[1]) * Math.sin(z / r * 1.9 + o[2]) * 0.6 + Math.sin(x / r * 5.3 + o[1]) * Math.sin(z / r * 4.7 + o[2]) * 0.25;
    const k = 1 + rough * n;
    let yy = (y / l) * r * k * squash[1];
    if (flatBottom && yy < -r * 0.25 * squash[1]) yy = -r * 0.25 * squash[1] + (yy + r * 0.25 * squash[1]) * 0.15;
    p.setXYZ(i, (x / l) * r * k * squash[0], yy, (z / l) * r * k * squash[2]);
  }
  const m = mergeVertices(g.deleteAttribute("uv") as THREE.BufferGeometry);
  m.computeVertexNormals();
  // spherical-ish metre UVs
  const pp = m.attributes.position as THREE.BufferAttribute, uv = new Float32Array(pp.count * 2);
  for (let i = 0; i < pp.count; i++) { uv[i * 2] = (Math.atan2(pp.getZ(i), pp.getX(i)) + Math.PI) * r; uv[i * 2 + 1] = pp.getY(i); }
  m.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return m;
};

/** set a per-vertex colour (for baked ambient occlusion / foliage tint); fn(x,y,z,nx,ny,nz) -> [r,g,b] linear */
export const vcolor = (g: THREE.BufferGeometry, fn: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => V3) => {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); c[i * 3] = v[0]; c[i * 3 + 1] = v[1]; c[i * 3 + 2] = v[2]; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
};

/** normalise attribute sets so geometries can be merged (position, normal, uv, [color]) */
const norm = (g: THREE.BufferGeometry, withColor: boolean) => {
  let h = g.index ? g : g;
  for (const k of Object.keys(h.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) h.deleteAttribute(k);
  if (!h.attributes.normal) h.computeVertexNormals();
  if (!h.attributes.uv) h.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2));
  if (withColor && !h.attributes.color) h.setAttribute("color", new THREE.BufferAttribute(new Float32Array(h.attributes.position.count * 3).fill(1), 3));
  if (!withColor && h.attributes.color) h.deleteAttribute("color");
  if (!h.index) { const n = h.attributes.position.count, idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; h.setIndex(new THREE.BufferAttribute(idx, 1)); }
  h.morphAttributes = {};
  return h;
};
/** merge every mesh under `root` into one mesh per material (world transforms applied). Static scenery only. */
export const mergeByMaterial = (root: THREE.Object3D) => {
  root.updateMatrixWorld(true);
  const buckets = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; cast: boolean; color: boolean }>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || m.userData.keep) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (m.matrixWorld.determinant() < 0) { const idx = g.index; if (idx) { for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); } } }
    const b = buckets.get(m.material) ?? { geos: [], cast: false, color: false };
    b.geos.push(g); b.cast ||= m.castShadow; b.color ||= !!g.attributes.color;
    buckets.set(m.material, b);
  });
  const out = new THREE.Group();
  for (const [mat, b] of buckets) {
    const merged = mergeGeometries(b.geos.map((g) => norm(g, b.color)), false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = b.cast; mesh.receiveShadow = true; out.add(mesh);
  }
  // keep instanced / flagged meshes as they are
  const keep: THREE.Object3D[] = [];
  root.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || o.userData.keep) keep.push(o); });
  for (const k of keep) { const c = k.clone(); k.updateMatrixWorld(); c.matrix.copy(k.matrixWorld); c.matrix.decompose(c.position, c.quaternion, c.scale); out.add(c); }
  return out;
};

/** world-space bounding box of an object */
export const bounds = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); };
/** triangle count */
export const tris = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { const g = m.geometry; const k = g.index ? g.index.count / 3 : g.attributes.position.count / 3; n += k * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1); } });
  return Math.round(n);
};
