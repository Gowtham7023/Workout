// StoryVerse Kit — asset registry: every part by id (counting / duplicate / angle validation: scripts/kit_validate.ts).
import { Part } from "./types";
import { ALL_OUTFIT_PARTS } from "./assets/outfits";
import { HAIRS } from "./assets/hair";
import { HATS, FACIAL, GLASSES, HEAD_ACC } from "./assets/headwear";
import { FACIAL2 } from "./assets/facial";
import { HATS2 } from "./assets/hats";
import { WARDROBE } from "./assets/wardrobe";
import { ACCESSORIES2 } from "./assets/accessories";
import { PREMIUM } from "./assets/premium";
export const ALL_PARTS: Part[] = [...ALL_OUTFIT_PARTS, ...PREMIUM, ...WARDROBE, ...HAIRS, ...HATS, ...HATS2, ...FACIAL, ...FACIAL2, ...GLASSES, ...HEAD_ACC, ...ACCESSORIES2];
export const PARTS: Record<string, Part> = Object.fromEntries(ALL_PARTS.map((p) => [p.id, p]));
