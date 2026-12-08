// Sky / weather comparison scene (atmosphere agent). The SAME simple outdoor test set and the SAME camera for every
// preset: lawn, a brick house with a slate roof, a flagstone path, two trees, a small pond (wat_lake, flat mode, so the
// water's horizon reflection follows the preset) and a V3 character for readability.
//   scene "atmos_view": args { sky?: sky id, weather?: wx id, legacy?: true (EnvWorld's own cloud cards instead of
//   SkyLayer), frames?: n, cam?: "wide" | "low" }
// A weather preset without an explicit sky uses its recommended sky (WeatherX.sky).
import * as THREE from "three";
import { SCENES } from "../scenes/registry";
import type { SceneSpec, CamKey, WeatherData } from "../scene/types";
import { get, mesh as meshOf } from "../core/registry";
import { M, G, bbox, box, taper, blobGeo } from "../core/geom";
import { rng } from "../core/rand";
import { mat, colorMat } from "../materials/library";
import { LIGHTS } from "../../videos/school/lights";
import { standOn } from "../scene/cast";
import { SkyLayer, SkyX, sunDirOf } from "./clouds";
import type { WeatherX } from "./weather";

const plane = (w: number, d: number, id: string) => {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
  return M(g, mat(id));
};
const house = () => {
  const g = new THREE.Group(), w = 6, d = 5, h = 3.2;
  g.add(M(bbox(w, h, d, 0.03), mat("mat_brick_red")));
  const s = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.35, 0), new THREE.Vector2(w / 2 + 0.35, 0), new THREE.Vector2(0, w * 0.38)]);
  const rg = new THREE.ExtrudeGeometry(s, { depth: d + 0.5, bevelEnabled: false }); rg.translate(0, h, -(d + 0.5) / 2);
  const uv = rg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i));
  g.add(M(rg, mat("mat_roof_slate")));
  g.add(M(bbox(1.0, 2.1, 0.12, 0.02), colorMat("#5a6a7c", "paint"), [0, 0, d / 2 + 0.02]));
  for (const x of [-1.9, 1.9]) { g.add(M(box(0.9, 1.1, 0.06), mat("mat_glass_clear"), [x, 1.0, d / 2 + 0.01])); g.add(M(bbox(1.08, 0.1, 0.16, 0.01), colorMat("#e8e2d4", "paint"), [x, 0.92, d / 2 + 0.05])); }
  g.add(M(bbox(0.6, 1.4, 0.6, 0.03), mat("mat_brick_red"), [1.6, h + 1.2, -0.6]));
  return g;
};
const simpleTree = (seed: number, s = 1) => {
  const r = rng(seed), g = new THREE.Group();
  g.add(M(taper([[0, 0, 0], [0.05, 1.4 * s, 0.02], [-0.04, 2.6 * s, 0]], 0.2 * s, 0.1 * s), mat("mat_bark_oak")));
  for (let i = 0; i < 5; i++) g.add(M(blobGeo(1.1 * s * (0.8 + r() * 0.4), 2, 0.25, r, [1, 0.85, 1]), colorMat(["#5f8f3e", "#6b9a44", "#55843a"][i % 3], "leaf"), [(r() - 0.5) * 1.6 * s, (2.8 + r() * 1.2) * s, (r() - 0.5) * 1.4 * s]));
  return g;
};
const tree = (seed: number, x: number, z: number, s: number) => {
  let o: THREE.Object3D;
  try { o = get("tree_oak_broad") ? meshOf("tree_oak_broad").build({ seed, lod: 1 }) : simpleTree(seed, s); } catch { o = simpleTree(seed, s); }
  o.position.set(x, 0, z); return o;
};

const CAMS: Record<string, CamKey> = {
  wide: { pos: [0.8, 1.6, 8.5], look: [-0.2, 2.9, -8], fov: 46 },
  low: { pos: [0.2, 0.9, 6.5], look: [0, 3.6, -8], fov: 50 },
};
const atmosView = (args: Record<string, unknown>): SceneSpec => {
  const wx = args.weather ? ((get(String(args.weather)) as { data?: WeatherX } | undefined)?.data) : undefined;
  const skyId = String(args.sky ?? wx?.sky ?? "sky_fair_cumulus"), skyData = (get(skyId) as { data?: SkyX } | undefined)?.data ?? { light: "day" as const };
  const useLayer = !args.legacy && !!skyData.layers;
  const sky: SkyX = useLayer ? { ...skyData, cloud: skyData.cloud ? { ...skyData.cloud, count: 0 } : undefined } : skyData;
  const frames = Number(args.frames ?? 60), cam = CAMS[String(args.cam ?? "wide")] ?? CAMS.wide;
  const layer = useLayer ? new SkyLayer(skyData, 3) : null;
  const L = LIGHTS[skyData.light], sun = sunDirOf(() => cam as never, 1, skyData.sun?.az ?? L.az, skyData.sun?.el ?? L.el);
  const snowy = (wx?.snowCover ?? 0) >= 0.5, holder = new THREE.Group(), ups: ((t: number) => void)[] = [];
  const build = () => {
    holder.add(plane(400, 400, snowy ? "mat_snow" : "mat_grass_lawn"));
    const path = plane(1.4, 14, "mat_stone_flagstone"); path.position.set(0.6, 0.015, -5); path.rotation.y = 0.08; holder.add(path);
    const h = house(); h.position.set(3.2, 0, -13); h.rotation.y = -0.35; holder.add(h);
    holder.add(tree(5, -9.5, -17, 1.1), tree(9, 9.5, -9, 0.9));
    const pond = meshOf("wat_lake").build({ seed: 4, lod: 1, params: { rx: 3.0, rz: 1.8, rocks: 5 } }); pond.position.set(-3.6, 0.025, -3.5); holder.add(pond);
    if (layer) holder.add(layer.obj);
    holder.traverse((o) => { if (typeof o.userData.update === "function") ups.push(o.userData.update); });
    return holder;
  };
  return {
    id: "atmos_view", light: skyData.light, look: skyData.light, frames, dof: 0, sky, weather: wx as WeatherData | undefined,
    build,
    cam: () => cam,
    update: (t, _f, c) => { for (const u of ups) u(t); layer?.update(t, c, sun, wx?.overcast ?? 0); },
    chars: (t) => [standOn("hero", "jen", -0.9, 1.2, 0.35, t, "neutral")],
  };
};
SCENES["atmos_view"] = atmosView;
