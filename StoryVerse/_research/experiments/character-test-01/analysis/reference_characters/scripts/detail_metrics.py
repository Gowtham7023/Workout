"""Surface-detail and shading metrics per measured character instance.

For every instance in char_measures.json (needs face_bbox / torso_bbox):
  * face_lum_p5_p95 : luminance spread inside the face fill (features excluded) -> facial shading.
  * face_grad_dir   : direction of the dominant luminance gradient on the face (plane fit), degrees
                      (0 = brighter to the right, 90 = brighter downward, -90 = brighter upward).
  * torso_lum_spread: p95-p5 luminance of the largest same-colour garment region in the torso box
                      (cel / gradient shading on clothing).
  * torso_edge_density: Canny edge pixels / box area after rescaling the box so head width = 200 px
                      (scale-normalised measure of internal clothing detail: trims, pockets, buttons, folds).
  * torso_colours   : number of colour clusters (12-level RGB quantisation, then merged) covering >=3% of the
                      torso box -> colour blocking of the costume.
Usage: python detail_metrics.py metrics_dir
"""
import json, os, sys
import numpy as np
import cv2

def main(md):
    res = json.load(open(os.path.join(md, 'char_measures.json')))
    specs = {s['id']: s for s in json.load(open(os.path.join(md, 'specs.json')))}
    out = []
    for r in res:
        sp = specs[r['id']]
        img = cv2.imread(sp['frame'])
        H, W = img.shape[:2]
        lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
        L = lab[:, :, 0].astype(float) * 100 / 255
        HW = r['head_w']
        d = {'id': r['id'], 'ref': r['ref']}
        # face: re-derive the fill = pixels within the face bbox close in colour to the seed colour
        x0, y0, x1, y1 = r['face_bbox']
        fx, fy = sp['face'][0]
        med = cv2.medianBlur(img, 5)
        seedc = med[fy, fx].astype(int)
        box = med[y0:y1 + 1, x0:x1 + 1].astype(int)
        m = (np.abs(box - seedc).max(axis=2) < 40)
        Lf = L[y0:y1 + 1, x0:x1 + 1][m]
        if Lf.size > 200:
            d['face_lum_p5_p95'] = round(float(np.percentile(Lf, 95) - np.percentile(Lf, 5)), 1)
            yy, xx = np.nonzero(m)
            A = np.c_[xx / HW, yy / HW, np.ones(len(xx))]
            coef, *_ = np.linalg.lstsq(A, Lf, rcond=None)
            d['face_grad_L_per_HW'] = round(float(np.hypot(coef[0], coef[1])), 1)
            d['face_grad_dir_deg'] = round(float(np.degrees(np.arctan2(coef[1], coef[0]))), 0)
        if r.get('torso_bbox'):
            tx0, ty0, tx1, ty1 = r['torso_bbox']
            crop = img[ty0:ty1 + 1, tx0:tx1 + 1]
            s = 200.0 / HW
            cs = cv2.resize(crop, (max(8, int(crop.shape[1] * s)), max(8, int(crop.shape[0] * s))), interpolation=cv2.INTER_AREA)
            g = cv2.cvtColor(cs, cv2.COLOR_BGR2GRAY)
            e = cv2.Canny(cv2.GaussianBlur(g, (3, 3), 0), 60, 140)
            d['torso_edge_density'] = round(float((e > 0).mean()), 4)
            q = (cs // 48).reshape(-1, 3)
            keys, counts = np.unique(q[:, 0] * 100 + q[:, 1] * 10 + q[:, 2], return_counts=True)
            frac = counts / counts.sum()
            d['torso_colours_ge3pct'] = int((frac >= 0.03).sum())
            # largest colour cluster = base garment colour -> luminance spread inside it
            k = keys[np.argmax(counts)]
            mm = (q[:, 0] * 100 + q[:, 1] * 10 + q[:, 2]) == k
            # widen to all pixels within 45 of that cluster's mean colour (captures the shading ramp)
            meanc = cs.reshape(-1, 3)[mm].mean(axis=0)
            near = np.abs(cs.reshape(-1, 3).astype(float) - meanc).max(axis=1) < 45
            Lt = cv2.cvtColor(cs, cv2.COLOR_BGR2LAB)[:, :, 0].reshape(-1).astype(float)[near] * 100 / 255
            d['torso_lum_spread'] = round(float(np.percentile(Lt, 95) - np.percentile(Lt, 5)), 1)
        out.append(d)
        print(d)
    json.dump(out, open(os.path.join(md, 'detail_metrics.json'), 'w'), indent=1)

if __name__ == '__main__':
    main(sys.argv[1])
