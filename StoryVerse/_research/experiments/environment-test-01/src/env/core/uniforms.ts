// Global per-frame uniforms shared by animated environment materials (wind in vegetation, water motion, weather).
// EnvWorld.update() writes them once per frame; materials reference the SAME objects in onBeforeCompile.
import * as THREE from "three";

export const ENVU = {
  uTime: { value: 0 },                                  // seconds (deterministic: frame / fps)
  uWind: { value: new THREE.Vector2(1, 0.25) },         // world-space wind direction (xz, not normalised = gust shape)
  uWindK: { value: 0.35 },                              // 0 calm .. 1 storm
  uWet: { value: 0 },                                   // 0 dry .. 1 soaked (rain darkens/shines some materials)
  uSnow: { value: 0 },                                  // 0 .. 1 snow cover on up-facing surfaces (materials that opt in)
};

/** patch a material's vertex shader with wind sway: displacement grows with local height (position.y above `base`)
 *  and per-instance phase. Composes with any existing onBeforeCompile (e.g. shade.ts twoTone). */
export const withWind = <T extends THREE.Material>(m: T, amp = 0.08, base = 0, stiff = 1.6): T => {
  const prev = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uTime = ENVU.uTime; sh.uniforms.uWind = ENVU.uWind; sh.uniforms.uWindK = ENVU.uWindK;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime; uniform vec2 uWind; uniform float uWindK;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        {
          vec3 wp0 = vec3(0.0);
          #ifdef USE_INSTANCING
            wp0 = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #endif
          vec4 wpos = modelMatrix * vec4(transformed, 1.0);
          float ph = dot(wp0.xz + wpos.xz * 0.15, vec2(0.37, 0.61));
          float hk = pow(max(transformed.y - ${base.toFixed(3)}, 0.0), ${stiff.toFixed(2)});
          float gust = 0.6 + 0.4 * sin(uTime * 0.7 + ph * 0.5);
          float sway = (sin(uTime * 1.9 + ph) * 0.65 + sin(uTime * 3.7 + ph * 1.7) * 0.25) * gust;
          vec2 w = normalize(uWind + vec2(1e-4)) * (uWindK * 0.6 + 0.4 * uWindK * sway) + normalize(uWind + vec2(1e-4)).yx * vec2(-1.0, 1.0) * sway * 0.25 * uWindK;
          transformed.xz += w * hk * ${amp.toFixed(4)} * 3.0;
        }`);
  };
  const key = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => (key ? key() : "") + `_wind${amp}_${base}_${stiff}`;
  return m;
};
