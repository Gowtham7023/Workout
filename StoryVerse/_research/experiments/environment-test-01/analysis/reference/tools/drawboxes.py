import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw
from boxes import CONTRAST
from sheet import grid, FR
items = []
for k, v in CONTRAST.items():
    if not v["char"]: continue
    im = Image.open(os.path.join(FR, k + ".jpg")).convert("RGB").resize((540, 960))
    d = ImageDraw.Draw(im)
    for name, col in (("char", (255, 60, 60)), ("bg", (60, 200, 255))):
        x0, y0, x1, y1 = v[name]; d.rectangle([x0*540, y0*960, x1*540, y1*960], outline=col, width=4)
    items.append(im)
g = grid(items, 8, 300, 533, title="Measurement boxes: red = character, blue = adjacent background", out=sys.argv[1])
