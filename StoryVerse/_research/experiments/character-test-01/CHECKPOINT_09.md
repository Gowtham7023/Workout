# CHECKPOINT - Phase 9 character development (resume here)
Workspace: C:\StoryVerse\_research\experiments\character-test-01 (copy of project-v2, P3 lighting intact). V1 and V2 are untouched.
Note: the brief's path `C:\StoryVerse_research` does not exist; the research root is `C:\StoryVerse\_research` (same as earlier phases).

## Done (2026-12-02)
- [x] Workspace from project-v2 (src == V2 verified before changes). V2 render.bat kept as render_v2_ORIGINAL.bat.txt.
- [x] 9A reference character analysis (analyst agent): REFERENCE_CHARACTER_ANALYSIS.md + analysis\reference_characters\
- [x] 9B skills survey (surveyor agent): analysis\architecture\SKILLS_CHARACTER_SURVEY.md; licences: Mr. Omix MIT, Style Short MIT, Version Six none (not copied)
- [x] New character system in src\videos\school\char\: rig.ts (3D skeleton + 2-bone IK), design.ts (designs + cast specs), draw.ts
      (2D renderer), face.ts (expressions), motion.ts (locomotion with planted feet, gestures, look-at, sit, turn), props.ts,
      actor.ts (in-engine card + per-foot contact shadows), lab.ts (9 lab scenes), stage9.ts (whole story re-staged), sheet.tsx
      (design sheets), mesh3d.ts (architecture D prototype, evidence only)
- [x] Engine hooks: world.ts WorldOverride (cam / stage) + CharSystem; School.tsx inputProps { lab } / { cast9 }; Root.tsx CharLab + CharSheet
- [x] Round 1-2 renders: sheets\r1, sheets\r2, stills\lab_r1, lab_r2, story_r1, arch_r1; comparisons\story_r1, comparisons\arch
- [x] Architecture evidence: C (2D puppet drawn per frame on a 3D rig, card in the 3D set) selected over B (2-view cut-out) and D (3D meshes)

- [x] Rounds 3-4: design S1 calibrated to the reference targets (sheets\r3, sheets\r4, stills\story_r4); CHARACTER_ARCHITECTURE.md written
- [x] Rig validation: measurements\rigcheck.md (0 mm foot slide, 0 penetration, 0 bone drift; head bob 0.075-0.09 HW; step 12-16 f)
- [x] Design numbers vs reference targets: measurements\design_numbers.md
- [x] Round 5 lab clips: out\clips_lab_r5 (strips: comparisons\motion_r5)

## In progress (round 6)
- Background chain: out\clips_lab_r6 (9 lab clips) -> out\clips_story_r6 (V2 vs S1, 4 ranges) -> out\full_r6 (full story S1, 1440x2560, audio).
  Logs: measurements\clips_lab_r6.log, clips_story_r6.log, full_r6.log; RAM: measurements\ram_r6.txt
- After it: render variants\sheets_final.json -> sheets\final; temporal metrics (scripts\temporal.py) on the clips;
  write PHASE_09_CHARACTER_DEVELOPMENT_REPORT.md; finish this checkpoint.
- If interrupted, rerun the missing step:  `node scripts\lab.mjs variants\<jobs>.json <outdir>` (full video needs `$env:MUTED="0"`).

## How to render
- Sheets: `node scripts\sheet.mjs variants\<jobs>.json sheets\<dir>`
- Lab / story stills or clips: `node scripts\lab.mjs variants\<jobs>.json <outdir>` (jobs: scene/design/frames, or comp SchoolShort + props {cast9:{design}})
- Set `$env:NODE_OPTIONS="--use-system-ca"` first. Concurrency 1. Check RAM first.

## 2026-12-02 - art-direction change (user): follow the Ricks Clips reference look closely
- [x] Round-6 chain finished before the note (S1 outputs kept: out\clips_lab_r6, out\clips_story_r6, out\full_r6). S1 is NOT the selected look.
- [x] New design R1 "reference style" in design.ts (+ draw.ts options: pale round heads, no nose/ears, heavy brows, plain ink limbs,
      small dark mitts and shoes, arms emerging from the body edge). Rig, motion, expressions, interactions, P3 lighting unchanged.
- [x] Preview renders for user approval:
      sheets\R1_preview\ (R1_compare_jen, R1_jen_turn, R1_bro_turn, R1_roomie_turn, R1_uncle_turn, R1_cast, R1_jen_faces, R1_jen_poses)
      comparisons\R1_preview\story_V2_vs_R1.png, comparisons\R1_preview\lab_R1.png; stills\R1_preview_engine\
- [x] User APPROVED the R1 appearance (2026-12-02).
- [x] R1 validation rendered: out\clips_lab_R1 (9), out\clips_story_R1 (4) + comparisons\story_R1 side-by-sides, outull_R1\WrongSchool_R1_full_f0-2084.mp4 (1440x2560, audio)
- [x] Measurements: measurementsigcheck.md (R1), design_numbers.md, temporal_R1.csv, lab_timings.csv, ram_R1.txt
- [x] PHASE_09_CHARACTER_DEVELOPMENT_REPORT.md written. V1 130/130 OK, V2 untouched.
- [ ] NEXT: user review of the R1 clips and full video. Only after explicit approval: create project-v3 (copy of project-v2 + srcideos\school\char\ + hooks in REVISIONS.md, R1 as default). Do not start other phases.

## R1 approved and validated (2026-12-02/03)
- [x] User APPROVED the R1 appearance.
- [x] R1 validation rendered: out\clips_lab_R1 (9), out\clips_story_R1 (4) + comparisons\story_R1 side-by-sides,
      out\full_R1\WrongSchool_R1_full_f0-2084.mp4 (1440x2560, audio)
- [x] Measurements: measurements\rigcheck.md (R1), design_numbers.md, temporal_R1.csv, lab_timings.csv, ram_R1.txt
- [x] PHASE_09_CHARACTER_DEVELOPMENT_REPORT.md written. V1 130/130 OK, V2 untouched.
- [ ] NEXT: user review of the R1 clips and full video. Only after explicit approval: create project-v3 (copy of project-v2 +
      src\videos\school\char\ + hooks in REVISIONS.md, R1 as default). Do not start other phases.

## Round 11 (2026-12-03): hair redesign + push-up fix (user feedback on R1)
- R1 preserved: variants\snapshots\R1_approved_src\ ; all R1 renders kept. New design R2 = R1 + hair v2 only (char\hair.ts, design hairV 2).
- Hair analysis (agent, partial: sheets/crops/metrics, no report written): analysis\reference_hair\sheets\hair_front.jpg, hair_34_side.jpg, hair_rear.jpg, hair_under_hats.jpg, ref_vs_R1_hair.jpg
- Push-up: reusable motion.ts pushup() (+ rig hand dir, head world turn); shot 10 now R2/R1 rig; numbers measurements\pushcheck.md (0 hand/toe slide, plank <=0.5 deg, elbow 160->52 deg)
- V2 fallback audit: comparisons\audit_R2_all_shots.png (2 frames per shot, none left)
- PREVIEWS FOR APPROVAL: sheets\R2_preview\ (hair_views_1..3, R2_cast vs R1_cast_before, R2_jen/roomie/girl0_turn), comparisons\R2_preview\
  (reference_vs_R2_hair.png, closeups_P3.png, story_R1_vs_R2.png, pushup strips), out\pushup_R2\ (lab + story shot 10 clips)
- [ ] WAITING for user approval of hair + push-up. No full video, no project-v3 before approval.
