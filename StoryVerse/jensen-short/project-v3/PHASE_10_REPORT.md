# Phase 10: modular character system integrated into V3

**Status: Phase 10 and Phase 10B are COMPLETED AND ACCEPTED** (user approval, 2026-12-05).
- **Accepted final:** `out	he-wrong-school-v3-final.mp4`.
- **Original V3:** kept as `out	he-wrong-school-v3.mp4`.
- **Final checkpoint:** `C:\StoryVerse\_backups3-final-2026-12-05\` (3600 files, SHA-256 manifest verified).
- No further character changes. Phase 11 (environments) has not started.

**Output:** `out\the-wrong-school-v3.mp4`
- 1440×2560, 30 fps, 2085 frames, 69.5 s, H.264 CRF 16, about 119 MB.
- Rendered locally on Windows in 40 minutes at concurrency 1.
- SHA-256 `16f50f90a2a4a95bf3a62df690ee72066df189b409e5642f4af90343bc6862a4`.

## 1. Preservation
- **Final Phase 9H checkpoint:** `_research\experiments\modular-character-system-01\checkpoints\phase9h_final_2026-12-04\`. It holds 377 files with a SHA-256 manifest, re-verified after copying with 0 mismatches.
- **Review materials:** left in place in `review\phase9h_final_review\`.
- **V1:** verified against the Phase-1 manifest (`_backups\v1-the-wrong-school-2026-12-02.sha256`, 130 files): 0 mismatches before and after Phase 10.
- **V2:** a manifest was written before Phase 10 (`_backups\v2-pre-phase10-2026-12-04.sha256`, 33 files) and re-verified afterwards: all files unchanged.
- **P3_premium lighting:** `lighttest.ts`, `lights.ts`, `grade.ts`, `ao.ts`, `softshadow.ts` and the rest of the lighting code are byte-identical to V2.
- **Rig and motion:** the R1 rig, motion primitives, gestures and push-up primitive are carried over unchanged from the approved Phase 9H workspace.

## 2. What project-v3 is
- project-v3 is a copy of project-v2 with the complete character system added: `src\videos\school\kit\` and `src\videos\school\char\`, all 150 premade characters, the registry, validators, the Character Agent docs and example, and the sheet and lab tools.
- **Files that differ from V2:**
  - `School.tsx`: V3 staging becomes the default (`inputProps { v2cast: true }` gives the V2 cards for A/B tests). The lab-only lens hold applies only to lab cameras, so the story keeps its depth-of-field timeline.
  - `world.ts` and `cast.ts`: the Phase 9 hooks (staging override and the character system pass).
  - `Root.tsx`: adds the CharLab, KitSheet and CharSheet test compositions.
  - The render scripts (`render.bat` and `scripts\render_v3.mjs`) write the V3 file name.
- **Unchanged:** environments, buildings, terrain, props, cameras, narration, audio (the V2 and V3 audio streams are bit-identical: same MD5), story structure, timing and lighting.

## 3. Library counts in V3 (`scripts\kit_validate.ts`)
| Component | Count |
|---|---|
| Bodies | 15 |
| Heads | 15 |
| Skin tones | 12 |
| Hairstyles | 100 |
| Hair colours | 22 |
| Expressions | 60 |
| Facial hair | 40 |
| Hats | 79 |
| Outfits | 524 |
| Accessories | 101 |
| Footwear | 30 |
| Premade characters | 150 |
| Viewing angles | 4 (continuous turning) |
| Walk postures | 5 |

All mandatory minimums are met. There are no duplicates, unknown references, identical part sets or duplicate ids. TypeScript is clean. Nothing was removed or simplified.

## 4. The Wrong School cast (`kit\stories\wrongSchool.ts`)
All 19 story characters were rebuilt from registry parts only:
- Jensen, Brother, Uncle, Dad, Mom;
- Jensen (1993), Headmaster, Roomie;
- 5 tough kids, 3 students;
- the diner teen and 2 pals.

Each keeps its V2 identity: age, height, hair, hat, clothing colours and role. Each also gets a personality, which drives its walk posture. The cast passes the Character Agent checks (`scripts\ws_cast_check.ts`). Sheets: `review\phase10_comparison\ws_cast_lineup.png` and `ws_cast_gaits_1-4.png`, plus `review\cast\` turnarounds.

The staging (`kit\stories\stageV3.ts`) keeps V2's positions, props, effects (thought bubble, swirl, bubbles, chip burst) and expression beats, with these changes:
- Every character is a rigged kit character.
- The push-up shot uses the reusable push-up primitive.
- Walks use each character's posture.
- **Integration fixes found by the checks:**
  - Jensen's turn at frame 150 now eases over 10 frames instead of snapping.
  - The uncle's pointing arm lowers instead of vanishing.
  - On the bridge, the bullies face the lens as in V2. They had been turned away from camera.
  - The parents, whom V2 slid 1.8 m into place, now arrive with a short hurried run with planted feet.
  - Jensen's hair was changed to the fringe bob, because the mop-top hid his eyes at 3/4 angles.

## 5. Integration testing
| Check | Result |
|---|---|
| TypeScript | clean |
| Asset references, library validator | clean, counts as above |
| Story cast `checkDef` | 19/19 valid |
| Every story frame (`scripts\story_check.ts`, all 2085 frames) | no R1 or V2 fallbacks, no V2 card characters left, no identity changes, each staging key maps to one definition |
| Foot locking (planted ankle slide) | ≤ 0.2 mm on all walks and stands; 5.9 mm max during Jensen's eased turn. Shot 7 (bridge): the deck itself sways, so the feet move with it (expected). |
| Ground contact | no penetration, except −21 mm on the curved, swaying bridge deck in shot 7 |
| Bone stretching | 0.00 mm everywhere |
| Push-up | kit Jensen on the push-up primitive (`motion_pushup_shot10.png`, clip `v2_vs_v3_shots9-10_*`) |
| Walking and running | shot 5 chores, shot 11 parents, shot 14 students (`motion_*.png`) |
| Expression transitions, object interactions | suitcases, mop, brush, lunch swap, book, barbell, plate, mugs and napkin all re-staged; expressions follow V2's beats |
| P3 lighting compatibility, camera framing | full render reviewed on contact sheets: lighting, grading, depth of field and ink match V2 |

**Remaining pose snaps:** the pop detector still flags beat-change snaps:
- the bullies' laugh at the swing beat (frame 798);
- prop swaps at the diner beats.

These follow V2's "swap on the beat" staging, which is snappy in the reference style too.

**Framing:** the kit heads are proportionally larger than V2's cards. Close shots therefore read tighter: the diner teen at frame 1590, Jensen at frames 1300 and 2050. No face is cut off.

## 6. Comparison (`review\phase10_comparison\`)
- `v2_vs_v3_synchronized_full.mp4`: V2 and V3 side by side for the whole film, with audio, synchronized frame-for-frame.
- Three synchronized excerpts: arrival, lunch/barbell/push-up, diner.
- `contact_v1_v2_v3_a.png` and `_b.png`: the same 16 story frames in V1, V2 and V3.
- `closeups_v2_v3_1.png` and `_2.png`: 8 character close-ups.
- `motion_*.png`: walk, push-up, students walking, parents arriving (V2 vs V3 frame strips).
- `references_vs_v3.png`: the five reference videos and the Zonked video next to V3.
- `story_check.md`, `kit_validate_output.txt`, `ws_cast_check.txt`.

**Where V3 is better than V2:**
- Real rigged characters with planted feet replace flat cards.
- Characters turn continuously.
- Faces are richer and more expressive.
- Hats, glasses, moustaches, scars and clothing details are drawn consistently from every angle.
- The push-up is a real articulated motion.
- Walk postures differ by character.

**Where V2 holds up or V3 is weaker (honest):**
- V2's simple cards read very clearly at a glance. V3's larger heads make some close shots feel cropped tighter.
- Some V3 prop holds are less exact than V2's drawn props. For example, Jensen holds the barbell at chest height at frame 1300 where V2 showed it overhead.

**Versus the references:**
- The reference videos still have richer hand-finished costumes and props.
- They have more theatrical lighting setups (throne room, night interiors) and bigger staged comedy poses.
- V3 matches their character construction (bean bodies, line limbs, large heads, expressive faces). Its environments are V2's, unchanged by design in this phase.

## 7. Not done (by instruction)
No environment, building, terrain, prop, camera, narration, audio, timing or lighting changes.

---
# Phase 10B: final integration corrections (2026-12-05)

**Output:** `out\the-wrong-school-v3-final.mp4` (1440×2560, 30 fps, same duration and audio as V2/V3).
**Pre-correction backup:** `out\the-wrong-school-v3.mp4` is kept unchanged. A checkpoint is in `checkpoints\pre_phase10b_2026-12-05\`: the source plus a copy of that video, 75-file manifest, 0 mismatches.
- **Preserved:** V1, V2, the Phase 9H system, all asset counts (validator clean), P3 lighting, audio, timing and environments.

## Reusable additions (`char/motion.ts`, `char/rig.ts`, `char/props.ts`, `kit/render.ts`)
- **`overheadLift(B, P, k)`:** a two-handed press, rack → overhead lockout.
  - The grip is wider than the head.
  - The bar path bows forward so it clears the face.
  - Elbows bend out and down.
  - Knees dip to drive the lift, and the torso leans back at lockout.
  - Feet stay planted.
  - The face strains (pained expression, sweat, slight head squash).
- **`Pose.armStretch`:** cartoon arm reach. The kit's big heads sit above what the arms can reach, so a lift stretches the arms only as far as needed. Limbs stay connected, and the bone check accounts for the stretch.
- **Two-handed span props:** `barbellSpan()` and the `span` field on kit props. The bar is drawn between both wrists, behind the grips, so it stays attached to both hands.
- **`transition(a, b, t, tc, dur)`:** a stateless timed pose blend.
- **`handover(P, target, w)`:** both hands reach to a hand-off point.
- **`onSurface(P, map)`:** animate in a flat local frame, then map onto a moving, curved, sloped or uneven surface. Planted feet ride the surface.

## Story fixes (`kit/stories/stageV3.ts`)
- **Barbell (shot 9, about 43–45 s):** a full overhead press with the bar attached to both hands. Eased timing means the bar passes the face in about 2 frames and holds at the rack and at lockout.
- **Push-ups (shot 10, about 45–48 s):** the head now points to screen right as in V2. The body is re-centred so the head stays in frame through every rep.
- **Bullies' laugh (frame 795):** each bully now starts laughing at a slightly different moment (0.06 s apart), with a softer 0.32 s start instead of a 0.18 s one. Peak joint acceleration dropped from 200–217 to 57–87 mm/frame².
- **Lunch swap (frame 1172):** a real handover. Both characters reach toward each other and the lunches change hands at full reach.
- **Diner prop swaps (frame 1743):** they fall on a camera cut, so they are an intentional hard cut and were kept.
- **Rope bridge (shot 7):** Jensen walks with `onSurface` on the swaying, curved deck. Foot penetration went from −21 mm to 0 mm, and slide in the deck frame from 133 mm to 0 mm. `story_check` now measures the surface under each foot.
- **Framing:** the only real cropping was the push-up head, fixed by re-centring. The other close shots (diner teen, ending) frame the whole face, so no camera was changed.

## Validation
- TypeScript clean. Library validator clean, all counts unchanged. Cast 19/19 valid.
- `story_check` (all 2085 frames, `review\phase10_comparison\story_check_10b.md`):
  - no fallbacks or identity changes;
  - 0.00 mm bone drift;
  - no ground penetration;
  - planted-foot slide ≤ 0.2 mm everywhere except Jensen's eased turn in shot 1 (5.9 mm).
- The parents' run-in (frame 1487, about 245 mm/frame²) remains. It is foot impact during a 14-frame run, not a pose snap.
- **Previews:** `review\clips_10b\` holds the corrected clips for shots 7 and 9–10. Frame strips: `review\strip10c.png` (lift and push-up), `strip10b_hand.png` (handover) and `strip10b_bridge.png`.
- **Final render:** 2085 frames, 1440×2560, 30 fps, 69.5 s, 31.6 min. SHA-256 `2d058d43cc5d2ad9be5f2c5568c0be479adc0655235820e3c7866d38156aab6f`. The audio MD5 matches V2. V1 and V2 manifests were re-checked with 0 mismatches. Comparisons are in `review\phase10b_comparison\`.
