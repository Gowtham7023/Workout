// Material library (Phase 11 prototype set + foundation). Every material is ORIGINAL (procedurally painted here), uses
// metre-based UVs (tile = metres covered by one texture repeat) and goes through shade.ts twoTone, so it lights exactly
// like the P3_premium world materials (two-tone sun/shade bands, PCSS shadows, AO, ink).
import * as THREE from "three";
import { register } from "../core/registry";
import type { MaterialEntry } from "../core/types";
import { HEADLESS, paintTex, Painter } from "../core/tex";
import { twoTone } from "../../videos/school/shade";
import { seedOf } from "../core/rand";
import * as Pn from "./painters";

type MatOpts = { size?: number; normalK?: number; spec?: string; shininess?: number; side?: THREE.Side; vertexColors?: boolean; flat?: string; transparent?: number; emissive?: string; normalScale?: number };
const made = new Map<string, THREE.Material>();
/** cached material factory; `flat` is the headless / far-LOD colour */
const factory = (id: string, tile: number, painter: Painter, o: MatOpts) => () => {
  let m = made.get(id);
  if (m) return m;
  if (HEADLESS()) m = new THREE.MeshLambertMaterial({ color: o.flat ?? "#999999" });
  else {
    const t = paintTex(id, o.size ?? 512, tile, painter, seedOf(id), o.normalK ?? 2.5);
    const common = { map: t.map, normalMap: t.normal ?? undefined, normalScale: new THREE.Vector2(o.normalScale ?? 0.9, o.normalScale ?? 0.9), side: o.side ?? THREE.FrontSide, vertexColors: !!o.vertexColors };
    const base = o.spec ? new THREE.MeshPhongMaterial({ ...common, specular: new THREE.Color(o.spec), shininess: o.shininess ?? 40 }) : new THREE.MeshLambertMaterial(common);
    if (o.transparent !== undefined) { base.transparent = true; base.opacity = o.transparent; base.depthWrite = false; }
    if (o.emissive) (base as THREE.MeshLambertMaterial).emissive = new THREE.Color(o.emissive);
    m = twoTone(base as THREE.MeshLambertMaterial);
  }
  m.name = id; made.set(id, m);
  return m;
};
/** material by id (creates on first use) */
export const mat = (id: string) => (MATS.get(id) ?? (() => { throw new Error(`env material "${id}" not registered`); })()).make();
const MATS = new Map<string, MaterialEntry>();

const def = (id: string, name: string, family: string, tags: string[], tile: number, painter: Painter, o: MatOpts = {}, extra: Partial<MaterialEntry> = {}) => {
  const e: MaterialEntry = { kind: "material", id, category: "material", name, family, tags: [family, ...tags], tile, source: "original", prototype: true, make: factory(id, tile, painter, o), ...extra };
  MATS.set(id, e); register(e); return e;
};

// ---- wood (6) ----
def("mat_wood_oak_planks", "Oak planks (warm, natural)", "wood", ["floor", "deck", "interior", "exterior"], 2.0,
  Pn.wood({ base: "#b07a46", dark: "#5a3a22", plankW: 0.16, tile: 2 }), { size: 1024, flat: "#a8743f" });
def("mat_wood_pine_boards", "Pine boards (pale, knotty)", "wood", ["wall", "floor", "rural"], 2.0,
  Pn.wood({ base: "#d7b07a", dark: "#7a5636", plankW: 0.2, tile: 2, knots: 1.4 }), { size: 1024, flat: "#d0a871" });
def("mat_wood_walnut", "Dark walnut (furniture)", "wood", ["furniture", "interior", "polished"], 1.0,
  Pn.wood({ base: "#6a4228", dark: "#2e1c10", plankW: 0.25, tile: 1, grain: 1.6, knots: 0.2 }), { size: 512, spec: "#3a2a20", shininess: 30, flat: "#66402a" });
def("mat_wood_painted_white", "Painted clapboard (white, slightly peeling)", "wood", ["siding", "exterior", "painted"], 2.0,
  Pn.wood({ base: "#c9a57a", dark: "#6a5a4a", plankW: 0.17, tile: 2, painted: "#f1ece0", peel: 0.05 }), { size: 1024, flat: "#ece6d8" });
def("mat_wood_weathered", "Weathered grey timber (fences, docks)", "wood", ["exterior", "old", "rural", "dock"], 2.0,
  Pn.wood({ base: "#9c968a", dark: "#4a4540", plankW: 0.14, tile: 2, grain: 1.8, weathered: true }), { size: 1024, flat: "#948e82" });
def("mat_wood_red_barn", "Barn red boards", "wood", ["siding", "exterior", "rural", "painted"], 2.0,
  Pn.wood({ base: "#8a5a3a", dark: "#3a2018", plankW: 0.22, tile: 2, painted: "#8e3a30", peel: 0.03, vertical: true }), { size: 1024, flat: "#93342a" });

// ---- masonry (8) ----
def("mat_brick_red", "Red brick, running bond", "brick", ["wall", "exterior", "urban", "victorian"], 2.0,
  Pn.brick({ cols: ["#a54a32", "#b3573a", "#94402c", "#b9654a"], mortar: "#cbbfae", bw: 0.215, bh: 0.075, soot: 0.3 }), { size: 1024, flat: "#a24c34" });
def("mat_brick_yellow_flemish", "London stock brick, Flemish bond", "brick", ["wall", "exterior", "urban", "victorian", "industrial"], 2.0,
  Pn.brick({ cols: ["#c9a46a", "#b8925a", "#d6b27a", "#a88252"], mortar: "#d9d0c0", bw: 0.215, bh: 0.075, bond: "flemish", soot: 0.6, burnt: 0.12 }), { size: 1024, flat: "#c19c63" });
def("mat_brick_painted_white", "Painted brick (white)", "brick", ["wall", "exterior", "interior", "modern"], 2.0,
  Pn.brick({ cols: ["#f0ece4", "#e8e2d8"], mortar: "#d8d2c8", bw: 0.215, bh: 0.075, burnt: 0 }), { size: 1024, flat: "#ebe6dc" });
def("mat_stone_ashlar", "Ashlar sandstone blocks", "stone", ["wall", "exterior", "palace", "medieval", "renaissance"], 3.0,
  Pn.stone({ cols: ["#d8c8a6", "#cdbb96", "#e0d2b2", "#c4b08a"], mortar: "#b2a382", kind: "ashlar", size: 0.6 }), { size: 1024, flat: "#d2c29f" });
def("mat_stone_rubble", "Fieldstone rubble wall", "stone", ["wall", "exterior", "rural", "medieval", "castle"], 3.0,
  Pn.stone({ cols: ["#9a958a", "#8a8378", "#aaa496", "#7d786e", "#a69a86"], mortar: "#bdb3a0", kind: "rubble", size: 0.32, moss: 0.12 }), { size: 1024, flat: "#958f84" });
def("mat_stone_cobble", "Cobblestones", "stone", ["ground", "road", "street", "medieval", "victorian"], 2.0,
  Pn.stone({ cols: ["#8a857c", "#7d786f", "#948e83", "#78736b"], mortar: "#6c675d", kind: "cobble", size: 0.14, joint: 0.02 }), { size: 1024, flat: "#85827b" });
def("mat_stone_flagstone", "Flagstone paving", "stone", ["ground", "path", "garden", "plaza"], 3.0,
  Pn.stone({ cols: ["#b8b0a0", "#a8a090", "#c4bcaa", "#9c9484"], mortar: "#6e6a5e", kind: "flag", size: 0.7, moss: 0.08 }), { size: 1024, flat: "#aea696" });
def("mat_marble_white", "White marble", "stone", ["floor", "palace", "interior", "polished", "ancient"], 2.0,
  Pn.marble(), { size: 1024, spec: "#ffffff", shininess: 60, normalK: 0.5, flat: "#ebe7de" });

// ---- plaster / concrete / asphalt (6) ----
def("mat_plaster_cream", "Cream plaster (interior)", "plaster", ["wall", "interior"], 3.0, Pn.plaster({ base: "#efe3c4", stain: 0.3, cracks: 0.1 }), { size: 512, normalK: 1.5, flat: "#ece0c0" });
def("mat_stucco_ochre", "Ochre stucco, weathered (exterior)", "plaster", ["wall", "exterior", "mediterranean"], 3.0, Pn.plaster({ base: "#cfa874", stain: 0.8, cracks: 0.5, streaks: 1 }), { size: 1024, flat: "#d4a45e" });
def("mat_plaster_white_lime", "Whitewashed lime plaster", "plaster", ["wall", "exterior", "interior", "rural", "ancient"], 3.0, Pn.plaster({ base: "#f3efe6", stain: 0.6, cracks: 0.4, trowel: 1.6, streaks: 0.6 }), { size: 1024, flat: "#efebe2" });
def("mat_concrete_cast", "Cast concrete with form panels", "concrete", ["wall", "modern", "industrial", "urban"], 3.0, Pn.concrete({ base: "#a9a7a0", panel: [1.2, 0.6], ties: true, stains: 0.8 }), { size: 1024, flat: "#a5a39c" });
def("mat_concrete_pavement", "Concrete pavement slabs", "concrete", ["ground", "sidewalk", "urban", "modern"], 3.0, Pn.concrete({ base: "#b9b6ad", panel: [1.5, 1.5], stains: 0.4 }), { size: 1024, flat: "#b5b2a9" });
def("mat_asphalt", "Asphalt road surface", "asphalt", ["ground", "road", "urban", "modern"], 4.0, Pn.asphalt("#64656b"), { size: 1024, flat: "#4b4c53" });

// ---- metal / glass (6) ----
def("mat_metal_painted_green", "Painted steel, chipped (green)", "metal", ["industrial", "vehicle", "railing"], 1.0, Pn.metal({ base: "#3f6a52", kind: "painted", chips: 0.25, rust: 0.1 }), { spec: "#8a9a90", shininess: 35, flat: "#41694f" });
def("mat_metal_corrugated", "Corrugated galvanised sheet", "metal", ["roof", "wall", "industrial", "rural", "shed"], 1.0, Pn.metal({ base: "#a9b0b4", kind: "corrugated", rust: 0.2 }), { spec: "#c8d0d6", shininess: 30, normalK: 4, flat: "#a3aaae" });
def("mat_metal_rust", "Rusted iron", "metal", ["industrial", "old", "machinery"], 1.0, Pn.metal({ base: "#7a4a2e", kind: "rust" }), { normalK: 2, flat: "#7f4022" });
def("mat_metal_brushed", "Brushed steel", "metal", ["modern", "kitchen", "lab", "appliance"], 1.0, Pn.metal({ base: "#b8bcc2", kind: "brushed" }), { spec: "#ffffff", shininess: 70, normalK: 0.3, flat: "#b4b8be" });
def("mat_metal_standing_seam", "Standing-seam metal roof (slate blue)", "metal", ["roof", "modern", "rural"], 2.0, Pn.metal({ base: "#55677a", kind: "seam", chips: 0.05 }), { spec: "#9aa6b4", shininess: 30, normalK: 3, flat: "#566879" });
def("mat_metal_brass", "Brass (fixtures)", "metal", ["fixture", "palace", "victorian", "polished"], 0.5, Pn.metal({ base: "#b8913f", kind: "painted", chips: 0 }), { spec: "#ffe6a0", shininess: 60, normalK: 0.4, flat: "#c39a4c" });
def("mat_glass_clear", "Window glass (sky reflection)", "glass", ["window", "modern", "exterior"], 2.0, Pn.glass(), { spec: "#ffffff", shininess: 90, normalK: 0, flat: "#a2c4dc" });
def("mat_glass_frosted", "Frosted glass", "glass", ["window", "bathroom", "interior"], 1.0, Pn.glass("#cfdde4", 0.7), { spec: "#ffffff", shininess: 40, normalK: 0, flat: "#d4e0e6" });

// ---- textiles / leather / paper (6) ----
def("mat_fabric_canvas", "Canvas (tents, awnings, sacks)", "fabric", ["tent", "awning", "military"], 1.0, Pn.fabric({ base: "#c9b98e", kind: "canvas" }), { flat: "#c5b58a" });
def("mat_fabric_red_plaid", "Red plaid (blankets, upholstery)", "fabric", ["bedding", "upholstery", "rural"], 1.0, Pn.fabric({ base: "#9a4a40", kind: "plaid", alt: "#4a4a5e" }), { flat: "#9c3a33" });
def("mat_fabric_blue_cotton", "Blue cotton (bedding, curtains)", "fabric", ["bedding", "curtain"], 1.0, Pn.fabric({ base: "#5d7fb4", kind: "weave" }), { flat: "#5b7db0" });
def("mat_fabric_green_velvet", "Green velvet (palace, theatre)", "fabric", ["upholstery", "curtain", "palace"], 1.0, Pn.fabric({ base: "#2f5d43", kind: "velvet" }), { spec: "#406a50", shininess: 8, flat: "#305c42" });
def("mat_carpet_burgundy", "Burgundy carpet", "fabric", ["floor", "carpet", "interior", "office", "palace"], 2.0, Pn.fabric({ base: "#7a2a34", kind: "carpet" }), { size: 512, normalK: 1.2, flat: "#782a33" });
def("mat_leather_brown", "Brown leather", "leather", ["upholstery", "furniture", "travel"], 0.5, Pn.leather(), { spec: "#6a4a3a", shininess: 25, flat: "#764a2e" });
def("mat_paper_old", "Old paper", "paper", ["paper", "book", "poster"], 0.5, Pn.paper(), { normalK: 0.5, flat: "#efe6d0" });
def("mat_paper_ruled", "Ruled notebook paper", "paper", ["paper", "school"], 0.3, Pn.paper("#f6f3ea", true), { normalK: 0.3, flat: "#f3f0e6" });

// ---- ground (12) ----
def("mat_grass_meadow", "Meadow grass", "grass", ["ground", "terrain", "summer"], 3.0, Pn.ground({ kind: "grass" }), { size: 1024, flat: "#6aa03e" });
def("mat_grass_lawn", "Mown lawn (school, park)", "grass", ["ground", "terrain", "park", "school"], 3.0, Pn.ground({ kind: "grass", base: "#5f9a38" }), { size: 1024, flat: "#5f9a38" });
def("mat_grass_dry", "Dry summer grass", "grass", ["ground", "terrain", "savanna", "autumn"], 3.0, Pn.ground({ kind: "dry_grass" }), { size: 1024, flat: "#b9a45c" });
def("mat_moss", "Moss", "grass", ["ground", "forest", "rock"], 2.0, Pn.ground({ kind: "moss" }), { size: 512, flat: "#5d7d34" });
def("mat_soil", "Garden soil", "soil", ["ground", "terrain", "farm"], 3.0, Pn.ground({ kind: "soil", base: "#9c7c58" }), { size: 1024, flat: "#8a6a48" });
def("mat_farmland_rows", "Ploughed farmland rows", "soil", ["ground", "terrain", "farm"], 4.0, Pn.ground({ kind: "farmland", base: "#8a6a48" }), { size: 1024, flat: "#7a5a3a" });
def("mat_mud", "Mud", "soil", ["ground", "terrain", "wet", "swamp"], 3.0, Pn.ground({ kind: "mud", base: "#6e5a44" }), { size: 1024, spec: "#556066", shininess: 20, flat: "#5e4a36" });
def("mat_forest_floor", "Forest floor (leaf litter)", "soil", ["ground", "terrain", "forest", "autumn"], 3.0, Pn.ground({ kind: "forest", base: "#6e5a3e" }), { size: 1024, flat: "#5c4a32" });
def("mat_gravel", "Gravel", "soil", ["ground", "path", "road"], 2.0, Pn.ground({ kind: "gravel" }), { size: 1024, flat: "#9a958a" });
def("mat_sand", "Beach sand", "sand", ["ground", "terrain", "beach", "desert"], 3.0, Pn.ground({ kind: "sand" }), { size: 1024, flat: "#e2c896" });
def("mat_sand_desert", "Desert sand (red-orange)", "sand", ["ground", "terrain", "desert"], 4.0, Pn.ground({ kind: "sand", base: "#cfa078" }), { size: 1024, flat: "#d99a5e" });
def("mat_snow", "Snow", "snow", ["ground", "terrain", "winter"], 4.0, Pn.ground({ kind: "snow" }), { size: 1024, flat: "#eef3fa" });
def("mat_rock_granite", "Grey rock (cliffs, boulders)", "rock", ["ground", "terrain", "mountain", "cliff"], 4.0, Pn.ground({ kind: "rock" }), { size: 1024, normalK: 3.5, flat: "#8e8c86" });
def("mat_rock_red", "Red sandstone rock", "rock", ["terrain", "desert", "canyon", "cliff"], 4.0, Pn.ground({ kind: "rock", base: "#b06a44" }), { size: 1024, normalK: 3.5, flat: "#ae6a46" });

// ---- roofing (5) ----
def("mat_roof_clay", "Clay barrel tiles", "roof", ["roof", "mediterranean", "rural"], 2.0, Pn.roof({ kind: "clay", base: "#b8583a", alt: "#c97a4a", course: 0.22, width: 0.2 }), { size: 1024, flat: "#b25a3c" });
def("mat_roof_slate", "Slate", "roof", ["roof", "victorian", "school", "western_europe"], 2.0, Pn.roof({ kind: "slate", base: "#4e5664", alt: "#5d6070", course: 0.18, width: 0.3 }), { size: 1024, flat: "#4f5765" });
def("mat_roof_shingle", "Asphalt shingles (brown)", "roof", ["roof", "suburban", "modern", "north_america"], 2.0, Pn.roof({ kind: "shingle", base: "#6a4a3e", alt: "#5a4038", course: 0.14, width: 0.33 }), { size: 1024, flat: "#664a3e" });
def("mat_roof_thatch", "Thatch", "roof", ["roof", "medieval", "rural", "village"], 2.0, Pn.roof({ kind: "thatch", base: "#c2a05a", course: 0.35, width: 1 }), { size: 1024, normalK: 3, flat: "#bd9c58" });
def("mat_roof_wood_shake", "Cedar shakes", "roof", ["roof", "rural", "cabin", "north_america"], 2.0, Pn.roof({ kind: "wood_shake", base: "#8a6040", alt: "#6e4a32", course: 0.2, width: 0.18 }), { size: 1024, flat: "#86603f" });

// ---- floors / walls interior (6) ----
def("mat_tile_checker", "Black & white checker tiles (diner)", "tile", ["floor", "diner", "midcentury"], 1.2, Pn.tiles({ a: "#f2efe6", b: "#26252b", grout: "#9a968c", size: 0.3, kind: "checker", gloss: true }), { spec: "#ffffff", shininess: 60, flat: "#8c8a86" });
def("mat_tile_subway", "White subway tiles", "tile", ["wall", "bathroom", "kitchen"], 1.2, Pn.tiles({ a: "#eef0ec", grout: "#b6b8b2", size: 0.15, kind: "subway", gloss: true }), { spec: "#ffffff", shininess: 70, flat: "#e8eae6" });
def("mat_tile_terracotta", "Terracotta floor tiles", "tile", ["floor", "kitchen", "mediterranean", "rural"], 1.5, Pn.tiles({ a: "#b5653e", grout: "#d2c2a6", size: 0.3, kind: "square" }), { flat: "#b0643f" });
def("mat_tile_hex_bath", "Hex mosaic (bathroom)", "tile", ["floor", "bathroom", "victorian"], 1.0, Pn.tiles({ a: "#e9ebe6", b: "#5b8a86", grout: "#a9aca6", size: 0.08, kind: "hex", gloss: true }), { spec: "#ffffff", shininess: 60, flat: "#d6dad4" });
def("mat_parquet_herringbone", "Herringbone parquet", "wood", ["floor", "palace", "interior", "office"], 1.5, Pn.tiles({ a: "#a8703c", b: "#94602f", grout: "#4a2e18", size: 0.36, kind: "herring" }), { spec: "#5a3a20", shininess: 35, flat: "#9e6a37" });
def("mat_linoleum_school", "School linoleum (speckled)", "tile", ["floor", "school", "hospital", "midcentury"], 1.2, Pn.tiles({ a: "#c9c3a8", b: "#b8b294", grout: "#8f8a76", size: 0.3, kind: "checker" }), { spec: "#ffffff", shininess: 30, flat: "#c2bca2" });

// ---- natural (bark) (3) ----
def("mat_bark_oak", "Oak bark", "bark", ["tree"], 1.2, Pn.bark("#5a4632"), { normalK: 3, flat: "#58442f" });
def("mat_bark_birch", "Birch bark", "bark", ["tree"], 1.2, Pn.bark("#e8e4da", "birch"), { normalK: 1.5, flat: "#e4e0d6" });
def("mat_bark_pine", "Pine bark (plated)", "bark", ["tree"], 1.2, Pn.bark("#6a4630", "pine"), { normalK: 3, flat: "#6a4630" });

export const MATERIAL_IDS = () => [...MATS.keys()];

// ---------------- colour materials (paint, plastic, enamel, foliage...) ----------------
// For parts whose colour is a design choice (trim, shutters, furniture paint, car bodies, leaves). Never a flat
// untextured colour: each finish has a subtle painted texture so surfaces never read as plastic CG.
export type Finish = "paint" | "matte" | "plastic" | "enamel" | "metal" | "fabric" | "leaf" | "glass" | "emissive" | "rubber" | "ceramic";
const FIN: Record<Finish, { painter: (c: string) => Painter; spec?: string; shininess?: number; normalK?: number; tile: number }> = {
  paint: { painter: (c) => Pn.plaster({ base: c, stain: 0.15, cracks: 0, trowel: 0.5 }), tile: 1.5, normalK: 0.8 },
  matte: { painter: (c) => Pn.plaster({ base: c, stain: 0.05, cracks: 0, trowel: 0.3 }), tile: 1.5, normalK: 0.4 },
  plastic: { painter: (c) => Pn.plaster({ base: c, stain: 0, cracks: 0, trowel: 0.2 }), spec: "#ffffff", shininess: 50, tile: 1, normalK: 0.2 },
  enamel: { painter: (c) => Pn.metal({ base: c, kind: "painted", chips: 0.15 }), spec: "#ffffff", shininess: 70, tile: 1, normalK: 0.6 },
  metal: { painter: (c) => Pn.metal({ base: c, kind: "brushed" }), spec: "#ffffff", shininess: 60, tile: 0.6, normalK: 0.3 },
  fabric: { painter: (c) => Pn.fabric({ base: c, kind: "weave" }), tile: 0.6, normalK: 1.5 },
  leaf: { painter: (c) => Pn.plaster({ base: c, stain: 0.3, cracks: 0, trowel: 1.2 }), tile: 2, normalK: 0.6 },
  glass: { painter: (c) => Pn.glass(c), spec: "#ffffff", shininess: 90, tile: 1.5, normalK: 0 },
  emissive: { painter: (c) => Pn.plaster({ base: c, stain: 0, cracks: 0, trowel: 0.2 }), tile: 1, normalK: 0 },
  rubber: { painter: (c) => Pn.leather(c), tile: 0.4, normalK: 1 },
  ceramic: { painter: (c) => Pn.plaster({ base: c, stain: 0.05, cracks: 0, trowel: 0.2 }), spec: "#ffffff", shininess: 80, tile: 1, normalK: 0.2 },
};
/** cached colour material in a finish; opts.vertexColors multiplies by vertex colours (baked AO, foliage tint) */
export const colorMat = (hex: string, finish: Finish = "paint", opts: { vertexColors?: boolean; side?: THREE.Side; emissiveK?: number } = {}) => {
  const id = `col_${finish}_${hex.replace("#", "")}${opts.vertexColors ? "_vc" : ""}${opts.side === THREE.DoubleSide ? "_ds" : ""}${opts.emissiveK ? "_e" + opts.emissiveK : ""}`;
  let m = made.get(id);
  if (m) return m;
  const F = FIN[finish];
  m = factory(id, F.tile, F.painter(hex), { spec: F.spec, shininess: F.shininess, normalK: F.normalK, vertexColors: opts.vertexColors, side: opts.side, flat: hex,
    emissive: finish === "emissive" ? new THREE.Color(hex).multiplyScalar(opts.emissiveK ?? 1.2).getStyle() : undefined, size: 256 })();
  return m;
};
