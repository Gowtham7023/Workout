// Shared contracts of the StoryVerse environment system (Phase 11). Every development agent builds against these
// types; the registry, validators, location assembler and the future Environment Agent read the same metadata.
import type * as THREE from "three";

export type V3 = [number, number, number];

export const CATEGORIES = [
  "terrain", "building", "interior", "tree", "vegetation", "road", "water", "landscape",
  "furniture", "vehicle", "prop", "material", "sky", "weather", "location",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** mandatory final minimums (Phase 11 brief, section 6) and the prototype minimums (section 15) */
export const MINIMUMS: Record<Category, number> = {
  terrain: 30, building: 150, interior: 75, tree: 60, vegetation: 100, road: 40, water: 30, landscape: 50,
  furniture: 250, vehicle: 75, prop: 500, material: 150, sky: 30, weather: 20, location: 100,
};
export const PROTOTYPE_MINIMUMS: Record<Category, number> = {
  terrain: 6, building: 10, interior: 6, tree: 12, vegetation: 15, road: 5, water: 5, landscape: 6,
  furniture: 20, vehicle: 8, prop: 30, material: 20, sky: 6, weather: 5, location: 8,
};

export type Period = "ancient" | "medieval" | "renaissance" | "victorian" | "industrial" | "early20c" | "midcentury" | "modern" | "futuristic" | "timeless";
export type Season = "spring" | "summer" | "autumn" | "winter";
export type Setting = "rural" | "urban" | "suburban" | "wild" | "coastal" | "mountain" | "desert" | "arctic" | "interior" | "school" | "industrial" | "military" | "palace" | "any";

/** interaction anchor in the asset's LOCAL frame (metres, +y up, asset faces +z unless noted) */
export type AnchorKind = "sit" | "lie" | "stand" | "lean" | "grip" | "place" | "door" | "open" | "climb" | "enter" | "use" | "look" | "spawn" | "cam";
export type Anchor = {
  id: string; kind: AnchorKind; pos: V3;
  /** facing direction of the character using the anchor (sit: direction the seated character faces) */
  dir?: V3;
  /** e.g. seat height, door swing ("in"|"out"), hinge side, step height, surface size */
  data?: Record<string, number | string>;
};

export type Source = "original" | { name: string; url: string; license: string; author?: string };

/** metadata shared by every registry entry */
export type Meta = {
  id: string;                 // unique, stable, kebab/snake case (e.g. "bld_victorian_terrace_01")
  category: Category;
  name: string;
  tags: string[];
  periods?: Period[];
  regions?: string[];         // free text but consistent: "north_america", "western_europe", "east_asia", "mediterranean", "global"...
  settings?: Setting[];
  seasons?: Season[];
  /** nominal size in metres [width x, height y, depth z]; validated against the built bounding box (mesh entries) */
  size?: V3;
  materials?: string[];       // material ids it uses (validated)
  deps?: string[];            // other registry ids it uses (validated)
  anchors?: Anchor[];
  source: Source;
  prototype?: boolean;        // part of the Phase 11D prototype set
  /** true if the asset is meant to sit above the ground (lamp on a wall, hanging sign, cloud): skips the floating check */
  floats?: boolean;
  notes?: string;
};

export type BuildCtx = {
  seed: number;
  season?: Season;
  /** level of detail: 0 = hero (close-ups), 1 = mid (default), 2 = far (background, fewer triangles) */
  lod?: 0 | 1 | 2;
  /** optional parameter overrides an asset understands (colour, material id, dimensions...) */
  params?: Record<string, unknown>;
};

/** a mesh asset: buildings, trees, furniture, props, vehicles, terrain/landscape pieces, roads, water bodies, interiors */
export type MeshEntry = Meta & { kind: "mesh"; build: (ctx: BuildCtx) => THREE.Object3D };
/** a material: `make()` returns a cached THREE material (stylised two-tone, P3-compatible) */
export type MaterialEntry = Meta & { kind: "material"; family: string; tile: number; make: () => THREE.Material };
/** a data preset (sky, weather) */
export type PresetEntry<T = unknown> = Meta & { kind: "preset"; data: T };
/** a complete location configuration (see assembly/location.ts) */
export type LocationEntry = Meta & { kind: "location"; config: import("../assembly/schema").LocationConfig };

export type Entry = MeshEntry | MaterialEntry | PresetEntry | LocationEntry;
