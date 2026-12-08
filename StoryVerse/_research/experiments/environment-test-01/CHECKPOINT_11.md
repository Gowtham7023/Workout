# Checkpoint: Phase 11 (environment system), IN PROGRESS. Do not approve yet.

**Workspace:** `C:\StoryVerse\_research\experiments\environment-test-01`, a copy of the accepted project-v3.
- `src/env/` is new. Nothing in `src/videos/school` is modified (P3 lighting and characters are frozen).
- project-v3, V1, V2 and the backups are untouched, and were verified before starting:
  - V3 final checkpoint: 3600/3600 files match;
  - V1, V2 and Phase 9H manifests: no mismatches;
  - both V3 videos: still read-only.

## Done
- **11A reference analysis:** `PHASE_11_ENVIRONMENT_REFERENCE_ANALYSIS.md`, with evidence and measurement tools in `analysis/reference/`.
- **11B architecture investigation:** `ENVIRONMENT_ARCHITECTURE.md`, with the benchmark in `review/bench/`, `measurements/env_perf.jsonl` and `measurements/env_render.csv`.
- **11C visual standard:** `ENVIRONMENT_VISUAL_STANDARD.md`.
- **Core engine** (`src/env/core`, `materials`, `scene`, `assembly`, `scenes`, `agent`): 64 materials, the registry, the headless validator (`scripts/env_validate.ts`) and the render harness (`scripts/envrender.mjs`, which takes a lock and checks RAM and disk before each job).
- **Environment Agent interface:** `ENVIRONMENT_AGENT_INTERFACE.md`.
- **Development guide:** `ENV_DEV_GUIDE.md`.

## In progress (development agents, one folder each; notes in `docs/agents/*.md`)
| Area | Folder | Status at the last check (validator) |
|---|---|---|
| Terrain, landscapes, roads | `src/env/terrain` | 10 terrain, 8 landscapes, 7 roads registered |
| Water, sky, weather | `src/env/water`, `src/env/atmos` | 7 water, 8 sky, 8 weather registered |
| Architecture | `src/env/architecture` | components in progress; bridges next |
| Interiors, furniture | `src/env/interiors` | 30 furniture registered; interiors next |
| Vegetation | `src/env/vegetation` | 14 trees registered (2 with size-metadata errors); vegetation assets pending |
| Props, vehicles | `src/env/props` | 29 props registered; vehicles pending |

## Remaining (lead)
1. Review each area's sheets and send fix rounds where needed.
2. Build the 8 prototype locations (`src/env/locations/`):
   - campus;
   - classroom or dormitory;
   - forest;
   - river with a rope bridge;
   - historical village;
   - modern street;
   - industrial workshop;
   - coast or mountain.

   Each includes V3 characters.
3. Interaction tests:
   - flat ground, slopes, the moving bridge deck;
   - running, sitting, doors, stairs (`climbStairs` in `scene/cast.ts`);
   - carrying and handover;
   - walking through furnished rooms.
4. Comparison sheets: V3 vs the new environments, and the references vs the new environments.
5. Performance measurements.
6. Remaining reports: `ENVIRONMENT_ASSET_REGISTRY.json` (export it from the validator output), `ENVIRONMENT_LIBRARY_EXPANSION_PLAN.md`, `ENVIRONMENT_VALIDATION_REPORT.md` and `REVISIONS.md`.
7. Stop for the user's approval. No library expansion, no project-v4, no full story render.

## Resume notes
- If a usage limit interrupts the agents, send each agent a SendMessage to continue.
- Stale `out/render.lock` and `out/check.lock` files are cleared automatically when their PID is dead; otherwise delete them.
- Delete `out/remotion-tmp` when no render is running.
