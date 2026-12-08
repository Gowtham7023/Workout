"""Extract N consecutive native-rate frames (30 fps) from a video, crop, and tile them with frame
numbers and a pixel ruler (labels in FULL-RES coordinates) so foot plants / sliding / bends can be read.
Also writes per-frame mean-abs-difference of the crop (motion energy) so holds and cuts are visible.
Usage: python motion_strip.py NAME start_frame count x0 y0 x1 y1 scale cols out.jpg [step]
"""
import sys, os, subprocess, json
import numpy as np
from PIL import Image, ImageDraw

VID = {
    'REF-01': r'C:\StoryVerse\_research\references\videos\REF-01.mp4',
    'REF-02': r'C:\StoryVerse\_research\references\videos\REF-02.mp4',
    'REF-03': r'C:\StoryVerse\_research\references\videos\REF-03.mp4',
    'REF-04': r'C:\StoryVerse\_research\references\videos\REF-04.mp4',
    'REF-05': r'C:\StoryVerse\_research\references\videos\REF-05.mp4',
    'V2': r'C:\StoryVerse\jensen-short\project-v2\out\the-wrong-school-v2.mp4',
    'V1': r'C:\StoryVerse\jensen-short\project\out\the-wrong-school.mp4',
}

def main():
    name, f0, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    x0, y0, x1, y1 = map(int, sys.argv[4:8])
    sc, cols, out = float(sys.argv[8]), int(sys.argv[9]), sys.argv[10]
    step = int(sys.argv[11]) if len(sys.argv) > 11 else 1
    W, H = x1 - x0, y1 - y0
    tw, th = int(W * sc), int(H * sc)
    pre = max(0, f0 - 90)
    # raw RGB pipe of the cropped frames: memory = n * crop size only
    cmd = ['ffmpeg', '-v', 'error', '-ss', f'{pre / 30:.4f}', '-i', VID[name],
           '-vf', f'select=gte(n\\,{f0 - pre})*lt(n\\,{f0 - pre + n * step})*not(mod(n-{f0 - pre}\\,{step})),crop={W}:{H}:{x0}:{y0}',
           '-fps_mode', 'passthrough', '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
    rows = (len(fr) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * (tw + 3), rows * (th + 3)), (0, 0, 0))
    d = ImageDraw.Draw(sheet)
    energy = []
    prev = None
    for i, a in enumerate(fr):
        g = a.mean(axis=2)
        if prev is not None:
            energy.append(round(float(np.abs(g - prev).mean()), 2))
        prev = g
        im = Image.fromarray(a).resize((tw, th), Image.BILINEAR)
        dd = ImageDraw.Draw(im)
        for yy in range((y0 // 50 + 1) * 50, y1, 50):
            col = (0, 255, 255) if yy % 100 == 0 else (0, 110, 110)
            dd.line([(0, (yy - y0) * sc), (8 if yy % 100 else 16, (yy - y0) * sc)], fill=col)
            if yy % 100 == 0:
                dd.text((18, (yy - y0) * sc - 5), str(yy), fill=(0, 255, 255))
        for xx in range((x0 // 50 + 1) * 50, x1, 50):
            col = (255, 0, 255) if xx % 100 == 0 else (110, 0, 110)
            dd.line([((xx - x0) * sc, th - 1), ((xx - x0) * sc, th - (16 if xx % 100 == 0 else 8))], fill=col)
            if xx % 100 == 0:
                dd.text(((xx - x0) * sc - 8, th - 28), str(xx), fill=(255, 0, 255))
        fi = f0 + i * step
        dd.rectangle([0, 0, 70, 13], fill=(0, 0, 0)); dd.text((2, 1), f'f{fi} {fi / 30:.2f}s', fill=(255, 255, 0))
        sheet.paste(im, ((i % cols) * (tw + 3), (i // cols) * (th + 3)))
    sheet.save(out, quality=86)
    meta = {'video': name, 'start_frame': f0, 'count': int(len(fr)), 'step': step, 'crop': [x0, y0, x1, y1],
            'scale': sc, 'mean_abs_diff_per_frame': energy}
    json.dump(meta, open(out.rsplit('.', 1)[0] + '.json', 'w'), indent=1)
    print(out, len(fr), 'energy', energy)

if __name__ == '__main__':
    main()
