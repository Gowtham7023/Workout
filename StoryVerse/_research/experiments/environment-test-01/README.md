# The Wrong School V3: Remotion project (P3 lighting + Phase 9H modular character system)

**Status: Phase 10 and Phase 10B are COMPLETED AND ACCEPTED** (user approval, 2026-12-05).
- **Accepted final:** `out	he-wrong-school-v3-final.mp4`.
- **Original V3:** kept as `out	he-wrong-school-v3.mp4`.
- **Final checkpoint:** `C:\StoryVerse\_backups3-final-2026-12-05\` (3600 files, SHA-256 manifest verified).
- No further character changes. Phase 11 (environments) has not started.

project-v3 is a copy of project-v2 (the Phase 8B P3_premium lighting version). The only change is the character system. Environments, buildings, terrain, props, cameras, narration, audio, story structure, timing and lighting are V2's, unchanged, so V3 can be compared against V2 directly.
V1 (`../project`) and V2 (`../project-v2`) are untouched; they were verified against SHA-256 manifests in `C:\StoryVerse\_backups`.

## What changed versus V2
- **The complete reusable character system** (`src/videos/school/kit/` and `src/videos/school/char/`):
  - 15 bodies, 15 heads, 12 skin tones, 100 hairstyles, 22 hair colours, 60 expressions, 40 facial-hair styles, 79 hats, 524 outfits, 101 accessories, 30 footwear;
  - 150 premade characters (`characters/*.json`);
  - continuous multi-angle turning and 5 walk postures;
  - the R1 rig and motion (walk, run, sneak, turns, sit, push-ups, gestures, look-at, talking);
  - validators, and Character Agent helpers (`kit/agent.ts`).
- **The Wrong School cast** (19 characters) is rebuilt from the kit in `kit/stories/wrongSchool.ts`, keeping the V2 identities.
- **Staging** is in `kit/stories/stageV3.ts`. It keeps V2's choreography, positions, props, effects and beats, but every character is a rigged kit character: no V2 cards and no R1 fallbacks, including the push-up shot.
  - `inputProps { v2cast: true }` restores the V2 cards for A/B tests.

## Render
`render.bat` writes `out\the-wrong-school-v3.mp4` (1440x2560, 30 fps, H.264 CRF 16, with the V2 mix). Alternatively run `node scripts/render_v3.mjs 1`, which uses concurrency 1 for 8 GB machines.

## Checks
- `npx tsc --noEmit -p .`
- `npx tsx scripts/kit_validate.ts`: library counts and references.
- `npx tsx scripts/ws_cast_check.ts`: the story cast.
- `npx tsx scripts/story_check.ts`: every story frame — fallbacks, identity, foot locking, ground contact, pops.
- `npx tsx scripts/agent_compat_check.ts examples/new_story_lighthouse_bakery`: reuse for a new story.
- Review stills and clips: `node scripts/lab.mjs <jobs.json> <outDir>` (jobs with `"comp": "SchoolShort"`); sheets: `node scripts/sheet.mjs`.
