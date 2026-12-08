"""Whole-video pass (streamed, 90x160 px, all frames): lighting stability within shots + content-averaged vignette.

- Decodes each video with ffmpeg to raw RGB 90x160 at native fps (streamed, ~43 KB per frame, no frames stored).
- Cut detection: mean abs diff of consecutive luma images > 0.08 (or luma-mean jump > 0.06) = cut/transition.
  Frames within 3 frames of a cut are excluded.
- Within-shot stability: |delta mean luma| between consecutive frames (median, p95) and over 1 s windows (p50, p95),
  and per-shot std of mean luma. Also |delta b*| (whole-frame mean CIELAB b*) per frame.
- Vignette (content-averaged): average of all frames -> mean image; corner (15% w x 10% h boxes) / centre (40% w x 30% h, y 0.30-0.60 to avoid the caption band).
  Averaging hundreds of different shots cancels content, leaving systematic edge darkening (vignette / grade).
  Also radial profile of the averaged image luma at r = 0, 0.25, 0.5, 0.75, 1.0 (r=1 at the corner).
Writes temporal_vignette.json.
"""
import os, json, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
VIDS = {f"REF-0{i}": rf"C:\StoryVerse\_research\references\videos\REF-0{i}.mp4" for i in range(1, 6)}
VIDS["V1"] = r"C:\StoryVerse\jensen-short\project\out\the-wrong-school.mp4"
W, H = 90, 160
WL = np.array([0.2126, 0.7152, 0.0722], np.float32)


def bstar(rgb):
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    Yl = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    Z = lin @ np.array([0.0193, 0.1192, 0.9505], np.float32) / 1.08883
    f = lambda t: np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16 / 116)
    return float((200 * (f(Yl) - f(Z))).mean())


def run(path):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H}:flags=area",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = W * H * 3
    acc = np.zeros((H, W, 3), np.float64)
    lumas, bs, diffs = [], [], []
    prev = None
    while True:
        buf = p.stdout.read(n)
        if len(buf) < n:
            break
        f = np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32) / 255
        acc += f
        Y = f @ WL
        lumas.append(float(Y.mean()))
        bs.append(bstar(f))
        diffs.append(float(np.abs(Y - prev).mean()) if prev is not None else 1.0)
        prev = Y
    p.wait()
    lumas, bs, diffs = np.array(lumas), np.array(bs), np.array(diffs)
    N = len(lumas)
    dl = np.abs(np.diff(lumas, prepend=lumas[0]))
    cut = (diffs > 0.08) | (dl > 0.06)
    bad = np.zeros(N, bool)
    for i in np.nonzero(cut)[0]:
        bad[max(0, i - 3):i + 4] = True
    ok = ~bad
    ok[0] = False
    d1 = dl[ok]
    db = np.abs(np.diff(bs, prepend=bs[0]))[ok]
    # 1 s windows fully inside shots
    fps = 30
    w1 = []
    shot_id = np.cumsum(cut)
    for i in range(N - fps):
        if ok[i] and ok[i + fps] and shot_id[i] == shot_id[i + fps]:
            w1.append(abs(lumas[i + fps] - lumas[i]))
    w1 = np.array(w1) if w1 else np.array([np.nan])
    shot_std = [float(lumas[(shot_id == s) & ok].std()) for s in np.unique(shot_id) if ((shot_id == s) & ok).sum() > 30]
    mean_img = (acc / N).astype(np.float32)
    Ym = mean_img @ WL
    cw, ch = int(0.15 * W), int(0.10 * H)
    corners = np.concatenate([Ym[:ch, :cw].ravel(), Ym[:ch, -cw:].ravel(), Ym[-ch:, :cw].ravel(), Ym[-ch:, -cw:].ravel()])
    cen = Ym[int(0.30 * H):int(0.60 * H), int(0.3 * W):int(0.7 * W)]
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot((xx + 0.5) / W - 0.5, (yy + 0.5) / H - 0.5) / np.hypot(0.5, 0.5)
    prof = {f"r{r:.2f}": round(float(Ym[np.abs(rr - r) < 0.06].mean()), 4) for r in (0.0, 0.25, 0.5, 0.75, 0.95)}
    rowprof = [round(float(Ym[int(i * H / 10):int((i + 1) * H / 10)].mean()), 4) for i in range(10)]
    return {
        "frames": N, "cuts_detected": int(cut.sum()),
        "within_shot_frame_dluma_median": round(float(np.median(d1)), 5),
        "within_shot_frame_dluma_p95": round(float(np.percentile(d1, 95)), 5),
        "within_shot_frame_db_median": round(float(np.median(db)), 4),
        "within_shot_frame_db_p95": round(float(np.percentile(db, 95)), 4),
        "within_shot_1s_dluma_median": round(float(np.nanmedian(w1)), 4),
        "within_shot_1s_dluma_p95": round(float(np.nanpercentile(w1, 95)), 4),
        "per_shot_luma_std_median": round(float(np.median(shot_std)), 4) if shot_std else None,
        "per_shot_luma_std_max": round(float(np.max(shot_std)), 4) if shot_std else None,
        "avgframe_corner_luma": round(float(corners.mean()), 4),
        "avgframe_centre_luma": round(float(cen.mean()), 4),
        "avgframe_vignette_ratio": round(float(corners.mean() / cen.mean()), 4),
        "avgframe_radial_luma": prof,
        "avgframe_row_luma_top_to_bottom": rowprof,
        "mean_luma_all_frames": round(float(lumas.mean()), 4),
    }


def main():
    out = {}
    for k, v in VIDS.items():
        out[k] = run(v)
        print(k, out[k]["avgframe_vignette_ratio"], out[k]["within_shot_frame_dluma_median"], out[k]["within_shot_1s_dluma_p95"])
    json.dump(out, open(os.path.join(HERE, "temporal_vignette.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
