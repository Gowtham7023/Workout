# Terrain agent: P1 ground metrics (analysis/reference/tools/metrics.py stats) on the GROUND part of render frames.
# usage: python review/terrain/measure.py <y0 fraction> <png> ...   (frames rendered at 540 px width = the refs' 540x960 scale)
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "analysis", "reference", "tools"))
import numpy as np, cv2
from metrics import stats

y0 = float(sys.argv[1])
print("frame                              hf    colours  sat   val")
for p in sys.argv[2:]:
    im = cv2.imread(p, cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32) / 255.0
    if im.shape[1] != 540:
        s = 540 / im.shape[1]; im = cv2.resize(im, (540, round(im.shape[0] * s)), interpolation=cv2.INTER_AREA)
    g = im[int(y0 * im.shape[0]):]
    r = stats(g)
    print(f"{os.path.basename(p):34s} {r['hf']:5.2f} {r['colours']:6d}   {r['sat_mean']:.2f}  {r['val_mean']:.2f}")
