// Weather effects (lead file, extended by the atmosphere agent; class interface kept: new WeatherFx(data), .obj,
// .update(t, cam)). Deterministic: every particle / card / flash is a pure function of (instance seed, time).
//  - particles: rain streaks (tapered, aligned to their fall velocity, facing the camera), snow (soft round flakes,
//    flutter, size spread), dust (fine grit streaks + big drifting haze puffs), leaves (leaf cut-outs, autumn colours,
//    tumbling). They live in a world-periodic volume whose window sits AHEAD of the camera (a 9:16 frustum is narrow),
//    so a moving camera never sees them swim; particles closer than ~1 m fade out.
//  - rain splashes (WeatherX.splash): small expanding rings on the ground (y = this.ground(x, z), default 0).
//  - mist (WeatherX.mist): soft low bands following the camera (fog / blizzard / sandstorm / storm).
//  - lightning (data.lightning): forked bolt card in the sky + flash. The flash multiplies the P3 TONE lit / shade
//    colours for a few frames AFTER EnvWorld set them (EnvWorld calls weather.update after its tone block) = the same
//    compatible multipliers sky presets use, transiently.
import * as THREE from "three";
import { NOINK } from "../../videos/school/ink";
import { TONE, untone } from "../../videos/school/shade";
import { rng } from "../core/rand";
import type { WeatherData } from "../scene/types";
import type { WeatherX } from "./weather";

const HL = () => typeof document === "undefined" || !!(globalThis as { __ENV_HEADLESS?: boolean }).__ENV_HEADLESS;
const texCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, W: number, H: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (HL()) return null;
  let t = texCache.get(key);
  if (!t) { const c = document.createElement("canvas"); c.width = W; c.height = H; draw(c.getContext("2d")!); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texCache.set(key, t); }
  return t;
};
const TEX = {
  rain: () => canvasTex("wx_rain", 16, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,0.85)"); gr.addColorStop(1, "rgba(255,255,255,0.2)"); g.fillStyle = gr; g.beginPath(); g.ellipse(8, 64, 3.2, 63, 0, 0, Math.PI * 2); g.fill(); }),
  snow: () => canvasTex("wx_snow", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }),
  grit: () => canvasTex("wx_grit", 64, 16, (g) => { const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.6, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(32, 8, 31, 2.5, 0, 0, Math.PI * 2); g.fill(); }),
  leaf: () => canvasTex("wx_leaf", 64, 64, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(32, 3); g.bezierCurveTo(56, 14, 58, 44, 32, 61); g.bezierCurveTo(6, 44, 8, 14, 32, 3); g.fill(); g.strokeStyle = "rgba(120,90,60,0.9)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 60); g.stroke(); }),
  ring: () => canvasTex("wx_ring", 64, 64, (g) => { g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.stroke(); }),
  band: () => canvasTex("wx_band", 256, 64, (g) => { const im = g.createImageData(256, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const u = x / 256, v = y / 64, top = 0.35 + 0.15 * Math.sin(u * 17) * Math.sin(u * 5.3); const a = Math.max(0, Math.min(1, (1 - Math.abs(v - 0.55) / top) * 1.4)) * Math.sin(Math.PI * u) ** 0.7; const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } g.putImageData(im, 0, 0); }),
  puff: () => canvasTex("wx_puff", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,0.8)"); gr.addColorStop(0.5, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }),
};
const basic = (tex: THREE.Texture | null, color: THREE.Color, opacity: number, extra: Partial<THREE.MeshBasicMaterialParameters> = {}) =>
  new THREE.MeshBasicMaterial({ map: tex ?? undefined, color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: true, ...extra });

const LEAF_COLS = ["#c86a2a", "#d99a3a", "#a8502a", "#b8873a", "#8a6a2a"];
export class WeatherFx {
  obj = new THREE.Group();
  /** ground height under rain splashes (set by a location; default flat 0) */
  ground: (x: number, z: number) => number = () => 0;
  private parts: THREE.InstancedMesh | null = null;
  private splash: THREE.InstancedMesh | null = null;
  private haze: THREE.InstancedMesh | null = null;
  private mist: THREE.InstancedMesh | null = null;
  private bolt: THREE.Mesh | null = null;
  private seeds: Float32Array;
  private n: number;
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private e = new THREE.Euler();
  private fwd = new THREE.Vector3(); private ax = new THREE.Vector3(); private rt = new THREE.Vector3(); private tc = new THREE.Vector3(); private nz = new THREE.Vector3();
  constructor(private w: WeatherData) {
    const X = w as WeatherX, P = w.particles, type = P?.type, r = rng(911);
    this.n = P ? Math.round(P.density * (type === "rain" ? 2600 : type === "snow" ? 2000 : type === "dust" ? 1400 : 260)) : 0;
    this.seeds = new Float32Array(Math.max(1, this.n) * 5); for (let i = 0; i < this.seeds.length; i++) this.seeds[i] = r();
    const fogish = w.kind === "fog" || w.kind === "mist";
    if (P && this.n > 0) {
      const tex = type === "rain" ? TEX.rain() : type === "snow" ? TEX.snow() : type === "dust" ? (fogish ? TEX.snow() : TEX.grit()) : TEX.leaf();
      const col = type === "rain" ? untone("#c9d3e0") : type === "snow" ? untone("#f4f7fb") : type === "dust" ? untone(fogish ? "#e8ecef" : "#d8b486") : new THREE.Color(1, 1, 1);
      const op = type === "rain" ? 0.5 : type === "snow" ? 0.95 : type === "dust" ? (fogish ? 0.35 : 0.55) : 1;
      this.parts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), basic(tex, col, op, type === "leaves" ? { alphaTest: 0.4, transparent: false, depthWrite: true } : {}), this.n);
      if (type === "leaves") { const c = new THREE.Color(); for (let i = 0; i < this.n; i++) this.parts.setColorAt(i, untone(LEAF_COLS[i % LEAF_COLS.length], c)); }
      this.prep(this.parts, 4);
      if (type === "dust" && !fogish) { this.haze = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), basic(TEX.puff(), untone(w.fogColor ?? "#d6ac78"), 0.28), 40); this.prep(this.haze, 3); }
    }
    if (X.splash && type === "rain") { this.splash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(TEX.ring(), untone("#dfe6ee"), 0.55), 260); this.prep(this.splash, 3); }
    if (X.mist) { this.mist = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), basic(TEX.band(), untone(X.mist.color), X.mist.opacity), X.mist.count); this.prep(this.mist, 3); }
    if (w.lightning) {
      this.bolt = new THREE.Mesh(boltGeo(rng(77)), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.3, 3.8), transparent: true, opacity: 1, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      this.bolt.layers.set(NOINK); this.bolt.frustumCulled = false; this.bolt.renderOrder = -0.7; this.obj.add(this.bolt);
    }
  }
  private prep(m: THREE.InstancedMesh, order: number) { m.frustumCulled = false; m.layers.set(NOINK); m.renderOrder = order; this.obj.add(m); }
  /** flash envelope 0..1 at time t (double strike, deterministic schedule) */
  flash(t: number) {
    if (!this.w.lightning) return 0;
    const every = (this.w as WeatherX).lightningEvery ?? 4, k = Math.floor(t / every), ph = t - k * every, t0 = every * (0.35 + 0.4 * ((k * 0.618) % 1));
    const a = ph - t0; if (a < 0 || a > 0.45) return 0;
    return Math.max(Math.exp(-a * 22), a > 0.16 ? Math.exp(-(a - 0.16) * 14) * 0.8 : 0);
  }
  update(t: number, cam: THREE.PerspectiveCamera) {
    const P = this.w.particles, wind = this.w.wind ?? 0.3, B = 14, BY = 11;
    cam.getWorldDirection(this.fwd); this.fwd.y = 0; this.fwd.normalize();
    const cx = cam.position.x + this.fwd.x * B * 0.42, cz = cam.position.z + this.fwd.z * B * 0.42, y0 = cam.position.y - BY * 0.45;
    const wrap = (v: number, c: number, L: number) => c - L / 2 + ((((v - (c - L / 2)) % L) + L) % L);
    if (this.parts && P) {
      const type = P.type, slant = P.slant ?? wind * 0.35, sz = P.size;
      const fall = type === "rain" ? 9 * P.speed : type === "snow" ? 1.1 * P.speed : type === "dust" ? 0.12 * P.speed : 0.9 * P.speed;
      const wdx = 1, wdz = 0.25, wl = Math.hypot(wdx, wdz);
      for (let i = 0; i < this.n; i++) {
        const a = this.seeds[i * 5], b = this.seeds[i * 5 + 1], c = this.seeds[i * 5 + 2], d = this.seeds[i * 5 + 3], e = this.seeds[i * 5 + 4];
        const f = fall * (0.8 + 0.4 * d);
        const drift = type === "dust" || type === "leaves" ? (type === "dust" ? 7 : 3) * wind * (0.7 + 0.6 * e) : slant * f;
        let y = BY - ((t * f + b * BY) % BY);
        if (type === "dust") y = (b * BY * 0.6 + 0.4 * Math.sin(t * 0.7 + d * 9)) % BY;
        if (type === "leaves") y = BY * 0.6 - ((t * f + b * BY * 0.6) % (BY * 0.6)) + 0.5 * Math.sin(t * 2 + d * 7);
        const fl = type === "snow" ? 0.35 * Math.sin(t * 1.3 + d * 20) + 0.2 * Math.sin(t * 2.9 + e * 13) : 0;
        const wx = wrap(a * 997 + t * drift * (wdx / wl) + fl, cx, B), wz = wrap(c * 991 + t * drift * (wdz / wl) + fl * 0.6, cz, B);
        this.p.set(wx, y0 + y, wz);
        const dc = this.p.distanceTo(cam.position), near = THREE.MathUtils.smoothstep(dc, 0.8, 2.2);
        if (type === "rain") {
          this.ax.set(drift * (wdx / wl), -f, drift * (wdz / wl)).normalize();     // fall velocity axis
          this.tc.copy(cam.position).sub(this.p).normalize();
          this.rt.crossVectors(this.ax, this.tc).normalize(); this.nz.crossVectors(this.rt, this.ax);
          this.m4.makeBasis(this.rt, this.ax, this.nz); this.q.setFromRotationMatrix(this.m4);
          const len = 0.62 * sz * (0.6 + 0.8 * e) * near;
          this.s.set(0.016 * sz * (0.7 + 0.6 * a) * near, len, 1);
        } else if (type === "leaves") {
          this.e.set(t * (2 + 3 * d) + d * 10, t * (1.5 + 2 * a) + a * 10, t * (1 + e) + b * 10); this.q.setFromEuler(this.e);
          const s = 0.07 * sz * (0.7 + 0.6 * e) * near; this.s.set(s, s, s);
        } else if (type === "dust") {
          this.q.copy(cam.quaternion);
          const fog = this.w.kind === "fog" || this.w.kind === "mist", s = (fog ? 0.05 : 0.18) * sz * (0.5 + e) * near;
          this.s.set(s, fog ? s : s * 0.12, 1);
        } else {
          this.q.copy(cam.quaternion);
          const s = 0.05 * sz * (0.5 + 1.0 * e * e) * near; this.s.set(s, s, 1);
        }
        this.parts.setMatrixAt(i, this.m4.compose(this.p, this.q, this.s));
      }
      this.parts.instanceMatrix.needsUpdate = true;
    }
    if (this.splash) {
      for (let i = 0; i < this.splash.count; i++) {
        const a = this.seeds[(i * 5) % this.seeds.length], b = this.seeds[(i * 5 + 1) % this.seeds.length], k = (t * 2.2 + b) % 1;
        const cyc = Math.floor(t * 2.2 + b), h = Math.sin((i + 1) * 12.9898 + cyc * 78.233) * 43758.5453, u = h - Math.floor(h), v = (h * 7.13) % 1;
        const x = wrap(cx + (u - 0.5) * B * 0.9 + a, cx, B * 0.9), z = wrap(cz + (v - 0.5) * B * 0.9, cz, B * 0.9), s = 0.06 + k * 0.22;
        this.p.set(x, this.ground(x, z) + 0.02, z); this.q.identity(); this.s.set(s, 1, s * 0.8);
        this.splash.setMatrixAt(i, this.m4.compose(this.p, this.q, this.s.multiplyScalar(1 - k * 0.2)));
      }
      (this.splash.material as THREE.MeshBasicMaterial).opacity = 0.5;
      this.splash.instanceMatrix.needsUpdate = true;
    }
    const cards = (m: THREE.InstancedMesh, hR: [number, number], wR: [number, number], spd: number, near: number, far: number) => {
      for (let i = 0; i < m.count; i++) {
        const a = this.seeds[(i * 5 + 2) % this.seeds.length], b = this.seeds[(i * 5 + 3) % this.seeds.length], c = this.seeds[(i * 5 + 4) % this.seeds.length];
        const dist = near + (far - near) * a, side = (b - 0.5) * dist * 0.9 + ((t * spd * (0.6 + c)) % (dist * 0.9)) - dist * 0.45;
        const rx = -this.fwd.z, rz = this.fwd.x;
        const x = cam.position.x + this.fwd.x * dist + rx * (((side % (dist * 0.9)) + dist * 0.9) % (dist * 0.9) - dist * 0.45);
        const z = cam.position.z + this.fwd.z * dist + rz * (((side % (dist * 0.9)) + dist * 0.9) % (dist * 0.9) - dist * 0.45);
        const wdt = wR[0] + (wR[1] - wR[0]) * c * (dist / far + 0.5);
        this.p.set(x, this.ground(x, z) + hR[0] + (hR[1] - hR[0]) * b, z);
        this.q.setFromAxisAngle(this.ax.set(0, 1, 0), Math.atan2(cam.position.x - x, cam.position.z - z)); this.s.set(wdt, wdt * 0.22, 1);
        m.setMatrixAt(i, this.m4.compose(this.p, this.q, this.s));
      }
      m.instanceMatrix.needsUpdate = true;
    };
    const X = this.w as WeatherX;
    if (this.mist && X.mist) cards(this.mist, X.mist.height, [10, 26], 0.6 + wind * 2.5, X.mist.near ?? 5, X.mist.far ?? 45);
    if (this.haze) cards(this.haze, [0.5, 5], [6, 16], 2 + wind * 6, 3, 30);
    if (this.bolt) {
      const fl = this.flash(t), every = X.lightningEvery ?? 4, k = Math.floor(t / every);
      this.bolt.visible = fl > 0.25;
      if (this.bolt.visible) {
        const ang = ((k * 0.37) % 1 - 0.5) * 0.5, d = 420, x = cam.position.x + Math.sin(Math.atan2(this.fwd.x, this.fwd.z) + ang) * d, z = cam.position.z + Math.cos(Math.atan2(this.fwd.x, this.fwd.z) + ang) * d;
        this.bolt.position.set(x, 0, z); this.bolt.lookAt(cam.position.x, 0, cam.position.z); this.bolt.scale.set(k % 2 ? -1 : 1, 1, 1);
        (this.bolt.material as THREE.MeshBasicMaterial).opacity = Math.min(1, fl * 1.4);
      }
      if (fl > 0) { TONE.uLitCol.value.multiplyScalar(1 + 0.9 * fl); TONE.uShadeCol.value.multiplyScalar(1 + 2.2 * fl); }
    }
  }
}
/** forked lightning bolt as a flat ribbon (local: base at y = 0 ... top at y ~ 160, width in x) */
const boltGeo = (r: () => number) => {
  const pos: number[] = [], idx: number[] = [];
  const strand = (x0: number, y0: number, x1: number, y1: number, w: number, n: number) => {
    let px = x0, py = y0; const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = i === 0 ? x0 : x0 + (x1 - x0) * t + (r() - 0.5) * 16 * (1 - t * 0.3), y = y0 + (y1 - y0) * t, ww = w * (1 - t * 0.6);
      pos.push(x - ww, y, 0, x + ww, y, 0); if (i > 0) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } px = x; py = y;
    }
    return [px, py];
  };
  strand(0, 170, 10, 20, 1.6, 14);
  strand(-2 + (r() - 0.5) * 6, 120, -30, 70, 0.9, 6);
  strand(4, 90, 26, 45, 0.7, 5);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
};
