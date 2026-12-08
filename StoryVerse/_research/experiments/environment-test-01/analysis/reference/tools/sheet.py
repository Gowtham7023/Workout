import os, sys
from PIL import Image, ImageDraw, ImageFont
FR = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\frames"
def font(sz, bold=False):
    for f in (["arialbd.ttf"] if bold else [])+["arial.ttf"]:
        try: return ImageFont.truetype(f, sz)
        except: pass
    return ImageFont.load_default()
def tile(path, w, h, label=None, fs=18, crop=None):
    im = Image.open(path).convert("RGB")
    if crop: im = im.crop(crop)
    im = im.resize((w, h), Image.LANCZOS)
    if label:
        d = ImageDraw.Draw(im); f = font(fs, True)
        tw = d.textlength(label, font=f)
        d.rectangle([0, 0, tw + 10, fs + 8], fill=(0, 0, 0))
        d.text((5, 3), label, fill=(255, 230, 80), font=f)
    return im
def grid(items, cols, w, h, title=None, out=None, pad=6, bg=(24,24,28), fs=18, title_fs=30, footer=None):
    rows = (len(items) + cols - 1) // cols
    th = title_fs + 20 if title else 0
    fh = 0
    if footer: fh = (title_fs//2+8) * (footer.count("\n")+1) + 12
    W = cols * (w + pad) + pad; H = th + rows * (h + pad) + pad + fh
    S = Image.new("RGB", (W, H), bg); d = ImageDraw.Draw(S)
    if title: d.text((pad + 4, 8), title, fill=(255,255,255), font=font(title_fs, True))
    for k, it in enumerate(items):
        r, c = divmod(k, cols)
        if isinstance(it, Image.Image): im = it.resize((w,h), Image.LANCZOS)
        else:
            p, lab = it[0], it[1]; crop = it[2] if len(it) > 2 else None
            im = tile(p, w, h, lab, fs, crop)
        S.paste(im, (pad + c * (w + pad), th + pad + r * (h + pad)))
    if footer: d.text((pad+4, H - fh + 4), footer, fill=(220,220,220), font=font(title_fs//2+2))
    if out: S.save(out, quality=88)
    return S
