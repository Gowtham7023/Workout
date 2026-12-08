# V2 | V3 pairs for the same story frames -> contact sheets (review only)
import sys, os
from PIL import Image, ImageDraw, ImageFont
frames = [int(x) for x in sys.argv[1].split(",")]; out = sys.argv[2]; v3dir = sys.argv[3] if len(sys.argv) > 3 else "review/stills"
F = ImageFont.truetype("arial.ttf", 22)
tw, th = 300, 533
cols = len(frames)
o = Image.new("RGB", (tw * cols, th * 2 + 40), (30, 28, 34)); d = ImageDraw.Draw(o)
for i, f in enumerate(frames):
    a = Image.open(f"review/v2_frames/v2_f{f:04d}.png").convert("RGB").resize((tw, th))
    b = Image.open(os.path.join(v3dir, f"v3_f{f:03d}.png" if f < 1000 else f"v3_f{f}.png")).convert("RGB").resize((tw, th))
    o.paste(a, (i * tw, 40)); o.paste(b, (i * tw, 40 + th))
    d.text((i * tw + 8, 8), f"frame {f}", fill=(240, 240, 240), font=F)
d.text((4, 44), "V2", fill=(255, 220, 120), font=F); d.text((4, 44 + th), "V3", fill=(140, 255, 160), font=F)
o.save(out); print(o.size)
