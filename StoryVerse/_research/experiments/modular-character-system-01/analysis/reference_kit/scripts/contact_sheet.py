"""Build labelled contact sheets from frames_every5 (frame index + timestamp).
Usage: python contact_sheet.py <reference_kit_dir>
"""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont

root = sys.argv[1]
frames = sorted(glob.glob(os.path.join(root, 'frames_every5', 'n*.jpg')))
TW, TH = 144, 256
COLS = 10
PER = 50
try:
    font = ImageFont.truetype('arial.ttf', 14)
except Exception:
    font = ImageFont.load_default()
os.makedirs(os.path.join(root, 'sheets'), exist_ok=True)
for s in range(0, len(frames), PER):
    chunk = frames[s:s + PER]
    rows = (len(chunk) + COLS - 1) // COLS
    sheet = Image.new('RGB', (COLS * TW, rows * (TH + 20)), (240, 238, 232))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(chunk):
        n = int(os.path.basename(f)[1:4])
        im = Image.open(f).convert('RGB').resize((TW, TH), Image.BILINEAR)
        x, y = (i % COLS) * TW, (i // COLS) * (TH + 20)
        sheet.paste(im, (x, y))
        d.text((x + 3, y + TH + 2), f'n{n:03d}  {n/30:.2f}s', fill=(20, 20, 20), font=font)
    out = os.path.join(root, 'sheets', f'contact_{s//PER + 1}_n{int(os.path.basename(chunk[0])[1:4]):03d}-n{int(os.path.basename(chunk[-1])[1:4]):03d}.jpg')
    sheet.save(out, quality=88)
    print(out)
