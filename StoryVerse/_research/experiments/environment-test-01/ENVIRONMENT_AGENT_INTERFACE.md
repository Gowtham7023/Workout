# Environment Agent interface (Phase 11, section 14)

Status: **interface + deterministic pipeline implemented; the permanent production agent is NOT implemented** (by instruction).

**Code:**
- `src/env/agent/interface.ts`: brief → requirements → selection → plan → validation → report.
- `src/env/assembly/schema.ts`: the `LocationConfig` schema.
- `src/env/assembly/assemble.ts`: deterministic assembly, walkability, anchors.
- `src/env/core/registry.ts`: indexed registry with queries.
- `src/env/core/types.ts`: entry metadata, anchors, categories, minimums.
- `scripts/env_validate.ts`: batch validation.
- `scripts/agent_demo.ts`: worked examples. Its output is in `measurements/agent_demo.md`.

## What the future agent does, step by step
| Step | Function | Input → output | Deterministic? |
|---|---|---|---|
| 1. Read the story/scene text | `briefFromText(text, seed)` | free text → `SceneBrief` | **Placeholder:** keyword heuristics. The production agent replaces this one step with an LLM that must emit `SceneBrief` JSON (schema below). |
| 2. Derive location requirements | `requirements(brief)` | brief → `Requirement[]` (category, wanted tags, count, role) | yes |
| 3. Select suitable assets | `selectAssets(brief)` | ranked registry picks + alternatives per requirement, scored on tag overlap, period, region, setting and season compatibility. Incompatible periods are filtered out. | yes |
| 4. Assemble the environment | `planLocation(brief)` (archetype planners) or a curated `LocationConfig` | → `LocationConfig` (data) | yes (seeded) |
| 5. Build the scene | `assemble(config)` | → three.js root, `height(x,z)`, collision footprints, world-space anchors, animated updates, `isWalkable(x,z)` | yes (same config gives the same scene: continuity across shots) |
| 6. Validate | `validateLocation(config, brief)` | → `LocationReport`: problems, warnings, continuity hash | yes |
| 7. Hand-off to the character and camera agents | `LocationReport.movement`, `.camera`, `.lighting` | spawns, anchors by kind (sit, lie, door, climb, place, grip…), walkable sampling, camera presets and safe zones, the light/look/sky/weather preset | yes |

## SceneBrief (the JSON the language step must produce)
```ts
{ text?: string,
  archetype: "street"|"village"|"campus"|"room"|"forest"|"riverside"|"coast"|"mountain"|"workshop"|"farm"|"desert",
  roomType?: string,            // classroom, dormitory, kitchen, office, workshop, diner, hospital, palace…
  period: "ancient"|"medieval"|"renaissance"|"victorian"|"industrial"|"early20c"|"midcentury"|"modern"|"futuristic"|"timeless",
  region: string,               // north_america, western_europe, mediterranean, east_asia, south_asia, middle_east, africa, latin_america, global
  settings: Setting[],          // rural, urban, suburban, wild, coastal, mountain, desert, arctic, interior, school, industrial, military, palace
  timeOfDay: "day"|"golden",    // P3_premium presets (no night preset exists yet)
  weather?: string, season?: "spring"|"summer"|"autumn"|"winter",
  mood?: "cheerful"|"calm"|"tense"|"gloomy"|"grand"|"cosy",
  mustHave?: string[],          // registry tags that must appear
  actions?: ("stand"|"walk"|"run"|"sit"|"lie"|"climb"|"door"|"carry"|"handover"|"cross_bridge"|"drive")[],
  characters?: number, seed?: number }
```

## LocationConfig (the data a location is made of)
See `src/env/assembly/schema.ts`. It holds:
- **Identity and context:** unique `id`, `type`, `period`, `region`, `settings`, and a `seed` for deterministic generation.
- **Look:** `light` / `look` (P3 presets) plus `sky` and `weather` preset ids.
- **Terrain:** a terrain entry with its size and parameters.
- **Roads:** each a path with a width.
- **Placed assets:** `water`, `buildings`, `interiors`, `furniture`, `props`, `vehicles` and hand-placed `vegetation`. Each placement has a position, yaw, scale, seed, params and tag; it sits on the terrain unless `absY`.
- **Scatter:** Poisson-disc distribution with clumping masks, keep-out areas, clearance from placed footprints, a slope limit, seed variants and GPU instancing.
- **Material overrides:** `materials` maps a slot to a material id.
- **Movement and camera data:** `spawns`, `walkable` areas, `cameras` (presets, optionally animated), `camSafe` zones, and `preview` (a camera plus character cues for review renders).

## Registry metadata the agent relies on
Every entry has these fields (`Meta` in `core/types.ts`):
- `id`, `category`, `name`, `tags`
- `periods`, `regions`, `settings`, `seasons`
- nominal `size`
- `materials` and `deps` (validated references)
- `anchors` (interaction points in the asset frame)
- `source` (original, or a third-party asset with name, url and license)
- the `prototype` flag
- `floats` (for things meant to hang or float)

Query with `query({ category, tags, anyTags, period, setting, region, prototype })`.

## Interaction anchors (character ↔ environment contract)
| Kind | Meaning | Data | Consumer |
|---|---|---|---|
| `sit` | seat position and facing | `seatH` | `sitAt()` (scene/cast.ts, wraps motion.ts `sit`) |
| `lie` | bed surface | `len`, `h` | lie poses (planned) |
| `door` | door in its frame | `width`, `swing`, `hinge` | door-opening test (reach + swing) |
| `climb` | stairs or ladder | `stepH`, `stepD`, `steps` | `climbStairs()` (scene/cast.ts) |
| `place` | table or counter top | `w`, `d` | prop placement and hand-off |
| `grip` | carry handle | none | carry tests (hand goal) |
| `enter` | vehicle door | none | vehicle entry (planned) |
| `cam` | good camera position (interiors) | none | camera agent |
| `spawn` | where characters enter | none | character agent |

Ground contact uses `assembled.height(x,z)` with motion.ts `onSurface`: each foot gets the height under itself, so it works on slopes, uneven ground and moving surfaces. Moving decks (the rope bridge) expose their own surface mapping.

## Validation the agent must pass before handing a location to production
`validateLocation` checks:
- every referenced asset exists;
- assembly is deterministic (the continuity hash);
- spawns are walkable;
- every requested action has its anchor;
- cameras are not inside collision footprints;
- walkable space exists around the spawns.

`scripts/env_validate.ts` additionally checks every registry entry: ids, metadata, references, geometry sanity, floating/sunken bases, anchors inside bounds, triangle budgets, determinism and seed variation.

Automated checks are measurable gates only. **Visual quality is judged on renders by a person or a vision reviewer, never from these numbers.**

## Not implemented yet (planned)
- An LLM-based `briefFromText`.
- Multi-location continuity: the same town seen from several places.
- Automatic camera-safe-zone generation.
- Navmesh pathfinding between anchors.
- Lie and vehicle-entry character poses.
- The permanent multi-agent production system.
