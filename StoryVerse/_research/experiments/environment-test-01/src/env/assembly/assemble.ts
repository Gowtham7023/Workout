// Location assembler: LocationConfig (data) -> three.js scene + interaction data (walkable area, collision footprints,
// world-space anchors, spawns, cameras) + a SceneSpec for previews. Deterministic for a seed.
import * as THREE from "three";
import type { LocationConfig, Placement, Scatter, Area, CharCue } from "./schema";
import type { Anchor, V3 } from "../core/types";
import { mesh as meshOf, get } from "../core/registry";
import { rng, poisson, fbm2, seedOf } from "../core/rand";
import { mergeByMaterial, bounds } from "../core/geom";
import type { SceneSpec, SkyData, WeatherData } from "../scene/types";
import { standOn, walkOn, sitAt } from "../scene/cast";
import type { ExprName } from "../../videos/school/char/face";

export type Footprint = { id: string; tag?: string; x0: number; z0: number; x1: number; z1: number; y0: number; y1: number };
export type WorldAnchor = Anchor & { owner: string; tag?: string; world: V3; worldDir?: V3 };
export type Assembled = {
  root: THREE.Object3D;
  height: (x: number, z: number) => number;
  footprints: Footprint[];
  anchors: WorldAnchor[];
  updates: ((t: number) => void)[];
  stats: { placed: number; scattered: number; instancedMeshes: number };
  isWalkable: (x: number, z: number) => boolean;
  /** placed objects by tag (live references: moving decks, doors) */
  tagged: Map<string, THREE.Object3D>;
};

export const inArea = (a: Area, x: number, z: number): boolean => {
  if (a.kind === "rect") return x >= Math.min(a.x0, a.x1) && x <= Math.max(a.x0, a.x1) && z >= Math.min(a.z0, a.z1) && z <= Math.max(a.z0, a.z1);
  if (a.kind === "circle") return (x - a.x) ** 2 + (z - a.z) ** 2 <= a.r * a.r;
  let inside = false; const p = a.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
  return inside;
};
const areaBox = (a: Area) => a.kind === "rect" ? [Math.min(a.x0, a.x1), Math.min(a.z0, a.z1), Math.max(a.x0, a.x1), Math.max(a.z0, a.z1)]
  : a.kind === "circle" ? [a.x - a.r, a.z - a.r, a.x + a.r, a.z + a.r] : [Math.min(...a.pts.map((p) => p[0])), Math.min(...a.pts.map((p) => p[1])), Math.max(...a.pts.map((p) => p[0])), Math.max(...a.pts.map((p) => p[1]))];

/** one InstancedMesh per sub-mesh of `src`, placed at every matrix (shadows on) */
export const instanceGroup = (src: THREE.Object3D, mats: THREE.Matrix4[]) => {
  const out = new THREE.Group(); src.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(src.matrixWorld).invert();
  src.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !mats.length) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    const im = new THREE.InstancedMesh(m.geometry, m.material, mats.length);
    mats.forEach((M4, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(M4, local)));
    im.castShadow = m.castShadow; im.receiveShadow = true; im.computeBoundingSphere(); im.frustumCulled = false;
    out.add(im);
  });
  return out;
};

export const assemble = (cfg: LocationConfig): Assembled => {
  const root = new THREE.Group(), staticG = new THREE.Group(), live = new THREE.Group(), updates: ((t: number) => void)[] = [];
  const footprints: Footprint[] = [], anchors: WorldAnchor[] = [], tagged = new Map<string, THREE.Object3D>();
  let height = (_x: number, _z: number) => 0, placed = 0, scattered = 0, instancedMeshes = 0;
  const collect = (o: THREE.Object3D) => o.traverse((c) => { if (typeof c.userData.update === "function") updates.push(c.userData.update); });
  if (cfg.terrain) {
    const T = meshOf(cfg.terrain.asset).build({ seed: cfg.seed, params: { size: cfg.terrain.size, ...cfg.terrain.params } });
    if (typeof T.userData.height === "function") height = T.userData.height;
    live.add(T); collect(T); placed++;
  }
  const ground = (x: number, z: number) => height(x, z);
  for (const r of cfg.roads ?? []) { const o = meshOf(r.asset).build({ seed: seedOf(cfg.seed, r.asset), params: { path: r.path, width: r.width, ground, ...r.params } }); staticG.add(o); collect(o); placed++; }
  for (const w of cfg.water ?? []) { const o = meshOf(w.asset).build({ seed: seedOf(cfg.seed, w.asset), params: { ground, ...w.params } }); o.position.set(w.pos[0], w.pos[1], w.pos[2]); o.rotation.y = THREE.MathUtils.degToRad(w.yaw ?? 0); live.add(o); collect(o); placed++; }
  const put = (p: Placement, group: THREE.Object3D, i: number, kind: string) => {
    const def = meshOf(p.asset), seed = p.seed ?? seedOf(cfg.seed, kind, i, p.asset);
    const o = def.build({ seed, params: { ...cfg.materials, ...p.params, ground } });
    const y = p.absY ? p.pos[1] : (p.yFrom ? height(p.yFrom[0], p.yFrom[1]) : height(p.pos[0], p.pos[2])) + p.pos[1];
    o.position.set(p.pos[0], y, p.pos[2]); o.rotation.y = THREE.MathUtils.degToRad(p.yaw ?? 0); o.scale.setScalar(p.scale ?? 1);
    o.updateMatrixWorld(true);
    const hasLive = (() => { let l = false; o.traverse((c) => { if (c.userData.keep || typeof c.userData.update === "function") l = true; }); return l; })();
    (hasLive ? live : group).add(o); collect(o); placed++;
    if (p.tag) tagged.set(p.tag, o);
    if (!p.noCollide && kind !== "interiors") { const b = bounds(o); footprints.push({ id: p.asset, tag: p.tag, x0: b.min.x, z0: b.min.z, x1: b.max.x, z1: b.max.z, y0: b.min.y, y1: b.max.y }); }
    for (const a of def.anchors ?? []) {
      const w = new THREE.Vector3(...a.pos).applyMatrix4(o.matrixWorld), d = a.dir ? new THREE.Vector3(...a.dir).transformDirection(o.matrixWorld) : null;
      anchors.push({ ...a, owner: p.asset, tag: p.tag, world: [w.x, w.y, w.z], worldDir: d ? [d.x, d.y, d.z] : undefined, id: `${p.tag ?? p.asset + "#" + i}:${a.id}` });
    }
  };
  (["buildings", "interiors", "furniture", "props", "vehicles", "vegetation"] as const).forEach((k) => (cfg[k] ?? []).forEach((p, i) => put(p, staticG, i, k)));
  // ---- scatter (instanced, Poisson-disc, masks, keep-outs) ----
  (cfg.scatter ?? []).forEach((s: Scatter, si) => {
    const [ax0, az0, ax1, az1] = areaBox(s.area), r = rng(seedOf(cfg.seed, "scatter", si));
    const clearance = s.avoidPlaced ?? 0.6;
    const pts = poisson(ax1 - ax0, az1 - az0, s.minDist, seedOf(cfg.seed, "poisson", si), (px, pz) => {
      const x = px + ax0, z = pz + az0;
      if (!inArea(s.area, x, z)) return false;
      if (s.avoid?.some((a) => inArea(a, x, z))) return false;
      if (footprints.some((f) => x > f.x0 - clearance && x < f.x1 + clearance && z > f.z0 - clearance && z < f.z1 + clearance)) return false;
      if (s.mask && fbm2(x / s.mask.noise, z / s.mask.noise, 4, s.mask.seed ?? si * 17) < s.mask.threshold) return false;
      if (s.maxSlope !== undefined) { const e = 0.5, sl = Math.atan(Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e)); if (sl > THREE.MathUtils.degToRad(s.maxSlope)) return false; }
      return true;
    });
    const nv = Math.max(1, s.seedVariants ?? 2), variants = new Map<string, THREE.Matrix4[]>();
    for (const [px, pz] of pts) {
      if (s.density !== undefined && r() > s.density) continue;
      const x = px + ax0, z = pz + az0, a = s.assets[Math.floor(r() * s.assets.length)], v = Math.floor(r() * nv), key = `${a}|${v}`;
      const sc = s.scale ? s.scale[0] + (s.scale[1] - s.scale[0]) * r() : 1, yaw = s.yawJitter === false ? 0 : r() * Math.PI * 2;
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(sc, sc, sc));
      (variants.get(key) ?? variants.set(key, []).get(key)!).push(m4);
    }
    for (const [key, mats] of variants) {
      const [a, v] = key.split("|"), src = meshOf(a).build({ seed: seedOf(cfg.seed, a, v), lod: 1, params: { ground } });
      if (s.instanced === false) { for (const M4 of mats) { const c = src.clone(); c.applyMatrix4(M4); staticG.add(c); } }
      else { const ig = instanceGroup(src, mats); instancedMeshes += ig.children.length; live.add(ig); }
      scattered += mats.length;
    }
  });
  root.add(mergeByMaterial(staticG), live);
  const isWalkable = (x: number, z: number) => (cfg.walkable ? cfg.walkable.some((a) => inArea(a, x, z)) : true) && !footprints.some((f) => f.y1 - height(x, z) > 0.25 && f.y0 - height(x, z) < 1.8 && x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1);
  return { root, height, footprints, anchors, updates, stats: { placed, scattered, instancedMeshes }, isWalkable, tagged };
};

/** location -> previewable SceneSpec (args.cam = camera preset id; args.chars = false to hide the cast) */
export const buildLocation = (cfg: LocationConfig, args: Record<string, unknown> = {}): SceneSpec => {
  let A: Assembled | null = null;
  const ensure = () => (A ??= assemble(cfg));
  const camId = String(args.cam ?? cfg.preview?.cam ?? cfg.cameras[0].id), C = cfg.cameras.find((c) => c.id === camId) ?? cfg.cameras[0];
  const frames = Number(args.frames ?? C.frames ?? 90);
  const ease = (x: number) => x * x * (3 - 2 * x);
  const sky = cfg.sky ? (get(cfg.sky) as { data?: SkyData } | undefined)?.data : undefined;
  const weather = cfg.weather ? (get(cfg.weather) as { data?: WeatherData } | undefined)?.data : undefined;
  const cues = (args.chars === false ? [] : (args.cues as CharCue[] | undefined) ?? cfg.preview?.chars ?? []);
  return {
    id: cfg.id, light: cfg.light, look: cfg.look, indoor: cfg.indoor, sky, weather, frames, dof: Number(args.dof ?? cfg.preview?.dof ?? 0),
    shadowR: args.shadowR !== undefined ? Number(args.shadowR) : undefined,
    build: () => ensure().root,
    cam: (f) => {
      // outdoor (terrain) cameras: pos/look y are heights ABOVE the local ground, so presets survive terrain changes
      const rel = (v: V3): V3 => (cfg.terrain && !cfg.indoor ? [v[0], v[1] + ensure().height(v[0], v[2]), v[2]] : v);
      if (!C.to) return { pos: rel(C.pos), look: rel(C.look), fov: C.fov };
      const k = ease(Math.min(1, f / Math.max(1, frames - 1))), L = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      return { pos: rel(L(C.pos, C.to.pos)), look: rel(L(C.look, C.to.look)), fov: C.fov + ((C.to.fov ?? C.fov) - C.fov) * k };
    },
    update: (t) => { for (const u of ensure().updates) u(t); },
    chars: cues.length ? (t) => {
      const a = ensure(), H = a.height;
      return cues.map((c, i) => {
        const id = `c${i}_${c.key}`, ex = (c.expr ?? "neutral") as ExprName;
        if (c.kind === "stand") return standOn(id, c.key, c.pos[0], c.pos[1], THREE.MathUtils.degToRad(c.yaw), t, ex, H);
        if (c.kind === "deck") {
          // moving-surface walk: animate in the deck's flat local frame, map through userData.deck.map (onSurface)
          const o = a.tagged.get(c.tag), D = o?.userData.deck as { map: (p: V3, t: number) => V3 } | undefined;
          if (!o || !D) throw new Error(`location ${cfg.id}: no deck on "${c.tag}"`);
          o.updateMatrixWorld(true);
          const M4 = o.matrixWorld, tmp = new THREE.Vector3();
          return walkOn(id, c.key, [0, 0, c.from], [0, 0, c.to], t, c.speed ?? 0.7, ex, () => 0, c.sneak ? "sneak" : "walk", (p) => { const q = D.map(p, t); tmp.set(q[0], q[1], q[2]).applyMatrix4(M4); return [tmp.x, tmp.y, tmp.z]; });
        }
        if (c.kind === "walk") return walkOn(id, c.key, [c.from[0], 0, c.from[1]], [c.to[0], 0, c.to[1]], t, c.speed ?? (c.run ? 2.6 : 1.0), ex, H, c.run ? "run" : "walk");
        const an = a.anchors.find((x) => x.id.endsWith(c.anchor) || x.tag === c.anchor) ?? a.anchors.find((x) => x.kind === "sit");
        if (!an) throw new Error(`location ${cfg.id}: no sit anchor ${c.anchor}`);
        const yaw = an.worldDir ? Math.atan2(an.worldDir[0], an.worldDir[2]) : 0;
        return sitAt(id, c.key, an.world[0], an.world[2], yaw, Number(an.data?.seatH ?? an.world[1] - H(an.world[0], an.world[2])), 1, t, ex, H(an.world[0], an.world[2]));
      });
    } : undefined,
  };
};
