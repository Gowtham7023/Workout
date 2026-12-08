// Layered cloud system (atmosphere agent). EnvWorld today draws `SkyData.cloud.count` cards of ONE painted cumulus
// (videos/school/paint.ts cloudHD) spread evenly around 360 deg, so a 9:16 frame (horizontal FOV ~23 deg) usually sees
// 0-1 clouds. This module adds, WITHOUT changing EnvWorld:
//  - six original cloud painters: cumulus (lobe-shaded), puffs (fair-weather), bank (stratocumulus deck), cirrus
//    (wisps), storm (towering cumulonimbus with anvil and dark base), streaks (low sunset altostratus lit from below);
//  - SkyLayer: cards placed CAMERA-RELATIVE (like the P3 sun: around the scene camera's mean forward, frozen per scene)
//    and following the camera position, so every shot gets a composed sky; slow deterministic drift; overcast greying;
//    optional additive sun halo for golden / sunrise skies.
// Data: SkyX = SkyData + optional `layers` / `halo` (EnvWorld ignores the extra fields). Integration for the lead:
//   if (sky.layers) { this.skyLayer = new SkyLayer(sky); R.add(this.skyLayer.obj) } and skip the legacy cards; per frame
//   this.skyLayer.update(t, cam, sunDir, overcast). Previews here do exactly that (atmos/preview.ts).
import * as THREE from "three";
import { NOINK } from "../../videos/school/ink";
import { untone } from "../../videos/school/shade";
import type { SkyData } from "../scene/types";
import { rng, noise2, seedOf } from "../core/rand";
import { HEADLESS } from "../core/tex";

export type CloudType = "cumulus" | "puffs" | "bank" | "cirrus" | "storm" | "streaks";
export type CloudPal = { lit: string; mid: string; shade: string };
export type CloudLayerSpec = {
  type: CloudType; count: number;
  height: [number, number];   // card centre height range (m) at ~600 m distance (elevation ~ atan(h / d))
  size: [number, number];     // card width range (m)
  dist?: [number, number];    // distance range (default 520..760)
  spread?: number;            // half angle (deg) around the camera forward holding 75 % of the cards (default 40)
  pal?: CloudPal;             // default: SkyData.cloud palette
  opacity?: number; drift?: number; // drift in m/s sideways
};
export type SkyX = SkyData & { layers?: CloudLayerSpec[]; halo?: { color: string; size: number; k: number } };

// ---------------- painters ----------------
const TAU = Math.PI * 2;
type Lobe = { x: number; y: number; r: number };
const ctx2 = (W: number, H: number) => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; return { cv, g: cv.getContext("2d")! }; };
/** lobe-shaded cumulus family: silhouette in the belly tone, each lobe gets a lit crown offset toward the sun (up-left),
 *  a mid band, a cool belly in the lower third, soft flat base. */
const paintLobes = (g: CanvasRenderingContext2D, W: number, H: number, lobes: Lobe[], pal: CloudPal, base: number, soft = 1, flatBase = true) => {
  const layer = (dx: number, dy: number, k: number, col: string, blur: number) => {
    g.save(); g.filter = `blur(${blur * soft}px)`; g.fillStyle = col; g.beginPath();
    for (const l of lobes) { const x = l.x + dx * l.r, y = l.y + dy * l.r; g.moveTo(x + l.r * k, y); g.arc(x, y, l.r * k, 0, TAU); }
    g.fill(); g.restore();
  };
  layer(0, 0, 1.0, pal.shade, 5);
  layer(-0.04, -0.1, 0.92, pal.mid, 7);
  layer(-0.1, -0.24, 0.74, pal.lit, 9);                                        // sunlit crown (union = no bubble rims)
  // lobe definition: soft shade crescents on the lower-right inside each big lobe (source-atop, faint)
  const sc = new THREE.Color(pal.shade), rgb = (a: number) => `rgba(${Math.round(sc.r * 255)},${Math.round(sc.g * 255)},${Math.round(sc.b * 255)},${a})`;
  g.save(); g.globalCompositeOperation = "source-atop"; g.filter = `blur(${8 * soft}px)`;
  for (const l of lobes) {
    if (l.r < 50 || soft > 1.1) continue;
    const cx = l.x + l.r * 0.35, cy = l.y + l.r * 0.42, gr = g.createRadialGradient(cx, cy, 0, cx, cy, l.r * 0.7);
    gr.addColorStop(0, rgb(0.22)); gr.addColorStop(1, rgb(0));
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, l.r * 0.7, 0, TAU); g.fill();
  }
  g.restore();
  // cool belly: re-tint the bottom third toward the shade colour
  g.save(); g.globalCompositeOperation = "source-atop";
  const bg = g.createLinearGradient(0, base - H * 0.28, 0, base);
  bg.addColorStop(0, "rgba(0,0,0,0)"); bg.addColorStop(1, pal.shade); g.fillStyle = bg; g.globalAlpha = 0.75; g.fillRect(0, 0, W, H); g.restore();
  if (flatBase) {
    g.save(); g.globalCompositeOperation = "destination-in";
    const m = g.createLinearGradient(0, base - 16, 0, base + 8); m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = m; g.fillRect(0, 0, W, H); g.restore();
  }
};
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const painters: Record<CloudType, (seed: number, pal: CloudPal) => HTMLCanvasElement> = {
  cumulus: (seed, pal) => {
    const W = 1024, H = 512, { cv, g } = ctx2(W, H), r = rng(seed), base = 410, n = 7 + Math.floor(r() * 4), L: Lobe[] = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, rad = (55 + 105 * Math.sin(Math.PI * t) ** 0.8) * U(r, 0.75, 1.15); L.push({ x: 140 + t * 744 + U(r, -30, 30), y: base - rad * U(r, 0.3, 0.6), r: rad }); }
    for (let i = 0; i < Math.floor(n * 0.7); i++) { const t = U(r, 0.22, 0.78), rad = U(r, 55, 105); L.push({ x: 140 + t * 744, y: base - 140 - rad * U(r, 0.2, 0.75), r: rad }); }
    for (let i = 0; i < 3; i++) { const t = U(r, 0.35, 0.65), rad = U(r, 45, 80); L.push({ x: 140 + t * 744, y: base - 250 - rad * U(r, 0, 0.4), r: rad }); }
    paintLobes(g, W, H, L, pal, base); return cv;
  },
  puffs: (seed, pal) => {
    const W = 512, H = 256, { cv, g } = ctx2(W, H), r = rng(seed), base = 210, n = 4 + Math.floor(r() * 3), L: Lobe[] = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, rad = (30 + 55 * Math.sin(Math.PI * t)) * U(r, 0.8, 1.2); L.push({ x: 80 + t * 352 + U(r, -15, 15), y: base - rad * U(r, 0.35, 0.7), r: rad }); }
    L.push({ x: U(r, 200, 310), y: base - 95, r: U(r, 40, 62) });
    paintLobes(g, W, H, L, pal, base, 0.6); return cv;
  },
  bank: (seed, pal) => {
    const W = 1024, H = 256, { cv, g } = ctx2(W, H), r = rng(seed), base = 220, L: Lobe[] = [];
    for (let i = 0; i < 26; i++) { const t = i / 25, rad = U(r, 26, 60) * (0.5 + 0.5 * Math.sin(Math.PI * t) ** 0.5); L.push({ x: 30 + t * 964 + U(r, -12, 12), y: base - 35 - rad * U(r, 0.2, 0.9), r: rad }); }
    for (let i = 0; i < 12; i++) L.push({ x: U(r, 120, 900), y: base - 20, r: U(r, 30, 48) });
    paintLobes(g, W, H, L, pal, base, 1.2); return cv;
  },
  cirrus: (seed, pal) => {
    const W = 1024, H = 256, { cv, g } = ctx2(W, H), r = rng(seed);
    g.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const x = U(r, 80, 640), y = U(r, 70, 190), len = U(r, 200, 360), bend = U(r, -30, 30);
      for (const [lw, al, bl, col] of [[U(r, 26, 40), 0.22, 14, pal.mid], [U(r, 9, 16), 0.45, 6, pal.lit]] as [number, number, number, string][]) {
        g.save(); g.filter = `blur(${bl}px)`; g.strokeStyle = col; g.globalAlpha = al; g.lineWidth = lw;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len * 0.5, y + bend, x + len, y - bend * 0.5); g.stroke(); g.restore();
      }
    }
    return cv;
  },
  storm: (seed, pal) => {
    const W = 1024, H = 1024, { cv, g } = ctx2(W, H), r = rng(seed), base = 900, L: Lobe[] = [];
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, rad = (70 + 90 * Math.sin(Math.PI * t)) * U(r, 0.8, 1.15); L.push({ x: 120 + t * 784, y: base - rad * 0.5, r: rad }); }
    for (let k = 1; k < 7; k++) { const y = base - 110 - k * 95, w = 230 - k * 12 + (k > 4 ? (k - 4) * 120 : 0); for (let i = 0; i < 4; i++) L.push({ x: 512 + U(r, -w, w) * 0.8, y: y + U(r, -30, 30), r: U(r, 70, 120) * (k > 4 ? 0.8 : 1) }); }
    for (let i = 0; i < 10; i++) L.push({ x: 512 + U(r, -380, 380), y: base - 700 + U(r, -20, 20), r: U(r, 40, 70) });  // anvil
    paintLobes(g, W, H, L, pal, base, 1.3);
    g.save(); g.globalCompositeOperation = "source-atop"; const dg = g.createLinearGradient(0, base - 260, 0, base);
    dg.addColorStop(0, "rgba(0,0,0,0)"); dg.addColorStop(1, "rgba(20,24,34,0.55)"); g.fillStyle = dg; g.fillRect(0, 0, W, H); g.restore();
    return cv;
  },
  streaks: (seed, pal) => {
    const W = 1024, H = 256, { cv, g } = ctx2(W, H), r = rng(seed);
    for (let i = 0; i < 7; i++) {
      const x = U(r, 120, 620), y = U(r, 70, 190), w = U(r, 220, 420), h = U(r, 10, 24);
      g.save(); g.filter = `blur(${U(r, 4, 8)}px)`; g.globalAlpha = U(r, 0.6, 0.95);
      g.fillStyle = pal.shade; g.beginPath(); g.ellipse(x + w / 2, y, w / 2, h, 0, 0, TAU); g.fill();
      g.fillStyle = pal.lit; g.beginPath(); g.ellipse(x + w / 2 + 6, y + h * 0.45, w / 2 * 0.92, h * 0.45, 0, 0, TAU); g.fill();   // lit from BELOW (sun under the deck)
      g.restore();
    }
    void noise2; return cv;
  },
};
const ASPECT: Record<CloudType, number> = { cumulus: 2, puffs: 2, bank: 4, cirrus: 4, storm: 1, streaks: 4 };
const texCache = new Map<string, THREE.Texture>();
export const cloudTex = (type: CloudType, variant: number, pal: CloudPal) => {
  const k = `${type}_${variant}_${pal.lit}_${pal.mid}_${pal.shade}`; let t = texCache.get(k);
  if (!t) { t = new THREE.CanvasTexture(painters[type](seedOf(type, variant, 7), pal)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(k, t); }
  return t;
};

const haloTex = () => {
  let t = texCache.get("halo"); if (t) return t;
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.12, "rgba(255,255,255,0.45)"); gr.addColorStop(0.45, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); t = new THREE.CanvasTexture(c); texCache.set("halo", t); return t;
};

// ---------------- SkyLayer ----------------
type Card = { m: THREE.Mesh; az: number; d: number; h: number; drift: number; op: number };
export class SkyLayer {
  obj = new THREE.Group();
  private cards: Card[] = [];
  private fwdAz: number | null = null;
  private halo: THREE.Sprite | null = null;
  constructor(public sky: SkyX, seed = 1) {
    if (HEADLESS()) return;
    const base = sky.cloud ?? { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" };
    (sky.layers ?? []).forEach((L, li) => {
      const r = rng(seedOf(seed, L.type, li)), pal = L.pal ?? { lit: base.lit, mid: base.mid, shade: base.shade }, nv = L.type === "storm" ? 2 : 4;
      for (let i = 0; i < L.count; i++) {
        const tex = cloudTex(L.type, i % nv, pal), w = U(r, L.size[0], L.size[1]);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false, opacity: L.opacity ?? 1 }));
        m.scale.set(w * (r() < 0.5 ? -1 : 1), w / ASPECT[L.type], 1); m.layers.set(NOINK); m.renderOrder = -0.8 + li * 0.01; m.frustumCulled = false;
        const sp = THREE.MathUtils.degToRad(L.spread ?? 40), inner = i / L.count < 0.75;
        const az = inner ? (r() * 2 - 1) * sp : (r() * 2 - 1) * Math.PI;
        const [d0, d1] = L.dist ?? [520, 760];
        this.cards.push({ m, az, d: U(r, d0, d1), h: U(r, L.height[0], L.height[1]), drift: (L.drift ?? 1.2) * (0.7 + 0.6 * r()), op: L.opacity ?? 1 });
        this.obj.add(m);
      }
    });
    if (sky.halo) {
      this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: untone(sky.halo.color).multiplyScalar(sky.halo.k), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
      this.halo.layers.set(NOINK); this.halo.renderOrder = -0.6; this.halo.frustumCulled = false; this.obj.add(this.halo);
    }
  }
  /** t seconds; cam = render camera; sunDir = world direction to the sun; overcast 0..1 greys and dims the cards */
  update(t: number, cam: THREE.PerspectiveCamera, sunDir?: THREE.Vector3, overcast = 0) {
    if (this.fwdAz === null) { const f = new THREE.Vector3(); cam.getWorldDirection(f); this.fwdAz = Math.atan2(f.x, f.z); }
    const grey = new THREE.Color(1.1, 1.1, 1.1).lerp(new THREE.Color(0.78, 0.8, 0.85), overcast * 0.8);
    for (const c of this.cards) {
      const a = this.fwdAz + c.az + (c.drift * t) / c.d;
      c.m.position.set(cam.position.x + Math.sin(a) * c.d, c.h, cam.position.z + Math.cos(a) * c.d);
      c.m.lookAt(cam.position.x, c.h, cam.position.z);
      const mm = c.m.material as THREE.MeshBasicMaterial; mm.color.copy(grey); mm.opacity = c.op;
    }
    if (this.halo && sunDir && this.sky.halo) {
      this.halo.position.copy(cam.position).addScaledVector(sunDir, 880);
      this.halo.scale.setScalar(2 * 880 * Math.tan(THREE.MathUtils.degToRad(this.sky.halo.size))); this.halo.visible = overcast < 0.5;
    }
  }
}

/** the P3 camera-relative sun direction exactly as EnvWorld.sunFor() computes it (for halos / glints in helpers) */
export const sunDirOf = (cam: (f: number) => { pos: number[]; look: number[] }, frames: number, az: number, el: number) => {
  let fx = 0, fz = 0;
  for (let f = 0; f < frames; f += Math.max(1, Math.floor(frames / 12))) { const c = cam(f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], l = Math.hypot(x, z) || 1; fx += x / l; fz += z / l; }
  const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
  const A = THREE.MathUtils.degToRad(az), E = THREE.MathUtils.degToRad(el);
  const hx = fx * Math.cos(A) - fz * Math.sin(A), hz = fz * Math.cos(A) + fx * Math.sin(A);
  return new THREE.Vector3(hx * Math.cos(E), Math.sin(E), hz * Math.cos(E)).normalize();
};
