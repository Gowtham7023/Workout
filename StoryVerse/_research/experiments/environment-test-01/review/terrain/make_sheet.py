# Terrain agent: compose labelled contact sheets from envrender frames.
# usage: python review/terrain/make_sheet.py <out.png> <cols> <frame_png>:<label> ...
import sys
from PIL import Image, ImageDraw, ImageFont

out, cols, items = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = []
for it in items:
    p, lab = it.rsplit(":", 1) if ":" in it[3:] else (it, "")
    ims.append((Image.open(p).convert("RGB"), lab))
w, h = ims[0][0].size
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w, rows * h), (24, 24, 24))
try:
    font = ImageFont.truetype("arial.ttf", 20)
except OSError:
    font = ImageFont.load_default()
for i, (im, lab) in enumerate(ims):
    x, y = (i % cols) * w, (i // cols) * h
    sheet.paste(im.resize((w, h)), (x, y))
    if lab:
        d = ImageDraw.Draw(sheet)
        tw = d.textlength(lab, font=font)
        d.rectangle([x + 6, y + 6, x + 16 + tw, y + 34], fill=(0, 0, 0))
        d.text((x + 11, y + 9), lab, fill=(240, 240, 240), font=font)
sheet.save(out)
print(out, sheet.size)
