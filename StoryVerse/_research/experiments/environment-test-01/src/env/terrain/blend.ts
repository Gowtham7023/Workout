// Surface-blend material (terrain agent): blends up to 4 library material textures in ONE twoTone Lambert material,
// so the P3_premium lighting (two-tone sun/shade bands, PCSS shadows, ink, AO) applies unchanged. twoTone's own
// onBeforeCompile runs first; we wrap it and only replace <map_fragment> (albedo blend) and <normal_fragment_maps>
// (blended normal-map perturbation), plus a few varyings in the vertex shader.
//
// Weight sources (mode):
//   "attr" : per-vertex splat weights (attribute aSplat, vec4) computed on the CPU from slope / height / noise / painted
//            masks (terrain heightfields). Not merge-safe (custom attribute): terrain is added "live" by the assembler.
//   "auto" : weights computed in the shader from the WORLD normal and position (rocks, cliffs, formations): layer 0 =
//            base, layer 1 = dusting on up-facing surfaces (moss / grass / sand / snow), layer 2 = optional high-altitude
//            layer (snow above uAutoH). Merge-safe and instancing-safe (no custom attributes).
//   "road" : attribute aRoad (x = across coordinate: 0 centre, 1 at the core edge, 2 at the outer shoulder edge;
//            y = wear 0..1): core layer -> shoulder layer -> noisy discard into whatever lies underneath (the terrain).
// Projections per layer: "xz" (world plan view, metres), "uv" (mesh uv in metres, e.g. along a road), "tri" (world
// triplanar, for steep rock).
// Natural transitions: weights are perturbed by per-layer fbm noise (several scales) and sharpened with a height
// blend that uses each layer's albedo luminance as a height proxy (stones / blades poke through soil and sand).
// Anti-tiling: each xz / uv layer is sampled twice (second sample rotated 37 deg, scaled x0.71, offset) and the two
// are mixed by a low-frequency noise. Far falloff: beyond uFar.x the layer is mixed with a x0.23 macro-scale sample
// and the normal strength fades. Macro colour variation: tens-of-metres fbm on value/hue plus vertex colours.
import * as THREE from "three";
import { twoTone } from "../../videos/school/shade";
import { mat } from "../materials/library";
import { get } from "../core/registry";
import { ENVU } from "../core/uniforms";
import type { MaterialEntry } from "../core/types";

export type Proj = "xz" | "uv" | "tri";
export type Layer = {
  id: string;                    // library material id (mat_...)
  name?: string;                 // surface name reported by userData.surface (default: id without "mat_")
  tint?: string | [number, number, number]; // multiplies the texture (hex, or linear gains that may exceed 1: brighter / hue shift)
  scale?: number;                // multiplies the material's metre tile (1 = true scale)
  proj?: Proj;                   // default "xz"
  nrm?: number;                  // normal-map strength (default 0.9)
  hb?: number;                   // height-blend bias (positive = wins transitions, e.g. rock, grass over soil)
};
export type BlendOpts = {
  mode: "attr" | "auto" | "road";
  layers: Layer[];
  noise?: number;                // weight noise amplitude (default 0.35)
  band?: number;                 // transition softness (default 0.14)
  hk?: number;                   // height-blend strength from albedo luminance (default 0.35)
  macro?: number;                // macro value variation (default 0.16)
  macroScale?: number;           // metres (default 26)
  far?: [number, number];        // far falloff start / end distance (default 25, 120)
  vertexColors?: boolean;        // multiply by vertex colours (macro tint, baked AO) - default true for attr / auto
  auto?: { up?: number; soft?: number; h?: number; hSoft?: number };  // auto mode: dusting threshold on normal.y, snow line
  road?: { edgeNoise?: number; discard?: number };
  gain?: number;                 // overall albedo gain (default 1)
  contrast?: number;             // texture contrast around its local mean (default 1.35)
  sat?: number;                  // albedo saturation around luminance (default 0.78: ground stays calm, refs 0.40-0.60)
  key?: string;
};

const tileOf = (id: string) => ((get(id) as MaterialEntry | undefined)?.tile ?? 3);

const COMMON = /* glsl */ `
varying vec3 vTW; varying vec3 vTN; varying vec2 vTUv;
#ifdef TB_ATTR
varying vec4 vSplat;
#endif
#ifdef TB_ROAD
varying vec2 vRoad;
#endif
uniform sampler2D tMap0, tMap1, tMap2, tMap3, tNrm0, tNrm1, tNrm2, tNrm3;
uniform vec4 tP0, tP1, tP2, tP3;      // x = 1/tile (1/m), y = normal strength, z = height bias, w = has texture
uniform vec3 tTint0, tTint1, tTint2, tTint3;
uniform vec4 tCfg;                    // x = noise amp, y = band, z = height-blend k, w = macro amp
uniform vec4 tCfg2;                   // x = macro scale, y = far start, z = far end, w = seed offset
uniform vec4 tAuto;                   // auto: x = up threshold, y = soft, z = snow height, w = snow soft
uniform vec4 tRoad; uniform vec4 tCfg3;          // x = texture contrast                   // road: x = edge noise, y = discard start (across), z/w unused
uniform float uWet; uniform float uSnow; uniform float tSat;
vec3 tPert = vec3(0.0);
float tbHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float tbNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( tbHash( i ), tbHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( tbHash( i + vec2( 0.0, 1.0 ) ), tbHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float tbFbm( vec2 p ) { return 0.5 * tbNoise( p ) + 0.3 * tbNoise( p * 2.13 + 17.1 ) + 0.2 * tbNoise( p * 4.37 + 3.7 ); }
float tbLum( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
const mat2 TB_R = mat2( 0.7986, -0.6018, 0.6018, 0.7986 );
// planar sample (xz or uv) with anti-tiling + far macro sample; returns albedo, writes tangent-plane normal xy
vec3 tbPlanar( sampler2D M, sampler2D N, vec2 uv, float s, float k, float farK, out vec2 nOut ) {
  vec2 a = uv * s, b = TB_R * ( uv * s * 0.71 ) + vec2( 0.37, 0.11 );
  vec3 ca = texture2D( M, a ).rgb, cb = texture2D( M, b ).rgb;
  vec2 na = texture2D( N, a ).xy * 2.0 - 1.0, nb = transpose( TB_R ) * ( texture2D( N, b ).xy * 2.0 - 1.0 );
  vec3 c = mix( ca, cb, k );
  vec3 cm = mix( texture2D( M, a, 6.0 ).rgb, texture2D( M, b, 6.0 ).rgb, k );     // local mean (coarse mip)
  c = max( cm + ( c - cm ) * tCfg3.x * ( 1.0 - 0.5 * farK ), 0.0 );                 // texture contrast (detail energy)
  nOut = mix( na, nb, k ) * ( 1.0 - 0.75 * farK );
  if ( farK > 0.0 ) c = mix( c, texture2D( M, uv * s * 0.23 + vec2( 0.53, 0.29 ) ).rgb, farK * 0.55 );
  return c;
}
// world triplanar sample; returns albedo, writes a world-space normal perturbation
vec3 tbTri( sampler2D M, sampler2D N, vec3 p, vec3 n, float s, float farK, out vec3 pert ) {
  vec3 bw = pow( abs( n ), vec3( 4.0 ) ); bw /= dot( bw, vec3( 1.0 ) );
  vec2 ux = p.zy * s, uy = vec2( p.x, -p.z ) * s, uz = p.xy * s;
  vec3 c = texture2D( M, ux ).rgb * bw.x + texture2D( M, uy ).rgb * bw.y + texture2D( M, uz ).rgb * bw.z;
  vec2 nx = texture2D( N, ux ).xy * 2.0 - 1.0, ny = texture2D( N, uy ).xy * 2.0 - 1.0, nz = texture2D( N, uz ).xy * 2.0 - 1.0;
  pert = ( vec3( 0.0, nx.y, nx.x * sign( n.x ) ) * bw.x + vec3( ny.x, 0.0, -ny.y ) * bw.y + vec3( nz.x * sign( n.z ), nz.y, 0.0 ) * bw.z ) * ( 1.0 - 0.75 * farK );
  if ( farK > 0.0 ) c = mix( c, texture2D( M, uy * 0.23 + vec2( 0.31, 0.77 ) ).rgb, farK * 0.4 * bw.y );
  return c;
}
`;

/** layer sampling snippet for layer i (projection resolved at compile time) */
const layerGLSL = (i: number, proj: Proj) => {
  if (proj === "tri") return `
  { vec3 pp; c${i} = tbTri( tMap${i}, tNrm${i}, vTW, tN, tP${i}.x, farK, pp ); p${i} = pp * tP${i}.y; }`;
  const uv = proj === "xz" ? "vec2( vTW.x, -vTW.z )" : "vTUv";
  const T = proj === "xz" ? "vec3( 1.0, 0.0, 0.0 )" : "tT", B = proj === "xz" ? "vec3( 0.0, 0.0, -1.0 )" : "tB";
  return `
  { vec2 nn; c${i} = tbPlanar( tMap${i}, tNrm${i}, ${uv}, tP${i}.x, atK, farK, nn ); p${i} = ( ${T} * nn.x + ${B} * nn.y ) * tP${i}.y; }`;
};

const fragBlend = (o: BlendOpts) => {
  const n = o.layers.length, P = o.layers.map((l) => l.proj ?? "xz"), L = [0, 1, 2, 3].slice(0, n);
  const needTB = P.includes("uv");
  return /* glsl */ `
{
  vec3 tN = normalize( vTN );
  float camD = length( vTW - cameraPosition );
  float farK = smoothstep( tCfg2.y, tCfg2.z, camD );
  vec2 q = vTW.xz + tCfg2.w;
  float atK = smoothstep( 0.38, 0.62, tbNoise( q * 0.13 + 3.1 ) );
  ${needTB ? `vec3 dp1 = dFdx( vTW ), dp2 = dFdy( vTW ); vec2 du1 = dFdx( vTUv ), du2 = dFdy( vTUv );
  vec3 dp2p = cross( dp2, tN ), dp1p = cross( tN, dp1 );
  vec3 tT = dp2p * du1.x + dp1p * du2.x, tB = dp2p * du1.y + dp1p * du2.y;
  float tbS = inversesqrt( max( max( dot( tT, tT ), dot( tB, tB ) ), 1e-12 ) ); tT *= tbS; tB *= tbS;` : ""}
  vec3 c0 = vec3( 1.0 ), c1 = vec3( 1.0 ), c2 = vec3( 1.0 ), c3 = vec3( 1.0 );
  vec3 p0 = vec3( 0.0 ), p1 = vec3( 0.0 ), p2 = vec3( 0.0 ), p3 = vec3( 0.0 );
  ${L.map((i) => layerGLSL(i, P[i])).join("")}
  ${L.map((i) => `c${i} *= tTint${i};`).join(" ")}
  // ---- weights ----
  vec4 w = vec4( 1.0, 0.0, 0.0, 0.0 );
  float nA = tbFbm( q * 0.55 ), nB = tbFbm( q * 1.9 + 31.7 ), nC = tbNoise( q * 6.3 + 7.7 );
  float edgeN = 0.5 * nA + 0.3 * nB + 0.2 * nC;                         // multi-scale breakup, 0..1
#ifdef TB_ATTR
  w = max( vSplat, 0.0 );
#endif
#ifdef TB_AUTO
  { float u = tN.y + ( edgeN - 0.5 ) * 0.55;
    float w1 = smoothstep( tAuto.x - tAuto.y, tAuto.x + tAuto.y, u );
    float w2 = tAuto.z < 9000.0 ? smoothstep( tAuto.z - tAuto.w, tAuto.z + tAuto.w, vTW.y + ( edgeN - 0.5 ) * tAuto.w * 3.0 ) * smoothstep( 0.1, 0.5, tN.y ) : 0.0;
    w = vec4( 1.0 - w1, w1 * ( 1.0 - w2 ), w2, 0.0 ); }
#endif
#ifdef TB_ROAD
  { float a = vRoad.x + ( edgeN - 0.5 ) * tRoad.x * ( 0.6 + 0.8 * vRoad.y );
    float core = 1.0 - smoothstep( 0.86, 1.14, a );
    w = vec4( core, 1.0 - core, 0.0, 0.0 );
    if ( a > tRoad.y ) discard; }
#endif
  // per-layer noise + height (luminance) blend -> noisy, material-aware transitions instead of linear smears
  vec4 hgt = vec4( tbLum( c0 ), tbLum( c1 ), tbLum( c2 ), tbLum( c3 ) ) / max( 0.05, ( tbLum( c0 ) * w.x + tbLum( c1 ) * w.y + tbLum( c2 ) * w.z + tbLum( c3 ) * w.w ) / max( dot( w, vec4( 1.0 ) ), 1e-4 ) ) - 1.0;
  vec4 nz = vec4( edgeN, tbFbm( q * 0.61 + 11.3 ) * 0.55 + tbNoise( q * 2.2 + 5.1 ) * 0.45, tbFbm( q * 0.52 + 23.9 ) * 0.55 + tbNoise( q * 2.4 + 9.4 ) * 0.45, tbFbm( q * 0.58 + 41.2 ) * 0.55 + tbNoise( q * 2.1 + 2.8 ) * 0.45 ) - 0.5;
  vec4 bias = vec4( tP0.z, tP1.z, tP2.z, tP3.z );
  vec4 live = smoothstep( 0.0, 0.07, w ) * vec4( ${[0, 1, 2, 3].map((i) => (i < n ? "1.0" : "0.0")).join(", ")} );
  vec4 hw = mix( vec4( -9.0 ), w + nz * tCfg.x + clamp( hgt, -0.6, 0.6 ) * tCfg.z + bias, live );
  float mx = max( max( hw.x, hw.y ), max( hw.z, hw.w ) );
  vec4 b = max( hw - mx + tCfg.y, 0.0 ); b /= max( dot( b, vec4( 1.0 ) ), 1e-4 );
  vec3 col = c0 * b.x + c1 * b.y + c2 * b.z + c3 * b.w;
  tPert = p0 * b.x + p1 * b.y + p2 * b.z + p3 * b.w;
  // macro variation (tens of metres): value and a slight warm/cool shift, calm at character scale
  float mac = tbFbm( q / tCfg2.x ) - 0.5, mac2 = tbNoise( q / ( tCfg2.x * 2.7 ) + 4.4 ) - 0.5;
  col *= 1.0 + mac * tCfg.w * 2.0;
  col *= vec3( 1.0 + mac2 * tCfg.w * 0.6, 1.0, 1.0 - mac2 * tCfg.w * 0.8 );
  // weather hooks (ENVU): wet darkens, snow cover settles on up-facing surfaces
  col = max( mix( vec3( tbLum( col ) ), col, tSat ), 0.0 );
  col *= tCfg3.y;
  col *= 1.0 - 0.32 * uWet;
  col = mix( col, vec3( 0.80, 0.84, 0.90 ), uSnow * smoothstep( 0.55, 0.85, tN.y + ( edgeN - 0.5 ) * 0.5 ) );
  diffuseColor.rgb *= col;
}
`;
};

/** build (uncached) a blend material. Headless (validators): a plain twoTone Lambert with the same flags. */
export const blendMat = (o: BlendOpts): THREE.MeshLambertMaterial => {
  const vc = o.vertexColors ?? o.mode !== "road";
  const m = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", vertexColors: vc }));
  m.name = `blend_${o.mode}_${o.layers.map((l) => l.id).join("+")}`;
  const headless = typeof document === "undefined" || !!(globalThis as { __ENV_HEADLESS?: boolean }).__ENV_HEADLESS;
  if (headless) return m;
  const n = o.layers.length;
  if (n < 1 || n > 4) throw new Error("blendMat: 1..4 layers");
  const U: Record<string, THREE.IUniform> = {};
  const white = new THREE.Color(1, 1, 1);
  for (let i = 0; i < 4; i++) {
    const l = o.layers[Math.min(i, n - 1)];
    const src = mat(l.id) as THREE.MeshLambertMaterial;
    U["tMap" + i] = { value: src.map };
    U["tNrm" + i] = { value: src.normalMap ?? src.map };
    U["tP" + i] = { value: new THREE.Vector4(1 / (tileOf(l.id) * (l.scale ?? 1)), src.normalMap ? (l.nrm ?? 1.2) : 0, l.hb ?? 0, 1) };
    U["tTint" + i] = { value: Array.isArray(l.tint) ? new THREE.Color(l.tint[0], l.tint[1], l.tint[2]) : l.tint ? new THREE.Color(l.tint) : white.clone() };
  }
  U.tCfg = { value: new THREE.Vector4(o.noise ?? 0.45, o.band ?? 0.14, o.hk ?? 0.35, o.macro ?? 0.16) };
  const far = o.far ?? [25, 120];
  U.tCfg2 = { value: new THREE.Vector4(o.macroScale ?? 26, far[0], far[1], 0) };
  U.tAuto = { value: new THREE.Vector4(o.auto?.up ?? 0.7, o.auto?.soft ?? 0.12, o.auto?.h ?? 9999, o.auto?.hSoft ?? 2) };
  U.tRoad = { value: new THREE.Vector4(o.road?.edgeNoise ?? 0.5, o.road?.discard ?? 1.85, 0, 0) };
  U.tCfg3 = { value: new THREE.Vector4(o.contrast ?? 1.35, o.gain ?? 1, 0, 0) };
  U.tSat = { value: o.sat ?? 0.62 };
  U.uWet = ENVU.uWet; U.uSnow = ENVU.uSnow;
  const def = `#define TB_${o.mode.toUpperCase()}\n`;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${def}varying vec3 vTW; varying vec3 vTN; varying vec2 vTUv;
#ifdef TB_ATTR
attribute vec4 aSplat; varying vec4 vSplat;
#endif
#ifdef TB_ROAD
attribute vec2 aRoad; varying vec2 vRoad;
#endif`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
  { vec4 tw4 = vec4( transformed, 1.0 ); vec3 tn3 = objectNormal;
  #ifdef USE_INSTANCING
    tw4 = instanceMatrix * tw4; tn3 = mat3( instanceMatrix ) * tn3;
  #endif
    vTW = ( modelMatrix * tw4 ).xyz; vTN = normalize( mat3( modelMatrix ) * tn3 ); vTUv = uv;
  #ifdef TB_ATTR
    vSplat = aSplat;
  #endif
  #ifdef TB_ROAD
    vRoad = aRoad;
  #endif
  }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${def}${COMMON}`)
      .replace("#include <map_fragment>", fragBlend(o))
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  { vec3 tn = normalize( vTN ); vec3 pw = tPert - tn * dot( tPert, tn );
    normal = normalize( normal + ( viewMatrix * vec4( pw, 0.0 ) ).xyz ); }`);
  };
  const prevKey = m.customProgramCacheKey.bind(m);
  const key = `tb1_${o.mode}_${n}_${o.layers.map((l) => l.proj ?? "xz").join("")}`;
  m.customProgramCacheKey = () => prevKey() + "_" + key;
  return m;
};

const cache = new Map<string, THREE.MeshLambertMaterial>();
/** cached blend material (same options -> same material instance) */
export const blend = (o: BlendOpts) => {
  const k = o.key ?? JSON.stringify(o);
  let m = cache.get(k);
  if (!m) { m = blendMat(o); cache.set(k, m); }
  return m;
};
export const surfaceName = (l: Layer) => l.name ?? l.id.replace(/^mat_/, "");
