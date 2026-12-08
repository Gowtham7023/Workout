"""Reference-oriented lighting metrics for a round's stills (reuses analysis/reference_lighting/lighting_metrics.metrics).
usage: python -I scripts/ref_compare.py <round> [variant ...]
Writes measurements/round<N>_refmetrics.csv and round<N>_refmetrics.md: per still the metrics the reference analysis
found most diagnostic, next to the reference medians of the matching environment (evidence, NOT targets)."""
import csv, glob, math, os, re, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "analysis", "reference_lighting"))
from lighting_metrics import metrics  # noqa: E402

rnd = sys.argv[1]
only = set(sys.argv[2:])
ENV = {"wide": "outdoor_day", "closeup": "outdoor_day", "porch": "outdoor_day", "daywide": "outdoor_day",
       "complex": "golden", "golden": "golden", "bath": "interior", "room": "interior"}
KEYS = ["mean_luma", "p5", "p50", "p95", "sat_all", "b_sh", "b_hi", "clipped_saturated", "vignette_ratio",
        "local_contrast_mean", "shadow_tint_db", "shadow_edge_width_pct_h", "fg_minus_bg_luma", "top10_sat", "bot10_sat"]

refs = {}
with open(os.path.join(ROOT, "analysis", "reference_lighting", "ref_lighting_metrics.csv"), newline="") as f:
    for r in csv.DictReader(f):
        if not r["src"].startswith("REF"): continue
        e = r["env"]
        env = "golden" if "golden" in e else "interior" if "interior" in e else "outdoor_day" if ("day" in e or "outdoor" in e) else None
        if env:
            refs.setdefault(env, []).append(r)
def refmed(env, k):
    v = [float(r[k]) for r in refs.get(env, []) if r.get(k) not in (None, "", "nan")]
    v = [x for x in v if not math.isnan(x)]
    return float(np.median(v)) if v else float("nan")

rows = []
for p in sorted(glob.glob(os.path.join(ROOT, "stills", f"round{rnd}", "*.png"))):
    m = re.match(r"(.+)_([a-z]+)_f(\d+)\.png$", os.path.basename(p))
    if not m: continue
    v, fid, fr = m.group(1), m.group(2), int(m.group(3))
    if only and v not in only and v != "base": continue
    r = metrics(p)
    rows.append(dict(variant=v, id=fid, frame=fr, env=ENV.get(fid, "?"), **{k: r.get(k, float("nan")) for k in KEYS}))
os.makedirs(os.path.join(ROOT, "measurements"), exist_ok=True)
with open(os.path.join(ROOT, "measurements", f"round{rnd}_refmetrics.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
fmt = lambda x: "" if x is None or (isinstance(x, float) and math.isnan(x)) else f"{x:.3f}"
with open(os.path.join(ROOT, "measurements", f"round{rnd}_refmetrics.md"), "w") as f:
    f.write(f"# Round {rnd}: reference-oriented metrics (720p; reference medians per environment are evidence, not targets)\n\n")
    f.write("| variant | frame | " + " | ".join(KEYS) + " |\n|" + "---|" * (len(KEYS) + 2) + "\n")
    for env in ["outdoor_day", "golden", "interior"]:
        f.write(f"| **REF median** | {env} | " + " | ".join(fmt(refmed(env, k)) for k in KEYS) + " |\n")
    for r in sorted(rows, key=lambda r: (r["id"], r["variant"] != "base", r["variant"])):
        f.write(f"| {r['variant']} | {r['id']} f{r['frame']} | " + " | ".join(fmt(r[k]) for k in KEYS) + " |\n")
print("rows", len(rows))
