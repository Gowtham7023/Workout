"""Sample shading colours on the blank base (n020) on normalised grids, plus outline colours per part.
Usage: python sample_colors.py <frame.jpg> <raw_metrics.json> <out.json>
Grid positions are in outer-head HW units relative to the head fill centroid (head) and in torso
fractions (torso: u = 0 left fill edge .. 1 right fill edge, v = 0 top .. 1 bottom of fill).
Each sample is a 5x5 median.
"""
import sys, json
import numpy as np
from PIL import Image

src, raw, out = sys.argv[1:4]
a = np.asarray(Image.open(src).convert('RGB')).astype(np.int32)
d = json.load(open(raw))
HW = d['head']['outer_width_px']
hcx, hcy = d['head']['centroid_inner']
def px(x, y):
    x, y = int(round(x)), int(round(y))
    return [int(v) for v in np.median(a[y - 2:y + 3, x - 2:x + 3].reshape(-1, 3), 0)]
res = {'head_grid': {}, 'head_row_through_centre': [], 'head_col_through_centre': [], 'torso_grid': {}, 'torso_rows': {}}
for gy in (-0.35, -0.2, 0.0, 0.2, 0.35):
    for gx in (-0.4, -0.3, -0.15, 0.0, 0.15, 0.3, 0.38, 0.42):
        x, y = hcx + gx * HW, hcy + gy * HW
        # only inside head: approximate check by brightness and not dark
        c = px(x, y)
        res['head_grid'][f'{gx:+.2f},{gy:+.2f}'] = c
for i in range(-46, 47, 4):
    gx = i / 100
    res['head_row_through_centre'].append([gx, px(hcx + gx * HW, hcy)])
    res['head_col_through_centre'].append([gx, px(hcx, hcy + gx * HW * 0.87)])
rows = {int(k): v for k, v in d['torso']['rows'].items()}
y0, y1 = d['torso']['fill_top'], d['torso']['fill_bottom']
for v in (0.1, 0.3, 0.5, 0.7, 0.9):
    y = int(y0 + v * (y1 - y0))
    x0, x1 = rows[y]
    line = []
    for u in np.linspace(0.02, 0.98, 25):
        line.append([round(float(u), 3), px(x0 + u * (x1 - x0), y)])
    res['torso_rows'][f'v={v}'] = line
json.dump(res, open(out, 'w'), indent=1)
for k in ('head_row_through_centre', 'head_col_through_centre'):
    print(k, [(round(g, 2), tuple(c)) for g, c in res[k]])
for k, line in res['torso_rows'].items():
    print(k, [(u, tuple(c)) for u, c in line[::2]])
