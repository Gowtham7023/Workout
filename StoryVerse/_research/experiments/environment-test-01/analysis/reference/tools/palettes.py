import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, cv2
from PIL import Image, ImageDraw
from sheet import FR, font, tile
from metrics import CAP
OUT = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference"
SEL = ["R1_001.5s_ringroom","R1_021.5s_lab","R1_035.0s_clockroom","R2_006.5s_deck","R2_044.0s_galley","R2_054.0s_stormsea",
       "R3_011.5s_smallroom","R3_022.0s_openoffice","R3_054.5s_darkcorridor","R3_037.0s_exterior","R4_002.5s_throne","R4_027.5s_citygate",
       "R4_032.5s_farm","R4_036.0s_nightgarden","R4_046.5s_morning","R4_044.0s_castlenight","R5_017.5s_canyonrail","R5_032.0s_station",
       "R5_027.5s_pullman","R5_060.0s_archbridge",
       "V3_f0030_bath","V3_f0540_dorm","V3_f0340_valley","V3_f0600_field","V3_f0820_river","V3_f0920_room","V3_f1390_roomgold","V3_f1450_gate","V3_f1650_diner","V3_f1880_hall"]
def palette(path, k=6):
    im = cv2.imread(path)[:, :, ::-1]; im = cv2.resize(im, (270, 480), interpolation=cv2.INTER_AREA)
    H = im.shape[0]; keep = np.ones(H, bool); keep[int(CAP[0]*H):int(CAP[1]*H)] = False
    px = im[keep].reshape(-1, 3).astype(np.uint8)
    lab = cv2.cvtColor(px.reshape(-1, 1, 3), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5)
    _, lbl, cen = cv2.kmeans(lab, k, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    share = np.bincount(lbl.ravel(), minlength=k) / len(lbl)
    rgb = cv2.cvtColor(cen.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_LAB2RGB).reshape(-1, 3)
    order = np.argsort(-share)
    return [(tuple(int(c) for c in rgb[i]), float(share[i])) for i in order]
TW, TH, SW = 135, 240, 520; pad = 8
rows = len(SEL)
cols = 2; per = max(len([x for x in SEL if x[0]=='R']), len([x for x in SEL if x[0]=='V']))
W = cols * (TW + SW + 3 * pad) + pad; H = 60 + per * (TH // 2 + pad) + pad
S = Image.new("RGB", (W, H), (24, 24, 28)); d = ImageDraw.Draw(S)
d.text((10, 10), "Palettes per environment (k-means k=6 in CIELAB, swatch width = pixel share; caption band excluded)", fill=(255, 255, 255), font=font(24, True))
data = {}
refs = [s for s in SEL if s[0] == "R"]; v3 = [s for s in SEL if s[0] == "V"]
for ci, group in enumerate((refs, v3)):
    for ri, name in enumerate(group):
        x = pad + ci * (TW + SW + 3 * pad); y = 60 + ri * (TH // 2 + pad)
        p = os.path.join(FR, name + ".jpg")
        S.paste(tile(p, TW // 2 * 1, TH // 2), (x, y))
        pal = palette(p); data[name] = [{"hex": "#%02x%02x%02x" % c, "share": round(s, 3)} for c, s in pal]
        xx = x + TW // 2 + pad
        for c, s in pal:
            w = int(round(s * SW)); d.rectangle([xx, y + 22, xx + w, y + TH // 2 - 2], fill=c); xx += w
        d.text((x + TW // 2 + pad, y + 2), name.replace("_", " ") + "   " + " ".join(e["hex"] for e in data[name][:4]), fill=(230, 230, 230), font=font(15))
S.save(os.path.join(OUT, "sheet_palettes.jpg"), quality=90)
json.dump(data, open(os.path.join(OUT, "_palettes.json"), "w"), indent=1)
print(S.size)
