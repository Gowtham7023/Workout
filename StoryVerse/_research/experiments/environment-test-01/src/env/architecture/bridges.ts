// Architectural bridges. Both run along local z (approach from +z), origin at the centre on the ground.
//  bld_bridge_rope_01  : swaying rope footbridge between log posts and timber landings. Exposes the moving deck:
//    userData.deck = { y(x, z, t), x(z, t), roll(z, t), map([x, y, z], t) -> [x, y, z], sway(t), span, yEnd }
//    `map` takes a point in the deck's flat local frame (x across the deck, y height above the planks, z along the span)
//    and returns the point on the curved, swaying deck: use it with motion.ts onSurface(pose, (p) => map(p, t)) exactly
//    as V3 shot 7 used deckX / deckY. Planks and ropes are instanced and re-posed by userData.update(t) (keep = true).
//    params: { span = 16, sag = 0.6, amp = 0.04 (sway m), freq = 0.45 (Hz), swayFn?: (t) => metres }
//  bld_bridge_stone_arch_01: segmental stone arch with voussoir rings, spandrel walls, barrel vault, cobbled humped
//    roadway, parapets with coping and cutwater piers. userData.deck = { y(x, z), x: () => 0, map } (static).
import * as THREE from "three";
import { register } from "../core/registry";
import type { MeshEntry, BuildCtx, Anchor, V3 } from "../core/types";
import { M, cyl, extrude, mergeByMaterial, lathe } from "../core/geom";
import { rng, seedOf } from "../core/rand";
import { R, cb, cbb, beam, rod, jit, libIds, type P2 } from "./kit";
import { steps } from "./components/parts";

// ---------------- rope bridge ----------------
const ROPE = "#a8916a:fabric";
export const ropeDeck = (span: number, sag: number, yEnd: number, landing: number, nSteps: number, rh: number, tread: number, sway: (t: number) => number) => {
  const U = (z: number) => Math.min(1, Math.max(0, (z + span / 2) / span)), S = (z: number) => (Math.abs(z) <= span / 2 ? Math.sin(Math.PI * U(z)) : 0);
  const x = (z: number, t: number) => sway(t) * S(z);
  const roll = (z: number, t: number) => -0.35 * sway(t) * S(z);
  const y = (px: number, z: number, t: number) => {
    const az = Math.abs(z);
    if (az <= span / 2) return yEnd - sag * S(z) + 0.12 * Math.abs(sway(t)) * S(z) + roll(z, t) * px;
    const out = az - span / 2 - landing;
    if (out <= 0) return yEnd;
    const k = Math.max(0, nSteps - 1 - Math.floor(out / tread)); return k * rh;
  };
  const map = (p: V3, t: number): V3 => [p[0] + x(p[2], t), p[1] + y(p[0], p[2], t), p[2]];
  return { x, y, roll, map, sway, span, yEnd };
};
const ropeBridge = (ctx: BuildCtx) => {
  const pr = (ctx.params ?? {}) as { span?: number; sag?: number; amp?: number; freq?: number; swayFn?: (t: number) => number };
  const lod = ctx.lod ?? 1, r = rng(seedOf("bld_bridge_rope_01", ctx.seed ?? 1));
  const span = pr.span ?? 16, sag = pr.sag ?? 0.6, yEnd = 1.02, landing = 1.6, W = 1.1;
  const st = steps(1.3, yEnd, "mat_wood_weathered", { tread: 0.3, lod: lod as 0 }), rh = yEnd / st.n;
  const sway = pr.swayFn ?? ((t: number) => (pr.amp ?? 0.04) * Math.sin(2 * Math.PI * (pr.freq ?? 0.45) * t));
  const D = ropeDeck(span, sag, yEnd, landing, st.n, rh, 0.3, sway);
  const stat = new THREE.Group();
  // landings, posts, stakes
  for (const sz of [-1, 1]) {
    const z0 = sz * span / 2, z1 = sz * (span / 2 + landing);
    stat.add(cb(W + 0.3, 0.08, landing, "mat_wood_weathered", 0, yEnd - 0.04, (z0 + z1) / 2));
    for (const sx of [-1, 1]) for (const zz of [z0 + sz * 0.15, z1 - sz * 0.15]) stat.add(M(cyl(0.08, 0.09, yEnd - 0.08, 8), R("mat_wood_weathered")).translateX(sx * (W / 2 + 0.05)).translateZ(zz));
    stat.add(cb(0.12, 0.14, landing, "mat_wood_weathered", -(W / 2 + 0.05), yEnd - 0.15, (z0 + z1) / 2), cb(0.12, 0.14, landing, "mat_wood_weathered", W / 2 + 0.05, yEnd - 0.15, (z0 + z1) / 2));
    for (const sx of [-1, 1]) {
      const post = M(cyl(0.11, 0.14, yEnd + 1.4, 9), R("mat_wood_weathered")); post.position.set(sx * (W / 2 + 0.12), 0, z0); post.rotation.z = jit(r, 0.03); post.rotation.x = sz * 0.04; stat.add(post);
      const cap = M(lathe([[0.12, 0], [0.13, 0.04], [0.0, 0.14]], 9), R("mat_wood_weathered")); cap.position.set(sx * (W / 2 + 0.12), yEnd + 1.4, z0); stat.add(cap);
      if (lod < 2) for (const yy of [yEnd + 1.0, yEnd + 0.02]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 5, 10), R(ROPE)); w.rotation.x = Math.PI / 2; w.position.set(sx * (W / 2 + 0.12), yy, z0); stat.add(w); }
      // guy rope to a ground stake outside
      const stake: V3 = [sx * (W / 2 + 0.75), 0.25, z1 + sz * 0.2];
      stat.add(rod([sx * (W / 2 + 0.12), yEnd + 1.3, z0], stake, 0.022, ROPE, 5), M(cyl(0.05, 0.06, 0.45, 6), R("mat_wood_weathered")).translateX(stake[0]).translateZ(stake[2]));
    }
    const s = steps(1.3, yEnd, "mat_wood_weathered", { tread: 0.3, lod: lod as 0 }); s.group.position.z = sz * (span / 2 + landing + s.depth); if (sz < 0) s.group.rotation.y = Math.PI; stat.add(s.group);
  }
  const root = mergeByMaterial(stat);
  // ---- live parts: planks + rope segments (instanced) ----
  const nP = Math.round(span / 0.3), planks = new THREE.InstancedMesh(new THREE.BoxGeometry(W, 0.05, 0.24), R("mat_wood_weathered"), nP);
  const jitP = Array.from({ length: nP }, () => ({ yaw: jit(r, 0.05), dz: jit(r, 0.025), w: 1 - r() * 0.12, miss: r() < 0.04 }));
  const ropes = [[-W / 2 - 0.02, 1.0], [W / 2 + 0.02, 1.0], [-W / 2 + 0.03, -0.04], [W / 2 - 0.03, -0.04]] as const;
  const nSeg = lod === 2 ? 12 : 26, nH = Math.round(span / 0.8) - 1;
  const segG = cyl(1, 1, 1, 6, true); segG.translate(0, -0.5, 0);
  const segs = new THREE.InstancedMesh(segG, R(ROPE), ropes.length * nSeg + 2 * nH);
  for (const m of [planks, segs]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = true; }
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sx = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dirV = new THREE.Vector3();
  const setSeg = (i: number, a: V3, b: V3, rad: number) => { dirV.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = dirV.length(); Q.setFromUnitVectors(up, dirV.normalize()); Mx.compose(V.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, Sx.set(rad, L, rad)); segs.setMatrixAt(i, Mx); };
  const rail = (px: number, hy: number, z: number, t: number): V3 => { const p = D.map([px, hy, z], t); if (hy > 0.5) p[1] += 0.12 * Math.sin(Math.PI * (z + span / 2) / span); return p; };
  const update = (t: number) => {
    for (let i = 0; i < nP; i++) {
      const z = -span / 2 + (i + 0.5) * (span / nP) + jitP[i].dz, p = D.map([0, -0.025, z], t), a = D.map([0, 0, z + 0.2], t);
      Q.setFromEuler(new THREE.Euler(Math.atan2(-(a[1] - p[1] - 0.025), 0.2), jitP[i].yaw, D.roll(z, t)));
      Mx.compose(V.set(...p), Q, Sx.set(jitP[i].miss ? 0.001 : jitP[i].w, 1, 1)); planks.setMatrixAt(i, Mx);
    }
    planks.instanceMatrix.needsUpdate = true;
    let k = 0;
    for (const [px, hy] of ropes) for (let j = 0; j < nSeg; j++) {
      const z0 = -span / 2 + (j * span) / nSeg, z1 = -span / 2 + ((j + 1) * span) / nSeg;
      setSeg(k++, rail(px, hy, z0, t), rail(px, hy, z1, t), hy > 0.5 ? 0.026 : 0.022);
    }
    for (const sx of [-1, 1]) for (let j = 1; j <= nH; j++) { const z = -span / 2 + (j * span) / (nH + 1); setSeg(k++, rail(sx * (W / 2 + 0.02), 1.0, z, t), rail(sx * (W / 2 - 0.02), -0.02, z, t), 0.012); }
    segs.instanceMatrix.needsUpdate = true;
  };
  update(0);
  const live = new THREE.Group(); live.add(planks, segs); live.userData.update = update; live.userData.keep = true;
  root.add(live);
  root.userData.update = update; root.userData.deck = D;
  return root;
};
const ropeAnchors: Anchor[] = [
  { id: "steps_near", kind: "climb", pos: [0, 0, 8 + 1.6 + 1.8 + 0.3], dir: [0, 0, -1], data: { stepH: 0.17, stepD: 0.3, steps: 6 } },
  { id: "steps_far", kind: "climb", pos: [0, 0, -(8 + 1.6 + 1.8 + 0.3)], dir: [0, 0, 1], data: { stepH: 0.17, stepD: 0.3, steps: 6 } },
  { id: "deck_near", kind: "enter", pos: [0, 1.02, 8.6], dir: [0, 0, -1], data: { surface: "userData.deck.map" } },
  { id: "deck_far", kind: "enter", pos: [0, 1.02, -8.6], dir: [0, 0, 1], data: { surface: "userData.deck.map" } },
];
register({
  kind: "mesh", id: "bld_bridge_rope_01", category: "building", name: "Rope footbridge (swaying plank deck on log posts, timber landings)",
  tags: ["bridge", "rope_bridge", "footbridge", "river", "animated", "moving_surface", "adventure"], periods: ["timeless"], regions: ["global"], settings: ["wild", "mountain", "rural", "school"],
  size: [2.7, 2.6, 22.8], materials: libIds("mat_wood_weathered"), anchors: ropeAnchors, source: "original", prototype: true,
  notes: "Moving surface: userData.deck.map([x, y, z], t) maps a flat deck-frame point onto the sagging, swaying planks (feet: onSurface(pose, p => deck.map(p, t))). Planks/ropes re-posed by userData.update(t). params span/sag/amp/freq/swayFn.",
  build: ropeBridge,
} as MeshEntry);

// ---------------- stone arch bridge ----------------
const archBridge = (ctx: BuildCtx) => {
  const lod = ctx.lod ?? 1, r = rng(seedOf("bld_bridge_stone_arch_01", ctx.seed ?? 1));
  const L = 22, Wd = 4.4, span = 9.5, rise = 3.3, ring = 0.6, crownRoad = rise + ring + 0.55, end = 0.22;
  const g = new THREE.Group();
  const Rr = ((span / 2) ** 2 + rise ** 2) / (2 * rise), cy0 = rise - Rr, a0 = Math.asin(span / 2 / Rr);
  const arc = (n: number, off = 0): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = -a0 + (2 * a0 * i) / n; return [Math.sin(a) * (Rr + off), cy0 + Math.cos(a) * (Rr + off)] as P2; });
  const road = (z: number) => { const u = Math.min(1, Math.abs(z) / (L / 2)); return end + (crownRoad - end) * (0.5 + 0.5 * Math.cos(Math.PI * Math.pow(u, 1.25))); };
  const nA = lod === 2 ? 10 : 22;
  // spandrel walls (outline: bottom with the arch opening, top = road line)
  const prof: P2[] = [[-L / 2, 0], [-span / 2, 0], ...arc(nA), [span / 2, 0], [L / 2, 0]];
  for (let i = 0; i <= 24; i++) { const z = L / 2 - (L * i) / 24; prof.push([z, road(z) - 0.12]); }
  for (const sx of [-1, 1]) {
    const geo = extrude(prof, 0.7); geo.rotateY(Math.PI / 2);
    const m = M(geo, R("mat_stone_rubble")); m.position.x = sx * (Wd / 2 - 0.35); g.add(m);
    // voussoir ring, slightly proud of the face
    const nv = lod === 2 ? 15 : 27;
    for (let i = 0; i < nv; i++) {
      const a = -a0 + (2 * a0 * (i + 0.5)) / nv, h = ring * (i % 2 ? 1 : 1.18) + (lod === 0 ? jit(r, 0.03) : 0), key = i === (nv - 1) / 2;
      const cz = Math.sin(a) * (Rr + h / 2), cy = cy0 + Math.cos(a) * (Rr + h / 2), wv = (2 * a0 * Rr) / nv - 0.035;
      g.add(cbb(0.12, key ? h * 1.25 : h, wv, "mat_stone_ashlar", sx * (Wd / 2 + 0.03), cy, cz, 0.015, -a, 0, 0));
    }
  }
  // barrel vault (intrados)
  const vz = arc(nA), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let acc = 0;
  vz.forEach(([z, y], i) => { if (i) acc += Math.hypot(z - vz[i - 1][0], y - vz[i - 1][1]); for (const sx of [-1, 1]) { pos.push(sx * (Wd / 2 - 0.02), y, z); uv.push(sx * Wd / 2, acc); } });
  for (let i = 0; i < vz.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const vg = new THREE.BufferGeometry(); vg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); vg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); vg.setIndex(idx); vg.computeVertexNormals();
  g.add(M(vg, R("mat_stone_ashlar")));
  // roadway (cobbles) and fill under it
  const rp: number[] = [], ru: number[] = [], ri: number[] = [], n = 40;
  for (let i = 0; i <= n; i++) { const z = -L / 2 + (L * i) / n; for (const sx of [-1, 1]) { rp.push(sx * (Wd / 2 - 0.45), road(z), z); ru.push(sx * (Wd / 2 - 0.45), z); } }
  for (let i = 0; i < n; i++) { const a = i * 2; ri.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute("uv", new THREE.Float32BufferAttribute(ru, 2)); rg.setIndex(ri); rg.computeVertexNormals();
  g.add(M(rg, R("mat_stone_cobble")));
  // parapets + coping
  for (const sx of [-1, 1]) {
    const pp: P2[] = [];
    for (let i = 0; i <= 24; i++) { const z = -L / 2 + (L * i) / 24; pp.push([z, road(z) - 0.15]); }
    for (let i = 24; i >= 0; i--) { const z = -L / 2 + (L * i) / 24; pp.push([z, road(z) + 0.85]); }
    const geo = extrude(pp, 0.4); geo.rotateY(Math.PI / 2); const m = M(geo, R("mat_stone_rubble")); m.position.x = sx * (Wd / 2 - 0.2); g.add(m);
    for (let i = 0; i < 24; i++) { const z0 = -L / 2 + (L * i) / 24, z1 = z0 + L / 24; g.add(beam([sx * (Wd / 2 - 0.2), road(z0) + 0.9, z0], [sx * (Wd / 2 - 0.2), road(z1) + 0.9, z1], 0.52, 0.12, "mat_stone_ashlar")); }
    // cutwater piers at the springings
    for (const sz of [-1, 1]) {
      const cw = extrude([[-0.7, 0], [0.7, 0], [0, 0.9]], 3.0); cw.rotateX(-Math.PI / 2); // triangle in xz, height along y
      const m2 = M(cw, R("mat_stone_ashlar")); m2.position.set(sx * (Wd / 2), 1.5, sz * (span / 2 + 0.75)); m2.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(m2);
      const cap = M(lathe([[0.75, 0], [0.0, 0.7]], 4), R("mat_stone_ashlar")); cap.position.set(sx * (Wd / 2 + 0.3), 3.0, sz * (span / 2 + 0.75)); cap.rotation.y = Math.PI / 4; g.add(cap);
    }
  }
  const root = mergeByMaterial(g);
  root.userData.deck = { y: (_x: number, z: number) => road(z), x: () => 0, map: (p: V3): V3 => [p[0], p[1] + road(p[2]), p[2]] };
  return root;
};
register({
  kind: "mesh", id: "bld_bridge_stone_arch_01", category: "building", name: "Stone arch bridge (segmental arch, voussoirs, cobbled hump, parapets)",
  tags: ["bridge", "stone_bridge", "arch", "river", "road", "medieval", "village"], periods: ["medieval", "renaissance", "victorian", "timeless"], regions: ["western_europe", "global"], settings: ["rural", "urban", "wild"],
  size: [6.2, 5.4, 22.0], materials: libIds("mat_stone_rubble", "mat_stone_ashlar", "mat_stone_cobble"), source: "original", prototype: true,
  anchors: [{ id: "road_near", kind: "enter", pos: [0, 0.22, 10.5], dir: [0, 0, -1], data: { surface: "userData.deck.y" } }, { id: "road_far", kind: "enter", pos: [0, 0.22, -10.5], dir: [0, 0, 1], data: { surface: "userData.deck.y" } }],
  notes: "Walkable roadway height: userData.deck.y(x, z); map([x, y, z]) lifts a flat-frame point onto the hump.",
  build: archBridge,
} as MeshEntry);
