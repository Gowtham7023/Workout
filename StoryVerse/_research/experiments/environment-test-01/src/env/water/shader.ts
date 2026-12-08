// Stylised P3-compatible water material (Phase 11 water system).
// Built exactly like V3's river (videos/school/world.ts WATER_DECL / WATER_COL): a Lambert material whose colour is an
// ON-SCREEN target pre-inverted through the Neutral tone map (shade.ts untone), lit only by the P3 sun VISIBILITY
// (shadow-map sunVis captured with shade.ts LFB): colour x mix(shadeTint, 1, sunVis). It therefore sits in the same
// two-tone world as every twoTone material without replacing the lighting model.
// Additions over V3:
//  - per-vertex water data `aW` = (depth m, signed shore distance m, foam boost 0..1, turbulence 0..1), baked from the
//    body's shape and, when the terrain is carved, from params.ground (water.ts bakeGround);
//  - depth colour ramp shallow -> mid -> deep (+ optional river-bed texture showing through the shallows);
//  - V3 grazing-angle far colour, mixed toward the scene fog colour = sky-horizon reflection tint (follows the preset);
//  - V3 ripple marks scrolling with the flow (two layers), sun glints in a reflection lobe around the P3 sun;
//  - soft shoreline foam (lace texture threshold, lapping), surf lines travelling to the shore, flow streaks, plunge foam;
//  - gentle vertex waves (ocean), rain rings when ENVU.uWet > 0.3, swamp scum;
//  - palettes for both P3 presets (day / golden), chosen automatically from the current TONE lit colour, and dimmed /
//    flattened by overcast through the same TONE values the compatible multipliers already changed.
import * as THREE from "three";
import { LFB, TONE, untone } from "../../videos/school/shade";
import { ENVU } from "../core/uniforms";
import { HEADLESS } from "../core/tex";
import { marksTex, foamTex } from "./paint";

/** on-screen target colours (sRGB hex). shade = multiplier in cast shadow (V3: [0.5, 0.56, 0.72]) */
export type WaterPalette = { shallow: string; mid: string; deep: string; far: string; crest: string; trough: string; glint: string; foam: string; scum?: string };
export type WaterLook = {
  day: WaterPalette; golden: WaterPalette;
  shade?: [number, number, number];
  depthK?: number;        // metres for the shallow -> deep ramp (1 - exp(-depth / depthK))
  farK?: number;          // 0..1 strength of the grazing-angle far colour
  skyRefl?: number;       // 0..1 far colour -> scene fog/horizon colour
  marks?: [number, number, number]; // crest, trough, glint strengths
  markScale?: number;     // ripple mark tile multiplier (1 = V3 8 m / 40 m tiles)
  flow?: [number, number];// mark scroll velocity in UV metres / s (rivers: [speed, 0] along the path)
  swirl?: number;         // 0..1 second mark layer drifting crosswise (lakes, ocean)
  foamW?: number;         // shore foam band width (m)
  foamK?: number;         // 0..1 foam opacity
  lap?: number;           // shore lapping speed
  streaks?: number;       // 0..1 flow streak foam (rivers / rapids)
  surf?: [number, number, number, number]; // ocean: [zone m, wavelength m, speed m/s, line width 0..1]; zone 0 = off
  wave?: [number, number, number];         // vertex waves: [amplitude m, wavelength m, speed m/s]
  bed?: { tex: THREE.Texture | null; tile: number; k: number }; // river bed through the shallows
  scum?: number;          // 0..1 floating scum / duckweed patches (swamp)
  rain?: number;          // rain-ring response to ENVU.uWet (default 1)
  fall?: boolean;         // waterfall sheet mode (fast streaks down u, white water)
  clipFlat?: boolean;     // discard outside the nominal shore when the ground is not carved (default true)
};

const DECL = /* glsl */ `#include <common>
varying vec3 vWP; varying vec4 vW; varying vec2 vU; varying float vWave;
uniform vec3 uPalD[9]; uniform vec3 uPalG[9]; uniform vec3 wShade; uniform vec3 uLitCol; uniform vec3 uShadeCol;
uniform sampler2D tMkN, tMkF, tFoam, tBed;
uniform float uTime, uWet, wDepthK, wFarK, wSky, wMkS, wSwirl, wFoamW, wFoamK, wLap, wStreak, wBedTile, wBedK, wScum, wRain, wCarved, wClip;
uniform vec3 wMarks; uniform vec2 wFlow; uniform vec4 wSurf; uniform vec3 wWave;
float wHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;

const VDECL = /* glsl */ `#include <common>
attribute vec4 aW; varying vec3 vWP; varying vec4 vW; varying vec2 vU; varying float vWave;
uniform float uTime; uniform vec3 wWave; uniform vec4 wSurf;`;
const VBEGIN = /* glsl */ `#include <begin_vertex>
  vW = aW; vU = uv; vWave = 0.0;
  if (wWave.x > 0.0) {
    vec3 wp0 = (modelMatrix * vec4(transformed, 1.0)).xyz;
    float sd = max(aW.y, 0.0), k = 6.2832 / wWave.y;
    float ph = (sd + uTime * wWave.z) * k;                                   // swell rolling toward the shore
    float sw = sin(ph) * 0.65 + sin(dot(wp0.xz, vec2(0.21, 0.13)) + uTime * 0.9) * 0.25 + sin(dot(wp0.xz, vec2(-0.11, 0.37)) - uTime * 1.3) * 0.15;
    float amp = wWave.x * smoothstep(0.0, 6.0, sd) * (0.55 + 0.45 * smoothstep(40.0, 4.0, sd));
    transformed.y += sw * amp; vWave = sw;
  }`;
const VPROJ = "#include <project_vertex>\n  vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;";

const COL = /* glsl */ `
  float gk = smoothstep(0.3, 0.7, 1.0 - uLitCol.b / max(uLitCol.r, 1e-3));        // 0 day .. 1 golden (P3 lit colour)
  vec3 pShallow = mix(uPalD[0], uPalG[0], gk), pMid = mix(uPalD[1], uPalG[1], gk), pDeep = mix(uPalD[2], uPalG[2], gk);
  vec3 pFar = mix(uPalD[3], uPalG[3], gk), pCrest = mix(uPalD[4], uPalG[4], gk), pTrough = mix(uPalD[5], uPalG[5], gk);
  vec3 pGlint = mix(uPalD[6], uPalG[6], gk), pFoam = mix(uPalD[7], uPalG[7], gk), pScum = mix(uPalD[8], uPalG[8], gk);
  float dep = max(vW.x, 0.0), sd = vW.y, fb = vW.z, turb = vW.w;
  if (wClip > 0.5 && wCarved < 0.5 && sd < 0.0) discard;
  vec3 wV = vWP - cameraPosition; float wd = length(wV);
  // ---- depth ramp (+ bed through the shallows) ----
  float dk = 1.0 - exp(-dep / wDepthK);
  vec3 wc = mix(pShallow, pMid, smoothstep(0.0, 0.55, dk)); wc = mix(wc, pDeep, smoothstep(0.5, 1.0, dk));
  if (wBedK > 0.0) { vec3 bed = texture2D(tBed, vU / wBedTile).rgb; wc = mix(wc, bed * pShallow * 2.2, wBedK * (1.0 - smoothstep(0.0, 0.45, dk)) * smoothstep(30.0, 6.0, wd)); }
  // ---- V3 grazing-angle far colour, tinted toward the horizon / fog colour (sky reflection) ----
  float wDep = asin(clamp(-wV.y / max(wd, 1e-3), 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 farC = pFar;
  #ifdef USE_FOG
    farC = mix(pFar, fogColor, wSky);
  #endif
  wc = mix(wc, farC, smoothstep(0.35, 1.0, wf) * wFarK);
  // ---- ripple marks (two layers along the flow) ----
  vec2 fl = wFlow * uTime;
  vec2 q = vU - fl;
  vec2 q2 = vec2(vU.y, -vU.x) * 0.83 - vec2(fl.y, -fl.x) * 0.6 + vec2(uTime * 0.11 * wSwirl, 0.0) + 3.7;
  float far = smoothstep(25.0, 90.0, wd);
  vec4 mk = mix(texture2D(tMkN, q / (8.0 * wMkS)), texture2D(tMkF, q / (40.0 * wMkS) + 0.37), far);
  if (wSwirl > 0.0) mk = max(mk, mix(texture2D(tMkN, q2 / (11.0 * wMkS)), texture2D(tMkF, q2 / (52.0 * wMkS)), far) * wSwirl);
  if (vWave != 0.0) { float cr = smoothstep(0.55, 0.95, vWave); wc = mix(wc, pCrest, cr * 0.35); wc = mix(wc, pTrough, smoothstep(-0.4, -0.95, vWave) * 0.25); }
  wc = mix(wc, pTrough, mk.g * 0.6 * wMarks.y);
  wc = mix(wc, pCrest, mk.r * 0.7 * wMarks.x);
  // ---- sun glints: marks inside a broad reflection lobe around the P3 sun ----
  float wGl = mk.b * (0.3 + 0.5 * wf) * wMarks.z * 0.6;
  #if NUM_DIR_LIGHTS > 0
    vec3 sunW = normalize((vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz);
    vec3 Rf = reflect(normalize(wV), vec3(0.0, 1.0, 0.0));
    float lobe = pow(max(dot(Rf, sunW), 0.0), 7.0);
    wGl += (mk.b * 1.4 + mk.r * 1.1) * lobe * wMarks.z;
  #endif
  // ---- foam ----
  vec4 fo = texture2D(tFoam, (vU - fl * 1.0) / 2.6);
  vec4 fo2 = texture2D(tFoam, vec2(vU.y, vU.x) / 4.3 + vec2(0.13, uTime * 0.02));
  float lace = fo.r * 0.62 + fo2.g * 0.38;
  float sdE = sd;
  if (wCarved > 0.5) sdE = min(sd > 0.0 ? sd : 1e3, dep / 0.32);
  float lap = 0.5 + 0.5 * sin(uTime * wLap - sdE * 2.6 + fo2.b * 3.0);
  float shoreF = (1.0 - smoothstep(0.0, wFoamW * (0.65 + 0.35 * lap), sdE));
  float foam = smoothstep(1.0 - shoreF, 1.0 - shoreF + 0.16, lace) * shoreF + (1.0 - smoothstep(0.0, wFoamW * 0.16, sdE)) * 0.85;
  if (wSurf.x > 0.0) {                                                         // surf lines rolling to the shore
    float ph = (sdE + uTime * wSurf.z) / wSurf.y;
    float band = fract(ph), age = smoothstep(wSurf.x, wSurf.x * 0.15, sdE);
    float ln = smoothstep(1.0 - wSurf.w * (0.4 + age), 1.0, band) * smoothstep(0.0, 0.06, 1.0 - band);
    float trail = smoothstep(0.55, 1.0, band) * 0.6 * age;
    foam = max(foam, smoothstep(0.35, 0.6, lace + ln * 0.75 * age + trail * fo.g * 0.5) * max(ln, trail) * age);
    foam = max(foam, (1.0 - smoothstep(0.0, wSurf.x * 0.22, sdE)) * smoothstep(0.3, 0.55, fo.g * 0.7 + lace * 0.5) * (0.6 + 0.4 * lap));
  }
  if (wStreak > 0.0) {                                                         // flow streaks (banks, rocks, rapids)
    float st = texture2D(tFoam, vec2((vU.x - fl.x * 1.15) / 7.0, vU.y / 1.3)).b;
    float k = clamp(fb + turb * 0.6, 0.0, 1.0) * wStreak;
    foam = max(foam, smoothstep(1.0 - k * 0.55, 1.0 - k * 0.55 + 0.1, st * 0.65 + lace * 0.45) * k);
  }
  foam = max(foam, smoothstep(1.0 - fb, 1.0 - fb + 0.2, lace) * fb);           // plunge / rock foam
  // ---- rain rings ----
  float rk = smoothstep(0.3, 0.9, uWet) * wRain;
  if (rk > 0.0 && wd < 45.0) {
    vec2 c = vWP.xz / 0.55, ci = floor(c), cf = fract(c) - 0.5;
    float h = wHash(ci), ph2 = fract(uTime * 1.25 + h);
    vec2 o = vec2(wHash(ci + 3.1), wHash(ci + 7.7)) - 0.5;
    float r = length(cf - o * 0.5), rr = ph2 * 0.42;
    float ring = (1.0 - smoothstep(0.0, 0.045, abs(r - rr))) * (1.0 - ph2) * step(0.25, h);
    wc = mix(wc, pCrest, ring * rk * 0.8 * smoothstep(45.0, 10.0, wd));
  }
  // ---- swamp scum ----
  if (wScum > 0.0) { float sc = texture2D(tFoam, vU / 9.0 + 0.21).g * 0.7 + texture2D(tFoam, vU / 3.1).g * 0.3; wc = mix(wc, pScum, smoothstep(0.5 - wScum * 0.25, 0.6 - wScum * 0.25, sc) * 0.7 * (0.75 + 0.25 * texture2D(tFoam, vU / 1.7).r)); }
  #ifdef WATER_FALL
    float sh = texture2D(tFoam, vec2(vU.y / 1.1, (vU.x - uTime * 3.2) / 5.0)).b;
    float sh2 = texture2D(tFoam, vec2(vU.y / 0.7 + 0.3, (vU.x - uTime * 4.1) / 2.2)).r;
    wc = mix(pMid, pShallow, smoothstep(0.3, 0.7, sh));
    foam = max(smoothstep(0.55, 0.75, sh * 0.6 + sh2 * 0.5) * 0.85, smoothstep(0.6, 1.0, fb) * smoothstep(0.3, 0.5, lace));
    foam = max(foam, 1.0 - smoothstep(0.0, 0.5, vU.x));
    float ragged = 0.08 + 0.75 * smoothstep(0.25, 0.8, texture2D(tFoam, vec2(vU.x / 1.6 - uTime * 1.4, vU.y * 0.35 + 0.2)).b);
    if (sd < ragged * smoothstep(0.2, 1.2, vU.x)) discard;                     // torn, broken sheet edges
    foam = max(foam, 1.0 - smoothstep(ragged, ragged + 0.25, sd));
  #endif
  wc = mix(wc, pFoam, clamp(foam, 0.0, 1.0) * wFoamK);
  // ---- overcast: the compatible multipliers already lowered lit / raised shade; follow them ----
  float baseL = mix(1.505, 0.822, gk), litK = dot(uLitCol, vec3(0.2126, 0.7152, 0.0722)) / baseL;
  wc *= 0.35 + 0.65 * clamp(litK, 0.0, 1.15);
  float shR = dot(uShadeCol, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uLitCol, vec3(0.2126, 0.7152, 0.0722)), 1e-3);
  vec3 wsh = mix(wShade, vec3(1.0), clamp((shR / 0.197 - 1.0) * 0.4, 0.0, 0.85));
  wGl = min(wGl, max(mk.b, mk.r) * 1.6) * (1.0 - foam) * clamp(litK * 1.2 - 0.2, 0.0, 1.0);   // glints only on marks
  diffuseColor.rgb = wc;`;
const LEND = `#include <lights_fragment_end>
  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wsh, vec3(1.0), sunVis) + pGlint * wGl * sunVis;
  reflectedLight.indirectDiffuse = vec3(0.0);`;

const pal = (p: WaterPalette) => [p.shallow, p.mid, p.deep, p.far, p.crest, p.trough, p.glint, p.foam, p.scum ?? p.mid].map((h) => untone(h));
let dummy: THREE.DataTexture | null = null;
const dummyTex = () => (dummy ??= Object.assign(new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1), { needsUpdate: true }));

export type WaterMat = THREE.MeshLambertMaterial & { userData: { wu: Record<string, { value: unknown }> } };
/** new water material (one per body: its uniforms carry the per-mesh `wCarved` flag) */
export const waterMaterial = (L: WaterLook): THREE.Material => {
  if (HEADLESS()) return new THREE.MeshLambertMaterial({ color: L.day.mid });
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: L.fall ? THREE.DoubleSide : THREE.FrontSide }) as WaterMat;
  const wu: Record<string, { value: unknown }> = {
    uPalD: { value: pal(L.day) }, uPalG: { value: pal(L.golden) }, wShade: { value: new THREE.Vector3(...(L.shade ?? [0.5, 0.56, 0.72])) },
    tMkN: { value: marksTex("near") }, tMkF: { value: marksTex("far") }, tFoam: { value: foamTex() }, tBed: { value: L.bed?.tex ?? dummyTex() },
    wDepthK: { value: L.depthK ?? 1.6 }, wFarK: { value: L.farK ?? 1 }, wSky: { value: L.skyRefl ?? 0.35 }, wMkS: { value: L.markScale ?? 1 },
    wSwirl: { value: L.swirl ?? 0 }, wFoamW: { value: L.foamW ?? 0.8 }, wFoamK: { value: L.foamK ?? 0.92 }, wLap: { value: L.lap ?? 1.3 },
    wStreak: { value: L.streaks ?? 0 }, wBedTile: { value: L.bed?.tile ?? 2 }, wBedK: { value: L.bed?.tex ? L.bed.k : 0 }, wScum: { value: L.scum ?? 0 },
    wRain: { value: L.rain ?? 1 }, wCarved: { value: 0 }, wClip: { value: L.clipFlat === false ? 0 : 1 },
    wMarks: { value: new THREE.Vector3(...(L.marks ?? [1, 1, 1])) }, wFlow: { value: new THREE.Vector2(...(L.flow ?? [0.05, 0.02])) },
    wSurf: { value: new THREE.Vector4(...(L.surf ?? [0, 1, 1, 0])) }, wWave: { value: new THREE.Vector3(...(L.wave ?? [0, 1, 1])) },
  };
  m.userData.wu = wu;
  if (L.fall) m.defines = { WATER_FALL: "" };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wu, { uTime: ENVU.uTime, uWet: ENVU.uWet, uLitCol: TONE.uLitCol, uShadeCol: TONE.uShadeCol });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", VDECL).replace("#include <begin_vertex>", VBEGIN).replace("#include <project_vertex>", VPROJ);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", DECL)
      .replace("#include <map_fragment>", COL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", LEND);
  };
  m.customProgramCacheKey = () => "envWater1" + (L.fall ? "_fall" : "");
  return m;
};
/** set the carved flag (ground below the water surface: depth + shore come from the terrain) */
export const setCarved = (m: THREE.Material, on: boolean) => { const wu = (m.userData as { wu?: Record<string, { value: unknown }> }).wu; if (wu) wu.wCarved.value = on ? 1 : 0; };
