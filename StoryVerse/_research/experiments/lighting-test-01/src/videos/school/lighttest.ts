// LIGHTING TEST 01 (sandbox only). Every switch defaults to OFF, so with no `lt` input prop the render is the V1 look.
// Remotion inputProps: { post: { dpr: 0.6667 }, lt: { shadowRadius, actorShadowDay, ao, aoRadius, cookie, exposure } }
import { getInputProps } from "remotion";
export type LT = {
  shadowRadius: number;     // A: sun shadow-map filter radius (0 = untouched)
  actorShadowDay: boolean;  // A: character cards also cast a ground shadow by day (V1 only does it at golden hour)
  ao: number;               // B: screen-space AO strength (0 = pass not added)
  aoRadius: number;         // B: AO world radius in metres
  aoTint: [number, number, number]; // B: colour multiplier at full occlusion (cool, not black)
  cookie: number;           // C: strength of broken sun patches (0 = off), outdoors only
  cookieScale: number;      // C: patch size (1/metres)
  exposure: number;         // C: multiplier on the world's lit/shade/lift colours (characters and sky untouched)
  // ---- round 2: corrected shadows (softshadow.ts) ----
  pcss: boolean;            // A2: BasicShadowMap + contact-hardening soft shadow (replaces three's BASIC getShadow)
  sunDeg: number;           // A2: apparent sun diameter in degrees (penumbra = blocker distance x tan(sunDeg))
  pcssCap: number;          // A2: max penumbra radius in shadow-map texels (~ constant on screen: Rr follows framing)
  pcssBS: number; pcssFT: number; pcssNoise: number; // A2: blocker-search taps, filter taps, per-pixel rotation 0/1
  cardProxy: boolean;       // A2: characters cast shadows from a sun-facing proxy of their card (day tail blob dropped)
  cardShOff: number;        // A2: card shadow lookups move this many metres toward the sun (no self-shadow from the proxy)
  shadowSnap: boolean;      // A2: snap the shadow camera to whole texels (stops shadow-edge crawl in camera moves)
  // ---- round 6 ----
  aoGain: number;           // B2: occlusion gain inside the AO pass (round 1 hard-coded 2.2)
  look: number;             // G: 1 = per-environment grade presets (grade.ts LOOKS: day / golden / interior)
  shadeNeutral: number;     // G: 0..1 pull the world shade + lift colours toward a neutral plum of the same luminance
  fogFarK: number;          // G: multiplies the outdoor fog far distance (lower haze density)
  fogSat: number;           // G: 0..1 mix the fog colour toward the sky colour 3 degrees up (coloured haze)
  faceGrad: number;         // G: multiplier on the character head / body light gradient
};
export const LT_OFF: LT = { shadowRadius: 0, actorShadowDay: false, ao: 0, aoRadius: 0.7, aoTint: [0.6, 0.62, 0.8], cookie: 0, cookieScale: 0.11, exposure: 1,
  pcss: false, sunDeg: 4, pcssCap: 36, pcssBS: 16, pcssFT: 16, pcssNoise: 0, cardProxy: false, cardShOff: 0.6, shadowSnap: false,
  aoGain: 2.2, look: 0, shadeNeutral: 0, fogFarK: 1, fogSat: 0, faceGrad: 1 };
export const lt = (): LT => ({ ...LT_OFF, ...(((getInputProps() as { lt?: Partial<LT> }).lt) ?? {}) });
