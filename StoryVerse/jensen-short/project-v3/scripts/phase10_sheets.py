# Phase 10 comparison sheets: V1/V2/V3 contact sheets, character close-ups, motion strips, reference videos vs V3.
import subprocess, os, tempfile, glob
from PIL import Image, ImageDraw, ImageFont
J = r"C:\StoryVerse\jensen-short"; R = r"C:\StoryVerse\_research\references"
V = {"V1": J + r"\project\out\the-wrong-school.mp4", "V2": J + r"\project-v2\out\the-wrong-school-v2.mp4", "V3": J + r"\project-v3\out\the-wrong-school-v3.mp4"}
D = J + r"\project-v3\review\phase10_comparison"; os.makedirs(D, exist_ok=True)
F = ImageFont.truetype("arialbd.ttf", 26); FS = ImageFont.truetype("arial.ttf", 20); T = tempfile.mkdtemp()
def grab(v, f, w=None, t=None):
    p = os.path.join(T, f"{os.path.basename(v)}_{f}.png")
    args = ["ffmpeg", "-y", "-v", "error"] + (["-ss", f"{t:.3f}"] if t is not None else []) + ["-i", v] + ([] if t is not None else ["-vf", f"select=eq(n\,{f})"]) + ["-vframes", "1", p]
    subprocess.run(args, check=True); im = Image.open(p).convert("RGB")
    return im.resize((w, int(im.height * w / im.width))) if w else im
def grid(rows, labels, colLabels, out, tw):
    th = rows[0][0].height
    o = Image.new("RGB", (80 + tw * len(rows[0]), 40 + th * len(rows)), (28, 26, 32)); d = ImageDraw.Draw(o)
    for r, (row, lab) in enumerate(zip(rows, labels)):
        d.text((10, 40 + r * th + th // 2), lab, fill=(255, 230, 140), font=F)
        for c, im in enumerate(row): o.paste(im, (80 + c * tw, 40 + r * th))
    for c, cl in enumerate(colLabels): d.text((86 + c * tw, 8), cl, fill=(235, 235, 235), font=FS)
    o.save(out); print(out, o.size)
# 1. V1 / V2 / V3 contact sheets (same story frames)
for name, frames in [("contact_v1_v2_v3_a", [100, 300, 470, 500, 540, 680, 760, 950]), ("contact_v1_v2_v3_b", [1080, 1150, 1300, 1390, 1500, 1590, 1770, 2050])]:
    grid([[grab(V[k], f, 270) for f in frames] for k in ("V1", "V2", "V3")], ["V1", "V2", "V3"], [f"frame {f}" for f in frames], os.path.join(D, name + ".png"), 270)
# 2. character close-ups: crop boxes (fractions of the frame) around a character, V2 vs V3
crops = [("Jensen", 1300, (0.15, 0.25, 0.85, 0.7)), ("Roomie", 950, (0.15, 0.3, 0.85, 0.75)), ("Headmaster", 500, (0.2, 0.42, 0.75, 0.75)),
         ("Uncle + Jensen + Brother", 300, (0.0, 0.35, 1.0, 0.85)), ("Diner teen", 1590, (0.2, 0.3, 0.8, 0.7)), ("Jensen 1993 + pals", 1700, (0.0, 0.35, 1.0, 0.7)),
         ("Jensen (push-up)", 1390, (0.0, 0.35, 1.0, 0.75)), ("Jensen (mop, ending)", 2050, (0.2, 0.4, 0.95, 0.9))]
rows2, rows3 = [], []
for lab, f, (x0, y0, x1, y1) in crops:
    for k, rows in (("V2", rows2), ("V3", rows3)):
        im = grab(V[k], f); w, h = im.size; c = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
        rows.append(c.resize((420, int(c.height * 420 / c.width))))
th = max(i.height for i in rows2 + rows3)
rows2 = [i.resize((420, th)) for i in rows2]; rows3 = [i.resize((420, th)) for i in rows3]
for half in (0, 1):
    sl = slice(half * 4, half * 4 + 4)
    grid([rows2[sl], rows3[sl]], ["V2", "V3"], [f"{c[0]} (f{c[1]})" for c in crops[sl]], os.path.join(D, f"closeups_v2_v3_{half + 1}.png"), 420)
# 3. motion strips: V2 vs V3 over consecutive frames
for name, frames, box in [("motion_walk_shot5", list(range(524, 570, 6)), (0, 0.35, 1, 0.85)), ("motion_pushup_shot10", list(range(1360, 1424, 8)), (0, 0.3, 1, 0.9)),
                          ("motion_girls_walk_shot14", list(range(1850, 1946, 12)), (0, 0.5, 1, 0.95)), ("motion_parents_arrive_shot11", list(range(1478, 1510, 4)), (0, 0.35, 1, 0.75))]:
    rows = []
    for k in ("V2", "V3"):
        row = []
        for f in frames:
            im = grab(V[k], f); w, h = im.size; c = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
            row.append(c.resize((300, int(c.height * 300 / c.width))))
        rows.append(row)
    grid(rows, ["V2", "V3"], [f"f{f}" for f in frames], os.path.join(D, name + ".png"), 300)
# 4. the five reference videos vs V3 (review evidence only)
refs = [os.path.join(R, "videos", f"REF-0{i}.mp4") for i in range(1, 6)] + [os.path.join(R, "character_system", "05_reference_video.mp4")]
row = []
for r in refs:
    if not os.path.exists(r): continue
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", r], capture_output=True, text=True).stdout or 10)
    row.append(grab(r, 0, 300, t=dur * 0.4))
v3 = [grab(V["V3"], f, 300) for f in (300, 950, 1300, 1590, 1770, 2050)]
th = max(i.height for i in row + v3)
grid([[i.resize((300, th)) for i in row], [i.resize((300, th)) for i in v3]], ["REF", "V3"], ["REF-01", "REF-02", "REF-03", "REF-04", "REF-05", "Zonked"][:len(row)], os.path.join(D, "references_vs_v3.png"), 300)
