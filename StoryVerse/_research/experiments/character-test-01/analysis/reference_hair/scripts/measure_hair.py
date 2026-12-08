"""Measure hair geometry on reference heads (and on our R1 heads with --r1).

Per instance (see instances.py):
 1. face fill  : fixed-range flood fill from the face seed on a median-5 image, holes filled.
 2. skull      : algebraic circle fit to the LOWER boundary of the face fill (below the eye line),
                 giving centre (cx, cy) and inner radius r_in. Outline thickness t = median dark-run
                 length on 13 downward rays. RW = r_in + t/2 (radius of the outline centre line).
 3. hairline   : for u = x/RW in [-0.95, 0.95], top of the face fill -> depth below the skull top,
                 as a fraction of head height (2*RW).
 4. silhouette : character mask = face fill U ink (L<90) U pixels close to the hair colour (and its
                 strands), component touching the face. R(phi) = outermost contiguous radius along a
                 ray at angle phi (0 = up, +90 = viewer's right). Overhang = (R - (r_in + t)) / RW.
 5. strands    : inside the hair region (between hairline and R(phi), not ink, not face),
                 pixels that differ from the hair median by > 18 L are strand/highlight pixels;
                 connected parts >= (0.03 RW)^2 are measured (length, width, orientation vs tangent).
Writes metrics/hair_metrics.json and metrics/overlays/<id>.jpg
"""
import os, sys, json, math
import numpy as np
import cv2
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from instances import INST, NOMEASURE

def lum(img):
    return 0.299 * img[..., 2] + 0.587 * img[..., 1] + 0.114 * img[..., 0]

def face_fill(med, seed, tol):
    h, w = med.shape[:2]
    mask = np.zeros((h + 2, w + 2), np.uint8)
    flags = 4 | (cv2.FLOODFILL_FIXED_RANGE if tol > 12 else 0) | cv2.FLOODFILL_MASK_ONLY | (255 << 8)
    cv2.floodFill(med.copy(), mask, seed, 0, (tol,) * 3, (tol,) * 3, flags)
    m = mask[1:-1, 1:-1] > 0
    m = ndi.binary_fill_holes(m)
    m = ndi.binary_opening(m, iterations=2)
    lab, n = ndi.label(m)
    if n > 1:
        m = lab == lab[seed[1], seed[0]]
    return m

def fit_circle(pts):
    x, y = pts[:, 0].astype(float), pts[:, 1].astype(float)
    A = np.c_[2 * x, 2 * y, np.ones_like(x)]
    b = x ** 2 + y ** 2
    (a, c, d), *_ = np.linalg.lstsq(A, b, rcond=None)
    return a, c, math.sqrt(d + a * a + c * c)

def measure(stem, seed, tol=5, eye_frac=0.15):
    img = cv2.imread(os.path.join(ROOT, "frames", stem + ".jpg")) if not os.path.isabs(stem) else cv2.imread(stem)
    med = cv2.medianBlur(img, 5)
    L = lum(med.astype(float))
    face = face_fill(med, seed, tol)
    ys, xs = np.nonzero(face)
    fy0, fy1 = ys.min(), ys.max()
    # lower boundary points of the face fill
    cnts, _ = cv2.findContours(face.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cnts, key=cv2.contourArea)[:, 0, :]
    ycut = fy0 + (fy1 - fy0) * 0.45
    low = c[c[:, 1] > ycut]
    cx, cy, r_in = fit_circle(low)
    # refine: keep points close to the circle
    d = np.abs(np.hypot(low[:, 0] - cx, low[:, 1] - cy) - r_in)
    low2 = low[d < max(3, 0.03 * r_in)]
    if len(low2) > 30:
        cx, cy, r_in = fit_circle(low2)
    # outline thickness on downward rays: dark run = L below a threshold set between the ray's
    # minimum (ink) and the face luminance, so dark backgrounds are not counted as ink
    Lface = float(np.median(L[face]))
    runs = []
    for ang in np.linspace(30, 150, 13):
        a = math.radians(ang)
        dx, dy = math.cos(a), math.sin(a)
        prof = []
        for rr in np.arange(r_in - 4, r_in + 0.35 * r_in, 1.0):
            x, y = int(round(cx + dx * rr)), int(round(cy + dy * rr))
            if not (0 <= x < img.shape[1] and 0 <= y < img.shape[0]):
                break
            prof.append(L[y, x])
        if len(prof) < 10:
            continue
        prof = np.array(prof)
        m = prof.min()
        if Lface - m < 60:
            continue
        thr = m + 0.35 * (Lface - m)
        stay = m + max(18, 0.2 * (Lface - m))
        idx = np.nonzero(prof < thr)[0]
        if len(idx) == 0:
            continue
        k = idx[0]; run = 0
        while k < len(prof) and prof[k] < stay + (0.5 * (thr - stay) if run < 2 else 0):
            run += 1; k += 1
        runs.append(run)
    t = float(np.median(runs)) if runs else 0.12 * r_in
    t_flag = 'ok'
    if t > 0.2 * r_in:  # ink merged with a dark background (REF-01): use the hand-read value
        t, t_flag = 0.14 * r_in, 'fallback_0.14r'
    RW = r_in + t / 2
    top_in = cy - r_in
    # hairline profile: depth of face-fill top below the skull top (fraction of 2RW)
    prof = {}
    for u in np.round(np.arange(-0.95, 0.951, 0.05), 2):
        x = int(round(cx + u * r_in))
        if not (0 <= x < img.shape[1]):
            continue
        col = np.nonzero(face[:, x])[0]
        if len(col) == 0:
            prof[float(u)] = None; continue
        prof[float(u)] = round(float((col.min() - top_in) / (2 * r_in)), 3)
    # hair colour: pixels above the hairline within |u|<0.6, away from ink
    hp = []
    for u in np.arange(-0.6, 0.61, 0.05):
        x = int(round(cx + u * r_in))
        col = np.nonzero(face[:, x])[0]
        ftop = col.min() if len(col) else cy
        ctop = cy - r_in * math.sqrt(max(0, 1 - u * u))
        for y in range(int(ctop + t), int(ftop - t * 0.6)):
            if 0 <= y < img.shape[0]:
                hp.append(med[y, x])
    hp = np.array(hp) if hp else np.zeros((0, 3))
    hair_bgr = np.median(hp, axis=0) if len(hp) > 20 else None
    # character mask and radial silhouette
    H, W = L.shape
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot(xx - cx, yy - cy)
    ring = rr < 1.6 * r_in
    ink = L < 90
    near = np.zeros_like(face)
    if hair_bgr is not None:
        dist = np.linalg.norm(med.astype(float) - hair_bgr[None, None, :], axis=2)
        Lh = 0.299 * hair_bgr[2] + 0.587 * hair_bgr[1] + 0.114 * hair_bgr[0]
        near = (dist < 34) | ((np.abs(L - Lh) < 60) & (dist < 60) & (rr < 1.25 * r_in))
    charm = (face | ink | near) & ring
    lab, _ = ndi.label(charm)
    lid = lab[seed[1], seed[0]]
    comp = lab == lid
    R = {}
    for ph in range(-180, 181, 5):
        a = math.radians(ph)
        dx, dy = math.sin(a), -math.cos(a)
        last, gap = None, 0
        for r in np.arange(0.5 * r_in, 1.55 * r_in, 1.0):
            x, y = int(round(cx + dx * r)), int(round(cy + dy * r))
            if not (0 <= x < W and 0 <= y < H):
                break
            if comp[y, x]:
                last, gap = r, 0
            else:
                gap += 1
                if gap > max(3, 0.015 * r_in) and last is not None:
                    break
        R[ph] = None if last is None else round(float((last - (r_in + t)) / RW), 3)
    # strands inside the hair region
    strands = []
    hairreg = np.zeros_like(face)
    if hair_bgr is not None:
        ang = (np.degrees(np.arctan2(xx - cx, -(yy - cy))) / 5).round().astype(int) * 5
        lut = {k: (v * RW + r_in + t if v is not None else r_in) for k, v in R.items()}
        Rarr = np.zeros((H, W))
        for k, v in lut.items():
            Rarr[ang == k] = v
        hairreg = (rr < Rarr - t * 0.5) & ~ndi.binary_dilation(face, iterations=int(max(2, t * 0.4))) & (yy < cy + 0.6 * r_in)
        hairreg &= ~ink | (Lh < 90)
        Lh = 0.299 * hair_bgr[2] + 0.587 * hair_bgr[1] + 0.114 * hair_bgr[0]
        smask = hairreg & (np.abs(L - Lh) > 18) & (L > 40) & comp
        if Lh < 90:  # black hair: ink and hair merge, only lighter strokes count
            smask = hairreg & (L > Lh + 22) & comp
        slab, sn = ndi.label(smask)
        minA = (0.03 * RW) ** 2
        for k in range(1, sn + 1):
            py, px = np.nonzero(slab == k)
            if len(px) < minA:
                continue
            P = np.c_[px - px.mean(), py - py.mean()]
            ev, evec = np.linalg.eigh(np.cov(P.T))
            major = evec[:, 1]
            proj = P @ major
            length = float(proj.max() - proj.min())
            width = float(len(px) / max(1.0, length))
            mx, my = px.mean(), py.mean()
            tang = np.array([-(my - cy), mx - cx]); tang /= np.linalg.norm(tang) + 1e-9
            cosang = abs(float(major @ tang))
            colr = np.median(img[py, px], axis=0)[::-1].tolist()
            strands.append(dict(len_RW=round(length / RW, 3), width_RW=round(width / RW, 3),
                                angle_to_tangent_deg=round(math.degrees(math.acos(min(1, cosang))), 1),
                                centre_u=round((mx - cx) / RW, 2), centre_v=round((my - cy) / RW, 2),
                                rgb=[int(v) for v in colr], lighter=bool(np.median(L[py, px]) > Lh)))
    skin = np.median(img[face], axis=0)[::-1]
    out = dict(cx=round(cx, 1), cy=round(cy, 1), r_in=round(r_in, 1), outline_t=round(t, 1),
               outline_t_RW=round(t / RW, 3), outline_flag=t_flag, RW=round(RW, 1),
               hairline=prof, overhang=R,
               hair_rgb=None if hair_bgr is None else [int(v) for v in hair_bgr[::-1]],
               skin_rgb=[int(v) for v in skin], strands=strands)
    return img, face, comp, hairreg, out

def overlay(img, face, comp, out, path):
    ov = img.copy()
    ov[face] = (0.5 * ov[face] + [0, 60, 0]).astype(np.uint8)
    edge = comp ^ ndi.binary_erosion(comp, iterations=2)
    ov[edge] = (255, 0, 255)
    cx, cy, r, RW = out["cx"], out["cy"], out["r_in"], out["RW"]
    cv2.circle(ov, (int(cx), int(cy)), int(r), (0, 255, 255), 1)
    cv2.circle(ov, (int(cx), int(cy)), int(RW), (255, 255, 0), 1)
    for u, v in out["hairline"].items():
        if v is None:
            continue
        x = int(cx + u * r); y = int(cy - r + v * 2 * r)
        cv2.circle(ov, (x, y), 3, (0, 0, 255), -1)
    pts = []
    for ph, v in out["overhang"].items():
        if v is None:
            continue
        rad = v * RW + r + out["outline_t"]
        a = math.radians(ph)
        pts.append((int(cx + math.sin(a) * rad), int(cy - math.cos(a) * rad)))
    if pts:
        cv2.polylines(ov, [np.array(pts)], True, (0, 140, 255), 1)
    x0, y0 = int(max(0, cx - 1.6 * r)), int(max(0, cy - 1.7 * r))
    x1, y1 = int(min(img.shape[1], cx + 1.6 * r)), int(min(img.shape[0], cy + 1.4 * r))
    crop = ov[y0:y1, x0:x1]
    s = 420 / max(1, crop.shape[0])
    crop = cv2.resize(crop, (int(crop.shape[1] * s), 420))
    cv2.imwrite(path, crop, [cv2.IMWRITE_JPEG_QUALITY, 85])

def main():
    os.makedirs(os.path.join(ROOT, "metrics", "overlays"), exist_ok=True)
    res = {}
    only = sys.argv[1:]
    jpath = os.path.join(ROOT, "metrics", "hair_metrics.json")
    if only and os.path.exists(jpath):
        res = json.load(open(jpath))
    for iid, stem, seed, style, view, note in INST:
        if (only and iid not in only) or iid in NOMEASURE:
            continue
        try:
            img, face, comp, hairreg, out = measure(stem, seed)
        except Exception as e:
            print(iid, "FAILED", e); continue
        out.update(id=iid, frame=stem, style=style, view=view, note=note, seed=seed)
        res[iid] = out
        overlay(img, face, comp, out, os.path.join(ROOT, "metrics", "overlays", iid + ".jpg"))
        hl = out["hairline"]
        print(iid, stem, "RW=%.0f t/RW=%.3f" % (out["RW"], out["outline_t_RW"]),
              "hl(0)=", hl.get(0.0), "hl(+-0.6)=", hl.get(-0.6), hl.get(0.6),
              "ov top/side=", out["overhang"].get(0), out["overhang"].get(-90), out["overhang"].get(90),
              "hair", out["hair_rgb"], "nstr", len(out["strands"]))
        del img, face, comp, hairreg
    json.dump(res, open(jpath, "w"), indent=1)

if __name__ == "__main__":
    main()
