# frame strip from a clip: python scripts/strip.py clip.mp4 clipStartFrame f1,f2,... out.png [cropTop cropBottom fractions]
import sys, subprocess, os, tempfile
from PIL import Image, ImageDraw, ImageFont
clip, a0, fr, out = sys.argv[1], int(sys.argv[2]), [int(x) for x in sys.argv[3].split(",")], sys.argv[4]
ct, cb = (float(sys.argv[5]), float(sys.argv[6])) if len(sys.argv) > 6 else (0.0, 1.0)
F = ImageFont.truetype("arial.ttf", 20); tiles = []
td = tempfile.mkdtemp()
for f in fr:
    p = os.path.join(td, f"{f}.png")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", clip, "-vf", f"select=eq(n\,{f - a0})", "-vframes", "1", p], check=True)
    im = Image.open(p).convert("RGB"); w, h = im.size; tiles.append((f, im.crop((0, int(h * ct), w, int(h * cb)))))
tw, th = tiles[0][1].size; s = min(1.0, 3600 / (tw * len(tiles)))
o = Image.new("RGB", (int(tw * s) * len(tiles), int(th * s) + 28), (30, 28, 34)); d = ImageDraw.Draw(o)
for i, (f, t) in enumerate(tiles):
    o.paste(t.resize((int(tw * s), int(th * s))), (i * int(tw * s), 28)); d.text((i * int(tw * s) + 6, 4), f"f{f}", fill=(240, 240, 240), font=F)
o.save(out); print(o.size)
