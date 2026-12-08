import os, sys, textwrap
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw
from sheet import FR, font, tile
OUT = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference"
def wrap(d, text, f, width):
    words = text.split(); lines = []; cur = ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines
def name_of(fr):
    if fr[0] == "V": return f"V3 f{int(fr[4:8])} ({int(fr[4:8])/30:.1f}s)"
    return f"REF-0{fr[1]} @ {float(fr[3:8]):.1f}s"
def build(title, sections, out, tw=300, th=533, note_lines=5, cols=None, footer=None, crop=None):
    """sections: list of (header, colour, items) ; items: (frame, short label, note)"""
    pad = 8; nf = font(15); hf = font(20, True); lf = font(16, True)
    tmp = Image.new("RGB", (10, 10)); td = ImageDraw.Draw(tmp)
    nh = note_lines * 18 + 6
    maxn = max(len(s[2]) for s in sections); cols = cols or maxn
    rows_per = [(len(s[2]) + cols - 1) // cols for s in sections]
    W = pad + cols * (tw + pad)
    fl = []
    if footer:
        for para in footer: fl += wrap(td, para, font(17), W - 30) + [""]
    H = 56 + sum(34 + r * (th + 24 + nh + pad) for r in rows_per) + (len(fl) * 21 + 20 if fl else 0) + pad
    S = Image.new("RGB", (W, H), (24, 24, 28)); d = ImageDraw.Draw(S)
    d.text((pad, 10), title, fill=(255, 255, 255), font=font(28, True))
    y = 56
    for (hdr, col, items), nr in zip(sections, rows_per):
        d.text((pad, y + 4), hdr, fill=col, font=hf); y += 34
        for k, it in enumerate(items):
            fr, lab, note = it[:3]; cr = it[3] if len(it) > 3 else None
            r, c = divmod(k, cols); x = pad + c * (tw + pad); yy = y + r * (th + 24 + nh + pad)
            d.text((x + 2, yy + 2), f"{name_of(fr)}  {lab}", fill=col, font=lf)
            im = tile(os.path.join(FR, fr + ".jpg"), tw, th, None, 16, cr)
            S.paste(im, (x, yy + 24))
            for i, line in enumerate(wrap(d, note, nf, tw - 4)[:note_lines]):
                d.text((x + 2, yy + 24 + th + 4 + i * 18), line, fill=(225, 225, 225), font=nf)
        y += nr * (th + 24 + nh + pad)
    if fl:
        y += 6; d.line([(pad, y), (W - pad, y)], fill=(90, 90, 90), width=2); y += 10
        for i, line in enumerate(fl): d.text((pad + 6, y + i * 21), line, fill=(255, 235, 170), font=font(17))
    S.save(os.path.join(OUT, out), quality=88); print(out, S.size)
REFC = (120, 220, 255); V3C = (255, 170, 90)
