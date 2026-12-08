// Roofs: one parametric "skeleton" surface generator covers gable, hip, pyramid, mansard, gambrel, bell-cast, pagoda
// (concave + upturned corners) and truncated pent-roof skirts; plus flat-with-parapet, shed, sawtooth, cone and dome.
// Each pitched roof is a real slab: tiled top surface (library roof material, courses running along the eave), a painted
// soffit underneath (what a low camera sees), fascia/verge edges, ridge and hip caps, gutters + downpipes, rafter tails,
// eave brackets, barge boards and finials. Frame: wall-top rectangle centred on the origin, half sizes hx (x) and hz (z).
import * as THREE from "three";
import { M, lathe } from "../../core/geom";
import { type MatRef, type Lod, type Rng, type P2, type V3, R, cb, cbb, beam, rod, slab, jit } from "../kit";
import { windowUnit, windowState } from "./openings";

export type RoofKind = "gable" | "hip" | "pyramid" | "mansard" | "gambrel" | "flat" | "shed" | "sawtooth" | "pagoda" | "skirt" | "none";
export type RoofSpec = {
  kind: RoofKind; pitch: number; overhang: number; gableOverhang?: number; thick?: number;
  mat: MatRef; soffit?: MatRef; fascia?: MatRef;
  along?: "x" | "z";                    // ridge direction (default: the longer side)
  curve?: number;                       // pagoda: concavity exponent (1 = straight)
  upturn?: number;                      // pagoda: corner lift (m)
  sag?: number;                         // old roofs: ridge sag (m)
  lower?: { pitch: number; rise: number }; // gambrel / mansard / bell-cast lower slope
  ridge?: "box" | "round" | "thatch" | "none"; ridgeMat?: MatRef;
  gutters?: boolean; gutterMat?: MatRef;
  rafterTails?: boolean; brackets?: MatRef | null; bargeboard?: MatRef | null; finial?: MatRef | null;
  parapet?: { h: number; coping: MatRef };
  teeth?: number; glazing?: MatRef;     // sawtooth
  depth?: number;                       // skirt: how far the pent roof reaches in (m)
};
export type RoofOut = {
  group: THREE.Group;
  /** top-surface height over the footprint (for chimneys, dormers) */
  heightAt: (x: number, z: number) => number;
  /** wall top profile under the roof for the wall on `side` ("+x" | "-x" | "+z" | "-z") at world coordinate s along it, or null = flat at eave */
  wallTop: (side: string, s: number) => number | null;
  /** breakpoints (world coordinate along the wall) to sample wallTop */
  wallBreaks: (side: string) => number[];
  ridgeY: number;
};

const deg = Math.PI / 180;
type Prof = { g: (d: number) => number; breaks: number[]; curved: boolean };
const profile = (s: RoofSpec, B: number, o: number): Prof => {
  const p = Math.tan(s.pitch * deg);
  if (s.lower) {
    const pl = Math.tan(s.lower.pitch * deg), db = Math.min(B * 0.9, s.lower.rise / pl);
    return { g: (d) => (d < db ? d * pl : db * pl + (d - db) * p), breaks: [-o, Math.max(-o + 0.01, Math.min(0, db)), db, B].filter((v, i, a) => i === 0 || v > a[i - 1] + 1e-3), curved: false };
  }
  if (s.curve && s.curve !== 1) {
    const H = (B + o) * p, k = s.curve;
    return { g: (d) => H * Math.pow(Math.max(0, (d + o) / (B + o)), k), breaks: [-o, B], curved: true };
  }
  return { g: (d) => d * p, breaks: [-o, B], curved: false };
};

/** one roof side: param surface in a frame where the side faces +z and its wall plane is at z = W */
const side = (o: { ext: (d: number) => number; W: number; d0: number; d1: number; y: (d: number, u: number, v: number) => number; prof: Prof; nu: number; verge: boolean; thick: number; rot: number },
  mats: { top: THREE.Material; bot: THREE.Material; edge: THREE.Material }) => {
  const g = new THREE.Group();
  const segs: [number, number][] = [];
  const br = o.prof.breaks.filter((b) => b > o.d0 - 1e-6 && b < o.d1 + 1e-6);
  const pts = [o.d0, ...br.filter((b) => b > o.d0 + 1e-3 && b < o.d1 - 1e-3), o.d1];
  for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
  let vacc = 0;
  for (const [a, b] of segs) {
    const nv = o.prof.curved ? Math.max(2, Math.ceil((b - a) / 0.35)) : 1, nu = o.nu;
    const T: number[] = [], Bt: number[] = [], uvT: number[] = [], uvB: number[] = [];
    const vacc0 = vacc; let vprev: number[] = [];
    for (let j = 0; j <= nv; j++) {
      const d = a + ((b - a) * j) / nv, v = (d - o.d0) / Math.max(1e-6, o.d1 - o.d0), e = o.ext(d);
      const row: number[] = [];
      for (let i = 0; i <= nu; i++) {
        const u = -1 + (2 * i) / nu, x = u * e, z = o.W - d, y = o.y(d, u, v);
        T.push(x, y, z); Bt.push(x, y - o.thick, z);
        row.push(y);
        // arc-length v along the slope (per column)
        const prevY = j ? vprev[i] : y, dv = j ? Math.hypot((b - a) / nv, y - prevY) : 0;
        const vv = (j ? uvT[(uvT.length / 2 - (nu + 1)) * 2 + 1] : vacc0) + dv;
        uvT.push(x, vv); uvB.push(x, z);
      }
      vprev = row;
    }
    vacc = uvT[uvT.length - 1];
    const idx: number[] = [], idxB: number[] = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const A = j * (nu + 1) + i, Bq = A + 1, C = A + nu + 2, D = A + nu + 1;
      idx.push(A, Bq, C, A, C, D); idxB.push(A, C, Bq, A, D, C);
    }
    const gt = new THREE.BufferGeometry(); gt.setAttribute("position", new THREE.Float32BufferAttribute(T, 3)); gt.setAttribute("uv", new THREE.Float32BufferAttribute(uvT, 2)); gt.setIndex(idx); gt.computeVertexNormals();
    const gb = new THREE.BufferGeometry(); gb.setAttribute("position", new THREE.Float32BufferAttribute(Bt, 3)); gb.setAttribute("uv", new THREE.Float32BufferAttribute(uvB, 2)); gb.setIndex(idxB); gb.computeVertexNormals();
    g.add(M(gt, mats.top), M(gb, mats.bot));
    // edges: eave (first segment, row 0) and verges (u = -1 / +1)
    const E: number[] = [], uvE: number[] = [], eI: number[] = [];
    const quad = (p: number[], q: number[], uvs: number[]) => { const n = E.length / 3; E.push(...p, ...q); uvE.push(...uvs); eI.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    if (a === o.d0) for (let i = 0; i < nu; i++) {
      const t0 = T.slice(i * 3, i * 3 + 3), t1 = T.slice(i * 3 + 3, i * 3 + 6), b0 = Bt.slice(i * 3, i * 3 + 3), b1 = Bt.slice(i * 3 + 3, i * 3 + 6);
      quad([...b0, ...b1], [...t1, ...t0], [b0[0], 0, b1[0], 0, t1[0], o.thick, t0[0], o.thick]);
    }
    if (o.verge) for (const i of [0, nu]) for (let j = 0; j < nv; j++) {
      const k0 = (j * (nu + 1) + i) * 3, k1 = ((j + 1) * (nu + 1) + i) * 3;
      const b0 = Bt.slice(k0, k0 + 3), b1 = Bt.slice(k1, k1 + 3), t0 = T.slice(k0, k0 + 3), t1 = T.slice(k1, k1 + 3);
      if (i === nu) quad([...b0, ...b1], [...t1, ...t0], [b0[2], 0, b1[2], 0, t1[2], o.thick, t0[2], o.thick]);
      else quad([...b1, ...b0], [...t0, ...t1], [b1[2], 0, b0[2], 0, t0[2], o.thick, t1[2], o.thick]);
    }
    if (E.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(E, 3)); ge.setAttribute("uv", new THREE.Float32BufferAttribute(uvE, 2)); ge.setIndex(eI); ge.computeVertexNormals(); g.add(M(ge, mats.edge)); }
  }
  g.rotation.y = o.rot;
  return g;
};

/** main roof builder */
export const buildRoof = (s: RoofSpec, hx: number, hz: number, eaveY: number, lod: Lod, r: Rng, wallT = 0.3): RoofOut => {
  const g = new THREE.Group();
  const along = s.along ?? (hx >= hz ? "x" : "z"), A = along === "x" ? hx : hz, B = along === "x" ? hz : hx;
  const o = s.overhang, og = s.gableOverhang ?? o, th = s.thick ?? 0.16;
  const mats = { top: R(s.mat), bot: R(s.soffit ?? "#e6dcc4:paint"), edge: R(s.fascia ?? s.soffit ?? "#e6dcc4:paint") };
  const frame = new THREE.Group(); if (along === "z") frame.rotation.y = Math.PI / 2; g.add(frame);
  // world <-> roof frame: along x: (X, Z) = (x, z); along z: rotation +90deg about y maps frame (X, Z) -> world (Z, -X)
  const toFrame = (x: number, z: number): [number, number] => (along === "x" ? [x, z] : [-z, x]);
  const kind = s.kind;
  let heightAt: (X: number, Z: number) => number = () => eaveY;
  let topFn: ((side: string, sCoord: number) => number | null) = () => null;
  let breaks: (side: string) => number[] = () => [];
  let ridgeY = eaveY;
  const nuOf = (curvedU: boolean) => (curvedU ? (lod === 2 ? 6 : 12) : 1);

  if (kind === "gable" || kind === "gambrel" || kind === "hip" || kind === "pyramid" || kind === "mansard" || kind === "pagoda" || kind === "skirt") {
    const hip = kind !== "gable" && kind !== "gambrel";
    const pyramid = kind === "pyramid" || (hip && Math.abs(A - B) < 1e-3);
    const P = profile(s, B, o), g0 = P.g(0);
    const sag = s.sag ?? 0, up = s.upturn ?? 0, d1 = kind === "skirt" ? Math.min(B, s.depth ?? 0.4) : B;
    const yOf = (d: number, u: number, v: number) => eaveY + th + P.g(d) - g0 - sag * Math.sin(Math.PI * (u + 1) / 2) * Math.max(0, v) * (hip ? 0 : 1) + up * Math.pow(Math.abs(u), 4) * Math.pow(Math.max(0, 1 - v), 2.2);
    const curvedU = sag > 0 || up > 0;
    const longExt = (d: number) => (hip ? A - d : A + og), endExt = (d: number) => B - d;
    for (const sg of [1, -1]) {
      frame.add(side({ ext: longExt, W: B, d0: -o, d1, y: yOf, prof: P, nu: nuOf(curvedU), verge: !hip, thick: th, rot: sg > 0 ? 0 : Math.PI }, mats));
      if (hip) frame.add(side({ ext: endExt, W: A, d0: -o, d1: Math.min(d1, B), y: yOf, prof: P, nu: nuOf(curvedU), verge: false, thick: th, rot: sg > 0 ? Math.PI / 2 : -Math.PI / 2 }, mats));
    }
    ridgeY = eaveY + th + P.g(d1) - g0;
    heightAt = (x, z) => { const [X, Z] = toFrame(x, z), d = hip ? Math.min(A - Math.abs(X), B - Math.abs(Z)) : B - Math.abs(Z); return eaveY + th + P.g(Math.min(d1, Math.max(-o, d))) - g0; };
    // gable walls (ends of the ridge) get the bottom-surface profile
    const endSides = ["+x", "-x"]; // roof-frame sides
    if (!hip) {
      topFn = (sd, c) => (endSides.includes(sd) ? eaveY + P.g(B - Math.abs(c)) - g0 : null);
      breaks = (sd) => (endSides.includes(sd) ? [-B, ...P.breaks.filter((b) => b > 0 && b < B).flatMap((b) => [-(B - b), B - b]), 0, B].sort((a, b) => a - b) : []);
      if (P.curved) breaks = (sd) => (endSides.includes(sd) ? Array.from({ length: 17 }, (_, i) => -B + (2 * B * i) / 16) : []);
    }
    // ---- ridge + hip caps ----
    const rm = s.ridgeMat ?? s.mat, rk = s.ridge ?? "box";
    if (rk !== "none" && kind !== "skirt") {
      const capR = rk === "thatch" ? 0.22 : rk === "round" ? 0.1 : 0.09;
      const ridgePts: V3[] = [];
      const rx = hip ? A - B : A + og, n = curvedU ? 10 : 1;
      if (rx > 0.01) for (let i = 0; i <= n; i++) { const u = -1 + (2 * i) / n; ridgePts.push([u * rx, yOf(B, u, 1) + capR * 0.35, 0]); }
      if (ridgePts.length > 1) {
        if (rk === "box" && !curvedU) frame.add(beam(ridgePts[0], ridgePts[ridgePts.length - 1], 0.2, 0.14, rm));
        else for (let i = 0; i < ridgePts.length - 1; i++) { const c = rod(ridgePts[i], ridgePts[i + 1], capR, rm, rk === "thatch" ? 8 : 7); if (rk === "thatch") c.scale.set(1, 1, 1); frame.add(c); }
        if (rk === "thatch") for (const p of [ridgePts[0], ridgePts[ridgePts.length - 1]]) { const k = new THREE.Mesh(new THREE.SphereGeometry(capR * 1.02, 8, 6), R(rm)); k.position.set(...p); k.castShadow = true; frame.add(k); }
      }
      if (hip) {
        const hn = P.curved || up > 0 ? 8 : 1;
        for (const sx of [1, -1]) for (const sz of [1, -1]) {
          const hp: V3[] = [];
          for (let i = 0; i <= hn; i++) { const d = -o + ((d1 + o) * i) / hn, v = (d + o) / (B + o); hp.push([sx * (A - d), yOf(d, 1, v) + capR * 0.3, sz * (B - d)]); }
          for (let i = 0; i < hp.length - 1; i++) frame.add(rk === "box" && hn === 1 ? beam(hp[i], hp[i + 1], 0.16, 0.12, rm) : rod(hp[i], hp[i + 1], capR * 0.9, rm, 6));
          if (up > 0 && lod < 2) { const e = hp[0]; const orn = M(lathe([[0, 0], [0.09, 0.05], [0.05, 0.22], [0.11, 0.32], [0, 0.42]], 8), R(rm)); orn.position.set(e[0], e[1] - 0.05, e[2]); frame.add(orn); }
        }
        if (pyramid && s.finial !== null) { const f = M(lathe([[0, 0], [0.12, 0], [0.1, 0.1], [0.04, 0.2], [0.07, 0.35], [0.02, 0.5], [0.0, 0.9]], 10), R(s.finial ?? "#3a3a3c:metal")); f.position.set(0, ridgeY - 0.05, 0); frame.add(f); }
      }
    }
    // ---- thatch: rounded, bulging eave and verge lips ----
    if (rk === "thatch" && !hip && lod < 2) for (const sg of [1, -1]) {
      const n = curvedU ? 10 : 1, lip: V3[] = [];
      for (let i = 0; i <= n; i++) { const u = -1 + (2 * i) / n; lip.push([u * (A + og), yOf(-o, u, 0) - th * 0.5, sg * (B + o - th * 0.15)]); }
      for (let i = 0; i < n; i++) frame.add(rod(lip[i], lip[i + 1], th * 0.62, s.mat, 9));
      for (const sx of [-1, 1]) { const vp: V3[] = []; for (let k = 0; k <= 6; k++) { const d = -o + ((B + o) * k) / 6; vp.push([sx * (A + og - th * 0.15), yOf(d, sx, (d + o) / (B + o)) - th * 0.5, sg * (B - d)]); } for (let k = 0; k < 6; k++) frame.add(rod(vp[k], vp[k + 1], th * 0.55, s.mat, 8)); }
    }
    // ---- gutters + downpipes ----
    const gm = s.gutterMat ?? "#6c6f70:metal";
    if (s.gutters && lod < 2 && up === 0) {
      const ye = yOf(-o, 0, 0) - th * 0.55;
      const runs: [number, number][] = hip ? [[A + o, B], [B + o, A]] : [[A + og, B]];
      runs.forEach(([ext, W], k) => {
        for (const sg of [1, -1]) {
          const gg = new THREE.Group();
          gg.add(rod([-ext, ye, W + o + 0.03], [ext, ye, W + o + 0.03], 0.065, gm, 8));
          if (k === 0) for (const sx of [-1, 1]) {
            const x = sx * (hip ? A - 0.25 : A - 0.25);
            gg.add(rod([x, ye, W + o + 0.03], [x, ye - 0.35, W + 0.09], 0.04, gm), rod([x, ye - 0.35, W + 0.09], [x, 0.22, W + 0.09], 0.04, gm), rod([x, 0.22, W + 0.09], [x, 0.08, W + 0.26], 0.04, gm));
          }
          gg.rotation.y = (k === 0 ? 0 : Math.PI / 2) + (sg > 0 ? 0 : Math.PI);
          frame.add(gg);
        }
      });
    }
    // ---- rafter tails / brackets under the eaves ----
    if ((s.rafterTails || s.brackets) && lod < 2 && kind !== "pagoda" || (kind === "pagoda" && lod < 2)) {
      const sides: [number, number, number][] = hip ? [[A, B, 0], [A, B, Math.PI], [B, A, Math.PI / 2], [B, A, -Math.PI / 2]] : [[A, B, 0], [A, B, Math.PI]];
      for (const [ext, W, rot] of sides) {
        const gg = new THREE.Group();
        if (s.rafterTails || kind === "pagoda") {
          const step = 0.55, n = Math.floor((2 * ext - 0.4) / step);
          for (let i = 0; i <= n; i++) {
            const x = -ext + 0.2 + (i * (2 * ext - 0.4)) / Math.max(1, n), y0 = yOf(0, x / (ext + o), 0) - th - 0.06, y1 = yOf(-o + 0.08, x / (ext + o), 0) - th - 0.06;
            gg.add(beam([x, y0, W], [x, y1, W + o - 0.08], 0.08, 0.12, s.soffit ?? "mat_wood_walnut"));
          }
        }
        if (s.brackets) {
          const n = Math.max(2, Math.round((2 * ext) / 1.3));
          for (let i = 0; i <= n; i++) {
            const x = -ext + 0.25 + (i * (2 * ext - 0.5)) / n, yb = yOf(0, 0, 0) - th;
            const br = slab([[0, 0], [o * 0.85, 0], [o * 0.85, -0.08], [o * 0.35, -0.16], [0.12, -0.42], [0, -0.5]], 0.11, s.brackets, 0);
            br.rotation.y = -Math.PI / 2; br.position.set(x, yb - 0.005, W); gg.add(br);
          }
        }
        gg.rotation.y = rot; frame.add(gg);
      }
    }
    // ---- barge boards + apex finials on gables ----
    if (!hip && s.bargeboard && lod < 2) for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const pts: V3[] = [];
      for (const d of [-o, ...P.breaks.filter((b) => b > -o + 1e-3 && b < B - 1e-3), B]) pts.push([sx * (A + og + 0.03), yOf(d, sx, (d + o) / (B + o)) - th * 0.5 - 0.05, sz * (B - d)]);
      for (let i = 0; i < pts.length - 1; i++) frame.add(beam(pts[i], pts[i + 1], 0.05, 0.3, s.bargeboard, [0, 1, 0]));
      if (sz > 0 && s.finial !== null && s.finial) { const f = M(lathe([[0, 0], [0.06, 0], [0.07, 0.15], [0.03, 0.3], [0.05, 0.45], [0, 0.75]], 8), R(s.finial)); f.position.set(sx * (A + og + 0.03), ridgeY - 0.05, 0); frame.add(f);
        const dr = M(lathe([[0, 0], [0.05, 0.1], [0.03, 0.3], [0.05, 0.45], [0, 0.5]], 8), R(s.finial)); dr.rotation.x = Math.PI; dr.position.set(sx * (A + og + 0.03), ridgeY - 0.25, 0); frame.add(dr); }
    }
  } else if (kind === "flat") {
    const ph = s.parapet?.h ?? 0;
    g.add(cb(2 * hx - 0.02, 0.1, 2 * hz - 0.02, s.mat, 0, eaveY + 0.05, 0));
    if (s.parapet) {
      const cm = s.parapet.coping, cw = wallT + 0.12, y = eaveY + ph + 0.05;
      g.add(cbb(2 * hx + 0.12, 0.1, cw, cm, 0, y, hz - wallT / 2, 0.015), cbb(2 * hx + 0.12, 0.1, cw, cm, 0, y, -hz + wallT / 2, 0.015));
      g.add(cbb(cw, 0.1, 2 * hz - 2 * cw + 0.12 - 0.004, cm, hx - wallT / 2, y, 0, 0.015), cbb(cw, 0.1, 2 * hz - 2 * cw + 0.12 - 0.004, cm, -hx + wallT / 2, y, 0, 0.015));
    }
    ridgeY = eaveY + ph + 0.1;
    heightAt = () => eaveY + 0.1;
    topFn = () => eaveY + ph;
  } else if (kind === "shed") {
    // mono-pitch: high at -z, low at +z (front)
    const p = Math.tan(s.pitch * deg), L = 2 * hz + 2 * o, rise = L * p;
    const top = cb(2 * hx + 2 * og, th, L / Math.cos(s.pitch * deg), s.mat, 0, eaveY + th / 2 + hz * p, 0, s.pitch * deg);
    g.add(top);
    ridgeY = eaveY + th + 2 * hz * p + o * p; void rise;
    heightAt = (_x, z) => eaveY + th + (hz - z) * p;
    topFn = (sd, c) => (sd === "+x" ? eaveY + (hz + c) * p : sd === "-x" ? eaveY + (hz - c) * p : sd === "-z" ? eaveY + 2 * hz * p : null);
    breaks = (sd) => (sd === "+x" || sd === "-x" ? [-hz, hz] : []);
  } else if (kind === "sawtooth") {
    const n = s.teeth ?? 4, Pd = (2 * hz) / n, ht = Pd * Math.tan(s.pitch * deg);
    for (let k = 0; k < n; k++) {
      const z0 = -hz + k * Pd, z1 = z0 + Pd, L = Math.hypot(Pd, ht);
      g.add(beam([0, eaveY + th / 2 - 0.02, z0 - 0.02], [0, eaveY + ht + th / 2, z1], 2 * hx + 2 * og, th, s.mat));
      // vertical north-light glazing facing +z
      const ws = windowUnit({ type: "industrial", w: 2 * hx - 0.3, h: ht - 0.15, frame: "#3c4a4e:enamel", cols: Math.round((2 * hx) / 0.9), rows: 2, sill: null, reveal: 0.02 }, windowState(r, { open: 0.3, curtains: 0, dark: 0 }), lod, r, 0.05);
      ws.group.position.set(0, eaveY + 0.05, z1 - 0.06); g.add(ws.group);
      g.add(cb(2 * hx, 0.14, 0.14, "#3c4a4e:enamel", 0, eaveY + ht + 0.04, z1 - 0.06));
      g.add(cb(2 * hx + 0.2, 0.12, 0.3, s.gutterMat ?? "#6c6f70:metal", 0, eaveY + 0.06, z1 + 0.02));
      void L;
    }
    ridgeY = eaveY + ht + th;
    heightAt = (_x, z) => { const k = Math.min(n - 1, Math.max(0, Math.floor((z + hz) / Pd))); return eaveY + th + ((z + hz - k * Pd) / Pd) * ht; };
    topFn = (sd, c) => { if (sd !== "+x" && sd !== "-x") return null; const z = sd === "+x" ? -c : c; const k = Math.min(n - 1, Math.max(0, Math.floor((z + hz) / Pd - 1e-6))); const f = (z + hz - k * Pd) / Pd; return eaveY + Math.max(0, f) * ht; };
    breaks = (sd) => (sd === "+x" || sd === "-x" ? Array.from({ length: n + 1 }, (_, k) => -hz + k * Pd).flatMap((z) => [z - 0.001, z + 0.001]).map((z) => (sd === "+x" ? -z : z)).sort((a, b) => a - b).filter((c) => Math.abs(c) <= hz) : []);
  }
  // wall-top profile in WORLD coordinates for each wall side
  // world side -> roof-frame side (frame is rotated +90deg about y when the ridge runs along z; profiles are symmetric)
  const framed = !(kind === "flat" || kind === "shed" || kind === "sawtooth" || kind === "none") && along === "z";
  const FS: Record<string, string> = { "+x": "+z", "-x": "-z", "+z": "-x", "-z": "+x" };
  const fside = (sd: string) => (framed ? FS[sd] : sd);
  void jit;
  return { group: g, heightAt, wallTop: (sd, c) => topFn(fside(sd), c), wallBreaks: (sd) => breaks(fside(sd)), ridgeY };
};

/** conical / bell tower roof (lathe), centred on the origin, eave radius r at y = eaveY */
export const coneRoof = (rad: number, h: number, eaveY: number, mat: MatRef, opts: { overhang?: number; flare?: number; soffit?: MatRef; finial?: MatRef; seg?: number } = {}) => {
  const o = opts.overhang ?? 0.3, f = opts.flare ?? 0.25, R0 = rad + o, prof: [number, number][] = [];
  const n = 10;
  for (let i = 0; i <= n; i++) { const t = i / n, rr = R0 * (1 - t), y = h * t - f * h * 0.25 * Math.pow(1 - t, 3) * 0 + (t < 0.25 ? -f * (0.25 - t) * 0.6 : 0); prof.push([rr, y]); }
  const top = M(lathe(prof.slice().reverse().map(([a, b]) => [a, b] as [number, number]).reverse(), opts.seg ?? 20), R(mat));
  const g = new THREE.Group(); g.add(top);
  const under = M(lathe([[R0, prof[0][1] - 0.001], [rad - 0.05, 0.12]], opts.seg ?? 20), R(opts.soffit ?? "mat_wood_walnut"));
  g.add(under);
  const fin = M(lathe([[0, 0], [0.1, 0], [0.08, 0.15], [0.03, 0.3], [0.08, 0.42], [0.02, 0.6], [0, 1.1]], 10), R(opts.finial ?? "#3a3a3c:metal")); fin.position.y = h - 0.05; g.add(fin);
  g.position.y = eaveY;
  return g;
};
/** dome (with ribs and a lantern) of radius rad on top of y = baseY */
export const domeRoof = (rad: number, baseY: number, mat: MatRef, ribMat: MatRef, lod: Lod, seg = 24) => {
  const g = new THREE.Group(), prof: [number, number][] = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; prof.push([Math.cos(a) * rad + 0.001, Math.sin(a) * rad * 1.08]); }
  g.add(M(lathe(prof, seg), R(mat)));
  g.add(M(lathe([[rad + 0.12, -0.12], [rad + 0.12, 0.04], [rad, 0.06]], seg), R(ribMat)));
  if (lod < 2) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const pts: V3[] = prof.filter((_, k) => k < 12).map(([x, y]) => [Math.cos(a) * (x + 0.03), y, Math.sin(a) * (x + 0.03)]); for (let k = 0; k < pts.length - 1; k++) g.add(rod(pts[k], pts[k + 1], 0.045, ribMat, 5)); }
  const lr = rad * 0.22;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(cb(0.08, rad * 0.3, 0.08, ribMat, Math.cos(a) * lr, rad * 1.08 + rad * 0.15, Math.sin(a) * lr)); }
  const cap = M(lathe([[lr + 0.08, 0], [lr * 0.6, lr * 0.5], [0.03, lr * 0.9], [0, lr * 1.6]], 12), R(mat)); cap.position.y = rad * 1.08 + rad * 0.3; g.add(cap);
  g.position.y = baseY;
  return g;
};
export { jit };
