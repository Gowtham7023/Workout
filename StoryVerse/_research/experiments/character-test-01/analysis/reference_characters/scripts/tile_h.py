"""Tile images at a common height with captions. Usage: tile_h.py out.jpg height img1 img2 ..."""
import sys, os
from PIL import Image, ImageDraw
h = int(sys.argv[2]); ims = []
for p in sys.argv[3:]:
    im = Image.open(p).convert('RGB'); ims.append((os.path.basename(p), im.resize((max(1, int(im.width * h / im.height)), h))))
W = sum(i.width for _, i in ims) + 4 * len(ims)
out = Image.new('RGB', (W, h + 14), (0, 0, 0)); d = ImageDraw.Draw(out); x = 0
for n, i in ims:
    out.paste(i, (x, 14)); d.text((x + 2, 1), n[:40], fill=(255, 255, 255)); x += i.width + 4
out.save(sys.argv[1], quality=85)
