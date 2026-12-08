// Scene contracts for previews and prototype locations rendered with the P3_premium pipeline.
import type * as THREE from "three";
import type { V3 } from "../core/types";
import type { CharPlace } from "../../videos/school/char/actor";

/** sky preset (atmos/sky.ts). Colours are ON-SCREEN targets (the world pre-inverts the PBR-Neutral tone map). */
export type SkyData = {
  light: "day" | "golden";                 // which P3 light preset it builds on (never replaced, only modulated)
  stops?: { c: [string, string, string, string, string]; e: [number, number, number, number, number] }; // sky gradient by elevation (deg)
  cloud?: { lit: string; mid: string; shade: string; count: number; height: number; size: number; spread?: number };
  sun?: { az: number; el: number; disc?: string | null }; // camera-relative azimuth (deg, 0 = ahead, 180 = behind camera), elevation
  fog?: { color?: string; nearK?: number; farK?: number };
  /** compatible lighting parameters: multipliers on top of the P3 preset (1 = unchanged) */
  tone?: { lit?: number; shade?: number; sat?: number; lambert?: number };
  stars?: boolean;
};
export type WeatherData = {
  kind: "clear" | "cloudy" | "overcast" | "rain" | "storm" | "snow" | "fog" | "mist" | "dust" | "windy" | "drizzle" | "blizzard";
  particles?: { type: "rain" | "snow" | "dust" | "leaves"; density: number; speed: number; size: number; slant?: number };
  wind?: number;           // 0..1
  overcast?: number;       // 0..1: flattens sun/shade contrast through the compatible tone multipliers
  fogK?: number;           // multiplies fog distances (< 1 = denser)
  fogColor?: string;
  wet?: number;            // 0..1
  snowCover?: number;      // 0..1
  lightning?: boolean;
};

export type CamKey = { pos: V3; look: V3; fov: number; roll?: number };
export type SceneSpec = {
  id: string;
  /** static content, built once per render session */
  build: () => THREE.Object3D;
  /** per-frame animation hook (water, wind, doors...), called after uniforms are set */
  update?: (t: number, f: number, cam: THREE.PerspectiveCamera) => void;
  cam: (f: number) => CamKey;
  frames?: number;
  light: "day" | "golden";
  look: "day" | "golden" | "interior";
  indoor?: boolean;
  sky?: SkyData;
  weather?: WeatherData;
  /** shadow frustum half-size override (m) */
  shadowR?: number;
  /** lens: circle of confusion at infinity (0 = all sharp) */
  dof?: number;
  /** characters (approved V3 kit characters) for scale and interaction validation */
  chars?: (t: number, cam: { pos: THREE.Vector3; right: THREE.Vector3 }) => CharPlace[];
  /** neutral studio preview (assets): grey ground, no sky clouds */
  studio?: boolean;
  /** called after the characters are solved: attach carried world props to hands, open doors on contact, etc. */
  afterChars?: (solved: Map<string, { B: import("../../videos/school/char/rig").Body; sk: import("../../videos/school/char/rig").Skeleton }>, t: number) => void;
};
