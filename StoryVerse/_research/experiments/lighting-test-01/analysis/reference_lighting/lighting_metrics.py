"""Per-frame lighting metrics for reference Shorts vs StoryVerse V1.

Run:  <venv python> lighting_metrics.py
Reads frame_index.json (from extract_frames.py) + the 3 base stills (read-only),
writes ref_lighting_metrics.csv / .json and group summaries (by source, by env).
All images are processed one at a time, downscaled to 720 px tall.

Conventions (also stated in the report):
- Luma Y = Rec.709 weights on the gamma-encoded (display) RGB, 0..1.
- Caption band: rows 0.62..0.78 of frame height are EXCLUDED from all metrics
  (references have burned-in white/black-outline captions there; excluded for V1 too, for parity).
- Tonal bands are per-frame percentiles: shadows = Y <= p25, highlights = Y >= p75, mids = between.
- Colour temperature per band = mean CIELAB b* (+ yellow/warm, - blue/cool) and a* (+ magenta, - green),
  computed from sRGB->linear->XYZ(D65)->Lab. Split = highlights b* - shadows b*.
- Saturation = HSV S = (max-min)/max, pixels with max < 0.04 excluded.
- near-black = Y < 0.06 ; clipped = any channel >= 0.985.
- local contrast = std of Y inside non-overlapping 16x16 px tiles (at 720 px tall), mean + median over tiles.
- FG/BG proxy = "subject zone" (x 0.2..0.8, y 0.38..0.92, caption band removed) vs "top third" (y < 0.33).
- vertical gradient = slope of row-mean Y vs normalised y (0 top -> 1 bottom); negative = brighter at top.
  Also top-10% vs bottom-10% rows luma, saturation and local contrast (atmospheric depth proxies).
- vignette = mean Y of the 4 corner boxes (15% w x 10% h) / mean Y of centre box (40% w x 30% h).
- edge softness: see edge_softness() docstring.
"""
import os, json, csv, math
import numpy as np
from PIL import Image
import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
STILLS = r"C:\StoryVerse\_research\experiments\lighting-test-01\stills\round1"
BASES = [("BASE", "wide_f345", "outdoor_day,wide", "base_wide_f345.png"),
         ("BASE", "closeup_f450", "outdoor_day,closeup", "base_closeup_f450.png"),
         ("BASE", "complex_f1990", "golden,wide", "base_complex_f1990.png")]
CAP0, CAP1 = 0.62, 0.78


def load(path):
    im = Image.open(path).convert("RGB")
    if im.height != 720:
        w = round(im.width * 720 / im.height)
        im = im.resize((w, 720), Image.BOX)
    return np.asarray(im, dtype=np.float32) / 255.0


def srgb_to_lab(rgb):
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], np.float32)
    xyz = lin @ M.T
    xyz /= np.array([0.95047, 1.0, 1.08883], np.float32)
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return L, a, b


def edge_softness(Y, rgb, valid, Lab):
    """Shadow-edge softness estimate.
    1. Gradient (Sobel 3x3 on Y lightly smoothed, sigma 0.7) -> magnitude G and direction.
    2. Candidate edges: G is a local max along the gradient direction (non-max suppression) and
       the luma step across the edge (Y sampled +-7 px along the gradient) >= 0.06.
    3. Ink exclusion: pixels within 4 px of an ink line are rejected. Ink = Y < 0.16 AND thin
       (pixel lies in a dark structure removed by a 7x7 morphological opening).
       Edges where either side sample is darker than 0.12 are also rejected.
    4. Shadow-like edge: both sides have nearly the same chromaticity (rg-chromaticity distance
       < 0.035) and dark/bright luma ratio in 0.2..0.85 -> same surface, different illumination.
    5. Width = step / peak gradient (px). An ideal linear ramp of width w has peak gradient step/w;
       a hard (aliased/JPEG) edge measures ~1.5-2.5 px at 720p.
    Returns (n_all, median width all edges, n_shadow, median & p75 width shadow-like edges).
    """
    H, W = Y.shape
    Ys = cv2.GaussianBlur(Y, (0, 0), 0.7)
    gx = cv2.Sobel(Ys, cv2.CV_32F, 1, 0, ksize=3) / 8.0
    gy = cv2.Sobel(Ys, cv2.CV_32F, 0, 1, ksize=3) / 8.0
    G = np.hypot(gx, gy)
    # ink mask
    dark = (Y < 0.16).astype(np.uint8)
    opened = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    ink = (dark - opened) > 0
    ink = cv2.dilate(ink.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    cand = (G > 0.012) & valid & ~ink
    ys, xs = np.nonzero(cand)
    if len(ys) == 0:
        return 0, float("nan"), 0, float("nan"), float("nan")
    if len(ys) > 60000:
        sel = np.random.default_rng(0).choice(len(ys), 60000, replace=False)
        ys, xs = ys[sel], xs[sel]
    dx = gx[ys, xs] / (G[ys, xs] + 1e-6)
    dy = gy[ys, xs] / (G[ys, xs] + 1e-6)
    # non-max suppression (1 px)
    def samp(arr, d):
        xx = np.clip(np.round(xs + dx * d).astype(int), 0, W - 1)
        yy = np.clip(np.round(ys + dy * d).astype(int), 0, H - 1)
        return arr[yy, xx]
    g0 = G[ys, xs]
    nms = (g0 >= samp(G, 1)) & (g0 >= samp(G, -1))
    Yp, Ym = samp(Ys, 7), samp(Ys, -7)
    step = Yp - Ym
    ok = nms & (step >= 0.06) & (np.minimum(Yp, Ym) > 0.12)
    width = step / (g0 + 1e-6)
    s = rgb.sum(axis=2) + 1e-4
    cr, cg = rgb[..., 0] / s, rgb[..., 1] / s
    cd = np.hypot(samp(cr, 7) - samp(cr, -7), samp(cg, 7) - samp(cg, -7))
    ratio = Ym / (Yp + 1e-6)
    shadow = ok & (cd < 0.035) & (ratio > 0.2) & (ratio < 0.85)
    w_all = width[ok]
    w_sh = width[shadow]
    # shadow tint: across looser shadow-like edges (chroma dist < 0.07), Lab of dark side minus bright side.
    # Positive db = shadow side warmer/yellower than lit side, negative = shadow cooler/bluer.
    loose = ok & (cd < 0.07) & (ratio > 0.2) & (ratio < 0.85)
    if loose.sum() > 20:
        sgn = np.sign(step)  # dark side is -d (Ym) since step = Yp - Ym > 0
        dL = (samp(Lab[0], -7) - samp(Lab[0], 7))[loose]
        da = (samp(Lab[1], -7) - samp(Lab[1], 7))[loose]
        db = (samp(Lab[2], -7) - samp(Lab[2], 7))[loose]
        tint = (float(np.median(da)), float(np.median(db)), float(np.median(dL)), int(loose.sum()))
    else:
        tint = (float("nan"), float("nan"), float("nan"), int(loose.sum()))
    return (int(ok.sum()), float(np.median(w_all)) if len(w_all) else float("nan"),
            int(shadow.sum()), float(np.median(w_sh)) if len(w_sh) > 20 else float("nan"),
            float(np.percentile(w_sh, 75)) if len(w_sh) > 20 else float("nan"), tint)


def metrics(path):
    rgb = load(path)
    H, W, _ = rgb.shape
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    yy = (np.arange(H) + 0.5)[:, None] / H * np.ones((1, W))
    xx = np.ones((H, 1)) * (np.arange(W) + 0.5)[None, :] / W
    valid = ~((yy >= CAP0) & (yy <= CAP1))
    Yv = Y[valid]
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
    S = np.where(mx > 0.04, (mx - mn) / (mx + 1e-6), np.nan)
    L, a, b = srgb_to_lab(rgb)
    p5, p25, p50, p75, p95 = np.percentile(Yv, [5, 25, 50, 75, 95])
    sh = valid & (Y <= p25)
    hi = valid & (Y >= p75)
    md = valid & (Y > p25) & (Y < p75)
    r = {}
    r["mean_luma"] = float(Yv.mean())
    r["p5"], r["p50"], r["p95"] = float(p5), float(p50), float(p95)
    r["rms_contrast"] = float(Yv.std())
    for nm, m in (("sh", sh), ("mid", md), ("hi", hi)):
        r[f"sat_{nm}"] = float(np.nanmean(S[m])) if m.any() else float("nan")
        r[f"b_{nm}"] = float(b[m].mean())
        r[f"a_{nm}"] = float(a[m].mean())
    r["sat_all"] = float(np.nanmean(S[valid]))
    r["warm_split_b"] = r["b_hi"] - r["b_sh"]
    # hue angle (deg) of shadows / highlights from mean a*, b*
    r["hue_sh"] = float(math.degrees(math.atan2(r["b_sh"], r["a_sh"])) % 360)
    r["hue_hi"] = float(math.degrees(math.atan2(r["b_hi"], r["a_hi"])) % 360)
    r["near_black"] = float((Yv < 0.06).mean())
    r["clipped"] = float((rgb.max(axis=2)[valid] >= 0.985).mean())
    # saturated single-channel clipping (one channel at max while another < 0.6): hue-skewing clip, not white
    r["clipped_saturated"] = float(((mx >= 0.985) & (mn < 0.6))[valid].mean())
    # local contrast in 16 px tiles
    t = 16
    Hc, Wc = (H // t) * t, (W // t) * t
    tiles = Y[:Hc, :Wc].reshape(Hc // t, t, Wc // t, t).std(axis=(1, 3))
    tv = valid[:Hc:t, :Wc:t]
    r["local_contrast_mean"] = float(tiles[tv].mean())
    r["local_contrast_median"] = float(np.median(tiles[tv]))
    # FG / BG proxy
    fg = valid & (xx > 0.2) & (xx < 0.8) & (yy > 0.38) & (yy < 0.92)
    bg = yy < 0.33
    r["fg_luma"], r["bg_luma"] = float(Y[fg].mean()), float(Y[bg].mean())
    r["fg_minus_bg_luma"] = r["fg_luma"] - r["bg_luma"]
    r["fg_minus_bg_sat"] = float(np.nanmean(S[fg]) - np.nanmean(S[bg]))
    r["fg_minus_bg_localcon"] = float(tiles[(yy[:Hc:t, :Wc:t] > 0.38) & tv].mean() - tiles[yy[:Hc:t, :Wc:t] < 0.33].mean())
    # vertical gradient
    rows = np.array([Y[i][valid[i]].mean() if valid[i].any() else np.nan for i in range(H)])
    ok = ~np.isnan(rows)
    r["vgrad_slope"] = float(np.polyfit(yy[ok, 0], rows[ok], 1)[0])
    top, bot = yy < 0.10, yy > 0.90
    r["top10_luma"], r["bot10_luma"] = float(Y[top].mean()), float(Y[bot].mean())
    r["top10_sat"], r["bot10_sat"] = float(np.nanmean(S[top])), float(np.nanmean(S[bot]))
    tyy = yy[:Hc:t, :Wc:t]
    r["top10_localcon"] = float(tiles[tyy < 0.10].mean())
    r["bot10_localcon"] = float(tiles[tyy > 0.90].mean())
    # vignette
    cw, ch = int(0.15 * W), int(0.10 * H)
    corners = np.concatenate([Y[:ch, :cw].ravel(), Y[:ch, -cw:].ravel(), Y[-ch:, :cw].ravel(), Y[-ch:, -cw:].ravel()])
    cen = Y[int(0.35 * H):int(0.65 * H), int(0.3 * W):int(0.7 * W)]
    cen = cen[~((yy[int(0.35 * H):int(0.65 * H), int(0.3 * W):int(0.7 * W)] >= CAP0))]
    r["corner_luma"], r["centre_luma"] = float(corners.mean()), float(cen.mean())
    r["vignette_ratio"] = r["corner_luma"] / (r["centre_luma"] + 1e-6)
    n_all, w_all, n_sh, w_sh, w_sh75, tint = edge_softness(Y, rgb, valid, (L, a, b))
    r["shadow_tint_da"], r["shadow_tint_db"], r["shadow_tint_dL"], r["shadow_tint_n"] = tint
    r["edges_n"], r["edge_width_all_px"] = n_all, w_all
    r["shadow_edges_n"], r["shadow_edge_width_px"], r["shadow_edge_width_p75_px"] = n_sh, w_sh, w_sh75
    r["shadow_edge_width_pct_h"] = w_sh / H * 100 if not math.isnan(w_sh) else float("nan")
    return r


def main():
    idx = json.load(open(os.path.join(HERE, "frame_index.json")))
    items = [(e["src"], f"t{e['t']:05.1f}_{e['label']}", ",".join(e["tags"]), os.path.join(HERE, e["file"])) for e in idx]
    items += [(s, lab, tags, os.path.join(STILLS, fn)) for s, lab, tags, fn in BASES]
    rows = []
    for src, lab, tags, p in items:
        m = metrics(p)
        row = {"src": src, "frame": lab, "env": tags.split(",")[0], "tags": tags, "path": p}
        row.update({k: (round(v, 4) if isinstance(v, float) else v) for k, v in m.items()})
        rows.append(row)
        print(src, lab, round(m["mean_luma"], 3), round(m["warm_split_b"], 1), m["shadow_edge_width_px"])
    keys = list(rows[0].keys())
    with open(os.path.join(HERE, "ref_lighting_metrics.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader(); w.writerows(rows)
    # group summaries (move_b frames excluded from group means to avoid double counting)
    num = [k for k in keys if isinstance(rows[0][k], (int, float))]
    def summarize(sel):
        out = {}
        for k in num:
            v = np.array([r[k] for r in sel if r[k] is not None and not (isinstance(r[k], float) and math.isnan(r[k]))], float)
            out[k] = round(float(np.mean(v)), 4) if len(v) else None
        out["n"] = len(sel)
        return out
    base = [r for r in rows if "move" not in r["tags"]]
    groups = {}
    for src in sorted(set(r["src"] for r in rows)):
        groups["src:" + src] = summarize([r for r in base if r["src"] == src])
    refs = [r for r in base if r["src"].startswith("REF")]
    groups["REF_ALL"] = summarize(refs)
    for env in sorted(set(r["env"] for r in rows)):
        for fam, sel in (("REF", refs), ("V1", [r for r in base if r["src"] == "V1"]), ("BASE", [r for r in base if r["src"] == "BASE"])):
            s = [r for r in sel if r["env"] == env]
            if s:
                groups[f"env:{env}:{fam}"] = summarize(s)
    # temporal consistency on move pairs
    pairs = {}
    for r in rows:
        if "move" in r["tags"]:
            key = r["src"] + ":" + r["frame"].split("_")[1]
            pairs.setdefault(key, []).append(r)
    cons = {}
    for k, v in pairs.items():
        if len(v) == 2:
            a, b = v
            cons[k] = {m: round(b[m] - a[m], 4) for m in ("mean_luma", "p5", "p95", "b_sh", "b_hi", "warm_split_b", "vignette_ratio", "sat_all")}
    json.dump({"frames": rows, "groups": groups, "move_pair_deltas": cons}, open(os.path.join(HERE, "ref_lighting_metrics.json"), "w"), indent=1)
    print("wrote", len(rows), "rows")


if __name__ == "__main__":
    main()
