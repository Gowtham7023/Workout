# Polish references: summary and prioritised recommendations

Details are in `EXPRESSIONS.md` and `GARMENTS.md`.

Visual evidence:
* `sheets/expressions_ref_1.png`, `sheets/expressions_ref_2.png`
* `sheets/expressions_compare_ours_vs_ref.png`
* `sheets/garments_ref_1.png`, `sheets/garments_ref_2.png`
* `crops/*.png`
* `scripts/` (measurement and crop scripts, for reproducibility)

All numbers are in HW (head width). Nothing was traced. Only principles and measurements were taken.

## Prioritised recommendations

**Expressions (highest impact first)**

1. **Scale up extreme mouths 2-3x.** Our largest mouth is 0.25 x 0.19 HW. The references reach 0.48-0.77 W and 0.30-0.59 H. Allow a mouth width up to 0.75 HW and a height up to 0.6 HW for intensity > 0.7.
2. **Add teeth.**
   * Laugh: a top teeth band at 25 % of the mouth height.
   * Toothy grin: a crescent 0.48 x 0.16 with 6 bottom teeth.
   * Gritted: a rounded rectangle 0.26 x 0.18 with a 4 x 2 grid.
   * Yell: top and bottom bands at 20 % each.
   * Nothing in our 50 presets shows teeth today, and teeth appear in a large share of the strong reference faces.
3. **Laugh preset v2.**
   * D-mouth 0.42 x 0.24, with dark interior #3A1420 and a tongue in the bottom 30-35 %.
   * ^ arcs 0.20 W, stroke 0.035.
   * Head tilt 10°.
   * Optional tear burst.
4. **Brows: 0.20 HW long (now 0.11), stroke 0.045 with tapered ends, rotation ±35°.** This is a single change that strengthens every preset (anger, sad, suspicious).
5. **Swap glyphs instead of scaling at high intensity.** Use `> <` squeeze eyes, tall solid oval eyes (0.13 x 0.28), heart eyes, closed ⌒ arcs and dash eyes.
6. **Ring eyes at 0.25 HW with a 0.05 pupil** (ours are 0.17-0.18 with a 0.024-0.03 pupil). Keep the small ring only for "mild surprise".
7. **Add the missing presets:**
   * scream (O 0.22 x 0.55 plus a head stretch of 1.15)
   * rage-yell
   * gritted teeth
   * toothy/evil grin
   * laugh-cry
   * wink
   * heart eyes
   * dizzy/star
   * sleeping with Zzz
   * money/shades gag eyes
8. **Build a reusable marks layer**:
   * anger vein (#D05557, 0.07 HW, at the temple)
   * steam puff pair
   * big sweat drop (0.08)
   * tear streams (2-3 drops of 0.07)
   * blush hatch ovals (0.22 x 0.10, 3 strokes)
   * sparkles, hearts and Zzz
   * shake lines and frazzle spikes
9. **Make the existing tears, sweat and blush 2-3x bigger.** Tears are 0.03 x 0.06 HW today and invisible at story scale.
10. **Squash and stretch the head** (±15 %) for scream and rage. Zonked goes from H/W 0.87 to 1.17 for the scream and to 0.79 for rage.
11. **Sad and worried mouths:**
    * Wobbly frown 0.32 W, stroke 0.04.
    * 3-bump wavy mouth 0.32 W.
    * Inner brows raised 30-40°.
12. **Darken feature ink to #261C21 and thicken arcs to 0.035 HW.** Ours renders at about #413539 and 0.027, which looks greyed out next to the outline.

**Garments and hats**

13. **Gloss streak layer** on fabrics and hard hats. This is the cheapest fix with the biggest "finished" gain:
    * fabrics: a white curved streak 0.012-0.02 wide along the lit edge, covering 40-60 % of the height;
    * hats: a crown crescent.
14. **Tone-line construction layer**: pleats, front opening and lapels drawn in the fabric colour x0.65, 0.009 wide. Ink stays for the silhouette and hard parts only (ratio about 4:1).
15. **Neck V reveal (shirt triangle 0.18 x 0.15)** on coats, waistcoats, suits, uniforms and chef jackets. This is the main layering cue.
16. **Gold trim kit**:
    * hem band 0.013
    * front piping pair 0.010
    * wavy embroidery band (period 0.08, amplitude 0.027)
    * epaulette fringe (dashes 0.015 x 0.04)
    * lace scallop collar
17. **Belt v2 and buckle**:
    * stitched belt 0.07 tall;
    * gold buckle 0.30 x 0.16 with bevel and an emblem slot (Zonked uses up to 0.36 x 0.19; ours is about 0.07).
    * **Button v2**: 0.035 with an ink ring and a highlight, in 2x3 or 2x4 layouts.
18. **Tricorne v2**:
    * brim 1.5 HW with upturned tips
    * gold edge piping
    * crown/brim separator band
    * skull or cockade emblem
    * gloss crescent
    * This is the most visible hat gap against Zonked.
19. **Crown v2**: pearl tips, 3-gem band and a lower bevel. **Emperor hat**: flat gold bars and bead dangles.
20. **Underskirt or centre panel plus stomacher** for gowns and royal robes. **Cross-collar plus sash** for East-Asian and monk robes. **Lamellar grid** for armour.
21. **Character-specific accessory layers**:
    * suspenders with stitch dashes
    * watch chain and welt pockets
    * tie and lanyard with ID badge
    * reflective bands
    * toque pleats
22. **Detail budget rule**:
    * hero or historical outfits 5-8 elements
    * everyday outfits ≤ 4
    * background extras ≤ 2
    * one pattern zone per outfit at most

## Where the references are clearly better than our kit today (honest list)

* **Expression range and readability.** At phone size the reference faces read instantly (scream, rage, laugh, money eyes). Many of our 50 presets are indistinguishable at a glance: surprised vs shocked vs amazed, neutral vs bored vs focused, laugh vs giggle vs delighted.
* **Feature scale.** Their brows, eyes and mouths are about 1.5-3x larger relative to the head. Ours look timid and small on a big head.
* **Comedic vocabulary.** Veins, steam, big sweat, tear streams, hatch blush, Zzz, stars, motion arcs and recolour gags. We have only a small sweat drop, a tiny tear and a faint blush.
* **Material finish.** Gloss streaks, rim light and gold trims make their costumes read as satin, leather, metal and velvet. Ours read as uniform matte fills.
* **Historical and royal costume credibility.** Their pirate, gown, naval, emperor and guard outfits have period cues (fringe, piping, lace, lamellar, cockades). Ours are modern capsules with a colour change.
* **Hats.** Theirs have emblems, piping, highlights and readable crown/brim structure. Ours are clean but flat, and the tricorne and crown are the weakest.
* **Where we are already on par or better:** body consistency across turnarounds, the breadth of the pattern library, and systematic layering of the base kit. These should be kept while adding the detail layers above.
