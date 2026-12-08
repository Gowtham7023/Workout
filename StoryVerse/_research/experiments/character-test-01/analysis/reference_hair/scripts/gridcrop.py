"""Reading aid: gridded crops (full-res pixel units) of rough head boxes, tiled into batch images.
Usage: python gridcrop.py <out_name> <frame_stem>:x0,y0,x1,y1 ...
Grid every 50 px, labelled every 100 px, so head circles can be read in full-res coordinates.
"""
import sys, os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILE = 620

def one(stem, box):
    im = Image.open(os.path.join(ROOT, "frames", stem + ".jpg")).convert("RGB")
    x0, y0, x1, y1 = box
    c = im.crop(box)
    s = TILE / max(x1 - x0, y1 - y0)
    c = c.resize((int((x1 - x0) * s), int((y1 - y0) * s)))
    d = ImageDraw.Draw(c)
    for gx in range((x0 // 50 + 1) * 50, x1, 50):
        X = (gx - x0) * s
        d.line([(X, 0), (X, c.height)], fill=(255, 0, 255) if gx % 100 == 0 else (0, 255, 255), width=1)
        if gx % 100 == 0:
            d.text((X + 2, 2), str(gx), fill=(255, 255, 0))
    for gy in range((y0 // 50 + 1) * 50, y1, 50):
        Y = (gy - y0) * s
        d.line([(0, Y), (c.width, Y)], fill=(255, 0, 255) if gy % 100 == 0 else (0, 255, 255), width=1)
        if gy % 100 == 0:
            d.text((2, Y + 2), str(gy), fill=(255, 255, 0))
    d.rectangle([0, c.height - 14, 200, c.height], fill=(0, 0, 0))
    d.text((3, c.height - 13), stem, fill=(255, 255, 255))
    return c

def main():
    name = sys.argv[1]
    tiles = []
    for a in sys.argv[2:]:
        stem, b = a.split(":")
        tiles.append(one(stem, tuple(int(v) for v in b.split(","))))
    cols = 3
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * TILE, rows * TILE), (30, 30, 30))
    for k, t in enumerate(tiles):
        sheet.paste(t, ((k % cols) * TILE, (k // cols) * TILE))
    sheet.save(os.path.join(ROOT, "_browse", name + ".jpg"), quality=85)

if __name__ == "__main__":
    main()
