# REVISIONS - character-test-01 (Phase 9; sandbox only; V1 and V2 untouched)

Base: a copy of `C:\StoryVerse\jensen-short\project-v2` (approved P3 lighting). Its `src` was verified identical to V2 before any change.
The V2 `render.bat` is kept as `render_v2_ORIGINAL.bat.txt`, so the sandbox can never write V2's output file.
With no `{ lab }` / `{ cast9 }` inputProps, the sandbox renders exactly V2.

## Round 1 (architecture and first build)
- **NEW `src\videos\school\char\`:**
  - `rig.ts`: 3D skeleton and two-bone IK
  - `design.ts`: candidates C1, C2, C3 and the 19-character cast
  - `draw.ts`: 2D renderer
  - `face.ts`: expression space, blinks, darts, talk
  - `motion.ts`: stand, walk, run, sneak, turn, sit, look-at, gestures
  - `props.ts`
  - `actor.ts`: in-engine card and per-foot contact shadows
  - `lab.ts`: 9 lab scenes
  - `stage9.ts`: the whole story re-staged
  - `sheet.tsx`: design sheets
  - `mesh3d.ts`: architecture D prototype, kept as evidence only
- **`world.ts`:** added `WorldOverride` (cam / stage) and a `CharSystem` hook after `pool.flush()`.
- **`cast.ts`:** `Stage.chars?` type only.
- **`School.tsx`:**
  - `Inner` takes an `fOff` (frame offset)
  - inputProps `{ lab: { scene, design, arch, views } }` and `{ cast9: { design } }`
  - new `LabShort`
- **`Root.tsx`:** new compositions `CharLab` (1080x1920) and `CharSheet` (2400x1500).
- **Scripts:**
  - `sheet.mjs`, `lab.mjs` (stills, clips; `MUTED=0` gives audio)
  - `pairs.py`, `crops.py`, `grid.py`, `temporal.py`
  - `rigcheck.ts`, `designnumbers.ts` (built with esbuild into `out\`)

## Round 2 (bugs found on renders)
- **Hair cap ordering:** the contour now starts at the chin, so the hair region is contiguous (the fringe had been cutting across the eyes).
- **Faces:** layout moved lower (eyes at 0.12 R); faces are clipped to the head.
- **Bodies:**
  - a hip piece joins the thighs (tube limbs)
  - the torso is shorter
  - the trouser band no longer shows through T-shirts
  - relaxed hands use a closed shape
- **Engine:** heights matched to the V2 cards so story framing is unchanged; shadow proxies use a proper material.
- **Lab:**
  - camera framing fixed (portrait is narrow)
  - conversations "cheat" toward the camera
  - added `blendPose` with staggered re-plant steps

## Round 3-4 (calibrated to the reference analysis)
- **NEW design `S1`** (default):
  - 3.25 heads tall (lead kid 2.8 via `headK`)
  - stick limbs: an ink stroke with a narrow colour core along smooth arcs (`arc3`)
  - outline 0.058 HW
  - dot eyes 0.10 x 0.14 HW; shock eyes about 0.23 HW
  - small mitt hands
  - L shoes splayed outward when foreshortened
  - far limbs 40 % lighter
  - bean torso
- **Cast:** headwear on 10 of 19 (`beanie`, `flatcap`, `fedora`, `headband`, `bow`, `cap`); 3 or more costume accents each (`under`, `belt` + buckle, `suspenders`, `scarf`, `tie`, pockets); body widths varied with `bodyK`.
- **Motion:**
  - cadence-based steps (0.52 s per walk step)
  - the pelvis base is the double-support height plus a gentle bob (0.06-0.09 HW)
  - true hip reach, including pelvis twist
  - heel and toe pivots (no ground penetration)
  - head squash and stretch
  - walk lean of 9 degrees
  - gestures attack in 0.18 s
  - expressions swap in 0.07 s
  - feet splay outward by 18 degrees when standing
- **Face:** rounded "D" open mouth with a teeth band; visible sweat drop.
- **Gestures:** akimbo elbows point outward.

## Round 5-6 (motion validation)
- **Lab staging:** talk, object, sit and door re-staged; door now has knock, turn, wave; gaze is cheated toward the lens.
- **Sit:** feet stay planted (fixes 3-4 mm of slide).
- **Final renders:** all 9 lab clips, 4 story comparison clips (V2 vs S1) and the full story with S1 at 1440x2560.

## Round 7-10 (art-direction change: Ricks Clips reference look) - R1 APPROVED by the user
- design.ts:
  - NEW design R1 (+ fields pale, headRound, noEars, noNose, browK, shoeInk, torsoK; limb "ink"; handStyle "ink")
  - Roomie shirt colour changed to #c9cfc6
- draw.ts:
  - pale faces
  - circle heads
  - no nose / ears
  - heavier brows
  - plain ink limbs
  - arms emerge from behind the body edge (redrawn over the torso only when they come forward)
  - small dark mitts and shoes
  - deeper "D" mouths with a tooth band
- motion.ts: relaxed hands hang wider (clear of the wider torso)
- face.ts: happy is slightly more open
- sheet.tsx: turn and cast sheets scale to fit tall characters
- Defaults for { lab } / { cast9 } switched to R1
- Scripts: rigcheck.ts and designnumbers.ts default to R1
- Renders:
  - previews: sheets\R1_preview, comparisons\R1_preview, stills\R1_preview_engine
  - validation: out\clips_lab_R1, out\clips_story_R1, out\full_R1, comparisons\motion_R1, comparisons\story_R1, comparisons\full_R1
