// Weather presets (category "weather", ids wx_*, data = WeatherData + optional WeatherX fields read only by WeatherFx:
// `mist` (camera-following low mist bands), `splash` (rain ground rings), `lightningEvery` (s), `sky` (recommended sky
// preset id for locations / previews)). Compatible parameters only: overcast / fogK / fogColor / wind / wet /
// snowCover / particles; lightning flashes briefly raise the P3 lit / shade multipliers (same compatible channel).
import { register } from "../core/registry";
import type { PresetEntry } from "../core/types";
import type { WeatherData } from "../scene/types";

export type MistSpec = { count: number; color: string; opacity: number; height: [number, number]; near?: number; far?: number };
export type WeatherX = WeatherData & { mist?: MistSpec; splash?: boolean; lightningEvery?: number; sky?: string };

export const WEATHERS: Record<string, { name: string; tags: string[]; data: WeatherX }> = {
  wx_clear: { name: "Clear, light breeze", tags: ["clear", "calm", "dry"], data: { kind: "clear", wind: 0.2, sky: "sky_fair_cumulus" } },
  wx_rain: { name: "Steady rain (streaks, ground splashes, wet)", tags: ["rain", "wet", "grey"], data: {
    kind: "rain", particles: { type: "rain", density: 1, speed: 1, size: 1, slant: 0.12 }, wind: 0.35, overcast: 0.6, fogK: 0.7, fogColor: "#aab3bd", wet: 0.85,
    splash: true, sky: "sky_overcast" } },
  wx_storm: { name: "Thunderstorm (heavy slanted rain, gusts, lightning)", tags: ["storm", "rain", "wind", "lightning", "dramatic"], data: {
    kind: "storm", particles: { type: "rain", density: 1.6, speed: 1.35, size: 1.15, slant: 0.32 }, wind: 0.9, overcast: 0.8, fogK: 0.5, fogColor: "#7d8794", wet: 1,
    lightning: true, lightningEvery: 3.6, splash: true, mist: { count: 10, color: "#8d96a2", opacity: 0.35, height: [0.6, 3] }, sky: "sky_storm" } },
  wx_snow: { name: "Snowfall (soft flakes, snow cover)", tags: ["snow", "winter", "cold"], data: {
    kind: "snow", particles: { type: "snow", density: 1, speed: 1, size: 1.2 }, wind: 0.2, overcast: 0.45, fogK: 0.65, fogColor: "#d6dde6", snowCover: 0.7, sky: "sky_overcast" } },
  wx_blizzard: { name: "Blizzard (dense driven snow, white-out haze)", tags: ["snow", "blizzard", "winter", "wind"], data: {
    kind: "blizzard", particles: { type: "snow", density: 2, speed: 1.8, size: 1.1, slant: 0.9 }, wind: 0.95, overcast: 0.7, fogK: 0.42, fogColor: "#dfe4ea", snowCover: 1,
    mist: { count: 12, color: "#e6eaef", opacity: 0.4, near: 8, height: [0.3, 3.5] }, sky: "sky_overcast" } },
  wx_fog: { name: "Fog / morning mist (low mist bands, short visibility)", tags: ["fog", "mist", "damp", "quiet"], data: {
    kind: "fog", particles: { type: "dust", density: 0.25, speed: 0.3, size: 1.6 }, wind: 0.1, overcast: 0.5, fogK: 0.5, fogColor: "#cdd3d8", wet: 0.3,
    mist: { count: 14, color: "#dde2e6", opacity: 0.42, near: 9, height: [0.3, 2.6] }, sky: "sky_overcast" } },
  wx_sandstorm: { name: "Dust / sandstorm (ochre haze, blowing grit)", tags: ["dust", "sandstorm", "desert", "wind"], data: {
    kind: "dust", particles: { type: "dust", density: 1.6, speed: 1.2, size: 1 }, wind: 0.9, overcast: 0.4, fogK: 0.42, fogColor: "#d6ac78",
    mist: { count: 12, color: "#d8b07c", opacity: 0.42, near: 8, height: [0.4, 4] }, sky: "sky_hazy_summer" } },
  wx_autumn_wind: { name: "Windy autumn day (blown leaves)", tags: ["wind", "autumn", "leaves", "fall"], data: {
    kind: "windy", particles: { type: "leaves", density: 1.8, speed: 1, size: 2.4 }, wind: 0.7, overcast: 0.1, sky: "sky_fair_cumulus" } },
};

for (const [id, w] of Object.entries(WEATHERS)) register<PresetEntry<WeatherX>>({
  kind: "preset", id, category: "weather", name: w.name, tags: w.tags, source: "original", prototype: true, periods: ["timeless"], regions: ["global"], settings: ["any"],
  seasons: w.data.kind === "snow" || w.data.kind === "blizzard" ? ["winter"] : w.data.kind === "windy" ? ["autumn"] : undefined,
  data: w.data, notes: `recommended sky: ${w.data.sky ?? "any"}`,
});
