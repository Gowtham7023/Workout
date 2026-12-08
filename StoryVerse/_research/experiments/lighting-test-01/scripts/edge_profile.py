"""Shadow-edge width (10-90 % luma transition, px at 720x1280) along a straight probe line.
usage: python -I scripts/edge_profile.py x0 y0 x1 y1 label=path [...]"""
import sys, numpy as np
from PIL import Image
x0, y0, x1, y1 = map(float, sys.argv[1:5])
n = int(max(abs(x1 - x0), abs(y1 - y0))) * 4 + 1
xs, ys = np.linspace(x0, x1, n), np.linspace(y0, y1, n)
for a in sys.argv[5:]:
    lab, p = a.split("=", 1)
    im = np.asarray(Image.open(p).convert("RGB"), float) / 255
    Y = im @ [0.2126, 0.7152, 0.0722]
    # bilinear sample
    xi, yi = np.floor(xs).astype(int), np.floor(ys).astype(int); fx, fy = xs - xi, ys - yi
    v = (Y[yi, xi] * (1 - fx) * (1 - fy) + Y[yi, xi + 1] * fx * (1 - fy) + Y[yi + 1, xi] * (1 - fx) * fy + Y[yi + 1, xi + 1] * fx * fy)
    lo, hi = np.percentile(v, 5), np.percentile(v, 95)
    t = (v - lo) / max(hi - lo, 1e-6)
    step = np.hypot(x1 - x0, y1 - y0) / (n - 1)
    i10, i90 = np.argmax(t > 0.1), np.argmax(t > 0.9)
    if t[0] > t[-1]: i10, i90 = np.argmax(t < 0.9), np.argmax(t < 0.1)
    print(f"{lab:14s} lo {lo:.3f} hi {hi:.3f} ratio {lo/hi:.2f}  width10-90 {abs(i90-i10)*step:.1f}px")
