"""Track a character's face disc over consecutive native-rate frames (streamed one frame at a time).
Each frame: ink-barrier flood fill (same method as measure_chars.py) from the previous centroid,
holes filled -> centroid, bbox. Output: per-frame CSV + summary (vertical bob amplitude / head width,
dominant bob period in frames via autocorrelation of the detrended centroid-y).
Usage: python track_head.py NAME start count seed_x seed_y out_prefix [tol]
"""
import sys, subprocess, json, csv
import numpy as np
import cv2
sys.path.insert(0, __file__.rsplit('\\', 1)[0] if '\\' in __file__ else __file__.rsplit('/', 1)[0])
import measure_chars as M

VID = {
    'REF-01': r'C:\StoryVerse\_research\references\videos\REF-01.mp4',
    'REF-02': r'C:\StoryVerse\_research\references\videos\REF-02.mp4',
    'REF-03': r'C:\StoryVerse\_research\references\videos\REF-03.mp4',
    'REF-04': r'C:\StoryVerse\_research\references\videos\REF-04.mp4',
    'REF-05': r'C:\StoryVerse\_research\references\videos\REF-05.mp4',
    'V2': r'C:\StoryVerse\jensen-short\project-v2\out\the-wrong-school-v2.mp4',
}
DIM = {'V2': (1440, 2560)}

def main():
    name, f0, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    sx, sy = int(sys.argv[4]), int(sys.argv[5])
    out = sys.argv[6]
    tol = int(sys.argv[7]) if len(sys.argv) > 7 else 40
    W, H = DIM.get(name, (1080, 1920))
    pre = max(0, f0 - 90)
    cmd = ['ffmpeg', '-v', 'error', '-ss', f'{pre / 30:.4f}', '-i', VID[name], '-vf',
           f'select=gte(n\\,{f0 - pre})', '-fps_mode', 'passthrough', '-frames:v', str(n),
           '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-']
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    rows = []
    seed = (sx, sy)
    ref_col = None
    for i in range(n):
        buf = p.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        img = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
        med = cv2.medianBlur(img, 5)
        gray = cv2.cvtColor(med, cv2.COLOR_BGR2GRAY)
        M.BARRIER = M.make_barrier(gray)
        m = M.grow(med, seed, tol)
        if m.sum() < 500:
            rows.append([f0 + i, None, None, None, None, int(m.sum())]); continue
        m = M.fill_holes(m)
        ys, xs = np.nonzero(m)
        cx, cy = float(xs.mean()), float(ys.mean())
        bb = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
        rows.append([f0 + i, round(cx, 1), round(cy, 1), bb[2] - bb[0] + 1, bb[3] - bb[1] + 1, int(m.sum())])
        # next seed: a point inside the fill near the centroid but away from features (use a fill pixel nearest centroid)
        d2 = (xs - cx) ** 2 + (ys - cy) ** 2
        j = int(np.argmin(np.abs(d2 - (0.25 * (bb[2] - bb[0])) ** 2)))
        seed = (int(xs[j]), int(ys[j]))
    p.stdout.close(); p.wait()
    with open(out + '.csv', 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['frame', 'cx', 'cy', 'w', 'h', 'area']); w.writerows(rows)
    ok = [r for r in rows if r[1] is not None]
    summ = {'video': name, 'start': f0, 'frames': len(rows), 'tracked': len(ok)}
    if len(ok) > 10:
        cy = np.array([r[2] for r in ok]); cx = np.array([r[1] for r in ok]); hw = np.median([r[3] for r in ok])
        k = 9
        trend = np.convolve(np.pad(cy, k // 2, mode='edge'), np.ones(k) / k, mode='valid')
        dy = cy - trend
        trend_x = np.convolve(np.pad(cx, k // 2, mode='edge'), np.ones(k) / k, mode='valid')
        dx = cx - trend_x
        summ['head_w_px'] = float(hw)
        summ['bob_pp_over_HW'] = round(float((np.percentile(dy, 95) - np.percentile(dy, 5)) / hw), 4)
        summ['sway_pp_over_HW'] = round(float((np.percentile(dx, 95) - np.percentile(dx, 5)) / hw), 4)
        ac = np.correlate(dy - dy.mean(), dy - dy.mean(), 'full')[len(dy) - 1:]
        ac /= ac[0] if ac[0] else 1
        lag = None
        for L in range(3, len(ac) - 1):
            if ac[L] > ac[L - 1] and ac[L] >= ac[L + 1] and ac[L] > 0.2:
                lag = L; break
        summ['bob_period_frames'] = lag
        summ['bob_autocorr_peak'] = round(float(ac[lag]), 3) if lag else None
        summ['head_w_range'] = [int(min(r[3] for r in ok)), int(max(r[3] for r in ok))]
    json.dump(summ, open(out + '.json', 'w'), indent=1)
    print(summ)

if __name__ == '__main__':
    main()
