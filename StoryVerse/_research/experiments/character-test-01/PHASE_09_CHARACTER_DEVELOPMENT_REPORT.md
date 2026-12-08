# PHASE 9 — Character development (character-test-01)

**Status (2026-12-02):** You approved the R1 appearance and its validation is rendered. Integration into project-v3 waits for your review of the motion clips and the full video.

**Preservation:**
- V1 verifies 130/130 against its Phase-1 SHA-256 manifest.
- V2 (`project-v2`) has not been modified: its source and video are untouched.
- P3_premium lighting is unchanged inside this workspace.

Workspace: `C:\StoryVerse\_research\experiments\character-test-01`. All paths below are relative to it. The brief's `C:\StoryVerse_research` does not exist; the research root is `C:\StoryVerse\_research`.

## 1. Deliverables index

| # | Deliverable | Where |
|---|---|---|
| 1 | Reference character analysis | `REFERENCE_CHARACTER_ANALYSIS.md`, `analysis\reference_characters\` (annotated frames, sheets, metrics, scripts) |
| 2 | Architecture comparison and choice | `CHARACTER_ARCHITECTURE.md`, `analysis\architecture\SKILLS_CHARACTER_SURVEY.md`, `comparisons\arch\arch_r1_grid.png` |
| 3 | Design candidates | C1, C2, C3 (`sheets\r1`, `sheets\r2`); S1 (`sheets\r3`, `sheets\r4`); **R1, approved** (`sheets\R1_preview\`) |
| 4–5 | Selected design and design sheets | `sheets\R1_preview\R1_cast.png`, `R1_jen_turn.png`, `R1_bro_turn.png`, `R1_roomie_turn.png`, `R1_uncle_turn.png`, `R1_jen_faces.png`, `R1_jen_poses.png`, `R1_compare_jen.png` |
| 6 | Geometry and rendering system | `src\videos\school\char\` (`rig.ts`, `design.ts`, `draw.ts`, `actor.ts`) |
| 7 | Rig and procedural movement | `char\motion.ts`, `char\rig.ts`; validation in `measurements\rigcheck.md` |
| 8 | Expression and gesture library | `char\face.ts` (18 expressions, blinks, eye darts, talking), `char\motion.ts` `G` (gestures), `char\props.ts` |
| 9 | Interaction tests | `out\clips_lab_R1\` (9 clips), strips in `comparisons\motion_R1\` |
| 10 | Before and after images | `comparisons\R1_preview\story_V2_vs_R1.png` (11 story frames), `comparisons\shadows\walk_f545_feet_V2_vs_S1.png` |
| 11 | Animated comparisons | `comparisons\story_R1\sbs_V2_LEFT_R1_RIGHT_f*.mp4` (4 story ranges) |
| 12 | Improved story scenes and the full video | `out\clips_story_R1\`; **`out\full_R1\WrongSchool_R1_full_f0-2084.mp4`** (1440x2560, 2085 frames, 69.5 s, with audio); contact sheet `comparisons\full_R1\full_R1_contact.png` |
| 13–14 | Measurements, performance, RAM | `measurements\` (`rigcheck.md`, `design_numbers.md`, `temporal_R1.csv`, `lab_timings.csv`, `ram_R1.txt`) |

## 2. Reference findings (summary of `REFERENCE_CHARACTER_ANALYSIS.md`)
- **The references use the same figure type as V2.** Characters are about 3.3 heads tall, with round heads, bean bodies and thin limbs.
- **The gaps were elsewhere:**
  - costume detail (edge density 0.062 vs 0.038)
  - headwear (65 % of reference characters vs 14 % in V2)
  - curved limbs, with the far limb drawn lighter
  - acting and expression changes
  - one shadow per foot, not a single blob
  - a single blob that slid about 15 px under the planted foot
- **Construction is 2.5D** (medium-high confidence): 2D vector puppets as cards in lit 3D sets.
- **The look that matters:** large near-white circle heads, a thick dark outline, dot eyes with heavy brows, no nose, a compact costume-carrying torso, plain thin line limbs, and small dark hands and shoes.

## 3. Architecture: C, a "2.5D puppet"
A world-space 3D skeleton with two-bone IK is drawn per frame as a 2D inked character on a camera-facing card inside the 3D set.

| Option | Evidence | Result |
|---|---|---|
| B: two-view cut-out | `comparisons\arch` | three-quarter staging collapses to hard profiles |
| D: 3D meshes | prototype `char\mesh3d.ts`, same rig | cheap toy-3D look, far from the references |
| **C** | | **Selected.** It is the only option that keeps the reference look, gives continuous view angles from one rig, and plants feet in world space |

Licences:
- Version Six has no licence, so nothing was copied from it.
- Mr. Omix and Style Short are MIT.
- The new modules are original code.

## 4. Design rounds (accepted and rejected)

| Round | Design | Outcome |
|---|---|---|
| 1–2 | C1 refined bean, C2 clothed toon, C3 chunky | **Rejected.** Tube limbs and four-finger hands are too heavy and too far from the references. They are kept as `DESIGNS.C1`, `C2`, `C3`. |
| 3–6 | S1 calibrated to the measured targets (stick limbs with a colour core, skin-tone faces, noses) | **Rejected by you** ("not satisfied"). Its renders are kept: `out\clips_lab_r6`, `out\clips_story_r6`, `out\full_r6`. |
| 7–10 | **R1 reference style** | **Approved.** |

**R1 details:**
- 3.35 heads tall; the lead kid is 2.9.
- Near-white faces with a faint trace of each skin tone.
- Pure circle heads.
- No nose and no ears.
- Dot eyes; ring eyes only for shock and surprise.
- Heavy short brows.
- Rounded "D" mouths with a tooth band.
- An egg torso carrying all the costume detail.
- Plain dark line limbs, 0.06–0.065 of the head width, that emerge from behind the body edge.
- Small dark mitt hands and small dark shoes.
- Outline 0.05 of the head width.
- Headwear on 10 of the 19 characters.

**Cast:**
- All 19 characters keep their V2 identity and colour keys.
- Each wears original costumes and accessories; specific reference designs were avoided (§8.3 of the analysis).
- The Roomie's shirt was changed from off-white to grey-green so it no longer merges with the pale face.

## 5. Rig and motion: measured (`measurements\rigcheck.md`, design R1, 4 characters x 8 motions)

| Check | Result |
|---|---|
| Foot sliding while planted | max **0.24 mm** per frame (V2: about 15 px drift) |
| Ground penetration | **0** |
| Bone-length drift (stretching or disconnection) | **0** |
| Walk step period | **14–16 frames** (reference about 16) |
| Head bob in a walk | **0.074–0.088 head widths** (reference 0.06–0.09) |
| IK shortfall | ≤ 44 mm. The hand stops just short of an unreachable relaxed target; no visible artifact. |

**Primitives:**
- stand and idle, with breathing, weight shift and head drift
- walk, run and sneak along lines or arcs, with world-locked footfalls, heel and toe pivots, a 9° lean, twist, arm swing, and head squash and stretch
- turn in place, with the head leading
- sit
- look-at, with a gaze cheat toward the camera
- pose blending, with staggered re-plant steps
- 15 gestures: point, wave, shrug, think, explain, face-palm, akimbo, reach, two-hand hold, one-hand hold, carry, startle, slump, cheer, cross arms

**Faces:**
- 18 expressions in one continuous parameter space
- 2-frame swaps, like the reference faces
- blinks, eye darts, a talking generator, blush, sweat and tears

## 6. Validation renders (R1, 720p unless noted)
- **Lab clips** (`out\clips_lab_R1\`):
  - walk (two characters, one carrying a suitcase)
  - run on a curve
  - walk, stop, turn round, walk away
  - two-character conversation, with gestures, talking and expression changes
  - handing over an object (book) and setting down a suitcase
  - walking to diner stools and sitting
  - facial close-up through 12 expressions
  - wide group shot
  - door: walk, knock, turn and wave
- **Story clips** (`out\clips_story_R1\`) and V2/R1 side by side (`comparisons\story_R1\`), for four ranges:
  - shot 5: kids walking with props
  - shot 7: bridge walk
  - shots 9–10: room and dumbbell
  - shot 14: golden-hour walkers
- **Full video:** `out\full_R1\WrongSchool_R1_full_f0-2084.mp4`, rendered at 1440x2560 with audio.

**Temporal stability** (`measurements\temporal_R1.csv`). The story clips match V2:

| Story range | V2 frame-to-frame change | R1 | V2 global flicker | R1 |
|---|---|---|---|---|
| f521 | 0.0255 | 0.0249 | 0.0130 | 0.0127 |
| f1150 | 0.0116 | 0.0132 | 0.0016 | 0.0015 |
| f1838 | 0.0153 | 0.0154 | 0.0039 | 0.0034 |
| f820 | 0.052 | 0.057 | 0.0045 | 0.0048 |

- Popping events are identical to V2 in every range.
- The small d2 increases come from characters that now actually move: arm swing, head bob, gestures.
- In the static-camera lab clips, "pops" counts every expression or gesture change against a near-zero baseline, so it is not a flicker measure there. Global jitter is ≤ 0.0019 in every lab clip.
- Visual check of the strips found no limb breaks, no floating feet, no disconnected parts and no shadow jumps.

## 7. Performance and RAM
- **720p lab clips:** 222–377 ms per frame (V2 story at 720p: 246 ms).
- **720p story clips:** 252–340 ms per frame.
- **Full video at 1440x2560:** 596 ms per frame, 20.7 min. The V2 render took 17.7 min, so R1 costs about 17 % more, because each character's card is redrawn every frame.
- **RAM:** free memory was 2.4–3.1 GB throughout. Every render ran one at a time with concurrency 1. No processes were terminated.

## 8. Remaining limitations
1. **Shot 10 (push-ups) still uses the V2 card.** It has a beige V2-style face, visible in the full-video contact sheet. A push-up primitive was not built in this phase.
2. **Contact shadows on grass are subtle.** They are clear on floors and on the path.
3. **Hand props are 2D drawings in the hand frame.** Big props (suitcase, barbell) do not cast real world shadows by day.
4. **Character-to-character contact is reach and hand-over only.** There is no arm-around-the-shoulder; the card-per-character design means no true overlap of limbs between characters.
5. **The run is functional but not stylised.** It has no exaggerated lean or smear frames.
6. **Expression transitions are fast swaps.** That matches the references; there are no in-between mouth shapes.

## 9. Recommendation
Adopt **R1 with architecture C** as the StoryVerse character system:
- It matches the reference look you asked for.
- It keeps P3 lighting.
- It removes V2's foot sliding and single shadow blob.
- It adds full-body acting, reaching and gestures, and continuous turnarounds.

Integration into a separate `project-v3` is a straight port of `src\videos\school\char\` plus the hooks listed in `REVISIONS.md`. It waits for your approval.
