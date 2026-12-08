# Checkpoint: Phase 10 (2026-12-04): V3 integration rendered, waiting for the user's review
- project-v3 = project-v2 + the complete approved Phase 9H character system. Details and evidence are in PHASE_10_REPORT.md.
- Output: `out/the-wrong-school-v3.mp4`, 1440x2560, 30 fps, 2085 frames, audio identical to V2.
- Preserved and verified: V1 (130-file manifest, 0 mismatches), V2 (33-file manifest, unchanged), and the Phase 9H final checkpoint (377-file manifest).
- Story cast: `src/videos/school/kit/stories/wrongSchool.ts`. Staging: `kit/stories/stageV3.ts`. Checks: `scripts/story_check.ts`, `scripts/ws_cast_check.ts`, `scripts/kit_validate.ts`.
- Disk note: Remotion temp browser profiles had filled the C: drive (16 GB in the experiment folders' `out/remotion-tmp`). They were cleared, and the v3 scripts now clear their temp folder at start.
- Not started: environment development or any later phase.

# Phase 10B (2026-12-05)
- Pre-correction checkpoint: `checkpoints/pre_phase10b_2026-12-05/` (75-file manifest verified). The original `out/the-wrong-school-v3.mp4` is kept.
- Corrections: overhead lift, push-up orientation and framing, eased laugh onset, lunch handover, surface-aware bridge walk. Details are in PHASE_10_REPORT.md.
- Final: `out/the-wrong-school-v3-final.mp4`.

# ACCEPTED (2026-12-05)
- The user approved the final corrected V3. Phase 10 and Phase 10B are completed and accepted.
- **Final V3 checkpoint:** `C:\StoryVerse\_backups3-final-2026-12-05\`
  - `project-v3/` is a full copy (3599 files, 532 MB) of the modular character system, asset libraries, reusable motion tools, source, documentation, validators, review evidence and both V3 videos. `node_modules` is not copied; restore it with `npm ci`.
  - `README.md` explains the contents.
  - `MANIFEST.sha256` (3600 files) was verified with 0 mismatches. The live project-v3 also matches it.
  - Video hashes: `C:\StoryVerse\_backups3-final-2026-12-05.sha256` (original V3 + final V3, both verified).
- **Re-verified at acceptance:** V1 (130 files, 0 mismatches), V2 (33 files, 0), the pre-10B checkpoint (75 files, 0) and the Phase 9H final checkpoint (377 files, 0).
  - **Phase 9H note:** that checkpoint's `README.md` had been overwritten on 2026-12-04, after its manifest was taken. The original was restored byte-identical from `project-v2/README.md` (same SHA-256). The overwritten notes are now in `CHECKPOINT_NOTES.md`, which has its own `MANIFEST_ADDENDUM.sha256`.
- The two V3 videos are set read-only (live and in the checkpoint).
- No further character changes. Environment work (Phase 11) waits for the user's separate prompt.
