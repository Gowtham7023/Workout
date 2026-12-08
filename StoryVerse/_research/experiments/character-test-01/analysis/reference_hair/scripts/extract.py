"""Extract exact frames from the reference videos (read-only) as high-quality JPGs.
Usage: python extract.py REF-03:16.0,16.5 REF-01:3 ...  -> frames/REF-03_t16.00.jpg
Also: --browse <name> builds a thumbnail browse sheet of all the frames just extracted.
"""
import subprocess, sys, os
from PIL import Image, ImageDraw

VID = r"C:\StoryVerse\_research\references\videos"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frames")

def grab(ref, t):
    p = os.path.join(OUT, f"{ref}_t{t:05.2f}.jpg")
    if not os.path.exists(p):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i",
                        os.path.join(VID, ref + ".mp4"), "-frames:v", "1", "-q:v", "2", p], check=True)
    return p

def main():
    args = sys.argv[1:]
    browse = None
    if "--browse" in args:
        i = args.index("--browse"); browse = args[i + 1]; del args[i:i + 2]
    paths = []
    for a in args:
        ref, ts = a.split(":")
        for t in ts.split(","):
            paths.append(grab(ref, float(t)))
    if browse:
        tw, th = 270, 480
        cols = 8
        rows = (len(paths) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * tw, rows * th), (20, 20, 20))
        d = ImageDraw.Draw(sheet)
        for k, p in enumerate(paths):
            im = Image.open(p).convert("RGB").resize((tw, th))
            x, y = (k % cols) * tw, (k // cols) * th
            sheet.paste(im, (x, y))
            d.rectangle([x, y, x + 150, y + 16], fill=(0, 0, 0))
            d.text((x + 3, y + 2), os.path.basename(p)[:-4], fill=(255, 255, 0))
        sheet.save(os.path.join(os.path.dirname(OUT), "_browse", browse + ".jpg"), quality=85)
    print("\n".join(paths))

if __name__ == "__main__":
    main()
