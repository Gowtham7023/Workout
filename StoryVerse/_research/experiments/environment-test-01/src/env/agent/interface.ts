// Environment Agent interface (Phase 11, section 14): the contract a future permanent Environment Agent uses to go from a
// story/scene description to a validated, continuity-safe location. This module implements the deterministic parts
// (requirements -> asset selection -> location assembly -> validation -> movement/camera/lighting info). The language
// understanding step (`briefFromText`) is a documented keyword heuristic placeholder: the production agent replaces it
// with an LLM call that must output the same `SceneBrief` JSON (schema below), so everything downstream stays the same.
import type { Period, Setting, Category, V3, Entry } from "../core/types";
import { query, all, get } from "../core/registry";
import type { LocationConfig, Placement, Scatter, CamPreset, Area } from "../assembly/schema";
import { assemble, type Assembled } from "../assembly/assemble";
import { seedOf, rng } from "../core/rand";

// ---------------- 1. scene brief (what the story needs) ----------------
export type Archetype = "street" | "village" | "campus" | "room" | "forest" | "riverside" | "coast" | "mountain" | "workshop" | "farm" | "desert";
export type Action = "stand" | "walk" | "run" | "sit" | "lie" | "climb" | "door" | "carry" | "handover" | "cross_bridge" | "drive";
export type SceneBrief = {
  text?: string;                       // the original scene description (kept for traceability)
  archetype: Archetype;
  roomType?: string;                   // for archetype "room": classroom, dormitory, kitchen, office, workshop, diner, hospital, palace...
  period: Period;
  region: string;                      // north_america, western_europe, mediterranean, east_asia, south_asia, middle_east, africa, latin_america, global
  settings: Setting[];
  timeOfDay: "day" | "golden";
  weather?: string;                    // weather preset id or kind (clear, rain, snow, fog, storm, dust, windy)
  season?: "spring" | "summer" | "autumn" | "winter";
  mood?: "cheerful" | "calm" | "tense" | "gloomy" | "grand" | "cosy";
  mustHave?: string[];                 // tags that must appear (e.g. "chalkboard", "bunk_bed", "rope_bridge")
  actions?: Action[];                  // what characters do here -> required anchors / walkable space
  characters?: number;
  seed?: number;
};

const KW: [RegExp, Partial<SceneBrief>][] = [
  [/classroom|lesson|teacher/i, { archetype: "room", roomType: "classroom", settings: ["interior", "school"] }],
  [/dorm|bedroom|bunk/i, { archetype: "room", roomType: "dormitory", settings: ["interior", "school"] }],
  [/diner|restaurant|cafe/i, { archetype: "room", roomType: "diner", settings: ["interior", "urban"] }],
  [/kitchen/i, { archetype: "room", roomType: "kitchen", settings: ["interior"] }],
  [/office/i, { archetype: "room", roomType: "office", settings: ["interior", "urban"] }],
  [/hospital|ward|clinic/i, { archetype: "room", roomType: "hospital", settings: ["interior"] }],
  [/workshop|factory|garage/i, { archetype: "workshop", settings: ["interior", "industrial"] }],
  [/campus|school yard|schoolyard/i, { archetype: "campus", settings: ["school", "rural"] }],
  [/forest|woods/i, { archetype: "forest", settings: ["wild"] }],
  [/river|bridge|creek/i, { archetype: "riverside", settings: ["wild", "rural"] }],
  [/beach|coast|harbou?r|sea/i, { archetype: "coast", settings: ["coastal"] }],
  [/mountain|cliff|alpine/i, { archetype: "mountain", settings: ["mountain"] }],
  [/village|hamlet/i, { archetype: "village", settings: ["rural"] }],
  [/street|city|downtown|town/i, { archetype: "street", settings: ["urban"] }],
  [/farm|barn|field/i, { archetype: "farm", settings: ["rural"] }],
  [/desert|dune/i, { archetype: "desert", settings: ["desert"] }],
];
const PERIOD_KW: [RegExp, Period][] = [[/ancient|roman|greek|egypt/i, "ancient"], [/medieval|castle|knight/i, "medieval"], [/renaissance/i, "renaissance"], [/victorian|19th/i, "victorian"],
  [/industrial|steam/i, "industrial"], [/19[2-4]\d|1920s|1930s|1940s/i, "early20c"], [/19[5-8]\d|1950s|1960s|1970s|1980s/i, "midcentury"], [/future|sci-?fi/i, "futuristic"], [/modern|today|2\d{3}/i, "modern"]];
/** PLACEHOLDER language step (keyword heuristics). The production agent replaces this with an LLM that returns SceneBrief JSON. */
export const briefFromText = (text: string, seed = 1): SceneBrief => {
  const b: SceneBrief = { text, archetype: "street", period: "modern", region: "global", settings: [], timeOfDay: /sunset|evening|dusk|golden/i.test(text) ? "golden" : "day", seed };
  for (const [re, v] of KW) if (re.test(text)) { Object.assign(b, { ...v, settings: [...new Set([...(b.settings ?? []), ...(v.settings ?? [])])] }); break; }
  for (const [re, p] of PERIOD_KW) if (re.test(text)) { b.period = p; break; }
  if (/rain|storm/i.test(text)) b.weather = /storm/i.test(text) ? "storm" : "rain"; else if (/snow|winter/i.test(text)) { b.weather = "snow"; b.season = "winter"; } else if (/fog|mist/i.test(text)) b.weather = "fog";
  if (/autumn|fall\b/i.test(text)) b.season = "autumn";
  const acts: Action[] = []; for (const [re, a] of [[/sit|seated|desk/i, "sit"], [/run|chase/i, "run"], [/stairs|climb/i, "climb"], [/door|enter/i, "door"], [/carr(y|ies)|suitcase|box/i, "carry"], [/bridge/i, "cross_bridge"], [/sleep|bed/i, "lie"]] as [RegExp, Action][]) if (re.test(text)) acts.push(a);
  b.actions = acts.length ? acts : ["stand", "walk"];
  if (/america|kentucky|usa|u\.s\./i.test(text)) b.region = "north_america"; else if (/england|london|france|germany|europe/i.test(text)) b.region = "western_europe"; else if (/italy|spain|greece/i.test(text)) b.region = "mediterranean";
  else if (/china|japan|korea/i.test(text)) b.region = "east_asia"; else if (/india/i.test(text)) b.region = "south_asia";
  return b;
};

// ---------------- 2. requirements -> ranked asset selection ----------------
export type Requirement = { category: Category; wantTags: string[]; count: number; role: string };
export const requirements = (b: SceneBrief): Requirement[] => {
  const R: Requirement[] = [], add = (category: Category, role: string, wantTags: string[], count = 1) => R.push({ category, role, wantTags, count });
  const outdoor = !["room", "workshop"].includes(b.archetype);
  if (outdoor) {
    add("terrain", "ground", ({ forest: ["forest"], desert: ["desert", "dunes"], coast: ["beach", "sand"], mountain: ["rocky", "mountain"], farm: ["farmland", "farm"], street: ["urban", "paved"], village: ["grass", "rural"], campus: ["grass", "lawn", "hills"], riverside: ["grass", "hills"] } as Record<string, string[]>)[b.archetype] ?? ["grass"]);
    add("sky", "sky", [b.timeOfDay === "golden" ? "golden" : "day", b.weather ?? "clear"]);
    if (b.weather) add("weather", "weather", [b.weather]);
  }
  if (["street", "village", "campus", "farm"].includes(b.archetype)) add("building", "buildings", [...b.settings, b.archetype === "campus" ? "school" : b.archetype], b.archetype === "street" ? 6 : 3);
  if (["street", "village", "campus", "farm", "riverside", "forest"].includes(b.archetype)) add("road", "paths", [b.archetype === "street" ? "street" : "path"]);
  if (["forest", "village", "campus", "riverside", "farm", "mountain"].includes(b.archetype)) { add("tree", "trees", [b.archetype === "forest" ? "forest" : "deciduous", b.season ?? "summer"], 4); add("vegetation", "undergrowth", ["grass", "ground_cover", "flowers", "shrub"], 4); }
  if (b.archetype === "riverside") { add("water", "river", ["river"]); if (b.actions?.includes("cross_bridge")) add("building", "bridge", ["bridge"]); }
  if (b.archetype === "coast") { add("water", "sea", ["ocean", "coast"]); add("landscape", "rocks", ["rock", "coast"], 2); }
  if (b.archetype === "mountain") add("landscape", "mountains", ["mountain", "backdrop", "cliff"], 2);
  if (b.archetype === "room" || b.archetype === "workshop") add("interior", "room", [b.roomType ?? (b.archetype === "workshop" ? "workshop" : "room")]);
  add("prop", "dressing", [...b.settings, ...(b.mustHave ?? [])], 6);
  if (b.archetype === "street") add("vehicle", "traffic", [b.period], 2);
  return R;
};
/** score an entry for a requirement: tag overlap + period/region/setting compatibility (0 = incompatible) */
export const score = (e: Entry, r: Requirement, b: SceneBrief) => {
  if (e.category !== r.category) return 0;
  if (e.periods && !e.periods.includes(b.period) && !e.periods.includes("timeless")) return 0.05;
  let s = 1 + r.wantTags.filter((t) => e.tags.includes(t)).length * 2;
  if (e.regions?.includes(b.region)) s += 1.5; else if (e.regions && !e.regions.includes("global")) s -= 0.5;
  if (e.settings?.some((x) => b.settings.includes(x))) s += 1;
  if (b.season && e.seasons?.includes(b.season)) s += 1;
  return s;
};
export const selectAssets = (b: SceneBrief) => requirements(b).map((r) => {
  const ranked = all().map((e) => ({ e, s: score(e, r, b) })).filter((x) => x.s > 0.5).sort((x, y) => y.s - x.s || (x.e.id < y.e.id ? -1 : 1));
  return { req: r, picks: ranked.slice(0, Math.max(r.count, 1)).map((x) => x.e.id), alternatives: ranked.slice(r.count, r.count + 4).map((x) => x.e.id), satisfied: ranked.length > 0 };
});

// ---------------- 3. validation + movement / camera / lighting information ----------------
export type LocationReport = {
  ok: boolean; problems: string[]; warnings: string[];
  movement: { spawns: LocationConfig["spawns"]; walkableSamples: number; anchors: Record<string, string[]> };
  camera: { presets: { id: string; pos: V3; look: V3; fov: number }[]; safeZones: Area[] };
  lighting: { light: LocationConfig["light"]; look: LocationConfig["look"]; sky?: string; weather?: string; indoor: boolean; note: string };
  continuity: string;   // hash: identical for every assembly of this config
  stats: Assembled["stats"] & { anchors: number; footprints: number };
};
const hashRoot = (A: Assembled) => { let h = 0; A.root.traverse((o) => { const m = o as unknown as { geometry?: { attributes: { position: { count: number } } } }; if (m.geometry) h = (h * 31 + m.geometry.attributes.position.count) | 0; }); return `${h}:${A.footprints.length}:${A.anchors.length}`; };
export const validateLocation = (cfg: LocationConfig, brief?: SceneBrief): LocationReport => {
  const problems: string[] = [], warnings: string[] = [];
  const refs = [cfg.terrain?.asset, cfg.sky, cfg.weather, ...(cfg.roads ?? []).map((r) => r.asset), ...(cfg.water ?? []).map((w) => w.asset),
    ...(["buildings", "interiors", "furniture", "props", "vehicles", "vegetation"] as const).flatMap((k) => (cfg[k] ?? []).map((p: Placement) => p.asset)), ...(cfg.scatter ?? []).flatMap((s: Scatter) => s.assets)].filter(Boolean) as string[];
  for (const id of refs) if (!get(id)) problems.push(`unknown asset ${id}`);
  if (problems.length) return { ok: false, problems, warnings, movement: { spawns: cfg.spawns, walkableSamples: 0, anchors: {} }, camera: { presets: [], safeZones: [] }, lighting: { light: cfg.light, look: cfg.look, indoor: !!cfg.indoor, note: "" }, continuity: "", stats: { placed: 0, scattered: 0, instancedMeshes: 0, anchors: 0, footprints: 0 } };
  const A = assemble(cfg), B = assemble(cfg), h1 = hashRoot(A);
  if (h1 !== hashRoot(B)) problems.push("assembly is not deterministic (continuity across shots would break)");
  for (const s of cfg.spawns) if (!A.isWalkable(s.pos[0], s.pos[1])) problems.push(`spawn ${s.id} is not walkable`);
  const anchors: Record<string, string[]> = {}; for (const a of A.anchors) (anchors[a.kind] ??= []).push(a.id);
  for (const act of brief?.actions ?? []) {
    const need = ({ sit: "sit", lie: "lie", climb: "climb", door: "door", carry: "grip" } as Record<string, string>)[act];
    if (need && !anchors[need]?.length) problems.push(`action "${act}" needs a "${need}" anchor; none in the location`);
  }
  for (const c of cfg.cameras) if (A.footprints.some((f) => c.pos[0] > f.x0 && c.pos[0] < f.x1 && c.pos[2] > f.z0 && c.pos[2] < f.z1 && c.pos[1] > f.y0 && c.pos[1] < f.y1)) problems.push(`camera ${c.id} is inside geometry`);
  let walk = 0; const r = rng(seedOf(cfg.id, "walk"));
  for (let i = 0; i < 400; i++) { const s = cfg.spawns[i % cfg.spawns.length]; const x = s.pos[0] + (r() - 0.5) * 12, z = s.pos[1] + (r() - 0.5) * 12; if (A.isWalkable(x, z)) walk++; }
  if (walk < 40) warnings.push("little walkable space around the spawns");
  if (!cfg.sky && !cfg.indoor) warnings.push("no sky preset (P3 default sky used)");
  return {
    ok: problems.length === 0, problems, warnings,
    movement: { spawns: cfg.spawns, walkableSamples: walk, anchors },
    camera: { presets: cfg.cameras.map((c) => ({ id: c.id, pos: c.pos, look: c.look, fov: c.fov })), safeZones: cfg.camSafe ?? [] },
    lighting: { light: cfg.light, look: cfg.look, sky: cfg.sky, weather: cfg.weather, indoor: !!cfg.indoor, note: "P3_premium baseline; sky/weather presets only modulate it through compatible multipliers" },
    continuity: h1,
    stats: { ...A.stats, anchors: A.anchors.length, footprints: A.footprints.length },
  };
};

// ---------------- 4. brief -> location (archetype planners) ----------------
/** Deterministic planner for the archetypes; returns a LocationConfig that `validateLocation` checks. The 8 curated
 *  prototype locations (locations/) show the hand-directed quality target; this planner shows the automatic path. */
export const planLocation = (b: SceneBrief): LocationConfig => {
  const sel = selectAssets(b), pick = (role: string, i = 0) => sel.find((s) => s.req.role === role)?.picks[i];
  const seed = b.seed ?? seedOf(b.text ?? b.archetype), r = rng(seed);
  const cfg: LocationConfig = { id: `auto_${b.archetype}_${seed % 100000}`, name: `Auto ${b.archetype}`, type: b.archetype, period: b.period, region: b.region, settings: b.settings, seed,
    light: b.timeOfDay, look: ["room", "workshop"].includes(b.archetype) ? "interior" : b.timeOfDay, indoor: ["room", "workshop"].includes(b.archetype),
    sky: pick("sky"), weather: pick("weather"), spawns: [{ id: "a", pos: [0, 2], yaw: 180 }, { id: "b", pos: [1.5, 2.5], yaw: 200 }], cameras: [] };
  if (cfg.indoor) {
    const room = pick("room");
    if (room) cfg.interiors = [{ asset: room, pos: [0, 0, 0], tag: "room" }];
    cfg.spawns = [{ id: "a", pos: [0, 0.6], yaw: 180 }, { id: "b", pos: [0.9, 0.2], yaw: 200 }];
    cfg.cameras = [{ id: "main", pos: [0.6, 1.5, 4.6], look: [0, 1.1, 0], fov: 42 }];
    return cfg;
  }
  const ter = pick("ground"); if (ter) cfg.terrain = { asset: ter, size: [90, 90] };
  const road = pick("paths"); if (road) cfg.roads = [{ asset: road, path: [[0, 0, 30], [0, 0, 0], [r() * 4 - 2, 0, -30]], width: b.archetype === "street" ? 7 : 2 }];
  const blds = sel.find((s) => s.req.role === "buildings")?.picks ?? [];
  cfg.buildings = blds.map((id, i) => ({ asset: id, pos: [(i % 2 ? 1 : -1) * (b.archetype === "street" ? 9 : 14), 0, -6 - Math.floor(i / 2) * 14] as V3, yaw: i % 2 ? -90 : 90 }));
  const trees = sel.find((s) => s.req.role === "trees")?.picks ?? [], under = sel.find((s) => s.req.role === "undergrowth")?.picks ?? [];
  const keep: Area[] = [{ kind: "rect", x0: -3, z0: -40, x1: 3, z1: 40 }];
  if (trees.length) cfg.scatter = [{ assets: trees, area: { kind: "rect", x0: -40, z0: -40, x1: 40, z1: 20 }, minDist: b.archetype === "forest" ? 3.2 : 9, avoid: keep, scale: [0.85, 1.2], seedVariants: 3 }];
  if (under.length) (cfg.scatter ??= []).push({ assets: under, area: { kind: "rect", x0: -30, z0: -30, x1: 30, z1: 15 }, minDist: 0.9, avoid: keep, mask: { noise: 9, threshold: 0.42 }, scale: [0.8, 1.25], seedVariants: 2 });
  const water = pick("river") ?? pick("sea"); if (water) cfg.water = [{ asset: water, pos: [0, 0, -18], params: { width: 9, length: 90 } }];
  cfg.cameras = [{ id: "main", pos: [2.2, 1.7, 9], look: [0, 1.3, -6], fov: 40 }];
  return cfg;
};
/** convenience: text -> brief -> config -> report */
export const fromText = (text: string, seed = 1) => { const brief = briefFromText(text, seed), config = planLocation(brief); return { brief, selection: selectAssets(brief), config, report: validateLocation(config, brief) }; };
export type { LocationConfig, CamPreset };
void query;
