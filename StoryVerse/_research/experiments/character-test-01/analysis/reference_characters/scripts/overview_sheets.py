"""Make labelled 1-fps overview sheets for each reference video and our V1/V2 renders.
Used only to locate character shots (full-body, faces, walks) for detailed extraction.
Usage: python overview_sheets.py <out_dir> [fps]
"""
import os, sys, subprocess, tempfile, glob, shutil
from PIL import Image, ImageDraw

VIDEOS = {
    'REF-01': r'C:\StoryVerse\_research\references\videos\REF-01.mp4',
    'REF-02': r'C:\StoryVerse\_research\references\videos\REF-02.mp4',
    'REF-03': r'C:\StoryVerse\_research\references\videos\REF-03.mp4',
    'REF-04': r'C:\StoryVerse\_research\references\videos\REF-04.mp4',
    'REF-05': r'C:\StoryVerse\_research\references\videos\REF-05.mp4',
    'V2': r'C:\StoryVerse\jensen-short\project-v2\out\the-wrong-school-v2.mp4',
}

def main():
    out = sys.argv[1]
    fps = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
    os.makedirs(out, exist_ok=True)
    tw, th, cols = 180, 320, 12
    for name, path in VIDEOS.items():
        tmp = tempfile.mkdtemp()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vf', f'fps={fps},scale={tw}:{th}',
                        '-q:v', '4', os.path.join(tmp, '%04d.jpg')], check=True)
        files = sorted(glob.glob(os.path.join(tmp, '*.jpg')))
        rows = (len(files) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * tw, rows * th), (20, 20, 20))
        d = ImageDraw.Draw(sheet)
        for i, f in enumerate(files):
            im = Image.open(f)
            x, y = (i % cols) * tw, (i // cols) * th
            sheet.paste(im, (x, y))
            t = i / fps  # fps filter: output frame i ~ input time i/fps
            d.rectangle([x, y, x + 52, y + 16], fill=(0, 0, 0))
            d.text((x + 3, y + 2), f'{t:5.1f}s', fill=(255, 255, 0))
        sheet.save(os.path.join(out, f'overview_{name}.jpg'), quality=82)
        shutil.rmtree(tmp)
        print(name, len(files))

if __name__ == '__main__':
    main()
