"""Measure dark facial features inside the head fill of a front-view frame.
Usage: python measure_face.py <frame.jpg> <out_prefix>
Reports each dark component (bbox, centroid, area, orientation) in HW units relative to the
head centre (outer head bbox centre), plus head-height fractions from the outer head top.
"""
import sys, json, math
import numpy as np, cv2
from PIL import Image

src, outp = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(src).convert('RGB')).astype(np.int32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
head = (a.min(2) > 150) & (np.abs(b - r) < 12)
n, lab, st, cen = cv2.connectedComponentsWithStats(head.astype(np.uint8))
i = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
hm = (lab == i).astype(np.uint8)
cnts, _ = cv2.findContours(hm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cnt = max(cnts, key=cv2.contourArea)
filled = np.zeros_like(hm); cv2.drawContours(filled, [cnt], -1, 1, -1)
x, y, w, h = cv2.boundingRect(cnt)
# outer head = fill bbox + outline estimate; use fill bbox for centre, outer HW from measure_base when available
HWin, HHin = w, h
cx, cy = x + w / 2, y + h / 2
inner = cv2.erode(filled, np.ones((9, 9), np.uint8))
dark = (a.max(2) < 120) & (inner > 0)
n2, lab2, st2, cen2 = cv2.connectedComponentsWithStats(dark.astype(np.uint8))
feats = []
for j in range(1, n2):
    fx, fy, fw, fh, fa = st2[j]
    if fa < 15: continue
    ys, xs = np.nonzero(lab2 == j)
    pts = np.stack([xs, ys], 1).astype(np.float32)
    rect = cv2.minAreaRect(pts)
    col = a[lab2 == j].mean(0).tolist()
    feats.append(dict(bbox_px=[int(fx), int(fy), int(fw), int(fh)], area_px=int(fa),
                      centroid_HW=[(cen2[j][0] - cx) / HWin, (cen2[j][1] - cy) / HWin],
                      centroid_from_top_HH=(cen2[j][1] - y) / HHin,
                      width_HW=fw / HWin, height_HW=fh / HWin,
                      minrect_angle=rect[2], minrect_size=[rect[1][0] / HWin, rect[1][1] / HWin],
                      mean_rgb=[round(c) for c in col]))
feats.sort(key=lambda f: (round(f['centroid_from_top_HH'], 1), f['centroid_HW'][0]))
res = dict(source=src, head_fill_bbox=[int(x), int(y), int(w), int(h)], note='units: HW = inner head-fill width; y from fill top in HH=inner fill height', features=feats)
json.dump(res, open(outp + '_face.json', 'w'), indent=1)
vis = a.astype(np.uint8).copy()
for f in feats:
    bx, by, bw, bh = f['bbox_px']
    cv2.rectangle(vis, (bx, by), (bx + bw, by + bh), (255, 0, 0), 1)
cv2.line(vis, (int(cx), y), (int(cx), y + h), (0, 160, 255), 1)
cv2.line(vis, (x, int(cy)), (x + w, int(cy)), (0, 160, 255), 1)
Image.fromarray(vis[max(0, y - 20):y + h + 20, max(0, x - 20):x + w + 20]).save(outp + '_face.png')
for f in feats:
    print(f['bbox_px'], f['area_px'], [round(v, 3) for v in f['centroid_HW']], round(f['centroid_from_top_HH'], 3), round(f['width_HW'], 3), round(f['height_HW'], 3), round(f['minrect_angle'], 1), f['mean_rgb'])
print('head fill', x, y, w, h)
