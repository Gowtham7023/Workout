"""Zoomed crop strips for close visual inspection.
usage: python -I scripts/crops.py <out.png> <x0> <y0> <w> <h> <zoom> <label=path> [<label=path> ...]
Crops the same box from every image, scales by <zoom> (nearest, so pixels/noise stay visible) and lays them side by side."""
import sys
from PIL import Image, ImageDraw, ImageFont

out, x0, y0, w, h, z = sys.argv[1], *map(int, sys.argv[2:6]), float(sys.argv[6])
items = [a.split("=", 1) for a in sys.argv[7:]]
W, H = int(w * z), int(h * z)
im = Image.new("RGB", (len(items) * (W + 8), H + 30), (24, 24, 24))
dr = ImageDraw.Draw(im)
try:
    f = ImageFont.truetype("arial.ttf", 18)
except OSError:
    f = ImageFont.load_default()
for i, (lab, p) in enumerate(items):
    c = Image.open(p).convert("RGB").crop((x0, y0, x0 + w, y0 + h)).resize((W, H), Image.NEAREST)
    im.paste(c, (i * (W + 8), 30))
    dr.text((i * (W + 8) + 6, 5), lab, fill=(240, 240, 240), font=f)
im.save(out)
print(out, im.size)
