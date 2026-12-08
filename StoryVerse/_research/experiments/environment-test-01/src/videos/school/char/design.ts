// StoryVerse character designs (Phase 9): design CANDIDATES (proportion / construction families) x cast SPECS
// (identity: outfit, hair, colours). Original designs; principles only from the reference analysis.
import { Body } from "./rig";

export type HandStyle = "mitten" | "four" | "ink";
export type FaceStyle = "dot" | "sclera";
/** a construction family: proportions and drawing rules shared by the whole cast */
export type Design = {
  id: string; label: string;
  ratio: number;          // kid total height / head height (adults x adultK)
  adultK: number;
  hipFrac: number;        // hip joint height / total height
  headAspect: number;     // head half width / half height
  armW: number; legW: number; // limb widths as a fraction of the full head width (upper arm / thigh)
  taper: number;          // wrist / ankle width relative to the upper limb
  handK: number;          // hand length relative to head width
  handStyle: HandStyle; faceStyle: FaceStyle;
  shoeK: number;          // shoe length relative to head width
  torsoTopK: number; torsoBotK: number; // torso shape: shoulder / belly half width relative to torsoW
  ol: number;             // ink outline width relative to the full head width
  eyeK: number;           // eye size relative to head width
  limb: "stick" | "tube" | "ink"; // stick = ink stroke + colour core; ink = a plain dark line (reference construction)
  coreInk: number;        // stick limbs: ink on each side of the colour core (fraction of HW)
  farLight: number;       // 0..1 lightening of far-side limbs (depth cue)
  pale?: number;          // 0..1: faces pushed toward white (reference style), keeping a trace of the skin tone
  headRound?: boolean;    // pure circle heads
  noEars?: boolean; noNose?: boolean;
  browK?: number;         // brow weight multiplier
  shoeInk?: number;       // 0..1: shoes pushed toward the ink colour (small dark shoes)
  torsoK?: number;        // torso width multiplier
  hairV?: number;         // 2 = hair v2 (hair.ts)
};

export const DESIGNS: Record<string, Design> = {
  // R2 (round 11): the approved R1 with hair v2 only (R1 stays untouched for comparison)
  R2: { id: "R2", label: "R2 = R1 + new hair", ratio: 3.35, adultK: 1.04, hipFrac: 0.42, headAspect: 1.0, armW: 0.06, legW: 0.065, taper: 1,
    handK: 0.2, handStyle: "ink", faceStyle: "sclera", shoeK: 0.27, torsoTopK: 0.8, torsoBotK: 1.0, ol: 0.05, eyeK: 0.95,
    limb: "ink", coreInk: 0, farLight: 0.35, pale: 0.82, headRound: true, noEars: true, noNose: true, browK: 1.35, shoeInk: 0.82, torsoK: 1.2, hairV: 2 },
  // R1 (Phase 9 round 7, after the art-direction note): follows the Ricks Clips reference look closely (principles only):
  // big near-white circle heads, thick dark outline, no nose / ears, small dot eyes + heavy short brows, compact egg torso
  // carrying the costume detail, plain thin dark line limbs, small dark mitt hands, small dark shoes, subtle shading.
  R1: { id: "R1", label: "R1 reference style", ratio: 3.35, adultK: 1.04, hipFrac: 0.42, headAspect: 1.0, armW: 0.06, legW: 0.065, taper: 1,
    handK: 0.2, handStyle: "ink", faceStyle: "sclera", shoeK: 0.27, torsoTopK: 0.8, torsoBotK: 1.0, ol: 0.05, eyeK: 0.95,
    limb: "ink", coreInk: 0, farLight: 0.35, pale: 0.82, headRound: true, noEars: true, noNose: true, browK: 1.35, shoeInk: 0.82, torsoK: 1.2 },
  // S1 (Phase 9 round 3, default): calibrated to the measured reference principles (REFERENCE_CHARACTER_ANALYSIS.md 8.1):
  // 3.25 heads tall (lead kid 2.8 via headK), legs ~0.39 of height, stick limbs 0.066-0.07 HW drawn as smooth arcs,
  // outline 0.058 HW scaling with the character, dot eyes 0.10 x 0.14 HW, small mitt hands, splayed L shoes, far limbs lighter.
  S1: { id: "S1", label: "S1 StoryVerse bean", ratio: 3.25, adultK: 1.04, hipFrac: 0.37, headAspect: 0.99, armW: 0.07, legW: 0.066, taper: 0.92,
    handK: 0.17, handStyle: "mitten", faceStyle: "sclera", shoeK: 0.32, torsoTopK: 0.68, torsoBotK: 1.0, ol: 0.058, eyeK: 1,
    limb: "stick", coreInk: 0.02, farLight: 0.4 },
  // C1: closest to V2 (deadpan bean, thin limbs), but structured: tapered limbs with knees/elbows, mitten hands, shoes
  C1: { id: "C1", label: "C1 refined bean", ratio: 2.9, adultK: 1.12, hipFrac: 0.33, headAspect: 1.04, armW: 0.075, legW: 0.085, taper: 0.8,
    handK: 0.2, handStyle: "mitten", faceStyle: "dot", shoeK: 0.36, torsoTopK: 0.66, torsoBotK: 1.0, ol: 0.022, eyeK: 1, limb: "tube", coreInk: 0, farLight: 0 },
  // C2: clothed cartoon: sleeves and trouser legs with real width, four-finger hands, eyes with whites
  C2: { id: "C2", label: "C2 clothed toon", ratio: 2.7, adultK: 1.12, hipFrac: 0.32, headAspect: 1.05, armW: 0.12, legW: 0.135, taper: 0.78,
    handK: 0.24, handStyle: "four", faceStyle: "sclera", shoeK: 0.4, torsoTopK: 0.66, torsoBotK: 1.0, ol: 0.02, eyeK: 1, limb: "tube", coreInk: 0, farLight: 0 },
  // C3: chunky: biggest head, thick limbs, big hands and shoes
  C3: { id: "C3", label: "C3 chunky toon", ratio: 2.4, adultK: 1.1, hipFrac: 0.3, headAspect: 1.08, armW: 0.17, legW: 0.19, taper: 0.82,
    handK: 0.3, handStyle: "four", faceStyle: "sclera", shoeK: 0.46, torsoTopK: 0.7, torsoBotK: 1.04, ol: 0.022, eyeK: 1.1, limb: "tube", coreInk: 0, farLight: 0 },
};

export type HairStyle = "bowl" | "spiky" | "parted" | "curly" | "long" | "bun" | "buzz" | "grey" | "pony";
export type TopKind = "jacket" | "shirt" | "hoodie" | "tshirt" | "cardigan" | "suit";
export type Spec = {
  name: string; build: "kid" | "teen" | "adult" | "stout"; height: number; skin: string;
  hair: { style: HairStyle; color: string; v2?: string }; // v2: hair.ts HAIR key (defaults from style)
  hat?: { kind: "cap" | "beanie" | "flatcap" | "fedora" | "headband" | "bow"; color: string; band?: string } | null;
  headK?: number;   // head size multiplier (lead kid 1.16 -> 2.8 heads tall)
  bodyK?: number;   // torso width multiplier (build variety)
  top: { kind: TopKind; color: string; trim?: string; buttons?: string; pocket?: boolean; tie?: string; sleeves?: "full" | "short" | "none";
    under?: string; belt?: string; scarf?: string; suspenders?: string };
  bottom: { kind: "trousers" | "shorts" | "skirt" | "dress"; color: string };
  shoes: { kind: "sneaker" | "shoe" | "boot"; color: string; sole?: string };
  extras?: { moustache?: string; scars?: boolean; apron?: string; glasses?: boolean; freckles?: boolean };
  seed: number;
};

const ASIAN = "#f3cfa6", HAIR = "#221a1f";
/** The Wrong School cast, re-specified from the V2 outfits (same identities and colour keys) */
export const CAST: Record<string, Spec> = {
  jen: { name: "Jensen", headK: 1.16, build: "kid", height: 1.3, skin: ASIAN, hair: { style: "bowl", color: HAIR },
    top: { kind: "jacket", under: "#f4f1ea", color: "#5f9ed6", trim: "#3f78b3", buttons: "#dce8f5", pocket: true }, bottom: { kind: "trousers", color: "#2f3f66" },
    shoes: { kind: "sneaker", color: "#f1ede4", sole: "#c9c2b4" }, seed: 1 },
  bro: { name: "Brother", headK: 1.1, hat: { kind: "beanie", color: "#3f7a5a", band: "#f4efe4" }, build: "kid", height: 1.4, skin: ASIAN, hair: { style: "spiky", color: HAIR },
    top: { kind: "hoodie", color: "#e0a03a", trim: "#b8792a" }, bottom: { kind: "trousers", color: "#55463a" },
    shoes: { kind: "sneaker", color: "#4a3426", sole: "#2a1e18" }, seed: 2 },
  uncle: { name: "Uncle", hat: { kind: "flatcap", color: "#6a5a48" }, build: "adult", height: 1.68, skin: "#efc9a0", hair: { style: "parted", color: "#2a2226" },
    top: { kind: "jacket", under: "#e8e2d4", color: "#7a5a3a", trim: "#5a4028", buttons: "#3a2a1e", pocket: true }, bottom: { kind: "trousers", color: "#3b3f52" },
    shoes: { kind: "shoe", color: "#3a2a20" }, seed: 3 },
  head: { name: "Headmaster", bodyK: 1.08, build: "stout", height: 1.76, skin: "#ffe2c2", hair: { style: "grey", color: "#8a8a90" },
    top: { kind: "suit", color: "#4a4e5a", trim: "#363944", tie: "#8c2f3a", buttons: "#2a2c33" }, bottom: { kind: "trousers", color: "#30333c" },
    shoes: { kind: "shoe", color: "#1e1a20" }, extras: { moustache: "#6a6a70", glasses: true }, seed: 4 },
  roomie: { name: "Roomie", bodyK: 1.15, build: "teen", height: 1.88, skin: "#f0c8a0", hair: { style: "curly", color: "#6a4a2a" },
    top: { kind: "tshirt", belt: "#3a2a20", color: "#c9cfc6", trim: "#aab1a8", sleeves: "short" }, bottom: { kind: "trousers", color: "#3b5b9a" },
    shoes: { kind: "boot", color: "#4a3426" }, extras: { scars: true }, seed: 6 },
  dad: { name: "Dad", build: "adult", height: 1.68, skin: ASIAN, hair: { style: "parted", color: HAIR },
    top: { kind: "jacket", under: "#eef0f4", tie: "#3f5a8a", color: "#5a6070", trim: "#41465a", buttons: "#2a2e3a" }, bottom: { kind: "trousers", color: "#3b3f52" },
    shoes: { kind: "shoe", color: "#2a2226" }, extras: { glasses: true }, seed: 7 },
  mom: { name: "Mom", build: "adult", height: 1.68, skin: ASIAN, hair: { style: "bun", color: HAIR },
    top: { kind: "cardigan", scarf: "#d9a441", color: "#e8d8c0", trim: "#cdb898" }, bottom: { kind: "dress", color: "#c25a7a" },
    shoes: { kind: "shoe", color: "#5a3b2a" }, seed: 8 },
  teen: { name: "Diner teen", build: "teen", height: 1.68, skin: ASIAN, hair: { style: "buzz", color: HAIR }, hat: { kind: "cap", color: "#f7f4ec" },
    top: { kind: "shirt", belt: "#2a2226", color: "#a8c8e8", trim: "#7fa6cc" }, bottom: { kind: "trousers", color: "#2f3f66" },
    shoes: { kind: "sneaker", color: "#2a2226", sole: "#f0ece4" }, extras: { apron: "#f7f4ec" }, seed: 9 },
  j93: { name: "Jensen 1993", build: "adult", height: 1.68, skin: ASIAN, hair: { style: "bowl", color: HAIR },
    top: { kind: "jacket", under: "#eef0f4", color: "#4a5a78", trim: "#34405a", buttons: "#cfd6e2" }, bottom: { kind: "trousers", color: "#2f3f66" },
    shoes: { kind: "sneaker", color: "#2a2226", sole: "#e8e4dc" }, extras: { glasses: true }, seed: 10 },
  p1: { name: "Pal 1", hat: { kind: "fedora", color: "#4a3a30", band: "#8c3b4a" }, build: "adult", height: 1.68, skin: "#ffe2c2", hair: { style: "parted", color: "#7a5a3a" },
    top: { kind: "shirt", suspenders: "#3a2a20", color: "#8c3b4a", trim: "#6a2a36" }, bottom: { kind: "trousers", color: "#3d4440" },
    shoes: { kind: "shoe", color: "#241726" }, extras: { moustache: "#7a5a3a" }, seed: 11 },
  p2: { name: "Pal 2", build: "adult", height: 1.68, skin: "#ecd0b6", hair: { style: "spiky", color: "#3a2a20" },
    top: { kind: "shirt", belt: "#2a2226", color: "#5d7a3a", trim: "#465c2c" }, bottom: { kind: "trousers", color: "#3d4440" },
    shoes: { kind: "shoe", color: "#241726" }, seed: 12 },
  tough0: { name: "Tough 0", build: "teen", height: 1.78, skin: "#ffe2c2", hair: { style: "buzz", color: "#3a2a20" }, hat: { kind: "cap", color: "#c0353a" },
    top: { kind: "jacket", under: "#e8e2d4", color: "#3b5b9a", trim: "#2c4476", buttons: "#d9dde0" }, bottom: { kind: "trousers", color: "#3d4440" },
    shoes: { kind: "sneaker", color: "#4a3426", sole: "#2a1e18" }, seed: 20 },
  tough1: { name: "Tough 1", hat: { kind: "beanie", color: "#2f5f6a", band: "#d9b26a" }, build: "teen", height: 1.78, skin: "#ecd0b6", hair: { style: "spiky", color: "#a0522d" },
    top: { kind: "hoodie", color: "#b0413e", trim: "#86302e" }, bottom: { kind: "trousers", color: "#3b5b9a" },
    shoes: { kind: "boot", color: "#3a2a20" }, extras: { freckles: true }, seed: 21 },
  tough2: { name: "Tough 2", bodyK: 1.12, build: "teen", height: 1.76, skin: "#c99067", hair: { style: "curly", color: "#3a2a20" },
    top: { kind: "tshirt", belt: "#2a2226", color: "#5d7a3a", trim: "#465c2c", sleeves: "short" }, bottom: { kind: "trousers", color: "#4a4a52" },
    shoes: { kind: "boot", color: "#241726" }, seed: 22 },
  tough3: { name: "Tough 3", build: "teen", height: 1.76, skin: "#f5c9a0", hair: { style: "buzz", color: "#2a2226" }, hat: { kind: "cap", color: "#2f5f6a" },
    top: { kind: "jacket", scarf: "#c0353a", color: "#7a6a5a", trim: "#5c4f42", buttons: "#3a3028" }, bottom: { kind: "trousers", color: "#3b5b9a" },
    shoes: { kind: "sneaker", color: "#4a3426", sole: "#2a1e18" }, seed: 23 },
  tough4: { name: "Tough 4", hat: { kind: "flatcap", color: "#5a4a3a" }, build: "teen", height: 1.78, skin: "#ffe2c2", hair: { style: "parted", color: "#d9b26a" },
    top: { kind: "jacket", under: "#efe6d0", color: "#8c3b4a", trim: "#6a2a36", buttons: "#e8d0a0" }, bottom: { kind: "trousers", color: "#3d4440" },
    shoes: { kind: "boot", color: "#3a2a20" }, seed: 24 },
  girl0: { name: "Girl 0", hat: { kind: "headband", color: "#e8506a" }, bodyK: 0.92, build: "teen", height: 1.58, skin: "#f5c9a0", hair: { style: "pony", color: "#3a2a20" },
    top: { kind: "cardigan", color: "#f08a2c", trim: "#c86c1c" }, bottom: { kind: "dress", color: "#3f6fb5" }, shoes: { kind: "shoe", color: "#f4f1ea" }, seed: 40 },
  girl1: { name: "Girl 1", hat: { kind: "bow", color: "#e8506a" }, bodyK: 0.9, build: "teen", height: 1.58, skin: "#ffe2c2", hair: { style: "long", color: "#d9b26a" },
    top: { kind: "cardigan", color: "#7b5ac9", trim: "#5e44a0" }, bottom: { kind: "dress", color: "#d9a441" }, shoes: { kind: "shoe", color: "#f4f1ea" }, seed: 41 },
  girl2: { name: "Girl 2", build: "teen", height: 1.58, skin: "#c99067", hair: { style: "bun", color: HAIR },
    top: { kind: "cardigan", scarf: "#f3c13a", color: "#2f8a7a", trim: "#226a5e" }, bottom: { kind: "dress", color: "#c25a7a" }, shoes: { kind: "shoe", color: "#f4f1ea" }, seed: 42 },
};

/** body proportions (metres) for a spec under a design */
export const bodyOf = (D: Design, S: Spec): Body => {
  const T = S.height, adult = S.build === "adult" || S.build === "stout", teen = S.build === "teen";
  const ratio = D.ratio * (adult ? D.adultK : teen ? (1 + D.adultK) / 2 : 1) / (S.headK ?? 1);
  const Hh = T / ratio, headR = Hh / 2, headW = headR * D.headAspect;
  const hipH = T * (D.hipFrac + (adult ? 0.06 : teen ? 0.03 : 0)), ankleH = 0.045 * T, neck = 0.02 * T;
  const torso = Math.max(0.2, T - Hh - neck - hipH + 0.04 * T); // the head overlaps the torso top a little
  const torsoW = headW * (S.build === "stout" ? 0.98 : adult ? 0.8 : teen ? 0.74 : 0.7) * (S.bodyK ?? 1) * (D.torsoK ?? 1), torsoD = torsoW * 0.72;
  const leg = hipH - ankleH;
  const arm = torso * 0.98 + 0.03 * T;
  return { headR, headW, neck, torso, shoulderW: torsoW * D.torsoTopK * 0.86, hipW: torsoW * 0.42, upperArm: arm * 0.5, foreArm: arm * 0.5,
    hand: D.handK * 2 * headW, thigh: leg * 0.5, shin: leg * 0.5, ankleH, foot: D.shoeK * 2 * headW, torsoW, torsoD };
};
