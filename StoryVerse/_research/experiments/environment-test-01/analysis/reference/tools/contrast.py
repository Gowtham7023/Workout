import os, sys, json, csv
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from metrics import load, labmean, stats, lum
from boxes import CONTRAST
from sheet import FR
rows = []
for k, v in CONTRAST.items():
    if not v["char"]: continue
    p = os.path.join(FR, k + ".jpg")
    c = labmean(load(p, v["char"])); b = labmean(load(p, v["bg"]))
    bgrgb = load(p, v["bg"]); s = stats(bgrgb)
    rows.append(dict(frame=k, source=k[:2], char_L=round(c[0],1), bg_L=round(b[0],1), dL=round(abs(c[0]-b[0]),1),
                     dE76=round(float(np.linalg.norm(c-b)),1), bg_edge_strong=round(s["edge_strong"],4), bg_hf=round(s["hf"],3),
                     bg_sat=round(s["sat_mean"],3), bg_Lrms=round(s["L_rms"],3)))
    print(rows[-1])
with open(r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\measurements_contrast.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
for g in ("R", "V"):
    rs = [r for r in rows if r["source"][0] == g]
    print(g, "median dL", np.median([r["dL"] for r in rs]), "dE", np.median([r["dE76"] for r in rs]), "bg_hf", np.median([r["bg_hf"] for r in rs]), "bg_edge", np.median([r["bg_edge_strong"] for r in rs]), "bg_Lrms", np.median([r["bg_Lrms"] for r in rs]))
