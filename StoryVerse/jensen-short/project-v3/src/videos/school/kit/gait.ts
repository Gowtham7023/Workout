// Walk posture selection for kit characters (Phase 9H final corrections).
// Priority: the scene's ACTIVITY (what the character is doing right now) > the character's explicit `walk` field >
// its explicit PERSONALITY > its PROFESSION / role > the mood of its default expression > age > "neutral".
// The Character Agent sets `walk` / `personality` when it knows them; everything else is derived, so every existing
// character (and any future one) gets a sensible posture with no extra data.
import type { WalkStyle } from "../char/motion";
import type { CharacterDef } from "./types";

export type Activity = "stroll" | "march" | "parade" | "hurry" | "chase" | "flee" | "sneak" | "trudge" | "mope" | "strut" | "explore";
export const ACTIVITY_WALK: Record<Activity, WalkStyle> = {
  stroll: "neutral", explore: "neutral", march: "upright", parade: "upright", strut: "proud",
  hurry: "forward", chase: "forward", flee: "forward", sneak: "slouch", trudge: "slouch", mope: "slouch",
};
const PERSONALITY: [RegExp, WalkStyle][] = [
  [/proud|smug|confident|cocky|heroic|show-?off|bold|grand/i, "proud"],
  [/poised|dignified|regal|stern|strict|formal|elegant|calm|serene|composed/i, "upright"],
  [/eager|excited|energetic|curious|determined|hyper|playful|amazed|delighted/i, "forward"],
  [/tired|sleepy|sad|shy|bored|gloomy|exhausted|yawn|guilty|sheepish|nervous|dazed|sobbing|crying/i, "slouch"],
];
const PROFESSION: [RegExp, WalkStyle][] = [
  [/superhero|\bhero|ringmaster|magician|\brock|disco|boxer|cowboy|rodeo|pirate|villain|\bcount\b|vampire/i, "proud"],
  [/king|queen|prince|princess|jarl|emperor|empress|duke|duchess|lord|royal|aristocrat|noble|senator|bride|groom|pageant|butler|maid|ballet|dancer|model|judge|monk|nun|priest/i, "upright"],
  [/soldier|admiral|officer|captain|general|knight|guard|sheriff|centurion|police|security|pilot|astronaut|sergeant|cadet|musketeer/i, "upright"],
  [/courier|reporter|athlete|footballer|striker|runner|cyclist|climber|ranger|explorer|detective|inspector|sidekick/i, "forward"],
];

/** walk style for a character, optionally for a given activity */
export const walkStyleOf = (def: CharacterDef, activity?: Activity): WalkStyle => {
  if (activity) return ACTIVITY_WALK[activity];
  if (def.walk) return def.walk;
  const match = (rules: [RegExp, WalkStyle][], s?: string) => (s ? rules.find(([re]) => re.test(s))?.[1] : undefined);
  const w = match(PERSONALITY, def.personality) ?? match(PROFESSION, def.profession) ?? match(PERSONALITY, def.expression);
  if (w) return w;
  if (def.age === "child" || def.age === "toddler") return "forward";
  return "neutral";
};
