// Character definitions (persistent identities). Base candidates + prototype characters. Original characters.
import { CharacterDef } from "./types";

export const BASES: CharacterDef[] = [
  { id: "K1", name: "K1 classic blank", body: "B01", head: "H01", height: 1.7, skin: "toon_white", outfit: { id: "O_blank" }, seed: 1 },
  { id: "K2", name: "K2 soft round", body: "B06", head: "H02", height: 1.7, skin: "toon_white", outfit: { id: "O_blank" }, seed: 2, style: { outline: 0.056, limb: 0.09 } },
  { id: "K3", name: "K3 bean", body: "B04", head: "H05", height: 1.45, skin: "toon_white", outfit: { id: "O_blank" }, seed: 3, style: { outline: 0.066, limb: 0.078 } },
];

/** prototype cast: The Wrong School + characters from other ages, professions and periods */
export const PROTOS: CharacterDef[] = [
  // ---- The Wrong School ----
  { id: "wrong_jensen", name: "Jensen (kid)", story: "The Wrong School", age: "child", body: "B04", head: "H01", height: 1.3, skin: "light_peach", hair: { id: "HR_fringe", colour: "jet_black" },
    outfit: { id: "O_blazer" }, footwear: { id: "FW_sneakers" }, accessories: [{ id: "AC_satchel" }], seed: 1, expression: "happy" },
  { id: "wrong_brother", name: "Brother", story: "The Wrong School", age: "child", body: "B04", head: "H05", height: 1.4, skin: "light_peach", hair: { id: "HR_spiky", colour: "jet_black" },
    hat: { id: "HT_beanie" }, outfit: { id: "O_hoodie" }, footwear: { id: "FW_sneakers", colours: { c1: "#4a3426" } }, seed: 2 },
  { id: "wrong_uncle", name: "Uncle", story: "The Wrong School", age: "adult", body: "B01", head: "H06", height: 1.72, skin: "beige", hair: { id: "HR_swept", colour: "soft_black" },
    hat: { id: "HT_flatcap" }, facialHair: { id: "FH_stubble", colour: "soft_black" }, outfit: { id: "O_longcoat", colours: { c1: "#7a5a3a" } }, footwear: { id: "FW_boots" }, seed: 3 },
  { id: "wrong_headmaster", name: "Headmaster", story: "The Wrong School", age: "elder", body: "B03", head: "H04", height: 1.76, skin: "fair", hair: { id: "HR_balding", colour: "light_grey" },
    facialHair: { id: "FH_moustache_walrus", colour: "grey" }, glasses: { id: "GL_round" }, outfit: { id: "O_suit", colours: { c1: "#4a4e5a" } }, footwear: { id: "FW_shoes" }, seed: 4, expression: "stern" },
  { id: "wrong_roomie", name: "Roomie", story: "The Wrong School", age: "teen", body: "B02", head: "H03", height: 1.9, skin: "tan", hair: { id: "HR_curlshort", colour: "brown" },
    outfit: { id: "O_tshirt", colours: { c1: "#c9cfc6" } }, footwear: { id: "FW_boots" }, face: { mark: "scar" }, seed: 6 },
  { id: "wrong_mom", name: "Mom", story: "The Wrong School", age: "adult", body: "B06", head: "H02", height: 1.62, skin: "light_peach", hair: { id: "HR_bun", colour: "soft_black" },
    outfit: { id: "O_dress" }, footwear: { id: "FW_redshoes" }, accessories: [{ id: "AC_scarf", colours: { c1: "#d9a441" } }], seed: 8 },
  // ---- other ages, professions, periods ----
  { id: "proto_captain", name: "Sea captain (1700s)", age: "adult", period: "1700s", profession: "sea captain", body: "B05", head: "H06", height: 1.78, skin: "medium_brown",
    hair: { id: "HR_longcurls", colour: "soft_black" }, hat: { id: "HT_tricorne" }, facialHair: { id: "FH_fullbeard", colour: "soft_black" }, outfit: { id: "O_seacoat" }, footwear: { id: "FW_boots" }, accessories: [{ id: "AC_earring" }], seed: 11 },
  { id: "proto_inventor", name: "Victorian inventor", age: "adult", period: "1800s", profession: "inventor", body: "B02", head: "H03", height: 1.8, skin: "very_fair",
    hair: { id: "HR_swept", colour: "auburn" }, hat: { id: "HT_tophat" }, facialHair: { id: "FH_sideburns", colour: "auburn" }, glasses: { id: "GL_round" }, outfit: { id: "O_waistcoat" }, footwear: { id: "FW_shoes" }, seed: 12 },
  { id: "proto_detective", name: "1940s detective", age: "adult", period: "1940s", profession: "detective", body: "B01", head: "H01", height: 1.76, skin: "olive",
    hair: { id: "HR_quiff", colour: "dark_brown" }, hat: { id: "HT_fedora" }, facialHair: { id: "FH_moustache_classic", colour: "dark_brown" }, outfit: { id: "O_longcoat" }, footwear: { id: "FW_shoes" }, seed: 13 },
  { id: "proto_doctor", name: "Doctor", age: "adult", period: "modern", profession: "doctor", body: "B06", head: "H02", height: 1.66, skin: "dark_brown",
    hair: { id: "HR_ponytail", colour: "soft_black" }, outfit: { id: "O_labcoat" }, footwear: { id: "FW_sneakers" }, accessories: [{ id: "AC_stethoscope" }], seed: 14 },
  { id: "proto_grandma", name: "Grandma", age: "elder", period: "modern", body: "B07", head: "H03", height: 1.55, skin: "fair",
    hair: { id: "HR_bun", colour: "white" }, glasses: { id: "GL_square" }, outfit: { id: "O_cardigan" }, footwear: { id: "FW_shoes", colours: { c1: "#5a3b2a" } }, face: { blush: 0.4 }, seed: 15 },
  { id: "proto_farmer", name: "Medieval farmer", age: "adult", period: "medieval", profession: "farmer", body: "B03", head: "H04", height: 1.7, skin: "tan",
    hair: { id: "HR_buzz", colour: "chestnut" }, hat: { id: "HT_straw" }, facialHair: { id: "FH_goatee", colour: "chestnut" }, outfit: { id: "O_tunic" }, footwear: { id: "FW_boots" }, seed: 16 },
  { id: "proto_builder", name: "Construction worker", age: "adult", period: "modern", profession: "builder", body: "B05", head: "H06", height: 1.8, skin: "deep_brown",
    hair: { id: "HR_buzz", colour: "jet_black" }, hat: { id: "HT_hardhat" }, outfit: { id: "O_overalls", colours: { c1: "#e07a2c", c2: "#5f7fa8" } }, footwear: { id: "FW_boots" }, seed: 17 },
  { id: "proto_wizard", name: "Old wizard (fantasy)", age: "elder", period: "fantasy", profession: "wizard", body: "B07", head: "H01", height: 1.72, skin: "ivory",
    hair: { id: "HR_long", colour: "white" }, hat: { id: "HT_wizard" }, facialHair: { id: "FH_fullbeard", colour: "white" }, outfit: { id: "O_tunic", colours: { c1: "#4b3a8c", c2: "#e2b64a" } }, footwear: { id: "FW_shoes" }, seed: 18 },
  { id: "proto_teen", name: "Teen musician", age: "teen", period: "modern", body: "B02", head: "H05", height: 1.62, skin: "light_brown",
    hair: { id: "HR_afro", colour: "dark_brown" }, accessories: [{ id: "AC_headphones" }], outfit: { id: "O_sweater", colours: { c1: "#4f9a8a", c2: "#f1ece0" } }, footwear: { id: "FW_sneakers" }, seed: 19 },
  { id: "proto_soldier", name: "1940s soldier", age: "adult", period: "1940s", profession: "soldier", body: "B01", head: "H06", height: 1.75, skin: "fair",
    hair: { id: "HR_buzz", colour: "golden_blond" }, outfit: { id: "O_uniform" }, footwear: { id: "FW_boots" }, seed: 20 },
  { id: "proto_queen", name: "Queen (fantasy)", age: "adult", period: "fantasy", profession: "royal", body: "B06", head: "H02", height: 1.68, skin: "beige",
    hair: { id: "HR_long", colour: "copper" }, hat: { id: "HT_crown" }, outfit: { id: "O_royalgown", colours: { c1: "#7a3a8c", c2: "#e2b64a" } }, footwear: { id: "FW_redshoes" }, seed: 21 },
  { id: "proto_kidgirl", name: "Kid (summer)", age: "child", period: "modern", body: "B08", head: "H02", height: 1.15, skin: "very_fair",
    hair: { id: "HR_bob", colour: "ginger" }, accessories: [{ id: "AC_flower" }], outfit: { id: "O_overalls", colours: { c1: "#e8607a", c2: "#f1ece0" } }, footwear: { id: "FW_redshoes" }, face: { freckles: true }, seed: 22 },
  { id: "proto_punk", name: "Punk", age: "teen", period: "1980s", body: "B02", head: "H03", height: 1.72, skin: "toon_white",
    hair: { id: "HR_crest", colour: "dyed_green" }, glasses: { id: "GL_sun" }, outfit: { id: "O_tshirt", colours: { c1: "#2e2a33" } }, footwear: { id: "FW_boots" }, seed: 23 },
];
import { PROTOS2 } from "./characters2";
export const ALL_PROTOS: CharacterDef[] = [...PROTOS, ...PROTOS2];
export const CHARS: Record<string, CharacterDef> = Object.fromEntries([...BASES, ...ALL_PROTOS].map((c) => [c.id, c]));
