"""Derive normalised head contour points (numbers only) from a measured frame.
Usage: python head_contour.py <frame.jpg> <raw_metrics.json> <out.json> [n_points]
Outputs, for the head FILL contour and the OUTER (fill+outline) contour, points sampled every 360/n
degrees around the outer-bbox centre, in HW units (HW = outer head width), x right, y down.
Also a Fourier radius description r(theta) = r0 * (1 + sum a_k cos(k th) + b_k sin(k th)).
"""
import sys, json, math
import numpy as np, cv2
from PIL import Image

src, raw, out = sys.argv[1:4]
N = int(sys.argv[4]) if len(sys.argv) > 4 else 16
a = np.asarray(Image.open(src).convert('RGB')).astype(np.int32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
d = json.load(open(raw))
HW = d['head']['outer_width_px']
outline = (a.max(2) < 75) & (r - g > 6) & (b - r < 18)
head = (a.min(2) > 150) & (np.abs(b - r) < 12)
n, lab, st, cen = cv2.connectedComponentsWithStats(head.astype(np.uint8))
i = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
cnts, _ = cv2.findContours((lab == i).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cnt = max(cnts, key=cv2.contourArea)
fill = np.zeros(head.shape, np.uint8); cv2.drawContours(fill, [cnt], -1, 1, -1)
# outer = fill dilated through connected outline pixels (geodesic, max 40 px), limited to outline/fill
outer = fill.copy()
olu = outline.astype(np.uint8)
k = np.ones((3, 3), np.uint8)
for _ in range(40):
    nxt = cv2.dilate(outer, k) & (olu | fill)
    if (nxt == outer).all(): break
    outer = nxt
# bottom of head touches torso outline: clip outer below inner-bottom + measured bottom outline
yb = d['head']['bottom_px']
outer[yb + 1:, :] = 0
outer = cv2.morphologyEx(outer, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
oc, _ = cv2.findContours(outer, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
ocnt = max(oc, key=cv2.contourArea)
ox, oy, ow, oh = cv2.boundingRect(ocnt)
cx, cy = ox + ow / 2, oy + oh / 2

def sample(contour, n):
    p = contour[:, 0, :].astype(float)
    ang = np.degrees(np.arctan2(p[:, 1] - cy, p[:, 0] - cx)) % 360
    rad = np.hypot(p[:, 0] - cx, p[:, 1] - cy)
    pts = []
    for t in np.arange(0, 360, 360 / n):
        dd = np.abs((ang - t + 180) % 360 - 180)
        j = np.argsort(dd)[:3]
        rr = rad[j].mean()
        pts.append([round(math.cos(math.radians(t)) * rr / HW, 3), round(math.sin(math.radians(t)) * rr / HW, 3)])
    return pts

def fourier(contour, K=5):
    p = contour[:, 0, :].astype(float)
    th = np.arctan2(p[:, 1] - cy, p[:, 0] - cx)
    rad = np.hypot(p[:, 0] - cx, p[:, 1] - cy) / HW
    cols = [np.ones_like(th)]
    for kk in range(1, K + 1):
        cols += [np.cos(kk * th), np.sin(kk * th)]
    A = np.stack(cols, 1)
    coef, *_ = np.linalg.lstsq(A, rad, rcond=None)
    r0 = coef[0]
    res = {'r0_HW': round(float(r0), 4)}
    for kk in range(1, K + 1):
        res[f'a{kk}'] = round(float(coef[2 * kk - 1] / r0), 4); res[f'b{kk}'] = round(float(coef[2 * kk] / r0), 4)
    resid = rad - A @ coef
    res['rms_residual_HW'] = round(float(np.sqrt((resid ** 2).mean())), 4)
    return res

res = dict(source=src, HW_px=HW, outer_bbox_px=[ox, oy, ow, oh], origin='outer head bbox centre',
           outer_w_HW=round(ow / HW, 3), outer_h_HW=round(oh / HW, 3),
           fill_points_HW=sample(cnt, N), outer_points_HW=sample(ocnt, N),
           fill_points_32_HW=sample(cnt, 32), outer_points_32_HW=sample(ocnt, 32),
           fill_fourier=fourier(cnt), outer_fourier=fourier(ocnt),
           note='y down. Bottom of outer contour clipped where the head outline meets the torso.')
json.dump(res, open(out, 'w'), indent=1)
print(json.dumps({k: v for k, v in res.items() if 'points_32' not in k}, indent=None))
