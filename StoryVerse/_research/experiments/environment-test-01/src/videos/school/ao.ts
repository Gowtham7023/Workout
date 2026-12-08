// Independent screen-space ambient occlusion for the lighting test (written from scratch; no third-party code).
// It reuses the world-only depth + view-space normal that InkPass already renders (so no extra scene render), is
// normal-oriented (a sample only occludes if it lies above the surface plane), blurs depth-aware, and is applied
// ONLY where the world is the nearest thing on screen (character cards / effect cards keep their own lighting).
import * as THREE from "three";
import { Pass } from "postprocessing";
import type { InkPass } from "./ink";

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const COMMON = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tDepth; uniform sampler2D tNormal; uniform vec2 texel;
uniform float cNear; uniform float cFar; uniform float p00; uniform float p11;
float linZ(float d){ return 2.0 * cNear * cFar / (cFar + cNear - (2.0 * d - 1.0) * (cFar - cNear)); }
vec3 viewPos(vec2 uv, float z){ return vec3((uv.x * 2.0 - 1.0) * z / p00, (uv.y * 2.0 - 1.0) * z / p11, -z); }
`;
const AO_FRAG = COMMON + /* glsl */ `
uniform float radius; uniform float bias; uniform float pxScale; uniform float fadeNear; uniform float fadeFar; uniform float gain;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  float d = texture2D(tDepth, vUv).r;
  if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  float z = linZ(d);
  vec3 n = texture2D(tNormal, vUv).xyz; if (dot(n, n) < 0.01) { gl_FragColor = vec4(1.0); return; } n = normalize(n);
  vec3 pc = viewPos(vUv, z);
  float rpx = clamp(radius * p11 * 0.5 / z * (1.0 / texel.y), 3.0 * pxScale, 80.0 * pxScale);
  float rot = ign(gl_FragCoord.xy) * 6.2831853;
  float occ = 0.0;
  for (int i = 0; i < 16; i++) {
    float a = rot + float(i) * 2.399963;
    float r = rpx * (0.15 + 0.85 * (float(i) + 0.5) / 16.0);
    vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;
    float ds = texture2D(tDepth, uv).r;
    if (ds >= 0.99999) continue;
    vec3 v = viewPos(uv, linZ(ds)) - pc;
    float len = length(v);
    if (len < 1e-4 || len > radius * 1.6) continue;
    float h = max(dot(n, v) / len - bias, 0.0);
    occ += h * (1.0 - smoothstep(radius * 0.6, radius * 1.6, len));
  }
  occ = clamp(occ / 16.0 * gain, 0.0, 1.0);
  occ *= 1.0 - smoothstep(fadeNear, fadeFar, z);
  gl_FragColor = vec4(1.0 - occ, 0.0, 0.0, 1.0);
}`;
const BLUR_FRAG = COMMON + /* glsl */ `
uniform sampler2D tAO; uniform vec2 dir;
void main(){
  float zc = linZ(texture2D(tDepth, vUv).r); float s = 0.0, w = 0.0;
  for (int i = -4; i <= 4; i++) {
    vec2 uv = vUv + dir * texel * float(i) * 1.5;
    float zz = linZ(texture2D(tDepth, uv).r);
    float k = exp(-float(i * i) / 8.0) * max(0.0, 1.0 - abs(zz - zc) / (0.05 * zc + 0.03));
    s += texture2D(tAO, uv).r * k; w += k;
  }
  gl_FragColor = vec4(w > 0.0 ? s / w : 1.0, 0.0, 0.0, 1.0);
}`;
const COMP_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D inputBuffer; uniform sampler2D tAO; uniform sampler2D tDepth; uniform sampler2D tMain;
uniform float cNear; uniform float cFar; uniform vec3 aoTint; uniform float strength; uniform float debug;
float linZ(float d){ return 2.0 * cNear * cFar / (cFar + cNear - (2.0 * d - 1.0) * (cFar - cNear)); }
void main(){
  vec4 c = texture2D(inputBuffer, vUv);
  float dw = texture2D(tDepth, vUv).r, dm = texture2D(tMain, vUv).r;
  float zw = linZ(dw), zm = linZ(dm);
  float worldFront = (dw < 0.99999 && abs(zw - zm) < 0.02 * zw + 0.02) ? 1.0 : 0.0;  // not behind a card / sprite
  float occ = (1.0 - texture2D(tAO, vUv).r) * strength * worldFront;
  if (debug > 0.5) { gl_FragColor = vec4(vec3(1.0 - occ), 1.0); return; }
  c.rgb *= mix(vec3(1.0), aoTint, occ);
  gl_FragColor = c;
}`;

export class AoPass extends Pass {
  strength = 0.9; radius = 0.7; bias = 0.05; debug = 0; gain = 2.2;
  tint = new THREE.Vector3(0.6, 0.62, 0.8);
  private ink: InkPass | null = null;
  private mainDepth: THREE.Texture | null = null;
  private aoRT: THREE.WebGLRenderTarget; private blurRT: THREE.WebGLRenderTarget;
  private aoMat: THREE.ShaderMaterial; private blurMat: THREE.ShaderMaterial; private compMat: THREE.ShaderMaterial;
  private fsScene = new THREE.Scene(); private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh; private cam: THREE.PerspectiveCamera;
  constructor(camera: THREE.PerspectiveCamera) {
    super("AoPass");
    this.cam = camera; this.needsSwap = true; this.needsDepthTexture = true;
    const rt = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });
    this.aoRT = rt(); this.blurRT = rt();
    const proj = () => ({ texel: { value: new THREE.Vector2(1, 1) }, cNear: { value: 0.1 }, cFar: { value: 1500 }, p00: { value: 1 }, p11: { value: 1 } });
    const mat = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.aoMat = mat(AO_FRAG, { ...proj(), tDepth: { value: null }, tNormal: { value: null }, radius: { value: 0.7 }, bias: { value: 0.05 }, pxScale: { value: 1 }, fadeNear: { value: 60 }, fadeFar: { value: 160 }, gain: { value: 2.2 } });
    this.blurMat = mat(BLUR_FRAG, { ...proj(), tDepth: { value: null }, tNormal: { value: null }, tAO: { value: null }, dir: { value: new THREE.Vector2(1, 0) } });
    this.compMat = mat(COMP_FRAG, { inputBuffer: { value: null }, tAO: { value: null }, tDepth: { value: null }, tMain: { value: null }, cNear: { value: 0.1 }, cFar: { value: 1500 }, aoTint: { value: this.tint }, strength: { value: 1 }, debug: { value: 0 } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.aoMat); this.quad.frustumCulled = false; this.fsScene.add(this.quad);
  }
  /** use the world depth + normal that this InkPass renders each frame (InkPass must run before this pass) */
  bind(ink: InkPass) { this.ink = ink; }
  override setDepthTexture(t: THREE.Texture) { this.mainDepth = t; }
  override setSize(w: number, h: number) {
    this.aoRT.setSize(w, h); this.blurRT.setSize(w, h);
    for (const m of [this.aoMat, this.blurMat]) { (m.uniforms.texel.value as THREE.Vector2).set(1 / w, 1 / h); }
    this.aoMat.uniforms.pxScale.value = h / 1920;
  }
  override render(renderer: THREE.WebGLRenderer, inputBuffer: THREE.WebGLRenderTarget, outputBuffer: THREE.WebGLRenderTarget) {
    if (!this.ink) throw new Error("AoPass: call bind(inkPass) first");
    const depth = this.ink.worldDepthTexture, nrm = this.ink.worldNormalTexture, e = this.cam.projectionMatrix.elements;
    for (const m of [this.aoMat, this.blurMat, this.compMat]) {
      const u = m.uniforms; u.cNear.value = this.cam.near; u.cFar.value = this.cam.far; if (u.p00) { u.p00.value = e[0]; u.p11.value = e[5]; }
    }
    this.aoMat.uniforms.tDepth.value = depth; this.aoMat.uniforms.tNormal.value = nrm;
    this.aoMat.uniforms.radius.value = this.radius; this.aoMat.uniforms.bias.value = this.bias; this.aoMat.uniforms.gain.value = this.gain;
    this.quad.material = this.aoMat; renderer.setRenderTarget(this.aoRT); renderer.render(this.fsScene, this.fsCam);
    this.blurMat.uniforms.tDepth.value = depth; this.blurMat.uniforms.tNormal.value = nrm;
    this.blurMat.uniforms.tAO.value = this.aoRT.texture; (this.blurMat.uniforms.dir.value as THREE.Vector2).set(1, 0);
    this.quad.material = this.blurMat; renderer.setRenderTarget(this.blurRT); renderer.render(this.fsScene, this.fsCam);
    this.blurMat.uniforms.tAO.value = this.blurRT.texture; (this.blurMat.uniforms.dir.value as THREE.Vector2).set(0, 1);
    this.quad.material = this.blurMat; renderer.setRenderTarget(this.aoRT); renderer.render(this.fsScene, this.fsCam);
    const c = this.compMat.uniforms;
    c.inputBuffer.value = inputBuffer.texture; c.tAO.value = this.aoRT.texture; c.tDepth.value = depth; c.tMain.value = this.mainDepth;
    c.strength.value = this.strength; c.debug.value = this.debug;
    this.quad.material = this.compMat; renderer.setRenderTarget(this.renderToScreen ? null : outputBuffer); renderer.render(this.fsScene, this.fsCam);
  }
  override dispose() { this.aoRT.dispose(); this.blurRT.dispose(); this.aoMat.dispose(); this.blurMat.dispose(); this.compMat.dispose(); this.quad.geometry.dispose(); }
}
