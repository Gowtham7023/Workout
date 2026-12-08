"""Measure the blank base character on a front-view frame.
Usage: python measure_base.py <frame.jpg> <out_prefix> [head_seed_x head_seed_y]
Writes <out_prefix>_metrics.json and <out_prefix>_annotated.png.
Only numeric proportions are exported (no artwork).
"""
import sys, json, math
import numpy as np, cv2
from PIL import Image

src, outp = sys.argv[1], sys.argv[2]
img = np.asarray(Image.open(src).convert('RGB')).astype(np.int32)
H, W, _ = img.shape
r, g, b = img[..., 0], img[..., 1], img[..., 2]
mx = img.max(2); mn = img.min(2)

outline = (mx < 75) & (r - g > 6) & (b - r < 18)
headfill = (mn > 150) & (np.abs(b - r) < 12)
bodyfill = (mn > 100) & (b - r >= 5) & (b - r < 45) & (g > 110)
fill = headfill | bodyfill
charm = (outline | fill).astype(np.uint8)

# seed: brightest white blob in upper half
if len(sys.argv) > 4:
    sx, sy = int(sys.argv[3]), int(sys.argv[4])
else:
    n, lab, st, cen = cv2.connectedComponentsWithStats(headfill.astype(np.uint8))
    i = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
    sx, sy = int(cen[i][0]), int(cen[i][1])

# character = component of charm containing the head (closing small gaps)
k3 = np.ones((3, 3), np.uint8)
cm = cv2.morphologyEx(charm, cv2.MORPH_CLOSE, k3)
n, lab, st, cen = cv2.connectedComponentsWithStats(cm)
ci = lab[sy, sx]
char = lab == ci
ys, xs = np.nonzero(char)
top, bot, left, right = ys.min(), ys.max(), xs.min(), xs.max()
TOT = bot - top + 1

# head interior: headfill component at seed, holes filled
n2, lab2, st2, cen2 = cv2.connectedComponentsWithStats(headfill.astype(np.uint8))
hi = lab2[sy, sx]
head_in = (lab2 == hi).astype(np.uint8)
cnts, _ = cv2.findContours(head_in, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cnt = max(cnts, key=cv2.contourArea)
head_in_filled = np.zeros_like(head_in); cv2.drawContours(head_in_filled, [cnt], -1, 1, -1)
hy, hx = np.nonzero(head_in_filled)
hcx, hcy = hx.mean(), hy.mean()

# Outer head contour: cast rays from head centroid; walk through fill, then outline, stop at background
def ray(theta, maxlen=600):
    dx, dy = math.cos(theta), math.sin(theta)
    state = 0; inner = None; outer = None
    for t in np.arange(0, maxlen, 0.5):
        x = int(round(hcx + dx * t)); y = int(round(hcy + dy * t))
        if x < 0 or y < 0 or x >= W or y >= H:
            break
        if state == 0 and not head_in_filled[y, x]:
            inner = t; state = 1
        if state == 1:
            if outline[y, x]:
                continue
            # first non-outline pixel after inner edge
            if t - inner > 1.5:
                outer = t
                bgpix = not char[y, x]
                return inner, outer, bgpix
    return inner, outer, False

angles = np.deg2rad(np.arange(0, 360, 5))
rays = []
for th in angles:
    inn, out, bg = ray(th)
    rays.append((float(np.rad2deg(th)), inn, out, bg))

# head outer width/height from outer points where ray ended in background (not torso)
pts_out = np.array([[hcx + math.cos(np.deg2rad(a)) * o, hcy + math.sin(np.deg2rad(a)) * o] for a, i, o, bg in rays if o is not None])
pts_in = np.array([[hcx + math.cos(np.deg2rad(a)) * i, hcy + math.sin(np.deg2rad(a)) * i] for a, i, o, bg in rays if i is not None])
thick = {int(round(a)): (o - i) for a, i, o, bg in rays if (o is not None and bg)}

# head extents: inner fill bbox + outline
hx0, hx1, hy0, hy1 = hx.min(), hx.max(), hy.min(), hy.max()
row_top_char = top
# outer head bbox: char pixels in head rows, columns within head fill expanded
HWin = hx1 - hx0 + 1; HHin = hy1 - hy0 + 1
# outer head width: scan the row of max inner width, include outline either side
rowcounts = head_in_filled.sum(1)
wrow = int(np.argmax(rowcounts))
def outer_extent_row(y):
    xsr = np.nonzero(head_in_filled[y])[0]
    x0, x1 = xsr.min(), xsr.max()
    while x0 > 0 and outline[y, x0 - 1]: x0 -= 1
    while x1 < W - 1 and outline[y, x1 + 1]: x1 += 1
    return x0, x1
ox0, ox1 = outer_extent_row(wrow)
HW = ox1 - ox0 + 1
# outer head top
colc = int(round(hcx))
yt = hy0
while yt > 0 and outline[yt - 1, colc]: yt -= 1
head_top = yt
head_bottom_inner = hy1
# head bottom outer: walk down from bottom of fill at centre col through outline
yb = int(np.nonzero(head_in_filled[:, colc])[0].max())
while yb < H - 1 and outline[yb + 1, colc]: yb += 1
head_bottom = yb
HHt = head_bottom - head_top + 1

# Fit ellipse to inner fill contour
ell = cv2.fitEllipse(cnt)
(ecx, ecy), (ea, eb), eang = ell
# deviation of contour from ellipse (radial, per angle)
def ell_r(theta):
    # radius of rotated ellipse along direction theta from its centre
    t = theta - np.deg2rad(eang)
    A, B = ea / 2, eb / 2
    return A * B / math.sqrt((B * math.cos(t)) ** 2 + (A * math.sin(t)) ** 2)
dev = []
for a, i, o, bg in rays:
    if i is None: continue
    th = np.deg2rad(a)
    px, py = hcx + math.cos(th) * i, hcy + math.sin(th) * i
    ang_e = math.atan2(py - ecy, px - ecx)
    rr = math.hypot(px - ecx, py - ecy)
    dev.append((a, (rr - ell_r(ang_e)) / HW))

# width of inner head per row normalised
profile = []
for y in range(hy0, hy1 + 1, max(1, HHin // 20)):
    xr = np.nonzero(head_in_filled[y])[0]
    if len(xr): profile.append(((y - hy0) / HHin, (xr.min() - hcx) / HW, (xr.max() - hcx) / HW))

# ---------- torso ----------
bmask = (bodyfill & char).astype(np.uint8)
n3, lab3, st3, cen3 = cv2.connectedComponentsWithStats(bmask)
ti = 1 + np.argmax(st3[1:, cv2.CC_STAT_AREA])
torso = (lab3 == ti).astype(np.uint8)
tc, _ = cv2.findContours(torso, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
tcnt = max(tc, key=cv2.contourArea)
torso_f = np.zeros_like(torso); cv2.drawContours(torso_f, [tcnt], -1, 1, -1)
ty, tx = np.nonzero(torso_f)
ty0, ty1 = ty.min(), ty.max()
trows = {}
for y in range(ty0, ty1 + 1):
    xr = np.nonzero(torso_f[y])[0]
    if len(xr): trows[y] = (xr.min(), xr.max())
def torso_w(frac):
    y = int(ty0 + frac * (ty1 - ty0))
    x0, x1 = trows[y]; return (x1 - x0 + 1), x0, x1, y
# torso outline thickness on sides at mid height
ymid = int((ty0 + ty1) / 2)
x0, x1 = trows[ymid]
lt = 0; x = x0 - 1
while outline[ymid, x]: lt += 1; x -= 1
rt = 0; x = x1 + 1
while outline[ymid, x]: rt += 1; x += 1
bt = 0; y = ty1 + 1; cxm = int(tx.mean())
while outline[y, cxm]: bt += 1; y += 1
torso_bottom_outer = y - 1

# ---------- limbs ----------
# scan rows below torso bottom: dark outline segments = legs
def segments(row_mask):
    segs = []; inside = False
    for x, v in enumerate(row_mask):
        if v and not inside: s = x; inside = True
        if not v and inside: segs.append((s, x - 1)); inside = False
    if inside: segs.append((s, len(row_mask) - 1))
    return segs
leg_rows = []
for y in range(torso_bottom_outer + 3, bot + 1):
    segs = [s for s in segments(outline[y] & char[y]) if s[1] - s[0] < 120]
    leg_rows.append((y, segs))
# arms: rows in torso range, outline segments outside torso outline
arm_rows = []
for y in range(ty0, torso_bottom_outer + 60):
    if y in trows:
        tx0, tx1 = trows[y]
    else:
        tx0, tx1 = trows[ty1]
    segsL = [s for s in segments(outline[y, :tx0 - lt - 2] & char[y, :tx0 - lt - 2])]
    segsR = [(s[0] + tx1 + rt + 2, s[1] + tx1 + rt + 2) for s in segments(outline[y, tx1 + rt + 2:] & char[y, tx1 + rt + 2:])]
    arm_rows.append((y, segsL[-1] if segsL else None, segsR[0] if segsR else None))

res = dict(
    source=src, image_size=[W, H], char_bbox=[int(left), int(top), int(right), int(bot)], total_height_px=int(TOT),
    head=dict(centroid_inner=[float(hcx), float(hcy)], outer_width_px=int(HW), outer_height_px=int(HHt),
              inner_width_px=int(HWin), inner_height_px=int(HHin), widest_row_frac_from_top=float((wrow - head_top) / HHt),
              top_px=int(head_top), bottom_px=int(head_bottom),
              ellipse_fit=dict(center=[ecx, ecy], axes=[ea, eb], angle=eang),
              outline_thickness_by_angle_px=thick,
              ellipse_deviation_by_angle_HW=dev, row_profile=profile,
              rays=rays),
    torso=dict(fill_top=int(ty0), fill_bottom=int(ty1), rows={int(k): [int(v[0]), int(v[1])] for k, v in trows.items()},
               outline_left_px=lt, outline_right_px=rt, outline_bottom_px=bt, bottom_outer=int(torso_bottom_outer)),
    leg_rows=[(int(y), [list(map(int, s)) for s in segs]) for y, segs in leg_rows],
    arm_rows=[(int(y), list(map(int, L)) if L else None, list(map(int, R)) if R else None) for y, L, R in arm_rows],
)
json.dump(res, open(outp + '_raw.json', 'w'), indent=1, default=float)

# annotated image
vis = np.asarray(Image.open(src).convert('RGB')).copy()
vis = (vis * 0.6).astype(np.uint8)
ov = vis.copy()
ov[char] = (ov[char] * 0.5 + np.array([0, 255, 0]) * 0.5).astype(np.uint8)
cv2.ellipse(ov, ((ecx, ecy), (ea, eb), eang), (255, 0, 255), 1)
for p in pts_out.astype(int): cv2.circle(ov, tuple(p), 3, (255, 255, 0), -1)
for p in pts_in.astype(int): cv2.circle(ov, tuple(p), 2, (0, 200, 255), -1)
cv2.drawContours(ov, [tcnt], -1, (255, 80, 0), 1)
for yy in (head_top, head_bottom, ty0, ty1, top, bot):
    cv2.line(ov, (left - 40, int(yy)), (right + 40, int(yy)), (255, 255, 255), 1)
cv2.line(ov, (int(ox0), wrow), (int(ox1), wrow), (255, 0, 0), 2)
crop = ov[max(0, top - 40):bot + 40, max(0, left - 60):right + 60]
Image.fromarray(crop).save(outp + '_annotated.png')
print('TOT', TOT, 'HW', HW, 'HH', HHt, 'bbox', left, top, right, bot)
