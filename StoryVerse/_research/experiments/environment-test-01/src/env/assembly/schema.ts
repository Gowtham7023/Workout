// Location configuration schema (Phase 11 section 13). A location is DATA: it references registry assets by id and is
// assembled deterministically from its seed, so every shot of a story sees the same place (continuity).
import type { V3, Period, Setting } from "../core/types";

export type Area =
  | { kind: "rect"; x0: number; z0: number; x1: number; z1: number }
  | { kind: "circle"; x: number; z: number; r: number }
  | { kind: "poly"; pts: [number, number][] };

export type Placement = {
  asset: string;               // registry mesh id
  pos: V3;                     // world position; y is ADDED to the terrain height unless `absY`
  yaw?: number;                // degrees
  scale?: number;
  seed?: number;
  params?: Record<string, unknown>;
  absY?: boolean;
  /** take the base height from the terrain at this other point (e.g. a bridge resting on its bank landing) */
  yFrom?: [number, number];
  /** no collision footprint (rugs, puddles, flat decals) */
  noCollide?: boolean;
  tag?: string;                // label for interaction tests ("main_door", "chair_1")
};
export type Scatter = {
  assets: string[];            // variants picked per instance (seeded)
  area: Area;
  minDist: number;             // Poisson-disc spacing (m)
  density?: number;            // 0..1 acceptance after spacing (thinning)
  scale?: [number, number];
  yawJitter?: boolean;
  avoid?: Area[];              // keep-out zones (paths, building pads)
  avoidPlaced?: number;        // keep this clearance (m) from placed footprints
  maxSlope?: number;           // degrees
  mask?: { noise: number; threshold: number; seed?: number }; // clumping: fbm(x/noise) > threshold
  instanced?: boolean;         // GPU instancing (default true)
  seedVariants?: number;       // how many differently-seeded builds of each asset to mix (natural variety)
};
export type RoadPlacement = { asset: string; path: V3[]; width?: number; params?: Record<string, unknown> };
export type WaterPlacement = { asset: string; pos: V3; yaw?: number; params?: Record<string, unknown> };
export type TerrainConfig = { asset: string; size: [number, number]; params?: Record<string, unknown> };
export type CamPreset = { id: string; pos: V3; look: V3; fov: number; to?: { pos: V3; look: V3; fov?: number }; frames?: number };
export type CharCue =
  | { kind: "stand"; key: string; pos: [number, number]; yaw: number; expr?: string }
  | { kind: "walk"; key: string; from: [number, number]; to: [number, number]; speed?: number; expr?: string; run?: boolean }
  | { kind: "sit"; key: string; anchor: string; expr?: string }
  /** walk along a moving deck (e.g. rope bridge) placed with `tag`; from/to = deck-local z */
  | { kind: "deck"; key: string; tag: string; from: number; to: number; speed?: number; expr?: string; sneak?: boolean };

export type LocationConfig = {
  id: string;
  name: string;
  type: string;                // "school_campus", "classroom", "forest", "village", "street", "workshop", "coast"...
  period: Period;
  region: string;
  settings: Setting[];
  seed: number;
  light: "day" | "golden";
  look: "day" | "golden" | "interior";
  indoor?: boolean;
  sky?: string;                // sky preset id
  weather?: string;            // weather preset id
  terrain?: TerrainConfig;
  roads?: RoadPlacement[];
  water?: WaterPlacement[];
  buildings?: Placement[];
  interiors?: Placement[];     // room shells
  furniture?: Placement[];
  props?: Placement[];
  vehicles?: Placement[];
  vegetation?: Placement[];    // hand-placed hero plants / trees
  scatter?: Scatter[];
  materials?: Record<string, string>; // slot overrides passed to assets (e.g. { wall: "mat_brick_red" })
  spawns: { id: string; pos: [number, number]; yaw: number }[];
  walkable?: Area[];           // explicit walkable regions (default: terrain minus collision footprints)
  cameras: CamPreset[];
  camSafe?: Area[];            // where a camera may stand without clipping geometry
  preview?: { cam: string; chars?: CharCue[]; dof?: number };
  notes?: string;
};
