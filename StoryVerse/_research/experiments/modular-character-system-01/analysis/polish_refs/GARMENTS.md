# Garments, hats and accessories: reference study and improvement list

Sources:
* Zonked: outfit swap n197-n207, outfit counter n425-n440, premade grid n400, animated scene n606/n620, hat swap n185/n190.
* Ricks Clips REF-01..05, at the frames named below.

Units: HW = head width.
* For the Zonked outfit frames, HW ≈ 375 px (head fill row width measured on n197).
* For REF-05 f221, HW = 480 px [M].
* Line widths were read on 4x nearest-neighbour zooms with a 10 px grid: `n207` coat front, `n205` hem, `R5 f221` vest.

Outputs:
* Crops: `crops/garm_*.png` (30 crops).
* Contact sheets: `sheets/garments_ref_1.png` and `sheets/garments_ref_2.png`.

These are principles only. Nothing is to be traced.

---

## 1. How the references draw clothes (general rules)

1. **The silhouette is the body capsule.** Garments rarely change the outer shape. Exceptions:
   * Robes and gowns flare into a trapezoid below the waist. In the Zonked gown and coat the hem is 1.10-1.20 x the torso width (n205, n207).
   * Ricks robes become a straight tall column down to the ankles (R4 f001, f027).
   * Bulky items (armour, apron) stay inside the capsule.
2. **Line hierarchy, in three tiers**:
   * **Outer outline**: ink #261C21, weighted. About 0.027 HW on the lit side and up to 0.06 HW on the shadow side.
   * **Construction lines** (pleats, folds, the front opening, lapel edges, the hem/skirt seam): drawn **in a darker shade of the fabric colour, not black**. Width 0.008-0.011 HW (3-4 px at HW 375). On n205 the pleats are dark red #7A1E2A on red #B8323F.
   * **Small hard parts** (buttons, buckle, badge): a thin ink ring of **0.006-0.010 HW** around a flat colour fill with one highlight dot.
   * Ratio of outline to interior line ≈ **4:1**. Interior black lines are used only on small hard objects.
3. **Trims are flat colour bands, not lines.** Gold piping, hem bands and stripes are filled shapes with no outline, or with a 0.006 ink edge:
   * Hem band 0.011-0.015 HW (n207 gold hem line).
   * Wavy embroidery bands 0.011 HW stroke, period 0.078 HW, amplitude 0.027 HW, two bands 0.067 HW apart (n205 skirt).
   * Ricks sashes and bands 0.04-0.06 HW (R2 f043 red waist stripe, R4 f001 gold sash).
4. **Gloss and rim light sell the material.** Nearly every garment has:
   * a **white or pale curved specular streak** along the lit (left) edge, 0.01-0.02 HW wide, about 40-60 % of the torso height (R2 f043 coat, f097 coat, n207 coat);
   * a pale 1-px rim highlight on panel edges (n205: a pale pink vertical line on the white underskirt edge).
   * Hats have a larger **glossy crescent highlight** on the crown (n190 tricorne, R5 f047 top hat, R5 f071 bowler).
5. **Layering is shown with one overlap cue:**
   * A **V or notch at the neck revealing the shirt** (white triangle 0.15-0.25 HW wide). Seen on the pirate coat, captain waistcoat, tux, suit and yellow vest.
   * Or an **underskirt or centre panel in a contrasting colour** visible through the front opening (the white strip on the n205 gown is 0.19 HW wide; the grey dotted stomacher is 0.19 HW wide).
   * Or a **cross-collar** (R4 robes: two white bands crossing in an X / V at the neck, 0.05 HW wide, with a thin ink outline).
6. **Belts are the main horizontal anchor**:
   * Belt band 0.06-0.09 HW tall, dark, with a **dashed stitch line** along the centre (n207).
   * **Oversized buckle**: Zonked 0.36 x 0.19 HW, gold, rounded rectangle, with a star or skull emblem and a darker gold inner bevel. Ricks buckles are smaller, about 0.12 HW, and drawn as hollow squares (n606, R2 f097).
7. **Buttons are small and arranged in pairs or rows**:
   * Zonked: 0.032 HW gold dots with a dark ring and a highlight, in a **double-breasted 2 x 3** layout (n207, n606, R2 f043).
   * Ricks vest: 0.055 HW buttons with 2 thread holes (R5 f221).
8. **Sleeves do not exist.** Arms are thin ink lines (0.046 HW) that exit the capsule. Garment identity is carried by:
   * **shoulder decoration** (epaulette fringe, a row of short vertical gold dashes 0.04 x 0.015 HW along the collar/shoulder line, R2 f043 and f097);
   * **cuff dots or a short coloured band** on the arm line near the hand. This is rare; mostly nothing.
   * No sleeve shapes are drawn.
9. **Detail budget: 5-9 elements per hero garment, 2-4 for a background extra.**
   * Pirate coat n207 (8 elements): baldric strap with 5 rivets, lapel V with white shirt, 2 x 3 buttons, belt with stitch, big buckle, hem gold line, 4-5 skirt pleats, gloss streak.
   * Royal gown n205 (8): scalloped white lace collar, medallion on chain, dotted stomacher panel, dotted side panels, purple belt with buckle, white centre underskirt, pleats, 2 wavy gold bands, gold hem.
   * Naval uniform R2 f043 (5): gold fringe epaulettes, 2 x 3 gold buttons, red waist stripe, gloss streak, collar.
   * Ricks extras (R3 suits, R4 court) carry 2-3 elements: a tie, or a cross-collar plus a sash.
10. **Patterns are allowed, but in ONE zone only.** Dots on the stomacher, florals on the Hawaiian shirt (n203), wavy samurai lacing (n201), stripes on the newsboy cap (R5 f221), the lamellar grid on guard armour (R4 f027). Elsewhere the fabric stays flat with gloss.

---

## 2. Garment families observed

| Family | Example (crop) | Interior details drawn | Count |
|---|---|---|---|
| Pirate / historical coat | `garm_coat_pirate_zonked_n207`, `garm_coat_pirate_captain_r02_f097` | Baldric strap with rivets, V lapels with shirt, 2x3 buttons, belt with stitch and big buckle, gold hem line, skirt pleats, gloss. Ricks variant: yellow vertical bands converging to the waist, gold fringe collar, white jabot, horizontal waist band | 6-8 |
| Royal gown | `garm_gown_royal_zonked_n205`, `garm_dress_princess_zonked_n400_cell_r3c4` | Scalloped lace collar, pendant, dotted centre panel, belt, white underskirt panel, pleats, 2 wavy gold bands, hem trim | 8 |
| Captain waistcoat | `garm_waistcoat_captain_zonked_n606_right` | V-neck with shirt, double gold piping lines down the front, 2x4 buttons, belt with hollow square buckle | 5 |
| Naval / military uniform | `garm_uniform_naval_r02_f043` | Epaulette fringe, 2x3 gold buttons, red waist stripe, gloss. Hat: bicorne with gold edge piping and a red/white cockade roundel | 4-5 |
| Waistcoat / gentleman | `garm_vest_watchchain_r05_f071`, `garm_tophat_tailcoat_r05_f047` | Double-breasted gold buttons, **watch chain swag** of beads, gold welt-pocket bars, bow tie, shirt V, subtle dot texture. Tailcoat: lapel edge in a lighter tone, gold chain, gloss | 5-6 |
| Workman vest | `garm_vest_suspenders_r05_f221` | Suspenders (0.042 HW) with **dashed stitch** (dash 0.02 x 0.006, gap 0.017), buckle tabs, polka-dot bandana, pocket flaps with highlight edge, buttons with thread holes, placket line in a darker tone | 6 |
| East-Asian robe | `garm_robe_scholar_r04_f001`, `garm_robes_court_r04_f093` | White cross-collar X, gold sash band 0.06 HW, a lower robe panel separated by a horizontal seam. Very minimal | 3 |
| Emperor robe | `garm_armour_guards_robe_r04_f027` (centre figure) | Layered red/gold V collar over dark purple, red hem band | 3 |
| Armour | `garm_armour_guards_robe_r04_f027`, `garm_armour_helmet_guard_r04_f165`, `garm_armour_samurai_zonked_n201` | **Lamellar grid**: small rounded rectangles in rows, 0.05 x 0.035 HW cells, with a light top edge. Round chest mirror plate with a ring. Belt with buckle, red tabard skirt. Samurai: lacing rows of wavy lines, a skirt of hanging tassel plates | 4-5 |
| Chef | `garm_chef_jacket_zonked_n199`, `garm_chef_toque_apron_r02_f043_chef`, `garm_chef_toque_r02_f189` | Double-breasted dark buttons, red neckerchief V, chest pocket with pens, apron with pocket, skirt pleats. Toque: 6-8 vertical pleat lines in a light grey tone and a puffy cloud top | 5-6 |
| Professional | `garm_suit_tie_lanyard_r03_f021`, `garm_labcoat_doctor_zonked_n400_cell_r5c3`, `garm_tuxedo_bowtie_r01_f087` | Suit: shirt V, red tie with diagonal stripes, **lanyard plus ID badge**, lapel line in a darker tone. Lab coat: lapels, pocket with pen, head mirror (doctor). Tux: satin lapel tone, bow tie | 3-4 |
| Casual | `garm_shirt_floral_zonked_n203`, `garm_firefighter_zonked_n430` | Floral all-over pattern, collar, chest pocket, buttons. Firefighter: two reflective bands (yellow with a light centre line), dark coat | 3-4 |

### Hats and headwear

| Hat | Crop | Details |
|---|---|---|
| Pirate tricorne (Zonked) | `garm_hat_tricorne_zonked_n190` | Brim wider than the head (1.5 HW), **upturned brim tips**, **gold edge piping** on the brim (0.012 HW), skull emblem badge on the crown, **glossy crescent highlight** on the crown, crown separated from the brim by a darker band |
| Crown | `garm_hat_crown_zonked_n185` | 7 points, each tipped with a white pearl. A coloured gem row (red/blue/green) on the band. Gold with a darker lower bevel. Sparkle |
| Propeller cap | `garm_hat_propeller_zonked_n400_cell_r5c4` | 6 colour gores, propeller on top |
| Pharaoh nemes | `garm_headdress_pharaoh_zonked_n400_cell_r2c4` | Striped blue/gold lappets, uraeus emblem, beaded collar |
| Newsboy cap | `garm_cap_newsboy_r05_f221` | Pinstripe gores (white on navy), button on top, short dark brim |
| Bowler / top hat | `garm_vest_watchchain_r05_f071`, `garm_tophat_tailcoat_r05_f047` | Strong gloss crescent highlight, contrasting band, slightly curled brim |
| Bicorne | `garm_uniform_naval_r02_f043` | Gold edge piping, red/white roundel cockade |
| Pirate captain hat (Ricks) | `garm_coat_pirate_captain_r02_f097` | Purple crown, **gold chevron piping**, skull badge, huge white feather plume |
| Emperor hat | `garm_hat_emperor_r04_f087` | Flat mortarboard with 3 horizontal **gold bars** (flat bands, no outline), **hanging bead strings** (coloured dots with ink rings) on both sides |
| Guard helmet | `garm_armour_helmet_guard_r04_f165` | Ribbed dome (vertical rib lines), gold brow band, red plume |
| Chef toque | `garm_chef_toque_r02_f189` | Pleated band (vertical grey lines), cloud puff top |

---

## 3. Our kit today (from `06_libraries/outfits/*`, `hats/*`, `01_premade_cast/*`, `07_view_comparisons/turn_*`)

What we do well:
* The capsule silhouette is respected.
* Belts, a few buttons, pockets and sashes already exist.
* The pattern library (stripes, plaid, dots and so on) is large.
* Turnarounds are consistent.

What is weaker than the references:
1. **No gloss or specular streak** on fabric or hats. Fills use a soft gradient only, so materials all read as the same matte plastic.
2. **Interior lines are either missing or drawn in ink.** For example, the longcoat and uniform pockets use dark outlines. The references use darker fabric tones for construction lines and keep ink for hard parts only.
3. **No trims.** There is no gold piping, hem bands, wavy embroidery, lace scallops, epaulette fringe or stitch dashes. Historical and royal pieces (seacoat, tunic, our pirate captain) look like plain modern coats.
4. **Weak layering cues.** Most outfits have no shirt V at the neck and no contrasting underskirt or front panel. The dress is one block of colour.
5. **Buckles and buttons are tiny and flat.** Our buckle is about 0.06 HW against 0.19-0.36 HW in Zonked. Buttons have no ink ring or highlight.
6. **Hats lack definition.**
   * The tricorne is a flat navy dome with one gold rim line. It has no upturned tips, no emblem and no highlight.
   * The crown has no gems and no pearl tips.
   * Fedora, top hat and bowler have no gloss.
   * Wizard: the star badge is fine, but the hat has no rim highlight.
7. **Detail count.** Our hero outfits carry 2-4 elements against 5-9 in the references. The wardrobe sheet's 502 combos are mostly the same capsule with a print.

---

## 4. Prioritised improvements (each one is a small vector detail layer)

Line weights below are in HW. "Tone line" means the fabric colour multiplied by about 0.65, not ink.

| # | Improvement | Where | Spec |
|---|---|---|---|
| G1 | **Gloss streak layer** | All outfits (optional per material: satin/leather/wool) and all hard hats | Curved white streak at 70-85 % opacity along the lit edge. Width 0.012-0.02. Length 40-60 % of the panel height. Hats get a crescent of 0.25-0.35 HW on the crown |
| G2 | **Tone-line construction layer** | Coats, gowns, robes, dresses | Front opening, 3-5 pleat lines below the waist, lapel edges. 0.009 wide in tone colour. No ink |
| G3 | **Neck V reveal** | Coats, waistcoats, suits, tux, chef, uniform | White or shirt-colour triangle 0.18 W x 0.15 H at the neck, with an optional collar-point pair. Draw it under the coat layer |
| G4 | **Big buckle and stitched belt** | Pirate, historical, uniform, western | Belt 0.07 tall with a centre dashed stitch (dash 0.02, gap 0.015, 0.005 wide, lighter tone). Buckle rounded rectangle 0.30 x 0.16 in gold #E3B23C, inner bevel #B9871F, emblem slot (star/skull/anchor) 0.07, ink ring 0.008 |
| G5 | **Button set v2** | All buttoned garments | 0.035 gold or tone dots, ink ring 0.006, white highlight dot 0.01. Layouts: single 1x4, double 2x3, 2x4 |
| G6 | **Gold trim bands** | Royal, pirate, military, robes | Hem band 0.013. Vertical front piping pair 0.010, 0.04 apart. Wavy band (period 0.08, amplitude 0.027) in 1-2 rows near the hem. Flat fill, no outline |
| G7 | **Epaulette fringe** | Military, captain, pirate captain | A row of 6-9 short vertical gold dashes (0.015 x 0.04) along the shoulder/collar curve, on a gold bar 0.03 thick |
| G8 | **Underskirt / centre panel** | Gowns, royal robes, dress | Contrasting panel 0.18-0.20 wide from waist to hem (white or pattern), plus an optional dotted stomacher 0.19 W above the belt |
| G9 | **Lace scallop collar** | Royal, princess, Victorian | 5-7 white scallops along the neckline, 0.05 each |
| G10 | **Tricorne / pirate hat v2** | hats: tricorne | Brim 1.5 HW with upturned tips (+0.06), gold edge piping 0.012, a darker crown/brim separator band, skull emblem 0.10, gloss crescent. **Highest-impact hat fix** |
| G11 | **Crown v2** | hats: crown | 7 points with white pearl tips 0.04, a 3-gem band (red/blue/green, 0.05, ink ring), darker gold lower bevel 0.04, sparkle mark |
| G12 | **Cockade / emblem slot on hats** | Bicorne, tricorne, cap, police, captain | Circular roundel 0.10 (ring colours) or badge, placed at the crown front |
| G13 | **Cross-collar and sash** | Robes (East-Asian, monk, wizard, court) | White X-collar bands 0.05 wide with an ink edge 0.006. Waist sash 0.06 in gold or colour. A horizontal seam 0.35 HW above the hem |
| G14 | **Lamellar armour pattern** | Armour, guard, samurai | Rows of rounded rectangles 0.05 x 0.035 with a light top edge. Round chest plate 0.20 with ring. Red tabard skirt |
| G15 | **Suspenders with stitch** | Workman, western, farmer | Straps 0.04 wide in a dark tone, with stitch dashes and buckle tabs 0.04 square |
| G16 | **Watch chain and pocket welts** | Gentleman waistcoat, banker | Bead chain swag (beads 0.015, 12-16 beads) across the belly. 2 gold welt bars 0.06 x 0.012 at chest level |
| G17 | **Tie and lanyard** | Office, teacher, staff | Tie 0.06 W with diagonal stripes. Lanyard V of 0.01 lines plus an ID badge 0.08 x 0.10 |
| G18 | **Bead strings / dangles** | Emperor hat, jewellery, earrings | Hanging 3-4 coloured dots (0.04, ink ring 0.006) per side |
| G19 | **Toque pleats** | Chef hat | 6-8 vertical light-grey tone lines on the band, plus a cloud top made of 3 lobes |
| G20 | **Reflective bands** | Firefighter, construction | Two yellow bands 0.05 tall with a pale centre line 0.008 |

**Budget rule to keep the look minimalist:**
* Hero or historical outfit: **≤ 8 elements**. Everyday outfit: **≤ 4**. Background extras: **≤ 2**.
* Never more than one pattern zone per outfit.
* Ink stays for the silhouette and small hard parts only.
