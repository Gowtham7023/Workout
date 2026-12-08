"""Reading aid: crop around each seed with the seed marked and a 50-px grid (full-res units)."""
import sys, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from instances import INST
ids = sys.argv[1:]
tiles = []
for iid, stem, (sx, sy), *_ in INST:
    if ids and iid not in ids: continue
    im = Image.open(os.path.join(ROOT, "frames", stem + ".jpg")).convert("RGB")
    x0, y0 = max(0, sx - 450), max(0, sy - 500); x1, y1 = min(1080, x0 + 900), min(1920, y0 + 900)
    c = im.crop((x0, y0, x1, y1)); d = ImageDraw.Draw(c)
    for g in range((x0 // 100 + 1) * 100, x1, 100): d.line([(g - x0, 0), (g - x0, c.height)], fill=(255, 0, 255)); d.text((g - x0 + 2, 2), str(g), fill=(255, 255, 0))
    for g in range((y0 // 100 + 1) * 100, y1, 100): d.line([(0, g - y0), (c.width, g - y0)], fill=(255, 0, 255)); d.text((2, g - y0 + 2), str(g), fill=(255, 255, 0))
    d.ellipse([sx - x0 - 8, sy - y0 - 8, sx - x0 + 8, sy - y0 + 8], fill=(255, 0, 0))
    d.text((10, c.height - 20), iid, fill=(255, 255, 255))
    tiles.append(c.resize((c.width // 2, c.height // 2)))
cols = 5; W = 450; rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W, rows * W), (20, 20, 20))
for k, t in enumerate(tiles): sheet.paste(t, ((k % cols) * W, (k // cols) * W))
sheet.save(os.path.join(ROOT, "_browse", "seeds.jpg"), quality=85)
