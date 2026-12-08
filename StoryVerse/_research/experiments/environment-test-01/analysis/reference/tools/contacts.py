import os, sys, glob
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw
from sheet import FR, font, tile
from framelist import REF, V3
OUT = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference"
ENV_NOTE = {
 1: "REF-01 (39 s): ring-floor stage room with bare bulb | workshop/laboratory | sleep-depth diagram | corkboard insert | elevator/clock room",
 2: "REF-02 (65 s): ship deck by day | hull + open sea + islands | pirate ship | storm sea + rain | stern deck at dusk | night boarding | galley interior | soup close-up",
 3: "REF-03 (61 s): dark office w/ button | boss office | open-plan office | corridor door | small block-wall room | night building exterior | dark corridor",
 4: "REF-04 (65 s): palace hall + throne | balcony over parade/city/mountains | banquet | city gate + market | sunset hill | farm garden | night garden | prison window | wall walk | castle by night | morning valley | rubble | jar mechanism | landscape | cross-section",
 5: "REF-05 (65 s): canyon railway | chasm + bridge build | desert plain | station hall + facade | bridge deck | Pullman car | car exterior | rail close-ups | steel arch bridge at sunset",
}
def labels_for(v):
    if v == "V3":
        return [(os.path.join(FR, f"V3_f{f:04d}_{env}.jpg"), f"f{f} {env}", lab) for f, env, lab in V3]
    out = []
    for t, env, lab in REF[v]:
        p = os.path.join(FR, f"R{v}_{t:05.1f}s_{env}.jpg")
        if not os.path.exists(p):
            p = sorted(glob.glob(os.path.join(FR, f"R{v}_{t:05.1f}s_*.jpg")))[0]; env = p.split("_")[-1][:-4]
        out.append((p, f"{t:.1f}s {env}", lab))
    if v == 4: out.insert(9, (os.path.join(FR, "R4_023.2s_banquet.jpg"), "23.2s banquet", "banquet table"))
    return out
def contact(v, cols, tw, th, title, note, outname):
    items = labels_for(v)
    rows = (len(items) + cols - 1) // cols; pad = 6; lab = 26
    W = cols * (tw + pad) + pad; H = 50 + 46 + rows * (th + lab + pad) + pad
    S = Image.new("RGB", (W, H), (24, 24, 28)); d = ImageDraw.Draw(S)
    d.text((10, 8), title, fill=(255, 255, 255), font=font(30, True))
    d.text((10, 50), note, fill=(200, 200, 200), font=font(15))
    y0 = 96
    for k, (p, l1, l2) in enumerate(items):
        r, c = divmod(k, cols); x = pad + c * (tw + pad); y = y0 + r * (th + lab + pad)
        S.paste(tile(p, tw, th, l1, 16), (x, y + lab))
        d.text((x + 2, y + 4), l2[:34], fill=(255, 210, 120), font=font(15))
    S.save(os.path.join(OUT, outname), quality=88); print(outname, S.size)
for v in range(1, 6):
    contact(v, 7, 250, 444, f"REF-0{v} contact sheet: every distinct environment (frames used in the analysis)", ENV_NOTE[v], f"contact_REF-0{v}.jpg")
contact("V3", 9, 220, 391, "V3 final (the-wrong-school-v3-final.mp4) contact sheet: every environment, frame numbers at 30 fps",
        "bathroom 0-190 & 632-717 | sky 190-283 | campus dorm/porch/valley/field 283-632 | river + rope bridge 717-899 | bedroom 899-1437 (golden 1355+) | gate/road 1437-1532 | diner 1532-1838 | Huang Hall golden 1838-2085", "contact_V3.jpg")
