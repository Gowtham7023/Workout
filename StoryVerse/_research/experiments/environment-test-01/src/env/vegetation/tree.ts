// Procedural tree system (vegetation agent). A species is a parameter set; build(sp, ctx) grows a seeded individual:
//  1. crown envelope (centre, radii, flat top, open belly, seeded lumpiness + lean toward a light side)
//  2. foliage clump targets sampled inside the envelope (Fibonacci directions + jitter, sized so they meet its skin)
//  3. skeleton grown TO the targets: trunk with flare + buttress roots meeting the ground, optional fork into leaders,
//     a few primary limbs per azimuth sector (sag then rise = gravitropism/phototropism), secondaries to each clump
//  4. foliage = bumpy clumps (kit.clumpGeo) with painted vertex colours (dark belly/interior, light sun-facing crown,
//     noise dabs, per-clump hue jitter, blossom / autumn mixes); winter or dead = bare twigs grown into the same targets
//  Special growth forms: conifer tiers (spruce), spindle (cypress), weeping curtain (willow), palm (curved ringed trunk +
//  pinnate fronds). LOD: 0 hero (detail-3 silhouette clumps, secondaries, twigs), 1 mid (scatter default), 2 far.
import * as THREE from "three";
import type { BuildCtx, Season, V3 } from "../core/types";
import { rng, seedOf, fbm3, noise3, type Rng } from "../core/rand";
import { M, taper } from "../core/geom";
import { mat } from "../materials/library";
import { Parts, outward, barkMat, leafMat, tintMat, ampFor, clumpGeo, otube, paint, pal, ramp, leafVC, jit, C, mixC, V, rv, leafGeo, frame, ball, ribbon, softNormals } from "./kit";

export type Pal = [string, string, string];
export type Species = {
  id: string; name: string;
  form: "lobed" | "conifer" | "spindle" | "weeping" | "palm";
  h: [number, number];
  bark: "mat_bark_oak" | "mat_bark_birch" | "mat_bark_pine";
  barkTint?: V3;               // vertex colour multiplier on the bark texture
  trunkR: number;              // base radius / height
  flare?: number; roots?: number;
  lean?: number;               // max trunk lean (rad)
  wiggle?: number;             // trunk / limb crookedness
  clear: number;               // first branch height / h
  fork?: [number, number];     // trunk splits into n leaders at `clear` (decurrent: acacia, cherry, apple)
  env: { cy: number; rx: number; ry: number; flatTop?: number; open?: number; lump?: number; shiftK?: number };
  clumps: [number, number];    // clump count range at LOD 0
  clumpR: number;              // nominal clump radius / h
  squash?: V3; bumps?: number; bumpH?: [number, number];
  primaries: [number, number]; sag?: number; rise?: number; limbK?: number;
  stubs?: number;              // dead branch stubs on the clear trunk (pines)
  core?: boolean;              // false = no unified crown core (pad / cloud-pruned crowns)
  pal: Partial<Record<Season, Pal[] | null>>;  // null = bare (deciduous winter); missing season -> summer
  blossom?: { season: Season; col: string; k: number };
  fruit?: { col: string; seasons: Season[]; n: number; r: number };
  autumnDrop?: number;         // fraction of clumps gone in autumn
  defaultSeason?: Season;
  dead?: boolean;
  stake?: boolean;
  weep?: { hem: [number, number]; strands: number };
  conifer?: { tiers: [number, number]; base: number; rb: number; spikes: [number, number]; droop: number };
  palm?: { fronds: [number, number]; frondL: [number, number]; bend: [number, number]; nuts: [number, number] };
  snow?: boolean;              // winter snow dusting on foliage tops (evergreens)
};

const UP = V(0, 1, 0);
const SNOW = C("#e6ebf0");
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const L = (a: number, b: number, t: number) => a + (b - a) * t;
const R2 = (r: Rng, a: number, b: number) => a + (b - a) * r();

/** leaf = closed foliage shells (FrontSide: back faces go to the shadow map -> no self-shadow acne); card = thin
 *  double-sided leaves / strands / fronds */
type Ctx = { sp: Species; r: Rng; lod: 0 | 1 | 2; season: Season; h: number; parts: Parts; bark: THREE.Material; leaf: THREE.Material; card: THREE.Material; ampL: number; seed: number };

/** colour bark: ground darkening, moss on one side low down, darker undersides, species tint */
const paintBark = (g: THREE.BufferGeometry, sp: Species, h: number, mossDir: THREE.Vector3) => {
  const t0 = sp.barkTint ?? [1, 1, 1], lift = sp.bark === "mat_bark_birch" ? [1, 1, 1] : sp.bark === "mat_bark_pine" ? [1.9, 1.7, 1.5] : [2.3, 2.0, 1.75], t = [t0[0] * lift[0], t0[1] * lift[1], t0[2] * lift[2]];
  return paint(g, (p, n) => {
    const ao = 0.62 + 0.38 * sm(0, 0.9, p.y), under = n.y < -0.2 ? 0.82 : 1;
    const moss = sp.dead ? 0 : sm(1.4, 0.2, p.y) * sm(0.1, 0.8, n.dot(mossDir)) * 0.55;
    const top = sp.bark === "mat_bark_pine" ? sm(0.35 * h, 0.75 * h, p.y) : 0;  // pine: orange plated upper trunk
    const k = ao * under;
    return [t[0] * k * (1 - moss * 0.35) * (1 + 0.35 * top), t[1] * k * (1 + moss * 0.15) * (1 + 0.05 * top), t[2] * k * (1 - moss * 0.45) * (1 - 0.2 * top)];
  });
};

/** normal bias for foliage shells: n' = normalize(0.45 n + 0.37 radial(crown ellipsoid) + 0.18 up) */
export const crownNormals = (g: THREE.BufferGeometry, c: THREE.Vector3, rx: number, ry: number, rz: number) => {
  const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, n = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    d.set((P.getX(i) - c.x) / (rx * rx), (P.getY(i) - c.y) / (ry * ry), (P.getZ(i) - c.z) / (rz * rz)).normalize();
    n.fromBufferAttribute(N, i).multiplyScalar(0.45).addScaledVector(d, 0.37).add(new THREE.Vector3(0, 0.18, 0)).normalize();
    N.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
};

// ---------------- lobed broadleaf (and pine pads, poplar, acacia, dead, sapling, willow crown) ----------------
type Clump = { p: THREE.Vector3; R: number; pal: Pal; shift: number; detail: number; core?: V3 };
const lobed = (X: Ctx) => {
  const { sp, r, lod, h, parts, season } = X, E = sp.env;
  const bare = sp.dead || (sp.pal[season] === null);
  const palettes = (sp.pal[season] ?? sp.pal.summer ?? [["#2f5a2a", "#4f8a36", "#9cc458"]]) as Pal[];
  // ---- envelope ----
  const leanA = r() * Math.PI * 2, leanK = R2(r, 0.3, 1) * (sp.env.shiftK ?? 0.08) * h;
  const cx = Math.cos(leanA) * leanK, cz = Math.sin(leanA) * leanK;
  const cy = E.cy * h * R2(r, 0.94, 1.06), rx = E.rx * h * R2(r, 0.85, 1.15), rz = E.rx * h * R2(r, 0.85, 1.15), ry = E.ry * h * R2(r, 0.88, 1.12);
  const centre = V(cx, cy, cz), lump = E.lump ?? 0.25, nOff = r() * 100;
  const envR = (d: THREE.Vector3) => {
    let y = d.y * ry; if (E.flatTop && d.y > 0) y *= 1 - E.flatTop * d.y;
    return Math.hypot(d.x * rx, y, d.z * rz) * (1 + lump * (noise3(d.x * 1.6 + nOff, d.y * 1.6, d.z * 1.6, 7) - 0.5) * 2);
  };
  // ---- clump targets ----
  const N0 = Math.round(R2(r, sp.clumps[0], sp.clumps[1]) * (sp.core === false || bare ? 1 : 0.7)), N = lod === 0 ? N0 : lod === 1 ? Math.max(4, Math.round(N0 * 0.55)) : Math.max(3, Math.round(N0 * 0.28));
  const Rk = Math.pow(N0 / N, 0.5), clumps: Clump[] = [], ga = Math.PI * (3 - Math.sqrt(5)), ph = r() * 6.28;
  const open = E.open ?? 0.5;
  for (let i = 0; i < N * 3 && clumps.length < N; i++) {
    const k = (i % N + 0.5) / N, y = 1 - 2 * k, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * ga + ph;
    const d = V(Math.cos(a) * rr + (r() - 0.5) * 0.3, y + (r() - 0.5) * 0.25, Math.sin(a) * rr + (r() - 0.5) * 0.3).normalize();
    if (d.y < -open) continue;
    const R = sp.clumpR * h * Rk * R2(r, 0.85, 1.25) * 1.15;
    const e = envR(d), dist = Math.max(0, e - R * 1.0);
    clumps.push({ p: centre.clone().addScaledVector(V(d.x, d.y * (E.flatTop && d.y > 0 ? 1 - E.flatTop * d.y : 1), d.z), dist), R, pal: palettes[Math.floor(r() * palettes.length)], shift: (r() - 0.5) * 0.18, detail: 2 });
  }
  // inner fill clump(s): no see-through holes in the crown core, hides the leader top
  // crown core: ONE big bumpy mass filling ~80 % of the envelope, so the outer clumps read as lobes of a single
  // crown (illustrated clumping) instead of separate balloons. Pad-style species (pines) skip it.
  if (sp.core !== false && !bare) clumps.push({ p: centre.clone().add(V(0, -ry * 0.05, 0)), R: 1, pal: palettes[0], shift: -0.04, detail: 9, core: [rx * 0.82, ry * 0.8, rz * 0.82] });
  const nIn = sp.core !== false && !bare ? 0 : lod === 2 ? 1 : 3;
  for (let i = 0; i < nIn; i++) clumps.push({ p: centre.clone().add(V((r() - 0.5) * rx * 0.4, ry * (i === 1 ? 0.3 : i === 2 ? -0.25 : 0), (r() - 0.5) * rz * 0.4)), R: Math.min(Math.min(rx, rz), ry * 1.3) * 0.72, pal: palettes[0], shift: -0.08, detail: 1 });
  // autumn thinning
  if (season === "autumn" && sp.autumnDrop && !bare) for (let i = clumps.length - 1; i >= 0; i--) if (r() < sp.autumnDrop && clumps.length > 4) clumps.splice(i, 1);
  // ---- trunk ----
  const rb = sp.trunkR * h * R2(r, 0.9, 1.1), wig = sp.wiggle ?? 0.15, nRoots = sp.roots ?? 5, rootPh = r() * 6.28, flare = sp.flare ?? 0.5;
  const forkN = sp.fork ? Math.round(R2(r, sp.fork[0], sp.fork[1])) : 0;
  const topY = forkN ? sp.clear * h * R2(r, 0.9, 1.1) : cy - ry * 0.1;
  const tl = V(cx * 0.9 + Math.cos(leanA) * (sp.lean ?? 0.04) * topY, topY, cz * 0.9 + Math.sin(leanA) * (sp.lean ?? 0.04) * topY);
  const tPts: THREE.Vector3[] = [];
  const nt = 5;
  for (let i = 0; i <= nt; i++) {
    const t = i / nt, b = Math.sin(t * Math.PI) * wig * rb * 4;
    tPts.push(V(tl.x * Math.pow(t, 1.4) + (r() - 0.5) * b, i === 0 ? -0.04 : tl.y * t, tl.z * Math.pow(t, 1.4) + (r() - 0.5) * b));
  }
  const trunkCurve = new THREE.CatmullRomCurve3(tPts, false, "centripetal");
  const topR = forkN ? 0.72 : 0.38;
  const rTrunk = (t: number) => rb * L(1, topR, t);
  const tSeg = lod === 0 ? 14 : lod === 1 ? 10 : 6;
  const trunkG = otube(tPts, (t, a, p) => {
    const y = Math.max(0, p.y), fl = 1 + flare * Math.exp(-y / (rb * 2.2));
    const root = 1 + flare * 0.9 * Math.pow(Math.max(0, Math.cos(nRoots * (a - rootPh) / 2) ** 2), 3) * Math.exp(-y / (rb * 1.6));
    return rTrunk(t) * fl * root * (1 + 0.04 * (noise3(Math.cos(a) * 2, p.y * 1.5, Math.sin(a) * 2, 3) - 0.5));
  }, tSeg, lod === 2 ? 4 : Math.max(6, Math.ceil(topY / 0.3)), rb * 1.2);
  // keep the root ring on the ground (y >= -0.04)
  const TP = trunkG.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < TP.count; i++) if (TP.getY(i) < -0.04) TP.setY(i, -0.04);
  const barkGs: THREE.BufferGeometry[] = [trunkG];
  const limbSeg = lod === 0 ? 7 : lod === 1 ? 5 : 4, twigSeg = lod === 0 ? 4 : 3;
  const limb = (pts: THREE.Vector3[], r0: number, r1: number, seg: number) => {
    const Lc = pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : 0), 0);
    barkGs.push(otube(pts, (t) => L(r0, r1, t) * (1 + 0.35 * Math.exp(-t * 10)), seg, Math.max(3, Math.min(lod === 2 ? 3 : 12, Math.ceil(Lc / 0.35))), Math.max(0.03, r0)));
    return new THREE.CatmullRomCurve3(pts, false, "centripetal");
  };
  const bend = (O: THREE.Vector3, T: THREE.Vector3, sag: number, rise: number, w: number) => {
    const D = T.clone().sub(O), l = D.length(), side = V(-D.z, 0, D.x).normalize().multiplyScalar((r() - 0.5) * w * l);
    return [O, O.clone().addScaledVector(D, 0.33).addScaledVector(UP, -sag * l).add(side), O.clone().addScaledVector(D, 0.68).addScaledVector(UP, rise * l).addScaledVector(side, 0.5), T];
  };
  // ---- leaders (fork) or primaries off the trunk; secondaries to every clump ----
  const K = Math.max(1, forkN || Math.round(R2(r, sp.primaries[0], sp.primaries[1]))), sph = r() * 6.28;
  const sectors: Clump[][] = Array.from({ length: K }, () => []), central: Clump[] = [];
  for (const c of clumps) {
    const dx = c.p.x - cx, dz = c.p.z - cz;
    if (!forkN && Math.hypot(dx, dz) < Math.min(rx, rz) * 0.28) { central.push(c); continue; }
    const a = ((Math.atan2(dz, dx) - sph) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2);
    sectors[Math.floor((a / (Math.PI * 2)) * K) % K].push(c);
  }
  const limbK = sp.limbK ?? 0.6, sag = sp.sag ?? 0.06, rise = sp.rise ?? 0.08;
  const ends: { p: THREE.Vector3; c: Clump }[] = [];
  sectors.forEach((cl, si) => {
    if (!cl.length) return;
    const cen = cl.reduce((s, c) => s.add(c.p), V()).divideScalar(cl.length);
    let O: THREE.Vector3, r0: number;
    if (forkN) { O = trunkCurve.getPointAt(0.97); r0 = rTrunk(1) * 0.78; }
    else {
      const t = L(sp.clear * h / Math.max(topY, 0.01), 0.92, Math.pow(r(), 0.8) * 0.85 + (si % 2) * 0.1);
      O = trunkCurve.getPointAt(Math.min(0.95, t)); r0 = rTrunk(t) * limbK;
    }
    // primary ends a little short of the sector centroid (inside foliage)
    const T = O.clone().lerp(cen, 0.86);
    const pc = limb(bend(O, T, sag, rise, wig), Math.max(0.025, r0), Math.max(0.012, r0 * 0.38), limbSeg);
    for (const c of cl) {
      if (lod === 2 && !bare) { ends.push({ p: T, c }); continue; }
      const ts = R2(r, 0.45, 0.85), S = pc.getPointAt(ts), rs = Math.max(0.012, L(r0, r0 * 0.38, ts) * 0.6);
      const E2 = c.p.clone().lerp(S, bare ? 0.15 : 0.3);
      if (S.distanceTo(E2) > 0.15) limb(bend(S, E2, sag * 0.5, rise, wig * 1.2), rs, Math.max(0.008, rs * 0.35), Math.max(4, limbSeg - 2));
      ends.push({ p: E2, c });
    }
  });
  for (const c of central) { const S = trunkCurve.getPointAt(0.98); ends.push({ p: S, c }); if (bare) limb(bend(S, c.p, 0, rise, wig), rTrunk(1) * 0.7, 0.012, limbSeg); }
  // pine stubs on the clear trunk
  for (let i = 0; i < (lod === 2 ? 0 : sp.stubs ?? 0); i++) {
    const t = R2(r, 0.25, 0.85) * (sp.clear * h / topY), O = trunkCurve.getPointAt(Math.min(0.9, t)), a = r() * 6.28, l = R2(r, 0.25, 0.6);
    limb([O, O.clone().add(V(Math.cos(a) * l * 0.5, -l * 0.05, Math.sin(a) * l * 0.5)), O.clone().add(V(Math.cos(a) * l, l * 0.1, Math.sin(a) * l))], rTrunk(t) * 0.25, 0.012, 4);
  }
  // ---- bare: twigs grown into the summer clump volumes ----
  if (bare) {
    const nt2 = lod === 0 ? 6 : lod === 1 ? 3 : 0, tw0 = Math.max(0.01, h * 0.0022);
    for (const e of ends) for (let k = 0; k < nt2; k++) {
      const out = e.c.p.clone().sub(centre).normalize().add(rv(r).multiplyScalar(0.8)).add(V(0, 0.35, 0)).normalize();
      const l = e.c.R * R2(r, 0.7, 1.3), A = e.p, Bp = A.clone().addScaledVector(out, l * 0.5).add(rv(r).multiplyScalar(l * 0.12)), Cp = A.clone().addScaledVector(out, l).add(rv(r).multiplyScalar(l * 0.2));
      const cv = limb([A, Bp, Cp], tw0 * 1.6, tw0 * 0.4, twigSeg);
      if (lod === 0 && k % 2 === 0) { const S = cv.getPointAt(0.55), d2 = out.clone().add(rv(r)).normalize(); limb([S, S.clone().addScaledVector(d2, l * 0.25), S.clone().addScaledVector(d2, l * 0.45).add(V(0, l * 0.08, 0))], tw0 * 0.8, tw0 * 0.3, 3); }
    }
  }
  const mossDir = V(Math.cos(rootPh), 0, Math.sin(rootPh));
  for (const g of barkGs) X.parts.add(X.bark, paintBark(g, sp, h, mossDir));
  // ---- foliage ----
  if (!bare) {
    const crownBot = cy - ry, crownH = 2 * ry, nSeed = X.seed % 997;
    // the biggest / highest clumps carry the silhouette: detail 3 at hero LOD
    const order = clumps.map((c, i) => ({ i, s: c.p.y + c.R * 2 })).sort((a, b) => b.s - a.s);
    const nHi = lod === 0 ? Math.min(clumps.length, Math.round(10 * (sp.squash?.[1] ?? 1) + 2)) : 0;
    order.slice(0, nHi).forEach((o) => { if (clumps[o.i].detail !== 1) clumps[o.i].detail = 3; });
    for (const c of clumps) {
      // three's icosahedron detail is linear: tris = 20 (d+1)^2 -> 6: 980, 4: 500, 3: 320, 1: 80
      const det = c.core ? (lod === 0 ? 11 : lod === 1 ? 6 : 3) : lod === 2 ? 1 : c.detail === 1 ? (lod === 0 ? 3 : 2) : lod === 1 ? 3 : c.detail === 3 ? 6 : 4;
      const g = c.core ? clumpGeo(1, det, r, { bumps: lod === 2 ? 12 : 44, bumpH: [0.06, 0.14], bumpS: [0.18, 0.36], leafy: 0.05, squash: c.core, up: 0.25, flatBottom: 0.45 })
        : clumpGeo(c.R, det, r, { bumps: Math.round((sp.bumps ?? 11) * 1.5), bumpH: sp.bumpH, bumpS: [0.32, 0.6], squash: sp.squash, up: 0.4, leafy: 0.05 });
      g.translate(c.p.x, c.p.y, c.p.z);
      const P = pal(c.pal), jc = r(), bl = sp.blossom && sp.blossom.season === season ? sp.blossom : null, blC = bl ? C(bl.col) : null;
      paint(g, (p, n) => {
        const hk = (p.y - crownBot) / crownH, out = n.dot(p.clone().sub(centre).normalize());
        const nz = fbm3(p.x * 1.4 + nSeed, p.y * 1.4, p.z * 1.4, 3);
        const dab = noise3(p.x * 4.5 + nSeed, p.y * 4.5, p.z * 4.5, 5); // small painted dabs (leaf-cluster texture)
        let t = 0.42 + 0.2 * n.y + 0.22 * (hk - 0.5) + 0.14 * out + 0.38 * (nz - 0.5) + 0.3 * (dab - 0.5) + c.shift;
        let col = ramp(P, Math.max(0, Math.min(1, t)));
        col = col.offsetHSL((jc - 0.5) * 0.03, 0, 0);
        if (blC && bl) { const k = sm(0.48 - bl.k * 0.3, 0.6 - bl.k * 0.3, fbm3(p.x * 3.1, p.y * 3.1 + 9, p.z * 3.1, 2) + 0.12 * out); col = mixC(col, blC.clone().multiplyScalar(0.85 + 0.25 * Math.max(0, n.y)), k); }
        if (sp.snow && season === "winter") col = mixC(col, SNOW, sm(0.45, 0.8, n.y) * sm(0.35, 0.6, nz + 0.2));
        // shade side stays green: cool, darker blue-green instead of grey
        if (n.y < 0.1) col = col.offsetHSL(0.025 * Math.min(1, 0.1 - n.y), 0.08, 0);
        return leafVC(col);
      });
      // crown-scale normals: blend each vertex normal toward the crown radial direction and +y, so the two-tone
      // terminator sits low on the CROWN (most of every lobe lit from the side) and inter-lobe ink creases soften
      crownNormals(g, centre, rx, ry, rz);
      X.parts.add(X.leaf, g);
    }
    // fruit
    if (sp.fruit && sp.fruit.seasons.includes(season) && lod < 2) {
      const fm = tintMat(sp.fruit.col, "paint", X.ampL), n = Math.round(sp.fruit.n * (lod === 0 ? 1 : 0.5));
      for (let i = 0; i < n; i++) {
        const c = clumps[Math.floor(r() * clumps.length)], d = rv(r); if (d.y < -0.4) d.y *= -0.5; d.normalize();
        const g = ball(sp.fruit.r * R2(r, 0.85, 1.15), lod === 0 ? 1 : 0); g.translate(c.p.x + d.x * c.R * 0.9, c.p.y + d.y * c.R * 0.85, c.p.z + d.z * c.R * 0.9);
        const j = R2(r, 0.85, 1.12); X.parts.add(fm, paint(g, (_p, nn) => [j * (0.8 + 0.25 * nn.y), j * (0.85 + 0.2 * nn.y), j * 0.9]));
      }
    }
  }
  return { centre, rx, ry, rz, cy, clumps, trunkTop: trunkCurve.getPointAt(1) };
};

// ---------------- conifer (spruce / fir): drooping scalloped tiers ----------------
const conifer = (X: Ctx) => {
  const { sp, r, lod, h, season } = X, cf = sp.conifer!;
  const P = pal((sp.pal[season] ?? sp.pal.summer!)![0]);
  const y0 = cf.base * h * R2(r, 0.8, 1.2), Rb = cf.rb * h * R2(r, 0.88, 1.12), nT0 = Math.round(R2(r, cf.tiers[0], cf.tiers[1]));
  const nT = lod === 0 ? nT0 : lod === 1 ? Math.max(5, Math.round(nT0 * 0.7)) : 4;
  const rb = sp.trunkR * h, leanA = r() * 6.28, lean = (sp.lean ?? 0.02) * R2(r, 0, 1);
  const axis = (y: number) => V(Math.cos(leanA) * lean * y * y / h, y, Math.sin(leanA) * lean * y * y / h);
  // trunk
  const tg = otube([axis(-0.04), axis(h * 0.3), axis(h * 0.65), axis(h * 0.97)], (t, a, p) => rb * L(1, 0.15, t) * (1 + 0.5 * Math.exp(-Math.max(0, p.y) / (rb * 2))) * (1 + 0.5 * Math.pow(Math.max(0, Math.cos(2.5 * a)), 6) * Math.exp(-Math.max(0, p.y) / (rb * 1.5))), lod === 2 ? 5 : 9, 6, rb);
  const TP = tg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < TP.count; i++) if (TP.getY(i) < -0.04) TP.setY(i, -0.04);
  X.parts.add(X.bark, paintBark(tg, sp, h, V(1, 0, 0)));
  const S = lod === 0 ? 30 : lod === 1 ? 18 : 10, m = lod === 0 ? 4 : lod === 1 ? 3 : 2, nOff = r() * 100;
  const tierH = ((h - y0) / nT) * 1.7;
  for (let i = 0; i < nT; i++) {
    const t = (i + R2(r, -0.15, 0.15)) / nT, yb = y0 + (h - y0) * Math.pow(Math.max(0, t), 0.95) * 0.92;
    const R = Rb * Math.pow(1 - t, 0.92) * R2(r, 0.88, 1.1) + 0.12, nSp = Math.round(R2(r, cf.spikes[0], cf.spikes[1]) * (0.6 + 0.4 * (1 - t))), sph = r() * 6.28;
    const th = tierH * (0.8 + 0.4 * (1 - t)), droop = cf.droop * th, ax = axis(yb), skew = V((r() - 0.5) * 0.12 * R, 0, (r() - 0.5) * 0.12 * R);
    const pos: number[] = [], idx: number[] = [], cols: number[] = [];
    const edge = (a: number) => 0.78 + 0.22 * Math.pow(Math.abs(Math.cos((nSp * (a + sph)) / 2)), 0.6) + 0.1 * (noise3(Math.cos(a) * 1.5 + nOff, i * 0.7, Math.sin(a) * 1.5, 5) - 0.5);
    // rows: 0..m top surface (apex -> rim), then m+1..2m underside (rim -> under apex)
    const rows = 2 * m + 1;
    for (let j = 0; j < rows; j++) for (let k = 0; k < S; k++) {
      const a = (k / S) * Math.PI * 2, e = edge(a), spike = (e - 0.78) / 0.32;
      let rr: number, y: number, top = j <= m;
      if (top) { const u = j / m; rr = R * e * u; y = yb + th * 0.55 * (1 - Math.pow(u, 0.8)) - droop * spike * u * u; }
      else { const u = 1 - (j - m) / m; rr = R * e * u * 0.92; y = yb - droop * spike * u * u - th * 0.12 * u + th * 0.2 * (1 - u); }
      const wob = 1 + 0.08 * (noise3(Math.cos(a) * 3 + nOff, y * 2, Math.sin(a) * 3, 9) - 0.5) * 2;
      pos.push(ax.x + skew.x * (rr / R) + Math.cos(a) * rr * wob, y, ax.z + skew.z * (rr / R) + Math.sin(a) * rr * wob);
      const u = top ? j / m : 1 - (j - m) / m, hk = t;
      let tt = top ? 0.3 + 0.45 * u + 0.15 * hk : 0.08 + 0.1 * u;
      tt += 0.3 * (noise3(Math.cos(a) * 4 + nOff, y * 3, Math.sin(a) * 4, 2) - 0.5) + (spike - 0.5) * 0.15 * u;
      let c = ramp(P, Math.max(0, Math.min(1, tt)));
      if (season === "winter" && sp.snow && top && u > 0.25) c = mixC(c, SNOW, sm(0.42, 0.6, noise3(Math.cos(a) * 5 + nOff, y * 4, Math.sin(a) * 5, 4) + 0.1 * u));
      const v = leafVC(c); cols.push(...v);
    }
    for (let j = 0; j < rows - 1; j++) for (let k = 0; k < S; k++) {
      const a = j * S + k, b = j * S + ((k + 1) % S), c2 = (j + 1) * S + k, d = (j + 1) * S + ((k + 1) % S);
      idx.push(a, c2, b, b, c2, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
    outward(g);
    X.parts.add(X.leaf, g);
  }
  // leader tip
  const tip = clumpGeo(0.12 + h * 0.012, lod === 2 ? 1 : 2, r, { squash: [0.7, 2.6, 0.7], bumps: 5 }); const tp = axis(h * 0.93); tip.translate(tp.x, tp.y + 0.05, tp.z);
  X.parts.add(X.leaf, paint(tip, (_p, n) => leafVC(ramp(P, 0.45 + 0.3 * n.y))));
};

// ---------------- spindle (Italian cypress): flame-lobed column ----------------
const spindle = (X: Ctx) => {
  const { sp, r, lod, h, season } = X;
  const P = pal((sp.pal[season] ?? sp.pal.summer!)![0]);
  const yb = R2(r, 0.25, 0.45), Rm = sp.env.rx * h * R2(r, 0.85, 1.15), rb = sp.trunkR * h, leanA = r() * 6.28, lean = (sp.lean ?? 0.02) * r();
  const tg = otube([V(0, -0.04, 0), V(0, yb * 0.6, 0), V(0, yb + 0.6, 0)], (_t, _a, p) => rb * (1 + 0.6 * Math.exp(-Math.max(0, p.y) / (rb * 2))), 8, 3, rb);
  const TP = tg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < TP.count; i++) if (TP.getY(i) < -0.04) TP.setY(i, -0.04);
  X.parts.add(X.bark, paintBark(tg, sp, h, V(1, 0, 0)));
  const rows = lod === 0 ? 56 : lod === 1 ? 26 : 12, S = lod === 0 ? 30 : lod === 1 ? 16 : 8, nOff = r() * 100, tw = R2(r, -1.5, 1.5), peak = R2(r, 0.25, 0.4), tipK = R2(r, 0.7, 1.1);
  const pos: number[] = [], idx: number[] = [], cols: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, y = yb + (h - yb) * u;
    const prof = u < peak ? Math.pow(Math.sin((u / peak) * Math.PI / 2), 0.55) * (0.55 + 0.45 * u / peak) : Math.pow(1 - (u - peak) / (1 - peak), tipK * 0.85);
    const ax = V(Math.cos(leanA) * lean * u * u * h * 0.1, y, Math.sin(leanA) * lean * u * u * h * 0.1);
    for (let k = 0; k < S; k++) {
      const a = (k / S) * Math.PI * 2 + tw * u, ca = Math.cos(a), sa = Math.sin(a);
      const n1 = fbm3(ca * 1.6 + nOff, y * 0.55, sa * 1.6, 3), n2 = noise3(ca * 4 + nOff, y * 1.6, sa * 4, 11);
      const n3 = Math.pow(Math.abs(Math.sin(a * 3.5 + y * 0.9 + n1 * 4)), 0.5);
      const rr = Math.max(0.02, Rm * prof * (0.7 + 0.6 * (n1 - 0.5) + 0.22 * n2 + 0.16 * n3));
      pos.push(ax.x + ca * rr, y, ax.z + sa * rr);
      const t = 0.3 + 0.5 * (n1 - 0.35) + 0.3 * (n2 - 0.5) + 0.25 * (n3 - 0.5) + 0.12 * u;
      let c = ramp(P, Math.max(0, Math.min(1, t)));
      if (season === "winter" && sp.snow) c = mixC(c, SNOW, sm(0.62, 0.8, n2 + 0.2 * n1));
      cols.push(...leafVC(c));
    }
  }
  const top = pos.length / 3; pos.push(pos[rows * S * 3] * 0, h, 0); cols.push(...leafVC(ramp(P, 0.6)));
  const bot = pos.length / 3; pos.push(0, yb - 0.05, 0); cols.push(...leafVC(ramp(P, 0.05)));
  for (let j = 0; j < rows; j++) for (let k = 0; k < S; k++) { const a = j * S + k, b = j * S + ((k + 1) % S), c2 = (j + 1) * S + k, d = (j + 1) * S + ((k + 1) % S); idx.push(a, c2, b, b, c2, d); }
  for (let k = 0; k < S; k++) { idx.push(rows * S + k, top, rows * S + ((k + 1) % S)); idx.push(k, (k + 1) % S, bot); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
  outward(g);
  X.parts.add(X.leaf, g);
};

// ---------------- weeping (willow): dome crown + curtain skirt + hanging strands ----------------
const weeping = (X: Ctx) => {
  const { sp, r, lod, h, season } = X, W = sp.weep!;
  const res = lobed(X);
  if (sp.pal[season] === null) {
    // winter willow: bare limbs plus hanging bare whips
    const tw = Math.max(0.006, h * 0.0012), n = lod === 0 ? 70 : lod === 1 ? 30 : 0;
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, rr = res.rx * R2(r, 0.45, 0.95), top = V(res.centre.x + Math.cos(a) * rr, res.cy + res.ry * R2(r, -0.1, 0.4) * (1 - rr / res.rx), res.centre.z + Math.sin(a) * rr);
      const len = (top.y - R2(r, W.hem[0], W.hem[1]) - 0.3) * R2(r, 0.6, 1.0), out = V(Math.cos(a), 0, Math.sin(a));
      X.parts.add(X.bark, paintBark(taper([[top.x, top.y, top.z], [top.x + out.x * 0.4, top.y + 0.15, top.z + out.z * 0.4], [top.x + out.x * 0.7, top.y - len * 0.5, top.z + out.z * 0.7], [top.x + out.x * 0.8, top.y - len, top.z + out.z * 0.8]], tw * 1.5, tw * 0.5, 3, 8), sp, h, V(1, 0, 0)));
    }
    return;
  }
  const P = pal((sp.pal[season] ?? sp.pal.summer!)![0]), nOff = r() * 100;
  // curtain = many narrow, tapered hanging locks in two layers (inner darker), each a curved strip that bows out a
  // little and ends in a point at a random length -> reads as a cascade of strands, not a skirt
  const Rt = Math.min(res.rx, res.rz) * 0.9, yTop = res.cy - res.ry * 0.05;
  const nLk = lod === 0 ? 84 : lod === 1 ? 48 : 20, rows = lod === 0 ? 7 : lod === 1 ? 5 : 3;
  for (let li = 0; li < nLk; li++) {
    const inner = li % 3 === 0, ac = r() * 6.28, R0 = Rt * (inner ? R2(r, 0.62, 0.8) : R2(r, 0.88, 1.08)), w = R2(r, 0.28, 0.5);
    const lockTop = yTop - (inner ? 0.2 : 0) + R2(r, -0.45, 0.15) - (R0 / Rt - 0.7) * res.ry * 0.6, hem = L(W.hem[0], W.hem[1], r()) + (r() < 0.3 ? R2(r, 0.5, 1.5) : 0);
    const tone = (r() - 0.5) * 0.25 - (inner ? 0.22 : 0), bow = R2(r, 0.1, 0.35);
    const pos: number[] = [], idx: number[] = [], cols: number[] = [];
    for (let j = 0; j <= rows; j++) for (let k = 0; k <= 2; k++) {
      const v = j / rows, u = k / 2 - 0.5, ww = w * (1 - 0.85 * Math.pow(v, 1.3)), rr = R0 + bow * Math.sin(Math.PI * v * 0.8) + 0.05 * (1 - 4 * u * u), a = ac + (u * ww) / R0;
      pos.push(res.centre.x + Math.cos(a) * rr, L(lockTop, hem, v), res.centre.z + Math.sin(a) * rr);
      const t = 0.42 + tone + 0.12 * (1 - v) - 0.12 * Math.abs(u) * 2 + 0.2 * (noise3(Math.cos(a) * 6 + nOff, v * 3, Math.sin(a) * 6, 2) - 0.5);
      cols.push(...leafVC(ramp(P, Math.max(0, Math.min(1, t)))));
    }
    for (let j = 0; j < rows; j++) for (let k = 0; k < 2; k++) { const q = j * 3 + k, b2 = q + 1, c2 = q + 3, d = c2 + 1; idx.push(q, b2, c2, b2, d, c2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
    g.computeVertexNormals();
    X.parts.add(X.card, softNormals(g, 0.25));
  }
  // loose strands in front of the curtain (hero / mid)
  const ns = lod === 0 ? Math.round(W.strands * 0.5) : 0;
  for (let i = 0; i < ns; i++) {
    const a = r() * 6.28, out = V(Math.cos(a), 0, Math.sin(a)), top = res.centre.clone().addScaledVector(out, Rt * R2(r, 0.95, 1.12)); top.y = yTop + R2(r, -0.3, 0.4);
    const len = (top.y - R2(r, W.hem[0], W.hem[1] + 0.5)) * R2(r, 0.55, 1), pts: THREE.Vector3[] = [], ws: number[] = [], cs: THREE.Color[] = [];
    const sw = R2(r, 0.12, 0.2), c0 = jit(ramp(P, R2(r, 0.35, 0.7)), r, 0.015, 0.05, 0.05);
    for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(top.clone().addScaledVector(out, 0.1 + 0.25 * u * (1 - u) + 0.08 * u).add(V(0, -len * u, 0))); ws.push(sw * (1 - 0.75 * u)); cs.push(new THREE.Color(...leafVC(mixC(c0, ramp(P, 0.85), u * 0.5)))); }
    const side = V(-out.z, 0, out.x);
    const rg = ribbon(pts, ws, side, cs);
    X.parts.add(X.card, rg);
  }
};

// ---------------- palm: curved ringed trunk + pinnate fronds ----------------
const palm = (X: Ctx) => {
  const { sp, r, lod, h, season } = X, pm = sp.palm!;
  const P = pal((sp.pal[season] ?? sp.pal.summer!)![0]), dead = pal(["#6b5130", "#9a7a46", "#c4a468"]);
  const leanA = r() * 6.28, lean = R2(r, 0.12, 0.32), dirH = V(Math.cos(leanA), 0, Math.sin(leanA));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(V(dirH.x * lean * h * Math.pow(t, 1.7), i === 0 ? -0.04 : h * t * (1 - 0.06 * lean), dirH.z * lean * h * Math.pow(t, 1.7))); }
  const rb = sp.trunkR * h, ringP = R2(r, 0.12, 0.17), rings = lod === 0;
  const tg = otube(pts, (t, a, p) => {
    const y = Math.max(0, p.y), fl = 1 + 0.7 * Math.exp(-y / 0.35), ring = rings ? 1 + 0.07 * Math.pow((y / ringP) % 1, 3) : 1;
    return rb * L(1, 0.72, t) * fl * ring * (1 + 0.5 * Math.pow(Math.max(0, Math.cos(4 * a)), 8) * Math.exp(-y / 0.18));
  }, lod === 2 ? 6 : 10, rings ? Math.ceil(h / 0.035) : lod === 1 ? 10 : 5, rb);
  const TP = tg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < TP.count; i++) if (TP.getY(i) < -0.04) TP.setY(i, -0.04);
  X.parts.add(X.bark, paint(tg, (p) => { const k = 0.7 + 0.3 * sm(0, 0.8, p.y); return [0.95 * k, 0.92 * k, 0.86 * k]; }));
  const curve = new THREE.CatmullRomCurve3(pts), T = curve.getPointAt(1), tan = curve.getTangentAt(1);
  // crownshaft boss
  const boss = clumpGeo(rb * 1.9, lod === 2 ? 1 : 2, r, { squash: [1, 1.2, 1], bumps: 6 }); boss.translate(T.x, T.y, T.z);
  X.parts.add(X.leaf, paint(boss, (_p, n) => leafVC(ramp(dead, 0.35 + 0.3 * n.y))));
  // fronds
  const nF = Math.round(R2(r, pm.fronds[0], pm.fronds[1]) * (lod === 0 ? 1 : lod === 1 ? 0.8 : 0.65)), nL = lod === 0 ? 30 : lod === 1 ? 16 : 0;
  const scale = h / 8;
  for (let f = 0; f < nF; f++) {
    const az = f * 2.399 + r() * 0.3, el = L(1.05, -0.55, f / Math.max(1, nF - 1)) + (r() - 0.5) * 0.25, isDead = f === nF - 1 && r() < 0.7;
    const Lf = R2(r, pm.frondL[0], pm.frondL[1]) * scale * (isDead ? 0.85 : 1), g = R2(r, pm.bend[0], pm.bend[1]);
    let d = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).add(tan.clone().multiplyScalar(0.25)).normalize();
    const sp2: THREE.Vector3[] = [T.clone().addScaledVector(d, rb * 0.8)]; const ups: THREE.Vector3[] = [];
    const nS = 10, ds = Lf / nS;
    for (let k = 0; k < nS; k++) { d = d.clone().add(V(0, -g * ds / Lf * (isDead ? 2.2 : 1) * 1.4, 0)).normalize(); sp2.push(sp2[k].clone().addScaledVector(d, ds)); }
    const Pc = isDead ? dead : P;
    X.parts.add(X.card, paint(otube(sp2, (t) => L(0.035, 0.008, t) * scale, 4, nS, 0.05), () => leafVC(ramp(Pc, 0.55))));
    const spine = new THREE.CatmullRomCurve3(sp2);
    if (nL === 0) { // far: a single droopy comb strip
      const rp: THREE.Vector3[] = [], ws: number[] = [];
      for (let k = 0; k <= 6; k++) { const u = k / 6; rp.push(spine.getPointAt(u).add(V(0, -0.12 * Math.sin(Math.PI * u) * scale, 0))); ws.push(0.9 * Math.sin(Math.PI * Math.pow(u, 0.7)) * scale + 0.05); }
      const t0 = spine.getTangentAt(0.5), side = V(-t0.z, 0, t0.x).normalize();
      X.parts.add(X.card, paint(ribbon(rp, ws, side), (_p, n) => leafVC(ramp(Pc, 0.45 + 0.25 * Math.abs(n.y)))));
      continue;
    }
    for (let k = 0; k < nL; k++) {
      const u = 0.1 + 0.88 * (k / (nL - 1)), at = spine.getPointAt(u), tg2 = spine.getTangentAt(u);
      const side = new THREE.Vector3().crossVectors(tg2, UP).normalize();
      const ll = (0.25 + 0.62 * Math.sin(Math.PI * Math.pow(u, 0.75))) * scale * R2(r, 0.85, 1.1);
      for (const s of [-1, 1]) {
        if (isDead && r() < 0.3) continue;
        const dir = side.clone().multiplyScalar(s).addScaledVector(tg2, 0.55).add(V(0, -R2(r, 0.45, 0.8), 0)).normalize();
        const lg = leafGeo(ll, 0.075 * scale, { segs: 3, shape: "lance", fold: 0, droop: ll * 0.25, cols: [ramp(Pc, R2(r, 0.25, 0.45)), ramp(Pc, R2(r, 0.65, 0.9))] });
        const C0 = lg.attributes.color as THREE.BufferAttribute; for (let i = 0; i < C0.count; i++) { const v = leafVC(new THREE.Color(C0.getX(i), C0.getY(i), C0.getZ(i))); C0.setXYZ(i, ...v); }
        lg.applyMatrix4(frame(at, dir, tg2.clone().cross(dir).multiplyScalar(-s).normalize().add(UP).normalize()));
        X.parts.add(X.card, softNormals(lg, 0.35));
      }
    }
  }
  // coconuts
  if (lod < 2) {
    const nN = Math.round(R2(r, pm.nuts[0], pm.nuts[1])), nm = tintMat("#7a6a3a", "paint", X.ampL);
    for (let i = 0; i < nN; i++) { const a = r() * 6.28, g = ball(0.11 * scale + 0.02, 1); g.scale(1, 1.15, 1); g.translate(T.x + Math.cos(a) * rb * 1.3, T.y - rb * R2(r, 0.6, 1.4), T.z + Math.sin(a) * rb * 1.3); const j = R2(r, 0.75, 1.15); X.parts.add(nm, paint(g, (_p, n) => [j * (0.7 + 0.3 * n.y), j * (0.85 + 0.25 * n.y) * (i % 3 === 0 ? 1.25 : 1), j * 0.8])); }
  }
};

// ---------------- entry ----------------
export const buildTree = (sp: Species, ctx: BuildCtx) => {
  const seed = ctx.seed ?? 1, r = rng(seedOf("tree", sp.id, seed)), lod = (ctx.lod ?? 1) as 0 | 1 | 2;
  const season = (ctx.season ?? (ctx.params?.season as Season | undefined) ?? sp.defaultSeason ?? "summer") as Season;
  const age = Number(ctx.params?.age ?? 1), h = L(sp.h[0], sp.h[1], r()) * Math.max(0.3, Math.min(1.6, age));
  const stiff = 1.6, ampB = ampFor(h, 0.008, stiff), ampL = ampFor(h, 0.012, stiff);
  const parts = new Parts();
  const X: Ctx = { sp, r, lod, season, h, parts, bark: barkMat(sp.bark, ampB, stiff), leaf: leafMat(ampL, false, stiff), card: leafMat(ampL, true, stiff), ampL, seed };
  if (sp.form === "conifer") conifer(X);
  else if (sp.form === "spindle") spindle(X);
  else if (sp.form === "weeping") weeping(X);
  else if (sp.form === "palm") palm(X);
  else lobed(X);
  if (sp.stake && lod < 2) { // nursery stake + tie
    const sm2 = mat("mat_wood_weathered"), a = r() * 6.28, d = sp.trunkR * h * 2.2 + 0.05;
    const s = M(new THREE.CylinderGeometry(0.022, 0.026, 1.5, 6).translate(0, 0.73, 0), sm2, [Math.cos(a) * d, 0, Math.sin(a) * d], [0.03, 0, 0.02]);
    const tie = M(new THREE.TorusGeometry(d * 0.55, 0.012, 4, 10).rotateX(Math.PI / 2), tintMat("#5a7a8a", "rubber", 0), [Math.cos(a) * d * 0.5, 1.15, Math.sin(a) * d * 0.5]);
    const g = parts.build(sp.id); g.add(s, tie);
    g.userData = { species: sp.id, h, season, lod };
    return g;
  }
  const g = parts.build(sp.id);
  g.userData = { species: sp.id, h, season, lod };
  return g;
};
