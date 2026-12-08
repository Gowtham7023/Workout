import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw
from sheet import FR, font
from matcrops import MAT
T = 260; pad = 6; lab = 30
def crop(fr, cx, cy, s):
    im = Image.open(os.path.join(FR, fr + ".jpg")).convert("RGB"); W, H = im.size
    half = s * W / 2; x0 = max(0, min(W - 2*half, cx*W - half)); y0 = max(0, min(H - 2*half, cy*H - half))
    return im.crop((int(x0), int(y0), int(x0 + 2*half), int(y0 + 2*half))).resize((T, T), Image.LANCZOS)
def build(rows, out, title):
    ncol = 1 + 4 + 3
    Wt = 170 + 7 * (T + pad) + 30 + pad; Ht = 60 + len(rows) * (T + lab + pad) + 10
    S = Image.new("RGB", (Wt, Ht), (24, 24, 28)); d = ImageDraw.Draw(S)
    d.text((10, 10), title, fill=(255, 255, 255), font=font(30, True))
    d.text((180, 46), "REFERENCE crops (REF-0N @ time)", fill=(120, 220, 255), font=font(18, True))
    d.text((180 + 4*(T+pad) + 30, 46), "V3 crops (frame number)", fill=(255, 170, 90), font=font(18, True))
    y = 70
    for name, refs, v3s in rows:
        d.text((10, y + T//2 - 10), name, fill=(255, 230, 80), font=font(18, True))
        x = 170
        for i, it in enumerate(refs + v3s):
            if i == len(refs): x += 30
            c = crop(*it); S.paste(c, (x, y + lab))
            fr = it[0]; t = (f"REF-0{fr[1]} {fr[3:9].lstrip('0')}" if fr[0] == "R" else f"V3 f{fr[4:8]}") + " " + fr.split("_")[-1]
            d.text((x + 2, y + 6), t, fill=(200, 200, 200), font=font(16))
            x += T + pad
        y += T + lab + pad
    S.save(out, quality=90); print(S.size)
if __name__ == "__main__":
    out = sys.argv[1]
    build(MAT[:5], out.replace(".jpg", "_A.jpg"), "Material crops A: wood, stone/brick, plaster, metal, glass (same crop width as fraction of frame)")
    build(MAT[5:], out.replace(".jpg", "_B.jpg"), "Material crops B: fabric, foliage, grass, water, soil/road")
