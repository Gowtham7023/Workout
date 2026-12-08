"""Track dark blobs (feet / shoes / shadow) along a thin horizontal ground strip over consecutive frames.
Columns with >=3 dark pixels (mean RGB < 70) are clustered (gap <= 6 px, width >= 8 px).
Used for the V2 side-walk foot-slide / shadow check. Output JSON: per frame list of [x_start, x_end].
Usage: python track_feet.py VIDEO_PATH start count x0 y0 w h out.json [W H]
"""
import sys, subprocess, json
import numpy as np
vid, f0, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
x0, y0, w, h = map(int, sys.argv[4:8]); out = sys.argv[8]
pre = max(0, f0 - 90)
cmd = ['ffmpeg', '-v', 'error', '-ss', f'{pre / 30:.4f}', '-i', vid, '-vf', 'select=gte(n\\,' + f'{f0 - pre}),crop={w}:{h}:{x0}:{y0}',
       '-fps_mode', 'passthrough', '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
fr = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.uint8).reshape(-1, h, w, 3)
res = {}
for i, a in enumerate(fr):
    cols = np.nonzero((a.mean(axis=2) < 70).sum(axis=0) >= 3)[0]
    cl = []
    for c in cols:
        if cl and c - cl[-1][-1] <= 6: cl[-1].append(int(c))
        else: cl.append([int(c)])
    res[f0 + i] = [[x0 + c[0], x0 + c[-1]] for c in cl if len(c) >= 8]
    print(f0 + i, res[f0 + i])
json.dump(res, open(out, 'w'), indent=1)
