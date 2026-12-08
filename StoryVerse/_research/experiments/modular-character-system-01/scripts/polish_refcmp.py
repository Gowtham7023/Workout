# side-by-side reference vs ours sheets for the final polish review (review evidence only; nothing traced)
import sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype("arial.ttf", 30)
def sbs(items, out, H=1100):
    ims = [(Image.open(p).convert("RGB"), lab) for p, lab in items]
    ims = [(im.resize((int(im.width * H / im.height), H)), lab) for im, lab in ims]
    W = sum(im.width for im, _ in ims) + 20 * (len(ims) - 1)
    o = Image.new("RGB", (W, H + 56), (242, 238, 230)); d = ImageDraw.Draw(o); x = 0
    for im, lab in ims:
        o.paste(im, (x, 56)); d.text((x + 12, 12), lab, fill=(40, 30, 40), font=F); x += im.width + 20
    o.save(out)
R = "../../references/character_system/"
P = "sheets/polish/"
O = "review/phase9h_final_review/11_reference_comparison/"
jobs = {
 "07_polish_primary_base_vs_K1_turn": [(R + "01_primary_base_reference.png", "REFERENCE: primary base"), (P + "validate/turn_K1.png", "OURS: K1 turnaround + polished expressions")],
 "08_polish_concept_sheet_vs_cast": [(R + "02_approved_concept_sheet.png", "REFERENCE: approved concept sheet"), (P + "cast/cast_05.png", "OURS: polished cast (history)")],
 "09_polish_expressions_ref_vs_ours": [("analysis/polish_refs/sheets/expressions_ref_1.png", "REFERENCE: expression crops"), (P + "validate/expressions_60.png", "OURS: 60 polished expressions")],
 "10_polish_garments_ref_vs_ours": [("analysis/polish_refs/sheets/garments_ref_1.png", "REFERENCE: garment crops"), (P + "premium_costumes.png", "OURS: premium costumes")],
}
if len(sys.argv) > 1:
    jobs = {"11_polish_video_evidence_vs_engine": [(R + "03_video_evidence_sheet.jpg", "REFERENCE: video evidence"), (sys.argv[1], "OURS: P3 in-engine (k_polish_turn)"), (sys.argv[2], "OURS: P3 in-engine (k_polish_walk)")]}
for k, v in jobs.items(): sbs(v, O + k + ".png"); print(k)
