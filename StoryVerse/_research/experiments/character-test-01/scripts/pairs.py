"""Before/after grids: for each frame, variant A above variant B (or side by side), labelled.
usage: python -I scripts/pairs.py <dir> <out.png> <tagA> <tagB> [tagC ...] [--w 300]
Finds <dir>/<tag>_fNNN.png for every frame present for the first tag."""
import glob, os, re, sys
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]
W = 300
if "--w" in args: i = args.index("--w"); W = int(args[i + 1]); del args[i:i + 2]
d, out, tags = args[0], args[1], args[2:]
frames = sorted({re.search(r"_f(\d+)\.png$", p).group(1) for p in glob.glob(os.path.join(d, f"{tags[0]}_f*.png"))})
H = int(W * 16 / 9)
try: font = ImageFont.truetype("arial.ttf", 16)
except OSError: font = ImageFont.load_default()
G = Image.new("RGB", (len(frames) * (W + 4), len(tags) * (H + 22)), (20, 20, 20)); dr = ImageDraw.Draw(G)
for c, fr in enumerate(frames):
    for r, tg in enumerate(tags):
        p = os.path.join(d, f"{tg}_f{fr}.png")
        if not os.path.exists(p): continue
        G.paste(Image.open(p).convert("RGB").resize((W, H), Image.LANCZOS), (c * (W + 4), r * (H + 22) + 22))
        dr.text((c * (W + 4) + 4, r * (H + 22) + 3), f"{tg}  f{int(fr)}", fill=(235, 235, 235), font=font)
G.save(out); print(out, G.size)
