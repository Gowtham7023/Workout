"""Tile images into one sheet: montage.py out.jpg img1 img2 ... (height 300 each, 6 per row)"""
import sys, os
from PIL import Image, ImageDraw
out, paths = sys.argv[1], sys.argv[2:]
H, cols = 300, 6
ims = []
for p in paths:
    im = Image.open(p).convert("RGB"); im = im.resize((int(im.width * H / im.height), H)); ims.append((os.path.basename(p), im))
W = max(i.width for _, i in ims)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W, rows * H), (25, 25, 25)); d = ImageDraw.Draw(sheet)
for k, (n, im) in enumerate(ims):
    x, y = (k % cols) * W, (k // cols) * H
    sheet.paste(im, (x, y)); d.rectangle([x, y, x + 90, y + 14], fill=(0, 0, 0)); d.text((x + 2, y + 1), n, fill=(255, 255, 0))
sheet.save(out, quality=85)
