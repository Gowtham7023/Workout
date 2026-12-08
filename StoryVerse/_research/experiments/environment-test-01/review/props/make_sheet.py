# Contact sheets for the props agent. usage:
#   python review/props/make_sheet.py out.png "Title" cols tile label1=path1 label2=path2 ...   (path may be a glob prefix)
#   a label of "## Group" starts a new labelled row group
import sys
from PIL import Image, ImageDraw, ImageFont

out, title, cols, tile = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
items = []
for a in sys.argv[5:]:
    if a.startswith("##"):
        items.append(("group", a[2:].strip(), None))
    else:
        lab, p = a.split("=", 1)
        items.append(("img", lab, p))
F = ImageFont.truetype("arial.ttf", 20)
FT = ImageFont.truetype("arial.ttf", 30)
FG = ImageFont.truetype("arialbd.ttf", 22)
# layout: groups start new rows
rows = []
cur = None
for kind, lab, p in items:
    if kind == "group":
        cur = {"title": lab, "cells": []}
        rows.append(cur)
    else:
        if cur is None:
            cur = {"title": None, "cells": []}
            rows.append(cur)
        cur["cells"].append((lab, p))
lab_h, grp_h, pad = 30, 34, 8
H = 60
for r in rows:
    n = (len(r["cells"]) + cols - 1) // cols
    H += (grp_h if r["title"] else 0) + n * (tile + lab_h + pad)
W = cols * (tile + pad) + pad
S = Image.new("RGB", (W, H), (28, 27, 31))
d = ImageDraw.Draw(S)
d.text((pad, 14), title, font=FT, fill=(240, 236, 226))
y = 60
for r in rows:
    if r["title"]:
        d.text((pad, y + 4), r["title"], font=FG, fill=(140, 200, 235))
        y += grp_h
    for i, (lab, p) in enumerate(r["cells"]):
        cx, cy = pad + (i % cols) * (tile + pad), y + (i // cols) * (tile + lab_h + pad)
        try:
            im = Image.open(p).convert("RGB")
            im.thumbnail((tile, tile))
            S.paste(im, (cx, cy))
        except Exception as e:
            d.text((cx, cy), "missing", font=F, fill=(255, 90, 90))
        d.text((cx + 2, cy + tile + 4), lab, font=F, fill=(230, 226, 216))
    y += ((len(r["cells"]) + cols - 1) // cols) * (tile + lab_h + pad)
S.save(out, quality=90)
print(out, S.size)
