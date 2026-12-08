// Phase 11B architecture benchmark: the SAME test set built with different implementation strategies, rendered
// through the same P3 pipeline, so visual quality, frame time, draw calls, triangles, texture memory and JS heap can be
// compared on THIS laptop (scripts/envrender.mjs -> measurements/env_perf.jsonl).
//  flat    : flat-colour two-tone materials (simplest procedural)
//  painted : canvas-painted albedo textures without relief (the V3 approach)
//  library : procedural albedo + normal maps from the material library (proposed)
//  pbr     : MeshStandardMaterial with the same textures (bypasses the approved two-tone light -> rejected)
//  noinst  : library + 2400 grass tufts as separate meshes (no instancing)
//  hybrid  : library + far hills as a painted 2D backdrop card instead of 3D terrain
import * as THREE from "three";
import { SCENES } from "./registry";
import type { SceneSpec } from "../scene/types";
import { M, G, box, bbox, cyl } from "../core/geom";
import { mat, colorMat } from "../materials/library";
import { twoTone } from "../../videos/school/shade";
import { rng, poisson, fbm2 } from "../core/rand";
import { withWind } from "../core/uniforms";
import { instanceGroup } from "../assembly/assemble";
import { standOn } from "../scene/cast";

type Variant = "flat" | "painted" | "library" | "pbr" | "noinst" | "hybrid";
const FLAT: Record<string, string> = { mat_brick_red: "#9c4a36", mat_roof_slate: "#4f5765", mat_plaster_white_lime: "#ebe6dc", mat_grass_meadow: "#6a9a40", mat_stone_cobble: "#85827b", mat_wood_painted_white: "#e8e2d4", mat_rock_granite: "#8e8c86", mat_glass_clear: "#9fc0d6" };
const matFor = (v: Variant, id: string): THREE.Material => {
  if (v === "flat") return twoTone(new THREE.MeshLambertMaterial({ color: FLAT[id] ?? "#999999" }));
  const lib = mat(id) as THREE.MeshLambertMaterial;
  if (v === "painted") return twoTone(new THREE.MeshLambertMaterial({ map: lib.map }));
  if (v === "pbr") return new THREE.MeshStandardMaterial({ map: lib.map, normalMap: lib.normalMap, roughness: 0.85, metalness: 0 });
  return lib;
};
const cache = new Map<string, THREE.Material>();
const m = (v: Variant, id: string) => { const k = v + id; let x = cache.get(k); if (!x) { x = matFor(v, id); cache.set(k, x); } return x; };

const house = (v: Variant, w: number, d: number, h: number, wallId: string, seed: number) => {
  const g = new THREE.Group(), r = rng(seed);
  g.add(M(bbox(w, h, d, 0.03), m(v, wallId)));
  const roofH = w * 0.38, roof = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.35, 0), new THREE.Vector2(w / 2 + 0.35, 0), new THREE.Vector2(0, roofH)]);
  const rg = new THREE.ExtrudeGeometry(roof, { depth: d + 0.5, bevelEnabled: false }); rg.translate(0, h, -(d + 0.5) / 2);
  g.add(M(rg, m(v, "mat_roof_slate")));
  for (let i = 0; i < Math.floor(w / 1.4); i++) for (let fl = 0; fl < Math.floor(h / 2.8); fl++) {
    const x = -w / 2 + 0.9 + i * 1.4, y = 0.9 + fl * 2.8;
    g.add(M(box(0.8, 1.3, 0.06), m(v, "mat_glass_clear"), [x, y, d / 2 + 0.01]));
    g.add(M(bbox(0.98, 0.1, 0.16, 0.01), m(v, "mat_wood_painted_white"), [x, y - 0.08, d / 2 + 0.05]));
  }
  g.rotation.y = (r() - 0.5) * 0.1;
  return g;
};
const tuftGeo = () => {
  const geos: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) { const p = new THREE.PlaneGeometry(0.35, 0.32, 1, 2); p.translate(0, 0.16, 0); p.rotateY((k * Math.PI) / 3); geos.push(p); }
  const pos = geos.flatMap((g) => Array.from(g.toNonIndexed().attributes.position.array as Float32Array));
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.computeVertexNormals();
  const n = bg.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); // up-facing normals: soft grass shading
  const c = new Float32Array(pos.length); for (let i = 0; i < pos.length / 3; i++) { const y = pos[i * 3 + 1] / 0.32; c[i * 3] = 0.55 + 0.45 * y; c[i * 3 + 1] = 0.6 + 0.4 * y; c[i * 3 + 2] = 0.5 + 0.4 * y; }
  bg.setAttribute("color", new THREE.BufferAttribute(c, 3)); bg.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return bg;
};

const bench = (args: Record<string, unknown>): SceneSpec => {
  const v = (args.variant ?? "library") as Variant;
  return {
    id: "bench_" + v, light: "day", look: "day", frames: 12, dof: 0,
    sky: { light: "day", sun: { az: 120, el: 38 } },
    build: () => {
      const root = new THREE.Group(), r = rng(5);
      // ground: 3D terrain (gentle hills far away) or a backdrop card
      const gGeo = new THREE.PlaneGeometry(220, 220, 110, 110); gGeo.rotateX(-Math.PI / 2);
      const p = gGeo.attributes.position as THREE.BufferAttribute, uv = gGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), far = Math.max(0, -z - 30); p.setY(i, v === "hybrid" ? 0 : far * 0.12 * fbm2(x / 40, z / 40, 4, 3) * 2); uv.setXY(i, x, z); }
      gGeo.computeVertexNormals();
      root.add(M(gGeo, m(v, "mat_grass_meadow")));
      if (v === "hybrid") {
        const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256; const g = cv.getContext("2d")!;
        for (let L = 0; L < 3; L++) { g.fillStyle = ["#9fb7cf", "#7f9f8a", "#5f8a56"][L]; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, 120 + L * 35 - 70 * fbm2(x / 160, L * 3, 4, 7 + L)); g.lineTo(1024, 256); g.fill(); }
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
        const card = new THREE.Mesh(new THREE.PlaneGeometry(260, 65), twoTone(new THREE.MeshLambertMaterial({ map: t, transparent: true })));
        card.position.set(0, 20, -110); root.add(card);
      }
      // a street: cobbles
      const road = M(box(5, 0.04, 70), m(v, "mat_stone_cobble"), [0, 0, -10]); road.receiveShadow = true; root.add(road);
      // houses both sides
      for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, z = -2 - Math.floor(i / 2) * 9; const hz = house(v, 6 + r() * 2, 6, 5.6 + r() * 2.8, i % 3 ? "mat_brick_red" : "mat_plaster_white_lime", i); hz.position.set(side * 8, 0, z); hz.rotation.y += side > 0 ? -Math.PI / 2 : Math.PI / 2; root.add(hz); }
      // rocks + simple trees (same in all variants)
      for (let i = 0; i < 14; i++) { const t = G(M(cyl(0.12, 0.18, 2.4, 8), m(v, "mat_wood_painted_white")), M(new THREE.IcosahedronGeometry(1.3, 1), colorMat("#5f8a44", "leaf"), [0, 3.0, 0])); t.position.set((i % 2 ? 1 : -1) * (13 + r() * 6), 0, -r() * 40); root.add(t); }
      // grass tufts: instanced (one draw call per sub-mesh) or individual meshes
      const tg = tuftGeo(), tm = withWind(colorMat("#6aa03e", "leaf", { vertexColors: true, side: THREE.DoubleSide }) as THREE.Material, 0.06, 0, 1.4);
      const pts = poisson(40, 40, 0.75, 9).slice(0, 2400).filter(([x]) => Math.abs(x - 20) > 3);
      const mats4 = pts.map(([x, z]) => new THREE.Matrix4().compose(new THREE.Vector3(x - 20, 0, z - 30), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), x * 7.1), new THREE.Vector3(1, 0.8 + 0.4 * ((x * 13.7 + z) % 1), 1)));
      if (v === "noinst") for (const M4 of mats4) { const mm = new THREE.Mesh(tg, tm); mm.applyMatrix4(M4); mm.castShadow = false; mm.receiveShadow = true; root.add(mm); }
      else { const src = new THREE.Mesh(tg, tm); src.castShadow = false; const ig = instanceGroup(G(src), mats4); ig.traverse((o) => { (o as THREE.Mesh).castShadow = false; }); root.add(ig); }
      return root;
    },
    cam: (f) => ({ pos: [1.2 + f * 0.02, 1.7, 8], look: [0, 1.6, -12], fov: 40 }),
    chars: (t) => [standOn("bj", "jen", -0.6, 3.2, 0.3, t, "happy"), standOn("bd", "dad", 0.9, 2.6, -0.4, t, "neutral")],
  };
};
SCENES.bench = bench;
