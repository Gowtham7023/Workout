import subprocess, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from framelist import REF, V3
OUT = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference\frames"
SRC = {i: rf"C:\StoryVerse\_research\references\videos\REF-0{i}.mp4" for i in range(1,6)}
SRC[6] = r"C:\StoryVerse\_research\references\character_system\05_reference_video.mp4"
V3SRC = r"C:\StoryVerse\jensen-short\project-v3\out\the-wrong-school-v3-final.mp4"
os.makedirs(OUT, exist_ok=True)
n=0
for v, lst in REF.items():
    for t, env, lab in lst:
        fn = os.path.join(OUT, f"R{v}_{t:05.1f}s_{env}.jpg")
        if not os.path.exists(fn):
            subprocess.run(["ffmpeg","-v","error","-ss",f"{t:.3f}","-i",SRC[v],"-frames:v","1","-q:v","2",fn],check=True)
        n+=1
for f, env, lab in V3:
    fn = os.path.join(OUT, f"V3_f{f:04d}_{env}.jpg")
    if not os.path.exists(fn):
        subprocess.run(["ffmpeg","-v","error","-ss",f"{f/30+0.001:.4f}","-i",V3SRC,"-frames:v","1","-q:v","2",fn],check=True)
    n+=1
print(n)
