// EnvWorld: hosts one environment SceneSpec inside the UNCHANGED P3_premium lighting pipeline of V3 (shade.ts two-tone
// uniforms, PCSS sun shadows from softshadow.ts, the lights.ts presets, camera-relative sun, tone-map-inverted sky and
// fog, cloud cards), plus the approved character system. It mirrors World.update() in videos/school/world.ts; sky and
// weather presets can only MODULATE the P3 values through the documented compatible multipliers (SkyData.tone,
// WeatherData.overcast/fogK), they never replace the lighting model.
import * as THREE from "three";
import "../../videos/school/world"; // side effect: installs the P3 PCSS soft-shadow shader chunk exactly once
import { lt } from "../../videos/school/lighttest";
import { LIGHTS, LOOK } from "../../videos/school/lights";
import { TONE, CHAR, untone, twoTone } from "../../videos/school/shade";
import { NOINK } from "../../videos/school/ink";
import { penK } from "../../videos/school/softshadow";
import { cloudHD } from "../../videos/school/paint";
import { CharSystem } from "../../videos/school/char/actor";
import { ENVU } from "../core/uniforms";
import { rng } from "../core/rand";
import type { SceneSpec } from "./types";
import { WeatherFx } from "../atmos/weatherfx";

const FPS = 30;
const SKY_VS = "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FS = `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; uniform float uStars; varying vec3 vP;
  float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
  void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
    vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
    c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
    if (uStars > 0.0) { vec3 q = floor(normalize(vP) * 420.0); float s = step(0.9975, hs(q)) * smoothstep(0.05, 0.4, el); c += vec3(s) * uStars; }
    gl_FragColor = vec4(c, 1.0); }`;

export class EnvWorld {
  root = new THREE.Group();
  content: THREE.Object3D | null = null;
  private chars: CharSystem | null = null;
  private hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
  private sun = new THREE.DirectionalLight("#fff0d6", 2.6);
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private clouds: THREE.Mesh[] = [];
  private sunDisc: THREE.Sprite;
  private studio: THREE.Mesh | null = null;
  private weather: WeatherFx | null = null;
  private sunDir: THREE.Vector3 | null = null;
  private v = new THREE.Vector3();

  constructor(public spec: SceneSpec) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() }, uStars: { value: 0 } },
      vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    const dc = document.createElement("canvas"); dc.width = dc.height = 128; const dg = dc.getContext("2d")!;
    const gr = dg.createRadialGradient(64, 64, 40, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); dg.fillStyle = gr; dg.fillRect(0, 0, 128, 128);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dc), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.renderOrder = -0.5; this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const sky = spec.sky, L = sky?.light ?? spec.light;
    const cl = sky?.cloud ?? (spec.studio || spec.indoor ? undefined : { ...LOOK[L].cloud, count: 9, height: 130, size: 150 });
    if (cl && cl.count > 0) {
      const maps = [0, 1, 2, 3].map((k) => cloudHD(k + 10 * Math.round(cl.height), { lit: cl.lit, mid: cl.mid, shade: cl.shade }));
      const r = rng(77);
      for (let i = 0; i < cl.count; i++) {
        const a = (i / cl.count) * Math.PI * 2 + r() * 0.5, d = 560 + r() * 200, w = cl.size * (0.7 + r() * 0.7);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: maps[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
        m.position.set(Math.cos(a) * d, cl.height * (0.7 + r() * 0.8), Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
        this.clouds.push(m); R.add(m);
      }
    }
    if (spec.studio) {
      const g = new THREE.Mesh(new THREE.CircleGeometry(60, 64), twoTone(new THREE.MeshLambertMaterial({ color: "#c9c6bf" })));
      g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.position.y = -0.002; this.studio = g; R.add(g);
    }
    if (spec.weather?.particles) { this.weather = new WeatherFx(spec.weather); R.add(this.weather.obj); }
    this.content = spec.build();
    R.add(this.content);
  }

  /** camera-relative sun (as world.ts shotSun): az from the scene camera's mean forward, frozen for the whole scene */
  private sunFor() {
    if (this.sunDir) return this.sunDir;
    const s = this.spec, L = LIGHTS[s.sky?.light ?? s.light], n = s.frames ?? 1;
    let fx = 0, fz = 0;
    for (let f = 0; f < n; f += Math.max(1, Math.floor(n / 12))) { const c = s.cam(f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], l = Math.hypot(x, z) || 1; fx += x / l; fz += z / l; }
    const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
    const az = THREE.MathUtils.degToRad(s.sky?.sun?.az ?? L.az), el = THREE.MathUtils.degToRad(s.sky?.sun?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    this.sunDir = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    return this.sunDir;
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = this.spec, t = f / FPS, light = s.sky?.light ?? s.light, L = LIGHTS[light], K = LOOK[light], LT = lt(), W = s.weather;
    const c = s.cam(f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll ?? 0);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = new THREE.Vector3(...c.look), dist = cam.position.distanceTo(focus), sunDir = this.sunFor();
    ENVU.uTime.value = t; ENVU.uWindK.value = W?.wind ?? 0.3; ENVU.uWet.value = W?.wet ?? 0; ENVU.uSnow.value = W?.snowCover ?? 0;
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = s.shadowR ?? THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95);
    if (LT.shadowSnap) {
      const fw = this.v.copy(sunDir).negate(), rt = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(rt, fw), tx = (2 * Rr) / this.sun.shadow.mapSize.x, a = focus.dot(rt), b = focus.dot(up);
      focus.addScaledVector(rt, Math.round(a / tx) * tx - a).addScaledVector(up, Math.round(b / tx) * tx - b);
    }
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    if (LT.pcss) this.sun.shadow.radius = penK(LT.sunDeg, sc.far - sc.near, Rr);
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    // ---- P3 two-tone values, then the compatible multipliers from sky / weather presets ----
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    if (LT.shadeNeutral > 0) for (const v of [TONE.uShadeCol.value, TONE.uShadeLift.value]) {
      const y = 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z; v.lerp(this.v.set(1.03 * y, 0.975 * y, 1.06 * y), LT.shadeNeutral); }
    if (LT.exposure !== 1) { TONE.uLitCol.value.multiplyScalar(LT.exposure); TONE.uShadeCol.value.multiplyScalar(LT.exposure); }
    const ov = W?.overcast ?? 0, tn = s.sky?.tone ?? {};
    TONE.uLitCol.value.multiplyScalar((tn.lit ?? 1) * (1 - 0.42 * ov));
    TONE.uShadeCol.value.multiplyScalar((tn.shade ?? 1) * (1 + 1.1 * ov));
    TONE.uCookie.value = s.indoor ? 0 : LT.cookie; TONE.uCookieScale.value = LT.cookieScale;
    TONE.uLambert.value = L.lambert * (tn.lambert ?? 1); TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat * (tn.sat ?? 1) * (1 - 0.25 * ov);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad * LT.faceGrad;
    CHAR.uBodyGrad.value = L.bodyGrad * LT.faceGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky ----
    const su = this.skyMat.uniforms, stops = s.sky?.stops ?? K.sky;
    if (s.studio) ["#d9dde2", "#d4d9df", "#cfd5dc", "#c9d0d8", "#c3cad4"].forEach((h, i) => untone(h, su["c" + i].value));
    else stops.c.forEach((h, i) => untone(ov > 0 ? mixGrey(h, ov) : h, su["c" + i].value));
    const e = stops.e.map((deg) => THREE.MathUtils.degToRad(deg)); su.e.value.set(e[1], e[2], e[3], e[4]);
    su.uStars.value = s.sky?.stars ? 0.9 : 0;
    this.sky.position.copy(cam.position);
    // ---- fog ----
    untone(W?.fogColor ?? s.sky?.fog?.color ?? L.fog, this.fog.color);
    if (s.indoor || s.studio) { this.fog.near = 200; this.fog.far = 900; }
    else {
      this.fog.near = L.fogNear * (s.sky?.fog?.nearK ?? 1) * (W?.fogK ?? 1); this.fog.far = L.fogFar * LT.fogFarK * (s.sky?.fog?.farK ?? 1) * (W?.fogK ?? 1);
      if (LT.fogSat > 0 && !W?.fogColor && !s.sky?.fog?.color) this.fog.color.lerp(untone(stops.c[1]), LT.fogSat);
    }
    scene.fog = this.fog; scene.background = null;
    const disc = s.sky?.sun?.disc ?? (light === "golden" ? L.sunDisc : null);
    this.sunDisc.visible = !!disc && !s.indoor && !s.studio && ov < 0.5;
    if (this.sunDisc.visible) { this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900); this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7))); }
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);
    if (this.weather) this.weather.update(t, cam);
    s.update?.(t, f, cam);
    // ---- characters ----
    if (s.chars) {
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      const list = s.chars(t, { pos: cam.position, right });
      if (!this.chars) this.chars = new CharSystem(this.root);
      this.chars.update(list, cam, sunDir, light === "golden");
      s.afterChars?.(this.chars.last, t);
    }
    return new THREE.Vector3(...c.look);
  }
}
const mixGrey = (hex: string, k: number) => { const c = new THREE.Color(hex), y = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; c.lerp(new THREE.Color(y * 1.02, y * 1.03, y * 1.08), 0.75 * k); return "#" + c.getHexString(); };
