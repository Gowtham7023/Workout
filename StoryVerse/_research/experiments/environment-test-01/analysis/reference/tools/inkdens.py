import os, sys, csv
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, cv2
from metrics import load, lum
from regions import REG
FR = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\frames"
def ink(rgb):
    L = (lum(rgb) * 255).astype(np.uint8)
    bh = cv2.morphologyEx(L, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    return float(((bh > 40) & (L < 90)).mean())   # thin dark strokes: much darker than surroundings and dark in absolute terms
res = {}
for cat, d in REG.items():
    for k, b in d.items():
        res.setdefault((cat, k[0]), []).append(ink(load(os.path.join(FR, k + ".jpg"), b)))
for (cat, g), v in sorted(res.items()): print(cat, "REF" if g == "R" else "V3", "ink-line density median %.4f" % np.median(v), [round(x, 4) for x in v])
