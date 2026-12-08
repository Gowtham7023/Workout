"""Extract single full-resolution frames (by frame index at 30 fps) and write a gridded
preview (downscaled, grid labelled in FULL-RES pixel units) for landmark reading.
Usage: python extract_frames.py <out_frames_dir> <out_grid_dir> NAME:SECONDS [NAME:SECONDS ...]
NAME in REF-01..REF-05, V2, V1. Frame index = round(seconds*30).
"""
import os, sys, subprocess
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

def extract(name, sec, out_dir):
    fi = int(round(sec * 30))
    out = os.path.join(out_dir, f'{name}_f{fi:05d}.png')
    if not os.path.exists(out):
        # select by frame number for exactness (decode from preceding keyframe via -ss coarse seek)
        pre = max(0.0, sec - 3.0)
        rel = fi - int(round(pre * 30))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{pre:.3f}', '-i', VID[name],
                        '-vf', f'select=eq(n\\,{rel})', '-frames:v', '1', out], check=True)
    return out, fi

def grid(png, out_dir, step=None):
    im = Image.open(png).convert('RGB')
    W, H = im.size
    step = step or (100 if W <= 1080 else 128)
    s = 720 / H
    sm = im.resize((int(W * s), 720), Image.LANCZOS)
    d = ImageDraw.Draw(sm)
    for x in range(0, W, step):
        d.line([(x * s, 0), (x * s, 720)], fill=(255, 0, 255), width=1)
        d.text((x * s + 2, 2), str(x), fill=(255, 255, 0))
    for y in range(0, H, step):
        d.line([(0, y * s), (sm.width, y * s)], fill=(0, 255, 255), width=1)
        d.text((2, y * s + 2), str(y), fill=(255, 255, 0))
    out = os.path.join(out_dir, os.path.basename(png).replace('.png', '_grid.jpg'))
    sm.save(out, quality=85)
    return out

if __name__ == '__main__':
    fdir, gdir = sys.argv[1], sys.argv[2]
    os.makedirs(fdir, exist_ok=True); os.makedirs(gdir, exist_ok=True)
    for arg in sys.argv[3:]:
        n, t = arg.split(':')
        p, fi = extract(n, float(t), fdir)
        print(p, grid(p, gdir))
