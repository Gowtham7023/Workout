"""Tight head crops (skull height 2*RW scaled to 400 px) and the labelled comparison sheets.
Circles come from metrics/hair_metrics.json and metrics/r1_hair_metrics.json (fitted), or MANUAL below
(read off the gridded reading aids in _browse/). Writes crops/*.jpg and sheets/*.jpg.
"""
import os, json, math
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
R1SRC = r"C:\StoryVerse\_research\experiments\character-test-01\sheets\R1_preview"
FONT = ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf", 20)
FONTB = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 26)

M = json.load(open(os.path.join(ROOT, "metrics", "hair_metrics.json")))
MR = json.load(open(os.path.join(ROOT, "metrics", "r1_hair_metrics.json")))
DESC = {"A": "brown cap, side-part tick", "B": "centre-part swept, light", "C": "grey receding band + crown notch",
        "D": "black swoop cap", "E": "brown angular mop + fringe", "F": "dark cap, slanted hairline",
        "G": "pulled-back cap + topknot", "H": "hair under hat"}
# id: (frame, cx, cy, RW, style, view, note)
MANUAL = {
    "C5": ("REF-03_t30.00", 530, 1035, 195, "C", "3/4", "boss peeking, tilted"),
    "C6": ("REF-03_t32.00", 527, 1230, 350, "C", "3/4", "boss close, tilted"),
    "H5": ("REF-05_t37.00", 108, 650, 178, "H", "3/4", "engineer near side"),
    "H6": ("REF-05_t15.00", 659, 690, 266, "H", "3/4", "bowler boss, grey patch"),
    "D7": ("REF-03_t22.00", 426, 844, 85, "D", "rear", "coworker from behind"),
    "D8": ("REF-03_t22.00", 869, 927, 87, "D", "rear 3/4", "coworker from behind"),
    "D9": ("REF-03_t21.00", 256, 738, 127, "D", "top-down", "worker seen from above"),
    "A8": ("REF-01_t12.50", 446, 722, 210, "A", "tilted down", "boy asleep, head down"),
    "A9": ("REF-01_t35.87", 336, 945, 172, "A", "3/4", "boy 3/4 left"),
    "R1_jen_34": ("R1_jen_turn.png", 490, 200, 110, "R1", "3/4", "Jensen"),
    "R1_jen_side": ("R1_jen_turn.png", 797, 203, 108, "R1", "side", "Jensen"),
    "R1_roomie_front": ("R1_roomie_turn.png", 190, 185, 92, "R1", "front", "Roomie"),
    "R1_bro_34": ("R1_bro_turn.png", 501, 211, 102, "R1", "3/4", "Brother"),
    "R1_bro_side": ("R1_bro_turn.png", 799, 211, 102, "R1", "side", "Brother"),
    "R1_uncle_front": ("R1_uncle_turn.png", 196, 174, 98, "R1", "front", "Uncle"),
    "R1_mom": ("R1_cast.png", 1560, 236, 74, "R1", "front", "Mom (cast sheet, circle approx.)"),
    "R1_girl1": ("R1_cast.png", 1800, 958, 74, "R1", "front", "Girl 1 (cast sheet, circle approx.)"),
    "R1_headmaster": ("R1_cast.png", 840, 214, 82, "R1", "front", "Headmaster (cast sheet, circle approx.)"),
}

def info(iid):
    if iid in MANUAL:
        f, cx, cy, RW, st, view, note = MANUAL[iid]
        return dict(frame=f, cx=cx, cy=cy, RW=RW, style=st, view=view, note=note, measured=False)
    if iid in M:
        v = M[iid]; return dict(frame=v["frame"], cx=v["cx"], cy=v["cy"], RW=v["RW"], style=v["style"], view=v["view"], note=v["note"], measured=True, m=v)
    v = MR[iid]
    return dict(frame=v["frame"], cx=v["cx"], cy=v["cy"], RW=v["RW"], style="R1", view=v["view"], note=iid[3:].split("_")[0].capitalize(), measured=True, m=v)

def src_image(frame):
    if frame.endswith(".png"):
        return Image.open(os.path.join(R1SRC, frame)).convert("RGB")
    return Image.open(os.path.join(ROOT, "frames", frame + ".jpg")).convert("RGB")

def crop(iid, circle=False, save=True):
    d = info(iid)
    cx, cy, RW = d["cx"], d["cy"], d["RW"]
    s = 200.0 / RW
    box = (cx - 1.5 * RW, cy - 1.75 * RW, cx + 1.5 * RW, cy + 1.15 * RW)
    im = src_image(d["frame"])
    W, H = 600, 580
    out = Image.new("RGB", (W, H), (60, 60, 60))
    # crop with padding
    bx0, by0, bx1, by1 = [int(round(v)) for v in box]
    c = im.crop((bx0, by0, bx1, by1)).resize((W, H), Image.LANCZOS)
    out.paste(c, (0, 0))
    del im
    if circle:
        dr = ImageDraw.Draw(out)
        ccx, ccy, r = 1.5 * RW * s, 1.75 * RW * s, 200
        for a in range(0, 360, 6):
            a0, a1 = math.radians(a), math.radians(a + 3)
            dr.line([(ccx + r * math.sin(a0), ccy - r * math.cos(a0)), (ccx + r * math.sin(a1), ccy - r * math.cos(a1))], fill=(0, 230, 255), width=2)
    if save and not circle:
        lab = out.copy(); dl = ImageDraw.Draw(lab)
        dl.rectangle([0, 0, W, 28], fill=(0, 0, 0)); dl.text((6, 3), f"{iid}  {d['frame']}  {d['view']}", font=FONT, fill=(255, 255, 0))
        lab.save(os.path.join(ROOT, "crops", iid + ".jpg"), quality=90)
    return out, d

def label_lines(iid, d):
    l1 = f"{iid}  {d['frame'].replace('.png', '')}  [{d['view']}]"
    st = d["style"]
    l2 = DESC.get(st, "") if st != "R1" else "OUR R1 (rejected) - " + d["note"]
    l3 = ""
    if d.get("measured") and "m" in d:
        hl = d["m"]["hairline"]; ov = d["m"]["overhang"]
        def g(k):
            v = hl.get(k); return "-" if v is None else f"{v:.2f}"
        def o(k):
            v = ov.get(k); return "-" if v is None else f"{v:+.2f}"
        l3 = f"hairline@u-.6/0/+.6: {g('-0.6')}/{g('0.0')}/{g('0.6')}H  over@-60/0/+60: {o('-60')}/{o('0')}/{o('60')}RW"
    return l1, l2, l3

def tile(iid, tw=480, circle=True):
    img, d = crop(iid, circle=circle, save=False)
    th = int(img.height * tw / img.width)
    img = img.resize((tw, th), Image.LANCZOS)
    t = Image.new("RGB", (tw, th + 78), (22, 22, 22)); t.paste(img, (0, 0))
    dr = ImageDraw.Draw(t)
    l1, l2, l3 = label_lines(iid, d)
    col = (255, 120, 120) if d["style"] == "R1" else (255, 235, 90)
    dr.text((6, th + 3), l1, font=FONT, fill=col)
    dr.text((6, th + 27), l2, font=FONT, fill=(230, 230, 230))
    if l3:
        dr.text((6, th + 51), l3, font=ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf", 15), fill=(150, 220, 255))
    return t

def sheet(name, title, rows, extra=None, tw=480, note=None):
    tiles = [[tile(i, tw) for i in r] for r in rows]
    cols = max(len(r) for r in rows)
    th = tiles[0][0].height
    Wd = cols * tw
    hdr = 70 if note else 44
    exh = sum(e.height for e in (extra or []))
    sh = Image.new("RGB", (Wd, hdr + len(rows) * th + exh), (12, 12, 12))
    dr = ImageDraw.Draw(sh)
    dr.text((10, 8), title, font=FONTB, fill=(255, 255, 255))
    if note:
        dr.text((10, 42), note, font=FONT, fill=(170, 220, 255))
    y = hdr
    for r in tiles:
        for k, t in enumerate(r):
            sh.paste(t, (k * tw, y))
        y += th
    for e in (extra or []):
        sh.paste(e, (0, y)); y += e.height
    sh.save(os.path.join(ROOT, "sheets", name), quality=88)
    print(name, sh.size)

def strip_row(path, width, label):
    im = Image.open(path).convert("RGB")
    h = int(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    t = Image.new("RGB", (width, h + 30), (22, 22, 22)); t.paste(im, (0, 30))
    ImageDraw.Draw(t).text((6, 4), label, font=FONT, fill=(255, 235, 90))
    return t

def main():
    os.makedirs(os.path.join(ROOT, "crops"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "sheets"), exist_ok=True)
    allids = [k for k in M] + list(MANUAL)
    for i in allids + [k for k in MR]:
        try:
            crop(i)
        except Exception as e:
            print("crop fail", i, e)
    note = "Dashed cyan = fitted skull circle (radius RW). Head height scaled to 400 px in every crop. hairline = depth of hair edge below skull top (fraction of head height H) at u=x/RW; over = hair beyond outline (RW)."
    sheet("hair_front.jpg", "Reference hair - FRONT views (5 refs, 7 hairstyle families)",
          [["A2", "A5", "A6", "B1", "B3"], ["C2", "C4", "D2", "D5", "D6"], ["E1", "E2", "E5", "F3", "G2"]], note=note)
    seq = os.path.join(ROOT, "seq")
    sheet("hair_34_side.jpg", "Reference hair - THREE-QUARTER / SIDE / TILTED views + head-turn strips",
          [["A9", "A7", "A8", "C5", "C6"], ["D1", "D9", "E3", "H2", "H7"]], note=note,
          extra=[strip_row(os.path.join(seq, "REF-03_worker_f372.jpg"), 2400, "REF-03 f372-f402 (every 2nd frame): worker turns 3/4 -> profile-ish -> 3/4; hair mass is swapped per view and moves rigidly with the skull (no sway, no lag)"),
                 strip_row(os.path.join(seq, "REF-01_boy_move_f1074.jpg"), 2400, "REF-01 f1074-f1104: boy 3/4 then front close-up; hair rigid, part tick moves with the face")])
    sheet("hair_rear.jpg", "Reference hair - REAR / top views (all REF-03; other refs show hats from behind)",
          [["D3", "D4", "D7", "D8"]], note=note, tw=600,
          extra=[strip_row(os.path.join(seq, "REF-03_rear_f480.jpg"), 2400, "REF-03 f480-f510: worker from behind; hair = dark cap over top 60-70 % of the disc, straight lower edge, 2-3 grey arc sheens; rigid")])
    sheet("hair_under_hats.jpg", "Reference hair UNDER HATS (REF-05) + pulled-back topknot (REF-04)",
          [["H1", "H3", "H4", "H2", "H5"], ["H6", "H7", "G1", "G3", "C1"]], note=note,
          extra=[strip_row(os.path.join(seq, "REF-05_engineer_turn_f1380.jpg"), 2400, "REF-05 f1380-f1410: engineer turns front <-> 3/4; the hair patch under the cap sits on the BACK of the skull and is revealed by yaw; front = only slivers")])
    sheet("ref_vs_R1_hair.jpg", "Our R1 hair (red labels) vs reference hair (yellow) - same head height, cyan = skull circle",
          [["R1_jen_front", "D5", "E1", "A5", "R1_roomie_front"],
           ["R1_jen_34", "D1", "A9", "E3", "R1_jen_side"],
           ["R1_jen_back", "D4", "D3", "R1_roomie_back", "D8"],
           ["R1_bro_front", "R1_bro_side", "H1", "H2", "H7"],
           ["R1_uncle_front", "H4", "R1_headmaster", "C4", "R1_mom"]], note=note)

if __name__ == "__main__":
    main()
