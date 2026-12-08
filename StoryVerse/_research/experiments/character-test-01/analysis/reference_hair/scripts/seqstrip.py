"""Consecutive-frame strip of one head region (native 30 fps) to see whether hair deforms or stays rigid.
Usage: seqstrip.py VIDEO start_sec n_frames step x0,y0,x1,y1 out_name"""
import sys, os, subprocess
from PIL import Image, ImageDraw
import numpy as np
VID = r"C:\StoryVerse\_research\references\videos"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ref, t0, n, step, box, name = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6]
x0, y0, x1, y1 = map(int, box.split(","))
w, h = x1 - x0, y1 - y0
cmd = ["ffmpeg", "-v", "error", "-ss", f"{t0:.3f}", "-i", os.path.join(VID, ref + ".mp4"), "-frames:v", str(n * step),
       "-vf", f"crop={w}:{h}:{x0}:{y0}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
raw = subprocess.run(cmd, capture_output=True, check=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)[::step]
th = 360; tw = int(w * th / h); cols = min(len(frames), 8); rows = (len(frames) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * th), (20, 20, 20)); d = ImageDraw.Draw(sheet)
for k, f in enumerate(frames):
    im = Image.fromarray(f).resize((tw, th)); x, y = (k % cols) * tw, (k // cols) * th
    sheet.paste(im, (x, y)); fr = int(round(t0 * 30)) + k * step
    d.rectangle([x, y, x + 70, y + 14], fill=(0, 0, 0)); d.text((x + 2, y + 1), f"f{fr}", fill=(255, 255, 0))
sheet.save(os.path.join(ROOT, "seq", f"{name}.jpg"), quality=85)
print(len(frames))
