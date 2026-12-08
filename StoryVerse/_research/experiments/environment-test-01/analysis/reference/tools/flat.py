import os, sys, csv, glob
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, cv2
from metrics import load, lum, CAP
FR = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\frames"
OUT = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\measurements_frames.csv"
rows = list(csv.DictReader(open(OUT)))
for r in rows:
    rgb = load(os.path.join(FR, r["frame"] + ".jpg")); L = lum(rgb); H, W = L.shape
    B = 16; n = 0; flat = 0; flat_top = 0; n_top = 0
    for y in range(0, H - B + 1, B):
        if CAP[0]*H - B < y < CAP[1]*H: continue
        for x in range(0, W - B + 1, B):
            blk = L[y:y+B, x:x+B]; sd = blk.std(); rng = blk.max() - blk.min()
            f = sd < 0.012 and rng < 0.06
            n += 1; flat += f
            if y < H / 3: n_top += 1; flat_top += f
    r["flat_frac"] = round(flat / n, 4); r["flat_frac_top"] = round(flat_top / n_top, 4)
with open(OUT, "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
import collections
g = collections.defaultdict(list)
for r in rows:
    g[r["source"]].append(float(r["flat_frac"]))
    if r["source"] != "V3" and r["source"] != "R6": g["REF"].append(float(r["flat_frac"]))
for k, v in g.items(): print(k, len(v), "median flat_frac", round(float(np.median(v)), 3))
for r in rows:
    if r["source"] == "V3": print(r["frame"], r["flat_frac"], r["flat_frac_top"])
