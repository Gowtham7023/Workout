// Vegetation preview scenes (vegetation agent), registered as SCENES["veg_view"].
//  mode "lineup" (default): frame i shows items[i] = { id, seed?, season?, lod? } on a meadow ground with a FIXED camera
//      (same framing for every frame -> fair size comparisons), optional scale character (args.scaleChar)
//  mode "meadow": forest-edge location built from Poisson scatter + noise masks + instanced seed variants (the
//      recommended recipes from docs/agents/vegetation.md), a V3 character in the meadow; frames animate wind
import * as THREE from "three";
import { SCENES } from "../scenes/registry";
import type { SceneSpec } from "../scene/types";
import type { Season } from "../core/types";
import { mesh as meshOf } from "../core/registry";
import { M, box, bounds } from "../core/geom";
import { mat } from "../materials/library";
import { rng, poisson, fbm2, seedOf } from "../core/rand";
import { standOn } from "../scene/cast";

/** instancing that keeps each sub-mesh's layer (NOINK) and adds optional per-instance colour jitter (instanceColor) */
export const instanceVeg = (src: THREE.Object3D, mats: THREE.Matrix4[], o: { colorJitter?: number; seed?: number } = {}) => {
  const out = new THREE.Group(); src.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(src.matrixWorld).invert(), r = rng(o.seed ?? 7), cj = o.colorJitter ?? 0;
  const cols = mats.map(() => { const k = 1 + (r() - 0.5) * 2 * cj, h = (r() - 0.5) * cj * 0.6; return new THREE.Color(k * (1 + h), k, k * (1 - h)); });
  src.traverse((ob) => {
    const m = ob as THREE.Mesh; if (!m.isMesh || !mats.length) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), im = new THREE.InstancedMesh(m.geometry, m.material, mats.length), t = new THREE.Matrix4();
    mats.forEach((M4, i) => { im.setMatrixAt(i, t.multiplyMatrices(M4, local)); if (cj) im.setColorAt(i, cols[i]); });
    im.castShadow = m.castShadow; im.receiveShadow = true; im.layers.mask = m.layers.mask; im.computeBoundingSphere(); im.frustumCulled = false;
    out.add(im);
  });
  return out;
};

type ScatterRule = { ids: string[]; x0: number; x1: number; z0: number; z1: number; minDist: number; scale: [number, number]; variants: number; lod: 0 | 1 | 2; mask?: { noise: number; lo: number; hi?: number; seed: number }; jitter?: number; season?: Season; avoid?: (x: number, z: number) => boolean };
/** Poisson-disc scatter of registry assets as instanced seed variants (the same logic as assembly Scatter + layers) */
export const scatterVeg = (rule: ScatterRule, seed: number) => {
  const g = new THREE.Group(), r = rng(seed), buckets = new Map<string, THREE.Matrix4[]>();
  const pts = poisson(rule.x1 - rule.x0, rule.z1 - rule.z0, rule.minDist, seed, (px, pz) => {
    const x = px + rule.x0, z = pz + rule.z0;
    if (rule.avoid?.(x, z)) return false;
    if (rule.mask) { const n = fbm2(x / rule.mask.noise, z / rule.mask.noise, 4, rule.mask.seed); if (n < rule.mask.lo || (rule.mask.hi !== undefined && n > rule.mask.hi)) return false; }
    return true;
  });
  for (const [px, pz] of pts) {
    const x = px + rule.x0, z = pz + rule.z0, id = rule.ids[Math.floor(r() * rule.ids.length)], v = Math.floor(r() * rule.variants), key = `${id}|${v}`;
    const s = rule.scale[0] + (rule.scale[1] - rule.scale[0]) * r();
    const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * Math.PI * 2), new THREE.Vector3(s, s, s));
    (buckets.get(key) ?? buckets.set(key, []).get(key)!).push(m4);
  }
  for (const [key, mats] of buckets) {
    const [id, v] = key.split("|");
    const src = meshOf(id).build({ seed: seedOf(seed, id, v) % 100000 + 1, lod: rule.lod, season: rule.season });
    g.add(instanceVeg(src, mats, { colorJitter: rule.jitter ?? 0, seed: seedOf(key) }));
  }
  return { g, n: pts.length };
};

const groundPlane = (w: number, d: number, id = "mat_grass_meadow") => M(box(w, 0.02, d), mat(id), [0, -0.02, 0]);

type Item = { id: string; seed?: number; season?: Season; lod?: 0 | 1 | 2; label?: string };
const lineup = (args: Record<string, unknown>): SceneSpec => {
  const items = (args.items as Item[]) ?? [{ id: "tree_oak_broad" }];
  const holder = new THREE.Group(), made = new Map<number, THREE.Object3D>();
  const ground = groundPlane(80, 80, String(args.ground ?? "mat_grass_meadow"));
  const ensure = (f: number) => {
    const i = Math.max(0, Math.min(items.length - 1, f)); let o = made.get(i);
    if (!o) { const it = items[i]; o = meshOf(it.id).build({ seed: it.seed ?? 1, season: it.season, lod: it.lod ?? 0 }); made.set(i, o); holder.add(o); }
    return o;
  };
  const camD = Number(args.dist ?? 22), camH = Number(args.camH ?? 3.2), lookH = Number(args.lookH ?? 4.5), fov = Number(args.fov ?? 32), az = THREE.MathUtils.degToRad(Number(args.az ?? 20));
  return {
    id: "veg_lineup", light: "day", look: "day", frames: items.length, dof: 0,
    sky: { light: "day", sun: { az: Number(args.sunAz ?? 135), el: 42 } },
    build: () => { const g = new THREE.Group(); g.add(ground, holder); return g; },
    cam: () => ({ pos: [Math.sin(az) * camD, camH, Math.cos(az) * camD], look: [0, lookH, 0], fov }),
    update: (_t, f) => { const cur = ensure(f); for (const c of holder.children) c.visible = c === cur; },
    chars: args.scaleChar ? (t) => { const cur = ensure(0); const b = bounds([...holder.children].find((c) => c.visible) ?? cur); return [standOn("scale", String(args.scaleChar), Math.max(1.2, b.max.x * 0.75 + 0.6), Math.min(3, b.max.z + 0.8), 0.3, t, "neutral")]; } : undefined,
  };
};

const meadow = (args: Record<string, unknown>): SceneSpec => {
  const seed = Number(args.seed ?? 11), season = (args.season as Season | undefined) ?? "summer";
  let root: THREE.Group | null = null;
  const path = (x: number, z: number) => Math.abs(x - 1.2 - Math.sin(z * 0.25) * 1.2) < 0.55 && z > -9;
  const build = () => {
    if (root) return root;
    root = new THREE.Group();
    root.add(groundPlane(140, 140));
    const pathM = M(box(1.1, 0.02, 1.0), mat("mat_soil"));
    for (let z = -9; z < 8; z += 0.5) { const p = pathM.clone(); p.position.set(1.2 + Math.sin(z * 0.25) * 1.2, -0.012, z); p.rotation.y = Math.cos(z * 0.25) * 0.3; root.add(p); }
    const S = (rule: ScatterRule, k: number) => root!.add(scatterVeg(rule, seedOf(seed, k)).g);
    // forest: big trees in the back band, clumped by a noise mask (groves + clearings), mixed species
    S({ ids: ["tree_oak_broad", "tree_maple_sugar", "tree_birch_silver", "tree_poplar_lombardy"], x0: -40, x1: 40, z0: -46, z1: -14, minDist: 5.2, scale: [0.8, 1.15], variants: 3, lod: 1, mask: { noise: 14, lo: 0.4, seed: 3 }, season }, 1);
    S({ ids: ["tree_spruce", "tree_pine_scots"], x0: -40, x1: 40, z0: -60, z1: -22, minDist: 4.5, scale: [0.85, 1.2], variants: 3, lod: 2, mask: { noise: 18, lo: 0.5, seed: 9 }, season }, 2);
    // forest edge: a few hero-ish trees and shrubs stepping out into the meadow
    S({ ids: ["tree_oak_broad", "tree_birch_silver", "tree_apple"], x0: -22, x1: 22, z0: -15, z1: -9, minDist: 7, scale: [0.85, 1.05], variants: 2, lod: 0, mask: { noise: 9, lo: 0.42, seed: 4 }, season }, 3);
    S({ ids: ["veg_shrub_round", "veg_fern"], x0: -22, x1: 22, z0: -14, z1: -6.5, minDist: 1.6, scale: [0.7, 1.3], variants: 4, lod: 1, mask: { noise: 5, lo: 0.45, seed: 5 }, jitter: 0.08, season, avoid: path }, 4);
    // meadow layers: grass tufts everywhere (near = lod 1), tall grass patches, flower drifts, clover ground cover
    S({ ids: ["veg_grass_tuft"], x0: -9, x1: 9, z0: -10, z1: 8, minDist: 0.28, scale: [0.7, 1.3], variants: 4, lod: 1, jitter: 0.12, season, avoid: path }, 5);
    S({ ids: ["veg_grass_tuft"], x0: -26, x1: 26, z0: -16, z1: -10, minDist: 0.5, scale: [0.9, 1.4], variants: 3, lod: 2, jitter: 0.12, season }, 6);
    S({ ids: ["veg_groundcover_clover"], x0: -8, x1: 8, z0: -8, z1: 8, minDist: 0.7, scale: [0.8, 1.2], variants: 3, lod: 1, mask: { noise: 3, lo: 0.42, seed: 6 }, jitter: 0.08, season, avoid: path }, 7);
    // tall grass only in drifts away from the action area (never hides the characters' bodies)
    const stage = (x: number, z: number) => path(x, z) || (Math.abs(x - 1) < 4.5 && z > -4.5 && z < 5);
    S({ ids: ["veg_grass_tall_wild"], x0: -12, x1: 12, z0: -12, z1: 6, minDist: 0.7, scale: [0.8, 1.2], variants: 3, lod: 1, mask: { noise: 4, lo: 0.54, seed: 7 }, jitter: 0.08, season, avoid: stage }, 8);
    S({ ids: ["veg_wildflowers_daisy", "veg_wildflowers_meadow_mix"], x0: -10, x1: 10, z0: -11, z1: 7, minDist: 0.55, scale: [0.8, 1.2], variants: 3, lod: 1, mask: { noise: 3.5, lo: 0.57, seed: 8 }, season, avoid: path }, 9);
    S({ ids: ["veg_wildflowers_poppy"], x0: -10, x1: 10, z0: -11, z1: 7, minDist: 0.6, scale: [0.8, 1.15], variants: 2, lod: 1, mask: { noise: 3, lo: 0.6, seed: 12 }, season, avoid: path }, 10);
    return root;
  };
  const frames = Number(args.frames ?? 60), cx = Number(args.camX ?? -0.8);
  return {
    id: "veg_meadow", light: (args.light as "day" | "golden") ?? "day", look: (args.light as "day" | "golden") ?? "day", frames, dof: Number(args.dof ?? 0),
    weather: { kind: "windy", wind: Number(args.wind ?? 0.45) },
    sky: { light: (args.light as "day" | "golden") ?? "day", sun: { az: Number(args.sunAz ?? 105), el: 38 } },
    build,
    cam: (f) => { const k = (f / Math.max(1, frames - 1)) * Number(args.drift ?? 0); return { pos: [cx + 0.3 * k, Number(args.camY ?? 1.55), Number(args.camZ ?? 7.2)], look: [cx + 0.6 + 0.3 * k, Number(args.lookY ?? 2.2), -8], fov: Number(args.fov ?? 46) }; },
    chars: (t) => [standOn("hero", String(args.char ?? "jen"), -0.2, 1.8, 0.35, t, "happy"), standOn("adult", String(args.char2 ?? "dad"), 0.9, -1.4, -0.3, t, "neutral")],
  };
};

SCENES["veg_view"] = (args) => (String(args.mode ?? "lineup") === "meadow" ? meadow(args) : lineup(args));
