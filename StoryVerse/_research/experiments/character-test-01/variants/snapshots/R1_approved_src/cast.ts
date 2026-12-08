// The Wrong School cast as lit flat sprites (same machinery as the bridge short: pooled canvases, cardShade cards,
// contact blobs, NOINK layer). stage() says who stands where, doing what, in shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, pushupKid, fxBurst, fxShadow, fxContact, fxThought, fxSwirl, fxBubbles, Outfit, Expr, FrontOpts, SideOpts, INK, SKINS } from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, BATH, ROOM, DINER, GATE, HALL, BX, BZ0, BZ1, RZ, sway, kidZ, carX, pushK, liftK, SWING0 } from "./story";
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
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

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
/** round 2 (lighting test): characters cast real shadows from sun-facing proxies, so the day tail blob is dropped */
export const REAL_CARD_SHADOW = { on: false };
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" && !REAL_CARD_SHADOW.on) {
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

export type Stage = { places: Place[]; fx: FxPlace[]; chars?: import("./char/actor").CharPlace[] };

// ---------------- our cast ----------------
const HAIR = "#221a1f", ASIAN = "#f3cfa6";
const JEN: Outfit = { jacket: "#5f9ed6", pants: "#2f3f66", boots: "#f1ede4", hat: "hair", hair: HAIR, skin: ASIAN, build: "kid" };
const BRO: Outfit = { jacket: "#e0a03a", pants: "#55463a", boots: "#4a3426", hat: "hair", hair: HAIR, skin: ASIAN, build: "kid" };
const UNCLE: Outfit = { jacket: "#7a5a3a", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#2a2226", skin: "#efc9a0" };
const HEAD: Outfit = { jacket: "#4a4e5a", pants: "#30333c", boots: INK, hat: "hair", hair: "#8a8a90", moustache: "#6a6a70", skin: SKINS[0], build: "stout" };
const TOUGH: Outfit[] = [
  { jacket: "#3b5b9a", pants: "#3d4440", boots: "#4a3426", hat: "cap", cap: "#c0353a", skin: SKINS[0] },
  { jacket: "#b0413e", pants: "#3b5b9a", boots: "#3a2a20", hat: "hair", hair: "#a0522d", skin: SKINS[2] },
  { jacket: "#5d7a3a", pants: "#4a4a52", boots: INK, hat: "hair", hair: "#3a2a20", skin: SKINS[3] },
  { jacket: "#7a6a5a", pants: "#3b5b9a", boots: "#4a3426", hat: "cap", cap: "#2f5f6a", skin: SKINS[1] },
  { jacket: "#8c3b4a", pants: "#3d4440", boots: "#3a2a20", hat: "hair", hair: "#d9b26a", skin: SKINS[0] },
];
const ROOMIE: Outfit = { jacket: "#ece8dc", pants: "#3b5b9a", boots: "#4a3426", hat: "hair", hair: "#6a4a2a", skin: "#f0c8a0", scars: true };
const DAD: Outfit = { jacket: "#5a6070", pants: "#3b3f52", boots: "#2a2226", hat: "hair", hair: HAIR, skin: ASIAN };
const MOM: Outfit = { jacket: "#e8d8c0", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: HAIR, skin: ASIAN, dress: "#c25a7a" };
const TEEN: Outfit = { jacket: "#a8c8e8", pants: "#2f3f66", boots: INK, hat: "cap", cap: "#f7f4ec", skin: ASIAN, apron: "#f7f4ec" };
const JEN93: Outfit = { jacket: "#4a5a78", pants: "#2f3f66", boots: INK, hat: "hair", hair: HAIR, skin: ASIAN };
const PAL1: Outfit = { jacket: "#8c3b4a", pants: "#3d4440", boots: INK, hat: "hair", hair: "#7a5a3a", skin: SKINS[0], moustache: "#7a5a3a" };
const PAL2: Outfit = { jacket: "#5d7a3a", pants: "#3d4440", boots: INK, hat: "hair", hair: "#3a2a20", skin: SKINS[2] };
const GIRLS: Outfit[] = [
  { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#3a2a20", skin: SKINS[1], dress: "#3f6fb5" },
  { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#f4f1ea", hat: "hair", hair: "#d9b26a", skin: SKINS[0], dress: "#d9a441" },
  { jacket: "#2f8a7a", pants: "#3b3f52", boots: "#f4f1ea", hat: "hair", hair: HAIR, skin: SKINS[3], dress: "#c25a7a" },
];

const F = (t: number) => Math.round(t * FPS);
const who = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const W_JEN = who(1, JEN, "jen"), W_BRO = who(2, BRO, "bro"), W_UNCLE = who(3, UNCLE, "uncle"), W_HEAD = who(4, HEAD, "head");
const W_ROOMIE = who(6, ROOMIE, "roomie"), W_DAD = who(7, DAD, "dad"), W_MOM = who(8, MOM, "mom"), W_TEEN = who(9, TEEN, "teen");
const W_J93 = who(10, JEN93, "j93"), W_P1 = who(11, PAL1, "p1"), W_P2 = who(12, PAL2, "p2");
const FRONT = { side: false, mirror: false };

/** a standing character facing the camera, with a contact blob */
const stand = (out: Stage, cam: CamInfo, w: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, scale = 1, shadow = true) => {
  out.places.push(person(cam, w, x, y, z, FRONT, { mode: "stand", blink: lidAt(t, w.i), ...fo }, {}, scale));
  if (shadow) blob(out, x, y, z, scale);
};
/** a walker: side view when the walk crosses the frame, else front; phase from distance walked */
const walker = (out: Stage, cam: CamInfo, w: Who, x: number, y: number, z: number, dx: number, dz: number, dist: number, expr: Expr, t: number, scale = 1, extra: Partial<FrontOpts> = {}) => {
  const v = viewOf(cam, x, z, dx, dz), phase = q(((dist / 0.8) / 2) % 1, 24);
  out.places.push(person(cam, w, x, y, z, v, { mode: "stroll", phase, expr, blink: lidAt(t, w.i), ...extra }, { mode: "march", phase, expr, blink: lidAt(t, w.i), stride: 0.8 * Math.max(0.3, v.fs), stomp: 1 }, scale));
  blob(out, x, y, z, scale);
};
const fxAt = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot });

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = F(t);
  LNAME = s.light;
  findSun(cam, SUN);
  const B = BATH, R = ROOM, Dn = DINER, G = GATE;
  if (id === 1) {
    stand(out, cam, W_JEN, B[0] + 1.0, B[1], B[2] - 1.75, { expr: f < 150 ? "stern" : "nervous", prop: ["hold", "brush"], facing: f < 150 ? -1 : 0, headTilt: f < 150 ? -6 : 0 }, t);
  } else if (id === 3 || id === 4) {
    const shock = id === 4;
    const ue: Expr = shock ? "nervous" : f >= 368 ? "grin" : "smile";
    stand(out, cam, W_UNCLE, G[0] - 1.5, D0, G[2] + 3.8, { expr: ue, prop: f < 368 && !shock ? ["hold", "point"] : null, facing: 1 }, t);
    stand(out, cam, W_JEN, G[0] - 0.25, D0, G[2] + 4.3, { expr: shock ? "shock" : "smile", prop: ["hold", "suitcase"] }, t);
    stand(out, cam, W_BRO, G[0] + 0.7, D0, G[2] + 4.1, { expr: shock ? "shock" : "smile_closed", prop: ["hold", "suitcase"] }, t, 1.08);
    if (id === 3 && f >= 391) {
      const u = smooth((f - 391) / 8);
      fxAt(out, "thought", 600, 520, (p) => fxThought(p), G[0] - 0.55, D0 + 2.55, G[2] + 3.9, 1.45 * u + 0.01, 1.25 * u + 0.01);
    }
    if (id === 4 && f >= 458) {
      // the troubled kids on the dorm porch, the headmaster in front
      const spots: [number, number][] = [[-3.2, 5.6], [-1.6, 5.2], [0.4, 5.4], [2.0, 5.1], [3.5, 5.7]];
      const ex: Expr[] = ["stern", "grin", "stern", "smile", "stern"];
      spots.forEach(([x, z], i) => stand(out, cam, who(20 + i, TOUGH[i], "tough" + i), x, D0 + 0.55, z, { expr: ex[i], facing: (x < 0 ? 1 : -1) as -1 | 1 }, t, 1.06));
      stand(out, cam, W_HEAD, 0.2, D0, 8.2, { expr: "stern" }, t, 1.05);
    }
  } else if (id === 5) {
    if (f < 571) {
      const jobs: ["mop" | "bucket" | "brush" | "leaves", number, number, number, number][] = [["bucket", -5, 13, 1, 0], ["mop", 3, 11.5, -1, 0], ["leaves", -1, 15, 0.7, -0.7], ["bucket", 5.5, 15.5, -0.6, -0.8]];
      jobs.forEach(([k, x0, z0, dx, dz], i) => {
        const d = 1.1 * (t - 521 / FPS), n = Math.hypot(dx, dz);
        walker(out, cam, who(20 + i, TOUGH[i], "tough" + i), x0 + (dx / n) * d, D0, z0 + (dz / n) * d, dx, dz, d, "stern", t, 1.04, { prop: ["hold", k] });
      });
    } else {
      const spots: [number, number][] = [[-38.5, 20.5], [-41, 18], [-37.5, 15.5], [-43, 22.5]];
      spots.forEach(([x, z], i) => stand(out, cam, who(20 + i, TOUGH[i], "tough" + i), x, D0, z, { expr: i % 2 ? "stern" : "neutral", prop: ["hold", "leaves"], facing: 0 }, t, 1.06));
    }
  } else if (id === 6) {
    stand(out, cam, W_JEN, B[0] - 2.2, B[1], B[2] - 1.3, { expr: f < 662 ? "neutral" : "nervous", prop: ["hold", "mop"] }, t);
  } else if (id === 7) {
    const z = kidZ(t), u = 0;
    void u;
    const x = deckXAt(z, t), y = deckYAt(z, t);
    const d = 0.75 * Math.max(0, t - 717 / FPS);
    const v = viewOf(cam, x, z, 0, -1);
    const phase = q(((d / 0.8) / 2) % 1, 24);
    out.places.push({ ...person(cam, W_JEN, x, y, z, v, { mode: "stroll", phase, expr: "neutral", blink: lidAt(t, 1) }, { mode: "march", phase, expr: "neutral", blink: lidAt(t, 1), stride: 0.6 * Math.max(0.3, v.fs), stomp: 1 }), roll: deckRollAt(z, t) });
    const laugh = t >= SWING0;
    const bul: [number, number, number][] = [[BX - 1.5, BZ1 + 0.9, 1], [BX + 1.5, BZ1 + 1.3, -1], [BX - 1.4, BZ0 - 1.0, 1], [BX + 1.6, BZ0 - 1.3, -1]];
    bul.forEach(([bx, bz, fc], i) => stand(out, cam, who(30 + i, TOUGH[(i + 1) % 5], "tough" + ((i + 1) % 5)), bx + (laugh ? 0.25 * Math.sin(2 * Math.PI * 0.85 * (t - SWING0) + i) : 0), D0, bz,
      { expr: laugh ? (i % 2 ? "laugh" : "grin") : "smile", facing: fc as -1 | 1, wave: laugh ? 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.85 * (t - SWING0) + i) : undefined }, t, 1.05));
  } else if (id === 8) {
    const enter = f < 945;
    stand(out, cam, W_JEN, R[0] + 0.5, R[1], R[2] - 0.4, { expr: f < 919 ? "smile" : "nervous", prop: ["hold", "suitcase"], facing: -1 }, t);
    const ex: Expr = f >= 1067 ? "dazed" : enter ? "stern" : "stern";
    stand(out, cam, W_ROOMIE, R[0] - 1.6, R[1], R[2] - 1.3, { expr: ex, prop: f >= 1062 ? ["hold", "bookOpen"] : null, facing: 1 }, t, 1.12);
    if (f >= 1067) fxAt(out, `swirl${q((t * 1.2) % 1, 24)}`, 300, 300, (p) => fxSwirl(p, q((t * 1.2) % 1, 24)), R[0] - 1.6, R[1] + 2.45, R[2] - 1.2, 0.55, 0.55);
  } else if (id === 9) {
    const swap = f >= 1172;
    if (f < 1202) {
      stand(out, cam, W_JEN, R[0] + 0.35, R[1], R[2] - 0.6, { expr: "grin", prop: ["hold", swap ? "lunch" : "lunchbox"], facing: -1 }, t);
      stand(out, cam, W_ROOMIE, R[0] - 0.9, R[1], R[2] - 1.0, { expr: "grin", prop: ["hold", swap ? "lunchbox" : "lunch"], facing: 1 }, t, 1.12);
    } else if (f < 1269) {
      stand(out, cam, W_JEN, R[0] + 0.2, R[1], R[2] - 0.6, { expr: "smile", facing: -1 }, t);
      stand(out, cam, W_ROOMIE, R[0] - 1.2, R[1], R[2] - 1.0, { expr: "relief_open", prop: ["hold", "bookOpen"], facing: 1 }, t, 1.12);
    } else {
      const k = q(liftK(t), 20);
      stand(out, cam, W_JEN, R[0] + 0.25, R[1], R[2] - 0.5, { expr: k > 0.6 ? "pained" : "stern", prop: ["hold", "barbell", k] }, t);
      stand(out, cam, W_ROOMIE, R[0] - 1.25, R[1], R[2] - 1.0, { expr: "grin", prop: ["hold", "point"], facing: 1 }, t, 1.12);
    }
  } else if (id === 10) {
    const k = q(pushK(t), 20), light = light2D(cam, false), lid = lidAt(t, 1);
    out.places.push({ key: `pushup|${k}|${q(light)}|${lid}`, x: R[0] + 0.1, y: R[1], z: R[2] - 0.5, draw: (p) => pushupKid(p, JEN, k, k > 0.6 ? "pained" : "stern", light, lid), size: [1080, 1800, 1.8] });
    blob(out, R[0] + 0.3, R[1], R[2] - 0.5, 1.4);
  } else if (id === 11) {
    const cx = carX(t), out1 = f >= 1478;
    stand(out, cam, W_JEN, G[0] - 0.4, D0, G[2] + 3.3, { expr: out1 ? "relief_open" : "smile", facing: -1 }, t);
    stand(out, cam, W_BRO, G[0] + 0.5, D0, G[2] + 3.1, { expr: out1 ? "relief" : "smile", facing: -1 }, t, 1.08);
    if (out1) {
      const u = smooth((f - 1478) / 14);
      stand(out, cam, W_DAD, cx + 1.0 - 0.8 * u, D0, G[2] + 6.2 - 1.6 * u, { expr: "relief", wave: f >= 1496 ? undefined : 0.6, facing: 1 }, t);
      stand(out, cam, W_MOM, cx + 2.1 - 0.8 * u, D0, G[2] + 6.6 - 1.6 * u, { expr: "relief_open", facing: 1 }, t);
    }
  } else if (id === 12) {
    stand(out, cam, W_TEEN, Dn[0] - 5.0, Dn[1], Dn[2] - 2.5, { expr: f < 1568 ? "neutral" : "smile", prop: ["hold", "plate"] }, t, 1.0, false);
    fxAt(out, `bubbles${q((t * 0.6) % 1, 24)}`, 400, 400, (p) => fxBubbles(p, q((t * 0.6) % 1, 24)), Dn[0] - 4.35, Dn[1] + 1.12, Dn[2] - 1.75, 0.55, 0.55);
  } else if (id === 13) {
    const plan = f >= 1743, boom = f >= 1808;
    const y = Dn[1] - 0.22;
    stand(out, cam, W_P1, Dn[0] + 1.55, y, Dn[2] - 3.0, { expr: boom ? "grin" : plan ? "smile" : "smile_closed", prop: plan ? null : ["hold", "mug"], facing: 1 }, t, 1, false);
    stand(out, cam, W_J93, Dn[0] + 2.5, y, Dn[2] - 3.1, { expr: boom ? "laugh" : plan ? "grin" : "smile", prop: plan ? ["hold", "napkin"] : ["hold", "mug"] }, t, 1, false);
    stand(out, cam, W_P2, Dn[0] + 3.45, y, Dn[2] - 3.0, { expr: boom ? "relief_open" : plan ? "smile" : "smile", prop: plan ? null : ["hold", "mug"], facing: -1 }, t, 1, false);
    if (boom && f < 1808 + 14) {
      const u = q((f - 1808) / 14, 30);
      fxAt(out, `chipburst${u}`, 500, 500, (p) => fxBurst(p, u, "#d6ff8a", 12), Dn[0] + 2.5, Dn[1] + 0.98, Dn[2] - 2.55, 0.75, 0.75);
    }
  } else if (id === 14) {
    const H = HALL;
    GIRLS.forEach((o, i) => {
      const d = 0.9 * (t - 1838 / FPS) + i * 1.6;
      const x = H[0] - 6 + d * 0.95, z = H[2] + 9.5 - d * 0.32;
      if (x < H[0] - 0.5 && f < 2001) walker(out, cam, who(40 + i, o, "girl" + i), x, D0, z, 0.95, -0.32, d, i === 1 ? "grin" : "smile", t, 0.94);
    });
    if (f >= 1990) stand(out, cam, W_JEN, H[0] - 0.2, D0, H[2] + 8.0, { expr: f < 2044 ? "neutral" : "smile_closed", prop: ["hold", "mop"], headTilt: f < 2044 ? 0 : -4 }, t);
  }
  return out;
};

import { deckX as deckXAt, deckY as deckYAt, deckRoll as deckRollAt } from "./story";
void clamp01; void RZ; void BZ0; void sway; void D0;
export type { V3 };
export { FPS, SU as SU_CARD };
