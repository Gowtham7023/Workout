// The Wrong School: one three.js scene with every place of the film. Outdoors: a Kentucky valley (rolling wooded
// hills, a river with a rope footbridge, the white clapboard dorm, a chapel, a red tobacco barn and field, the gate and
// road, Huang Hall for 2019). Indoors (floating high above the valley, never seen from outside): the dorm bathroom,
// the bedroom, the diner. Plus the airliner over the clouds and the parents' car. update(id, f, camera) poses it all.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, STYLES, addVeg, setSight, quad } from "./build";
import { rep, ctex, planksHD, beamHD, grassHD, waterNear, waterFar, cloudHD, rng } from "./paint";
import { Pen } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, D0, SHOTS, ShotDef, V3, camAt, HOUSE, ROAD_Z, FENCE_Z, FIELD, TENT, GUN_HIDE, ROCK, RUST, truckX } from "./story";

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
const wheatTex = () => ctex("wheatField", 512, 512, (g, r) => {
  g.fillStyle = "#d4ad55"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 512, y = r() * 512, l = 6 + r() * 14;
    g.strokeStyle = r() < 0.5 ? "rgba(255,236,170,0.55)" : "rgba(150,110,40,0.4)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - l); g.stroke();
  }
});
const dirtTex = () => ctex("dirt", 512, 512, (g, r) => {
  g.fillStyle = "#c4a072"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,90,60" : "240,220,190"},${0.15 * r()})`; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + 5 * r(), 0, 7); g.fill(); }
});

// ---------------- terrain ----------------
/** ground height: flat valley floor, rolling hills beyond ~70 m, the river channel along z = RZ */
export const groundY = (x: number, z: number) => {
  const r = Math.hypot(x - 10, z - 10);
  const k = Math.max(0, Math.min(1, (r - 120) / 160)) ** 1.5;
  return D0 + k * (16 + 7 * Math.sin(x * 0.018 + 0.7) + 6 * Math.sin(z * 0.022 + 1.9) + 3 * Math.sin((x + z) * 0.04));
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

const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform> = {
    wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
    wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() }, wShade: { value: new THREE.Vector3() }, wTime: { value: 0 },
  };
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private lowClouds: THREE.Mesh[] = [];
  private truck = new THREE.Group();
  private gun = new THREE.Group();   // the working Lewis gun, moved per shot
  private rusty = new THREE.Group(); // the abandoned one (last shot)
  private crankCam = new THREE.Group();
  private crates = new THREE.Group();
  private casings = new THREE.Group();
  private ten = new THREE.Group();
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
    // ---- Western Australian wheat country ----
    const b = new Batch();
    const grassM = lam("dryGrass", () => ({ map: grassHD(), color: "#e0c98e" }));
    b.add(terrainGeo(-420, 420, -420, 420, 210, 8), grassM);
    const wheatM = lam("wheatGround", () => ({ map: rep(wheatTex(), 1, 1) }));
    b.add(quadUp(FIELD.x0, FIELD.x1, FIELD.z0, FIELD.z1, 16, 10, D0 + 0.03), wheatM);
    b.add(quadUp(10, 90, -70, -14, 8, 6, D0 + 0.03), wheatM);
    const roadM = lam("redRoad", () => ({ map: rep(dirtTex(), 1, 1), color: "#d98a5c" }));
    b.add(quadUp(-260, 260, ROAD_Z - 3, ROAD_Z + 3, 80, 1, D0 + 0.05), roadM);
    b.add(quadUp(HOUSE[0] - 1.6, HOUSE[0] + 1.6, HOUSE[2] + 5, ROAD_Z - 3, 1, 2, D0 + 0.045), roadM);
    // farmhouse: cream weatherboard, corrugated-iron roof, veranda
    STYLES.push({ wall: "#efe2c4", shutter: "#3f6a4a", roof: "#9aa3a8" });
    setSight([]);
    house(b, HOUSE[0], HOUSE[2], 0, 11, 9, 3.4, STYLES.length - 1);
    const wood = lam("wood", () => ({ map: rep(beamHD(), 1, 1) }));
    const white = lam("whiteTrim", () => ({ color: "#f3efe6" }));
    const iron = lam("tinRoof", () => ({ color: "#a6adb2", side: THREE.DoubleSide }));
    const hz = HOUSE[2] + 4.5;
    b.add(boxGeo(V(HOUSE[0] - 6, D0, hz), V(HOUSE[0] + 6, D0 + 0.3, hz + 2.4), 2), wood);
    for (const x of [-5.6, -2, 2, 5.6]) b.add(boxGeo(V(HOUSE[0] + x - 0.08, D0 + 0.3, hz + 2.2), V(HOUSE[0] + x + 0.08, D0 + 2.7, hz + 2.36)), white);
    b.add(quad(V(HOUSE[0] - 6.3, D0 + 2.7, hz + 2.6), V(HOUSE[0] + 6.3, D0 + 2.7, hz + 2.6), V(HOUSE[0] + 6.3, D0 + 3.3, hz), V(HOUSE[0] - 6.3, D0 + 3.3, hz)), iron);
    // water tank on stilts beside the house
    b.add(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 20), iron, new THREE.Matrix4().makeTranslation(HOUSE[0] - 8, D0 + 3.4, HOUSE[2] + 1));
    for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) b.add(boxGeo(V(HOUSE[0] - 8 + dx - 0.07, D0, HOUSE[2] + 1 + dz - 0.07), V(HOUSE[0] - 8 + dx + 0.07, D0 + 2.3, HOUSE[2] + 1 + dz + 0.07)), wood);
    // fence along the field edge: posts + two wires
    const wireM = lam("wire", () => ({ color: "#6f6a66" }));
    for (let x = -70; x <= 90; x += 3) b.add(boxGeo(V(x - 0.06, D0, FENCE_Z - 0.06), V(x + 0.06, D0 + 1.2, FENCE_Z + 0.06)), wood);
    for (const y of [0.6, 1.05]) b.add(boxGeo(V(-70, D0 + y, FENCE_Z - 0.012), V(90, D0 + y + 0.025, FENCE_Z + 0.012)), wireM);
    // army camp: ridge tent, folding table, ammo crates
    const canvas = lam("tent", () => ({ color: "#a39570", side: THREE.DoubleSide }));
    const tx = TENT[0], tz = TENT[2];
    b.add(quad(V(tx - 2.2, D0, tz + 1.6), V(tx + 2.2, D0, tz + 1.6), V(tx + 2.2, D0 + 2.3, tz), V(tx - 2.2, D0 + 2.3, tz)), canvas);
    b.add(quad(V(tx + 2.2, D0, tz - 1.6), V(tx - 2.2, D0, tz - 1.6), V(tx - 2.2, D0 + 2.3, tz), V(tx + 2.2, D0 + 2.3, tz)), canvas);
    b.add(new THREE.BufferGeometry().setFromPoints([V(tx + 2.2, D0, tz + 1.6), V(tx + 2.2, D0, tz - 1.6), V(tx + 2.2, D0 + 2.3, tz)]).toNonIndexed(), canvas);
    b.add(new THREE.BufferGeometry().setFromPoints([V(tx - 2.2, D0, tz - 1.6), V(tx - 2.2, D0, tz + 1.6), V(tx - 2.2, D0 + 2.3, tz)]).toNonIndexed(), lam("tentDoor", () => ({ color: "#6f6347", side: THREE.DoubleSide })));
    b.add(boxGeo(V(tx - 0.7, D0 + 0.72, tz + 1.9), V(tx + 0.7, D0 + 0.78, tz + 2.6)), wood);
    for (const [dx, dz] of [[-0.65, 1.95], [0.65, 1.95], [-0.65, 2.55], [0.65, 2.55]]) b.add(boxGeo(V(tx + dx - 0.03, D0, tz + dz - 0.03), V(tx + dx + 0.03, D0 + 0.72, tz + dz + 0.03)), wood);
    // hay bales (the hide)
    const hay = lam("hay", () => ({ color: "#d9b85c" }));
    for (const [x, z] of [[19.2, 31.9], [21.0, 32.1], [22.8, 31.8]]) { const g = new THREE.CylinderGeometry(0.7, 0.7, 1.3, 20); g.rotateZ(Math.PI / 2); b.add(g, hay, new THREE.Matrix4().makeTranslation(x, D0 + 0.7, z)); }
    // the coat-of-arms rock
    const rockG = new THREE.SphereGeometry(1.6, 18, 12); rockG.scale(1.3, 0.66, 1.1);
    b.add(rockG, lam("rock", () => ({ color: "#a8735a" })), new THREE.Matrix4().makeTranslation(ROCK[0], D0, ROCK[2]));
    // gum trees and scrub (kept off the road, the field action areas and the lenses)
    const tr = rng(77);
    const okTree = (x: number, z: number) => {
      if (Math.abs(z - ROAD_Z) < 6) return false;
      if (x > FIELD.x0 - 2 && x < FIELD.x1 + 2 && z > FIELD.z0 - 2 && z < FIELD.z1 + 2) return false;
      if (x > 8 && x < 92 && z > -72 && z < -12) return false;
      if (Math.hypot(x - HOUSE[0], z - HOUSE[2]) < 13 || Math.hypot(x - TENT[0], z - TENT[2]) < 9 || Math.hypot(x - ROCK[0], z - ROCK[2]) < 9) return false;
      for (const s of SHOTS) for (let f = s.a; f < s.b; f += 10) {
        const c = camAt(s.id, f).pos;
        if (Math.hypot(c[0] - x, c[2] - z) < 7) return false;
      }
      return true;
    };
    let placed = 0;
    for (let i = 0; i < 1600 && placed < 190; i++) {
      const a = tr() * Math.PI * 2, d = 18 + tr() * 230, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (!okTree(x, z)) continue;
      addVeg(b, i % 3 ? "tall" : "round", x, groundY(x, z), z, 8 + tr() * 6, i * 13 + 5);
      placed++;
    }
    b.build(R);

    // wheat clumps near the action (instanced, soft golden mounds; no world ink so the field reads as one mass)
    {
      const parts: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 4; k++) {
        const a = k * 1.6, r = k ? 0.18 : 0;
        const g = new THREE.SphereGeometry(1, 16, 10); g.scale(0.26, 0.24, 0.26).translate(Math.cos(a) * r, 0.2 + (k % 2) * 0.04, Math.sin(a) * r);
        parts.push(g);
      }
      const geo = mergeGeos(parts);
      const m = twoTone(new THREE.MeshLambertMaterial({ color: "#dcb860" }));
      const pts: THREE.Matrix4[] = [], pr = rng(9);
      const cams: [number, number][] = [];
      for (const sh of SHOTS) for (let f = sh.a; f < sh.b; f += 6) { const c = camAt(sh.id, f).pos; cams.push([c[0], c[2]]); }
      for (let x = -14; x < 68; x += 0.85) for (let z = FIELD.z0 + 0.7; z < 75; z += 0.85) {
        const px = x + (pr() - 0.5) * 0.5, pz = z + (pr() - 0.5) * 0.5;
        if (Math.hypot(px - 21, pz - 31) < 2.4) continue; // the hide stays clear
        if (Math.hypot(px - RUST[0], pz - RUST[2]) < 2.6) continue; // the abandoned gun stays visible
        if (cams.some(([cx, cz]) => Math.hypot(px - cx, pz - cz) < 2.2)) continue; // nothing right in front of a lens
        const s2 = 0.8 + pr() * 0.4;
        pts.push(new THREE.Matrix4().compose(V(px, D0, pz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), pr() * 6.28), V(s2, s2 * (0.85 + pr() * 0.3), s2)));
      }
      const im = new THREE.InstancedMesh(geo, m, pts.length);
      pts.forEach((mm, i) => im.setMatrixAt(i, mm));
      im.castShadow = false; im.receiveShadow = true; im.layers.set(NOINK);
      R.add(im);
    }
    void FPS;

    // ---- props posed per shot ----
    const olive = twoTone(new THREE.MeshLambertMaterial({ color: "#5d6a3e" }));
    const dark = twoTone(new THREE.MeshPhongMaterial({ color: "#3a3d44", specular: "#8a8a8a", shininess: 40 }), 0.2);
    const tyre = twoTone(new THREE.MeshLambertMaterial({ color: "#2a2730" }));
    const timber = twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a34" }));
    const add = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; g.add(me); };
    // 1930s army truck: cab, bonnet, flatbed, round mudguards
    add(this.truck, new THREE.BoxGeometry(1.6, 0.9, 1.8).translate(1.7, 0.95, 0), olive);
    add(this.truck, new THREE.BoxGeometry(1.4, 1.1, 1.7).translate(0.4, 1.4, 0), olive);
    add(this.truck, new THREE.BoxGeometry(1.2, 0.5, 1.5).translate(0.45, 1.6, 0), lam("truckGlass", () => ({ color: "#a9c4dc" })));
    add(this.truck, new THREE.BoxGeometry(2.9, 0.18, 2.0).translate(-1.6, 0.95, 0), timber);
    for (const sz of [-1, 1]) add(this.truck, new THREE.BoxGeometry(2.9, 0.4, 0.06).translate(-1.6, 1.24, sz * 0.98), timber);
    for (const x of [-2.2, 1.9]) for (const z of [-0.9, 0.9]) add(this.truck, new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16).rotateX(Math.PI / 2).translate(x, 0.42, z), tyre);
    R.add(this.truck);
    // Lewis gun on a bipod: barrel shroud, pan magazine on top, wooden stock
    const makeGun = (g: THREE.Group, metal: THREE.Material, stock: THREE.Material) => {
      add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.95, 14).rotateX(Math.PI / 2).translate(0, 0.5, 0.25), metal);
      add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.35, 8).rotateX(Math.PI / 2).translate(0, 0.5, 0.88), metal);
      add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20).translate(0, 0.6, -0.05), metal);
      add(g, new THREE.BoxGeometry(0.07, 0.12, 0.45).translate(0, 0.46, -0.42), stock);
      for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6).rotateZ(s * 0.5).translate(s * 0.13, 0.24, 0.55), metal);
    };
    makeGun(this.gun, dark, timber);
    makeGun(this.rusty, lam("rust", () => ({ color: "#8a4a2a" })), lam("rotWood", () => ({ color: "#6a4a32" })));
    R.add(this.gun, this.rusty);
    // hand-crank film camera on a wooden tripod
    add(this.crankCam, new THREE.BoxGeometry(0.28, 0.32, 0.42).translate(0, 1.45, 0), lam("camBody", () => ({ color: "#3a2e26" })));
    for (const z of [-0.1, 0.12]) add(this.crankCam, new THREE.CylinderGeometry(0.15, 0.15, 0.06, 18).rotateZ(Math.PI / 2).translate(0, 1.75, z), dark);
    add(this.crankCam, new THREE.CylinderGeometry(0.05, 0.06, 0.14, 12).rotateX(Math.PI / 2).translate(0, 1.45, 0.28), dark);
    for (const a of [0, 2.1, 4.2]) add(this.crankCam, new THREE.CylinderGeometry(0.02, 0.02, 1.35, 6).rotateX(0.18).rotateY(a).translate(Math.sin(a) * 0.12, 0.65, Math.cos(a) * 0.12), timber);
    R.add(this.crankCam);
    // ammo crates
    for (const [x, y, z] of [[0, 0, 0], [0.62, 0, 0.05], [0.3, 0.36, 0.02]]) add(this.crates, new THREE.BoxGeometry(0.58, 0.36, 0.4).translate(x, y + 0.18, z), olive);
    R.add(this.crates);
    // the pile of spent brass casings, and the ten cartridges on a crate
    const brass = twoTone(new THREE.MeshPhongMaterial({ color: "#d9a441", specular: "#fff0b0", shininess: 60 }), 0.3);
    const cg = new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6), pr2 = rng(5);
    for (let i = 0; i < 260; i++) { const a = pr2() * 6.28, r = Math.sqrt(pr2()) * 0.7; const me = new THREE.Mesh(cg, brass); me.position.set(Math.cos(a) * r, 0.02 + (0.7 - r) * 0.25 * pr2(), Math.sin(a) * r); me.rotation.set(Math.PI / 2, pr2() * 6, 0); this.casings.add(me); }
    R.add(this.casings);
    add(this.ten, new THREE.BoxGeometry(0.8, 0.5, 0.5).translate(0, 0.25, 0), olive);
    for (let i = 0; i < 10; i++) add(this.ten, new THREE.CylinderGeometry(0.018, 0.018, 0.11, 8).translate(-0.33 + i * 0.073, 0.555, 0), brass);
    R.add(this.ten);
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
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear; this.fog.far = L.fogFar + 60;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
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
    for (const m of this.lowClouds) m.visible = false;
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    // ---- props that belong to some shots only ----
    this.poseProps(id, f, t);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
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
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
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
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }

  private poseProps(id: number, f: number, t: number) {
    // truck
    const truckOn = id === 3 || id === 6 || (id === 7 && f >= 1051) || (id === 10 && f < 1642);
    this.truck.visible = truckOn;
    if (truckOn) {
      const x = truckX(f), bump = id === 6 ? 0.06 * Math.abs(Math.sin(t * 9)) : 0;
      this.truck.position.set(x, D0 + bump, ROAD_Z);
      this.truck.rotation.set(id === 6 ? 0.02 * Math.sin(t * 7) : 0, id === 7 ? Math.PI : 0, 0);
    }
    // the working gun
    let gp: V3 | null = null, gyaw = 0;
    if (id === 1 && f < 170) { gp = [18.5, D0, 34.0]; gyaw = 0.2; }
    else if (id === 3 && f >= 485) { gp = [1.9, D0, 10.6]; gyaw = 0.5; }
    else if (id === 4) { gp = [16.4, D0, 16.3]; gyaw = 0.1; }
    else if (id === 5) { gp = [GUN_HIDE[0], D0, GUN_HIDE[2]]; gyaw = 0; }
    else if (id === 6 || (id === 10 && f < 1642)) { gp = [truckX(f) - 1.9, D0 + 1.04, ROAD_Z]; gyaw = Math.PI / 2; }
    else if (id === 9 && f < 1373) { gp = [40.6, D0, 22.4]; gyaw = 0.15; }
    this.gun.visible = !!gp;
    if (gp) { this.gun.position.set(...gp); this.gun.rotation.set(0, gyaw, 0); }
    this.rusty.visible = id === 12;
    this.rusty.position.set(RUST[0], D0, RUST[2]); this.rusty.rotation.set(0.12, 0.7, 0.18);
    this.crankCam.visible = id === 3 && f >= 545;
    this.crankCam.position.set(4.3, D0, 10.2); this.crankCam.rotation.set(0, -0.6, 0);
    this.crates.visible = (id === 3 && f >= 514) || id === 7;
    if (id === 3) this.crates.position.set(-2.6, D0, 10.0); else this.crates.position.set(TENT[0] + 3.1, D0, TENT[2] + 2.6);
    this.casings.visible = id === 7 && f < 1051;
    this.casings.position.set(TENT[0] + 1.9, D0, TENT[2] + 3.9);
    this.ten.visible = id === 10 && f >= 1642 && f < 1699;
    this.ten.position.set(31.2, D0, -5.2);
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
