import os, glob, json, csv, sys
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from metrics import load, stats, caption_mask
FR = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\frames"
rows = []
for f in sorted(glob.glob(os.path.join(FR, "*.jpg"))):
    b = os.path.basename(f)[:-4]
    parts = b.split("_"); src = parts[0]; env = parts[-1]; when = parts[1]
    rgb = load(f)
    m = caption_mask(*rgb.shape[:2])
    s = stats(rgb, m)
    rows.append(dict(frame=b, source=src, when=when, env=env, **{k: round(v, 4) if isinstance(v, float) else v for k, v in s.items()}))
    print(b, s["edge_strong"], s["colours"], round(s["sat_mean"],3))
out = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\measurements_frames.csv"
with open(out, "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
print(len(rows))
