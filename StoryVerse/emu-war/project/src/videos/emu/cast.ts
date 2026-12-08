// The Wrong School cast as lit flat sprites (same machinery as the bridge short: pooled canvases, cardShade cards,
// contact blobs, NOINK layer). stage() says who stands where, doing what, in shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, emuSide, emuFront, EmuOpts, fxBurst, fxPuff, fxSplash, fxShadow, fxContact, fxPigeon, fxCoins, fxShield, fxBalloon, Outfit, Expr, FrontOpts, SideOpts, INK, SKINS } from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, HOUSE, ROAD_Z, FENCE_Z, TENT, GUN_HIDE, ROCK, RUST, truckX, chaseEmuX } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1200, 2000, 2.0] : d < 6.5 ? [840, 1400, 1.4] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

export type Stage = { places: Place[]; fx: FxPlace[] };

// ---------------- our cast ----------------
const KHAKI = "#a08a5c", KPANTS = "#7a6a48";
const SOLDIER = (skin: string, extra: Partial<Outfit> = {}): Outfit => ({ jacket: KHAKI, pants: KPANTS, boots: "#4a3426", hat: "slouch", skin, belt: "#6b5a3a", buttons: "#c9b27a", ...extra });
const MAJOR = SOLDIER(SKINS[0], { moustache: "#6a4a2a", build: "stout", buttons: "#e8c45a" });
const G1 = SOLDIER(SKINS[1]), G2 = SOLDIER(SKINS[2]);
const CAMMAN: Outfit = { jacket: "#5a6070", pants: "#3b3f52", boots: "#2a2226", hat: "cap", cap: "#4a4e5a", skin: SKINS[0] };
const FARMER: Outfit = { jacket: "#3f6fb5", pants: "#3b5b9a", boots: "#5a3b2a", hat: "straw", skin: SKINS[1], moustache: "#8a6a4a" };
const OFFICIAL: Outfit = { jacket: "#2e2a36", pants: "#2e2a36", boots: INK, hat: "tophat", skin: SKINS[0] };
const F = (t: number) => Math.round(t * FPS);
const who = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const W_MAJ = who(1, MAJOR, "maj"), W_G1 = who(2, G1, "g1"), W_G2 = who(3, G2, "g2"), W_CAM = who(4, CAMMAN, "cam"), W_FARM = who(5, FARMER, "farm"), W_OFF = who(6, OFFICIAL, "off");
const FRONT = { side: false, mirror: false };
const stand = (out: Stage, cam: CamInfo, w: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, scale = 1, shadow = true) => {
  out.places.push(person(cam, w, x, y, z, FRONT, { mode: "stand", blink: lidAt(t, w.i), ...fo }, {}, scale));
  if (shadow) blob(out, x, y, z, scale);
};
const fxAt = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });

// ---------------- emus ----------------
const EMU_SEEDS = 5;
/** one emu card: side view when it moves across the frame (mirrored to run left), front view when facing the lens */
const emu = (out: Stage, cam: CamInfo, i: number, x: number, z: number, dx: number, dz: number, mode: EmuOpts["mode"], phase: number, t: number, opts: { smug?: boolean; front?: boolean; scale?: number; y?: number } = {}) => {
  const sc = opts.scale ?? 1, y = opts.y ?? D0;
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / sc;
  const [w, h, k] = tier(d);
  const moving = Math.hypot(dx, dz) > 1e-6;
  const v = moving ? viewOf(cam, x, z, dx, dz) : { side: false, mirror: false, fs: 1 };
  const front = opts.front || !moving || !v.side;
  const mirror = !front && v.mirror;
  const light = light2D(cam, mirror), blink = lidAt(t, 200 + i), seed = (i % EMU_SEEDS) + 1;
  const eo: EmuOpts = { mode: front && mode === "run" ? "walk" : mode, phase: q(phase % 1, 16), blink, seed, light, smug: opts.smug };
  out.places.push({ key: `emu|${front ? "F" : "S"}|${fkey(eo)}`, x, y, z, scale: sc, mirror, size: [w, h, k],
    draw: (p) => (front ? emuFront(p, eo) : emuSide(p, eo)) });
  blob(out, x, y, z, sc * 1.1);
};
const hh2 = (i: number, s: number) => { const v = Math.sin(i * 91.7 + s * 47.3) * 43758.5453; return v - Math.floor(v); };
/** a flock around (cx, cz): n birds scattered in an ellipse, moving along (dx, dz) at speed v since t0 */
const flock = (out: Stage, cam: CamInfo, t: number, n: number, cx: number, cz: number, rx: number, rz: number, dx: number, dz: number, v: number, t0: number, mode: EmuOpts["mode"], base = 0, smug = false) => {
  const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  for (let i = 0; i < n; i++) {
    const a = hh2(i + base, 1) * Math.PI * 2, r = Math.sqrt(hh2(i + base, 2));
    const sp = v * (0.85 + 0.3 * hh2(i + base, 3)), dist = sp * Math.max(0, t - t0);
    const x = cx + Math.cos(a) * r * rx + ux * dist, z = cz + Math.sin(a) * r * rz + uz * dist;
    const ph = (dist / (mode === "run" ? 2.6 : 1.1)) + hh2(i + base, 4);
    emu(out, cam, i + base, x, z, v ? ux : 0, v ? uz : 0, mode, ph, t, { smug });
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = F(t);
  LNAME = s.light;
  findSun(cam, SUN);
  if (id === 1) {
    if (f < 170) {
      stand(out, cam, W_G1, 17.2, D0, 32.6, { expr: "nervous", facing: 1 }, t);
      stand(out, cam, W_G2, 18.6, D0, 33.6, { expr: "shock", facing: 1 }, t);
      stand(out, cam, W_MAJ, 16.1, D0, 31.2, { expr: "stern", prop: ["hold", "point"], facing: 1 }, t, 1.02);
      flock(out, cam, t, 30, 29, 58, 9, 6, -1, 0.15, 1.6, 0, "run", 0);
    } else {
      emu(out, cam, 3, 26, 48, 0, 0, "stand", 0, t, { smug: f >= 182, front: true });
      flock(out, cam, t, 10, 27, 60, 10, 4, 1, 0, 1.5, fr0(170), "walk", 40);
    }
  } else if (id === 2) {
    if (f < 320) {
      stand(out, cam, W_FARM, -19.6, D0, 0.6, { expr: "smile_closed", prop: ["hold", "leaves"] }, t);
    } else if (f < 368) {
      flock(out, cam, t, 70, 40, 95, 26, 9, -0.25, -1, 5.5, fr0(320), "run", 60);
    } else {
      flock(out, cam, t, 9, 35.5, 39.5, 2.6, 2.4, 0, 0, 0, 0, "peck", 130);
      stand(out, cam, W_FARM, 30.4, D0, 34.2, { expr: "shock", facing: 1 }, t);
    }
  } else if (id === 3) {
    if (f < 551) {
      stand(out, cam, W_MAJ, -0.6, D0, 9.8, { expr: "stern", headTilt: 4 }, t, 1.03);
      if (f >= 456) stand(out, cam, W_G1, 0.6, D0, 9.9, { expr: "smile" }, t);
      if (f >= 462) stand(out, cam, W_G2, 1.55, D0, 9.7, { expr: "grin" }, t);
    } else {
      stand(out, cam, W_CAM, 3.4, D0, 10.4, { expr: "smile_closed", facing: 1 }, t);
    }
  } else if (id === 4) {
    stand(out, cam, W_G1, 15.7, D0, 15.2, { expr: "stern", facing: 1 }, t);
    stand(out, cam, W_G2, 16.9, D0, 15.6, { expr: "nervous", facing: 1 }, t);
    flock(out, cam, t, 26, 24, 80, 8, 6, 0.1, 1, 4.5, fr0(595), "run", 140);
  } else if (id === 5) {
    const fire = f >= 773;
    stand(out, cam, W_G1, 20.4, D0 - 0.45, 30.4, { expr: f >= 817 ? "shock" : fire ? "grin" : "stern", facing: 1 }, t, 1, false);
    stand(out, cam, W_G2, 21.6, D0 - 0.45, 30.6, { expr: f >= 817 ? "shock" : "nervous", facing: -1 }, t, 1, false);
    if (f < 817) flock(out, cam, t, 24, 23, 58, 5, 5, -0.05, -1, f < 773 ? 1.2 : 0.4, fr0(663), "walk", 170);
    else flock(out, cam, t, 24, 23, 58 - 1.2 * (773 - 663) / FPS - 0.4 * 44 / FPS, 7, 5, 0.3, 1, 7, fr0(817), "run", 170);
    if (fire && f < 817) {
      const u = q(((f - 773) % 4) / 4, 4);
      fxAt(out, `flash${u}`, 500, 500, (p) => fxBurst(p, u, "#fff3b0", 8, 30, 160), GUN_HIDE[0] + 0.15, D0 + 0.55, GUN_HIDE[2] + 1.15, 0.6, 0.6);
      for (let k = 0; k < 4; k++) { const v = q(((f - 773 + k * 5) % 20) / 20, 10); fxAt(out, `dust${v}`, 400, 400, (p) => fxPuff(p, v), 22 + k * 2.6, D0 + 0.5, 47 + (k % 2) * 3, 1.2, 1.2, 0, true); }
    }
    if (f >= 817 && f < 845) { const v = q((f - 817) / 28, 14); fxAt(out, `jam${v}`, 400, 400, (p) => fxPuff(p, v), GUN_HIDE[0] - 0.2, D0 + 0.8, GUN_HIDE[2] + 0.2, 0.9, 0.9, 0, true); }
  } else if (id === 6) {
    const x = truckX(f);
    stand(out, cam, W_G1, x - 1.2, D0 + 1.05, ROAD_Z, { expr: f >= 898 ? "shock" : "stern" }, t, 1, false);
    for (let i = 0; i < 12; i++) {
      const ex = chaseEmuX(f, i), ez = ROAD_Z + 3.2 + (i % 3) * 0.5;
      emu(out, cam, 220 + i, ex, ez, 1, 0, "run", (ex - (-46)) / 2.6 + hh2(i, 7), t);
    }
  } else if (id === 7) {
    if (f < 1051) {
      out.places.push(person(cam, W_G1, 29.2, D0, -6.6, FRONT, { mode: "sit", expr: "dazed", blink: lidAt(t, 2) }, {}));
      out.places.push(person(cam, W_G2, 31.9, D0, -6.8, FRONT, { mode: "sit", expr: "pained", blink: lidAt(t, 3) }, {}));
      stand(out, cam, W_MAJ, 30.6, D0, -8.0, { expr: "nervous" }, t, 1.02);
    } else {
      for (let i = 0; i < 9; i++) emu(out, cam, 260 + i, -12 + i * 1.3, FENCE_Z + 1.2 + (i % 2) * 0.5, 0, 0, "stand", 0, t, { front: true, smug: i % 3 === 0 });
    }
  } else if (id === 8) {
    if (f < 1187) stand(out, cam, W_MAJ, 30.2, D0, -8.2, { expr: f < 1152 ? "smile" : "smile_closed", prop: ["hold", "book"] }, t, 1.02);
    else for (let i = 0; i < 15; i++) emu(out, cam, 300 + i, 40 + (i % 5) * 2, 31 + Math.floor(i / 5) * 2.2 + (i % 2) * 0.3, 0, 0, "stand", 0, t, { front: true, smug: true });
  } else if (id === 9) {
    if (f < 1373) {
      for (let i = 0; i < 14; i++) emu(out, cam, 340 + i, 42.2 + (i % 5) * 0.75, 35 + Math.floor(i / 5) * 0.9 + (i % 2) * 0.2, 0, 0, "stand", 0, t, { front: true });
    } else if (f < 1427) {
      const u = Math.max(0, t - 1380 / FPS);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + 0.2, d = 1.5 + 9 * u, x = 44 + Math.cos(a) * d, z = 36 + Math.sin(a) * d;
        emu(out, cam, 360 + i, x, z, Math.cos(a), Math.sin(a), "run", d / 2.6 + hh2(i, 9), t);
      }
    } else {
      const thrown = f >= 1440, landed = f >= 1558;
      stand(out, cam, W_G2, -15.0, D0, 4.8, { expr: landed ? "nervous" : "grin", wave: thrown && f < 1470 ? 1 : undefined, facing: -1 }, t);
      if (thrown && !landed) {
        const u = (f - 1440) / (1558 - 1440);
        fxAt(out, "balloon", 160, 200, (p) => fxBalloon(p), -15.2 - 2.2 * u, D0 + 2.0 + 2.6 * Math.sin(Math.PI * u) - 1.5 * u, 4.2 - 2.4 * u, 0.32, 0.4, u * 4);
      }
      if (landed && f < 1558 + 20) { const v = q((f - 1558) / 20, 20); fxAt(out, `splash${v}`, 800, 800, (p) => fxSplash(p, v), -17.4, D0 + 0.6, 1.8, 1.8, 1.8); }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, gone = Math.max(0, t - 1504 / FPS);
        const x = -17.4 + Math.cos(a) * (0.6 + 0.4 * hh2(i, 2)) + Math.cos(a) * 9 * gone, z = 1.8 + Math.sin(a) * (0.5 + 0.3 * hh2(i, 3)) + Math.sin(a) * 6 * gone;
        const y = D0 + 0.15 + (gone > 0 ? 6 * gone + 1.5 * gone * gone : 0);
        const flap = gone > 0 ? q(0.5 + 0.5 * Math.sin(t * 30 + i), 6) : 0.5;
        if (y < D0 + 14) fxAt(out, `pigeon${flap}`, 200, 140, (p) => fxPigeon(p, flap), x, y, z, 0.42, 0.29, 0);
      }
    }
  } else if (id === 10) {
    if (f < 1642) {
      stand(out, cam, W_G1, truckX(f) - 1.2, D0 + 1.05, ROAD_Z, { expr: "stern" }, t, 1, false);
      flock(out, cam, t, 16, -8, 22, 8, 4, 0, 0, 0, 0, "stand", 400);
    } else if (f < 1699) {
      stand(out, cam, W_MAJ, 29.9, D0, -5.6, { expr: "nervous", facing: 1 }, t, 1.02);
      emu(out, cam, 430, 32.4, -5.4, 0, 0, "stand", 0, t, { front: true, smug: true });
    } else {
      const z = 47 - 0.9 * Math.max(0, t - 1699 / FPS);
      emu(out, cam, 440, 40, z, 0, -1, "walk", (47 - z) / 1.1, t, { front: true });
      flock(out, cam, t, 6, 40, 52, 5, 2, 0, -1, 0.9, fr0(1699), "walk", 450);
    }
  } else if (id === 11) {
    stand(out, cam, W_FARM, -19.9, D0, 0.6, { expr: f >= 1851 ? "laugh" : "smile", facing: 1 }, t);
    stand(out, cam, W_OFF, -18.7, D0, 0.9, { expr: "smile_closed", wave: f >= 1840 && f < 1870 ? 0.4 : undefined, facing: -1 }, t);
    if (f >= 1851) fxAt(out, "coins", 300, 200, (p) => fxCoins(p), -19.9, D0 + 1.0, 1.1, 0.42, 0.28);
  } else if (id === 12) {
    if (f < 2014) {
      fxAt(out, "shield", 400, 480, (p) => fxShield(p), ROCK[0] - 1.1, D0 + 2.2, ROCK[2] - 0.6, 1.25, 1.5);
      emu(out, cam, 500, ROCK[0] + 0.15, ROCK[2], 0, 0, "proud", 0, t, { front: true, smug: f >= 1946, y: D0 + 1.05 });
    } else {
      fxAt(out, "perch", 200, 140, (p) => fxPigeon(p, 0.5), RUST[0] + 0.05, D0 + 0.74, RUST[2] + 0.05, 0.36, 0.25);
      flock(out, cam, t, 5, RUST[0] - 4, RUST[2] - 9, 5, 2, 1, 0, 0.7, fr0(2014), "walk", 520);
    }
  }
  return out;
};
const fr0 = (f: number) => f / FPS;
void ROAD_Z; void HOUSE; void TENT; void clamp01; void smooth; void bodySide; void fxShadow; void fxContact;
export type { V3 };
export { FPS, SU as SU_CARD };
