// Lighting switches (Phase 8B, ported from _research/experiments/lighting-test-01 after approval on 2026-12-02).
// DEFAULT = the approved P3 "premium" lighting: contact-hardening soft sun shadows (softshadow.ts) with a texel-snapped
// shadow camera, screen-space AO (ao.ts), per-environment grade looks (grade.ts LOOKS2), half-neutral shade colours and
// lighter coloured haze. Remotion inputProps can still override any switch: `{ lt: { ao: 0, ... } }`, or `{ lt: "v1" }`
// for the pre-8B V1 look (every switch off; reproduces the original render).
// Report / evidence: _research/experiments/lighting-test-01/PHASE_08B_LIGHTING_REPORT.md
import { getInputProps } from "remotion";
export type LT = {
  shadowRadius: number;     // round-1 A: PCF shadow-map filter radius in texels (0 = untouched; superseded by pcss)
  actorShadowDay: boolean;  // round-1 A: cards cast their own (edge-on) shadow by day (rejected; kept for comparison)
  ao: number;               // screen-space AO strength (0 = pass not added)
  aoRadius: number;         // AO world radius in metres
  aoTint: [number, number, number]; // colour multiplier at full occlusion
  cookie: number;           // round-1 C: broken sun patches (rejected; 0 = off)
  cookieScale: number;      // round-1 C: patch size (1/metres)
  exposure: number;         // round-1 C: world lit/shade/lift multiplier (rejected; 1 = off)
  pcss: boolean;            // BasicShadowMap + contact-hardening soft shadow (replaces three's BASIC getShadow)
  sunDeg: number;           // apparent sun diameter in degrees (penumbra = blocker distance x tan(sunDeg))
  pcssCap: number;          // max penumbra radius in shadow-map texels
  pcssBS: number; pcssFT: number; pcssNoise: number; // blocker-search taps, filter taps, per-pixel rotation 0/1
  cardProxy: boolean;       // characters cast full shadows from sun-facing card proxies (optional "P3b"; off by default)
  cardShOff: number;        // card shadow lookups move this many metres toward the sun (only used with cardProxy)
  shadowSnap: boolean;      // snap the shadow camera to whole texels (no shadow-edge crawl in camera moves)
  aoGain: number;           // AO occlusion gain
  look: number;             // 0 = V1 grade, 1 = round-6 looks (too strong), 2 = LOOKS2 per environment (approved)
  shadeNeutral: number;     // 0..1 pull world shade + lift colours toward a neutral plum of the same luminance
  fogFarK: number;          // multiplies the outdoor fog far distance (lower haze density)
  fogSat: number;           // 0..1 mix the fog colour toward the sky colour 3 degrees up (coloured haze)
  faceGrad: number;         // multiplier on the character head / body light gradient (1 = V1)
};
/** every switch off = the pre-Phase-8B V1 look */
export const LT_OFF: LT = { shadowRadius: 0, actorShadowDay: false, ao: 0, aoRadius: 0.7, aoTint: [0.6, 0.62, 0.8], cookie: 0, cookieScale: 0.11, exposure: 1,
  pcss: false, sunDeg: 4, pcssCap: 36, pcssBS: 16, pcssFT: 16, pcssNoise: 0, cardProxy: false, cardShOff: 0.6, shadowSnap: false,
  aoGain: 2.2, look: 0, shadeNeutral: 0, fogFarK: 1, fogSat: 0, faceGrad: 1 };
/** approved Phase 8B lighting (sandbox variant P3_premium, variants/round8.json) = the default */
export const LT_P3: LT = { ...LT_OFF, pcss: true, sunDeg: 6, shadowSnap: true, ao: 1.0, aoGain: 3.6, aoTint: [0.62, 0.56, 0.66],
  look: 2, shadeNeutral: 0.5, fogFarK: 1.3, fogSat: 0.35 };
export const lt = (): LT => {
  const p = (getInputProps() as { lt?: Partial<LT> | "v1" }).lt;
  return p === "v1" ? { ...LT_OFF } : { ...LT_P3, ...(p ?? {}) };
};
