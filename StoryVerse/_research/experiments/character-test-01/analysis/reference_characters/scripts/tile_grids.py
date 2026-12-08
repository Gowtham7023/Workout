"""Tile gridded previews side by side (for landmark reading). Usage: tile_grids.py out.jpg a.jpg b.jpg ..."""
import sys, os
from PIL import Image, ImageDraw
ims = [Image.open(p) for p in sys.argv[2:]]
W = sum(i.width for i in ims) + 6 * (len(ims) - 1)
H = max(i.height for i in ims) + 16
out = Image.new('RGB', (W, H), (0, 0, 0)); d = ImageDraw.Draw(out); x = 0
for p, i in zip(sys.argv[2:], ims):
    out.paste(i, (x, 16)); d.text((x + 2, 2), os.path.basename(p).replace('_grid.jpg', ''), fill=(255, 255, 255)); x += i.width + 6
out.save(sys.argv[1], quality=88)
