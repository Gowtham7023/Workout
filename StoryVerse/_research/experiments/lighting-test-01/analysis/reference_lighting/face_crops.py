"""Full-resolution face crops (ref vs V1) to judge facial shading / rim light. Writes sheets/face_crops.jpg
Each crop: ffmpeg single frame at native res -> crop (normalised box) -> 360 px tall, plus a luma-only
contrast-stretched copy underneath (p1..p99 of the crop) so faint gradients on faces become visible."""
import os, subprocess, io
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
VID = r"C:\StoryVerse\_research\references\videos"
V1 = r"C:\StoryVerse\jensen-short\project\out\the-wrong-school.mp4"
BASE = r"C:\StoryVerse\_research\experiments\lighting-test-01\stills\round1\base_closeup_f450.png"
CROPS = [
    ("REF-01", 2.0, (0.31, 0.25, 0.68, 0.46)),
    ("REF-02", 10.0, (0.49, 0.19, 0.80, 0.46)),
    ("REF-03", 3.5, (0.21, 0.31, 0.64, 0.54)),
    ("REF-05", 46.0, (0.04, 0.25, 0.47, 0.46)),
    ("V1", 31.5, (0.28, 0.40, 0.91, 0.75)),
    ("V1", 12.8, (0.03, 0.49, 0.46, 0.72)),
    ("BASE", 0, (0.03, 0.27, 0.68, 0.62)),
]


def grab(src, t):
    if src == "BASE":
        return Image.open(BASE).convert("RGB")
    path = V1 if src == "V1" else os.path.join(VID, src + ".mp4")
    png = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", path, "-frames:v", "1", "-f", "image2pipe",
                          "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert("RGB")


def main():
    font = ImageFont.truetype("arialbd.ttf", 16)
    tiles = []
    for src, t, (x0, y0, x1, y1) in CROPS:
        im = grab(src, t)
        W, H = im.size
        c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
        c = c.resize((round(c.width * 360 / c.height), 360), Image.LANCZOS)
        a = np.asarray(c, np.float32) / 255
        Y = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        lo, hi = np.percentile(Y, [40, 99.5])  # stretch the upper (skin) range to reveal face gradients
        s = np.clip((Y - lo) / max(hi - lo, 1e-3), 0, 1)
        st = Image.fromarray((s * 255).astype(np.uint8)).convert("RGB")
        tile = Image.new("RGB", (c.width, 360 * 2 + 24), (20, 20, 20))
        tile.paste(c, (0, 24)); tile.paste(st, (0, 384))
        ImageDraw.Draw(tile).text((4, 3), f"{src} t={t}", font=font, fill=(255, 255, 255))
        tiles.append(tile)
    Wt = sum(t.width for t in tiles) + 6 * (len(tiles) - 1)
    out = Image.new("RGB", (Wt, tiles[0].height), (0, 0, 0))
    x = 0
    for t in tiles:
        out.paste(t, (x, 0)); x += t.width + 6
    os.makedirs(os.path.join(HERE, "sheets"), exist_ok=True)
    out.save(os.path.join(HERE, "sheets", "face_crops.jpg"), quality=90)
    print(out.size)


if __name__ == "__main__":
    main()
