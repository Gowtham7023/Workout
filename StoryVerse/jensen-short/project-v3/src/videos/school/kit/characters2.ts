// Premade characters, expansion batch 8 (Phase 9H). 131 original characters built only from registry parts, following
// the Character Agent rules (docs/CHARACTER_AGENT_INTERFACE.md):
//   - every reference is a registry id (checked by scripts/kit_validate.ts);
//   - skin tone is NEVER derived from role, profession or period: it is assigned by a fixed rotation over the 11 skin
//     presets (toon_white is reserved for the blank bases), independent of the row content;
//   - facial hair only on adults / elders; footwear and outfit periods follow the character's period;
//   - each character is a persistent identity (id), scene-level changes live in staging.
import { CharacterDef } from "./types";

const SK = ["ivory", "very_fair", "fair", "light_peach", "beige", "olive", "tan", "light_brown", "medium_brown", "dark_brown", "deep_brown"];
type Age = NonNullable<CharacterDef["age"]>;
type Row = [id: string, name: string, age: Age, period: string, profession: string, body: string, head: string, height: number,
  hair: string | null, hairColour: string, facial: string | null, hat: string | null, glasses: string | null, outfit: string, footwear: string | null,
  accessories: string[], expression: string, extra?: Partial<CharacterDef>];
let n = 0;
/** CURATED PALETTES (Phase 9H polish). Each is a designer-picked 4-colour scheme: c1 main fabric, c2 trim / secondary
 *  garment, c3 print / lining, c4 small accents (buckles, badges, emblems). Every premade character gets a whole scheme
 *  (not a lone c1), chosen by its role THEME so colours belong to the character; within a theme the scheme is picked by
 *  a stable hash of the id, so neighbours differ. Role-critical characters get a hand-picked scheme (ROLE). Garments
 *  whose colour carries meaning (military, scrubs, chef jacket) keep their own colours. Skin tone is untouched. */
type Pal = [string, string, string, string];
const THEMES: Record<string, Pal[]> = {
  school: [["#2f4a7c", "#c8443c", "#f2efe6", "#e2b64a"], ["#7a2f3a", "#e8d9b0", "#2f3a4a", "#e2b64a"], ["#2f5a4a", "#e8e2d0", "#c8443c", "#e2b64a"], ["#5a7fb0", "#f2efe6", "#2f3a5a", "#f0c040"], ["#a8503a", "#f2e6cc", "#3a4a6a", "#e2b64a"]],
  casual: [["#5f9ed6", "#f2efe6", "#2f4a7c", "#f28f4b"], ["#e07a5f", "#f4f1de", "#3d405b", "#81b29a"], ["#81b29a", "#f4f1de", "#3d405b", "#e07a5f"], ["#f2cc8f", "#3d405b", "#e07a5f", "#81b29a"], ["#6d597a", "#eaac8b", "#f2efe6", "#e56b6f"],
    ["#2a9d8f", "#e9c46a", "#264653", "#f4a261"], ["#e76f51", "#264653", "#f4f1de", "#e9c46a"], ["#457b9d", "#f1faee", "#1d3557", "#e63946"], ["#bc6c25", "#fefae0", "#283618", "#dda15e"], ["#9c6644", "#ede0d4", "#7f5539", "#b08968"]],
  work: [["#3a4a6b", "#c9ccd4", "#f2efe6", "#f0c040"], ["#5a6b3a", "#d9c8a0", "#3a3430", "#e2b64a"], ["#7a5234", "#e8d9b0", "#3a3430", "#c8443c"], ["#2f5a6a", "#e8e2d0", "#2e2a33", "#f0a030"], ["#4a4e5a", "#e0dcd2", "#2f6db0", "#e2b64a"]],
  formal: [["#2a2f3a", "#f2efe6", "#7a2f3a", "#e2b64a"], ["#3a3d4a", "#e8e2d4", "#2f4a7c", "#c9ccd4"], ["#1f2a44", "#f2efe6", "#a83a3a", "#e2b64a"], ["#4a3a40", "#ede6d8", "#6a8a6a", "#e2b64a"]],
  period: [["#7a2f3a", "#e2b64a", "#f2ead8", "#2f4a2a"], ["#2f4a5a", "#c9a24a", "#ede3cc", "#7a2f3a"], ["#5a3b26", "#d9c39a", "#f2ead8", "#8a1f2e"], ["#3b2f5a", "#e2b64a", "#ede3cc", "#a3243a"], ["#2f5a3a", "#c9a24a", "#f2ead8", "#6a2a2a"], ["#6a4a2e", "#e8d4b0", "#2e2a33", "#c0353a"]],
  fantasy: [["#3b2f7a", "#c9a24a", "#e8e2f6", "#3fbf7f"], ["#2f6a4f", "#e2b64a", "#f0ead8", "#8a3a9a"], ["#8a2f5a", "#f2d24b", "#f6e8f0", "#3fa7d6"], ["#4a3a6a", "#c9ccd4", "#e8e2f6", "#e05a7a"], ["#2a4a6a", "#e2b64a", "#e6eef6", "#c0353a"]],
  sport: [["#c8443c", "#f2efe6", "#2f3a5a", "#f0c040"], ["#2f6db0", "#f2efe6", "#1d2a44", "#f0c040"], ["#2a9d8f", "#f4f1de", "#264653", "#e9c46a"], ["#f0a030", "#2e2a33", "#f2efe6", "#c8443c"], ["#5c8a4f", "#f2efe6", "#2f3a2a", "#f0c040"]],
  retro: [["#c94f8a", "#f2d24b", "#f7f5f0", "#2f6db0"], ["#e07a2a", "#2f5a6a", "#f2e6cc", "#c8443c"], ["#7a5fa8", "#f2d24b", "#f6e8f6", "#3fa79b"], ["#2a2a30", "#e0498b", "#f2efe6", "#f2d24b"]],
};
const ROLE: Record<string, Pal> = {
  od_bride: ["#f7f5f0", "#e8dcc8", "#f2ead8", "#e2b64a"], od_groom: ["#2a2f3a", "#f2efe6", "#7a2f3a", "#e2b64a"], fa_angel: ["#f2efe6", "#e2b64a", "#e6eef6", "#9fc8e8"],
  hi_queen: ["#7a2045", "#e2b64a", "#f2ead8", "#2f6db0"], hi_princess: ["#c96c9c", "#e2b64a", "#f6e8f0", "#3fa7d6"], od_pageant: ["#e8a3c0", "#e2b64a", "#f6e8f0", "#c0353a"],
  jb_pilot: ["#1f2a44", "#e2b64a", "#f2efe6", "#c9ccd4"], hi_admiral: ["#1f2a44", "#c0353a", "#f2efe6", "#e2b64a"], jb_ceo: ["#3a3d4a", "#f2efe6", "#7a2f3a", "#c9ccd4"],
  jb_security: ["#2a2a30", "#e8e2d4", "#3a3d4a", "#c9ccd4"], hi_monk: ["#6b4a2e", "#c9a26a", "#e8d9b0", "#3a2a20"], hi_roman_senator: ["#efe8da", "#8a1f2e", "#f2ead8", "#e2b64a"],
  hi_egyptian_scribe: ["#efe6d0", "#2f6db0", "#e2b64a", "#c0353a"], hi_victorian_gent: ["#2e2a33", "#e8e2d4", "#6a2a3a", "#e2b64a"], hi_detective: ["#8a7a5a", "#5a4a3a", "#e8d9b0", "#3a3430"],
  hi_gangster: ["#3a3a44", "#f2efe6", "#a83a3a", "#c9ccd4"], jb_waiter: ["#2a2f3a", "#f2efe6", "#7a2f3a", "#e2b64a"], sc_principal: ["#2f3a4a", "#f2efe6", "#6a2a3a", "#c9ccd4"],
  fa_vampire: ["#2a1a22", "#a3243a", "#f2ead8", "#e2b64a"], fa_wizard_apprentice: ["#4b3a8c", "#c9a24a", "#e8e2f6", "#3fbf7f"], fa_witch: ["#2e2a36", "#7a3fa0", "#e8e2f6", "#3fbf7f"],
  jb_magician: ["#8a1f2e", "#e2b64a", "#f2efe6", "#2a1a2a"], sp_sheriff: ["#6b4a2e", "#e8d4b0", "#3a2a20", "#e2b64a"], sp_cowgirl: ["#c0353a", "#f2e6cc", "#3a2a20", "#e2b64a"],
  hi_colonial_maid: ["#6a5a48", "#f2efe6", "#8fb3e8", "#c9a26a"], hi_wartime_nurse: ["#5a7fa8", "#f2efe6", "#c0353a", "#e2b64a"], hi_flapper: ["#2a2a30", "#e2b64a", "#f2efe6", "#c0353a"],
  sc_class_rep: ["#2f4a7c", "#f2efe6", "#c8443c", "#e2b64a"], hi_knight: ["#f2ead8", "#b0283a", "#f2ead8", "#9aa3ad"], fa_knight_kid: ["#f2ead8", "#2f5aa8", "#f2ead8", "#9aa3ad"],
  hi_pirate_captain: ["#8a1f2e", "#3a2a20", "#f2efe6", "#e2b64a"], hi_viking_jarl: ["#4a5a3a", "#c9a24a", "#e8d9b0", "#8a1f2e"], fa_villain: ["#2e2a36", "#a3243a", "#f2efe6", "#e2b64a"],
  hi_soldier: ["#5a6a3a", "#3e4a2a", "#8a8a5a", "#c9a24a"], fa_troll: ["#7a5a3a", "#4a6a3a", "#e8d9b0", "#a83a3a"], nb_cat_lady: ["#b87a9a", "#f2ead8", "#6a4a5a", "#e2b64a"],
  hi_victorian_lady: ["#4a5a7a", "#e8d9c8", "#f2ead8", "#c9a24a"], fa_robot_pilot: ["#e8e8ee", "#c8443c", "#2f3a5a", "#9fc8e8"], od_sleepy_dad: ["#3a5a8a", "#c8443c", "#f2efe6", "#e2b64a"],
  fa_superhero: ["#2f4ab0", "#c8243a", "#f2efe6", "#f0c040"], fa_sidekick: ["#e0a030", "#2f6a4f", "#f2efe6", "#c8443c"], od_clown: ["#e0498b", "#2f6db0", "#f2d24b", "#3fbf7f"],
};
const THEME_OF = (story: string, period: string, profession: string): string =>
  /school/i.test(story) ? "school" : /fantasy|sci-fi/i.test(story) ? "fantasy" : /history/i.test(story) ? "period"
  : /sport|footballer|skier|surf|cyclist|tennis|cheer|boxer|lifeguard|climber/i.test(profession) ? "sport"
  : /19[5-8]0s|disco|rock|punk/i.test(period + profession) ? "retro"
  : /ceo|office|reporter|waiter|security|pilot|programmer|accountant|principal/i.test(profession) ? "formal"
  : /builder|plumber|electric|mechanic|farmer|fisher|janitor|cook|chef|courier|gardener|postal|shopkeeper|vet|weaver/i.test(profession) ? "work" : "casual";
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const KEEP = ["military", "scrubs", "chefcoat"];
const palOf = (id: string, story: string, period: string, profession: string): Record<string, string> => {
  const t = THEMES[THEME_OF(story, period, profession)], p = ROLE[id] ?? t[hash(id) % t.length];
  return { c1: p[0], c2: p[1], c3: p[2], c4: p[3] };
};
const C = (story: string) => (r: Row): CharacterDef => {
  const [id, name, age, period, profession, body, head, height, hair, hc, facial, hat, glasses, outfit, footwear, accs, expression, extra] = r;
  const k = n++;
  return { id, name, story, age, period, profession, body, head, height, skin: SK[(k * 4 + 1) % SK.length],
    hair: hair ? { id: hair, colour: hc } : null, facialHair: facial ? { id: facial, colour: hc } : null, hat: hat ? { id: hat } : null,
    glasses: glasses ? { id: glasses } : null, outfit: KEEP.includes(outfit.split("_")[1] ?? "") && !ROLE[id] ? { id: outfit } : { id: outfit, colours: palOf(id, story, period, profession) }, footwear: footwear ? { id: footwear } : null,
    accessories: accs.map((a) => ({ id: a })), expression, seed: 100 + k, ...(extra ?? {}) };
};

// ---------------------------------------------------------------- school life (16)
const SCHOOL = ([
  ["sc_class_rep", "Class rep Amara", "teen", "modern", "student", "B11", "H07", 1.58, "HR_highpony", "dark_brown", null, null, "GL_thinrect", "O_blouse_trim_stripes", "FW_balletflats", ["AC_nametag"], "proud"],
  ["sc_class_clown", "Class clown Benny", "child", "modern", "student", "B04", "H11", 1.32, "HR_bedhead", "ginger", null, "HT_propeller", null, "O_tee_trim_stripes_pocket", "FW_hightops", ["AC_gumbubble"], "cheeky"],
  ["sc_bookworm", "Bookworm Ines", "child", "modern", "student", "B04", "H09", 1.3, "HR_braids", "chestnut", null, null, "GL_oversized", "O_cardigan_trim_argyle", "FW_redshoes", ["AC_satchel"], "curious"],
  ["sc_jock", "Captain Dex", "teen", "modern", "student", "B09", "H06", 1.78, "HR_fauxhawk", "jet_black", null, null, null, "O_jersey_trim_stripes_badge", "FW_cleats", ["AC_whistle"], "determined"],
  ["sc_artist", "Art kid Noor", "teen", "modern", "student", "B14", "H08", 1.68, "HR_sideshave", "dyed_purple", null, "HT_beret", null, "O_longtee_trim_plaid_emblem", "FW_hightops", ["AC_pinbadges"], "dreamy"],
  ["sc_gamer", "Gamer Theo", "teen", "modern", "student", "B01", "H05", 1.66, "HR_floppy", "brown", null, null, "GL_round", "O_hoodie_trim_stripes_emblem", "FW_sneakers", ["AC_headset"], "focused"],
  ["sc_new_kid", "New kid Sami", "child", "modern", "student", "B04", "H02", 1.28, "HR_cowlick", "soft_black", null, null, null, "O_polo_solid", "FW_sneakers", ["AC_backpack"], "nervous"],
  ["sc_science_teacher", "Ms Okafor (science)", "adult", "modern", "teacher", "B06", "H07", 1.68, "HR_twists", "soft_black", null, null, "GL_safety", "O_labcoat", "FW_loafers", ["AC_lanyard"], "excited"],
  ["sc_pe_teacher", "Coach Brannigan", "adult", "modern", "PE teacher", "B05", "H06", 1.82, "HR_buzz", "salt_pepper", "FH_horseshoe", "HT_cap", null, "O_track_solid", "FW_sneakers", ["AC_whistle"], "stern"],
  ["sc_librarian", "Mr Pemberton (library)", "elder", "modern", "librarian", "B13", "H08", 1.7, "HR_sidepart", "white", "FH_english", null, "GL_halfmoon", "O_cardigan_solid", "FW_loafers", ["AC_pocketwatch"], "skeptical"],
  ["sc_dinner_lady", "Dinner lady Rosa", "adult", "modern", "school cook", "B10", "H10", 1.6, "HR_messybun", "light_grey", null, "HT_headscarf", null, "O_apron_gingham", "FW_clogs", [], "happy"],
  ["sc_janitor", "Caretaker Gus", "elder", "modern", "janitor", "B03", "H04", 1.74, "HR_balding", "grey", "FH_droop", null, null, "O_overalls_solid", "FW_wellies", ["AC_toolbelt"], "bored"],
  ["sc_principal", "Principal Vance", "adult", "modern", "principal", "B02", "H15", 1.86, "HR_slicked", "salt_pepper", null, null, "GL_thinrect", "O_doublebreast_solid_tie", "FW_shoes", ["AC_pocketsquare"], "suspicious"],
  ["sc_nurse", "School nurse Kim", "adult", "modern", "nurse", "B11", "H02", 1.6, "HR_bob", "jet_black", null, null, null, "O_scrubs_trim_stars_badge", "FW_sneakers", ["AC_stethoscope"], "hopeful"],
  ["sc_music_teacher", "Mr Lindqvist (music)", "adult", "modern", "music teacher", "B14", "H03", 1.84, "HR_moptop", "golden_blond", "FH_shortbeard", null, null, "O_turtleneck_solid", "FW_chelsea", ["AC_featherear"], "delighted"],
  ["sc_twin_a", "Twin Mia", "child", "modern", "student", "B04", "H14", 1.26, "HR_pigtails", "honey", null, null, null, "O_pinafore_trim_dots_pocket", "FW_redshoes", ["AC_starclips"], "giggle"],
] as Row[]).map(C("School life"));

// ---------------------------------------------------------------- family and neighbourhood (16)
const HOME = ([
  ["nb_dad_chef", "Dad who cooks", "adult", "modern", "home cook", "B15", "H01", 1.76, "HR_curtains", "dark_brown", "FH_circle", null, null, "O_apron_trim_stripes_badge", "FW_slippers", [], "delighted"],
  ["nb_mum_runner", "Mum in trainers", "adult", "modern", "accountant", "B09", "H03", 1.7, "HR_highpony", "auburn", null, "HT_visor", null, "O_tank_trim_stripes_emblem", "FW_sneakers", ["AC_earbuds"], "determined"],
  ["nb_teen_sister", "Big sister Jo", "teen", "modern", "student", "B11", "H07", 1.62, "HR_curtains", "strawberry", null, null, null, "O_ziphoodie_open_stripes_badge", "FW_platforms", ["AC_studs", "AC_scrunchie"], "annoyed"],
  ["nb_baby", "Baby Pip", "toddler", "modern", "", "B08", "H09", 0.78, "HR_babytuft", "golden_blond", null, null, null, "O_tee_solid", null, ["AC_pacifier"], "giggle"],
  ["nb_toddler", "Toddler Kofi", "toddler", "modern", "", "B08", "H09", 0.86, "HR_toddlerwisps", "soft_black", null, "HT_bunnyears", null, "O_overalls_dots", "FW_bunny", [], "excited"],
  ["nb_grandpa", "Grandpa Olu", "elder", "modern", "retired", "B07", "H10", 1.68, "HR_combover", "white", "FH_moustache_classic", "HT_flatcap", "GL_round", "O_sweater_trim_stripes_emblem", "FW_slippers", ["AC_hearingaid"], "smug"],
  ["nb_nan", "Nan Dorothy", "elder", "modern", "retired", "B13", "H02", 1.52, "HR_grannyset", "white", null, null, "GL_cateye", "O_cardigan_dots_badge", "FW_loafers", ["AC_pearls"], "relieved"],
  ["nb_neighbour_gardener", "Neighbour Mr Ito", "elder", "modern", "gardener", "B01", "H08", 1.66, "HR_buzz", "light_grey", null, "HT_straw", null, "O_shirt_open_plaid_suspenders", "FW_wellies", [], "relieved"],
  ["nb_dog_walker", "Dog walker Priya", "adult", "modern", "dog walker", "B11", "H05", 1.6, "HR_longwavy", "jet_black", null, "HT_beanie", null, "O_puffer_solid", "FW_hiking", ["AC_fannypack"], "happy"],
  ["nb_shopkeeper", "Corner-shop Mr Haddad", "adult", "modern", "shopkeeper", "B12", "H04", 1.8, "HR_sidepart", "salt_pepper", "FH_boxed", null, "GL_square", "O_apron_trim_plaid_badge", "FW_shoes", ["AC_pencilear"], "grin"],
  ["nb_postie", "Postie Gwen", "adult", "modern", "postal worker", "B06", "H01", 1.66, "HR_ponytail", "honey", null, "HT_peaked", null, "O_polo_trim_stripes_emblem", "FW_hiking", ["AC_messengerbag"], "happy"],
  ["nb_cat_lady", "Mrs Wren and her cats", "elder", "modern", "retired", "B10", "H11", 1.56, "HR_curlers", "grey", null, null, "GL_oversized", "O_cardigan_solid", "FW_bunny", [], "dazed"],
  ["nb_teen_skater", "Skater Rafa", "teen", "modern", "student", "B14", "H05", 1.72, "HR_surfer", "honey", null, "HT_bucket", null, "O_tee_vstripes_badge", "FW_hightops", ["AC_earbuds"], "smug"],
  ["nb_uncle_dj", "Uncle Mo the DJ", "adult", "modern", "DJ", "B01", "H06", 1.78, "HR_waves", "soft_black", "FH_balbo", null, "GL_wraparound", "O_track_trim_raglan", "FW_hightops", ["AC_goldchain", "AC_headset"], "cheeky"],
  ["nb_aunt_yoga", "Auntie Lena", "adult", "modern", "yoga teacher", "B11", "H07", 1.64, "HR_locbun", "dark_brown", null, null, null, "O_wrap_solid", "FW_flipflops", ["AC_chunkybeads"], "dreamy"],
  ["nb_cousin_baby_sitter", "Cousin Ana", "teen", "modern", "babysitter", "B06", "H02", 1.6, "HR_halfup", "chestnut", null, null, null, "O_longtee_trim_stripes_emblem", "FW_sneakers", ["AC_hairclips"], "tearful-smile"],
] as Row[]).map(C("Family and neighbourhood"));

// ---------------------------------------------------------------- modern jobs (26)
const JOBS = ([
  ["jb_firefighter", "Firefighter Reyes", "adult", "modern", "firefighter", "B09", "H06", 1.82, "HR_buzz", "dark_brown", "FH_stubble", "HT_firefighter", null, "O_puffer_trim_raglan", "FW_boots", ["AC_hivis"], "determined"],
  ["jb_police", "Constable Dewhurst", "adult", "modern", "police officer", "B05", "H06", 1.84, "HR_caesar", "brown", null, "HT_bobby", null, "O_military_solid", "FW_shoes", ["AC_radio"], "stern"],
  ["jb_paramedic", "Paramedic Joy", "adult", "modern", "paramedic", "B11", "H02", 1.62, "HR_dutchbraids", "auburn", null, null, null, "O_scrubs_solid", "FW_hiking", ["AC_stethoscope", "AC_radio"], "focused"],
  ["jb_surgeon", "Dr Haldane", "adult", "modern", "surgeon", "B02", "H08", 1.8, "HR_shaved", "dark_brown", null, null, "GL_thinrect", "O_scrubs_longline_hearts", "FW_sneakers", ["AC_surgicalmask"], "focused"],
  ["jb_vet", "Vet Imani", "adult", "modern", "vet", "B06", "H05", 1.66, "HR_twists", "soft_black", null, null, null, "O_scrubs_dots_badge", "FW_wellies", ["AC_stethoscope"], "happy"],
  ["jb_pilot", "Captain Sørensen", "adult", "modern", "airline pilot", "B02", "H03", 1.86, "HR_sidepart", "ash_blond", null, "HT_peaked", "GL_aviator", "O_doublebreast_trim_pinstripe", "FW_shoes", ["AC_ribbonbar"], "proud"],
  ["jb_astronaut", "Astronaut Mei", "adult", "modern", "astronaut", "B09", "H09", 1.7, "HR_bob", "jet_black", null, "HT_space", null, "O_puffer_open_colorblock_badge", "FW_moonboots", [], "amazed"],
  ["jb_builder", "Bricklayer Tomasz", "adult", "modern", "builder", "B12", "H12", 1.86, "HR_buzz", "chestnut", "FH_shortbeard", "HT_hardhat", "GL_safety", "O_tee_trim_plaid", "FW_boots", ["AC_hivis", "AC_toolbelt"], "grin"],
  ["jb_plumber", "Plumber Luigi-No", "adult", "modern", "plumber", "B15", "H04", 1.66, "HR_curlytop", "soft_black", "FH_chevron", "HT_cap", null, "O_overalls_trim_stripes_emblem", "FW_wellies", ["AC_toolbelt"], "sheepish"],
  ["jb_electrician", "Sparky Aoife", "adult", "modern", "electrician", "B01", "H01", 1.68, "HR_backbraid", "ginger", null, null, "GL_safety", "O_overalls_plaid", "FW_boots", ["AC_toolbelt", "AC_pencilear"], "curious"],
  ["jb_chef", "Chef Marchetti", "adult", "modern", "head chef", "B03", "H10", 1.74, "HR_slicked", "jet_black", "FH_imperial", "HT_chef", null, "O_chefcoat_solid", "FW_clogs", ["AC_neckbandana"], "furious"],
  ["jb_barista", "Barista Kai", "adult", "modern", "barista", "B14", "H05", 1.76, "HR_topknot", "dark_brown", "FH_hipster", null, null, "O_apron_solid", "FW_chelsea", ["AC_earcuff"], "smug"],
  ["jb_waiter", "Waiter Anton", "adult", "modern", "waiter", "B02", "H15", 1.84, "HR_slicked", "jet_black", "FH_pencil", null, null, "O_waistcoat_plaid_bowtie", "FW_shoes", [], "skeptical"],
  ["jb_office", "Office worker Dana", "adult", "modern", "office worker", "B01", "H07", 1.66, "HR_asymbob", "brown", null, null, "GL_thinrect", "O_blouse_solid", "FW_heels", ["AC_lanyard"], "exhausted"],
  ["jb_ceo", "CEO Hartley", "adult", "modern", "CEO", "B05", "H15", 1.84, "HR_widowspeak", "salt_pepper", "FH_vandyke", null, null, "O_suit_solid_tie", "FW_shoes", ["AC_pocketsquare"], "smug"],
  ["jb_scientist", "Professor Quill", "elder", "modern", "scientist", "B13", "H13", 1.7, "HR_madscientist", "white", "FH_droop", null, "GL_safety", "O_labcoat", "FW_loafers", ["AC_pencilear"], "excited"],
  ["jb_programmer", "Coder Lin", "adult", "modern", "programmer", "B14", "H02", 1.74, "HR_messybun", "jet_black", null, null, "GL_round", "O_ziphoodie_solid", "FW_sneakers", ["AC_earbuds"], "focused"],
  ["jb_mechanic", "Mechanic Big Al", "adult", "modern", "mechanic", "B12", "H10", 1.88, "HR_mullet", "brown", "FH_bushy", "HT_cap", null, "O_overalls_solid", "FW_boots", ["AC_toolbelt"], "grin"],
  ["jb_farmer", "Farmer Odette", "adult", "modern", "farmer", "B06", "H11", 1.66, "HR_sidebraid", "golden_blond", null, "HT_straw", null, "O_shirt_open_plaid_suspenders", "FW_wellies", ["AC_grassstem"], "relieved"],
  ["jb_fisher", "Fisherman Ned", "elder", "modern", "fisherman", "B03", "H04", 1.72, null, "grey", "FH_mountainman", "HT_bucket", null, "O_peacoat_solid", "FW_wellies", ["AC_lifevest"], "sleepy"],
  ["jb_lifeguard", "Lifeguard Zola", "adult", "modern", "lifeguard", "B09", "H05", 1.78, "HR_shortafro", "soft_black", null, "HT_visor", "GL_sun", "O_tank_solid", "FW_flipflops", ["AC_whistle"], "focused"],
  ["jb_reporter", "Reporter Fitz", "adult", "modern", "TV reporter", "B01", "H01", 1.76, "HR_pompadour", "dark_brown", null, null, null, "O_patchblazer_solid", "FW_loafers", ["AC_lanyard", "AC_camera"], "excited"],
  ["jb_photographer", "Photographer Juno", "adult", "modern", "photographer", "B11", "H14", 1.62, "HR_pixie", "dyed_blue", null, "HT_beret", null, "O_tee_solid", "FW_chelsea", ["AC_camera", "AC_bighoops"], "curious"],
  ["jb_security", "Security guard Tunde", "adult", "modern", "security guard", "B12", "H12", 1.92, "HR_shaved", "soft_black", null, null, "GL_sun", "O_suit_plaid", "FW_shoes", ["AC_radio", "AC_earbuds"], "stern"],
  ["jb_courier", "Bike courier Pia", "adult", "modern", "courier", "B09", "H03", 1.7, "HR_highpony", "copper", null, "HT_bike", null, "O_track_open_colorblock_emblem", "FW_sneakers", ["AC_messengerbag"], "determined"],
  ["jb_magician", "Magician Zanzibar", "adult", "modern", "stage magician", "B02", "H15", 1.82, "HR_slicked", "jet_black", "FH_dali", "HT_tophat", null, "O_ringmaster", "FW_shoes", ["AC_cape"], "smug"],
] as Row[]).map(C("Modern jobs"));

// ---------------------------------------------------------------- history (26)
const HISTORY = ([
  ["hi_roman_centurion", "Centurion Cassius", "adult", "ancient", "soldier", "B05", "H06", 1.78, "HR_caesar", "dark_brown", null, "HT_roman", null, "O_tunic_trim_colorblock_emblem", "FW_sandals", ["AC_swordbelt"], "stern"],
  ["hi_roman_senator", "Senator Livia", "adult", "ancient", "senator", "B06", "H08", 1.68, "HR_chignon", "chestnut", null, "HT_laurel", null, "O_robe_solid", "FW_sandals", [], "proud"],
  ["hi_egyptian_scribe", "Scribe Neferu", "adult", "ancient", "scribe", "B11", "H08", 1.64, "HR_egyptian", "jet_black", null, null, null, "O_robe_colorblock", "FW_sandals", ["AC_amulet"], "focused"],
  ["hi_viking", "Viking Sigrun", "adult", "medieval", "raider", "B09", "H06", 1.8, "HR_vikingbraid", "strawberry", null, "HT_viking", null, "O_tunic_chestband", "FW_boots", ["AC_swordbelt"], "furious"],
  ["hi_viking_jarl", "Jarl Halvard", "elder", "medieval", "chieftain", "B12", "H10", 1.88, "HR_recedinglong", "light_grey", "FH_viking", "HT_crown", null, "O_kingrobe", "FW_boots", ["AC_cape"], "stern"],
  ["hi_knight", "Sir Aldric", "adult", "medieval", "knight", "B05", "H06", 1.84, "HR_pageboy", "brown", "FH_shortbeard", null, null, "O_knight", "FW_sabatons", ["AC_swordbelt", "AC_cape"], "determined"],
  ["hi_monk", "Brother Anselm", "elder", "medieval", "monk", "B15", "H01", 1.66, "HR_tonsure", "light_grey", null, null, null, "O_robe_solid", "FW_sandals", [], "relieved"],
  ["hi_jester", "Jester Pockets", "adult", "medieval", "jester", "B14", "H11", 1.7, "HR_bedhead", "ginger", null, "HT_jester", null, "O_tunic_checker", "FW_elf", [], "cheeky"],
  ["hi_princess", "Princess Elowen", "teen", "medieval", "princess", "B11", "H07", 1.6, "HR_crownbraid", "golden_blond", null, "HT_hennin", null, "O_royalgown", "FW_balletflats", ["AC_locket"], "hopeful"],
  ["hi_queen", "Queen Matilde", "adult", "16th-century", "queen", "B06", "H08", 1.7, "HR_victorian", "copper", null, "HT_crown", null, "O_royalgown", "FW_balletflats", ["AC_ruff", "AC_pearls"], "smug"],
  ["hi_archer", "Archer Wren", "teen", "medieval", "archer", "B14", "H05", 1.7, "HR_shag", "brown", null, "HT_feathercap", null, "O_tunic_solid", "FW_moccasins", ["AC_quiver"], "focused"],
  ["hi_musketeer", "Musketeer Delaroche", "adult", "17th-century", "musketeer", "B02", "H15", 1.82, "HR_cavalier", "dark_brown", "FH_vandyke", "HT_cavalier", null, "O_tunic_trim_colorblock_emblem", "FW_ridingboots", ["AC_swordbelt", "AC_jabot"], "smirk"],
  ["hi_pirate_captain", "Captain Morwenna", "adult", "1700s", "pirate captain", "B06", "H06", 1.72, "HR_longcurls", "jet_black", null, "HT_tricorne", null, "O_piratecoat", "FW_ridingboots", ["AC_eyepatch", "AC_swordbelt", "AC_bighoops"], "grin"],
  ["hi_pirate_deckhand", "Deckhand Bones", "adult", "1700s", "sailor", "B14", "H13", 1.7, "HR_bedhead", "brown", "FH_patchy", "HT_bandana", null, "O_tee_trim_stripes_pocket", null, ["AC_earring"], "nervous"],
  ["hi_colonial_maid", "Maid Prudence", "adult", "18th-century", "housemaid", "B11", "H02", 1.6, "HR_bun", "auburn", null, "HT_mobcap", null, "O_pinafore_solid", "FW_clogs", [], "worried"],
  ["hi_admiral", "Admiral Thorne", "elder", "napoleonic", "admiral", "B03", "H04", 1.72, "HR_periwig", "white", null, "HT_bicorne", null, "O_officer", "FW_ridingboots", ["AC_medal", "AC_swordbelt"], "proud"],
  ["hi_victorian_lady", "Lady Ashcombe", "adult", "victorian", "aristocrat", "B06", "H07", 1.66, "HR_gibson", "chestnut", null, "HT_pokebonnet", null, "O_gown_trim_floral", "FW_balletflats", ["AC_locket"], "skeptical"],
  ["hi_victorian_gent", "Mr Blackwood", "adult", "victorian", "banker", "B02", "H08", 1.86, "HR_sidepart", "jet_black", "FH_friendlychops", "HT_tophat", "GL_monocle", "O_waistcoat_trim_pinstripe_tie", "FW_shoes", ["AC_pocketwatch"], "stern"],
  ["hi_chimney_sweep", "Sweep Alfie", "child", "victorian", "chimney sweep", "B04", "H05", 1.24, "HR_bedhead", "soft_black", null, "HT_flatcap", null, "O_shirt_open_plaid_suspenders", "FW_boots", [], "cheeky"],
  ["hi_detective", "Inspector Hollis", "adult", "victorian", "detective", "B02", "H15", 1.84, "HR_sidepart", "brown", null, "HT_deerstalker", null, "O_trench_trim_plaid_badge", "FW_shoes", ["AC_pocketwatch"], "suspicious"],
  ["hi_flapper", "Flapper Dottie", "adult", "1920s", "dancer", "B11", "H07", 1.62, "HR_fingerwave", "jet_black", null, "HT_flapper", null, "O_dress_trim_stripes", "FW_heels", ["AC_pearls"], "delighted"],
  ["hi_gangster", "Big Sal (1920s)", "adult", "1920s", "mob boss", "B12", "H12", 1.82, "HR_slicked", "jet_black", null, "HT_fedora", null, "O_suit_trim_pinstripe_bowtie", "FW_shoes", ["AC_pocketsquare"], "smug"],
  ["hi_aviator", "Aviator Bea", "adult", "1930s", "pilot", "B09", "H03", 1.68, "HR_bob", "auburn", null, "HT_aviator", null, "O_military_colorblock", "FW_ridingboots", ["AC_scarf"], "excited"],
  ["hi_wartime_nurse", "Nurse Ellie (1940s)", "adult", "1940s", "nurse", "B11", "H02", 1.62, "HR_victoryrolls", "honey", null, "HT_nurse", null, "O_dress_solid", "FW_shoes", ["AC_badge"], "hopeful"],
  ["hi_soldier", "Private Okoro (1940s)", "adult", "1940s", "soldier", "B01", "H06", 1.78, "HR_buzz", "soft_black", null, "HT_army", null, "O_military_open_camo_badge", "FW_boots", ["AC_dogtags"], "scared"],
  ["hi_rockabilly", "Rockabilly Vince", "adult", "1950s", "mechanic", "B14", "H01", 1.8, "HR_ducktail", "jet_black", "FH_longsideburns", null, null, "O_tee_solid", "FW_boots", [], "smirk"],
] as Row[]).map(C("History"));

// ---------------------------------------------------------------- fantasy and sci-fi (16)
const FANTASY = ([
  ["fa_wizard_apprentice", "Apprentice Tibble", "teen", "fantasy", "apprentice wizard", "B14", "H11", 1.66, "HR_bedhead", "ginger", null, "HT_wizard", "GL_round", "O_wizardrobe", "FW_elf", ["AC_amulet"], "nervous"],
  ["fa_witch", "Witch Morrigan", "elder", "fantasy", "witch", "B13", "H15", 1.64, "HR_verylong", "grey", null, "HT_witch", null, "O_robe_trim_stars", "FW_elf", ["AC_amulet"], "cheeky"],
  ["fa_elf_ranger", "Ranger Sylvi", "adult", "fantasy", "ranger", "B11", "H14", 1.74, "HR_sidebraid", "platinum", null, "HT_circlet", null, "O_tunic_trim_stripes_emblem", "FW_moccasins", ["AC_quiver"], "focused"],
  ["fa_dwarf", "Dwarf Brokkr", "adult", "fantasy", "miner", "B15", "H04", 1.3, "HR_braids", "copper", "FH_braided", "HT_viking", null, "O_tunic_chestband", "FW_boots", ["AC_toolbelt"], "grin"],
  ["fa_fairy", "Fairy Thimble", "child", "fantasy", "fairy", "B04", "H14", 1.1, "HR_spacebuns", "dyed_pink", null, "HT_flowercrown", null, "O_dress_floral_bowtie", "FW_balletflats", [], "delighted"],
  ["fa_troll", "Troll Grumbo", "adult", "fantasy", "bridge keeper", "B12", "H10", 1.96, "HR_shaved", "dyed_green", "FH_neckbeard", null, null, "O_tunic_chestband", null, ["AC_ropecoil"], "annoyed"],
  ["fa_vampire", "Count Vasile", "adult", "fantasy", "vampire", "B02", "H15", 1.86, "HR_widowspeak", "blue_black", null, null, null, "O_waistcoat_trim_argyle", "FW_shoes", ["AC_cape", "AC_jabot"], "smug"],
  ["fa_angel", "Angel Seraphine", "adult", "fantasy", "guardian angel", "B11", "H09", 1.66, "HR_longwavy", "golden_blond", null, "HT_halo", null, "O_robe_solid", "FW_sandals", [], "relieved"],
  ["fa_devil", "Imp Scorchy", "child", "fantasy", "imp", "B04", "H11", 1.2, "HR_spiky", "jet_black", null, "HT_devilhorns", null, "O_tee_solid", "FW_sneakers", [], "cheeky"],
  ["fa_unicorn_kid", "Unicorn fan Lulu", "child", "modern", "student", "B04", "H09", 1.2, "HR_highpigtails", "dyed_purple", null, "HT_unicorn", null, "O_dress_trim_hearts_bowtie", "FW_bunny", ["AC_heartsticker"], "lovestruck"],
  ["fa_alien", "Zorp from Kepler", "adult", "sci-fi", "alien tourist", "B15", "H13", 1.5, null, "jet_black", null, "HT_antenna", "GL_shield", "O_jersey_trim_raglan", "FW_moonboots", ["AC_camera"], "amazed"],
  ["fa_robot_pilot", "Space pilot Nova", "adult", "sci-fi", "starship pilot", "B09", "H12", 1.74, "HR_undercut", "platinum", null, "HT_space", null, "O_puffer_trim_stars_badge", "FW_moonboots", [], "determined"],
  ["fa_superhero", "Captain Valiant", "adult", "modern", "superhero", "B09", "H06", 1.86, "HR_pompadour", "jet_black", null, null, null, "O_tee_solid", "FW_ridingboots", ["AC_cape", "AC_dominomask"], "proud"],
  ["fa_sidekick", "Sidekick Pebble", "teen", "modern", "sidekick", "B04", "H05", 1.48, "HR_cowlick", "honey", null, null, null, "O_track_solid", "FW_hightops", ["AC_cape", "AC_dominomask"], "excited"],
  ["fa_villain", "Dr Malvolio", "adult", "modern", "villain", "B13", "H15", 1.82, "HR_widowspeak", "salt_pepper", "FH_longgoatee", null, "GL_monocle", "O_labcoat", "FW_shoes", ["AC_cape"], "furious"],
  ["fa_knight_kid", "Little Sir Tobin", "child", "fantasy", "squire", "B04", "H01", 1.22, "HR_moptop", "brown", null, "HT_feathercap", null, "O_knight", "FW_boots", ["AC_swordbelt"], "determined"],
] as Row[]).map(C("Fantasy and sci-fi"));

// ---------------------------------------------------------------- sports, hobbies and around the world (21)
const WORLD = ([
  ["sp_footballer", "Striker Lucia", "adult", "modern", "footballer", "B09", "H05", 1.7, "HR_dutchbraids", "dark_brown", null, null, null, "O_jersey_trim_stripes_badge", "FW_cleats", [], "excited"],
  ["sp_boxer", "Boxer 'Iron' Ike", "adult", "modern", "boxer", "B09", "H12", 1.8, "HR_shaved", "soft_black", "FH_goatee", "HT_headband", null, "O_tank_solid", "FW_hightops", [], "furious"],
  ["sp_skier", "Skier Annika", "adult", "modern", "ski instructor", "B11", "H03", 1.68, "HR_braids", "ash_blond", null, "HT_chullo", "GL_skigoggles", "O_puffer_open_chestband", "FW_skiboots", [], "delighted"],
  ["sp_surfer", "Surfer Keoni", "adult", "modern", "surf teacher", "B09", "H05", 1.78, "HR_surfer", "honey", null, null, "GL_wraparound", "O_tank_trim_stripes_emblem", "FW_flipflops", ["AC_lei"], "relieved"],
  ["sp_tennis", "Tennis ace Wei", "adult", "modern", "tennis player", "B14", "H02", 1.76, "HR_highpony", "jet_black", null, "HT_visor", null, "O_polo_trim_stripes_emblem", "FW_sneakers", [], "focused"],
  ["sp_cyclist", "Cyclist Bram", "adult", "modern", "cyclist", "B02", "H08", 1.86, "HR_buzz", "ash_blond", "FH_shortbeard", "HT_bike", "GL_wraparound", "O_jersey_longline_vstripes", "FW_sneakers", ["AC_fannypack"], "exhausted"],
  ["sp_diver", "Diver Marisol", "adult", "modern", "diver", "B11", "H09", 1.64, "HR_bob", "dark_brown", null, null, "GL_skigoggles", "O_ziphoodie_trim_raglan", "FW_flippers", [], "curious"],
  ["sp_climber", "Climber Raj", "adult", "modern", "climber", "B14", "H03", 1.76, "HR_topknot", "jet_black", "FH_stubble", "HT_headlamp", null, "O_longtee_solid", "FW_hiking", ["AC_ropecoil", "AC_backpack"], "determined"],
  ["sp_cheerleader", "Cheer captain Tia", "teen", "modern", "cheerleader", "B11", "H07", 1.6, "HR_highpony", "honey", null, "HT_hairbow", null, "O_sailor_trim_colorblock", "FW_sneakers", [], "excited"],
  ["sp_cowgirl", "Rodeo rider Dolly", "adult", "western", "rodeo rider", "B06", "H07", 1.66, "HR_sidebraid", "strawberry", null, "HT_cowboy", null, "O_shirt_trim_gingham", "FW_cowboy", ["AC_neckbandana"], "grin"],
  ["sp_sheriff", "Sheriff Calhoun", "elder", "western", "sheriff", "B03", "H15", 1.8, "HR_balding", "salt_pepper", "FH_handlebar", "HT_cowboy", null, "O_waistcoat_solid", "FW_cowboy", ["AC_sheriffstar", "AC_holster"], "suspicious"],
  ["sp_gardener", "Allotment Agnes", "elder", "modern", "gardener", "B10", "H02", 1.58, "HR_grannyset", "light_grey", null, "HT_sunhat", null, "O_apron_dots", "FW_wellies", [], "relieved"],
  ["sp_painter", "Painter Basile", "adult", "modern", "painter", "B15", "H11", 1.7, "HR_floppy", "brown", "FH_dali", "HT_beret", null, "O_apron_trim_checker_badge", "FW_espadrilles", ["AC_pencilear"], "dreamy"],
  ["sp_rocker", "Rocker Slade", "adult", "1980s", "musician", "B14", "H08", 1.82, "HR_rocker", "jet_black", "FH_stubble", null, "GL_sun", "O_tee_solid", "FW_boots", ["AC_choker", "AC_goldchain"], "cheeky"],
  ["sp_punk", "Punk Vix", "teen", "1980s", "musician", "B11", "H11", 1.6, "HR_liberty", "dyed_green", null, null, null, "O_tee_trim_plaid", "FW_boots", ["AC_pinbadges", "AC_nosering"], "annoyed"],
  ["sp_disco", "Disco Duane", "adult", "1970s", "dancer", "B01", "H01", 1.8, "HR_perm", "brown", "FH_horseshoe", null, "GL_tinted", "O_shirt_vstripes_bowtie", "FW_platforms", ["AC_goldchain"], "delighted"],
  ["sp_tourist", "Tourist Gerald", "adult", "modern", "tourist", "B15", "H04", 1.72, "HR_balding", "light_grey", "FH_moustache_walrus", "HT_bucket", "GL_sun", "O_shirt_solid", "FW_sandals", ["AC_camera", "AC_fannypack"], "amazed"],
  ["sp_hiker", "Hiker Freya", "adult", "modern", "hiker", "B09", "H03", 1.72, "HR_backbraid", "chestnut", null, "HT_bucket", null, "O_puffer_solid", "FW_hiking", ["AC_backpack"], "happy"],
  ["sp_andes", "Weaver Rosa", "adult", "modern", "weaver", "B10", "H02", 1.56, "HR_braids", "jet_black", null, "HT_chullo", null, "O_poncho_trim_stripes", "FW_moccasins", [], "proud"],
  ["sp_conical", "Rice farmer Linh", "adult", "modern", "farmer", "B11", "H07", 1.6, "HR_lowbuns", "soft_black", null, "HT_conical", null, "O_wrap_solid", "FW_sandals", [], "hopeful"],
  ["sp_hijabi_student", "Student Yasmin", "teen", "modern", "student", "B11", "H07", 1.62, null, "jet_black", null, "HT_hijab", "GL_round", "O_cardigan_open_stripes_badge", "FW_sneakers", ["AC_backpack"], "curious"],
] as Row[]).map(C("Sports, hobbies and around the world"));

// ---------------------------------------------------------------- comedy, kids and odd ones (10)
const ODD = ([
  ["od_clown", "Clown Bobo", "adult", "modern", "clown", "B15", "H13", 1.7, "HR_madscientist", "dyed_blue", null, "HT_party", null, "O_overalls_trim_checker_emblem", "FW_flippers", ["AC_clownnose", "AC_bowtie"], "laugh"],
  ["od_birthday_kid", "Birthday boy Arlo", "child", "modern", "student", "B04", "H09", 1.2, "HR_curlytop", "ginger", null, "HT_party", null, "O_tee_trim_stripes_pocket", "FW_sneakers", [], "excited"],
  ["od_sleepy_dad", "Sleepy dad Rob", "adult", "modern", "night-shift nurse", "B15", "H01", 1.76, "HR_bedhead", "brown", "FH_heavystubble", "HT_nightcap", null, "O_robe_trim_plaid", "FW_slippers", [], "yawn"],
  ["od_shower_singer", "Bath-time Bernard", "adult", "modern", "opera fan", "B03", "H10", 1.72, null, "brown", "FH_garibaldi", "HT_showercap", null, "O_robe_solid", "FW_slippers", [], "whistle"],
  ["od_reindeer_kid", "Reindeer kid Ola", "child", "modern", "student", "B04", "H14", 1.18, "HR_fringe", "golden_blond", null, "HT_antlers", null, "O_sweater_solid", "FW_snowboots", ["AC_scarf"], "giggle"],
  ["od_cat_costume", "Kitty kid Suki", "child", "modern", "student", "B04", "H11", 1.22, "HR_bob", "jet_black", null, "HT_catears", null, "O_tee_solid", "FW_balletflats", ["AC_facepaint"], "cheeky"],
  ["od_bride", "Bride Imogen", "adult", "modern", "bride", "B06", "H07", 1.68, "HR_chignon", "honey", null, "HT_bridalveil", null, "O_gown_trim_floral_scarf", "FW_heels", ["AC_pearls", "AC_corsage"], "tearful-smile"],
  ["od_groom", "Groom Theo", "adult", "modern", "groom", "B05", "H01", 1.82, "HR_sidepart", "dark_brown", "FH_shortbeard", null, null, "O_suit_trim_pinstripe_bowtie", "FW_shoes", ["AC_corsage"], "nervous"],
  ["od_pageant", "Pageant queen Coco", "adult", "modern", "pageant winner", "B11", "H07", 1.7, "HR_pinup", "platinum", null, "HT_tiara", null, "O_gown_trim_stars_scarf", "FW_heels", ["AC_pageantsash"], "proud"],
  ["od_hi_vis_lollipop", "Crossing guard Phyllis", "elder", "modern", "crossing guard", "B10", "H02", 1.58, "HR_curlybob", "white", null, "HT_peaked", "GL_cateye", "O_puffer_solid", "FW_wellies", ["AC_hivis", "AC_whistle"], "stern"],
] as Row[]).map(C("Comedy, kids and odd ones"));

export const PROTOS2: CharacterDef[] = [...SCHOOL, ...HOME, ...JOBS, ...HISTORY, ...FANTASY, ...WORLD, ...ODD];
