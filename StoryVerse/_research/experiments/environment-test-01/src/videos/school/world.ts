// The Wrong School: one three.js scene with every place of the film. Outdoors: a Kentucky valley (rolling wooded
// hills, a river with a rope footbridge, the white clapboard dorm, a chapel, a red tobacco barn and field, the gate and
// road, Huang Hall for 2019). Indoors (floating high above the valley, never seen from outside): the dorm bathroom,
// the bedroom, the diner. Plus the airliner over the clouds and the parents' car. update(id, f, camera) poses it all.
import { lt } from "./lighttest";
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, STYLES, addVeg, setSight, Strand, quad } from "./build";
import { rep, ctex, planksHD, beamHD, grassHD, waterNear, waterFar, cloudHD, rng } from "./paint";
import { Pen } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, REAL_CARD_SHADOW, Stage, CamInfo } from "./cast";
import { CharSystem } from "./char/actor";
import { installSoftShadows, penK } from "./softshadow";
import { CARD_K } from "./cardshade";
{ const L0 = lt(); if (L0.pcss) installSoftShadows({ cap: L0.pcssCap, bs: L0.pcssBS, ft: L0.pcssFT, noise: L0.pcssNoise, minTex: 1.0, gmax: 3 }); }
/** round 2: invisible sun-facing copy of a character card that only writes the shadow map */
// three copies the OBJECT material's map / alphaTest / side into the depth material, so each proxy needs its own
// invisible material that carries the card texture (double-sided, alpha-tested)
const proxyMat = () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, alphaTest: 0.5, side: THREE.DoubleSide });

import {
  FPS, D0, SHOTS, ShotDef, V3, camAt, BATH, ROOM, DINER, TOILET_X, RZ, RW, BX, BZ0, BZ1, HALL, GATE, FIELD, PLANE_Y,
  planeX, carX, deckX, deckY, deckRoll, bridgeU, sway,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// ---------------- painted textures for the new places ----------------
const tileTex = (key: string, a: string, b: string, n: number, grout = "#9aa6a8") => ctex(key, 512, 512, (g, r) => {
  const s = 512 / n;
  g.fillStyle = grout; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    g.fillStyle = (x + y) % 2 ? a : b;
    g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
    g.fillStyle = `rgba(255,255,255,${0.05 + 0.08 * r()})`; g.fillRect(x * s + 4, y * s + 4, s * 0.5, 3);
  }
});
/** bathroom wall: glazed tiles to 1.4 m, cream paint above, a high frosted window every 4 m (texture = 4 x 3.2 m) */
const bathWall = () => ctex("bathWall", 512, 410, (g, r) => {
  const m = 128; // px per m
  g.fillStyle = "#efe6cf"; g.fillRect(0, 0, 512, 410);
  const ty = 410 - 1.4 * m;
  g.fillStyle = "#8fa9a0"; g.fillRect(0, ty, 512, 410 - ty);
  const s = 0.2 * m;
  for (let y = ty; y < 410; y += s) for (let x = 0; x < 512; x += s) {
    g.fillStyle = r() < 0.5 ? "#b9d3c6" : "#b2cdc0"; g.fillRect(x + 1.5, y + 1.5, s - 3, s - 3);
  }
  g.fillStyle = "#6f8f86"; g.fillRect(0, ty - 6, 512, 8);
  // frosted window
  g.fillStyle = "#f7f2e8"; g.fillRect(170, 30, 172, 100);
  g.fillStyle = "#cfe3ec"; g.fillRect(180, 40, 152, 80);
  g.fillStyle = "#f7f2e8"; g.fillRect(254, 40, 4, 80);
  g.strokeStyle = "rgba(60,45,40,.5)"; g.lineWidth = 2; g.strokeRect(170, 30, 172, 100);
});
/** bedroom wall: pale yellow, wainscot, texture = 4 x 3 m */
const roomWall = () => ctex("roomWall", 512, 384, (g, r) => {
  g.fillStyle = "#ecdcaa"; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,120,70,${0.03 + 0.03 * r()})`; g.beginPath(); g.arc(r() * 512, r() * 384, 10 + 30 * r(), 0, 7); g.fill(); }
  g.fillStyle = "#a9794c"; g.fillRect(0, 384 - 115, 512, 115);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(60,35,20,.35)"; g.fillRect(x, 384 - 115, 2, 115); }
  g.fillStyle = "#8a5e3a"; g.fillRect(0, 384 - 122, 512, 9);
});
/** diner wall: cream over a red band and chrome strip (texture = 4 x 3 m) */
const dinerWall = () => ctex("dinerWall", 512, 384, (g) => {
  g.fillStyle = "#f2e6cc"; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#c9373a"; g.fillRect(0, 384 - 128, 512, 128);
  g.fillStyle = "#d9dde0"; g.fillRect(0, 384 - 134, 512, 8);
  g.fillStyle = "#f3c13a"; g.fillRect(0, 384 - 150, 512, 10);
});
const woodFloor = () => { const t = planksHD(); return rep(t, 3, 3); };
const fuselageTex = () => ctex("fuselage", 1024, 256, (g) => {
  g.fillStyle = "#f4f2ec"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#3f6fb5"; g.fillRect(0, 150, 1024, 22);
  g.fillStyle = "#d6453c"; g.fillRect(0, 176, 1024, 8);
  g.fillStyle = "#2a3550";
  for (let x = 120; x < 900; x += 34) { g.beginPath(); g.ellipse(x, 118, 9, 13, 0, 0, 7); g.fill(); }
  g.fillStyle = "#cfd6dc"; g.fillRect(0, 200, 1024, 56);
});
const doorTex = () => ctex("doorWood", 256, 512, (g) => {
  g.fillStyle = "#8a5a34"; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = "rgba(40,20,10,.5)"; g.lineWidth = 6;
  g.strokeRect(30, 30, 196, 200); g.strokeRect(30, 270, 196, 210);
  g.fillStyle = "#d9b04a"; g.beginPath(); g.arc(210, 270, 12, 0, 7); g.fill();
});
const barnTex = () => ctex("barnRed", 512, 512, (g, r) => {
  g.fillStyle = "#a8402f"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 28) { g.fillStyle = "rgba(40,10,5,.35)"; g.fillRect(x, 0, 3, 512); g.fillStyle = `rgba(255,200,170,${0.05 * r()})`; g.fillRect(x + 4, 0, 10, 512); }
});
const soilTex = () => ctex("soil", 512, 512, (g, r) => {
  g.fillStyle = "#8a6440"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = "#74512f"; g.fillRect(0, y, 512, 22); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(60,40,20,${0.2 * r()})`; g.fillRect(r() * 512, r() * 512, 4, 3); }
});
const dirtTex = () => ctex("dirt", 512, 512, (g, r) => {
  g.fillStyle = "#c4a072"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,90,60" : "240,220,190"},${0.15 * r()})`; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + 5 * r(), 0, 7); g.fill(); }
});

// ---------------- terrain ----------------
/** ground height: flat valley floor, rolling hills beyond ~70 m, the river channel along z = RZ */
export const groundY = (x: number, z: number) => {
  const r = Math.hypot(x * 0.9, z + 6);
  const k = Math.max(0, Math.min(1, (r - 62) / 120)) ** 1.4;
  let h = D0 + k * (24 + 11 * Math.sin(x * 0.021 + 0.7) + 8 * Math.sin(z * 0.027 + 1.9) + 5 * Math.sin((x + z) * 0.05));
  const dz = Math.abs(z - RZ), half = RW / 2;
  if (dz < half + 2.5) {
    const bed = D0 - 2.4, kk = dz < half ? 0 : (dz - half) / 2.5;
    h = Math.min(h, bed + (D0 - bed) * (kk * kk * (3 - 2 * kk)));
  }
  return h;
};
const terrainGeo = (x0: number, x1: number, z0: number, z1: number, n: number, uvScale: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, n, n);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, groundY(x, z));
    uv.setXY(i, x / uvScale, z / uvScale);
  }
  g.computeVertexNormals();
  return g;
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** vertical wall quad from (x0, z0) to (x1, z1), y0..y1, normal to the left of the direction of travel */
const wallQ = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, u: number, v: number) =>
  quad(V(x0, y0, z0), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z0), u, v);

/** every lens position of the film looking at its subject (houses and trees in the way are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) {
    if (s.place !== "campus") continue;
    for (let f = s.a - 8; f < s.b + 8; f += 3) {
      const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
      const fw = look.clone().sub(o), len = fw.length();
      fw.normalize();
      const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
      const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
      for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
        out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
    }
  }
  return out;
};

const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 2: { az: 110, el: 40 }, 3: { az: 135 }, 4: { az: 140 }, 5: { az: 130 }, 11: { az: 130 }, 14: { az: 125, el: 12 } };
const PLANKS = 34;

/** Phase 9 hooks (character-test-01): optional camera / staging overrides for the character lab and the new cast */
export type WorldOverride = { cam?: (f: number) => { pos: V3; look: V3; fov: number; roll?: number }; stage?: (id: number, t: number, cam: CamInfo) => Stage };
export class World {
  override: WorldOverride | null = null;
  chars: CharSystem | null = null;
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private proxies = new Map<Actor, THREE.Mesh>();
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private lowClouds: THREE.Mesh[] = [];
  private hall = new THREE.Group();
  private plane = new THREE.Group();
  private car = new THREE.Group();
  private planks: THREE.InstancedMesh;
  private ropes: Strand[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    // ---- sky + light (as the bridge short) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    // cloud deck around the airliner (shot 2): big soft cards below and beside the flight line
    const cr = rng(41);
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.12, 1.12, 1.12), transparent: true, depthWrite: false, fog: false }));
      const w = 40 + cr() * 50;
      m.position.set(-120 + cr() * 260, PLANE_Y - 16 - cr() * 30, -70 - cr() * 120);
      if (i % 3 === 0) m.position.z = 40 + cr() * 50;
      m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.lowClouds.push(m); R.add(m);
    }

    // ---- valley ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: grassHD(), color: "#c2d4a2" }));
    b.add(terrainGeo(-420, 420, -420, 420, 210, 8), grassM);
    const bedM = lam("riverBed", () => ({ color: "#6f6a52" }));
    b.add(quadUp(-420, 420, RZ - RW / 2 - 1, RZ + RW / 2 + 1, 40, 2, D0 - 2.45), bedM);
    const dirtM = lam("dirt", () => ({ map: rep(dirtTex(), 1, 1) }));
    // road outside the gate (along x) and the path from the gate to the dorm porch
    b.add(quadUp(-200, 120, GATE[2] + 4.5, GATE[2] + 8.5, 80, 1, D0 + 0.03), dirtM);
    b.add(quadUp(-1.6, 1.6, 5, GATE[2] + 4.5, 1, 5, D0 + 0.025), dirtM);
    b.add(quadUp(HALL[0] - 1.4, HALL[0] + 1.4, HALL[2] + 5, GATE[2] + 2, 1, 5, D0 + 0.025), dirtM);
    b.add(quadUp(BX - 1.4, BX + 1.4, BZ1, 5, 1, 8, D0 + 0.025), dirtM); // path to the bridge
    // ---- buildings ----
    STYLES.push({ wall: "#f1ece0", shutter: "#2f6a43", roof: "#8f97a8" }, { wall: "#f4efe4", shutter: "#3a4a6a", roof: "#5f6e8a" });
    const DORM = STYLES.length - 2, CHAPEL = STYLES.length - 1, BRICK = 7;
    setSight([]); void sightLines;
    house(b, 0, 0, 0, 16, 9, 7.6, DORM);
    house(b, -24, -6, 0.25, 9, 7, 4.6, CHAPEL);
    // dorm porch: deck, steps, posts, roof
    const wood = lam("wood", () => ({ map: rep(beamHD(), 1, 1) }));
    const white = lam("whiteTrim", () => ({ color: "#f3efe6" }));
    b.add(boxGeo(V(-6, D0, 4.5), V(6, D0 + 0.55, 7.2), 2), wood);
    for (let i = 0; i < 3; i++) b.add(boxGeo(V(-1.6, D0, 7.2 + i * 0.32), V(1.6, D0 + 0.55 - (i + 1) * 0.18, 7.52 + i * 0.32)), wood);
    for (const x of [-5.6, -2, 2, 5.6]) b.add(boxGeo(V(x - 0.12, D0 + 0.55, 6.8), V(x + 0.12, D0 + 3.3, 7.04)), white);
    b.add(boxGeo(V(-6.3, D0 + 3.3, 4.4), V(6.3, D0 + 3.5, 7.5)), lam("roof" + "#8f97a8" + "flat", () => ({ color: "#8f97a8" })));
    // chapel steeple
    const cm = new THREE.Matrix4().makeRotationY(0.25).setPosition(-24, D0, -6);
    b.add(boxGeo(V(-1.1, 4.6, 1.2), V(1.1, 9.2, 3.4)), white, cm);
    const spire = new THREE.ConeGeometry(1.5, 4.2, 4); spire.rotateY(Math.PI / 4);
    b.add(spire, lam("spire", () => ({ color: "#5f6e8a" })), cm.clone().multiply(new THREE.Matrix4().makeTranslation(0, 11.3, 2.3)));
    // tobacco barn
    const barnM = lam("barn", () => ({ map: rep(barnTex(), 2, 1) }));
    const bm = new THREE.Matrix4().makeRotationY(-0.3).setPosition(-58, D0, -14);
    b.add(boxGeo(V(-6, 0, -4), V(6, 5.2, 4), 4), barnM, bm);
    const gable = (s: number) => quad(V(-6, 5.2, s * 4), V(6, 5.2, s * 4), V(0, 8.4, s * 4), V(0, 8.4, s * 4));
    void gable;
    for (const s of [-1, 1]) b.add(new THREE.BufferGeometry().setFromPoints([V(-6.01 * s, 5.2, -4 * s), V(-6.01 * s, 5.2, 4 * s), V(-6.01 * s, 8.4, 0)]).toNonIndexed(), barnM, bm);
    const roofB = lam("barnRoof", () => ({ color: "#5d5a58", side: THREE.DoubleSide }));
    b.add(quad(V(-6.4, 5.0, 4.4), V(6.4, 5.0, 4.4), V(6.4, 8.5, 0), V(-6.4, 8.5, 0)), roofB, bm);
    b.add(quad(V(6.4, 5.0, -4.4), V(-6.4, 5.0, -4.4), V(-6.4, 8.5, 0), V(6.4, 8.5, 0)), roofB, bm);
    // gate: two stone posts and a plain board across
    const stone = lam("gateStone", () => ({ color: "#b8ad9c" }));
    for (const s of [-1, 1]) b.add(boxGeo(V(GATE[0] + s * 3.2 - 0.4, D0, GATE[2] - 0.4), V(GATE[0] + s * 3.2 + 0.4, D0 + 2.6, GATE[2] + 0.4), 1), stone);
    b.add(boxGeo(V(GATE[0] - 3.4, D0 + 2.6, GATE[2] - 0.12), V(GATE[0] + 3.4, D0 + 3.3, GATE[2] + 0.12)), wood);
    // white board fence along the road
    for (const [x0, x1] of [[-30, -3.6], [3.6, 40]]) {
      for (let x = x0; x <= x1; x += 2.4) b.add(boxGeo(V(x - 0.07, D0, GATE[2] - 0.07), V(x + 0.07, D0 + 1.2, GATE[2] + 0.07)), white);
      for (const y of [0.5, 1.0]) b.add(boxGeo(V(x0, D0 + y, GATE[2] + 0.07), V(x1, D0 + y + 0.12, GATE[2] + 0.11)), white);
    }
    // ---- tobacco field ----
    b.add(quadUp(FIELD.x0, FIELD.x1, FIELD.z0, FIELD.z1, 6, 6, D0 + 0.02), lam("soil", () => ({ map: soilTex() })));
    // ---- trees: campus edge + wooded hills ----
    const tr = rng(77);
    const kinds = ["round", "round", "fat", "cone", "tall"] as const;
    const okTree = (x: number, z: number) => {
      if (Math.abs(z - RZ) < RW / 2 + 3) return false;
      if (x > FIELD.x0 - 3 && x < FIELD.x1 + 3 && z > FIELD.z0 - 3 && z < FIELD.z1 + 3) return false;
      if (Math.abs(x) < 14 && z > -8 && z < 34) return false;          // dorm, porch, gate, road
      if (Math.abs(x - HALL[0]) < 12 && z > HALL[2] - 8 && z < 34) return false;
      if (Math.abs(x - BX) < 6 && z > RZ - 14 && z < 8) return false;   // bridge approach
      if (Math.abs(z - GATE[2] - 6.5) < 4 && x > -200 && x < 120) return false; // road
      for (const s of SHOTS) if (s.place === "campus") for (let f = s.a; f < s.b; f += 10) {
        const c = camAt(s.id, f).pos;
        if (Math.hypot(c[0] - x, c[2] - z) < 6 && c[1] < groundY(x, z) + 14) return false;
      }
      return true;
    };
    let placed = 0;
    for (let i = 0; i < 1400 && placed < 230; i++) {
      const a = tr() * Math.PI * 2, d = 26 + tr() * 210, x = Math.cos(a) * d, z = Math.sin(a) * d - 6;
      if (!okTree(x, z)) continue;
      const h = 7 + tr() * 6;
      addVeg(b, kinds[i % kinds.length], x, groundY(x, z), z, h, i * 13 + 5);
      placed++;
    }
    b.build(R);

    // tobacco plants: instanced broad-leaf stalks in rows
    {
      const parts: THREE.BufferGeometry[] = [];
      const stalk = new THREE.CylinderGeometry(0.03, 0.05, 1.6, 6).translate(0, 0.8, 0);
      parts.push(stalk);
      for (let k = 0; k < 7; k++) {
        const leaf = new THREE.SphereGeometry(1, 10, 6);
        const a = k * 2.4, y = 0.35 + k * 0.17, len = 0.48 - k * 0.04;
        leaf.scale(len, 0.05, 0.2).translate(len * 0.85, 0, 0).rotateZ(0.35 + k * 0.05).rotateY(a).translate(0, y, 0);
        parts.push(leaf);
      }
      const geo = mergeGeos(parts);
      const leafM = twoTone(new THREE.MeshLambertMaterial({ color: "#5c9a3c" }));
      const pts: THREE.Matrix4[] = [];
      const pr = rng(9);
      for (let x = FIELD.x0 + 1; x < FIELD.x1 - 0.5; x += 1.15) for (let z = FIELD.z0 + 1; z < FIELD.z1 - 0.5; z += 0.9) {
        const s = 0.62 + pr() * 0.22;
        pts.push(new THREE.Matrix4().compose(V(x + (pr() - 0.5) * 0.2, D0, z + (pr() - 0.5) * 0.2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), pr() * 6.28), V(s, s, s)));
      }
      const im = new THREE.InstancedMesh(geo, leafM, pts.length);
      pts.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = true; im.receiveShadow = true;
      R.add(im);
    }

    // river water
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "river-school";
    const wm = new THREE.Mesh(quadUp(-420, 420, RZ - RW / 2 - 1.2, RZ + RW / 2 + 1.2, 1, 1, D0 - 1.7), waterM);
    wm.receiveShadow = true;
    R.add(wm);

    // ---- rope bridge (dynamic) ----
    this.planks = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.07, 0.3), lam("plank", () => ({ map: rep(beamHD(), 1, 1) })), PLANKS);
    this.planks.castShadow = true; this.planks.receiveShadow = true; this.planks.frustumCulled = false;
    R.add(this.planks);
    const ropeM = lam("rope", () => ({ color: "#b08a58" }));
    for (let i = 0; i < 4; i++) { const s = new Strand(40, 0.05, 0.05, ropeM, 1); this.ropes.push(s); R.add(s.mesh); }
    {
      const pb = new Batch();
      for (const z of [BZ0 - 0.2, BZ1 + 0.2]) for (const s of [-1, 1]) pb.add(boxGeo(V(BX + s * 0.95 - 0.1, D0 - 0.4, z - 0.1), V(BX + s * 0.95 + 0.1, D0 + 1.45, z + 0.1)), wood);
      pb.build(R);
    }

    // ---- Huang Hall (2019): brick, three floors, white portico; only in the last shot ----
    {
      const hb = new Batch();
      house(hb, HALL[0], HALL[2], 0, 16, 10, 8.4, BRICK);
      for (const x of [-1.6, 1.6]) hb.add(boxGeo(V(HALL[0] + x - 0.15, D0, HALL[2] + 5.0), V(HALL[0] + x + 0.15, D0 + 3.4, HALL[2] + 5.3)), white);
      hb.add(boxGeo(V(HALL[0] - 2.2, D0 + 3.4, HALL[2] + 4.9), V(HALL[0] + 2.2, D0 + 3.75, HALL[2] + 5.7)), white);
      hb.add(boxGeo(V(HALL[0] - 2.4, D0, HALL[2] + 5.0), V(HALL[0] + 2.4, D0 + 0.2, HALL[2] + 6.2)), lam("hallStep", () => ({ color: "#cfc6b6" })));
      // blank name plaque over the door (no lettering)
      hb.add(boxGeo(V(HALL[0] - 1.3, D0 + 3.85, HALL[2] + 5.0), V(HALL[0] + 1.3, D0 + 4.35, HALL[2] + 5.12)), lam("plaque", () => ({ color: "#e8d9a8" })));
      // flower beds
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) addVeg(hb, "bush", HALL[0] + s * (3.4 + k * 1.6), D0, HALL[2] + 5.8, 1.0, 900 + k + s * 10);
      hb.build(this.hall);
      R.add(this.hall);
    }

    // ---- interiors ----
    this.buildBath(R); this.buildRoom(R); this.buildDiner(R);
    // ---- airliner ----
    {
      const body = twoTone(new THREE.MeshLambertMaterial({ map: fuselageTex() }));
      const paint = twoTone(new THREE.MeshLambertMaterial({ color: "#eef0f2" }));
      const blue = twoTone(new THREE.MeshLambertMaterial({ color: "#3f6fb5" }));
      const fus = new THREE.CylinderGeometry(1.5, 1.5, 22, 24, 1, true); fus.rotateZ(Math.PI / 2);
      const nose = new THREE.SphereGeometry(1.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); nose.scale(1, 1.6, 1); nose.rotateZ(-Math.PI / 2); nose.translate(11, 0, 0);
      const tail = new THREE.ConeGeometry(1.5, 5, 24, 1, true); tail.rotateZ(Math.PI / 2); tail.translate(-13.5, 0.4, 0);
      const wing = new THREE.BoxGeometry(4.2, 0.25, 24); wing.translate(0.5, -0.6, 0);
      const fin = new THREE.BoxGeometry(3.2, 4.2, 0.25); fin.translate(-13, 2.6, 0);
      const stab = new THREE.BoxGeometry(2.2, 0.2, 8); stab.translate(-14, 0.8, 0);
      const eng = new THREE.CylinderGeometry(0.6, 0.6, 2.6, 16); eng.rotateZ(Math.PI / 2);
      const meshes: [THREE.BufferGeometry, THREE.Material][] = [[fus, body], [nose, paint], [tail, paint], [wing, paint], [fin, blue], [stab, paint]];
      for (const s of [-1, 1]) meshes.push([eng.clone().translate(1.2, -1.2, s * 5), blue]);
      for (const [g, m] of meshes) { const me = new THREE.Mesh(g, m); me.castShadow = true; this.plane.add(me); }
      R.add(this.plane);
    }
    // ---- the parents' car ----
    {
      const teal = twoTone(new THREE.MeshLambertMaterial({ color: "#2f7a8a" }));
      const glass = twoTone(new THREE.MeshLambertMaterial({ color: "#a9c4dc" }));
      const tyre = twoTone(new THREE.MeshLambertMaterial({ color: "#2a2730" }));
      const chrome = twoTone(new THREE.MeshLambertMaterial({ color: "#d9dde0" }));
      const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; this.car.add(me); };
      add(new THREE.BoxGeometry(4.6, 0.7, 1.8).translate(0, 0.65, 0), teal);
      add(new THREE.BoxGeometry(2.4, 0.6, 1.6).translate(-0.2, 1.3, 0), glass);
      add(new THREE.BoxGeometry(2.5, 0.08, 1.66).translate(-0.2, 1.62, 0), teal);
      add(new THREE.BoxGeometry(0.1, 0.18, 1.8).translate(2.33, 0.45, 0), chrome);
      for (const x of [-1.5, 1.5]) for (const z of [-0.85, 0.85]) add(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16).rotateX(Math.PI / 2).translate(x, 0.36, z), tyre);
      R.add(this.car);
    }
  }

  private buildBath(R: THREE.Object3D) {
    const b = new Batch(), [ox, oy, oz] = BATH;
    const at = (x: number, y: number, z: number) => V(ox + x, oy + y, oz + z);
    const floorM = lam("bathFloor", () => ({ map: rep(tileTex("bathFloorT", "#e8e4da", "#9fb7c9", 8), 8, 5) }));
    const wallM = lam("bathWall", () => ({ map: bathWall() }));
    b.add(quadUp(ox - 10, ox + 14, oz - 4, oz + 6, 1, 1, oy), floorM);
    b.add(wallQ(ox - 10, oz - 4, ox + 14, oz - 4, oy, oy + 3.2, 6, 1), wallM);
    b.add(wallQ(ox - 10, oz + 6, ox - 10, oz - 4, oy, oy + 3.2, 2.5, 1), wallM);
    b.add(wallQ(ox + 14, oz - 4, ox + 14, oz + 6, oy, oy + 3.2, 2.5, 1), wallM);
    const porcelain = twoTone(new THREE.MeshPhongMaterial({ color: "#f6f6f2", specular: "#ffffff", shininess: 70 }), 0.3);
    const metal = lam("stallMetal", () => ({ color: "#8fb5a4" }));
    const pipe = lam("pipe", () => ({ color: "#9aa1aa" }));
    for (const x of TOILET_X) {
      const bowl = new THREE.CylinderGeometry(0.24, 0.17, 0.42, 20); bowl.scale(1, 1, 1.25);
      b.add(bowl, porcelain, new THREE.Matrix4().makeTranslation(ox + x, oy + 0.21, oz - 3.35));
      const rim = new THREE.TorusGeometry(0.22, 0.045, 8, 24); rim.rotateX(Math.PI / 2); rim.scale(1, 1, 1.25);
      b.add(rim, porcelain, new THREE.Matrix4().makeTranslation(ox + x, oy + 0.44, oz - 3.35));
      b.add(boxGeo(at(x - 0.26, 0.55, -3.98), at(x + 0.26, 0.95, -3.72)), porcelain);
      b.add(boxGeo(at(x - 0.025, 0.95, -3.92), at(x + 0.025, 2.0, -3.87)), pipe);
      // stall partition to the right of each toilet
      b.add(boxGeo(at(x + 0.98, 0.22, -4), at(x + 1.02, 1.75, -2.85)), metal);
      b.add(boxGeo(at(x + 0.95, 0, -2.9), at(x + 1.05, 1.78, -2.8)), pipe);
    }
    // the bucket by the mop (shot 6)
    const bucket = new THREE.CylinderGeometry(0.2, 0.16, 0.34, 18, 1, true);
    b.add(bucket, lam("bucket", () => ({ color: "#8c99a6", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(ox - 1.6, oy + 0.17, oz - 0.85));
    b.add(new THREE.CircleGeometry(0.19, 18).rotateX(-Math.PI / 2), lam("bucketWater", () => ({ color: "#7fc3e3" })), new THREE.Matrix4().makeTranslation(ox - 1.6, oy + 0.3, oz - 0.85));
    b.build(R);
    this.ceiling(R, ox - 10, ox + 14, oz - 4, oz + 6, oy + 3.2, "#e9e2cc");
  }

  /** ceiling slab (casts no shadow, so the camera-relative sun still lights the room from the open camera side) */
  private ceiling(R: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, y: number, col: string) {
    const c = new Batch();
    const g = quadUp(x0, x1, z0, z1, 1, 1, y); g.rotateX(Math.PI); g.translate(0, 2 * y, 0); // flip to face down at y
    c.add(g, lam("ceil" + col, () => ({ color: col, side: THREE.DoubleSide })));
    c.build(R, false);
  }

  private buildRoom(R: THREE.Object3D) {
    const b = new Batch(), [ox, oy, oz] = ROOM;
    const at = (x: number, y: number, z: number) => V(ox + x, oy + y, oz + z);
    b.add(quadUp(ox - 4, ox + 4.5, oz - 3.5, oz + 6, 1, 1, oy), lam("roomFloor", () => ({ map: woodFloor() })));
    const wallM = lam("roomWall", () => ({ map: roomWall() }));
    b.add(wallQ(ox - 4, oz - 3.5, ox + 4.5, oz - 3.5, oy, oy + 3, 2.1, 1), wallM);
    b.add(wallQ(ox - 4, oz + 6, ox - 4, oz - 3.5, oy, oy + 3, 2.4, 1), wallM);
    b.add(wallQ(ox + 4.5, oz - 3.5, ox + 4.5, oz + 6, oy, oy + 3, 2.4, 1), wallM);
    // window on the back wall (sky-blue pane, white frame), unlit pane so it reads as daylight
    b.add(boxGeo(at(0.2, 1.1, -3.5), at(1.8, 2.4, -3.44)), lam("frame", () => ({ color: "#f3efe6" })));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ color: "#bfe0f6" }));
    pane.position.copy(at(1.0, 1.75, -3.43)); pane.layers.set(NOINK); R.add(pane);
    b.add(boxGeo(at(0.97, 1.2, -3.43), at(1.03, 2.3, -3.4)), lam("frame", () => ({ color: "#f3efe6" })));
    // bunk bed along the left wall
    const wood = lam("bunkWood", () => ({ color: "#8a5a34" }));
    const blanket = lam("blanket", () => ({ color: "#5a6fa8" })), blanket2 = lam("blanket2", () => ({ color: "#a84f4a" }));
    const sheet = lam("sheet", () => ({ color: "#efe9dc" }));
    for (const x of [-3.95, -2.95]) for (const z of [-3.3, -1.2]) b.add(boxGeo(at(x - 0.05, 0, z - 0.05), at(x + 0.05, 2.0, z + 0.05)), wood);
    for (const [y, bl] of [[0.4, blanket], [1.45, blanket2]] as const) {
      b.add(boxGeo(at(-3.95, y - 0.1, -3.3), at(-2.95, y, -1.2)), wood);
      b.add(boxGeo(at(-3.9, y, -3.25), at(-3.0, y + 0.16, -1.25)), bl);
      b.add(boxGeo(at(-3.85, y + 0.16, -3.2), at(-3.05, y + 0.26, -2.85)), sheet);
    }
    // door on the right wall, desk + chair
    b.add(wallQ(ox + 4.48, oz - 0.6, ox + 4.48, oz + 0.5, oy, oy + 2.1, 1, 1), lam("door", () => ({ map: doorTex() })));
    b.add(boxGeo(at(2.2, 0.72, -3.4), at(3.8, 0.78, -2.7)), wood);
    for (const x of [2.25, 3.75]) for (const z of [-3.35, -2.75]) b.add(boxGeo(at(x - 0.03, 0, z - 0.03), at(x + 0.03, 0.72, z + 0.03)), wood);
    b.add(boxGeo(at(2.5, 0.78, -3.2), at(2.9, 0.84, -2.9)), lam("deskBook", () => ({ color: "#3f6fb5" })));
    b.add(boxGeo(at(-0.9, 0.005, -1.6), at(1.4, 0.012, 0.2)), lam("rug", () => ({ color: "#a8533e" })));
    b.build(R);
    this.ceiling(R, ox - 4, ox + 4.5, oz - 3.5, oz + 6, oy + 3, "#efe6cc");
  }

  private buildDiner(R: THREE.Object3D) {
    const b = new Batch(), [ox, oy, oz] = DINER;
    const at = (x: number, y: number, z: number) => V(ox + x, oy + y, oz + z);
    b.add(quadUp(ox - 8, ox + 8, oz - 4, oz + 6, 1, 1, oy), lam("dinerFloor", () => ({ map: rep(tileTex("checker", "#f4f1ea", "#2c2a33", 8, "#c9c6bf"), 4, 2.5) })));
    const wallM = lam("dinerWall", () => ({ map: dinerWall() }));
    b.add(wallQ(ox - 8, oz - 4, ox + 8, oz - 4, oy, oy + 3, 4, 1), wallM);
    b.add(wallQ(ox - 8, oz + 6, ox - 8, oz - 4, oy, oy + 3, 2.5, 1), wallM);
    b.add(wallQ(ox + 8, oz - 4, ox + 8, oz + 6, oy, oy + 3, 2.5, 1), wallM);
    // window band behind the booth (daylight panes)
    const chrome = twoTone(new THREE.MeshPhongMaterial({ color: "#c9ced4", specular: "#ffffff", shininess: 60 }), 0.3);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.0), new THREE.MeshBasicMaterial({ color: "#bfe0f6" }));
    pane.position.copy(at(2.5, 1.85, -3.97)); pane.layers.set(NOINK); R.add(pane);
    for (const x of [0.2, 1.35, 2.5, 3.65, 4.8]) b.add(boxGeo(at(x - 0.04, 1.33, -3.97), at(x + 0.04, 2.37, -3.92)), chrome);
    for (const y of [1.33, 2.37]) b.add(boxGeo(at(0.2, y - 0.04, -3.97), at(4.8, y + 0.04, -3.92)), chrome);
    // booth: tall red vinyl back, table with a front panel down to the floor (hides the sitters' legs)
    const vinyl = twoTone(new THREE.MeshPhongMaterial({ color: "#c9373a", specular: "#ffd0d0", shininess: 25 }), 0.3);
    b.add(boxGeo(at(0.6, 0, -3.75), at(4.4, 1.25, -3.4)), vinyl);
    b.add(boxGeo(at(0.6, 0.42, -3.4), at(4.4, 0.55, -2.8)), vinyl);
    const top = lam("tableTop", () => ({ color: "#e9e2cf" }));
    b.add(boxGeo(at(0.7, 0.74, -2.5), at(4.3, 0.8, -1.7)), top);
    b.add(boxGeo(at(0.7, 0.7, -2.52), at(4.3, 0.74, -1.68)), chrome);
    b.add(boxGeo(at(0.75, 0, -1.78), at(4.25, 0.7, -1.72)), lam("tableFront", () => ({ color: "#d6453c" })));
    const plate = new THREE.CylinderGeometry(0.16, 0.13, 0.03, 20), cake = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16);
    const white = lam("dinerWhite", () => ({ color: "#f7f4ec" })), pan = lam("pancake", () => ({ color: "#d9a052" }));
    for (const x of [1.45, 3.5]) {
      b.add(plate, white, new THREE.Matrix4().makeTranslation(ox + x, oy + 0.815, oz - 2.05));
      b.add(cake, pan, new THREE.Matrix4().makeTranslation(ox + x, oy + 0.85, oz - 2.05));
    }
    // counter with stools (middle) and the dish station (left)
    b.add(boxGeo(at(-2.4, 0, -1.6), at(-0.6, 1.0, 1.6)), lam("counter", () => ({ color: "#d6453c" })));
    b.add(boxGeo(at(-2.45, 1.0, -1.65), at(-0.55, 1.06, 1.65)), top);
    for (const z of [-1.0, 0, 1.0]) {
      b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), chrome, new THREE.Matrix4().makeTranslation(ox + 0.1, oy + 0.35, oz + z));
      b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 16), vinyl, new THREE.Matrix4().makeTranslation(ox + 0.1, oy + 0.74, oz + z));
    }
    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#aeb4bb", specular: "#ffffff", shininess: 50 }), 0.3);
    b.add(boxGeo(at(-6.6, 0, -2.0), at(-3.4, 0.95, -1.5)), steel);
    b.add(boxGeo(at(-6.6, 0.95, -2.05), at(-3.4, 1.0, -1.45)), steel);
    b.add(boxGeo(at(-5.6, 0.96, -1.98), at(-4.6, 1.01, -1.52)), lam("sinkWater", () => ({ color: "#bfe3f2" })));
    for (const [x, n] of [[-6.2, 9], [-3.8, 6]] as const) for (let k = 0; k < n; k++) b.add(plate, white, new THREE.Matrix4().makeTranslation(ox + x, oy + 1.02 + k * 0.035, oz - 1.75));
    b.add(boxGeo(at(-7.6, 1.6, -3.95), at(-3.0, 1.66, -3.6)), steel); // shelf
    for (let k = 0; k < 6; k++) b.add(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 12), white, new THREE.Matrix4().makeTranslation(ox - 7.2 + k * 0.7, oy + 1.74, oz - 3.78));
    b.build(R);
    this.ceiling(R, ox - 8, ox + 8, oz - 4, oz + 6, oy + 3, "#f2e8d0");
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = this.override?.cam ? { roll: 0, ...this.override.cam(f) } : camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden" && s.place === "campus") Rr = Math.max(Rr, 30);
    const LT0 = lt();
    if (LT0.shadowSnap) {
      // snap the light-space position of the shadow frustum centre to whole texels (no edge crawl while the camera moves)
      const fw = this.v.copy(sunDir).negate(), rt = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(rt, fw), tx = (2 * Rr) / this.sun.shadow.mapSize.x;
      const a = focus.dot(rt), b = focus.dot(up);
      focus.addScaledVector(rt, Math.round(a / tx) * tx - a).addScaledVector(up, Math.round(b / tx) * tx - b);
    }
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    const LT = lt(); if (LT.shadowRadius > 0) { this.sun.shadow.radius = LT.shadowRadius; this.sun.shadow.blurSamples = 16; }
    if (LT.pcss) this.sun.shadow.radius = penK(LT.sunDeg, sc.far - sc.near, Rr);
    REAL_CARD_SHADOW.on = LT.cardProxy;
    if (LT.cardProxy) CARD_K.uShOff.value.copy(sunDir).multiplyScalar(LT.cardShOff); else CARD_K.uShOff.value.set(0, 0, 0);
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    if (LT.shadeNeutral > 0) for (const v of [TONE.uShadeCol.value, TONE.uShadeLift.value]) { // neutral plum of equal luminance
      const y = 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z; v.lerp(this.v.set(1.03 * y, 0.975 * y, 1.06 * y), LT.shadeNeutral); } if (LT.exposure !== 1) { TONE.uLitCol.value.multiplyScalar(LT.exposure); TONE.uShadeCol.value.multiplyScalar(LT.exposure); TONE.uShadeLift.value.multiplyScalar(LT.exposure); }
    TONE.uCookie.value = (s.place === "bath" || s.place === "room" || s.place === "diner") ? 0 : LT.cookie; TONE.uCookieScale.value = LT.cookieScale;
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad * LT.faceGrad;
    CHAR.uBodyGrad.value = L.bodyGrad * LT.faceGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    const indoor = s.place === "bath" || s.place === "room" || s.place === "diner";
    this.fog.near = indoor ? 200 : s.place === "sky" ? 120 : L.fogNear; this.fog.far = indoor ? 900 : s.place === "sky" ? 700 : L.fogFar;
    if (!indoor && s.place !== "sky") { const LT6 = lt(); this.fog.far *= LT6.fogFarK;
      if (LT6.fogSat > 0) this.fog.color.lerp(untone(K.sky.c[1]), LT6.fogSat); }
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && s.place === "campus";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    for (const m of this.lowClouds) { m.visible = s.place === "sky"; m.quaternion.copy(cam.quaternion); }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    // ---- props that belong to some shots only ----
    this.hall.visible = !!s.hall;
    this.plane.visible = s.place === "sky";
    if (this.plane.visible) { this.plane.position.set(planeX(t), PLANE_Y + 0.4 * Math.sin(t * 1.3), 0); this.plane.rotation.set(0.04 * Math.sin(t * 0.9), 0, 0.03); }
    this.car.visible = id === 11;
    if (this.car.visible) this.car.position.set(carX(t), D0, GATE[2] + 6.5);
    this.poseBridge(t);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = this.override?.stage ? this.override.stage(id, t, { pos: cam.position, right }) : stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = (L.actorShadow || lt().actorShadowDay) && !LT.cardProxy;
      if (LT.cardProxy) {
        let px = this.proxies.get(a);
        if (!px) { px = new THREE.Mesh(a.mesh.geometry, proxyMat()); px.customDepthMaterial = a.dmat; px.castShadow = true; px.receiveShadow = false;
          px.layers.set(NOINK); px.frustumCulled = false; px.rotation.order = "YXZ"; this.root.add(px); this.proxies.set(a, px); }
        px.geometry = a.mesh.geometry; px.visible = true; px.position.copy(a.mesh.position); px.scale.copy(a.mesh.scale);
        px.rotation.set(0, Math.atan2(sunDir.x, sunDir.z), a.mesh.rotation.z);
      }
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) { this.actors[i].mesh.visible = false; const px = this.proxies.get(this.actors[i]); if (px) px.visible = false; }
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    if (st.chars) { if (!this.chars) this.chars = new CharSystem(this.root); this.chars.update(st.chars, cam, sunDir, s.light === "golden"); }
    for (const a of used) { a.bind(); const px = this.proxies.get(a); if (px && px.visible) (px.material as THREE.MeshBasicMaterial).map = a.mat.map; }
    for (const e3 of fused) e3.bind();
    return focus;
  }

  private poseBridge(t: number) {
    const q = new THREE.Quaternion(), e = new THREE.Euler(), pos = V(0, 0, 0), one = V(1, 1, 1);
    for (let k = 0; k < PLANKS; k++) {
      const z = BZ0 + ((k + 0.5) / PLANKS) * (BZ1 - BZ0);
      e.set(0, 0, deckRoll(z, t)); q.setFromEuler(e);
      this.planks.setMatrixAt(k, this.m4.compose(pos.set(deckX(z, t), deckY(z, t), z), q, one));
    }
    this.planks.instanceMatrix.needsUpdate = true;
    const N = 40;
    [[-0.95, 1.05], [0.95, 1.05], [-0.95, 0.03], [0.95, 0.03]].forEach(([side, h], i) => {
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j < N; j++) {
        const z = BZ0 - 0.2 + (j / (N - 1)) * (BZ1 - BZ0 + 0.4), u = bridgeU(z), r = deckRoll(z, t);
        const y0 = deckY(z, t), x0 = deckX(z, t);
        const sag = h > 0.5 ? 0.25 * Math.sin(Math.PI * u) : 0;
        pts.push(V(x0 + side * Math.cos(r) - (h - sag) * Math.sin(r), y0 + (h - sag) * Math.cos(r) + side * Math.sin(r) + (h > 0.5 ? 0.4 * (1 - Math.sin(Math.PI * u)) : 0), z));
      }
      this.ropes[i].set(pts);
    });
    void sway;
  }
}

function mergeGeos(list: THREE.BufferGeometry[]) {
  const out: number[] = [], nrm: number[] = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.computeVertexNormals();
    out.push(...(g.attributes.position.array as Float32Array));
    nrm.push(...(g.attributes.normal.array as Float32Array));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  return g;
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.35 * wTime, 0.0);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
void Pen;
