# Phase 9B - Character architecture survey (three third-party skills)

Date: 2026-12-02. Method: static, read-only source reading on the local copies. Nothing was installed, executed or rendered,
so every quality statement below is **what the code is built to do**, not a verified visual result.

Roots read:
- Mr. Omix "cartoon-3d-short": `C:\StoryVerse\_research\skills\mr-omix` (paths below are relative to `templates\bridge\` unless stated).
  No copy was found under `C:\Users\HP\.claude\plugins` (searched 8-9 levels deep for `*cartoon*` and `toon.ts`); the local copy is
  the installed SKILL.md copy per PHASE_02_INVENTORY.md (same SHA-256).
- Version Six "animated-shorts-kit": `C:\StoryVerse\_research\skills\version-six\extracted\animated-shorts-kit` (paths below relative to
  `code\src\engine\` unless stated). **No licence. Described in prose only; no code, constants tables or function bodies reproduced.**
- Baptiste "style-short": `C:\StoryVerse\_research\skills\style-short-repo` (paths relative to `kit\src\` unless stated).
  `skills\style-short` is only the failed partial clone (contains a `.git` folder and nothing else).
- Prior notes: `PHASE_02_INVENTORY.md`, `PHASE_08_COMPONENT_SELECTION.md`, `SKILL_COMPARISON.json`.

---

## 0. Licence status (checked again for this phase)

| Skill | Licence file | Licence | Consequence for us |
|---|---|---|---|
| Mr. Omix | `skills\mr-omix\LICENSE` | **MIT** (copyright line names "Mr omi") | Code may be reused with the MIT notice kept. |
| Version Six | none in the ZIP; no licence or copyright header in any source file, SKILL.md, CHARACTERS.md or the preserved MASTER_PROMPT (grep for licen/copyright returned nothing) | **None / unverified** (all rights reserved by default) | Do not copy code, constants or structure verbatim. Techniques may be re-implemented independently from the prose below. |
| Style Short | `skills\style-short-repo\LICENSE` | **MIT** (copyright line names "FreshStack"); fonts under **OFL** (`kit\public\fonts\OFL-*.txt`) | Code may be reused with the MIT notice kept. |

---

## 1. Mr. Omix "cartoon-3d-short" (MIT) - redrawn 2D canvas cards (architecture A)

### 1.1 Construction method
- Each character is a **flat Canvas2D drawing redrawn per distinct pose** and shown on a **yaw-only billboard plane** in the three.js world.
  `cast.ts:1-5` (header), `cast.ts:61-64` (one `PlaneGeometry` of 600x1000 design units, 1000 units = 2.16 m, feet at y 975),
  `world.ts:432` (yaw = `atan2` toward the camera; optional fixed yaw/roll for the swing).
- Drawing library: the `Pen` class (`toon.ts:72-169`) wraps a 2D context with an optional rotation about a pivot (`P()`, `toon.ts:78-82`),
  ink-outlined polygons/ellipses, round-capped limb strokes, clip helpers and two shading fills.
- Only two body drawings exist: `bodyFront` (front / three-quarter, `toon.ts:447-605`) and `bodySide` (profile, `toon.ts:627-728`), plus a
  special `swingKid` (`toon.ts:731-745`). View choice per character is computed from the walk direction vs. the camera in `viewOf`
  (`cast.ts:162-166`: side view when the camera is more than ~55 deg off the walking axis; mirroring by camera-right sign; a
  foreshortening factor `fs` that scales the side-view stride).

### 1.2 Geometry generation
- Heads: superellipse "bean" contour with separate crown/jaw exponents, egg taper, one-sided bulge toward the facing side, tilt and soft
  3-harmonic noise (`blobPts` `toon.ts:200-213`); per-character seeded parameters (`headBlob` `toon.ts:216-222`).
- Torsos: the same blob generator with different exponents (`toon.ts:498-500`, side `toon.ts:679-681`); dresses as a wider blob (`toon.ts:546-553`).
- Limbs: single quadratic-curve strokes (`curve` `toon.ts:44-51`) with ink-dot hands (`toon.ts:533`) and short foot strokes (`footStroke` `toon.ts:442-445`).
- Builds: three proportion presets (adult/stout/kid, head:torso:legs ratios, `toon.ts:429-433`); outfits are data records (`toon.ts:17-21`, `53-70`).
- Hats/hair are drawn relative to the head blob, rotated with the head (`hatBehind`/`hatOn` `toon.ts:344-422`).

### 1.3 Articulation, skeleton, IK
- **No skeleton object.** Articulation is implicit inside the drawing functions: the upper body is drawn under a pen rotation about the hip
  (`toon.ts:494-496`), the head under a second rotation about the chin that composes with the torso rotation (`toon.ts:595-596`).
- **Two-bone IK** for legs in the side view: law-of-cosines knee solve (`ik` `toon.ts:616-620`), used in `bodySide` (`toon.ts:670`).
- Arms are 3-point curves (shoulder, elbow, hand) placed procedurally per mode/prop (`hang` `toon.ts:502-506`, prop cases `toon.ts:516-531`).
- **Hand targeting**: in `push` mode the hand is lerped toward a target given in final canvas units, with the lean rotation undone first
  (`toon.ts:692-702`); the world-side solver places the parent so straight arms reach the kid's back (`pushSpot` `cast.ts:404-408`).

### 1.4 Procedural poses, walk cycles, foot planting
- Modes: `march | stroll | stand | sit | fall` (front) and `march | stand | swing | push` (side), `toon.ts:435-440`, `607-613`.
- Front walk: body bob 2.5 % / 1.5 % of height at twice the step frequency, lowest at contact (`toon.ts:454`); foot lift by a clipped sine
  (`toon.ts:484-491`); torso weight-shift sway (`toon.ts:494`); counter-swinging arms (`toon.ts:507`, `516`, `531`).
- **Side walk with real foot planting** (`toon.ts:638-652`): the stance foot slides back at exactly walking speed (so it is fixed in the
  world), the swing foot follows a **cycloid** (leaves and lands at zero ground speed) with a sine lift; hip height is solved from
  leg length and the stance-foot offset (Pythagoras, with a 3.5 % mid-stance compression); toe pitch on the swing foot; lean 1-7 deg.
  Stride is 0.8 m at 2 steps/s, scaled by the view foreshortening (`cast.ts:268-270`).
- Action timing: hammer wind-up / hold / 1-frame strike keyed to dialogue (`hammerK` `cast.ts:374-382`); swing amplitude grows per push
  (`cast.ts:394-397`); expressions switch 2 frames before word onsets (`LEAD` `cast.ts:170`, `exprMarch` `cast.ts:227-239`).

### 1.5 Faces and gestures
- 14 expressions (`Expr` `toon.ts:229-230`) mapped by a table to **eye kind x2, brow inner/outer offsets, mouth kind** (`FACE` `toon.ts:234-249`).
- Eyes: 10 kinds (dot, lidded deadpan, slit, happy arc, dash, squeeze, shock with white, half-shock, spiral) `toon.ts:255-275`; a
  `look` term shifts pupils; eyelid state degrades eye kind (`halfLid`/`eyeKind` `toon.ts:250-252`).
- Brows: tapered strokes whose inner/outer heights come from the table (`taper` `toon.ts:188-193`, used at `toon.ts:316-318`).
- Mouths: 12 kinds incl. open "D" mouth with teeth band and tongue (`toon.ts:278-304`).
- Layout rule: features in units of 1 % head width, slid toward the facing side (`faceFront` `toon.ts:308-325`); profile face `toon.ts:328-339`.
- Blinks: 4-frame half/shut/shut/half pattern, random gaps 0.5-2.3 s, plus a forced blink over every expression swap to hide the pop
  (`LID`, `lidAt` `cast.ts:173-185`).
- Gestures are not a library; they are mode/prop branches (rifle, wave, ice cream, hammer, carried shako) inside `bodyFront`.

### 1.6 Animation system
- Pure function of time: `stage(id, t, ...)` (`cast.ts:429-453`) builds a list of placements for the shot; no keyframe tracks, no
  timeline object for characters. Easing is `smooth` from `story.ts`; camera keys live in `story.ts` (CAMS, glides).

### 1.7 Shadows / grounding
- Day: no real card shadow. Two **multiply-blended ground decals**: a tight dark contact pool and a soft tail stretched away from the
  sun, length about 1.6 m / tan(sun elevation), capped (`blob` `cast.ts:206-222`; textures `fxShadow`/`fxContact` `toon.ts:863-882`,
  `fxBlob` `toon.ts:902-909`). The blend material multiplies the ground (`blobMaterial` `cardshade.ts:81-85`); blob textures get no
  mipmaps so they do not fade at grazing angles (`cast.ts:103-106`).
- Golden hour: **real cast shadows from the card silhouette** via an alpha-tested `customDepthMaterial` (`cast.ts:75-77`) switched on by the
  light preset (`actorShadow` `lights.ts:10,20,29`; `world.ts:435`).
- Cards receive the world's sun shadow but only dim to a bright floor (`uCharShade`, `cardshade.ts:37`).

### 1.8 Materials, textures, outlines, lighting
- Outlines are **painted into the drawing**: plum ink, thick-thin ring whose width varies as 1 + k·cos(angle - thick side), thick side
  away from the light and toward the ground (`inkRing` `toon.ts:145-161`, `thickAngle` `toon.ts:225`). Cards live on the `NOINK`
  layer so the world's screen-space ink pass never outlines their quads (`ink.ts:8-9`, `29`; `cast.ts:81`).
- Painted light: a radial crescent on round shapes (`shadedFill` `toon.ts:124-132`) and a linear gradient along the light on torsos
  (`gradFill` `toon.ts:134-143`); measured shadow/lit ratios for skin and cloth (`toon.ts:12-14`).
- The 2D light angle is derived from the real sun projected on the card and **quantised to 45 deg** so poses share textures (`light2D` `cast.ts:156-159`).
- Card shader (`cardshade.ts`): `MeshLambertMaterial` patched in `onBeforeCompile` (`cardshade.ts:67-78`): scene light tint at a reduced
  share, luminance normalisation so faces read equally by day and golden hour, a **view-space side gradient toward the real sun**
  split into head and torso zones by UV, a lavender far-side tint, a slight top lift, and a golden-hour **inner warm rim** found by
  sampling the alpha a few pixels toward the sun (`cardshade.ts:19-59`).

### 1.9 Performance tricks
- **Canvas pool keyed by drawing**: every frame each character requests `(key, size, draw)`; identical keys share one canvas/texture;
  unused canvases go to a size-matched free list (`Pool` `cast.ts:29-57`; flushed once per frame `world.ts:455-457`).
- Keys are the JSON of the pose options with numbers **quantised to 1/120** (`fkey`, `q` `cast.ts:122`, `186`), so marching soldiers in
  step and with one of 7 head shapes share canvases (`seedOf` `cast.ts:128`).
- **Resolution tiers by camera distance** (1800x3000 down to 240x400 px, `tier` `cast.ts:130-131`).
- Frustum culling of placements (`world.ts:426`); effect cards share the same pool.

### 1.10 What it demonstrates for the architecture choice
A proven shipped look (the Bridge short) with the richest face library of the three, a real planted walk in profile and good grounding
decals. Weak points by construction: only front/side drawings, card flatness visible under camera orbit, every new pose is new drawing
code, lighting is faked by a shader that guesses where the head is from UV (`cardshade.ts:17-18`, `28-30`).

---

## 2. Version Six "animated-shorts-kit" (NO LICENCE) - articulated cut-out rig (architecture B)

Prose description only. Two variants ship: `chars\` (Lite) and `chars_full\` (Full); Full adds variable-width brush ink and a per-frame
face-lighting shader (`chars\faceLight.ts` is a 7-line no-op stub).

### 2.1 Construction method
- **Cut-out parts**: every body part (thigh, shin, foot, body "sack", upper arm, forearm, hand, head with painted hair, hat, eyes, brows,
  mouth, accessories, props) is painted **once** into its own small Canvas2D texture and mounted on a unit plane scaled to the part's
  metric size, with the plane offset so the part's pivot (anchor) sits at the group origin (`chars_full\charparts.ts:1-3`;
  part placement `chars_full\rig.tsx:361-363`). Units are metres.
- Each limb part is drawn as **two textures, an ink layer and a fill layer**; all ink layers sit slightly behind all fill layers so a
  bent joint reads as one continuous outlined stroke (`chars_full\rig.tsx:4`, `363`; ink/fill generation `chars_full\charparts.ts:297-309`).
- Character identity is data: a look record per character (outfit family, palette, hat, hair style, glasses, moustache, scale, head
  size) and a shape record (head superellipse exponent, jaw widening, shear, body lean, hat tilt) (`chars_full\charparts.ts:33-74`).
  20 characters are documented in `library\characters\CHARACTERS.md` and `characters.json`.

### 2.2 Geometry generation (inside the textures)
- Head outline: superellipse with jaw widening or narrowing, a shear for asymmetry and a forward chin in profile
  (`chars_full\charparts.ts:97-108`).
- Body: a parametric "sack" silhouette - top/middle/bottom half-widths along the height with sine/cosine blends, circular shoulder and hem
  corner rounding, a front belly bump, a curved hem (`chars_full\charparts.ts:110-131`); one silhouette family per outfit
  (`sackFor`, `chars_full\charparts.ts:367-381`).
- Limbs: tapered sticks with round caps built from a tiny primitive list (circle, stick, ellipse, tapered stick, polygon); the ink layer is
  the same primitives grown by the outline width (`chars_full\charparts.ts:278-330`). Hands come in four kinds (fist, open, point,
  thumb) and feet are wedge shapes per view (`chars_full\charparts.ts:331-349`).
- Tapered brush strokes along quadratic curves for brows, closed eyes, etc. (`chars_full\charparts.ts:77-90`).

### 2.3 Skeleton, joints, hierarchy, IK
- Explicit **scene-graph hierarchy** of three.js groups (`chars_full\rig.tsx:2-3`, built at `420-449`):
  root (position, yaw to the camera, mirror and squash scale) > hips (height solved from the legs) > two legs (thigh > shin > foot) and
  torso (lean/tilt) > body, two arms (upper arm > forearm > hand > optional prop), neck > head > face group (eyes, brows, mouth,
  accessories) + hat + sweat.
- A metric skeleton of named segment lengths and pivot offsets (`chars_full\charparts.ts:8-16`); per-character scale multiplies it.
- Joint rotations are only about the screen-facing axis (2D rotations in the card plane). Front-view leg "lift" is faked by scaling the
  thigh's height (foreshortening) instead of rotating out of plane (`chars_full\rig.tsx:396`).
- **Two-bone analytic IK** (law of cosines, reach clamped to the valid range, elbow side selectable) (`chars_full\rig.tsx:45-51`), wrapped
  for arm targets in the torso frame (`chars_full\rig.tsx:79-82`). Used for:
  - gripping a world object with both hands: the handle points are **slid along the camera ray onto the character's billboard plane**
    so hand and object coincide on screen (billboard parallax correction), converted into the hip/torso frame, then solved; the IK result
    is blended with the action's own arm pose by a weight (`chars_full\rig.tsx:244-268`);
  - carrying: forward kinematics of the hand, and only if a carried basket would go through the floor, IK lifts the hand just enough
    (`chars_full\rig.tsx:272-290`).
- Ground solve: hip height is set so the lower foot touches the floor, computed from the leg angles each frame (`chars_full\rig.tsx:390-392`).
- The same FK is re-implemented in the camera module to project key points (head, eyes, mouth, hands, feet) for the framing checker
  (`camera\camera.ts:26`, `41`).

### 2.4 Procedural poses, walk, foot planting
- A **pose record** of scalar channels (body offset, squash, lean, tilt, torso stretch, shoulder lift, head roll/height, face turn,
  gaze x/y, brow lift, hat lag), per-limb joint-angle triples, hand shapes, expression, viseme, blink, sweat, prop swing
  (`chars_full\rig.tsx:53-64`).
- **Action library**: 21 named actions, each a pure function of (frame, time, frames-since-start, per-character seed, view, pace)
  returning a pose (`chars_full\rig.tsx:11-12`, `123-238`): idle, walk, tired walk, talk, push, pull, point, cross arms, flex, shrug,
  slump, bounce, cheer, tired, wink, look-side, think, present, proud, eureka, wave. Gestures pop in with a back-out (overshoot) ease
  or a smoothstep over a few frames.
- **Idle is layered life**: breathing (torso stretch, shoulder and head lift) on a slow sine, a slower weight shift, a head bob, arms
  following the breath with a phase lag, occasional random glances, per-character phase offsets (`chars_full\rig.tsx:90-102`).
- Walk: in profile, hip swing by sine, knee flexion peaking in swing, ankle flick at toe-off, counter-swinging arms with elbow bend, a
  forward lean and head bob; in front view, alternating foreshortened leg lifts with lateral sway and tilt; plus a vertical spring at
  the passing position, hat lag (follow-through) and torso stretch (`chars_full\rig.tsx:84-88`, `103-122`).
- **Foot planting is only vertical**: the ground solve keeps the lowest foot on the floor, but the cadence is a parameter independent of
  ground speed (default pace in `computePose`, `chars_full\rig.tsx:299`), and I found no stride-to-velocity lock, so horizontal foot
  sliding is possible (unverified, not rendered).
- View selection is automatic from the character's velocity relative to the camera: mostly lateral motion gives the side view (mirrored
  by direction), toward the camera front, away back (`chars_full\rig.tsx:374-382`); velocities come from finite differences of the staged
  positions (`render\Video.tsx:180`, `197`).
- Sitting overrides legs and re-seats the hips at chair height (`chars_full\rig.tsx:308-310`).

### 2.5 Faces, gestures, animation system
- 16 expressions map to an (eye kind, brow kind, mouth kind) triple (`chars_full\charparts.ts:653-665`). Eye kinds include a lidded deadpan
  default, dots, wide eyes with whites, half-closed, tired, happy arcs, closed, wink and a blink frame; eyes with whites take a
  quantised pupil offset baked into separate textures (`chars_full\charparts.ts:669-692`). Brows are tapered wedges in six attitudes
  (`chars_full\charparts.ts:694-708`). Mouth textures are keyed by mouth kind **and** one of four visemes (`chars_full\charparts.ts:709+`).
- Face features are **separate layers** on a face sub-group: a three-quarter "turn" slides the features sideways and compresses them
  horizontally; gaze moves pupils/eyes and brows by different amounts (parallax) (`chars_full\rig.tsx:434-440`).
- **Gaze targeting**: a world point or the camera drives pupils, face turn and a head roll; when no target is given, a seeded default
  turn keeps faces from being dead-front symmetric (`chars_full\rig.tsx:311-320`).
- Talking: pseudo-random visemes changing every few frames, plus small head nods and brow pops (`chars_full\rig.tsx:292-296`, `305`).
- Blinks: per-character period and phase, occasional double blink (`chars_full\rig.tsx:74-77`).
- **Animation system**: everything is a deterministic pure function of the frame. A per-character schedule of (start frame, action,
  expression) is resolved each frame, and the previous action is **cross-faded** into the new one over a few frames by blending all
  numeric channels and joint angles with a smoothstep weight (`seq` `chars_full\rig.tsx:30-34`, `blend` `65-71`, use `301-304`).

### 2.6 Shadows / grounding
- A flat translucent dark ellipse under the root, scaled per character (`chars_full\rig.tsx:331-333`, `422`). No `castShadow` on any part
  (grep found none in either rig), so characters cast no real shadow.
- The Full face shader samples the sun **shadow map** on head and hat cards, so a face standing in a building's shadow darkens
  (`chars_full\faceLight.ts:117-123`).
- Grounding of the set itself (ground-contact darkening at wall bases, SSAO pass) lives in `look\premium.ts:1-8`.

### 2.7 Materials, outlines, lighting
- Parts use unlit alpha-tested basic materials, cached per texture key, tinted by a global mood colour; faces take only a small share
  of the tint so heads stay near-white; parts on the far side get a darker multiplier (`chars_full\rig.tsx:334-360`). All character
  planes are on a no-ink layer (`chars_full\rig.tsx:330`, `362`).
- Lite shading: a single baked cel band, made by multiplying the region inside a shape but outside the same shape shifted by an offset
  (`chars\charparts.ts:234`, used at `446`, `456`, `517`, `531`).
- **Full variable-width ink**: the part canvases' path and stroke methods are intercepted; each recorded path is resampled and re-drawn as a
  filled ribbon whose width depends on the outward normal against a fixed screen-space "heavy" direction (lower right), with a slow
  wobble, corner slimming, most of the width growing outward; open strokes taper to points. Mirrored rigs get separately cached
  textures so the heavy side stays screen-fixed (`chars_full\charparts.ts:134-246`, cache key suffix `252-260`).
- **Full per-frame face light** (`chars_full\faceLight.ts`): head and hat cards use a patched Lambert material only so three.js binds the
  sun shadow map. The vertex stage transforms the sun (or a practical lamp) into the card's own frame; the fragment stage
  reconstructs a **sphere normal from the head-centred UV** (an upright cylinder for hat crowns), applies a soft wrap ramp with a floor,
  a rim "ball form" falloff, an always-on chin falloff, the shadow-map visibility, and an **analytic hat-brim shadow** (ray from the
  surface point to a brim disc, penumbra widening with distance) plus under-brim sky occlusion; then mixes per-time-of-day lit/rim/
  cast/cast-rim colour multipliers (`chars_full\faceLight.ts:1-12`, `19-31`, `81-144`, `147-163`).

### 2.8 Performance tricks
- **Texture cache by part key** (part kind, view, expression, pupil step, viseme, mirror) - parts are rasterised once per run and reused
  across frames and characters (`chars_full\charparts.ts:248-260`).
- Posing is pure transforms of cached planes, so animation costs no rasterisation; material cache per key (`chars_full\rig.tsx:351-360`).
- Face light is computed in the shader instead of re-painting textures per light direction.
- Background extras are culled by distance from the camera (`render\Video.tsx:197`).

### 2.9 What it demonstrates for the architecture choice
The most complete articulated 2D rig of the three: real hierarchy, analytic IK used for object contact, an action library with
cross-fades, layered faces with gaze, and a credible way (sphere-normal-from-UV) to light a flat head from the real sun with real shadows.
Limits: still planar (front/side/back only; out-of-plane motion faked by scaling), no real cast shadow, no stride lock, and the licence.

---

## 3. Style Short (Baptiste, MIT) - redrawn 2D canvas cards (architecture A, single canvas per actor)

### 3.1 Construction method
- One `Actor` per character with **one 1024x2048 canvas** (512x1024 layout drawn at 2x for crisp lines) mapped on a billboard plane sized to
  the character's height in metres (`engine\cast.ts:67-76`, `91-106`). The canvas is **redrawn whenever the pose changes** (`draw`
  `engine\cast.ts:248-603`).
- Placement: yaw-only billboard toward the camera with optional horizontal flip (`place` `engine\cast.ts:163-171`).
- Character spec is data: body/shirt colours, hat kind and colour, hair, height, belly, moustache, apron, scarf, waistcoat, stripes,
  dots, blush, seed (`CastSpec` `engine\cast.ts:15-34`; docs `references\engine.md:128-147`).

### 3.2 Geometry
- Big circular head (about a third of the figure) with a heavy ink line (`engine\cast.ts:510-519`, `590-594`).
- Torso: a rounded vest path wider at the bottom with a belly parameter (`engine\cast.ts:405-421`), filled by `fillCloth`.
- Limbs: ink sticks as quadratic curves with ink ball hands and black ellipse shoes with a small highlight (`engine\cast.ts:268-296`, `368-389`).
- Hats drawn like shaded 3D objects with highlights (`hat` `engine\cast.ts:871+`).

### 3.3 Articulation, IK
- **No skeleton and no IK.** The whole drawing can lean about the feet, squash (area-preserving) and shake (`engine\cast.ts:259-264`);
  the head tilts about its centre (`engine\cast.ts:511-513`).
- Arms are a **gesture table**: for each of 19 arm poses the function returns hand position and an elbow control point per side, some
  animated by a phase (hammer, knock, flail, fan, cough, lantern) (`handOf` `engine\cast.ts:303-366`). Draw order (behind torso, in front,
  or over the face) depends on the gesture (`engine\cast.ts:396-403`, `505-508`, `598`).

### 3.4 Poses, walk, planting
- Walk: legs swing by a sine of the walk phase with a clipped-cosine foot lift, knee control point following (`engine\cast.ts:270-281`).
  The root slides along the ground at whatever speed the film moves it; **no foot planting** (cadence is set by the film, e.g.
  `walk: t * 1.7` in `films\starter\film.ts:196`).
- "Nobody is ever still": every placement adds a slow head tilt sway, lean sway, bob and a blink every 3.2 s on a per-actor phase
  (`alive` `films\starter\film.ts:290-301`).
- **Gesture blending**: `armsFrom` -> `arms` with a smoothstep weight `armsK` interpolates hand and elbow points, so arms move instead of
  snapping (`engine\cast.ts:46-48`, `370-378`; used in `films\starter\film.ts:174-196`).

### 3.5 Faces
- 10 faces (`engine\cast.ts:11`), each a hand-written branch drawing eyes, brows and mouth (`face` `engine\cast.ts:676-854`).
  Parameters: eye radii and a heavy straight **lid fraction** (`eyes(rx, ry, lid)` `engine\cast.ts:684-710`), brow inner/outer offsets,
  height and width (`engine\cast.ts:711-721`), mouth path per face. `turn` slides all features sideways (three-quarter head) and
  `look` moves the pupils (`engine\cast.ts:678-679`).
- **Lip sync**: `talk` overlays one of four mouth shapes on the face's own eyes/brows (`viseme` `engine\cast.ts:605-674`); the film picks
  shapes every 2 frames from word timings (`mouth(t)` `films\starter\film.ts:149`; rules `references\engine.md:142-144`).
- Extras: emanata stress lines (`engine\cast.ts:1092+`), cold breath puffs (`engine\cast.ts:1062+`), soot smudges, blush ovals
  (`engine\cast.ts:546-588`).

### 3.6 Shadows / grounding
- **Real cast shadows** from the card: `castShadow = true` with an alpha-tested depth material using the canvas (`engine\cast.ts:136-137`);
  PCF shadow map, updated per view (`engine\core.ts:68-70`, `303`).
- A soft radial contact blob on a separate layer just above the ground (`engine\cast.ts:138-148`, `165`).
- The card does not receive shadows (its material is unlit).

### 3.7 Materials, outlines, lighting
- **Unlit** custom shader: texture x mood tint, plus a warm side-rim term for fire light that warms without brightening
  (`engine\cast.ts:107-126`); the docs confirm cards "aren't lit by the scene" (`references\engine.md:71`).
- Painted shading only: a radial shade on the head on the side away from the turn (`engine\cast.ts:522-531`); cloth = base colour,
  a multiplied 64x64 seeded **weave pattern**, a light-to-shadow gradient and a screen-blended highlight (`fillCloth`
  `engine\cast.ts:217-246`, pattern `150-160`); dashed stitch lines and stripes (`engine\cast.ts:179-215`).
- Ink: painted strokes of constant width (16 px head, 12 px cloth, 18 px limbs). The card also carries a **flat camera-facing normal
  material** for the world's normal+depth ink pass (`engine\cast.ts:127-135`; swap `engine\core.ts:230-238`, pass `257-276`), so its
  silhouette can take part in the set's depth-edge ink.

### 3.8 Performance tricks
- Redraw skipped when the pose JSON equals the last one (`engine\cast.ts:249-250`).
- Drawn **once per frame, not per motion-blur subframe** (`films\starter\film.ts:285-286`).
- Mipmapped, anisotropic canvas texture to keep crisp lines at distance (`engine\cast.ts:97-101`).

### 3.9 What it demonstrates
A simpler card system than Mr. Omix with a better **gesture vocabulary and arm blending**, lip sync, real silhouette shadows and textured
cloth, but no articulation beyond lean/tilt, no foot planting, unlit cards, and a full-canvas redraw on almost every frame for moving actors.

---

## 4. Cross-skill technique matrix

| Topic | Mr. Omix (MIT) | Version Six (no licence) | Style Short (MIT) |
|---|---|---|---|
| Construction | Canvas card per pose, front + side drawings | Cut-out parts, each a cached canvas plane, three.js group hierarchy | One canvas per actor, redrawn per pose |
| Skeleton | Implicit pivots in drawing code | Explicit hierarchy, metric bone lengths | None |
| IK | 2-bone legs (side view); hand target lerp | 2-bone arms/legs, world-object grip with billboard-parallax fix, conditional carry IK | None |
| Walk / planting | Front: bob/lift; side: cycloid swing + planted stance + solved hip | Sine cycles, hip ground solve, no stride lock | Sine legs, no planting |
| Gestures | Mode/prop branches | 21 actions + cross-fade blending | 19 arm poses + smoothstep arm blending |
| Faces | 14 expr; 10 eye, 12 mouth kinds; table-driven; blink hides swaps | 16 expr; layered eyes/brows/mouth; visemes; gaze target; face turn | 10 faces; lid fraction; 4 visemes over any face |
| Animation | Pure function of t; per-shot stage | Pure function of frame; action schedule + blend | Pure function of t; per-shot act() |
| Shadows | Multiply contact + sun-tail decals; real card shadow at golden | Flat blob; face samples shadow map | Real card shadow + soft blob |
| Lighting | Painted crescent (45 deg quantised) + side-gradient shader + rim | Unlit tinted parts; Full: sphere-normal face shader with brim shadow | Unlit, tint + fire rim |
| Ink | Painted thick-thin ring away from light | Full: path-intercepted variable ribbons, screen-fixed heavy side | Painted constant width; flat normal for world ink |
| Perf | Keyed canvas pool, quantised keys, distance tiers | Part texture cache, transforms only | Skip redraw if unchanged; once per frame |

---

## 5. Reusable techniques (what we may take)

From MIT sources (may adapt code with attribution; independent rewrite still preferred for fit):
1. Keyed canvas pool with size-matched free list and quantised pose keys; resolution tiers by distance (Mr. Omix `cast.ts:29-57`, `122`, `130-131`, `186`).
2. Superellipse bean contour with crown/jaw exponents, egg taper, facing-side bulge, seeded noise (Mr. Omix `toon.ts:200-222`).
3. Thick-thin ink ring with the heavy side derived from the light (Mr. Omix `toon.ts:145-161`, `225`).
4. Planted side walk: cycloid swing foot, stance foot fixed in the world, hip height solved from leg length (Mr. Omix `toon.ts:638-652`).
5. Expression = table of (eye kind, brow offsets, mouth kind); blink over expression swaps (Mr. Omix `toon.ts:234-253`, `cast.ts:173-185`).
6. Multiply-blend contact pool + sun-direction shadow tail decals; no mipmaps on blob textures (Mr. Omix `cast.ts:206-222`, `cardshade.ts:81-85`).
7. Card silhouette shadows through an alpha-tested custom depth material (Mr. Omix `cast.ts:75-77`; Style Short `engine\cast.ts:136-137`).
8. Card shading shader: scene tint with luminance normalisation, sun-side gradient, alpha-probe rim (Mr. Omix `cardshade.ts:19-59`).
9. Gesture table of hand/elbow targets with smoothstep blending between gestures (Style Short `engine\cast.ts:303-378`).
10. Viseme overlay that keeps the expression's eyes/brows (Style Short `engine\cast.ts:605-674`; `films\starter\film.ts:149`).
11. "Alive" layer of per-actor sway, bob and blink on independent phases (Style Short `films\starter\film.ts:290-301`).
12. Weave pattern multiply + gradient + screen highlight for cloth (Style Short `engine\cast.ts:217-246`).
13. Flat camera-facing normal material so cards join the world's depth/normal ink pass (Style Short `engine\cast.ts:127-135`).

From Version Six - **concepts only, to be implemented independently from this prose, no code or constants copied**:
14. Cut-out rig as a group hierarchy of pivot-anchored planes, ink and fill layers per limb with all inks behind all fills.
15. Analytic two-bone IK for arms and legs with elbow-side choice and reach clamp (a textbook algorithm; we write our own).
16. Hand-to-world-object contact on a billboard rig by projecting the target along the camera ray onto the character plane before IK.
17. Ground solve: hip height from the lowest foot each frame (we should add a stride/velocity lock on top).
18. Action functions returning a pose record; a schedule of (start, action, expression) with cross-fade blending of all channels.
19. Layered idle: breath, weight shift, lagged arms, random glances, per-character phase.
20. Layered face sub-group with feature slide for three-quarter turn and gaze-driven pupils/head roll; seeded non-frontal default.
21. Lighting a flat head card as a sphere: normal from head-centred UV, sun moved into card space, soft wrap ramp, chin falloff,
    shadow-map lookup, analytic hat-brim shadow.
22. Variable-width outline by re-drawing recorded paths as ribbons with a screen-fixed heavy direction (a general NPR technique).
23. Automatic view (front/side/back) from velocity relative to the camera.

---

## 6. Architecture comparison for our engine

Context: stylised cartoon Shorts, characters inside an inked three.js world with soft shadows, AO and colour grading; the measured
reference style (Mr. Omix `references\reports\characters.md:1-24`, SKILL.md "2D characters in a colourful 3D world") is **flat
inked 2D-looking characters**.

Scores 1-5 (5 = best; for implementation complexity 5 = easiest). Static judgement from the code, no renders.

| Criterion | A: improved 2D cards | B: articulated 2D cut-out | C: hybrid 2.5D | D: stylised full 3D |
|---|---|---|---|---|
| Visual quality (vs the flat-ink target) | 4 | 4 | 3 | 2 |
| Expressiveness (faces, acting) | 5 | 4 | 4 | 3 |
| Pose flexibility | 2 | 4 | 5 | 5 |
| Camera-angle flexibility | 2 | 2 | 4 | 5 |
| Movement quality | 2 | 4 | 4 | 5 |
| Lighting compatibility (shadows, AO, grade) | 2 | 3 | 4 | 5 |
| Consistency (on-model across shots) | 3 | 5 | 4 | 4 |
| Reusability (new characters/actions) | 2 | 5 | 4 | 4 |
| Performance | 3 | 5 | 4 | 3 |
| Implementation complexity | 4 | 3 | 2 | 1 |
| **Total (unweighted, /50)** | **29** | **39** | **38** | **37** |

### A - improved 2D character cards (redrawn canvas per pose)
- Evidence: Mr. Omix (shipped) and Style Short both use it.
- Strengths: best face/drawing control and the richest expression sets (Mr. Omix 14 expressions with 10 eye and 12 mouth kinds;
  Style Short visemes); pixel-exact match to a 2D reference; cheap shadows via card depth material; easy for one-off acting beats.
- Weaknesses: only the views someone drew (front/side) - an orbiting camera exposes the flat quad; every pose is drawing code (Mr.
  Omix branches on mode/prop inside `bodyFront`); lighting must be painted and guessed by UV zones (`cardshade.ts:17-30`); poses
  between drawn states do not exist; rasterisation per pose change (pool helps for crowds in step, not for unique hero motion);
  Style Short cards are unlit and slide their feet.
- Best use: crowds and distant extras (shared canvases), quick inserts.

### B - articulated 2D cut-out characters (rigid parts with pivots)
- Evidence: Version Six rig (hierarchy, IK, 21 actions, blending, layered faces, face light); partial in Mr. Omix (implicit pivots, leg IK).
- Strengths: keeps the flat inked look; parts painted once so every character stays on model; any in-between pose, cross-fades and
  procedural layers (breath, gaze, follow-through) for free; IK lets hands touch props; transforms only, so cheapest per frame; new
  characters are data records.
- Weaknesses: still planar - front/side/back switches pop and steep or orbiting cameras reveal it; out-of-plane limb motion has to be
  faked (scale foreshortening); joints need the ink-behind-fill trick; lighting needs per-part shader tricks (V6 only did it for heads);
  no real cast shadow in V6 (easy to add with depth materials as in A); horizontal foot slip unless we add a stride lock.

### C - hybrid 2.5D (dimensional body parts with articulated joints)
- Evidence: none of the three ships it, but both lighting approaches above are **workarounds that fake volume on flat cards**
  (Mr. Omix UV-zone side gradient, V6 sphere-normal-from-UV face shader with brim shadow). C makes that volume real: simple
  low-poly or SDF-like body parts (bean torso, capsule limbs, sphere head) with toon ramps that receive the real sun, shadow map, AO
  and world ink pass, plus 2D-drawn face layers (decals or a face card) and the B-style hierarchy/IK/action system.
- Strengths: real lighting, contact shadows and AO; camera can orbit; limbs move out of plane; the same rig/action ideas as B apply.
- Weaknesses: highest risk of losing the flat 2D charm (reference measurements reward flat fills and painted thick-thin ink);
  face-on-volume mapping and ink on volumes need careful NPR work; more code than B.

### D - stylised full 3D
- Evidence: none of the three uses it; all three deliberately chose 2D characters for this style.
- Strengths: maximum camera, pose and lighting compatibility; standard skinning and animation tooling.
- Weaknesses: no modelling pipeline in a code-only engine (procedural meshes and skinning by hand), hardest to hit the reference's 2D
  faces and thick-thin ink, highest authoring cost per character, biggest risk of a "cheap 3D" look.

### Ranking and recommendation
1. **B - articulated 2D cut-out (recommended core).** Highest total; it matches the flat-ink reference look while fixing A's biggest
   problems (pose flexibility, consistency, reuse, per-frame cost). Build it independently, informed by V6's ideas (techniques 14-23)
   and MIT pieces from Mr. Omix and Style Short (bean contour, thick-thin ink, expression tables, viseme overlay, gesture blending,
   contact decals, card depth shadows). Add what V6 lacks: real silhouette shadows, a stride lock for planted feet (Mr. Omix's
   cycloid/stance method), sun-aware shading for torso parts, not only heads.
2. **C - hybrid 2.5D (upgrade path, test second).** Nearly tied on points and stronger on lighting and camera; worth a focused test of
   a volumetric head and torso inside the B rig (B's hierarchy, IK and action system carry over unchanged) to see whether real
   shading and AO beat the flat look in our world.
3. **A - improved 2D cards (keep for crowds/LOD).** Proven but a dead end for hero acting; keep Mr. Omix's keyed pool as the far-LOD and
   crowd renderer.
4. **D - stylised full 3D (not now).** Best technical flexibility but highest cost and the furthest from the target style.

Suggested smallest test (not run): one hero character built as B (cut-out, own code) and one with a C head/torso, same shot, same light,
side-by-side against a Mr. Omix card still; judge faces, joints, shadows and a 45-degree camera orbit.

---

## 7. Caveats
- Static reading only; no image quality is verified for any skill. V6's Full tier and Style Short's renders were never seen.
- Version Six content above is described at the algorithm level from reading; nothing from it was copied into this file.
- Line numbers refer to the local copies listed at the top and will drift if those copies change.
