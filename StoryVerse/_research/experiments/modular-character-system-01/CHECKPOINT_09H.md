# CHECKPOINT - Phase 9H modular character system (resume here)
Workspace: C:\StoryVerse\_research\experiments\modular-character-system-01. V1 and V2 untouched; nothing integrated into project-v3.

## Done (2026-12-03)
- [x] Reference kit analysis (agent): `analysis/reference_kit/REFERENCE_KIT_ANALYSIS.md` (proportions, head contour, torso, outline weighting, shading, face geometry)
- [x] Architecture selected and implemented: authored multi-view vector parts + view morphing + torso wrapping + R1 rig (`docs/CHARACTER_ARCHITECTURE_REPORT.md`)
- [x] Prototype library:
      - 3 base candidates (K1, K2, K3)
      - 6 heads, 8 bodies, 12 skins, 22 hair colours
      - 14 hairstyles, 18 expressions, 7 facial hair, 11 hats, 3 glasses, 4 head accessories
      - 14 outfits, 4 footwear, 4 body accessories
      - 19 prototype characters (6 from The Wrong School)
- [x] Preview sheets: `sheets/preview/*.png` (bases, turnarounds, hair, hair colours, skins, outfits, expressions, hats, facial hair/glasses/accessories, characters, poses)
- [x] Motion tests in P3 sets: `out/kit_clips/*.mp4` + `comparisons/kit_motion/strip_*.png`
- [x] Validation: `measurements/kit_validation.md`, `assets/registry.json`, `assets/svg/`, `characters/*.json`, `docs/QUALITY_VALIDATION_REPORT.md`
- [x] Docs: `docs/ASSET_LIBRARY_EXPANSION_PLAN.md`, `docs/CHARACTER_AGENT_INTERFACE.md`, `REVISIONS.md`

## APPROVED: K1 base (user, 2026-12-03, "Approve K1")
- K1 (B01 standard body, H01 classic wide head, toon_white skin, O_blank) is the base standard. Every new asset is authored on and reviewed against K1.
- Library expansion is unlocked: batches per `docs/ASSET_LIBRARY_EXPANSION_PLAN.md`, validated after each batch, until every minimum in `measurements/kit_validation.md` is met.
- Still NOT allowed: project-v3 integration, a full story video, environment work.

## Expansion batches (resume from the last completed batch)
### Batch 1 — DONE (2026-12-03): footwear system + 30 footwear, 17 hairstyles, fixes
- Footwear moved to `kit/assets/footwear.ts`: foot-local designs (sole, shaft that follows the shin, clipped details, bits behind/on top), drawn by `drawFoot` in `kit/render.ts`. 30 distinct shapes: footwear minimum MET.
- Hair: 17 new styles (pixie, slicked, sidepart, combover, mullet, afropuffs, pigtails, spacebuns, longwavy, braids, locs, cornrows, beehive, topknot, sideshave, curtains, shag) -> 31 total. New hair layer types: `extra` masses with per-style z (puffs, tails, braids), `shave` tint (`hairShaved`). Hair detail strokes are now clipped to the hair masses (`free: true` opts out, used by the comb-over).
- Fixes: dress / tunic hem point counts equalised; validator signature includes footwear shape.
- Review: `sheets/batch1/fw_1..3.png`, `sheets/batch1/hair_1..3.png`, P3 in-engine `stills/kit_batch1_v2/*.png` (scene `k_batch1`).
- Weak spots FIXED (user: "Fix weak spots first"):
  - long hair (long, longcurls, longwavy, locs) front / 3/4 back masses are now `drape()` curtains notched behind the chin: no hood or cape over the chest;
  - side shave: fuller swept volume on the long side, hairline lower toward the eye;
  - shod feet drawn 15 % larger than the bare ink wedge (h 0.08 vs 0.07 head units); cleat studs now visible;
  - grid close-up sheets scaled 0.8 and framed lower so puffs, pigtails and braids are not cropped (base sheets unchanged).
  - Review: `sheets/batch1/weak_spots_hair.png`, re-rendered `hair_1..3`, `fw_1..3`, P3 stills `stills/kit_batch1_v3/`.
  - Note: `stills/kit_batch1/` holds superseded first-framing stills (a scripted delete was blocked; safe to remove by hand).
### Batch 2 — DONE (2026-12-03): 30 hairstyles (61 total), 33 facial-hair designs (40 total: minimum MET)
- Hair 32-61 in `kit/assets/hair.ts`: flattop, caesar, fauxhawk, bedhead, curlytop, hightop, waves, widowspeak, surfer, grunge, twists, moptop, flip, asymbob, highpony, sidebraid, chignon, halfup, bantu, perm, periwig, fingerwave, victorian, pageboy, victoryrolls, tonsure, cavalier, babytuft, cowlick, sidepony. Shared helpers: `std`, `DL`, `oval`, `spiral`, `plait`, `ripple`.
- Facial hair: new `kit/assets/facial.ts`, authored once in the front view and wrapped to 3/4 and profile (`wrap()`), with a forward depth for volume.
- Fixes found in review: shaved tint lighter (alpha 0.2), stubble clipped to the head, circle beard leaves the mouth open, handlebar / imperial / upswept tips kept below the eyes.
- Review: `sheets/batch2/hair_1..5.png`, `hair_fixes.png`, `beards_1..3.png`; P3 stills `stills/kit_batch2/` (scene `k_batch2`).
### Batch 3 — DONE (2026-12-03): 68 hats and headwear (79 total: minimum MET)
- New `kit/assets/hats.ts`: hats are built once in a small 3D space and projected into the four views (revolved crowns, full / partial / wavy / pinned brims, bands, surface features, 3D loops, tubes, balls, plus per-view wraps for hoods, hijab, headscarf, bonnets, aviator cap). Far-side features and lines are hidden automatically; flaps / guards that must show from the front opt in with `zb`.
- Families: everyday (bowler, boater, cowboy, bucket, sun hat, beret, cloche, pillbox, visor, sweatband, shower cap...), professions and uniforms (chef, graduation, peaked cap, sailor, firefighter, pith, bike, nurse, headlamp, custodian, steel helmet), period and military (bicorne, shako, bearskin, roman crest, viking, great helm, hennin, mob cap, poke bonnet, flapper band, cavalier, feathered cap, deerstalker), cultural (fez, kufi, turban, hijab, conical straw hat), costume and fantasy (party, jester, witch, halo, tiara, circlet, laurel, flower crown, cat / bunny ears, antlers, devil horns, antenna, unicorn), winter and kids (earmuffs, trapper, chullo, propeller beanie, baby bonnet, nightcap), sci-fi and sea (space helmet, diving helmet, motorcycle helmet), hood, headscarf, aviator cap + goggles, bridal veil, hair bow.
- Review: `sheets/batch3/hats_1..9.png`, `hats_tiara_fix.png`; P3 stills `stills/kit_batch3/` (scene `k_batch3`).
- Weak spots FIXED (user: "Fix hat weak spots"):
  - bicorne: the plates are sampled curved surfaces (`surf`, silhouette = hull of the projected samples) that bulge apart at the crown and meet at the ridge, so the profile reads as a peaked shield;
  - nightcap: the floppy tip falls back and to the side, visible in every view;
  - poke bonnet: rounded crown + deep brim projecting forward and curving down (side and 3/4 redrawn);
  - cavalier: fluffy ostrich plume (tube with frond waves + spine) and a second smaller plume.
  - Review: `sheets/batch3/hats_weak_fix.png`; all hat sheets re-rendered.
### Batch 4 — DONE (2026-12-03): hairstyles 62-100 (100 total: minimum MET)
- 39 styles in `kit/assets/hair.ts`: pompadour, undercut, brushup, locbun, floppy, recedinglong, rocker, emo, liberty, hime, highpigtails, backbraid, crownbraid, gibson, feathered, longlocs, boxbraids, grannyset, ringlets, toddlerwisps, verylong, curlybob, pinup, ducktail, singlepuff, rattail, frohawk, dutchbraids, curlers, madscientist, lowbuns, sideswept, vikingbraid, egyptian, pouf, messybun, shortafro, schoolgirl, shaved.
- New hair layer: `acc` (style-owned accessory bits in the style colour `accCol`: hair ties, ribbons, rollers).
- Review fixes: stronger pompadour roll, crown-braid plait texture, Dutch braids kept on the scalp, toddler wisps enlarged.
- Review: `sheets/batch4/hair_1..5.png`, `hair_fixes.png`; P3 stills `stills/kit_batch4/` (scene `k_batch4`).
- Hair weak spots FIXED (user: "Fix hair weak spots"):
  - shaved head: stronger stubble tint (`hairStubble`, `shaveStrong`) plus a hairline edge, reads on light and dark skin;
  - long locs redesigned as "long locs, tied back" (pulled-back hairline, gathered bundle with a gold wrap), no longer a stretched copy of shoulder locs;
  - waist-length redesigned as "waist-length, tucked" (centre part, tucked behind the ears, straight sheet behind the shoulders);
  - tall pouf redrawn as a tapered tower of curls with a pinched waist, high bare forehead and a ribbon bow.
  - Review: `sheets/batch4/hair_weak_fix.png`, `pouf_full.png`.
### Batch 5 — DONE (2026-12-03): outfit garment-template system, 502 generated outfits (516 total incl. 14 hand-made: minimum MET)
- New `kit/assets/wardrobe.ts`: 34 garment BASES (cut / construction: tee, v-tee, long tee, polo, shirt, blouse, tank, sweater, turtleneck, hoodie, zip hoodie, cardigan, waistcoat, suit, double-breasted, patch blazer, trench, peacoat, puffer, track jacket, jersey, A-line dress, gown, pinafore, dungarees, apron, robe, wrap jacket, tunic, military, poncho, scrubs, chef jacket, sailor top) x 17 PATTERNS (stripes, pinstripe, candy stripe, plaid, gingham, dots, chevron, colour-block, stars, hearts, camo, floral, argyle, two-tone, chest band, checker, plain) x DETAILS (pocket(s), emblem, belt, tie, bow-tie, braces, badge, banded hem, neckerchief). Up to 16 suitable combinations per base; each has a distinct (base, pattern, details) signature and geometry; palettes are defaults only and never counted.
- Prints are aspect-corrected (`AS`, `sq`) so dots / stars / checks stay round on the torso; details spread across patterns.
- Review: `sheets/batch5/bases_1..3.png` (every base in 4 views), `outfits_01..09.png` (all 502), P3 stills `stills/kit_batch5/` (scene `k_batch5`).
- Outfit weak spots FIXED (user: "Fix outfit weak spots"):
  - CUT variants inside each base: `trim` (contrast neckband + hem band), `longline` (tunic-length hem extension, tops), `open` (worn open over an inner layer: shirt, zip hoodie, cardigan, track, puffer, blazer, military). Split of the 502: 215 standard, 199 trim, 53 longline, 35 open;
  - gown: fitted to the hip, wide flare, scalloped hem, folds, short train in profile; robe: straight column to the ankles with a front opening and contrast hem band;
  - contact sheets: 50 per sheet, 10 columns, smaller labels (`labelSize`) -> `sheets/batch5/outfits_01..11.png`.
  - Review: `sheets/batch5/outfit_weak_fix.png`; P3 stills re-rendered.
- Second outfit pass (user: "Fix more first"):
  - BUG FIXED in `wrap()` (outfits.ts): full-width bands authored as 4 corners were invisible from the front and back (their corners sit on the silhouette) and folded into nothing in profile. Edges are now densified and the hidden part of the surface collapses onto the silhouette edge. This also restores belts / bands / stripes on the older hand-made outfits (tunic belt, sweater stripes, uniform belt).
  - prints cover the whole body: every print shape is wrapped onto the front AND the back (prints now show in back and side views);
  - prints continue onto c1 skirts, longline hems, gowns, robes and coat tails (`zone: "ext"` pattern layers, drawn inside the first extension, widened to its flare);
  - contrast trim picks the palette colour with the largest luminance difference from the main fabric;
  - sheet labels shrink to fit their cell.
  - Review: `sheets/batch5/outfit_fix2.png`, `sheets/recheck_wrap/` (older outfits / characters after the wrap fix), all batch-5 sheets re-rendered.
- Third outfit pass (user: "Fix more first"):
  - BUG FIXED: skirt / coat-tail / gown / robe extensions twisted when turning past 90 degrees (135 degrees). Their two top corners had the same height, so the side view and the mirrored back view started their resampling at opposite corners. `topC()` (outfits.ts) adds a slightly higher centre top point to every extension view, so all views start on the centre line. Applies to the hand-made outfits (doctor's lab coat, longcoat, tunic, dress) and every wardrobe extension.
  - prints line up at the waist seam: print rows sit on one global lattice (origin y 0.04) for torso and skirt copies, and the skirt copy widens gradually below the waist instead of all at once.
  - Review: `sheets/batch5/outfit_fix3.png` (coats at 90 / 115 / 135 / 160 degrees), `sheets/recheck_wrap/10_turn_proto_doctor.png`.
- Fourth outfit pass (user: "Fix more first"):
  - long coats no longer read as shorts: the lab coat, long coat and sea coat had a notch in the middle of the hem; now a straight, slightly flared hem plus a front opening line (`COAT_OPEN`, front / 3/4 only). Wardrobe trench and peacoat get the same opening line (`coatOpen`).
  - coat skirts start just above the torso hem (y 0.88 instead of 0.7), so the shading seam sits low instead of mid-torso.
  - Review: `sheets/batch5/outfit_fix4.png` (5 coats in front / 3/4 / side / 135 degrees).
- Coat band FIXED (user: "Fix the coat band"): in `kit/render.ts` an extension in the torso's own fabric (coat skirts, dress skirts, gowns, robes, longline hems, tunics) is now shaded together with the torso as ONE shape (shared light-weighted outline underlay + one soft shading pass); the outline is drawn only on the outer edge (torso edge outside the skirt + skirt edge outside the torso). Extensions in a different colour (aprons, contrast skirts) keep their own shading. Seamless on every coat, dress, gown and robe; it also reveals belts and sashes that were partly hidden before (dress belt).
  - Review: `sheets/batch5/outfit_fix4.png`, `outfit_fix2.png`, `sheets/recheck_wrap/05_outfits.png`.
### Batch 6 — DONE (2026-12-04): 90 accessories (101 total incl. glasses: minimum MET)
- New `kit/assets/accessories.ts`, six families:
  - glasses (16): aviator, cat-eye, half-moon, monocle, ski goggles, 3D, heart, star, safety goggles, pince-nez, oversized, thin rectangular, hexagonal, tinted round, sport wraparound, shield visor;
  - face (12): eyepatch, clown nose, face mask, bandana mask, domino mask, nose ring, bindi, face paint, heart sticker, pacifier, bubble-gum bubble, grass stem (front-authored and wrapped like facial hair);
  - ears (10): studs, pearl drops, dangles, big hoops, ear cuff, earbuds, hearing aid, headset with mic, pencil behind the ear, feather earring;
  - hair (12): headband, headband with bow, hair clips, hair sticks, feather, butterfly clip, sunglasses on the head, forehead goggles, ribbon, jewelled comb, star clips, scrunchie;
  - neck (18): pearls, gold chain, locket, medal, bow tie, necktie, lanyard + ID, camera, whistle, choker, neck bandana, jabot, lei, amulet, dog tags, ruff, bolo tie, chunky beads;
  - torso (22): backpack, messenger bag, bum bag, tool belt, holster, bandolier, pageant sash, name tag, pin badges, braces, cape, quiver, sword belt, life vest, hi-vis vest, corsage, pocket-watch chain, pocket square, shoulder radio, ribbon bar, sheriff star, rope coil.
- New renderer feature: torso accessory layers with `behind: true` are drawn only outside the torso silhouette (backpacks, capes, quivers seen past the body).
- Review fixes: bow tie, choker and ruff moved below the chin (the head covers the top of the torso); cape front redrawn as a flared shape behind the body instead of a box.
- Review: `sheets/batch6/glasses_1..2.png`, `headacc_1..5.png`, `bodyacc_1..5.png`, `acc_fixes.png`; P3 stills `stills/kit_batch6/` (scene `k_batch6`).
- Weak spots FIXED (user: "Fix weak spots"): earrings about 1.7x larger (studs, pearl drops, dangles, hoops, feather; double ear cuff); checked on short and long hair, all visible (the ear cuff was never actually hidden); quiver now shows fletched arrow tips rising behind the right shoulder in front and 3/4 views. Review: `sheets/batch6/acc_weak.png`.
- Second accessory pass (user: "Fix more first"):
  - audit on other head shapes and body types (`sheets/batch6/acc_audit_bodies.png`): glasses, masks, headset, headband, hoops, backpack, cape, necktie, hi-vis and tool belt all fit H02-H06 and B02-B08;
  - belts (tool belt, holster belt, bum bag, sword belt) now continue round the back; diagonal straps (bandolier, pageant sash, messenger bag, sword belt, quiver) cross the back the mirror way;
  - BUG FIXED: the quiver body in the back view hung from the wrong shoulder (crossing its own strap); now it follows the strap;
  - small details scaled up about their own centre for story scale (`ENLARGE`): pocket-watch chain, ribbon bar, sheriff star, pin badges, name tag, corsage, pocket square, radio, hearing aid, locket, dog tags, whistle.
  - Review: `sheets/batch6/acc_fix3.png`.
- Third accessory pass (user: "Fix more first"):
  - combination audit (`sheets/batch6/acc_combo_audit.png`): hair accessories / headset / earrings with hats, glasses with hats, cape with gown and long coat, backpack with trench, pearls with suit, mask with full beard, tie with hoodie: all layer correctly (hats cover hair accessories by design);
  - motion audit in the P3 diner set (scene `k_accmotion`, `stills/kit_accmotion/`): cape + sword belt walking and sitting, backpack + quiver running and sitting: all follow the R1 rig;
  - quiver fletchings were oversized white shapes beside the head in close shots: now small red fletchings.
- Fourth accessory pass (user: "Fix more first"):
  - hanging belt gear (`hang: true`: sword scabbard, holster) swings back and shortens when the thighs come up; the renderer measures the thigh angle from the R1 skeleton (`sitK`). Side-view check: `stills/kit_accmotion_side/`.
  - BUG FIXED: one-sided items swapped body side when the character faced left (the left-facing views are mirrors). New `kit/side.ts`: parts get `mirrorLayers` built from registered other-side counterparts (torso `wrap`, face wrap `FM`, eye / ear / crown helpers), so an eyepatch, monocle, pencil, ear cuff, feather earring, hair clip, bag, holster, sword, quiver, badges, pockets and emblems stay on the same side of the body. 3D hats render their mirrored views projected at -psi, so feathers, flowers and pinned brims stay on their side too. Far-side hanging gear is drawn behind the body in 3/4 views (`behind: "q"`).
  - Review: `sheets/batch6/acc_mirror_audit.png`, `mirror_hats_outfits.png`.
  - Known limit: asymmetric HAIRSTYLES (side part, side shave, swept fringe) still mirror when facing left; they would need authored left-facing views.
### Batch 7 — DONE (2026-12-04): body types 15, head shapes 15, expressions 50 (all three minimums MET)
- Bodies (`kit/assets/bodies.ts`): B09 athletic (V-taper), B10 pear, B11 petite, B12 heavyset tall, B13 hunched elder (bend 0.26), B14 lanky teen, B15 round belly.
- Heads (`kit/assets/heads.ts`): H07 heart, H08 long oval, H09 small round (toddler), H10 pear jowls, H11 lemon, H12 squircle, H13 peanut, H14 onion, H15 long chin; each with its own face anchors.
- Expressions (`char/face.ts` EXPR, shared by the R1 rig): 32 new presets: grin, giggle, crying, sobbing, furious, scared, terrified, disgusted, suspicious, smug, sleepy, yawn, dazed, dreamy, lovestruck, proud, nervous, grimace, sheepish, skeptical, pout, whistle, delighted, amazed, curious, focused, exhausted, hopeful, guilty, annoyed, cheeky, tearful-smile. Review pass sharpened the presets that read too close to others (sleepy, hopeful, annoyed, sheepish, smug, cheeky).
- Review fix: H12 squircle crown corners rounded so hair covers them.
- Review: `sheets/batch7/bodies_new.png`, `bodies_dressed.png`, `heads_new.png`, `heads_fit.png`, `expressions_50.png`; P3 stills `stills/kit_batch7/` (scene `k_batch7`).
### Batch 8 — DONE (2026-12-04): 131 premade characters (150 total: minimum MET) — ALL MANDATORY MINIMUMS NOW MET
- New `kit/characters2.ts`, seven groups: school life (16), family and neighbourhood (16), modern jobs (26), history (26: ancient -> 1950s), fantasy and sci-fi (16), sports / hobbies / around the world (21), comedy, kids and odd ones (10).
- Character Agent rules applied: registry ids only; skin tone assigned by a fixed rotation over the 11 skin presets, independent of role, profession or period (spread 12-15 each); facial hair only on adults / elders; period-matched outfits and footwear; persistent ids.
- Fabric colours rotate across the cast (wardrobe outfits; military, scrubs and chef jackets keep their meaningful defaults; bride / queen / angel fixed).
- Validator extended: unknown expression / skin / hair colour, identical character part sets, duplicate ids: all none.
- Review: `sheets/batch8/cast_01..09.png` (all 131), P3 stills `stills/kit_batch8/` (scene `k_batch8`, walking).
- Cast weak spots FIXED (user: "Fix weak spots"): all 9 cast sheets reviewed;
  - faces no longer hidden: Sir Aldric (great helm -> bare head + short beard), Little Sir Tobin (great helm -> feathered cap), Diver Marisol (diving helmet -> goggles);
  - hand-picked colours for 30 characters whose colour carries meaning (bride white, groom / pilot / admiral navy, monk brown, senator / scribe off-white, vampire / magician / witch dark, sheriff brown, CEO / security / gangster charcoal, ...); casual wear keeps the rotation;
  - Lady Ashcombe's star-print gown -> period dot print;
  - sheet labels get a light halo so they read over long gowns.
  - Remaining by design: hats mask the hair under them.
## STATUS: every mandatory minimum is met. Still NOT done (needs the user): project-v3 integration, full story video, environment work.


## Commands
- Sheets: `node scripts\sheet.mjs variants\kit_preview.json sheets\preview` (jobs with `kit: {...}`)
- Motion: `node scripts\lab.mjs variants\kitlab_clips.json out\kit_clips`
- Validate: `node_modules\.bin\esbuild scripts\kit_validate.ts --bundle --platform=node --format=esm --outfile=out\kit_validate.mjs` then `node out\kit_validate.mjs`

## FINAL REVIEW PACKAGE (2026-12-04) — WAITING FOR THE USER'S FINAL APPROVAL
- Folder: `review/phase9h_final_review/` (see its `REVIEW_REPORT.md`).
  - Library sheets that predated later renderer fixes were re-rendered from the current assets; current sheets were copied.
  - Missing overviews were added: 15 bodies, 15 heads, 22 hair colours, dressed skin tones, premade turnarounds, four-view and left/right comparisons.
  - P3 stills and 11 motion clips were re-rendered.
  - Reference comparisons were built side by side.
- Sheet tool only: the turnaround framing was widened (`kit/sheet.tsx`, `kind: "turn"`). No character or asset was changed.
- New known issues recorded (not fixed, pending the user's decision):
  - earrings drawn over long hair in back views;
  - wide-eye expressions peek around an eyepatch;
  - wide brims can cover the eyes near profile in-engine;
  - the hood is a dark mass from behind;
  - asymmetric hairstyles still mirror when facing left.
- Still NOT done: project-v3 integration, full story video, environment work.

## FINAL PREMIUM POLISH (2026-12-04) — WAITING FOR THE USER'S FINAL VISUAL APPROVAL
- Pre-polish checkpoint: `checkpoints/phase9h_pre_polish_2026-12-04/` (restore steps in its README). V1, V2, P3_premium untouched.
- Done (details in `REVISIONS.md` "Final premium polish"):
  - the 5 occlusion issues fixed by general rules (ear anchor under hair from ~100°, eye occluders, live hat projection + brim face clearance, hood rebuilt, left-facing asymmetric hair);
  - 60 expressions (10 new, exaggerated range, comic marks);
  - garment finish toolkit, 8 premium costumes (524 outfits), ornate 3D tricorne and crown, floor-length hems land at the soles;
  - all 150 characters reviewed: curated theme palettes + ~45 role palettes, hero costume swaps, individual fixes;
  - lab clips hold their borrowed shot's lens (no DOF drift past ~4 s).
- Validation: all counts MET (Expressions 60, Outfits 524, registry 875 parts), no duplicates or broken refs, TypeScript clean; continuous 30° turns both directions (12 characters), occlusion sheets, skin tones, 12 P3 clips.
- Review package updated: `review/phase9h_final_review/` (start at REVIEW_REPORT.md "Final premium polish"; before/after in `12_polish_before_after/`).
- Still NOT done (needs the user): project-v3 integration, full story video, environment work.

## FINAL CORRECTIONS (2026-12-04) — WAITING FOR INTEGRATION APPROVAL
- The user approved the polished design, library, hairstyles, costumes and expressions; no further redesign.
- Pre-corrections checkpoint: `checkpoints/phase9h_pre_corrections_2026-12-04/` (README has restore steps).
- Done: darker-skin feature readability (`kit/paint.ts`, `kit/render.ts`); configurable walk postures (`char/motion.ts` WALK_POSTURES, `kit/gait.ts` walkStyleOf); Character Agent helpers (`kit/agent.ts`, `scripts/agent_compat_check.ts`, `examples/new_story_lighthouse_bakery/`). The eyepatch behaviour is unchanged, per the user.
- Validation: counts unchanged and MET; validator clean; TypeScript clean; new-story reuse test passes (the broken example is caught).
- Evidence: `review/phase9h_final_review/13_final_corrections/` + the "Final corrections" section of REVIEW_REPORT.md.
- Still NOT done (needs the user): project-v3 integration, full story video, environment work.
