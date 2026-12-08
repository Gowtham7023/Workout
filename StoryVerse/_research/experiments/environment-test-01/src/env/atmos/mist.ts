// Mist / haze helpers (atmospheric perspective that the P3 fog alone cannot give: low ground mist, valley haze,
// waterfall spray, dust walls). Soft camera-facing cards on the NOINK layer, colours are on-screen targets (untone).
// Everything is a pure function of time t (deterministic).
//   mistLayer(opts)  -> { obj, update(t) }  : drifting horizontal bands of soft cards over an area (locations, fog preset)
//   sprayCards(opts) -> { obj, update(t) }  : puffing spray cards around a point (waterfall plunge, surf)
//   softTex(kind)                            : cached soft alpha textures ("puff" round, "band" wide, "streak")
import * as THREE from "three";
import { NOINK } from "../../videos/school/ink";
import { untone } from "../../videos/school/shade";
import { rng, noise2 } from "../core/rand";
import { HEADLESS } from "../core/tex";

const texCache = new Map<string, THREE.Texture>();
/** soft white textures with alpha: "puff" (lumpy round), "band" (wide soft strip with lumpy top), "streak" (horizontal wisp) */
export const softTex = (kind: "puff" | "band" | "streak", seed = 1): THREE.Texture | null => {
  if (HEADLESS()) return null;
  const key = kind + seed; let t = texCache.get(key);
  if (t) return t;
  const W = kind === "puff" ? 128 : 256, H = kind === "puff" ? 128 : 64;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!, im = g.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H; let a = 0;
    if (kind === "puff") { const r = Math.hypot(u - 0.5, v - 0.5) * 2, n = noise2(u * 5, v * 5, seed) * 0.5 + noise2(u * 11, v * 11, seed + 3) * 0.25; a = Math.max(0, 1 - r / (0.65 + n * 0.5)); a = a * a * (3 - 2 * a); }
    else if (kind === "band") { const top = 0.25 + 0.35 * noise2(u * 6, 0.5, seed); const vv = 1 - v; a = Math.min(1, Math.max(0, (top - Math.abs(vv - 0.4) * 0.9) * 2.2)) * Math.sin(Math.PI * u) ** 0.6; a *= 0.75 + 0.25 * noise2(u * 14, v * 4, seed + 9); }
    else { const c = 0.5 + 0.12 * Math.sin(u * 9 + seed); a = Math.max(0, 1 - Math.abs(v - c) * 4.5) * Math.sin(Math.PI * u) ** 0.8 * (0.6 + 0.4 * noise2(u * 20, v * 3, seed)); }
    const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(Math.min(1, a) * 255);
  }
  g.putImageData(im, 0, 0);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; texCache.set(key, t);
  return t;
};

const cardMat = (tex: THREE.Texture | null, color: string, opacity: number, fog = true) => {
  const m = new THREE.MeshBasicMaterial({ color: untone(color), transparent: true, opacity, depthWrite: false, fog });
  if (tex) m.map = tex;
  return m;
};
/** camera-facing (yaw only, or full) billboard via onBeforeRender: deterministic, no per-frame update needed */
const billboard = (o: THREE.Mesh, full = false) => {
  o.onBeforeRender = (_r, _s, cam) => {
    if (full) o.quaternion.copy(cam.quaternion);
    else { const p = o.getWorldPosition(new THREE.Vector3()); o.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0); }
  };
};

export type MistOpts = {
  area: [number, number, number, number];   // x0, z0, x1, z1 (local metres)
  height?: [number, number];                // band centre heights above y = 0
  count?: number; size?: [number, number];  // card width range (m)
  color?: string; opacity?: number; drift?: number; seed?: number;
  ground?: (x: number, z: number) => number;
};
/** drifting low mist bands over an area: soft wide cards with a fading bottom (no visible ground intersection) */
export const mistLayer = (o: MistOpts) => {
  const obj = new THREE.Group(), r = rng(o.seed ?? 7), n = o.count ?? 18, [x0, z0, x1, z1] = o.area;
  const [h0, h1] = o.height ?? [0.4, 2.2], [s0, s1] = o.size ?? [8, 18], gr = o.ground ?? (() => 0);
  const items: { m: THREE.Mesh; x: number; z: number; y: number; ph: number; sp: number; op: number }[] = [];
  for (let i = 0; i < n; i++) {
    const w = s0 + (s1 - s0) * r(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.22), cardMat(softTex("band", 1 + (i % 3)), o.color ?? "#dfe6ea", 0));
    m.layers.set(NOINK); m.renderOrder = 3; billboard(m); obj.add(m);
    const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r();
    items.push({ m, x, z, y: h0 + (h1 - h0) * r() + gr(x, z), ph: r() * 10, sp: (0.25 + r() * 0.5) * (o.drift ?? 1), op: (o.opacity ?? 0.5) * (0.6 + 0.4 * r()) });
  }
  const update = (t: number) => {
    for (const it of items) {
      const dx = ((it.x - x0 + t * it.sp) % (x1 - x0) + (x1 - x0)) % (x1 - x0), x = x0 + dx;
      const edge = Math.min(1, dx / 4, (x1 - x0 - dx) / 4);                    // fade in / out at the wrap
      it.m.position.set(x, it.y + 0.15 * Math.sin(t * 0.3 + it.ph), it.z);
      (it.m.material as THREE.MeshBasicMaterial).opacity = it.op * Math.max(0, edge) * (0.85 + 0.15 * Math.sin(t * 0.4 + it.ph));
    }
  };
  update(0); obj.userData.update = update; obj.userData.keep = true;
  return { obj, update };
};

export type SprayOpts = { at: [number, number, number]; radius?: number; count?: number; size?: [number, number]; rise?: number; color?: string; opacity?: number; seed?: number };
/** puffing spray around a point (waterfall plunge pool, rocks in rapids, surf): cards grow, rise and fade on a loop */
export const sprayCards = (o: SprayOpts) => {
  const obj = new THREE.Group(), r = rng(o.seed ?? 11), n = o.count ?? 10, R = o.radius ?? 1.5, [s0, s1] = o.size ?? [1.6, 3.2];
  const items: { m: THREE.Mesh; a: number; d: number; ph: number; s: number; sp: number }[] = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cardMat(softTex("puff", 1 + (i % 4)), o.color ?? "#eef3f4", 0));
    m.layers.set(NOINK); m.renderOrder = 4; billboard(m, true); obj.add(m);
    items.push({ m, a: r() * Math.PI * 2, d: R * Math.sqrt(r()), ph: r(), s: s0 + (s1 - s0) * r(), sp: 0.35 + r() * 0.3 });
  }
  const update = (t: number) => {
    for (const it of items) {
      const k = (t * it.sp + it.ph) % 1, s = it.s * (0.55 + 0.8 * k);
      it.m.position.set(o.at[0] + Math.cos(it.a) * it.d * (1 + 0.5 * k), o.at[1] + k * (o.rise ?? 1.6) + s * 0.3, o.at[2] + Math.sin(it.a) * it.d * (1 + 0.5 * k));
      it.m.scale.set(s, s, 1);
      (it.m.material as THREE.MeshBasicMaterial).opacity = (o.opacity ?? 0.55) * Math.sin(Math.PI * k) ** 1.2;
    }
  };
  update(0); obj.userData.update = update; obj.userData.keep = true;
  return { obj, update };
};
