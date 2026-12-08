import os, sys, csv, json
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from metrics import load, stats, labmean
from regions import REG, DEPTH
from sheet import FR
OUT = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference"
rows = []
for cat, d in REG.items():
    for k, b in d.items():
        s = stats(load(os.path.join(FR, k + ".jpg"), b))
        rows.append(dict(kind="region", category=cat, frame=k, source=k[:2] if k[0]=="V" else k[:2], **{x: round(s[x], 4) for x in ("edge_strong","edge_any","hf","colours","entropy","sat_mean","val_mean","L_rms")}))
summary = {}
for cat in REG:
    for g in ("R", "V"):
        rs = [r for r in rows if r["category"] == cat and r["frame"][0] == g]
        summary[f"{cat}_{'REF' if g=='R' else 'V3'}"] = {x: round(float(np.median([r[x] for r in rs])), 4) for x in ("edge_strong","edge_any","hf","colours","entropy","sat_mean","L_rms")} | {"n": len(rs)}
drows = []
for k, d in DEPTH.items():
    res = {}
    for band, b in d.items():
        rgb = load(os.path.join(FR, k + ".jpg"), b); s = stats(rgb); lab = labmean(rgb)
        res[band] = dict(sat=s["sat_mean"], rms=s["L_rms"], L=float(lab[0]), edge=s["edge_strong"], hf=s["hf"])
    drows.append(dict(kind="depth", frame=k, sat_far=round(res["far"]["sat"],3), sat_mid=round(res["mid"]["sat"],3), sat_near=round(res["near"]["sat"],3),
        rms_far=round(res["far"]["rms"],3), rms_near=round(res["near"]["rms"],3), L_far=round(res["far"]["L"],1), L_near=round(res["near"]["L"],1),
        hf_far=round(res["far"]["hf"],3), hf_near=round(res["near"]["hf"],3),
        sat_ratio_far_near=round(res["far"]["sat"]/max(res["near"]["sat"],1e-3),3), rms_ratio_far_near=round(res["far"]["rms"]/max(res["near"]["rms"],1e-3),3)))
with open(os.path.join(OUT, "measurements_regions.csv"), "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
with open(os.path.join(OUT, "measurements_depth.csv"), "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(drows[0].keys())); w.writeheader(); w.writerows(drows)
json.dump(dict(region_medians=summary), open(os.path.join(OUT, "_tmp_summary.json"), "w"), indent=1)
for k, v in summary.items(): print(k, v)
for r in drows: print(r)
