# CHARACTER ARCHITECTURE (Phase 9B)

Workspace: `C:\StoryVerse\_research\experiments\character-test-01`. All paths below are relative to it.

## 1. What exists today (investigated source)

| Engine | Character construction | Rig / IK | Faces | Grounding | Licence |
|---|---|---|---|---|---|
| **Our V2** (`src\videos\school\toon.ts`, `cast.ts`) | Canvas2D drawing redrawn per quantised pose and shown on a camera-facing card. Superellipse "bean" head and torso. Single-stroke limbs with straight segments. Ink-dot hands, stroke feet. | No skeleton. Fixed per-mode poses (march, stroll, stand, sit, fall). The side walk uses a 2-bone knee solve and a cycloid swing foot. | Table of 14 expressions; expressions swap only at blinks. | One contact blob under the hips plus a fake "tail". At golden hour the card casts its own shadow. | Ours (it derives from Mr. Omix, MIT) |
| **Mr. Omix "cartoon-3d-short"** | Same lineage as V2: billboard canvas cards with a pose-keyed canvas pool and distance tiers. | Hip and chin rotations; knee IK only in the side walk. | Expression table. | Multiply decals; real silhouette shadows at golden hour. | MIT |
| **Version Six "animated-shorts-kit"** | Articulated cut-out: each part is painted once into a texture and mounted on a plane in a three.js hierarchy. | Two-bone IK, including hands gripping world objects. 21 actions with cross-fades. No stride lock, so feet can slide. | Layered face, gaze, visemes. A sphere-lit flat face shader. | Flat blob only. | **None**, so nothing was copied. Ideas were reimplemented in our own code. |
| **Baptiste "style-short"** | One canvas per actor, redrawn on a pose change; billboard. | No skeleton, no IK, no foot planting. | 10 faces plus a lip-sync overlay. 19 arm gestures with blends. | Real silhouette shadows; cards unlit apart from a tint. | MIT |

Full survey with file and line references: `analysis\architecture\SKILLS_CHARACTER_SURVEY.md`.

What the references actually are (`REFERENCE_CHARACTER_ANALYSIS.md` §5.4, §8.2): **2.5D**, medium-high confidence. They are 2D vector puppets with bendy limbs and swapped faces, animated on ones, and placed as cards in lit 3D sets: they cast silhouette shadows and are occluded by props. They are not frame-by-frame redraws, not rigid cut-outs, and not 3D characters.

## 2. Architectures compared

| | A: improved 2D cards (V2 style) | B: articulated 2D cut-out | **C: 2.5D puppet (3D skeleton, 2D drawn per frame, card in the 3D set)** | D: stylised full 3D |
|---|---|---|---|---|
| **Visual match to the references** | good (same genre) | good from front and side; rigid parts look stiff when they rotate | **best**: same flat inked look, smooth curved limbs, any view angle | poor: looked like blocky toy 3D in our prototype |
| **Expressiveness** | limited to hand-coded modes | good | **high**: any pose from targets, plus layered gestures, look-at and face params | good, but faces are hard |
| **Pose flexibility** | low (one code path per pose) | medium (parts rotate about fixed pivots) | **high** (IK to any world target: door, hand-over, counter) | high |
| **Camera-angle flexibility** | front or side only | 2 to 4 discrete views | **continuous yaw**: front, three-quarter, side and back from one rig | full |
| **Movement quality** | feet slide (measured 15 px, 0.09 HW) | depends on the rig; V6 has no stride lock | **world-locked feet: 0 mm slide** (`measurements\rigcheck.md`) | world-locked |
| **Lighting compatibility (P3)** | painted shading; light direction ignores the set | painted per part | **light direction from the real sun, painted per part**; per-foot contact shadows; real card shadows at golden hour | native, with real shadows |
| **Consistency** | per-mode drawings drift | good | **one renderer for every view and pose** | good |
| **Reuse** | low | medium | **high**: motion primitives, gestures and expressions are data | high |
| **Performance (720p, 1 character)** | fast (pose cache) | fast | redraws every frame; measured cost in the report §10 | heavy authoring; moderate render cost |
| **Implementation complexity** | low | medium | medium (≈1.9k lines, built in this phase) | very high to reach the reference look |

### Rendered evidence

`comparisons\arch\arch_r1_grid.png` shows the same lab scenes and poses rendered as:
- B: views snapped to front or side, which approximates a cut-out
- C: continuous yaw
- D: a 3D-mesh prototype (`src\videos\school\char\mesh3d.ts`) driven by the same rig
- design variants C1 and C3

What the renders showed:
- **B** turns the roomie into a hard profile in a three-quarter staging.
- **C** keeps a natural three-quarter view.
- **D** gives real shadows, but the head, hair and face read as cheap toy 3D, far from the reference style, and would need a full 3D art pipeline.

## 3. Decision: C, the "StoryVerse 2.5D puppet"

Selected because it is the only option that does all of the following at once:
1. keeps the reference construction: flat inked bean characters as cards in the 3D set;
2. gets 3D-correct motion: world-space planted feet, IK to world objects, and look-at;
3. gives continuous view angles with one drawing system.

D was rejected on the rendered evidence, not on principle. B is a subset of C: `views: "two"` reproduces it.

### Layers (all in `src\videos\school\char\`)

| File | Role |
|---|---|
| `rig.ts` | World-space skeleton: pelvis, spine with bend, side and twist, neck, head with yaw, pitch and roll, shoulders, elbows, wrists, hips, knees, ankles, toes and heels. It is solved from a target-based `Pose` with analytic two-bone IK and pole vectors. Bone lengths are fixed, so there is no stretching and no disconnection; unreachable targets stop at 99.5 % extension. |
| `design.ts` | Design candidates (S1, C1, C2, C3) as proportion and drawing rules, and the cast specs (identity: outfit, hair, headwear, accents, build). `bodyOf()` derives the metres. |
| `draw.ts` | 2D renderer. It projects the skeleton onto the camera-facing card and depth-sorts the parts every frame.<br>• View-dependent head, face, hair, torso and costume follow the body yaw continuously.<br>• Stick or tube limbs follow smooth arcs; far limbs are drawn lighter.<br>• Shoes stay readable as L shapes.<br>• Thick-thin ink; shading comes from the real sun direction. |
| `face.ts` | Continuous expression parameter space: 18 named expressions with fast swaps, blinks, saccades and a talk generator. |
| `motion.ts` | Primitives:<br>• stand / idle, with breathing, weight shift and head drift<br>• walk, run and sneak along any path, with world-locked footfalls, heel and toe pivots, cadence-based steps, head squash and stretch, arm swing, lean and twist<br>• turn in place<br>• sit<br>• look-at<br>• pose blending, with staggered re-plant steps<br>• a gesture library with anticipation timing |
| `props.ts` | Hand props: suitcase, book, mug, mop, brush, bucket, plate, lunchbox, leaves, napkin, barbell. |
| `actor.ts` | In-engine card per character, redrawn every frame. A card material keeps the P3 tint and shadow floor and drops V2's UV-zone gradient. Per-foot contact shadows plus a pelvis pool. |
| `lab.ts`, `stage9.ts`, `sheet.tsx` | Lab scenes; the whole story re-staged; design sheets. |

### Engine interface changes (inside the experiment only)
- `world.ts`: an optional `WorldOverride` (camera and staging) and a `CharSystem`. With no override the engine renders exactly V2.
- `School.tsx` / `Root.tsx`: inputProps `{ lab }` / `{ cast9 }`, plus new compositions `CharLab` and `CharSheet`.

Without these props the workspace renders the approved V2 unchanged.

## 4. Licence notes
- Nothing was copied from Version Six (no licence). Two-bone IK, action cross-fades and gaze layering are textbook techniques, rewritten from first principles here.
- Mr. Omix and Style Short are MIT. Our V2 already descends from Mr. Omix. The new modules are original code.
