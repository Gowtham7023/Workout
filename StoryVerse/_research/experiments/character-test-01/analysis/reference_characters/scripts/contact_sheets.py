"""Build comparison contact sheets (reference vs V2): faces, full bodies (normalised height with
head-unit ticks), walking sequences. Reads metrics/char_measures.json for body boxes.
Usage: python contact_sheets.py <root>
"""
import json, os, sys
from PIL import Image, ImageDraw

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
F = lambda p: os.path.join(ROOT, p)

FACES_REF = [
    ('REF-01 shock', 'frames/REF-01_f00570.png', (180, 480, 920, 1230)),
    ('REF-01 grin', 'frames/REF-01_f01140.png', (130, 380, 700, 950)),
    ('REF-01 smirk', 'frames/REF-01_f00090.png', (270, 430, 830, 1010)),
    ('REF-02 deadpan chef', 'frames/REF-02_f00390.png', (430, 380, 950, 1150)),
    ('REF-02 officer turned away', 'frames/REF-02_f00390.png', (0, 640, 520, 1420)),
    ('REF-02 laugh', 'frames/REF-02_f00690.png', (110, 880, 400, 1180)),
    ('REF-02 smug captain', 'frames/REF-02_f00735.png', (300, 430, 700, 880)),
    ('REF-03 toothy grin', 'frames/REF-03_f01620.png', (0, 500, 560, 1150)),
    ('REF-03 3/4 worried', 'frames/REF-03_f00195.png', (420, 700, 680, 960)),
    ('REF-04 stern+moustache', 'frames/REF-04_f00645.png', (220, 450, 880, 1150)),
    ('REF-04 walker (night tint)', 'frames/REF-04_f01320.png', (400, 760, 700, 1090)),
    ('REF-05 angry (purple)', 'frames/REF-05_f00540.png', (250, 600, 900, 1300)),
    ('REF-05 manic grin', 'frames/REF-05_f01650.png', (200, 200, 800, 760)),
    ('REF-05 stern bowler', 'frames/REF-05_f00480.png', (350, 560, 710, 920)),
]
FACES_V2 = [
    ('V2 grumpy', 'frames/V2_f01290.png', (380, 880, 1000, 1460)),
    ('V2 shock', 'frames/V2_f00450.png', (80, 900, 880, 1800)),
    ('V2 laugh', 'frames/V2_f01800.png', (380, 880, 1080, 1800)),
    ('V2 dizzy', 'frames/V2_f01080.png', (250, 700, 850, 1380)),
    ('V2 worried scar', 'frames/V2_f01110.png', (300, 700, 870, 1260)),
    ('V2 profile walk', 'frames/V2_f00545.png', (440, 1080, 760, 1340)),
    ('V2 grey kid scowl', 'frames/V2_f00510.png', (460, 1080, 800, 1400)),
]

def tile_row(items, h, label_h=18):
    ims = []
    for lab, p, box in items:
        im = Image.open(F(p)).convert('RGB').crop(box)
        im = im.resize((max(1, int(im.width * h / im.height)), h), Image.LANCZOS)
        ims.append((lab, im))
    W = sum(i.width for _, i in ims) + 4 * len(ims)
    out = Image.new('RGB', (W, h + label_h), (15, 15, 15)); d = ImageDraw.Draw(out); x = 0
    for lab, i in ims:
        out.paste(i, (x, label_h)); d.text((x + 3, 3), lab, fill=(255, 255, 255)); x += i.width + 4
    return out

def stack(rows, titles, out_path, pad=8):
    W = max(r.width for r in rows)
    H = sum(r.height + 24 for r in rows) + pad
    out = Image.new('RGB', (W, H), (0, 0, 0)); d = ImageDraw.Draw(out); y = 0
    for r, t in zip(rows, titles):
        d.text((6, y + 5), t, fill=(255, 220, 0)); y += 24
        out.paste(r, (0, y)); y += r.height
    out.save(out_path, quality=88)
    print(out_path, out.size)

def wrap(items, h, per_row):
    return [tile_row(items[i:i + per_row], h) for i in range(0, len(items), per_row)]

def bodies(meas, ids, h=560):
    tiles = []
    for i in ids:
        r = meas[i]
        frame = Image.open(F(r['frame'].replace('..\\', '').replace('../', ''))).convert('RGB')
        top = r['head_bbox'][3] - r['head_h'] + 1
        TH = r['total_h']; sole = top + TH - 1
        cx = (r['head_bbox'][0] + r['head_bbox'][2]) / 2
        half = 0.42 * TH
        box = (int(cx - half), int(top - 0.08 * TH), int(cx + half), int(sole + 0.05 * TH))
        im = frame.crop(box)
        s = h / im.height
        im = im.resize((int(im.width * s), h), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        y0 = (top - box[1]) * s; hh = r['head_h'] * s
        k = 0
        while y0 + k * hh <= (sole - box[1]) * s + 1:
            y = y0 + k * hh
            d.line([(0, y), (14, y)], fill=(255, 255, 0), width=2); d.text((16, y - 6), str(k), fill=(255, 255, 0)); k += 1
        ys = (sole - box[1]) * s
        d.line([(0, ys), (im.width, ys)], fill=(255, 60, 60), width=1)
        d.rectangle([0, h - 18, im.width, h], fill=(0, 0, 0))
        d.text((3, h - 16), f"{i.split('_')[0]} {r['heads_tall']} heads", fill=(255, 255, 255))
        tiles.append(im)
        frame.close()
    W = sum(t.width for t in tiles) + 4 * len(tiles)
    out = Image.new('RGB', (W, h), (0, 0, 0)); x = 0
    for t in tiles:
        out.paste(t, (x, 0)); x += t.width + 4
    return out

def main():
    os.makedirs(F('sheets'), exist_ok=True)
    rows = wrap(FACES_REF, 230, 7) + wrap(FACES_V2, 230, 8)
    stack(rows, ['REFERENCES (REF-01..05) - faces / expressions', 'REFERENCES (cont.)', 'OUR V2 - faces / expressions'],
          F('sheets/faces_ref_vs_v2.jpg'))
    meas = {r['id']: r for r in json.load(open(F('metrics/char_measures.json')))}
    ref_ids = ['R1_f00270_boy', 'R2_f00720_captain', 'R2_f00720_brownvest', 'R2_f00690_captain_bg', 'R3_f00195_boss_walk',
               'R3_f00840_worker', 'R4_f01320_walker', 'R4_f00840_bluerobe', 'R5_f00480_vestboss', 'R5_f01650_worker']
    v2_ids = ['V2_f00285_boy', 'V2_f01290_boy_dumbbell', 'V2_f00510_greykid', 'V2_f00510_greenkid_bg', 'V2_f00870_boy_walk', 'V2_f00545_profile']
    v2_ids = [i for i in v2_ids if i in meas and meas[i].get('total_h')]
    stack([bodies(meas, ref_ids), bodies(meas, v2_ids)],
          ['REFERENCES - full bodies scaled to equal height; yellow ticks = head-height units from skull top, red = sole line',
           'OUR V2 - same normalisation'], F('sheets/bodies_ref_vs_v2.jpg'))
    walks = [('seq/REF-03_walk_legs_f184-197.jpg', 'REF-03 walk f184-197 (curved bendy legs, far leg lighter, dust puff on contact, camera tracks)'),
             ('seq/REF-04_walk_f1318-1341.jpg', 'REF-04 walk toward camera f1318-1341 (robe sway, lantern swing, brow/eye redraws, head squash-stretch)'),
             ('seq/V2_sidewalk_feet_f538-553.jpg', 'V2 side walk f538-553 (straight scissor legs, one shadow blob centred under hips)'),
             ('seq/V2_bridgewalk_f862-885.jpg', 'V2 bridge walk f862-885 (straight legs and arms, rigid head, constant expression)')]
    rows = []
    for p, t in walks:
        im = Image.open(F(p)).convert('RGB')
        if im.width > 2000:
            im = im.resize((2000, int(im.height * 2000 / im.width)), Image.LANCZOS)
        rows.append(im)
    stack(rows, [t for _, t in walks], F('sheets/walks_ref_vs_v2.jpg'))

if __name__ == '__main__':
    main()
