"""Track bbox / head metrics of the main character over a list of frames.
Usage: python track_base.py <out.csv> frame1.jpg frame2.jpg ...
Uses the largest white (head) blob as seed; reports char bbox, head outer width, head height, torso fill width.
"""
import sys, csv, os
import numpy as np, cv2
from PIL import Image

rows = []
for f in sys.argv[2:]:
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    outline = (a.max(2) < 75) & (r - g > 6) & (b - r < 18)
    head = (a.min(2) > 150) & (np.abs(b - r) < 12)
    body = (a.min(2) > 100) & (b - r >= 5) & (b - r < 45) & (g > 110)
    n, lab, st, cen = cv2.connectedComponentsWithStats(head.astype(np.uint8))
    if n < 2:
        rows.append([os.path.basename(f)] + [''] * 9); continue
    i = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
    hx, hy, hw, hh, ha = st[i]
    cm = cv2.morphologyEx((outline | head | body).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(cm)
    cx, cy = int(cen[i][0]), int(cen[i][1])
    j = lab2[cy, cx]
    x, y, w, h, area = st2[j]
    rows.append([os.path.basename(f), x, y, w, h, hx, hy, hw, hh, ha])
with open(sys.argv[1], 'w', newline='') as fh:
    wr = csv.writer(fh); wr.writerow(['frame', 'char_x', 'char_y', 'char_w', 'char_h', 'headfill_x', 'headfill_y', 'headfill_w', 'headfill_h', 'headfill_area'])
    wr.writerows(rows)
for r_ in rows: print(*r_)
