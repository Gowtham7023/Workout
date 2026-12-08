"""Hand-picked cast-shadow edge profiles (10-90 % penumbra width, shadow density, shadow colour ratio).
REF-02 t=22.0 deck (native 1080x1920, crop x540..1080, y1300..1840) vs V1 base_wide_f345 (720x1280).
Writes shadow_profiles.json. Coordinates were chosen by eye on clean wood/grass/path areas away from ink lines."""
import os, io, json, subprocess
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WL = np.array([0.2126, 0.7152, 0.0722], np.float32)


def width1090(p):
    lo, hi = np.percentile(p, 5), np.percentile(p, 95)
    d = hi - lo
    rising = p[-1] > p[0]
    a = np.argmax(p > lo + 0.1 * d) if rising else np.argmax(p < hi - 0.1 * d)
    b = np.argmax(p > lo + 0.9 * d) if rising else np.argmax(p < lo + 0.1 * d)
    return int(abs(b - a))


def main():
    out = {}
    png = subprocess.run(["ffmpeg", "-v", "error", "-ss", "22", "-i", r"C:\StoryVerse\_research\references\videos\REF-02.mp4",
                          "-frames:v", "1", "-vf", "crop=540:540:540:1300", "-f", "image2pipe", "-vcodec", "png", "-"],
                         capture_output=True, check=True).stdout
    a = np.asarray(Image.open(io.BytesIO(png)).convert("RGB"), np.float32) / 255
    Y = a @ WL
    prof = []
    for r, x0, x1 in ((458, 60, 102), (418, 90, 112), (378, 150, 186)):
        p = Y[r - 4:r + 1, x0:x1].mean(0)  # 5-row average, horizontal cut across diagonal shadow edges
        prof.append({"row": r, "x0": x0, "x1": x1, "width_10_90_px_horizontal_at_1080w": width1090(p)})
    lit = a[440:470, 150:200].reshape(-1, 3).mean(0); sh = a[440:470, 10:50].reshape(-1, 3).mean(0)
    out["REF-02_t22_deck"] = {"profiles": prof, "lit_rgb": lit.round(3).tolist(), "shadow_rgb": sh.round(3).tolist(),
                              "shadow_over_lit_rgb": (sh / lit).round(3).tolist(),
                              "note": "edges run ~30-45 deg to the cut, so perpendicular width ~0.5-0.7x horizontal; frame height 1920"}
    b = np.asarray(Image.open(r"C:\StoryVerse\_research\experiments\lighting-test-01\stills\round1\base_wide_f345.png").convert("RGB"), np.float32) / 255
    Yb = b @ WL
    cols = []
    for x, y0, y1 in ((100, 715, 745), (130, 715, 745), (520, 1025, 1050), (560, 1020, 1045)):
        cols.append({"x": x, "y0": y0, "y1": y1, "width_10_90_px_vertical_at_1280h": width1090(Yb[y0:y1, x])})
    m = lambda y0, y1, x0, x1: b[y0:y1, x0:x1].reshape(-1, 3).mean(0)
    hl, hs = m(695, 720, 100, 160), m(740, 770, 100, 160)
    tl, ts = m(1000, 1030, 520, 570), m(1050, 1075, 520, 570)
    out["BASE_wide_f345"] = {"profiles": cols,
                             "house_on_grass_shadow_over_lit_rgb": (hs / hl).round(3).tolist(),
                             "tree_on_path_shadow_over_lit_rgb": (ts / tl).round(3).tolist()}
    c = np.asarray(Image.open(r"C:\StoryVerse\_research\experiments\lighting-test-01\stills\round1\base_complex_f1990.png").convert("RGB"), np.float32) / 255
    f, s = c[700:900, 85:125].reshape(-1, 3).mean(0), c[700:900, 58:70].reshape(-1, 3).mean(0)
    out["BASE_complex_f1990"] = {"pilaster_side_over_front_rgb": (s / f).round(3).tolist()}
    json.dump(out, open(os.path.join(HERE, "shadow_profiles.json"), "w"), indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
