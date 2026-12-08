// Character Agent support (Phase 9H final corrections): the pieces a future Character Agent calls to check and stage a
// CharacterDef for ANY story. Pure functions over the registry; no story-specific data lives here.
import { ALL_PARTS } from "./registry";
import { HEADS } from "./assets/heads";
import { BODIES } from "./assets/bodies";
import { SKINS, HAIR_COLOURS, resolveSkin } from "./paint";
import { EXPR } from "../char/face";
import { WALK_POSTURES, WalkStyle } from "../char/motion";
import { walkStyleOf, Activity, ACTIVITY_WALK } from "./gait";
import type { CharacterDef } from "./types";

const IDS = new Set(ALL_PARTS.map((p) => p.id));
const CAT = new Map(ALL_PARTS.map((p) => [p.id, p.category]));

/** every problem with a definition (empty = valid): unknown references, wrong slot categories, bad presets */
export const checkDef = (c: CharacterDef): string[] => {
  const e: string[] = [];
  const slot = (id: string | undefined, cats: string[], what: string) => {
    if (!id) return; if (!IDS.has(id)) e.push(`${c.id}: unknown asset ${id}`);
    else if (!cats.includes(CAT.get(id) ?? "")) e.push(`${c.id}: ${id} is a ${CAT.get(id)}, not a ${what}`);
  };
  slot(c.hair?.id, ["hair"], "hairstyle"); slot(c.hat?.id, ["hat"], "hat"); slot(c.facialHair?.id, ["facialhair"], "facial hair");
  slot(c.glasses?.id, ["glasses", "accessory"], "glasses"); slot(c.outfit?.id, ["outfit"], "outfit"); slot(c.footwear?.id, ["footwear"], "footwear");
  for (const a of c.accessories ?? []) slot(a.id, ["accessory", "glasses"], "accessory");
  if (!HEADS[c.head]) e.push(`${c.id}: unknown head ${c.head}`);
  if (!BODIES[c.body]) e.push(`${c.id}: unknown body ${c.body}`);
  if (c.expression && !(c.expression in EXPR)) e.push(`${c.id}: unknown expression ${c.expression}`);
  if (!SKINS.some((s) => s.id === c.skin) && !/^#[0-9a-f]{6}(:(neutral|warm|cool|olive))?$/i.test(c.skin)) e.push(`${c.id}: unknown skin ${c.skin}`);
  for (const col of [c.hair?.colour, c.facialHair?.colour]) if (col && !(col in HAIR_COLOURS) && !col.startsWith("#")) e.push(`${c.id}: unknown hair colour ${col}`);
  if (c.walk && !(c.walk in WALK_POSTURES)) e.push(`${c.id}: unknown walk style ${c.walk}`);
  if (!(c.height > 0.5 && c.height < 2.6)) e.push(`${c.id}: height ${c.height} m out of range`);
  return e;
};

/** what the renderer and the motion system will do with a definition, without rendering it (for the agent's report) */
export const describeDef = (c: CharacterDef, activity?: Activity) => {
  const s = resolveSkin(c.skin);
  return { id: c.id, walk: walkStyleOf(c, activity) as WalkStyle, featureHalo: s.featureGlow ? +s.featureGlow.k.toFixed(2) : 0, problems: checkDef(c) };
};
export { walkStyleOf, ACTIVITY_WALK, WALK_POSTURES };
