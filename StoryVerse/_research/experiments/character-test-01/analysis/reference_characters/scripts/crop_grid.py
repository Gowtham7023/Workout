"""Crop a region of a full-res frame and draw a fine grid labelled in full-res px. Usage: crop_grid.py out.jpg frame.png x0 y0 x1 y1 [step] [maxh]"""
import sys
from PIL import Image, ImageDraw
out, p = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = map(int, sys.argv[3:7])
step = int(sys.argv[7]) if len(sys.argv) > 7 else 50
maxh = int(sys.argv[8]) if len(sys.argv) > 8 else 900
im = Image.open(p).convert('RGB').crop((x0, y0, x1, y1))
s = min(1.0, maxh / im.height)
im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
d = ImageDraw.Draw(im)
for x in range((x0 // step + 1) * step, x1, step):
    d.line([((x - x0) * s, 0), ((x - x0) * s, im.height)], fill=(255, 0, 255) if x % (2 * step) == 0 else (120, 0, 120), width=1)
    if x % (2 * step) == 0: d.text(((x - x0) * s + 2, 2), str(x), fill=(255, 255, 0))
for y in range((y0 // step + 1) * step, y1, step):
    d.line([(0, (y - y0) * s), (im.width, (y - y0) * s)], fill=(0, 255, 255) if y % (2 * step) == 0 else (0, 120, 120), width=1)
    if y % (2 * step) == 0: d.text((2, (y - y0) * s + 2), str(y), fill=(255, 255, 0))
im.save(out, quality=88)
