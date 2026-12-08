// StoryVerse Kit — asset and character definition types (the contract shared by assets, the registry, the renderer and
// the future Character Agent). Original code.
import { Multi, ViewKey } from "./shape";

/** colour tokens resolved per character: skin, hair (+ shade), outfit c1..c4, metal, white, ink, or a literal #rrggbb */
export type ColourToken = string;
export type ZSpec = number | Partial<Record<ViewKey, number>>;

/** a layer of a head- or torso-attached part */
export type PartLayer = {
  name?: string;
  shapes: Multi[];          // one or more closed / open shapes (each with its own views)
  fill?: ColourToken | null; // null = stroke only
  shade?: boolean;           // soft dimensional shading
  ink?: number;              // outline width factor (0 = none, 1 = the standard part outline)
  z: ZSpec;                  // draw order inside its group (head group: skin 0, face 10, facial hair 14, hair 20, glasses 24, hat 30)
  kind?: "fill" | "stroke" | "taper"; width?: number; // open-shape detail strokes (width in units)
  mask?: "hat";              // hidden where a hat covers the head (hair crown)
  clipTorso?: boolean;       // outfit detail clipped to the torso silhouette
  free?: boolean;
  hang?: boolean;            // torso accessory that hangs from the belt: swings back and shortens when sitting
  occludesEyes?: boolean;    // face part that hides the eye(s) it covers (eyepatch): the renderer skips those eyes
  behind?: boolean | "q";   // "q": only in three-quarter views (far-side hanging gear in mirrored views)          // torso accessory drawn only OUTSIDE the torso silhouette (backpacks, capes, quivers seen past the body)
  zone?: "ext";              // outfit pattern copy drawn inside the silhouette extension (skirt / hem / gown) instead of the torso            // hair detail strokes drawn outside the hair fills too (e.g. comb-over strands)
};
export type PartCategory = "hair" | "facialhair" | "hat" | "glasses" | "accessory" | "outfit" | "footwear" | "eyes" | "brows" | "mouth";
export type Part = {
  id: string; category: PartCategory; name: string; tags: string[];
  layers: PartLayer[];
  mirrorLayers?: PartLayer[];
  /** live 3D parts (hats): layers projected at the exact view angle psi (degrees, negative = facing left), already in the
   *  orientation the renderer expects for that view; used instead of morphing between the four authored keys */
  live?: (psi: number, mirror: boolean) => PartLayer[]; // used in mirrored (left-facing) views so one-sided items stay on the same body side (kit/side.ts)
  covers?: Multi;            // hats: the head region they cover (hair crown is masked there)
  outfit?: { torso: ColourToken; trim?: ColourToken; extend?: PartLayer[] };
  views?: ViewKey[];         // authored views (validator)
  period?: string[];         // historical periods it suits
  defaults?: Record<string, string>; // default colours for tokens c1..c4
  attach?: "head" | "torso";      // accessories: where they attach (default head)
  /** head attachment point (renderer rules, kit/render.ts):
   *  "ear"  - hangs from the ear: drawn under the hair masses when seen from behind (earrings, ear cuffs, earbuds)
   *  "face" - sits on the face surface: follows the face features under head pitch (glasses, masks, patches, stickers) */
  anchor?: "ear" | "face";
};

/** persistent character definition (what a Character Agent writes) */
export type CharacterDef = {
  id: string; name: string;
  age?: "toddler" | "child" | "teen" | "adult" | "elder"; period?: string; profession?: string; story?: string;
  body: string; head: string; height: number;  // metres
  skin: string;                                 // preset id or "#rrggbb[:undertone]"
  hair?: { id: string; colour: string } | null;
  brows?: { colour?: string; weight?: number };
  facialHair?: { id: string; colour?: string } | null;
  hat?: { id: string; colours?: Record<string, string> } | null;
  glasses?: { id: string; colours?: Record<string, string> } | null;
  outfit: { id: string; colours?: Record<string, string> };
  footwear?: { id: string; colours?: Record<string, string> } | null;
  accessories?: { id: string; colours?: Record<string, string> }[];
  face?: { blush?: number; freckles?: boolean; mark?: "scar" | "mole" | null };
  expression?: string; motion?: string; seed?: number;
  personality?: string;                         // free text ("proud", "shy and tired", ...) used to pick defaults such as the walk
  walk?: "upright" | "proud" | "neutral" | "forward" | "slouch"; // explicit walk posture (else derived: kit/gait.ts walkStyleOf)
  style?: { outline?: number; limb?: number; shade?: number };  // per-candidate drawing style (base design study)
};
