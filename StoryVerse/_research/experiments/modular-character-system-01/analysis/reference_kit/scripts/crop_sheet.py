"""Labelled sheet of fixed-box crops over a frame range.
Usage: python crop_sheet.py <frames_dir> <prefix> <start> <end> <step> <x0> <y0> <x1> <y1> <tile_w> <cols> <out.jpg>
Frame files: <frames_dir>/<prefix>NNN.jpg (NNN = zero-based frame index)
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
d, pre = sys.argv[1], sys.argv[2]
s, e, st = map(int, sys.argv[3:6])
x0, y0, x1, y1 = map(int, sys.argv[6:10])
tw, cols, out = int(sys.argv[10]), int(sys.argv[11]), sys.argv[12]
th = int(tw * (y1 - y0) / (x1 - x0))
fr = [n for n in range(s, e + 1, st) if os.path.exists(os.path.join(d, f'{pre}{n:03d}.jpg'))]
rows = (len(fr) + cols - 1) // cols
try:
    font = ImageFont.truetype('arial.ttf', 13)
except Exception:
    font = ImageFont.load_default()
sh = Image.new('RGB', (cols * tw, rows * (th + 16)), (240, 238, 232))
dr = ImageDraw.Draw(sh)
for i, n in enumerate(fr):
    im = Image.open(os.path.join(d, f'{pre}{n:03d}.jpg')).crop((x0, y0, x1, y1)).resize((tw, th), Image.BILINEAR)
    x, y = (i % cols) * tw, (i // cols) * (th + 16)
    sh.paste(im, (x, y)); dr.text((x + 2, y + th + 1), f'n{n:03d} {n/30:.2f}s', fill=(0, 0, 0), font=font)
sh.save(out, quality=88); print(out, len(fr))
