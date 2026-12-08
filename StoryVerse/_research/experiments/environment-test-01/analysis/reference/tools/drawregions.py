import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw
from regions import REG, DEPTH
from sheet import grid, FR
cols = {"ground": (60,255,60), "facade": (255,160,0), "interior_bg": (60,200,255), "far": (255,255,255), "mid": (255,0,255), "near": (255,255,0)}
ims = {}
def get(k):
    if k not in ims: ims[k] = Image.open(os.path.join(FR, k + ".jpg")).convert("RGB").resize((540, 960))
    return ims[k]
for cat, d in REG.items():
    for k, b in d.items():
        im = get(k); x0,y0,x1,y1 = b; ImageDraw.Draw(im).rectangle([x0*540,y0*960,x1*540,y1*960], outline=cols[cat], width=5)
for k, d in DEPTH.items():
    for cat, b in d.items():
        im = get(k); x0,y0,x1,y1 = b; ImageDraw.Draw(im).rectangle([x0*540+3,y0*960+3,x1*540-3,y1*960-3], outline=cols[cat], width=4)
keys = sorted(ims)
grid([ims[k] for k in keys], 9, 240, 427, title="Measurement regions: green ground, orange facade, blue interior bg; depth bands white far / magenta mid / yellow near", out=sys.argv[1], fs=14, title_fs=24)
print(len(keys))
