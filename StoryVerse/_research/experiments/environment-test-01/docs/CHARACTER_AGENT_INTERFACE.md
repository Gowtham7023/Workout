# Future Character Agent interface (specification; the agent itself is NOT built in this phase)

## Inputs
A story description of each character: name, role, age, period, profession, personality, appearance notes and story ID.

## Output: one `CharacterDef` per character (`kit/types.ts`), stored as `characters/<id>.json`
```json
{ "id": "wrong_headmaster", "name": "Headmaster", "story": "The Wrong School", "age": "elder", "period": "modern",
  "profession": "headmaster", "body": "B03", "head": "H04", "height": 1.76, "skin": "fair",
  "hair": { "id": "HR_balding", "colour": "light_grey" }, "facialHair": { "id": "FH_moustache_walrus", "colour": "grey" },
  "glasses": { "id": "GL_round" }, "hat": null, "outfit": { "id": "O_suit", "colours": { "c1": "#4a4e5a" } },
  "footwear": { "id": "FW_shoes" }, "accessories": [], "face": { "blush": 0, "freckles": false, "mark": null },
  "expression": "stern", "motion": "slow_walk", "seed": 4,
  "personality": "strict, dignified", "walk": "upright" }
```

## Rules the agent must follow
1. **Asset registry.** Pick only ids present in `assets/registry.json`. Filter by `tags`, by `period`, and by `attach` (head or torso).
2. **Compatibility:**
   - one hat at most;
   - hats mask hair automatically;
   - long hair and hoods: prefer hats tagged for long hair;
   - facial hair only for `age` adult or elder unless the story says otherwise;
   - footwear and outfit periods should match `period`.
3. **Persistent identity.** The same `id` keeps the same definition for the whole story.
   - Scene-level changes (expressions, gestures, props) live in the scene staging, never in the definition.
   - A costume change is a new definition (`<id>@<variant>`) that keeps head, body, skin and hair.
4. **Skin tones.** Use a preset id or a custom colour with an undertone (`"#8a5a3c:warm"`). Never derive skin tone from profession or role. Never use features as stereotypes.
5. **Expression presets:** `char/face.ts` `EXPR` names (60). Motion presets: `char/motion.ts` primitives, plus gestures `G.*`.
   - **Walk posture** (`walk`, optional): `upright`, `proud`, `neutral`, `forward` or `slouch` (`char/motion.ts` `WALK_POSTURES`). Leave it out and `kit/gait.ts` `walkStyleOf` derives it: explicit `personality` text first, then `profession`, then the mood of the default `expression`, then age (children: `forward`), else `neutral`.
   - **Activity overrides** belong to the scene, not the definition: `walkStyleOf(def, "hurry" | "march" | "parade" | "strut" | "chase" | "flee" | "sneak" | "trudge" | "mope" | "stroll" | "explore")`, passed to `locomote(..., { posture })`.
   - **Skin-tone readability is automatic:** darker skin presets and custom colours get slightly fuller features and a thin lifted-skin rim around eyes, brows and mouth, computed from the colour's luminance (`kit/paint.ts` `resolveSkin`). The agent never sets it and never ties it to role.
6. **Validation.** Call `kit/agent.ts` `checkDef(def)` (the same checks `scripts/kit_validate.ts` runs on the cast: unknown or wrongly-slotted assets, head, body, skin, hair colour, expression, walk style, height). Every problem must be fixed before use. `describeDef(def, activity?)` reports the derived walk and feature rim without rendering.
7. **Reuse across stories.** Nothing in the kit is story-specific. A new story only adds `characters/<id>.json` files (or `examples/<story>/` for trials). `scripts/agent_compat_check.ts <folder>` validates a folder and writes `compat_report.md`; `examples/new_story_lighthouse_bakery/` is a worked example with one deliberately broken definition.

## Planned API (not implemented)
```ts
buildCharacter(desc: StoryCharacter, registry: Registry, seed: number): CharacterDef
reviewSheet(def: CharacterDef): string     // renders kit/sheet.tsx "turn" + returns the PNG path
```
