// The Wrong School (V3): the 19 story characters rebuilt from the approved modular kit library.
// Identities follow V2 (cast.ts / char/design.ts CAST): same names, ages, heights, hair, hats, clothing colours and roles.
// Only registry ids are used, so this file is also an example of how a future story defines its cast (Character Agent).
// Keys are the story staging keys used by kit/stories/stageV3.ts.
import type { CharacterDef } from "../types";

const S = "The Wrong School";
const C = (d: Omit<CharacterDef, "story">): CharacterDef => ({ story: S, period: "modern", ...d });

export const WS_CAST: Record<string, CharacterDef> = {
  // ---- family ----
  jen: C({ id: "ws_jensen", name: "Jensen", age: "child", profession: "new student", personality: "earnest, eager, a little nervous", body: "B04", head: "H01", height: 1.3,
    skin: "light_peach", hair: { id: "HR_fringe", colour: "jet_black" }, outfit: { id: "O_shirt_solid", colours: { c1: "#5f9ed6", c2: "#3f78b3", c3: "#dce8f5" } },
    footwear: { id: "FW_sneakers", colours: { c1: "#f1ede4" } }, expression: "happy", seed: 1 }),
  bro: C({ id: "ws_brother", name: "Brother", age: "child", profession: "student", personality: "cheerful, playful", body: "B04", head: "H05", height: 1.4,
    skin: "light_peach", hair: { id: "HR_spiky", colour: "jet_black" }, hat: { id: "HT_beanie", colours: { c1: "#3f7a5a", c2: "#f4efe4" } },
    outfit: { id: "O_hoodie_solid", colours: { c1: "#e0a03a", c2: "#b8792a" } }, footwear: { id: "FW_sneakers", colours: { c1: "#4a3426" } }, expression: "happy", seed: 2 }),
  uncle: C({ id: "ws_uncle", name: "Uncle", age: "adult", profession: "uncle, driver", personality: "breezy, confident", body: "B01", head: "H06", height: 1.68,
    skin: "beige", hair: { id: "HR_sidepart", colour: "soft_black" }, hat: { id: "HT_flatcap", colours: { c1: "#6a5a48" } },
    outfit: { id: "O_longcoat", colours: { c1: "#7a5a3a", c2: "#5a4028", c3: "#e8e2d4" } }, footwear: { id: "FW_shoes", colours: { c1: "#3a2a20" } }, expression: "smirk", seed: 3 }),
  dad: C({ id: "ws_dad", name: "Dad", age: "adult", profession: "office worker", personality: "calm, relieved", body: "B01", head: "H01", height: 1.68,
    skin: "light_peach", hair: { id: "HR_sidepart", colour: "jet_black" }, glasses: { id: "GL_square" },
    outfit: { id: "O_suit_solid_tie", colours: { c1: "#5a6070", c2: "#3f5a8a", c3: "#eef0f4" } }, footwear: { id: "FW_shoes", colours: { c1: "#2a2226" } }, expression: "relieved", seed: 7 }),
  mom: C({ id: "ws_mom", name: "Mom", age: "adult", profession: "parent", personality: "warm", body: "B06", head: "H02", height: 1.62,
    skin: "light_peach", hair: { id: "HR_bun", colour: "jet_black" }, outfit: { id: "O_dress_solid", colours: { c1: "#c25a7a", c2: "#e8d8c0" } },
    footwear: { id: "FW_shoes", colours: { c1: "#5a3b2a" } }, accessories: [{ id: "AC_scarf", colours: { c1: "#d9a441" } }], expression: "happy", seed: 8 }),
  j93: C({ id: "ws_jensen_1993", name: "Jensen (1993, grown up)", age: "adult", period: "1990s", profession: "young man", personality: "friendly", body: "B01", head: "H01", height: 1.68,
    skin: "light_peach", hair: { id: "HR_fringe", colour: "jet_black" }, glasses: { id: "GL_round" },
    outfit: { id: "O_blazer", colours: { c1: "#4a5a78", c2: "#34405a", c3: "#eef0f4" } }, footwear: { id: "FW_sneakers", colours: { c1: "#2a2226" } }, expression: "happy", seed: 10 }),
  // ---- school ----
  head: C({ id: "ws_headmaster", name: "Headmaster", age: "elder", profession: "headmaster", personality: "strict, dignified", body: "B03", head: "H04", height: 1.76,
    skin: "fair", hair: { id: "HR_balding", colour: "light_grey" }, facialHair: { id: "FH_moustache_walrus", colour: "grey" }, glasses: { id: "GL_round" },
    outfit: { id: "O_suit_solid_tie", colours: { c1: "#4a4e5a", c2: "#8c2f3a", c3: "#f2efe6" } }, footwear: { id: "FW_shoes", colours: { c1: "#1e1a20" } }, expression: "stern", seed: 4 }),
  roomie: C({ id: "ws_roomie", name: "Roomie", age: "teen", profession: "student", personality: "tough-looking, kind", body: "B14", head: "H03", height: 1.88,
    skin: "beige", hair: { id: "HR_curlshort", colour: "brown" }, face: { mark: "scar" },
    outfit: { id: "O_shirt_solid", colours: { c1: "#c9cfc6", c2: "#aab1a8", c3: "#3a2a20" } }, footwear: { id: "FW_boots", colours: { c1: "#4a3426" } }, expression: "stern", seed: 6 }),
  tough0: C({ id: "ws_tough0", name: "Tough kid (red cap)", age: "teen", profession: "student", personality: "cocky", body: "B01", head: "H06", height: 1.78,
    skin: "fair", hair: { id: "HR_buzz", colour: "dark_brown" }, hat: { id: "HT_cap", colours: { c1: "#c0353a" } },
    outfit: { id: "O_blazer", colours: { c1: "#3b5b9a", c2: "#2c4476", c3: "#e8e2d4" } }, footwear: { id: "FW_sneakers", colours: { c1: "#4a3426" } }, expression: "smirk", seed: 20 }),
  tough1: C({ id: "ws_tough1", name: "Tough kid (beanie)", age: "teen", profession: "student", personality: "bold", body: "B14", head: "H05", height: 1.78,
    skin: "very_fair", hair: { id: "HR_spiky", colour: "auburn" }, hat: { id: "HT_beanie", colours: { c1: "#2f5f6a", c2: "#d9b26a" } }, face: { freckles: true },
    outfit: { id: "O_hoodie_solid", colours: { c1: "#b0413e", c2: "#86302e" } }, footwear: { id: "FW_boots", colours: { c1: "#3a2a20" } }, expression: "smirk", seed: 21 }),
  tough2: C({ id: "ws_tough2", name: "Tough kid (big)", age: "teen", profession: "student", personality: "tough", body: "B05", head: "H10", height: 1.76,
    skin: "tan", hair: { id: "HR_curlytop", colour: "dark_brown" }, outfit: { id: "O_tee_solid", colours: { c1: "#5d7a3a", c2: "#465c2c" } },
    footwear: { id: "FW_boots", colours: { c1: "#241726" } }, expression: "stern", seed: 22 }),
  tough3: C({ id: "ws_tough3", name: "Tough kid (scarf)", age: "teen", profession: "student", personality: "quiet, tough", body: "B01", head: "H12", height: 1.76,
    skin: "light_peach", hair: { id: "HR_buzz", colour: "soft_black" }, hat: { id: "HT_cap", colours: { c1: "#2f5f6a" } },
    outfit: { id: "O_peacoat_solid_scarf", colours: { c1: "#7a6a5a", c2: "#c0353a" } }, footwear: { id: "FW_sneakers", colours: { c1: "#4a3426" } }, expression: "stern", seed: 23 }),
  tough4: C({ id: "ws_tough4", name: "Tough kid (flat cap)", age: "teen", profession: "student", personality: "proud", body: "B14", head: "H08", height: 1.78,
    skin: "fair", hair: { id: "HR_sidepart", colour: "golden_blond" }, hat: { id: "HT_flatcap", colours: { c1: "#5a4a3a" } },
    outfit: { id: "O_blazer", colours: { c1: "#8c3b4a", c2: "#6a2a36", c3: "#efe6d0" } }, footwear: { id: "FW_boots", colours: { c1: "#3a2a20" } }, expression: "smirk", seed: 24 }),
  girl0: C({ id: "ws_girl0", name: "Student (headband)", age: "teen", profession: "student", personality: "cheerful", body: "B11", head: "H02", height: 1.58,
    skin: "light_peach", hair: { id: "HR_ponytail", colour: "dark_brown" }, hat: { id: "HT_headband", colours: { c1: "#e8506a" } },
    outfit: { id: "O_dress_solid", colours: { c1: "#3f6fb5", c2: "#f08a2c" } }, footwear: { id: "FW_shoes", colours: { c1: "#f4f1ea" } }, expression: "happy", seed: 40 }),
  girl1: C({ id: "ws_girl1", name: "Student (bow)", age: "teen", profession: "student", personality: "excited", body: "B11", head: "H07", height: 1.58,
    skin: "fair", hair: { id: "HR_long", colour: "golden_blond" }, hat: { id: "HT_hairbow", colours: { c1: "#e8506a" } },
    outfit: { id: "O_dress_solid", colours: { c1: "#7b5ac9", c2: "#d9a441" } }, footwear: { id: "FW_shoes", colours: { c1: "#f4f1ea" } }, expression: "grin", seed: 41 }),
  girl2: C({ id: "ws_girl2", name: "Student (bun)", age: "teen", profession: "student", personality: "friendly", body: "B11", head: "H09", height: 1.58,
    skin: "tan", hair: { id: "HR_bun", colour: "jet_black" }, outfit: { id: "O_dress_solid", colours: { c1: "#2f8a7a", c2: "#c25a7a" } },
    footwear: { id: "FW_shoes", colours: { c1: "#f4f1ea" } }, accessories: [{ id: "AC_scarf", colours: { c1: "#f3c13a" } }], expression: "happy", seed: 42 }),
  // ---- diner (1993) ----
  teen: C({ id: "ws_diner_teen", name: "Diner teen", age: "teen", period: "1990s", profession: "diner cook", personality: "friendly", body: "B01", head: "H02", height: 1.68,
    skin: "light_peach", hair: { id: "HR_buzz", colour: "jet_black" }, hat: { id: "HT_cap", colours: { c1: "#f7f4ec" } },
    outfit: { id: "O_apron_solid", colours: { c1: "#a8c8e8", c2: "#f7f4ec" } }, footwear: { id: "FW_sneakers", colours: { c1: "#2a2226" } }, expression: "happy", seed: 9 }),
  p1: C({ id: "ws_pal1", name: "Pal 1 (1993)", age: "adult", period: "1990s", profession: "friend", personality: "laid-back", body: "B01", head: "H06", height: 1.68,
    skin: "fair", hair: { id: "HR_sidepart", colour: "brown" }, hat: { id: "HT_fedora", colours: { c1: "#4a3a30", c2: "#8c3b4a" } }, facialHair: { id: "FH_moustache_classic", colour: "brown" },
    outfit: { id: "O_shirt_solid", colours: { c1: "#8c3b4a", c2: "#6a2a36" } }, footwear: { id: "FW_shoes", colours: { c1: "#241726" } }, accessories: [{ id: "AC_braces", colours: { c1: "#3a2a20" } }], expression: "happy", seed: 11 }),
  p2: C({ id: "ws_pal2", name: "Pal 2 (1993)", age: "adult", period: "1990s", profession: "friend", personality: "cheerful", body: "B01", head: "H03", height: 1.68,
    skin: "very_fair", hair: { id: "HR_spiky", colour: "dark_brown" }, outfit: { id: "O_shirt_solid", colours: { c1: "#5d7a3a", c2: "#465c2c" } },
    footwear: { id: "FW_shoes", colours: { c1: "#241726" } }, expression: "happy", seed: 12 }),
};
