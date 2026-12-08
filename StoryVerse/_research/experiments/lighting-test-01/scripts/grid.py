"""Labelled grid: rows = frame ids, columns = variants (same round).
usage: python -I scripts/grid.py <round> <out.png> <scale> <frames comma list e.g. wide_f345,room_f945> <variant> [variant ...]"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
rnd, out, sc, frames, vs = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4].split(","), sys.argv[5:]
d = os.path.join("stills", f"round{rnd}")
ims = [[Image.open(os.path.join(d, f"{v}_{f}.png")).convert("RGB") for v in vs] for f in frames]
w, h = int(ims[0][0].width * sc), int(ims[0][0].height * sc)
G = Image.new("RGB", (len(vs) * (w + 6) + 6, len(frames) * (h + 6) + 34), (20, 20, 20))
dr = ImageDraw.Draw(G)
try: font = ImageFont.truetype("arial.ttf", 20)
except OSError: font = ImageFont.load_default()
for j, v in enumerate(vs): dr.text((6 + j * (w + 6) + 4, 6), v, fill=(240, 240, 240), font=font)
for i, row in enumerate(ims):
    for j, im in enumerate(row):
        G.paste(im.resize((w, h), Image.LANCZOS), (6 + j * (w + 6), 34 + i * (h + 6)))
os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
G.save(out); print(out, G.size)
