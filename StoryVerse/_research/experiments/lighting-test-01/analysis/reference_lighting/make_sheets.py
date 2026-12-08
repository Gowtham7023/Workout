"""Labelled contact sheets: per-source overviews and REF-vs-V1 side-by-sides.
Run after lighting_metrics.py (reads ref_lighting_metrics.json for the number captions)."""
import os, json
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "sheets")
os.makedirs(OUT, exist_ok=True)
data = json.load(open(os.path.join(HERE, "ref_lighting_metrics.json")))
rows = {(r["src"], r["frame"]): r for r in data["frames"]}
try:
    FONT = ImageFont.truetype("arialbd.ttf", 15)
    SMALL = ImageFont.truetype("arial.ttf", 13)
    BIG = ImageFont.truetype("arialbd.ttf", 22)
except OSError:
    FONT = SMALL = BIG = ImageFont.load_default()

TW, TH = 270, 480


def find(src, key):
    for (s, f), r in rows.items():
        if s == src and key in f:
            return r
    raise KeyError((src, key))


def tile(r):
    im = Image.open(r["path"]).convert("RGB").resize((TW, TH), Image.BOX)
    canvas = Image.new("RGB", (TW, TH + 78), (24, 24, 24))
    canvas.paste(im, (0, 22))
    d = ImageDraw.Draw(canvas)
    d.text((4, 3), f"{r['src']} {r['frame']}"[:34], font=FONT, fill=(255, 255, 255))
    d.text((4, TH + 25), f"Y {r['mean_luma']:.2f}  p5 {r['p5']:.2f}  p95 {r['p95']:.2f}  rms {r['rms_contrast']:.2f}", font=SMALL, fill=(220, 220, 220))
    d.text((4, TH + 42), f"b* sh {r['b_sh']:+.0f} hi {r['b_hi']:+.0f}  sat {r['sat_all']:.2f}", font=SMALL, fill=(220, 220, 220))
    d.text((4, TH + 59), f"vig {r['vignette_ratio']:.2f}  fg-bg {r['fg_minus_bg_luma']:+.2f}  edge {r['shadow_edge_width_px']:.1f}px", font=SMALL, fill=(220, 220, 220))
    return canvas


def sheet(name, title, rowspecs):
    ncol = max(len(rs[1]) for rs in rowspecs)
    th = TH + 78
    W = 110 + ncol * (TW + 6)
    H = 40 + len(rowspecs) * (th + 8)
    out = Image.new("RGB", (W, H), (12, 12, 12))
    d = ImageDraw.Draw(out)
    d.text((10, 8), title, font=BIG, fill=(255, 255, 255))
    for i, (lab, items) in enumerate(rowspecs):
        y = 40 + i * (th + 8)
        d.text((8, y + th // 2 - 10), lab, font=BIG, fill=(255, 210, 120) if lab.startswith("REF") else (120, 200, 255))
        for j, (src, key) in enumerate(items):
            out.paste(tile(find(src, key)), (110 + j * (TW + 6), y))
    p = os.path.join(OUT, name)
    out.save(p, quality=88)
    print(p)


def main():
    # per-source overviews
    for src in ["REF-01", "REF-02", "REF-03", "REF-04", "REF-05", "V1", "BASE"]:
        fr = [f for (s, f) in rows if s == src]
        chunks = [fr[i:i + 6] for i in range(0, len(fr), 6)]
        sheet(f"overview_{src}.jpg", f"{src}: selected frames (720p, numbers exclude caption band)",
              [(src if k == 0 else "", [(src, f) for f in c]) for k, c in enumerate(chunks)])
    # side-by-sides
    sheet("sbs_1_day_exterior.jpg", "Day exterior: references (top) vs V1 + base still (bottom)", [
        ("REF", [("REF-02", "s1_day_deck"), ("REF-02", "s3_day_faces"), ("REF-04", "s8_city_day"), ("REF-04", "s15_day_wide"), ("REF-05", "s4_canyon_faces")]),
        ("V1", [("V1", "s8_aerial"), ("V1", "s9_day_faces"), ("V1", "s27_day_wide"), ("V1", "s17_river"), ("BASE", "wide_f345")]),
    ])
    sheet("sbs_2_interior.jpg", "Interiors: references (top) vs V1 (bottom)", [
        ("REF", [("REF-03", "s13_office_wide"), ("REF-03", "s7_sunbeam"), ("REF-04", "s6_hall_medium"), ("REF-02", "s16_galley"), ("REF-05", "s3_station_hall")]),
        ("V1", [("V1", "s1_bathroom_wide"), ("V1", "s3_bathroom_close"), ("V1", "s21_dorm_close"), ("V1", "s26_purple"), ("V1", "s28_move_a")]),
    ])
    sheet("sbs_3_golden_night.jpg", "Golden hour / night / low-key: references (top) vs V1 + base complex (bottom)", [
        ("REF", [("REF-04", "s9_sunset"), ("REF-04", "s10_golden_farm"), ("REF-04", "s17_golden_close"), ("REF-04", "s11_night_field"), ("REF-01", "s5_bar_wide")]),
        ("V1", [("V1", "s30_golden_wide"), ("V1", "s32_golden_close"), ("BASE", "complex_f1990"), ("BASE", "closeup_f450")]),
    ])
    sheet("sbs_4_closeups.jpg", "Character close-ups (face shading): references (top) vs V1 + base close-up (bottom)", [
        ("REF", [("REF-01", "s1_bulb_mcu"), ("REF-03", "s5_office_mcu"), ("REF-03", "s16_close"), ("REF-05", "s4_canyon_faces"), ("REF-04", "s17_golden_close")]),
        ("V1", [("V1", "s3_bathroom_close"), ("V1", "s21_dorm_close"), ("V1", "s9_day_faces"), ("V1", "s32_golden_close"), ("BASE", "closeup_f450")]),
    ])


if __name__ == "__main__":
    main()
