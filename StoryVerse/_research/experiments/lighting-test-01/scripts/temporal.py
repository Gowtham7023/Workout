"""Temporal stability of rendered clips (flicker / shimmer evidence; needs ffmpeg on PATH, numpy).
usage: python -I scripts/temporal.py <out.csv> <clip.mp4> [...]
Per clip, on 360x640 luma:
  d1        mean |Y(t+1) - Y(t)|                      (motion + any flicker)
  d2        mean |Y(t+1) - 2 Y(t) + Y(t-1)|           (acceleration: smooth motion is low, flicker / popping is high)
  d2_p99    99th percentile of per-pixel d2 (localized shimmer such as crawling shadow edges or AO noise)
  mean_jit  std of the frame-mean luma after removing a 9-frame moving average (global pumping)
  pops      frames whose d2 exceeds 4x the clip median (popping events)"""
import csv, subprocess, sys, os
import numpy as np
W, H = 360, 640

def frames(p):
    cmd = ["ffmpeg", "-v", "error", "-i", p, "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32) / 255

rows = []
for p in sys.argv[2:]:
    Y = frames(p)
    d1 = np.abs(np.diff(Y, axis=0))
    d2 = np.abs(Y[2:] - 2 * Y[1:-1] + Y[:-2])
    per = d2.reshape(len(d2), -1).mean(1)
    m = Y.reshape(len(Y), -1).mean(1)
    k = np.ones(9) / 9
    trend = np.convolve(np.pad(m, 4, mode="edge"), k, mode="valid")
    rows.append(dict(clip=os.path.basename(p), n=len(Y), mean_luma=round(float(m.mean()), 4), d1=round(float(d1.mean()), 5),
                     d2=round(float(d2.mean()), 5), d2_p99=round(float(np.percentile(d2, 99)), 4),
                     mean_jit=round(float((m - trend).std()), 5), pops=int((per > 4 * np.median(per)).sum())))
    print(rows[-1])
with open(sys.argv[1], "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
