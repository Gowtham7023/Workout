import subprocess,sys,numpy as np,glob,os
from PIL import Image
S=sys.argv[1]
for f in sorted(glob.glob(f'{S}/r/R*_*.png')):
    b=os.path.basename(f)[:-4];r=int(b[1]);i=int(b.split('_')[1])
    ref=np.asarray(Image.open(f'C:/StoryVerse/_research/references/analysis/REF-0{r}/frames/{i:05d}.jpg').convert('L').resize((135,240))).astype(float)
    t0=max(0,(i-1)/4-1.0)
    raw=subprocess.run(['ffmpeg','-v','error','-ss',str(t0),'-i',f'C:/StoryVerse/_research/references/videos/REF-0{r}.mp4','-t','2.0','-vf','scale=135:240,format=gray','-f','rawvideo','-'],capture_output=True).stdout
    fr=np.frombuffer(raw,np.uint8).reshape(-1,240,135).astype(float)
    d=[abs(x-ref).mean() for x in fr];k=int(np.argmin(d))
    # exact frame time: use select by frame count from t0
    subprocess.run(['ffmpeg','-v','error','-ss',str(t0),'-i',f'C:/StoryVerse/_research/references/videos/REF-0{r}.mp4','-vf',f'select=eq(n\,{k})','-frames:v','1','-y',f],check=True)
    print(b,k,round(d[k],1),round(d[min(len(d)-1,int(((i-1)/4-t0)*30))],1))
