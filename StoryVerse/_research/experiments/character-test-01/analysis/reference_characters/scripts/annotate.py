"""Draw labelled measurement overlays (Pillow) on key frames, using metrics/char_measures.json plus
a few manual annotations (stride / shadow / cast-shadow / face features) read off gridded crops.
Usage: python annotate.py <root>
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
F = lambda p: os.path.join(ROOT, p)

def font(sz):
    for f in (r'C:\Windows\Fonts\arialbd.ttf', r'C:\Windows\Fonts\arial.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()

def label(d, xy, txt, fnt, col=(255, 255, 0)):
    x, y = xy
    b = d.textbbox((x, y), txt, font=fnt)
    d.rectangle([b[0] - 3, b[1] - 2, b[2] + 3, b[3] + 2], fill=(0, 0, 0))
    d.text((x, y), txt, font=fnt, fill=col)

def annotate_measured(r, out, extra=None, pad=0.35):
    im = Image.open(F(r['frame'])).convert('RGB')
    W, H = im.size
    d = ImageDraw.Draw(im)
    HW = r['head_w']; hb = r['head_bbox']
    top = hb[3] - r['head_h'] + 1
    lw = max(3, W // 360); fs = max(22, W // 40); fnt = font(fs)
    d.rectangle([hb[0], top, hb[2], hb[3]], outline=(255, 0, 255), width=lw)
    label(d, (hb[0], top - fs - 8), f"head {HW}x{r['head_h']} px (HW)", fnt, (255, 120, 255))
    if r.get('torso_bbox'):
        t = r['torso_bbox']
        d.rectangle(t, outline=(255, 150, 0), width=lw)
        label(d, (t[2] + 8, t[1]), f"torso W {r['torso_wmax_over_HW']} HW", fnt, (255, 170, 60))
        label(d, (t[2] + 8, t[1] + fs + 6), f"torso H {r['torso_h_over_HW']} HW", fnt, (255, 170, 60))
    if r.get('total_h'):
        sole = top + r['total_h'] - 1
        x = hb[2] + int(0.35 * HW)
        d.line([(x, top), (x, sole)], fill=(255, 60, 60), width=lw)
        for k in range(0, 10):
            y = top + k * r['head_h']
            if y > sole: break
            d.line([(x - 12, y), (x + 12, y)], fill=(255, 255, 0), width=lw)
        d.line([(hb[0] - int(0.4 * HW), sole), (hb[2] + int(0.5 * HW), sole)], fill=(255, 60, 60), width=lw)
        label(d, (x + 16, (top + sole) // 2), f"TH {r['total_h']} px = {r['heads_tall']} heads", fnt, (255, 90, 90))
        if r.get('leg_over_TH') is not None and r.get('torso_bottom_y'):
            xl = hb[0] - int(0.25 * HW)
            d.line([(xl, r['torso_bottom_y']), (xl, sole)], fill=(0, 255, 255), width=lw)
            label(d, (max(0, xl - 6 * fs), (r['torso_bottom_y'] + sole) // 2), f"leg {r['leg_over_TH']} TH", fnt, (0, 255, 255))
    for l in r.get('limbs', []):
        if not l['px']:
            continue
        x, y = l['pt']
        d.ellipse([x - 10, y - 10, x + 10, y + 10], outline=(0, 255, 0), width=lw)
        label(d, (x + 14, y - fs // 2), f"{l['kind']} {l['px']}px={l['over_HW']}HW", font(int(fs * 0.8)), (120, 255, 120))
    if r.get('outline_px'):
        label(d, (hb[0], hb[3] + 6), f"outline ~{r['outline_px']:.0f}px = {r['outline_over_HW']} HW", font(int(fs * 0.8)), (200, 200, 255))
    for (a, b, txt, col) in (extra or []):
        if b is None:
            label(d, a, txt, fnt, col)
        else:
            d.line([a, b], fill=col, width=lw)
            label(d, (b[0] + 8, b[1] - fs), txt, fnt, col)
    # crop around the character
    x0 = hb[0] - pad * 2.2 * HW; x1 = hb[2] + pad * 6 * HW
    y0 = top - 0.5 * HW
    y1 = (top + r['total_h'] + 0.3 * HW) if r.get('total_h') else (r.get('torso_bbox') or hb)[3] + 0.6 * HW
    box = tuple(int(v) for v in (max(0, x0), max(0, y0), min(W, x1), min(H, y1)))
    im = im.crop(box)
    if im.height > 1400:
        im = im.resize((int(im.width * 1400 / im.height), 1400), Image.LANCZOS)
    im.save(out, quality=90)
    print(out, im.size)

def manual(frame, box, items, out, maxh=1400):
    im = Image.open(F(frame)).convert('RGB')
    W = im.size[0]
    d = ImageDraw.Draw(im)
    lw = max(3, W // 360); fs = max(22, W // 40); fnt = font(fs)
    for it in items:
        kind = it[0]
        if kind == 'line':
            _, a, b, txt, col = it
            d.line([a, b], fill=col, width=lw)
            if txt: label(d, (b[0] + 8, b[1] - fs), txt, fnt, col)
        elif kind == 'box':
            _, bb, txt, col = it
            d.rectangle(bb, outline=col, width=lw)
            if txt: label(d, (bb[0], bb[3] + 6), txt, fnt, col)
        elif kind == 'ell':
            _, bb, txt, col = it
            d.ellipse(bb, outline=col, width=lw)
            if txt: label(d, (bb[0], bb[3] + 6), txt, fnt, col)
        elif kind == 'text':
            _, xy, txt, col = it
            label(d, xy, txt, fnt, col)
    im = im.crop(box)
    if im.height > maxh:
        im = im.resize((int(im.width * maxh / im.height), maxh), Image.LANCZOS)
    im.save(out, quality=90)
    print(out, im.size)

def main():
    os.makedirs(F('annotated'), exist_ok=True)
    meas = {r['id']: r for r in json.load(open(F('metrics/char_measures.json')))}
    for k in ['R2_f00720_captain', 'R3_f00840_worker', 'R5_f00480_vestboss', 'R4_f01320_walker',
              'R1_f00270_boy', 'V2_f00285_boy', 'V2_f01290_boy_dumbbell']:
        r = dict(meas[k]); r['frame'] = r['frame'].replace('..\\', '').replace('../', '')
        extra = []
        if k == 'R2_f00720_captain':
            extra = [((330, 800), (285, 880), 'elbow bend (akimbo)', (255, 200, 0)),
                     ((377, 1248), (430, 1300), 'L-shaped shoe, toes out', (255, 200, 0))]
        if k == 'R5_f00480_vestboss':
            extra = [((520, 640), (760, 600), 'bowler hat 1.0+ HW wide', (255, 200, 0)),
                     ((600, 1000), (760, 1060), 'buttons + watch chain + pocket trims', (255, 200, 0))]
        if k == 'V2_f01290_boy_dumbbell':
            extra = [((585, 1184), (980, 1120), 'half-lid eye 0.22 HW wide x 0.07 HW', (255, 200, 0)),
                     ((700, 1295), (980, 1300), 'frown 0.14 HW', (255, 200, 0))]
        annotate_measured(r, F(f'annotated/{k}.jpg'), extra)
    Y = (255, 220, 0); C = (0, 255, 255); R = (255, 70, 70); G = (120, 255, 120)
    manual('frames/V2_f00545.png', (250, 1050, 1300, 1800), [
        ('line', (420, 1730), (610, 1730), 'stride 190 px = 0.86 leg length', Y),
        ('line', (525, 1499), (525, 1720), 'leg 221 px (hip->sole)', C),
        ('ell', (465, 1712, 590, 1750), 'single shadow blob centred under hips', R),
        ('box', (585, 1705, 640, 1730), '', G),
        ('text', (640, 1660), 'front foot: no contact shadow', G),
        ('text', (270, 1070), 'V2 side walk f545: straight legs, rigid head', (255, 255, 255)),
    ], F('annotated/V2_f00545_walk_stride_shadow.jpg'))
    manual('frames/REF-02_f00690.png', (0, 650, 1080, 1920), [
        ('box', (480, 1330, 760, 1600), 'cast shadows of legs/bodies on deck', R),
        ('box', (150, 1500, 330, 1620), 'shadow follows each leg', R),
        ('line', (240, 1450), (120, 1420), 'leg 14px = 0.068 HW', G),
        ('line', (320, 1210), (330, 1150), 'elbow bend holding mug', Y),
        ('text', (20, 680), 'REF-02 f690: props in hand, 3/4 heads, projected cast shadows', (255, 255, 255)),
    ], F('annotated/REF-02_f00690_cast_shadows.jpg'))
    manual('frames/REF-05_f01650.png', (200, 180, 820, 1330), [
        ('box', (380, 403, 495, 521), 'eye 0.25 HW', Y),
        ('box', (418, 539, 581, 604), 'grin 0.35 HW, teeth grid', C),
        ('line', (390, 1100), (330, 1230), 'knee bend = smooth curve', G),
        ('box', (344, 714, 594, 1104), 'torso 0.53 HW wide: head wider than body', (255, 150, 0)),
    ], F('annotated/REF-05_f01650_face_body.jpg'))
    manual('frames/V2_f00450.png', (60, 880, 900, 1900), [
        ('box', (350, 1080, 536, 1258), 'ring eye ~0.30 HW', Y),
        ('box', (480, 1260, 658, 1467), 'O mouth ~0.29 x 0.33 HW', C),
        ('text', (80, 900), 'V2 f450 shock: flat hair mass, no highlight', (255, 255, 255)),
    ], F('annotated/V2_f00450_face.jpg'))

if __name__ == '__main__':
    main()
