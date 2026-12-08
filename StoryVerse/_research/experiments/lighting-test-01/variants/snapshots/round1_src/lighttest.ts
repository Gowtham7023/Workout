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
};
export const LT_OFF: LT = { shadowRadius: 0, actorShadowDay: false, ao: 0, aoRadius: 0.7, aoTint: [0.6, 0.62, 0.8], cookie: 0, cookieScale: 0.11, exposure: 1 };
export const lt = (): LT => ({ ...LT_OFF, ...(((getInputProps() as { lt?: Partial<LT> }).lt) ?? {}) });
