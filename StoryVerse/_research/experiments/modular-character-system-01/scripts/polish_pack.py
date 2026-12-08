# Builds the Phase 9H final-polish review additions: before/after pairs, expression transition strip.
# usage (workspace root): python scripts/polish_pack.py
import os, shutil, subprocess
from PIL import Image, ImageDraw, ImageFont

R = "review/phase9h_final_review"
P = "sheets/polish"
OUT = f"{R}/12_polish_before_after"
os.makedirs(OUT, exist_ok=True)
try:
    FONT = ImageFont.truetype("arial.ttf", 34)
except OSError:
    FONT = ImageFont.load_default()


def pair(before, after, name, w=1600):
    a, b = Image.open(before).convert("RGB"), Image.open(after).convert("RGB")
    a = a.resize((w, int(a.height * w / a.width))); b = b.resize((w, int(b.height * w / b.width)))
    im = Image.new("RGB", (w * 2 + 30, max(a.height, b.height) + 60), (242, 238, 230))
    im.paste(a, (0, 60)); im.paste(b, (w + 30, 60))
    d = ImageDraw.Draw(im)
    d.text((20, 12), "BEFORE (previous review package)", fill=(150, 40, 40), font=FONT)
    d.text((w + 50, 12), "AFTER (final polish)", fill=(30, 110, 50), font=FONT)
    im.save(f"{OUT}/{name}.png")


pairs = [
    (f"{R}/05_faces_expressions/expressions_50.png", f"{P}/validate/expressions_60.png", "ba_expressions"),
    (f"{R}/07_view_comparisons/turn_hi_pirate_captain.png", f"{P}/validate/turn_hi_pirate_captain.png", "ba_turn_pirate_captain_earrings_eyepatch"),
    (f"{R}/07_view_comparisons/turn_fa_witch.png", f"{P}/validate/turn_fa_witch.png", "ba_turn_witch"),
    (f"{R}/07_view_comparisons/turn_K1_base.png", f"{P}/validate/turn_K1.png", "ba_turn_K1"),
]
for i in ["00a_prototypes_1-10", "00b_prototypes_11-19"] + [f"0{k}" for k in range(1, 10)]:
    after = i[:3] if i.startswith("00") else i
    pairs.append((f"{R}/01_premade_cast/before_polish/cast_{i}.png", f"{P}/cast/cast_{after}.png", f"ba_cast_{after}"))
for b, a, n in pairs:
    if os.path.exists(b) and os.path.exists(a):
        pair(b, a, n)
    else:
        print("skip", n, os.path.exists(b), os.path.exists(a))

# expression transition strip: frames from the polish turn clip around expression changes
clip = [f for f in os.listdir("stills/polish") if f.startswith("k_polish_turn") and f.endswith(".mp4")]
if clip:
    tmp = "out/strip"; os.makedirs(tmp, exist_ok=True)
    frames = list(range(42, 80, 4)) + list(range(108, 146, 4))
    tiles = []
    for f in frames:
        o = f"{tmp}/f{f:03d}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"stills/polish/{clip[0]}", "-vf", f"select=eq(n\\,{f})", "-vframes", "1", o], check=True)
        tiles.append(Image.open(o).convert("RGB"))
    tw, th = tiles[0].width // 2, tiles[0].height // 2
    cols = 10
    im = Image.new("RGB", (tw * cols, th * ((len(tiles) + cols - 1) // cols)), (0, 0, 0))
    for k, t in enumerate(tiles):
        im.paste(t.resize((tw, th)), ((k % cols) * tw, (k // cols) * th))
    im.save(f"{R}/05_faces_expressions/expression_transitions_strip.png")
print("ok")
