// Sky presets (category "sky", ids sky_*, data = SkyData + optional SkyX extension fields `layers` / `halo`).
// Every preset builds on one of the two approved P3 light presets ("day" / "golden") and only uses the documented
// compatible parameters: gradient stops, cloud palette / count / height / size, camera-relative sun az/el near the
// preset, fog colour / distance multipliers, tone multipliers (lit / shade / sat / lambert), stars.
// There is no night light in P3: dusk / blue hour is "golden" dimmed through the tone multipliers (honest limit).
import { register } from "../core/registry";
import type { PresetEntry } from "../core/types";
import { LOOK } from "../../videos/school/lights";
import type { SkyX } from "./clouds";

const C = (o: { lit: string; mid: string; shade: string }) => o;
const DAYC = C(LOOK.day.cloud), GOLDC = C(LOOK.golden.cloud);
const stops = (c: [string, string, string, string, string], e: [number, number, number, number, number] = [0, 3, 8, 16, 40]) => ({ c, e });

export const SKIES: Record<string, { name: string; tags: string[]; data: SkyX }> = {
  sky_clear_day: { name: "Clear day (deep blue, a few far puffs)", tags: ["clear", "day", "sunny", "blue"], data: {
    light: "day", stops: stops(["#bcd4ee", "#97bdea", "#5f97df", "#437fd6", "#2b66c4"]),
    cloud: { ...DAYC, count: 3, height: 120, size: 110 },
    layers: [{ type: "puffs", count: 5, height: [55, 95], size: [60, 95], spread: 30 }, { type: "cirrus", count: 2, height: [210, 260], size: [300, 380], opacity: 0.55 }],
  } },
  sky_fair_cumulus: { name: "Fair-weather cumulus (V3 day sky, layered clouds)", tags: ["fair", "day", "cumulus", "sunny"], data: {
    light: "day", stops: stops(LOOK.day.sky.c as [string, string, string, string, string]),
    cloud: { ...DAYC, count: 12, height: 135, size: 160 },
    layers: [{ type: "cumulus", count: 9, height: [90, 175], size: [170, 250], spread: 26 }, { type: "puffs", count: 9, height: [45, 85], size: [60, 100], spread: 32, dist: [480, 640] },
      { type: "cirrus", count: 2, height: [240, 290], size: [320, 420], opacity: 0.45 }],
  } },
  sky_hazy_summer: { name: "Hazy summer noon (milky horizon, warm haze)", tags: ["hazy", "day", "summer", "hot"], data: {
    light: "day", stops: stops(["#e6e2d2", "#d2dbe0", "#abc4de", "#8cb2de", "#6c9ad4"]), sun: { az: 95, el: 56 },
    cloud: { lit: "#fbf6ea", mid: "#e8e6e4", shade: "#d0d2dc", count: 5, height: 110, size: 140 },
    fog: { color: "#dcdace", nearK: 0.55, farK: 0.6 }, tone: { sat: 0.9, lit: 1.03 },
    layers: [{ type: "puffs", count: 7, height: [75, 125], size: [80, 130], opacity: 0.75, spread: 30, pal: { lit: "#fbf6ea", mid: "#ebe8e2", shade: "#d6d6dc" } }],
  } },
  sky_overcast: { name: "Overcast grey (flat light, soft shadows)", tags: ["overcast", "cloudy", "grey", "day"], data: {
    light: "day", stops: stops(["#cdd1d6", "#bfc5cc", "#adb5bf", "#a0a9b4", "#909aa7"]), sun: { az: 70, el: 44, disc: null },
    cloud: { lit: "#dadde2", mid: "#babfc8", shade: "#9299a8", count: 14, height: 110, size: 220 },
    fog: { color: "#bfc5cc", nearK: 0.7, farK: 0.6 }, tone: { lit: 0.74, shade: 1.45, sat: 0.82, lambert: 0.8 },
    layers: [{ type: "bank", count: 14, height: [60, 140], size: [420, 620], spread: 70, pal: { lit: "#d3d7dd", mid: "#b7bdc6", shade: "#98a0ae" } },
      { type: "bank", count: 8, height: [25, 55], size: [300, 420], spread: 60, dist: [420, 560], pal: { lit: "#c6cbd2", mid: "#acb3bd", shade: "#8e96a4" } }],
  } },
  sky_storm: { name: "Dramatic storm sky (towering dark clouds)", tags: ["storm", "dark", "dramatic", "rain"], data: {
    light: "day", stops: stops(["#8e98a6", "#7b8592", "#606b7c", "#4c566a", "#394357"]), sun: { az: 60, el: 34, disc: null },
    cloud: { lit: "#9ea6b2", mid: "#6f7888", shade: "#465062", count: 14, height: 120, size: 260 },
    fog: { color: "#7f8996", nearK: 0.6, farK: 0.45 }, tone: { lit: 0.62, shade: 1.3, sat: 0.78, lambert: 0.75 },
    layers: [{ type: "storm", count: 3, height: [150, 230], size: [360, 480], spread: 22, pal: { lit: "#959eab", mid: "#646e7e", shade: "#3c4558" } },
      { type: "bank", count: 16, height: [40, 120], size: [380, 560], spread: 75, pal: { lit: "#8a93a0", mid: "#636c7c", shade: "#434c5e" } }],
  } },
  sky_golden_sunset: { name: "Golden-hour sunset (V3 golden sky, lit cloud streaks, sun halo)", tags: ["sunset", "golden", "evening", "warm"], data: {
    light: "golden", stops: stops(LOOK.golden.sky.c as [string, string, string, string, string], LOOK.golden.sky.e as [number, number, number, number, number]),
    cloud: { ...GOLDC, count: 8, height: 120, size: 170 },
    halo: { color: "#ffcf9e", size: 22, k: 0.5 },
    layers: [{ type: "streaks", count: 7, height: [40, 95], size: [380, 520], spread: 35, pal: { lit: "#ffd0a0", mid: "#f2a08f", shade: "#b88aa8" } },
      { type: "cumulus", count: 4, height: [110, 170], size: [160, 230], spread: 50, pal: GOLDC }],
  } },
  sky_sunrise: { name: "Sunrise (cooler golden: pale gold horizon, lilac sky)", tags: ["sunrise", "dawn", "morning", "golden"], data: {
    light: "golden", stops: stops(["#ffd9a6", "#f8c4a6", "#dcaeb8", "#ac9fc6", "#7e88bc"], [0, 4, 10, 20, 40]), sun: { az: -32, el: 8 },
    cloud: { lit: "#ffe2c8", mid: "#ebb8bc", shade: "#9c9cc8", count: 8, height: 120, size: 160 },
    fog: { color: "#e6c6bc" }, tone: { sat: 0.92, lit: 0.95, shade: 1.05 },
    halo: { color: "#ffe0b0", size: 18, k: 0.4 },
    layers: [{ type: "streaks", count: 6, height: [45, 100], size: [360, 500], spread: 40, pal: { lit: "#ffe0c0", mid: "#e8b4b8", shade: "#a8a2c8" } },
      { type: "puffs", count: 6, height: [70, 120], size: [80, 130], pal: { lit: "#ffe2c8", mid: "#ebb8bc", shade: "#9c9cc8" } }],
  } },
  sky_blue_hour: { name: "Dusk / blue hour (golden light dimmed; first stars)", tags: ["dusk", "blue_hour", "evening", "twilight"], data: {
    light: "golden", stops: stops(["#eba67e", "#bb869a", "#70709e", "#404f86", "#25305e"], [0, 3, 9, 18, 40]), sun: { az: 10, el: 2, disc: null }, stars: true,
    cloud: { lit: "#d89a90", mid: "#8a7a9e", shade: "#4a5078", count: 6, height: 110, size: 180 },
    fog: { color: "#8c809e", nearK: 0.8 }, tone: { lit: 0.52, shade: 0.9, sat: 0.8 },
    layers: [{ type: "streaks", count: 5, height: [35, 80], size: [380, 520], spread: 40, pal: { lit: "#e6a08c", mid: "#8a7a9e", shade: "#4e5480" } }],
  } },
};

for (const [id, s] of Object.entries(SKIES)) register<PresetEntry<SkyX>>({
  kind: "preset", id, category: "sky", name: s.name, tags: s.tags, source: "original", prototype: true, periods: ["timeless"], regions: ["global"], settings: ["any"],
  data: s.data, notes: `builds on P3 "${s.data.light}"; ${s.data.layers ? "SkyX layers: " + s.data.layers.map((l) => l.type + " x" + l.count).join(", ") : ""}`,
});
