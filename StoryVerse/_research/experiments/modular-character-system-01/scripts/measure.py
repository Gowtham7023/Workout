"""Lighting-test measurements. usage: python -I scripts/measure.py <round>   (needs numpy + Pillow only)
Reads  stills/round<N>/<variant>_<id>_f<frame>.png, refs/v1_<id>_f<frame>.png, measurements/timings_round<N>.csv
Writes measurements/round<N>_metrics.json|csv, round<N>_summary.md, comparisons/round<N>/*.png

Definitions (all on the sRGB-encoded 8-bit image / 255, whole frame, 720x1280):
  Y            Rec.709 luma  0.2126 R + 0.7152 G + 0.0722 B
  brightness   mean(Y)
  saturation   mean HSV saturation over pixels with V >= 0.05
  contrast_rms std(Y)         contrast_p95_p5  p95(Y) - p5(Y)
  ink pixel    Y < 0.06 (V1's ink is #030303); 'non-ink' = the rest
  nonink_p5    5th percentile of Y over non-ink pixels  (crushed shadows push this toward 0.06)
  shadow_share share of non-ink pixels with Y < 0.30
  shadow_mean  mean Y of the darkest 20 % of non-ink pixels  (how deep the shadows are)
  crushed      share of ALL pixels with Y < 0.04
  clip         share of ALL pixels with Y >= 0.98   (overexposure)   p99 = 99th percentile of Y
  darkened     share of pixels whose Y fell by > 0.10 vs the base still;  mean_drop = mean Y drop over those pixels
  brightened   same for a rise > 0.10
  mae          mean |RGB difference| / 255 vs the base still
Plausible-reproduction check (heuristic, documented): base vs the V1 video frame is a PASS when
  |brightness diff| < 0.015 and mae < 0.03 for every frame. (H.264 crf16 + resampling prevents an exact match.)
"""
import csv, glob, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw

rnd = sys.argv[1] if len(sys.argv) > 1 else "1"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
LUMA = np.array([0.2126, 0.7152, 0.0722])

def load(p): return np.asarray(Image.open(p).convert("RGB"), dtype=np.float64) / 255.0
def luma(a): return a @ LUMA
def hsv_s(a):
    mx, mn = a.max(2), a.min(2)
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-9), 0)
    return s, mx
def stats(a):
    y = luma(a); s, v = hsv_s(a); ink = y < 0.06; ni = y[~ink]
    k = max(1, int(0.2 * ni.size)); dark = np.sort(ni)[:k] if ni.size else np.array([0.0])
    return dict(brightness=float(y.mean()), saturation=float(s[v >= 0.05].mean()), contrast_rms=float(y.std()),
                contrast_p95_p5=float(np.percentile(y, 95) - np.percentile(y, 5)),
                nonink_p5=float(np.percentile(ni, 5)) if ni.size else 0.0, shadow_share=float((ni < 0.30).mean()) if ni.size else 0.0,
                shadow_mean=float(dark.mean()), crushed=float((y < 0.04).mean()), clip=float((y >= 0.98).mean()), p99=float(np.percentile(y, 99)))
def diffstats(a, b):
    ya, yb = luma(a), luma(b); d = yb - ya
    dk, br = d < -0.10, d > 0.10
    return dict(mae=float(np.abs(a - b).mean()), darkened=float(dk.mean()), mean_drop=float(-d[dk].mean()) if dk.any() else 0.0,
                brightened=float(br.mean()), mean_rise=float(d[br].mean()) if br.any() else 0.0)
def font():
    from PIL import ImageFont
    for f in ("arial.ttf", "DejaVuSans.ttf"):
        try: return ImageFont.truetype(f, 22)
        except Exception: pass
    return ImageFont.load_default()
def sbs(base, var, name, out):
    d = np.clip(np.abs(luma(var) - luma(base)) * 4, 0, 1)
    heat = np.stack([d, d * 0.35, 1 - d], 2) * 0.0 + np.stack([d, d * 0.2, np.zeros_like(d)], 2)   # black -> red = |dY| x4
    heat = np.clip(heat, 0, 1)
    panels = [(base, "base (V1 look)"), (var, name), (heat, "|dY| x4")]
    h, w = base.shape[:2]; im = Image.new("RGB", (w * 3 + 20, h + 36), (24, 24, 24)); dr = ImageDraw.Draw(im); f = font()
    for i, (p, t) in enumerate(panels):
        im.paste(Image.fromarray((np.clip(p, 0, 1) * 255).astype(np.uint8)), (i * (w + 10), 36)); dr.text((i * (w + 10) + 6, 6), t, fill=(240, 240, 240), font=f)
    im.save(out)

files = sorted(glob.glob(f"stills/round{rnd}/*.png"))
if not files: sys.exit(f"no stills in stills/round{rnd}")
pat = re.compile(r"^(?P<v>.+)_(?P<id>[a-z]+)_f(?P<f>\d+)\.png$")
items = {}
for p in files:
    m = pat.match(os.path.basename(p))
    if m: items[(m["v"], m["id"], int(m["f"]))] = p
keys = sorted({(i, f) for (_, i, f) in items})
os.makedirs(f"comparisons/round{rnd}", exist_ok=True)
res = []; repro = []
for (fid, fr) in keys:
    bp = items.get(("base", fid, fr))
    if not bp: print("missing base for", fid, fr); continue
    base = load(bp)
    rp = f"refs/v1_{fid}_f{fr}.png"
    if os.path.exists(rp):
        ref = load(rp)
        if ref.shape == base.shape:
            s_b, s_r = stats(base), stats(ref); dd = diffstats(ref, base)
            ok = abs(s_b["brightness"] - s_r["brightness"]) < 0.015 and dd["mae"] < 0.03
            repro.append(dict(id=fid, frame=fr, base_brightness=s_b["brightness"], v1_brightness=s_r["brightness"], mae=dd["mae"], status="PASS" if ok else "FAIL"))
            sbs(ref, base, "sandbox base", f"comparisons/round{rnd}/REPRO_{fid}_f{fr}.png")
        else: repro.append(dict(id=fid, frame=fr, status=f"SIZE MISMATCH {base.shape} vs {ref.shape}"))
    for (v, i, f), p in sorted(items.items()):
        if i != fid or f != fr: continue
        a = load(p)
        if a.shape != base.shape: res.append(dict(variant=v, id=fid, frame=fr, error=f"size {a.shape}")); continue
        r = dict(variant=v, id=fid, frame=fr, **stats(a), **(diffstats(base, a) if v != "base" else {}))
        res.append(r)
        if v != "base": sbs(base, a, v, f"comparisons/round{rnd}/{v}_{fid}_f{fr}_sbs.png")
# timings: minimum over repeats per still, ratio vs base
tim = {}
tp = f"measurements/timings_round{rnd}.csv"
if os.path.exists(tp):
    for row in csv.DictReader(open(tp)):
        k = (row["variant"], row["id"]); tim[k] = min(tim.get(k, 1e18), float(row["render_ms"]))
for r in res:
    t = tim.get((r["variant"], r["id"])); b = tim.get(("base", r["id"]))
    if t: r["render_ms_min"] = t; r["render_vs_base"] = t / b if b else None
json.dump(dict(round=rnd, reproducibility=repro, results=res), open(f"measurements/round{rnd}_metrics.json", "w"), indent=2)
cols = ["variant", "id", "frame", "brightness", "saturation", "contrast_rms", "contrast_p95_p5", "nonink_p5", "shadow_share", "shadow_mean", "crushed", "clip", "p99", "mae", "darkened", "mean_drop", "brightened", "render_ms_min", "render_vs_base"]
with open(f"measurements/round{rnd}_metrics.csv", "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(cols)
    for r in res: w.writerow([("%.4f" % r[c]) if isinstance(r.get(c), float) else r.get(c, "") for c in cols])
L = [f"# Round {rnd} summary (generated by measure.py)", "", "## Baseline reproducibility (sandbox base vs V1 video frame, 720x1280)", "",
     "| frame | base brightness | V1 brightness | MAE | status |", "|---|---|---|---|---|"]
for r in repro: L.append(f"| {r['id']} f{r['frame']} | {r.get('base_brightness', float('nan')):.4f} | {r.get('v1_brightness', float('nan')):.4f} | {r.get('mae', float('nan')):.4f} | {r['status']} |")
L += ["", "## Metrics (see definitions in scripts/measure.py)", "", "| variant | frame | bright | sat | rms | p95-p5 | nonink p5 | shadow share | shadow mean | crushed | clip | MAE | darkened | mean drop | render x base |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
f4 = lambda x: "" if x is None else f"{x:.3f}"
for r in res:
    if "error" in r: L.append(f"| {r['variant']} | {r['id']} | {r['error']} |"); continue
    L.append(f"| {r['variant']} | {r['id']} f{r['frame']} | {f4(r['brightness'])} | {f4(r['saturation'])} | {f4(r['contrast_rms'])} | {f4(r['contrast_p95_p5'])} | {f4(r['nonink_p5'])} | {f4(r['shadow_share'])} | {f4(r['shadow_mean'])} | {f4(r['crushed'])} | {f4(r['clip'])} | {f4(r.get('mae'))} | {f4(r.get('darkened'))} | {f4(r.get('mean_drop'))} | {f4(r.get('render_vs_base'))} |")
open(f"measurements/round{rnd}_summary.md", "w").write("\n".join(L) + "\n")
print("\n".join(L))
