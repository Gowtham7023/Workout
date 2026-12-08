# PHASE 8 - Targeted component selection (2026-12-02)

Method: static, targeted source reads only (no execution, no renders, no installs, no repeat measurements). Nothing was run, so every "implemented" below means code is present and was read, not that its output looks good. Output quality is UNVERIFIED for all three engines.
Location note: saved in C:\StoryVerse\_research (C:\StoryVerse_research cannot be granted to this session). Phase 4-7 evidence was read from here (references\reports, references\analysis REF-01..05, visual-evidence). Not re-analysed.
Licensing: V1/Mr. Omix MIT; Style Short MIT (+OFL fonts); Version Six NO LICENSE FOUND -> its code must not be copied into a distributable engine. "Adapt" below for Version Six means re-implement from the documented method and measured numbers, not copy.

## Engines at a glance (files read)
- V1 (jensen-short/.../school): toon.ts 1087 lines (Canvas2D Pen, bodyFront/bodySide, 14ish expressions), cast.ts 368 (camera-facing billboards, blinks), story.ts 250 (CAMS keys, kicks, DOF), world.ts 709 (one DirectionalLight, 4096 shadow map, hemisphere light), lights.ts 63. React 19, r3f 9.8, three 0.187.
- Version Six (animated-shorts-kit code/src/engine): chars/ (charparts 740, rig.tsx 435; faceLight.ts is a 7-line stub) and chars_full/ (faceLight 164 lines), look/premium.ts 296, camera/camera.ts 299 + takes_api, check/ (logic 45, framing 190, gates 60), kits/downtown + grocery. React 18, r3f 8, tsx.
- Style Short (kit/src/engine): cast.ts 1230, core.ts 361 (render core), paint.ts 708 (PAINTERS), sky.ts, vfx.ts, fx2.ts, fireball.ts. React 19, three 0.187, Remotion 4.0.530, TS 5.8.

## Priority components

### 1. Character appearance, proportions, rigging
- V1: single camera-facing Canvas2D card per person, front/side bodies drawn with a Pen; stick limbs, bean head; movement = card bob/lean/walk cycle phase. No skeleton.
- Version Six: cut-out rig. Each body part painted once into its own texture and mounted on an alpha-tested plane; hierarchy root > hips > legs(thigh>shin>foot), torso > arms(upper>fore>hand), neck>head. 2-bone IK (armIK) for arms, action table (idle, walk, talk, push, point, cross, flex, shrug, slump, bounce, cheer, tired...), pose blending, blinks, sweat. Measured proportions in comments (outline 2.8% of head width, ball head h:w ~0.96).
- Style Short: same lineage as V1 (Canvas2D billboards): 10 faces, 19 arm gestures, hat/mustache/waistcoat options, bob, lean, squash, walk phase, blink. No skeleton or IK.
- Advantage: V6 gives real articulated limbs and IK (gestures that touch things); SS gives the largest ready gesture/face vocabulary in V1's own architecture.
- Limits: V6 rig depends on r3f 8 / React 18 and its own look.ts/staging; swapping it in means replacing V1 cast.ts/toon.ts wholesale (a rebuild). SS gestures are 2D card poses, not new proportions.
- Decision: V6 rig = ADAPT concept only, independently implemented (licence). SS cast.ts = ADOPT selectively (MIT) for gesture/face vocabulary mapped onto V1's Pen. Full rig swap = REJECT for now.
- Smallest test: 6 stills of 2 characters in V1 with 4 added SS-style arm gestures + 3 faces, same camera, compared with current; no engine changes outside a sandbox copy of cast.ts/toon.ts.

### 2. Directional lighting, shadows, visual depth
- V1: one shadow-casting sun (4096 map), hemisphere fill, two-tone toon shading, day/golden presets, DOF (lensblur), ink pass, bloom. Cards use fake contact shadow fxShadow/fxContact; actorShadow flag per light. No AO.
- Version Six premium.ts: patchToon() on MeshToon materials (sun cookie = broken soft sun patches, macro albedo variation, ground-contact darkening, toon specular/fresnel), AOPass (half-res depth-only SSAO + depth-aware blur + subject light pool), per-frame face light (chars_full/faceLight.ts: sun direction in card space, soft wrap ramp, analytic hat-brim shadow). Colour hue-aware vibrance.
- Style Short core.ts: ink lines, DOF, bloom (UnrealBloom), grade (exposure, lift, gain, sat, warm, contrast), shadow map PCF, motion-blur subframes and crossfades. No AO, no face light found.
- Advantage: V6 is the only one with AO, sun cookie and per-frame face light; these are exactly the missing depth cues. Measured gap: V1 brightness 0.63 vs refs 0.41 (grade/exposure issue, not only AO).
- Limits: V6 targets MeshToon, V1 uses its own shade.ts materials; AO pass uses `postprocessing` Pass API (V1 already uses postprocessing 6.39.6, compatible). Cost: extra pass at 2K render.
- Decision: AO + sun cookie + face light = ADAPT as independent implementation (licence); SS grade parameter set = ADOPT as reference for exposure/lift/contrast tuning (MIT).
- Smallest test: sandbox copy of V1; add depth-only AO pass and exposure/lift change; render 3 stills at scale 0.5 (frames from distinct shots); compare luma/contrast with the unchanged stills using existing measure outputs.

### 3. Environment richness, textures, detailed props
- V1: build.ts (705) kit props recoloured + paint.ts (720) Canvas2D painted textures with seams; one town/school set.
- Version Six: kits/downtown (street, town, townData) and grocery store (431 lines), 20-character library and environment docs. Set-specific (1930s street, grocery), not general.
- Style Short: paint.ts PAINTERS = procedural surface painters (tile-aware, boxUVs/planeUVs helpers), sky.ts, vfx/fx2/fireball effects, films/starter world.
- Advantage: SS procedural painters and sky are MIT and the same Canvas2D idea as V1 paint.ts; V6 kits are scene content, only useful if a story matches.
- Limits: SS painters styled for its own films; need recolouring to V1 palette. V6 kits unusable without licence.
- Decision: SS paint.ts = ADAPT (MIT, port 2-3 surface painters). V6 kits = REJECT (licence + scene-specific).
- Smallest test: one wall, one floor, one prop surface repainted with SS painters on a still of an existing V1 shot.

### 4. Camera direction and continuous transitions
- V1: CAMS keys with smootherstep glides 18-40 f, hard cuts on big jumps, creeping holds, flip kicks, crossfades (XFADE). Measured: 76% push-in vs refs 4.76%; handheld 19.8% vs 87.22% (classification, needs visual check).
- Version Six: camera.ts + takes_api: framing-driven setups (size ECU..EWS, az/el/fov, push, arc, crane, roll, settle), continuous takes with moves arc/pullpush/pan/dolly/whip, subject-fitting solver (solveFit), smoothing, kicks/whips/flashes.
- Style Short: no camera path system found in engine (camera appears per-film; Film.tsx only reads thumbnail camera) -> UNVERIFIED/absent.
- Advantage: V6 describes camera by subject and shot size, and solves position; useful for travel-instead-of-cut grammar.
- Limits: tied to V6 staging/charPts (rig FK points). Cut alignment (48.4% vs 94.1% on word starts) is a story.ts timing issue, fixable without any engine.
- Decision: V6 take model = ADAPT as independent implementation of a few moves (pullpush, dolly, arc) in V1 story.ts; word-aligned cuts = IMPLEMENT independently from words.json (no external code needed). SS camera = nothing to adopt.
- Smallest test: re-time cut frames of one V1 shot sequence to nearest word starts (data change only in a sandbox story.ts), plus one arc move; render a 5 s clip at scale 0.5.

### 5. Facial expressions and gestures
- V1: 14 expressions (Expr type), blinks 0.5-2.3 s, reaction timing 0-3 f before words.
- V6: Expr includes happy, fake, sad, smirk, worried, surprised, closed, wink, angry, smug, tired, proud; face light on head.
- SS: 10 faces and 19 arm gestures (point, hammer, shrug, cough, knock, flail...).
- Decision: SS gestures/faces = ADOPT selectively (MIT); V6 list = idea source only.
- Test: shared with component 1.

### 6. Logic, collision, framing checks
- V1: only generic QA (short_qa.py in skill: black/white/frozen/pop frames, loudness). No logic or framing checker.
- Version Six: check_logic.ts (person/person, person/car, solids, props, per-frame footprints), check_framing.ts (CROP, HANDS, FEET, SIZE, OFFC, OCCL, CAMIN, CAPT, SIGN, EDGE, FGBLOCK; reprojects rig key points per frame), gates.ts (npm run gates). Strongest implemented checkers of the four.
- Style Short: none (only look/side/sheet/detail comparison scripts). reverse-video has measurement, not gates.
- Limits: both V6 checkers depend on V6 camAt, stage(), charPts and a story solids file; they cannot run on V1 as is.
- Decision: ADAPT as independent implementation: a V1 checker that projects V1 camera and character card bounds per frame (CROP, CAMIN, OCCL, SIZE) and checks character-character overlap on the ground plane. No licensed code copied.
- Test: run the new checker on existing V1 shot data (no render); manually confirm 5 flagged frames against stills.

## Component selection matrix
| # | Component | V1 | Version Six | Style Short | Decision | Licence risk | Isolated test |
|---|---|---|---|---|---|---|---|
| 1 | Character rig | 2D card, no skeleton | 3D cut-out rig + 2-bone IK | 2D cards, no IK | V6 idea: adapt (reimplement); SS: no change | V6 high | not first (large) |
| 2 | Light/AO/depth | sun shadow, no AO | AO, sun cookie, face light, vibrance | grade + bloom, no AO | adapt V6 method (reimplement); SS grade ref adopt | V6 high | AO + exposure on 3 stills |
| 3 | Textures/props | painted textures | street/grocery kits | procedural painters + sky | SS adapt; V6 reject | V6 high | 3 surfaces repainted |
| 4 | Camera | keyed glides | takes + solveFit | none found | reimplement moves + word-aligned cuts | V6 high | retimed cuts + 1 arc |
| 5 | Faces/gestures | 14 expr | 13 expr | 10 faces, 19 gestures | SS adopt selectively | none | 4 gestures, 3 faces |
| 6 | Checkers | generic QA | logic, framing, gates | none | reimplement for V1 | V6 high | run on shot data, no render |

## Dependencies and compatibility
- React 19 (V1, SS) vs 18 (V6); r3f 9.8 (V1) vs 8.18 (V6); TS 7.0.2 (V1, V6) vs 5.8.2 (SS); Remotion 4.0.548 (V1) vs 4.0.545 (V6) vs 4.0.530 (SS). V6 premium AO uses `postprocessing` (V1 has 6.39.6, compatible in principle, UNVERIFIED).
- Captions: SS Captions.tsx conflicts with the no-captions rule; ignore.
- V1 characters are 2D cards on the NOINK layer, so any 3D-rig or per-material pass must respect that layer contract.

## Recommended first isolated visual test
Test L (lighting/depth, priority 2): in a sandbox copy of V1 only, add (a) a depth-only SSAO pass written from scratch, (b) exposure/lift tuning toward the measured reference luma (V1 0.63 -> ~0.45-0.5), (c) a soft sun-cookie multiply on the sun. Render 3 stills at scale 0.5 (one day wide, one close-up, one golden), compare against unchanged stills with side-by-side sheet plus existing measure.py colour numbers.
Why first: lowest risk (post/material only), no character changes, directly addresses the largest numeric gap (brightness) and ChatGPT priority 2, and is easy to reject. Characters (priority 1) are the biggest payoff but the biggest rebuild; test them second with the SS gesture/face mapping before any rig work.
Pass criteria (proposed): non-ink p5 not crushed (>= ~0.2), median luma toward 0.45-0.55, visible contact darkening at walls/feet without halos on character cards, no new artefacts on NOINK cards.

## Caveats and unverified
- No code was executed; V6/SS image quality is unknown. V6 chars/faceLight.ts is a stub (full version in chars_full only).
- Camera/cut classifications from Phase 4-7 still need visual verification; they were not used as ground truth.
- Version Six licence: ask the author or choose independent implementation only.
- Style Short loop and reverse-video scripts were not re-inspected (out of scope).
