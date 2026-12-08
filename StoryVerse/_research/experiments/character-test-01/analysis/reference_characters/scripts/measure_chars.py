"""Semi-automatic character geometry measurement.

Method (per character instance, one full-res frame):
  * Human-supplied seeds (approximate, read off gridded previews): a point inside the face skin,
    optional points inside hair / hat / torso garment parts, the sole line, points on limbs.
  * Regions are grown with cv2.floodFill (floating range, +-tol per channel) on a 5px median-filtered
    copy, so cel-shading gradients are followed but the dark ink outline stops the fill.
    Holes (eyes, mouth, buttons, tie...) are filled with the external contour.
  * Head = face (+ hair) region; hat regions are measured separately and EXCLUDED from height.
  * Limb / outline thickness = width of the dark run on a 1-px intensity profile perpendicular to
    the limb (threshold = midpoint between local min and the median of the profile ends).
  * Silhouette = head + torso (+ hat) regions UNION every connected dark-ink component that touches
    them inside the supplied bbox (adds the stick limbs, shoes, outline). Solidity = area / convex hull
    area; compactness = perimeter^2 / area (circle = 12.57).
  * Face features = holes inside the face region (eyes, brows, mouth) with bboxes.
All lengths are reported in pixels and normalised by head width (HW) or total height (TH).
Every instance writes an overlay PNG so each number can be checked visually.
Usage: python measure_chars.py specs.json out_dir
"""
import json, sys, os, math
import numpy as np
import cv2

def load(path):
    im = cv2.imread(path, cv2.IMREAD_COLOR)
    if im is None:
        raise FileNotFoundError(path)
    return im

BARRIER = None

def make_barrier(gray, abs_thr=55, bh_thr=30, k=31):
    """Ink-line barrier: very dark pixels, or thin lines much darker than their surroundings (black-hat)."""
    ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    bh = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, ker)
    b = (gray < abs_thr) | (bh > bh_thr)
    return b

def grow(img_med, seed, tol):
    """Fixed-range flood fill from the seed colour (+-tol per channel), blocked by the ink barrier."""
    h, w = img_med.shape[:2]
    mask = np.zeros((h + 2, w + 2), np.uint8)
    if BARRIER is not None:
        mask[1:-1, 1:-1] = BARRIER.astype(np.uint8)
    x, y = int(seed[0]), int(seed[1])
    if mask[y + 1, x + 1]:
        # seed sits on a barrier pixel: move to the nearest free pixel within 12 px
        ys, xs = np.nonzero(mask[y - 11:y + 14, x - 11:x + 14] == 0)
        if len(xs) == 0:
            return np.zeros((h, w), bool)
        i = np.argmin((xs - 12) ** 2 + (ys - 12) ** 2); x, y = x - 12 + xs[i], y - 12 + ys[i]
    flags = 4 | (2 << 8) | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE
    cv2.floodFill(img_med, mask, (int(x), int(y)), 0, (tol,) * 3, (tol,) * 3, flags)
    return mask[1:-1, 1:-1] == 2

def fill_holes(m):
    cnts, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros(m.shape, np.uint8)
    if cnts:
        c = max(cnts, key=cv2.contourArea)
        cv2.drawContours(out, [c], -1, 1, -1)
    return out > 0

def bbox(m):
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        return None
    return [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]

def dark_run(gray, p, direction, half=60):
    """width of the dark run crossing point p along direction (dx,dy)."""
    x0, y0 = p
    dx, dy = direction
    n = math.hypot(dx, dy); dx /= n; dy /= n
    ts = np.arange(-half, half + 1)
    xs = np.clip((x0 + ts * dx).round().astype(int), 0, gray.shape[1] - 1)
    ys = np.clip((y0 + ts * dy).round().astype(int), 0, gray.shape[0] - 1)
    prof = gray[ys, xs].astype(float)
    # find darkest point near centre (within +-15)
    c = half
    win = prof[c - 15:c + 16]
    i0 = c - 15 + int(np.argmin(win))
    lo = prof[i0]
    ref = np.median(np.r_[prof[:12], prof[-12:]])
    thr = (lo + ref) / 2.0
    a = i0
    while a > 0 and prof[a - 1] <= thr:
        a -= 1
    b = i0
    while b < len(prof) - 1 and prof[b + 1] <= thr:
        b += 1
    return int(b - a + 1), float(lo), float(ref)

def holes_in(face_filled, face_raw):
    holes = face_filled & ~face_raw
    n, lab, st, cen = cv2.connectedComponentsWithStats(holes.astype(np.uint8), 8)
    out = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 30:
            continue
        out.append({'bbox': [int(x), int(y), int(x + w - 1), int(y + h - 1)], 'w': int(w), 'h': int(h), 'area': int(a)})
    return out

def measure(spec, out_dir):
    img = load(spec['frame'])
    H, W = img.shape[:2]
    med = cv2.medianBlur(img, 5)
    gray = cv2.cvtColor(med, cv2.COLOR_BGR2GRAY)
    tol = spec.get('tol', 40)
    global BARRIER
    BARRIER = make_barrier(gray, spec.get('ink_abs', 55), spec.get('ink_bh', 30))
    r = {'id': spec['id'], 'ref': spec['ref'], 'frame': os.path.relpath(spec['frame'], out_dir),
         'view': spec.get('view'), 'kind': spec.get('kind', 'full'), 'notes': spec.get('notes', '')}
    face_raw = np.zeros((H, W), bool)
    for s in spec['face']:
        face_raw |= grow(med, s, spec.get('face_tol', tol))
    face = fill_holes(face_raw)
    head = face.copy()
    for s in spec.get('hair', []):
        head |= grow(med, s, spec.get('hair_tol', tol))
    # close small gaps between hair and face (the ink line between them)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45))
    head = fill_holes(cv2.morphologyEx(head.astype(np.uint8), cv2.MORPH_CLOSE, k) > 0)
    fb, hb = bbox(face), bbox(head)
    r['face_bbox'], r['head_bbox'] = fb, hb
    HW = hb[2] - hb[0] + 1
    HH = hb[3] - hb[1] + 1
    if spec.get("round_head"):  # hat hides the skull top: assume circular head (H = W), see notes
        spec["head_top"] = hb[3] - HW + 1
    if "head_top" in spec:  # manual override when hair merges with background etc.
        HH = hb[3] - spec['head_top'] + 1
    r['head_w'], r['head_h'] = HW, HH
    r['face_w'], r['face_h'] = fb[2] - fb[0] + 1, fb[3] - fb[1] + 1
    r['head_aspect_h_over_w'] = round(HH / HW, 3)
    hatm = np.zeros((H, W), bool)
    for s in spec.get('hat', []):
        hatm |= grow(med, s, spec.get('hat_tol', tol))
    if hatm.any():
        hatm = fill_holes(hatm)
        b = bbox(hatm); r['hat_bbox'] = b
        r['hat_h_over_HW'] = round((b[3] - b[1] + 1) / HW, 3)
        r['hat_w_over_HW'] = round((b[2] - b[0] + 1) / HW, 3)
    # face features
    feats = holes_in(face, face_raw)
    for f in feats:
        f['w_over_HW'] = round(f['w'] / HW, 3); f['h_over_HW'] = round(f['h'] / HW, 3)
        f['cy_rel'] = round(((f['bbox'][1] + f['bbox'][3]) / 2 - hb[1]) / HH, 3)
    r['face_features'] = sorted(feats, key=lambda f: -f['area'])[:8]
    # torso
    torso = np.zeros((H, W), bool)
    for s in spec.get('torso', []):
        torso |= grow(med, s, spec.get('torso_tol', tol))
    if torso.any():
        torso = fill_holes(cv2.morphologyEx(torso.astype(np.uint8), cv2.MORPH_CLOSE, k) > 0)
        tb = bbox(torso); r['torso_fill_bbox'] = tb
        rows = torso.sum(axis=1); th_f = tb[3] - tb[1] + 1
        ys = int(tb[1] + 0.15 * th_f)
        r['torso_fill_shoulder_w'] = int(rows[ys])
    if 'torso_box' in spec:  # manual garment-body box read off the gridded crop (excludes arms)
        tb = spec['torso_box']
    elif torso.any():
        tb = r['torso_fill_bbox']
    else:
        tb = None
    if tb is not None:
        r['torso_bbox'] = tb
        tw = tb[2] - tb[0] + 1; th = tb[3] - tb[1] + 1
        r['torso_w_max'] = int(tw); r['torso_h'] = int(th)
        r['torso_wmax_over_HW'] = round(tw / HW, 3)
        r['torso_h_over_HW'] = round(th / HW, 3)
        # shoulder width only when the automatic fill covers the garment (>=85% of the box width)
        if torso.any() and (r['torso_fill_bbox'][2] - r['torso_fill_bbox'][0] + 1) >= 0.85 * tw:
            r['shoulder_w'] = r['torso_fill_shoulder_w']
            r['shoulder_over_HW'] = round(r['shoulder_w'] / HW, 3)
        r['torso_bottom_y'] = tb[3]
    if 'torso_bottom' in spec:
        r['torso_bottom_y'] = spec['torso_bottom']
    # heights
    top_y = spec.get('head_top', hb[1])
    if 'sole_y' in spec:
        TH = spec['sole_y'] - top_y + 1
        r['total_h'] = int(TH)
        r['head_to_height'] = round(HH / TH, 3)
        r['heads_tall'] = round(TH / HH, 2)
        if 'torso_bottom_y' in r:
            r['leg_len'] = int(spec['sole_y'] - r['torso_bottom_y'])
            r['leg_over_TH'] = round(r['leg_len'] / TH, 3)
    if 'shoulder_pt' in spec and 'hand_pts' in spec:
        pts = [spec['shoulder_pt']] + spec['hand_pts']
        L = sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))
        r['arm_len'] = round(L, 1)
        if 'total_h' in r:
            r['arm_over_TH'] = round(L / r['total_h'], 3)
        r['arm_over_HW'] = round(L / HW, 3)
    # limb thickness
    lt = []
    for lp in spec.get('limb_pts', []):
        x, y, dx, dy, kind = lp
        n_ = math.hypot(dx, dy); ax, ay = -dy / n_, dx / n_  # along-limb axis
        ws = [dark_run(gray, (int(x + o * ax), int(y + o * ay)), (dx, dy))[0] for o in (-16, -8, 0, 8, 16)]
        w = int(np.median(ws)); _, lo, ref = dark_run(gray, (x, y), (dx, dy))
        if w > 0.25 * HW or w < max(4, 0.035 * HW):  # implausible: profile missed the limb
            w = None
        lt.append({'kind': kind, 'pt': [x, y], 'px': w, 'over_HW': (round(w / HW, 4) if w else None), 'min_lum': round(lo), 'bg_lum': round(ref)})
    r['limbs'] = lt
    # outline thickness on the head: horizontal profiles at the left and right face edge, mid-face height
    ol = []
    cnts_, _ = cv2.findContours(face.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cf = max(cnts_, key=cv2.contourArea).reshape(-1, 2)
    cxf, cyf = cf[:, 0].mean(), cf[:, 1].mean()
    for ang in np.linspace(0, 2 * np.pi, 16, endpoint=False):
        # boundary point of the face fill closest to this direction
        a = np.arctan2(cf[:, 1] - cyf, cf[:, 0] - cxf)
        i = int(np.argmin(np.abs(np.angle(np.exp(1j * (a - ang))))))
        bx, by = cf[i]
        ux, uy = math.cos(ang), math.sin(ang)
        prof = []
        for t in range(1, 80):
            xx, yy = int(round(bx + ux * t)), int(round(by + uy * t))
            if not (0 <= xx < W and 0 <= yy < H):
                break
            prof.append(gray[yy, xx])
        if len(prof) < 20:
            continue
        prof = np.array(prof, float)
        i0 = int(np.argmin(prof[:30])); lo = prof[i0]
        inner = float(gray[int(by - uy * 4), int(bx - ux * 4)])
        thr = lo + 0.5 * (inner - lo)  # half-way between ink and skin
        b = i0
        while b < len(prof) - 1 and prof[b + 1] <= thr:
            b += 1
        ol.append(int(b + 1))  # from the fill boundary to where the ink ends
    r['outline_px_head'] = ol
    if ol:
        v = [x for x in ol if 3 <= x < 60]  # drop radial samples that ran into hair/hat/dark background
        r['outline_valid_n'] = len(v)
        if len(v) >= 4:
            est = float(np.percentile(v, 30))
            r['outline_px'] = est
            r['outline_over_HW'] = round(est / HW, 4)
        else:
            r['outline_px'] = None; r['outline_over_HW'] = None
    # silhouette
    if spec.get('silhouette', False) and 'bbox' in spec:
        x0, y0, x1, y1 = spec['bbox']
        body = head | torso | hatm
        thr = spec.get('ink_thr', 70)
        dark = (gray < thr)
        dark[:y0, :] = False; dark[y1:, :] = False; dark[:, :x0] = False; dark[:, x1:] = False
        n, lab = cv2.connectedComponents(dark.astype(np.uint8), connectivity=8)
        bd = cv2.dilate(body.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        keep = np.unique(lab[bd & dark]); keep = keep[keep > 0]
        sil = body | np.isin(lab, keep)
        sil = cv2.morphologyEx(sil.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        cnts, _ = cv2.findContours(sil, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        c = max(cnts, key=cv2.contourArea)
        silf = np.zeros_like(sil); cv2.drawContours(silf, [c], -1, 1, -1)
        A = float(silf.sum()); P = cv2.arcLength(c, True)
        hull = cv2.convexHull(c); HA = cv2.contourArea(hull)
        r['sil_area_over_HW2'] = round(A / HW ** 2, 3)
        r['sil_solidity'] = round(A / HA, 3)
        r['sil_compactness_P2_over_A'] = round(P * P / A, 1)
        sb = bbox(silf > 0); r['sil_bbox'] = sb
        # simplified-polygon vertex count (epsilon = 1% of head width) as a "silhouette complexity" count
        r['sil_poly_vertices'] = int(len(cv2.approxPolyDP(c, 0.02 * HW, True)))
        silhouette = silf > 0
    else:
        silhouette = None
    # overlay
    ov = img.copy()
    def tint(m, col, a=0.35):
        ov[m] = (ov[m] * (1 - a) + np.array(col) * a).astype(np.uint8)
    if silhouette is not None:
        tint(silhouette & ~head & ~torso, (0, 255, 255), 0.45)
    tint(head & ~face, (255, 0, 255)); tint(face, (0, 200, 0)); tint(torso, (255, 120, 0)); tint(hatm, (0, 0, 255))
    lw = max(2, W // 400)
    cv2.rectangle(ov, (hb[0], top_y), (hb[2], hb[3]), (255, 0, 255), lw)
    if 'torso_bbox' in r:
        b = r['torso_bbox']; cv2.rectangle(ov, (b[0], b[1]), (b[2], b[3]), (255, 120, 0), lw)
    if 'sole_y' in spec:
        cv2.line(ov, (hb[0] - 60, spec['sole_y']), (hb[2] + 60, spec['sole_y']), (0, 0, 255), lw)
        cv2.line(ov, (hb[2] + 40, top_y), (hb[2] + 40, spec['sole_y']), (0, 0, 255), lw)
    for l in lt:
        cv2.circle(ov, tuple(l['pt']), 8, (0, 0, 255), lw)
    for f in r['face_features']:
        b = f['bbox']; cv2.rectangle(ov, (b[0], b[1]), (b[2], b[3]), (0, 255, 255), 1)
    if 'shoulder_pt' in spec and 'hand_pts' in spec:
        pts = [tuple(spec['shoulder_pt'])] + [tuple(p) for p in spec['hand_pts']]
        for i in range(len(pts) - 1):
            cv2.line(ov, pts[i], pts[i + 1], (0, 128, 255), lw)
    pad = 80
    xs0 = max(0, min(hb[0], (spec.get('bbox') or hb)[0]) - pad); xs1 = min(W, max(hb[2], (spec.get('bbox') or hb)[2]) + pad)
    ys0 = max(0, min(top_y, (spec.get('bbox') or hb)[1]) - pad); ys1 = min(H, max(spec.get('sole_y', hb[3]), (spec.get('bbox') or hb)[3]) + pad)
    crop = ov[ys0:ys1, xs0:xs1]
    s = 900 / crop.shape[0]
    crop = cv2.resize(crop, (int(crop.shape[1] * s), 900), interpolation=cv2.INTER_AREA)
    op = os.path.join(out_dir, 'overlays', spec['id'] + '.jpg')
    cv2.imwrite(op, crop, [cv2.IMWRITE_JPEG_QUALITY, 85])
    r['overlay'] = os.path.relpath(op, out_dir)
    return r

if __name__ == '__main__':
    specs = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    os.makedirs(os.path.join(out, 'overlays'), exist_ok=True)
    only = set(sys.argv[3:])
    res_path = os.path.join(out, 'char_measures.json')
    prev = {}
    if os.path.exists(res_path):
        prev = {d['id']: d for d in json.load(open(res_path))}
    for sp in specs:
        if only and sp['id'] not in only:
            continue
        try:
            prev[sp['id']] = measure(sp, out)
            print(sp['id'], 'ok', {k: prev[sp['id']].get(k) for k in ('head_w', 'head_h', 'heads_tall', 'shoulder_over_HW', 'outline_px_head')})
        except Exception as e:
            print(sp['id'], 'FAIL', e)
    json.dump([prev[k] for k in sorted(prev)], open(res_path, 'w'), indent=1)
