// Kit motion / interaction tests inside the real story sets under the approved P3 lighting (merged into char/lab.ts LAB).
import { V3, Pose, rad, add } from "../char/rig";
import { stand, locomote, linePath, arcPath, turnInPlace, sit, lookAt, playClips, G, applyOver, blendPose, pushup, jump } from "../char/motion";
import { EXPR, ExprName, faceAt, blinkAt, dartAt, talkAt, Face } from "../char/face";
import type { CharPlace } from "../char/actor";
import { prop } from "../char/props";
import { GATE, ROOM, DINER } from "../story";
import { CHARS } from "./characters";
import { kitBody } from "./render";
import { CharacterDef } from "./types";
import { DESIGNS } from "../char/design";
import { walkStyleOf } from "./gait";
import type { WalkStyle } from "../char/motion";

type Cam = { pos: V3; look: V3; fov: number; roll?: number };
type Scene = { shot: number; frames: number; cam: (t: number) => Cam; chars: (t: number) => CharPlace[] };
const at = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const cheat = (from: V3, partner: V3, cam: V3, k = 0.45) => { const a = yawTo(from, partner), b = yawTo(from, cam); return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; };
const ex = (keys: [number, ExprName][], t: number) => faceAt(keys, t, 0.07);
const B = (id: string) => kitBody(CHARS[id]).B;
/** a kit CharPlace (design/spec fields are unused by the kit path but keep the type happy) */
const K = (id: string, def: CharacterDef, pose: Pose, face: Face, t: number, extra: Partial<CharPlace> = {}): CharPlace => ({
  id, design: DESIGNS.R1, spec: undefined as never, pose, face, blink: blinkAt(t, (def.seed ?? 1) * 7 + id.length), look: dartAt(t, def.seed ?? 1), kit: def, ...extra });

// final polish review: three characters turning a full 360 degrees on the spot (identity, earrings under long hair, eyepatch,
// brims, hood, hair L/R) while the new exaggerated expressions change smoothly (0.3 s blends)
const polishTurn = (ids: string[], seq: ExprName[][]): Scene => ({ shot: 3, frames: 270, cam: () => ({ pos: at(GATE, 0, 1.2, 10.6), look: at(GATE, 0, 0.8, 3.6), fov: 34 }),
  chars: (t) => ids.map((id, i) => {
    const def = id === "hood" ? { ...CHARS.K1, id: "hood_k1", hat: { id: "HT_hood" }, outfit: { id: "O_wizardrobe" } } as CharacterDef : CHARS[id];
    const P = stand(kitBody(def).B, at(GATE, -0.8 + i * 0.8, 0, 3.6), rad(10 + 40 * t + i * 25), t, i + 1);
    const keys = seq[i].flatMap((e, k) => [[k * 2.2, e], [k * 2.2 + 1.6, e]] as [number, ExprName][]);
    return K(def.id, def, P, faceAt(keys, t, 0.3), t);
  }) });

export const KITLAB: Record<string, Scene> = {
  // lineup in the campus set: idle life, consistent scale and light (P3)
  // expansion batch 1 review: K1 wearing new hairstyles + footwear, slowly turning (P3 lighting, contact shadows)
  k_batch1: { shot: 3, frames: 120, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.62, 3.6), fov: 40 }),
    chars: (t) => ([["HR_braids", "dark_brown", "FW_wellies", "O_dress"], ["HR_mullet", "golden_blond", "FW_cowboy", "O_tshirt"], ["HR_beehive", "platinum", "FW_heels", "O_cardigan"],
      ["HR_afropuffs", "soft_black", "FW_hightops", "O_hoodie"], ["HR_slicked", "jet_black", "FW_shoes", "O_suit"], ["HR_locs", "soft_black", "FW_hiking", "O_overalls"]] as const).map(([h, c, f, o], i) => {
      const def = { ...CHARS.K1, id: "b1_" + i, hair: { id: h, colour: c }, footwear: { id: f }, outfit: { id: o } } as CharacterDef;
      const p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad(-30 + 90 * t + i * 20), t, i + 1);
      return K(def.id, def, P, EXPR[(["happy", "neutral", "smirk", "happy", "stern", "neutral"] as ExprName[])[i]], t);
    }) },
  // expansion batch 2 review: new hairstyles + facial hair on K1, slowly turning
  k_batch2: { shot: 3, frames: 120, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.62, 3.6), fov: 40 }),
    chars: (t) => ([["HR_widowspeak", "jet_black", "FH_vandyke", "O_suit"], ["HR_perm", "golden_blond", null, "O_dress"], ["HR_moptop", "brown", "FH_horseshoe", "O_sweater"],
      ["HR_victoryrolls", "auburn", null, "O_cardigan"], ["HR_tonsure", "brown", "FH_wizard", "O_tunic"], ["HR_bantu", "soft_black", null, "O_overalls"]] as const).map(([h, c, fh, o], i) => {
      const def = { ...CHARS.K1, id: "b2_" + i, hair: { id: h, colour: c }, facialHair: fh ? { id: fh, colour: c } : undefined, outfit: { id: o } } as CharacterDef;
      const p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad(-20 + 70 * t + i * 25), t, i + 1);
      return K(def.id, def, P, EXPR[(["smirk", "happy", "neutral", "happy", "stern", "happy"] as ExprName[])[i]], t);
    }) },
  // expansion batch 3 review: new hats on K1 variants, slowly turning
  k_batch3: { shot: 3, frames: 120, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => ([["HT_cowboy", "HR_swept", "O_waistcoat"], ["HT_witch", "HR_long", "O_dress"], ["HT_viking", "HR_shag", "O_tunic"],
      ["HT_chef", "HR_buzz", "O_labcoat"], ["HT_hood", "HR_long", "O_longcoat"], ["HT_propeller", "HR_cowlick", "O_tshirt"]] as const).map(([h, hr, o], i) => {
      const def = { ...CHARS.K1, id: "b3_" + i, hat: { id: h }, hair: { id: hr, colour: "chestnut" }, outfit: { id: o } } as CharacterDef;
      const p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad(-20 + 70 * t + i * 25), t, i + 1);
      return K(def.id, def, P, EXPR[(["smirk", "happy", "stern", "happy", "neutral", "excited"] as ExprName[])[i]], t);
    }) },
  // expansion batch 4 review: new hairstyles on K1 variants, slowly turning
  k_batch4: { shot: 3, frames: 120, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => ([["HR_pompadour", "jet_black", "O_suit"], ["HR_boxbraids", "soft_black", "O_dress"], ["HR_highpigtails", "auburn", "O_overalls"],
      ["HR_madscientist", "white", "O_labcoat"], ["HR_feathered", "golden_blond", "O_cardigan"], ["HR_vikingbraid", "ginger", "O_tunic"]] as const).map(([h, c, o], i) => {
      const def = { ...CHARS.K1, id: "b4_" + i, hair: { id: h, colour: c }, outfit: { id: o } } as CharacterDef;
      const p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad(-20 + 70 * t + i * 25), t, i + 1);
      return K(def.id, def, P, EXPR[(["smirk", "happy", "excited", "surprised", "happy", "stern"] as ExprName[])[i]], t);
    }) },
  // expansion batch 5 review: wardrobe outfits (base + pattern + details) on K1 variants, slowly turning
  k_batch5: { shot: 3, frames: 120, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => ([["O_shirt_open_plaid_suspenders", "HR_swept"], ["O_dress_trim_dots_belt", "HR_bob"], ["O_trench_solid", "HR_slicked"],
      ["O_sailor_trim_stripes", "HR_pigtails"], ["O_puffer_colorblock", "HR_shortafro"], ["O_robe_trim_stars", "HR_recedinglong"]] as const).map(([o, h], i) => {
      const def = { ...CHARS.K1, id: "b5_" + i, hair: { id: h, colour: "chestnut" }, outfit: { id: o } } as CharacterDef;
      const p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad(-20 + 70 * t + i * 25), t, i + 1);
      return K(def.id, def, P, EXPR[(["happy", "smirk", "stern", "excited", "happy", "neutral"] as ExprName[])[i]], t);
    }) },
  // expansion batch 6 review: new accessories on K1 variants, slowly turning
  k_batch6: { shot: 3, frames: 120, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => ([["AC_backpack", "GL_aviator", "O_tshirt"], ["AC_cape", null, "O_suit"], ["AC_pearls", "GL_cateye", "O_dress"],
      ["AC_hivis", "GL_safety", "O_overalls"], ["AC_quiver", null, "O_tunic"], ["AC_camera", "GL_heart", "O_tee_solid"]] as const).map(([a, gl, o], i) => {
      const def = { ...CHARS.K1, id: "b6_" + i, hair: { id: "HR_swept", colour: "chestnut" }, outfit: { id: o }, accessories: [{ id: a }], glasses: gl ? { id: gl } : undefined } as CharacterDef;
      const p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad(-20 + 140 * t + i * 25), t, i + 1);
      return K(def.id, def, P, EXPR[(["happy", "smirk", "happy", "neutral", "stern", "excited"] as ExprName[])[i]], t);
    }) },
  // accessory motion check: walking and running with capes / bags / quivers / belts, then sitting
  k_accmotion: { shot: 13, frames: 180, cam: (t) => (t < 4 ? { pos: at(DINER, -2.3, 1.75, 1.5), look: at(DINER, 0.1, 0.95, 0.0), fov: 44 } : { pos: at(DINER, 0.2, 1.0, -4.6), look: at(DINER, 0.2, 0.55, -0.5), fov: 38 }),
    chars: (t) => {
      const defs = [{ ...CHARS.K1, id: "am0", hair: { id: "HR_swept", colour: "chestnut" }, outfit: { id: "O_tunic" }, accessories: [{ id: "AC_cape" }, { id: "AC_swordbelt" }] },
        { ...CHARS.K1, id: "am1", hair: { id: "HR_ponytail", colour: "auburn" }, outfit: { id: "O_tshirt" }, accessories: [{ id: "AC_backpack" }, { id: "AC_quiver" }] }] as CharacterDef[];
      return defs.map((def, i) => {
        const Bx = kitBody(def).B, z = i ? 0.5 : -0.5, stool: V3 = at(DINER, 0.1, 0, z), front: V3 = at(DINER, 0.55, 0, z), start: V3 = at(DINER, 3.8 + i, 0, z + 0.9);
        const delay = i * 0.4, t1 = delay + 2.4, t2 = t1 + 0.7, dd = Math.hypot(front[0] - start[0], front[2] - start[2]); let P: Pose;
        if (t < t1) P = locomote(Bx, linePath(start, front), (dd * Math.max(0, t - delay)) / (t1 - delay), { kind: i ? "run" : "walk", speed: dd / (t1 - delay) }, t, i);
        else if (t < t2) P = turnInPlace(Bx, front, yawTo(start, front), -Math.PI / 2, t, t1, 0.7, i);
        else { const k = Math.min(1, (t - t2) / 1.0); P = sit(Bx, [front[0] + (stool[0] - front[0]) * k, front[1], front[2]], -Math.PI / 2, 0.79, k, t, 1, 0); }
        return K(def.id, def, P, EXPR.happy, t);
      });
    } },
  // expansion batch 7 review: new body types + head shapes + expressions, slowly turning
  k_batch7: { shot: 3, frames: 120, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => ([["B09", "H06", "HR_flattop", "O_track_solid", "determined"], ["B15", "H10", "HR_balding", "O_cardigan_solid", "delighted"], ["B14", "H08", "HR_emo", "O_hoodie_solid", "sheepish"],
      ["B13", "H15", "HR_recedinglong", "O_robe_solid", "suspicious"], ["B11", "H07", "HR_pixie", "O_dress_solid", "lovestruck"], ["B12", "H12", "HR_buzz", "O_suit_solid_tie", "grin"]] as const).map(([b, h, hr, o, e], i) => {
      const def = { ...CHARS.K1, id: "b7_" + i, body: b, head: h, hair: { id: hr, colour: "chestnut" }, outfit: { id: o } } as CharacterDef;
      const p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad(-20 + 70 * t + i * 25), t, i + 1);
      return K(def.id, def, P, EXPR[e as ExprName], t);
    }) },
  // batch 8 review: premade cast walking through the gate set
  k_batch8: { shot: 3, frames: 150, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => (["sc_class_clown", "hi_pirate_captain", "jb_chef", "fa_wizard_apprentice", "sp_cowgirl", "nb_grandpa"] as const).map((id, i) => {
      const def = CHARS[id], z = 2.4 + Math.floor(i / 3) * 1.8, x0 = -2.2 + (i % 3) * 1.35;
      const P = locomote(kitBody(def).B, linePath(at(GATE, x0, 0, z), at(GATE, x0 + 1.6, 0, z)), 0.3 * t, { kind: "walk", speed: 0.3 }, t, i + 1);
      return K(def.id, def, P, EXPR[(def.expression ?? "happy") as ExprName], t);
    }) },
  // final polish review: continuous 360-degree turns (identity, earrings under long hair, eyepatch, brims, hood, hair L/R)
  // with the new exaggerated expressions cycling smoothly on every character
  k_polish_turn: polishTurn(["hi_pirate_captain", "hi_queen", "hi_admiral"], [["laugh", "shocked", "rage", "crying"], ["happy", "flustered", "scream", "laugh-cry"], ["stern", "gritted", "panic", "laugh"]]),
  k_polish_turn2: polishTurn(["fa_witch", "hood", "fa_robot_pilot"], [["evil-grin", "suspicious", "panic", "dizzy"], ["excited", "confused", "gloomy", "wink"], ["determined", "terrified", "exhausted", "happy"]]),
  // final polish review: expression changes up close (0.3 s blends), three characters facing the camera
  k_polish_faces: { shot: 3, frames: 300, cam: () => ({ pos: at(GATE, 0, 1.0, 10.0), look: at(GATE, 0, 0.85, 3.6), fov: 30 }),
    chars: (t) => (["hi_pirate_captain", "K1", "hi_queen"] as const).map((id, i) => {
      const def = CHARS[id], P = stand(kitBody(def).B, at(GATE, -0.5 + i * 0.5, 0, 3.6), rad([18, 0, -18][i]), t, i + 1);
      const seq: ExprName[][] = [["laugh", "shocked", "rage", "crying", "evil-grin"], ["happy", "scream", "laugh-cry", "panic", "dizzy"], ["neutral", "flustered", "suspicious", "gloomy", "wink"]];
      const keys = seq[i].flatMap((e, k) => [[k * 2, e], [k * 2 + 1.5, e]] as [number, ExprName][]);
      return K(def.id + "_f", def, P, faceAt(keys, t, 0.3), t);
    }) },
  // final corrections: the five walk postures on the same body (K1), side-on, then three-quarter (upright, proud, neutral, forward, slouch)
  k_corr_postures: { shot: 3, frames: 240, cam: (t) => ({ pos: at(GATE, -1.0 + 0.55 * t, 1.1, 14.8), look: at(GATE, -1.0 + 0.55 * t, 0.62, 3.0), fov: 40 }),
    chars: (t) => (["upright", "proud", "neutral", "forward", "slouch"] as WalkStyle[]).map((w, i) => {
      // single file, side-on, 1.05 m apart, the camera tracking along: the five postures read as silhouettes
      const def = { ...CHARS.K1, id: "post_" + w, walk: w } as CharacterDef, x0 = -3.1 + i * 1.05;
      const P = locomote(kitBody(def).B, linePath(at(GATE, x0, 0, 3.0), at(GATE, x0 + 8, 0, 3.0)), 0.55 * t, { kind: "walk", speed: 0.55, posture: w }, t, i + 1);
      return K(def.id, def, P, EXPR[(["neutral", "smug", "neutral", "determined", "bored"] as ExprName[])[i]], t);
    }) },
  // final corrections: premade cast walking with postures picked from personality / profession (kit/gait.ts walkStyleOf),
  // then an activity override: everyone hurries (forward) for the last 2.5 s
  k_corr_castwalk: { shot: 3, frames: 240, cam: (t) => { const d = t <= 5.5 ? 0.55 * t : 0.55 * 5.5 + 1.1 * (t - 5.5); return { pos: at(GATE, -0.2 + d, 1.4, 14.0), look: at(GATE, -0.2 + d, 0.7, 2.6), fov: 40 }; },
    chars: (t) => (["hi_queen", "hi_admiral", "jb_magician", "jb_courier", "od_sleepy_dad", "sc_new_kid"] as const).map((id, i) => {
      const def = CHARS[id] ?? CHARS.K1, z = 2.0 + Math.floor(i / 3) * 1.1, x0 = -2.4 + (i % 3) * 1.6 + Math.floor(i / 3) * 0.8, hurry = t > 5.5;
      const w = walkStyleOf(def, hurry ? "hurry" : undefined), sp = hurry ? 1.1 : 0.55, d = t <= 5.5 ? 0.55 * t : 0.55 * 5.5 + 1.1 * (t - 5.5);
      const P = locomote(kitBody(def).B, linePath(at(GATE, x0, 0, z), at(GATE, x0 + 6, 0, z)), d, { kind: "walk", speed: sp, posture: w }, t, i + 1);
      return K(def.id, def, P, EXPR[(def.expression ?? "neutral") as ExprName] ?? EXPR.neutral, t);
    }) },
  // final corrections: darker skin tones in a wide in-engine shot (idle + expression changes), P3 light
  k_corr_darkskin: { shot: 3, frames: 180, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => (["jb_magician", "proto_builder", "hi_soldier", "proto_doctor", "jb_ceo", "nb_cat_lady"] as const).map((id, i) => {
      const def = CHARS[id], p = at(GATE, -1.3 + (i % 3) * 1.3, 0, 2.6 + Math.floor(i / 3) * 1.6), P = stand(kitBody(def).B, p, rad([25, -15, 10, -25, 15, -10][i] + 18 * Math.sin(t * 0.6 + i)), t, i + 1);
      const seq: ExprName[] = (["neutral", "happy", "surprised", "smirk", "laugh", "sad"] as ExprName[]);
      return K(def.id, def, P, faceAt(seq.map((e, k) => [((k + i) % 6) * 1, e] as [number, ExprName]).sort((a, b) => a[0] - b[0]), t, 0.3), t);
    }) },
  // final polish review: floor-length gowns/robes, cloaks and premium costumes walking (and one run)
  k_polish_walk: { shot: 3, frames: 180, cam: () => ({ pos: at(GATE, 0, 1.3, 11.5), look: at(GATE, 0, 0.7, 3.6), fov: 40 }),
    chars: (t) => (["hi_queen", "hi_viking_jarl", "fa_wizard_apprentice", "hi_knight", "jb_magician", "od_bride"] as const).map((id, i) => {
      const def = CHARS[id], z = 2.4 + Math.floor(i / 3) * 1.8, x0 = -2.2 + (i % 3) * 1.35, run = i === 3;
      const P = locomote(kitBody(def).B, linePath(at(GATE, x0, 0, z), at(GATE, x0 + 3, 0, z)), (run ? 0.6 : 0.3) * t, { kind: run ? "run" : "walk", speed: run ? 0.6 : 0.3, posture: walkStyleOf(def) }, t, i + 1);
      return K(def.id, def, P, EXPR[(["happy", "laugh", "excited", "determined", "evil-grin", "laugh-cry"] as ExprName[])[i]], t);
    }) },
  k_lineup: { shot: 3, frames: 120, cam: (t) => ({ pos: at(GATE, -0.4 + 0.25 * t, 1.25, 9.2), look: at(GATE, 0, 0.78, 3.6), fov: 40 }),
    chars: (t) => ["wrong_jensen", "wrong_brother", "wrong_uncle", "wrong_headmaster", "proto_doctor", "proto_captain"].map((id, i) => {
      const p = at(GATE, -2.4 + i * 0.95, 0, 3.6 + (i % 2) * 0.3), P = stand(B(id), p, rad(i % 2 ? -18 : 18), t, CHARS[id].seed ?? 1);
      return K(id, CHARS[id], P, EXPR[(["happy", "neutral", "smirk", "stern", "happy", "smirk"] as ExprName[])[i]], t);
    }) },
  // walk across + run on a curve + turn round
  k_walk: { shot: 3, frames: 180, cam: () => ({ pos: at(GATE, 0, 1.35, 12.5), look: at(GATE, 0, 0.72, 4.2), fov: 40 }),
    chars: (t) => {
      const j = locomote(B("wrong_jensen"), linePath(at(GATE, -2.6, 0, 4.0), at(GATE, 3.4, 0, 4.0)), 1.05 * t, { kind: "walk", speed: 1.05 }, t, 1);
      const d = locomote(B("proto_detective"), linePath(at(GATE, 1.6, 0, 0.6), at(GATE, -0.8, 0, 7.6)), 1.0 * t, { kind: "walk", speed: 1.0 }, t, 2);
      const r = locomote(B("wrong_brother"), arcPath(at(GATE, 0.4, 0, 2.4), 2.4, Math.PI * 0.95, -1), 2.4 * t, { kind: "run", speed: 2.4 }, t, 3);
      return [K("jen", CHARS.wrong_jensen, j, EXPR.happy, t), K("det", CHARS.proto_detective, d, EXPR.determined, t), K("bro", CHARS.wrong_brother, r, EXPR.excited, t)];
    } },
  // turn on the spot (front -> back -> front) + jump
  k_turnjump: { shot: 3, frames: 150, cam: () => ({ pos: at(GATE, 0.2, 1.2, 8.4), look: at(GATE, 0, 0.75, 4.0), fov: 40 }),
    chars: (t) => {
      const p = at(GATE, -0.7, 0, 4.0), q = at(GATE, 0.8, 0, 4.0);
      const T = t < 2.5 ? turnInPlace(B("proto_teen"), p, 0, Math.PI, t, 0.3, 1.0, 19) : turnInPlace(B("proto_teen"), p, Math.PI, Math.PI * 2, t, 2.6, 1.0, 19);
      const Jp = jump(B("proto_kidgirl"), q, rad(-20), t, 1.0, 1.1, 0.4, 22);
      return [K("teen", CHARS.proto_teen, T, EXPR.thinking, t), K("kid", CHARS.proto_kidgirl, Jp, t > 1.3 && t < 2.2 ? EXPR.excited : EXPR.happy, t)];
    } },
  // conversation in the dorm room: look-at, talking, pointing, emotional reactions
  k_talk: { shot: 8, frames: 210, cam: (t) => ({ pos: at(ROOM, -0.45 + 0.04 * t, 1.3, 3.8), look: at(ROOM, -0.45, 0.95, -0.45), fov: 40 }),
    chars: (t) => {
      const pj = at(ROOM, -1.0, 0, -0.3), pr = at(ROOM, 0.1, 0, -0.55), cp = at(ROOM, -0.45, 1.3, 3.8);
      const Bj = B("wrong_jensen"), Br = B("wrong_headmaster");
      const Pj = stand(Bj, pj, cheat(pj, pr, cp, 0.5), t, 1), Pr = stand(Br, pr, cheat(pr, pj, cp, 0.45), t, 4);
      const lj = lookAt(Bj, Pj, add(pr, [0, 1.45, 0]), 0.55), lr = lookAt(Br, Pr, add(pj, [0, 1.0, 0]), 0.55);
      playClips(Bj, Pj, [{ g: G.explain(), t0: 0.4, t1: 2.2 }, { g: G.startle(), t0: 3.6, t1: 4.3, att: 0.12 }, { g: G.shrug(), t0: 5.4, t1: 6.6 }], t);
      playClips(Br, Pr, [{ g: G.crossArms(), t0: 0.2, t1: 2.6 }, { g: G.point(add(pj, [0, 1.0, 0]), 1), t0: 2.8, t1: 4.4, att: 0.2 }, { g: G.akimbo(), t0: 4.8, t1: 7 }], t);
      return [K("jen", CHARS.wrong_jensen, Pj, ex([[0, "happy"], [2.6, "worried"], [3.6, "shocked"], [4.6, "sad"], [5.4, "confused"]], t), t, { talk: talkAt(t, 0.5, 2.2, 1) + talkAt(t, 5.4, 6.5, 2), look: lj }),
        K("hm", CHARS.wrong_headmaster, Pr, ex([[0, "stern"], [2.8, "angry"], [4.8, "smirk"]], t), t, { talk: talkAt(t, 2.8, 4.4, 3), look: lr })];
    } },
  // object handling: carry a suitcase in, set it down, hand over a book; knock on a door
  k_object: { shot: 8, frames: 240, cam: () => ({ pos: at(ROOM, 0.6, 1.3, 3.8), look: at(ROOM, 0.6, 0.85, -0.3), fov: 42 }),
    chars: (t) => {
      const Bu = B("wrong_uncle"), Bg = B("proto_grandma");
      const a = at(ROOM, -0.8, 0, 0.6), b = at(ROOM, 0.1, 0, -0.3), pg = at(ROOM, 1.05, 0, -0.55), door = at(ROOM, 4.42, 1.25, -0.05);
      let Pu: Pose; const d = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (t < 1.6) { Pu = locomote(Bu, linePath(a, b), Math.min(d, (d * t) / 1.5), { kind: "walk", speed: d / 1.5 }, t, 3); applyOver(Pu, G.carry(1, 1)(Bu, Pu, 0, 0), 1); }
      else Pu = blendPose(locomote(Bu, linePath(a, b), d, { kind: "walk", speed: d / 1.5 }, 1.6, 3), stand(Bu, b, yawTo(b, pg) + rad(20), t, 3), Math.min(1, (t - 1.6) / 0.4));
      const Pg = stand(Bg, pg, yawTo(pg, b) + rad(25), t, 15);
      const mid: V3 = [(b[0] + pg[0]) / 2, b[1] + 0.85, (b[2] + pg[2]) / 2];
      const caseAt: V3 = add(b, [0.32, 0.2, 0.1]);
      if (t >= 1.6 && t < 2.6) playClips(Bu, Pu, [{ g: G.reach(caseAt, 1), t0: 1.6, t1: 2.4, att: 0.3 }], t);
      playClips(Bg, Pg, [{ g: G.reach(mid, 1), t0: 3.0, t1: 4.6, att: 0.6 }], t);
      if (t >= 3.4) playClips(Bu, Pu, [{ g: G.reach(add(mid, [-0.04, 0.02, 0]), 1), t0: 3.4, t1: 4.6, att: 0.6 }, { g: G.holdTwo(0.55, 0.55), t0: 4.6, t1: 9, att: 0.4 }], t);
      lookAt(Bu, Pu, t < 3 ? add(pg, [0, 1.3, 0]) : mid, 0.6); lookAt(Bg, Pg, t < 3 ? add(b, [0, 1.4, 0]) : mid, 0.6);
      const book = t < 4.0, props = (has: boolean) => (has ? [prop("book", 1)] : []);
      void door;
      return [K("uncle", CHARS.wrong_uncle, Pu, ex([[0, "neutral"], [3.4, "surprised"], [4.4, "happy"]], t), t, { props: [...(t < 2.2 ? [prop("suitcase", 1)] : []), ...props(!book)] }),
        K("gm", CHARS.proto_grandma, Pg, ex([[0, "happy"], [4.4, "relieved"]], t), t, { props: props(book), talk: talkAt(t, 0.6, 2.4, 5) })];
    } },
  // knock on the door then wave
  k_door: { shot: 8, frames: 180, cam: () => ({ pos: at(ROOM, 1.4, 1.35, 3.0), look: at(ROOM, 3.6, 1.0, -0.1), fov: 42 }),
    chars: (t) => {
      const Bd = B("proto_detective"), a = at(ROOM, 1.6, 0, 1.2), b = at(ROOM, 3.85, 0, 0.0), door = at(ROOM, 4.42, 1.3, -0.05), cam = at(ROOM, 1.4, 1.35, 3.0);
      const d = Math.hypot(b[0] - a[0], b[2] - a[2]); let P: Pose;
      if (t < 2.0) P = locomote(Bd, linePath(a, b), Math.min(d, (d * t) / 1.9), { kind: "walk", speed: d / 1.9 }, t, 13);
      else if (t < 4.0) P = blendPose(locomote(Bd, linePath(a, b), d, { kind: "walk", speed: d / 1.9 }, 2.0, 13), stand(Bd, b, yawTo(b, door), t, 13), Math.min(1, (t - 2) / 0.4));
      else P = turnInPlace(Bd, b, yawTo(b, door), yawTo(b, cam), t, 4.0, 0.8, 13);
      const knock = (B2: typeof Bd, P2: Pose, _u: number, tl: number) => G.reach(add(door, [-0.06 - 0.07 * Math.max(0, Math.sin(tl * Math.PI * 6)) ** 2, 0.1, 0]), 1)(B2, P2, 1, tl);
      playClips(Bd, P, [{ g: knock, t0: 2.3, t1: 3.8, att: 0.3 }, { g: G.wave(1), t0: 4.9, t1: 6 }], t);
      if (t > 2) lookAt(Bd, P, t < 4.2 ? door : cam);
      return [K("det", CHARS.proto_detective, P, ex([[0, "neutral"], [2.3, "determined"], [4.6, "happy"]], t), t, { talk: talkAt(t, 4.9, 5.8, 7) })];
    } },
  // sitting at the diner counter
  k_sit: { shot: 13, frames: 180, cam: () => ({ pos: at(DINER, -2.3, 1.75, 1.5), look: at(DINER, 0.1, 0.95, 0.0), fov: 44 }),
    chars: (t) => {
      const out: CharPlace[] = [];
      (["proto_inventor", "wrong_mom"] as const).forEach((id, i) => {
        const Bx = B(id), z = i ? 0.5 : -0.5, stool: V3 = at(DINER, 0.1, 0, z), front: V3 = at(DINER, 0.55, 0, z), start: V3 = at(DINER, 3.8 + i, 0, z + 0.9);
        const delay = i * 0.4, t1 = delay + 2.4, t2 = t1 + 0.7, dd = Math.hypot(front[0] - start[0], front[2] - start[2]); let P: Pose;
        if (t < t1) P = locomote(Bx, linePath(start, front), (dd * Math.max(0, t - delay)) / (t1 - delay), { kind: "walk", speed: dd / (t1 - delay) }, t, i);
        else if (t < t2) P = turnInPlace(Bx, front, yawTo(start, front), -Math.PI / 2, t, t1, 0.7, i);
        else { const k = Math.min(1, (t - t2) / 1.0); P = sit(Bx, [front[0] + (stool[0] - front[0]) * k, front[1], front[2]], -Math.PI / 2, 0.79, k, t, 1, 0); }
        out.push(K(id, CHARS[id], P, ex([[0, "neutral"], [t2 + 1, "happy"]], t), t, { talk: i ? talkAt(t, t2 + 1.2, t2 + 2.4, 5) : 0 }));
      });
      return out;
    } },
  // push-ups (reusable primitive) with a kit character
  k_pushup: { shot: 10, frames: 120, cam: () => ({ pos: at(ROOM, 0.65, 0.6, 3.4), look: at(ROOM, 0.65, 0.3, -0.45), fov: 40 }),
    chars: (t) => { const k = 0.5 - 0.5 * Math.cos(2 * Math.PI * 1.15 * t), P = pushup(B("proto_soldier"), at(ROOM, 1.0, 0, -0.45), Math.PI / 2, k, t, 1, -rad(30));
      return [K("sold", CHARS.proto_soldier, P, { ...faceAt([[0, k > 0.6 ? "pained" : "determined"]], t), sweat: 0.4 + 0.5 * k }, t)]; } },
};
void arcPath; void sit; void DINER;
