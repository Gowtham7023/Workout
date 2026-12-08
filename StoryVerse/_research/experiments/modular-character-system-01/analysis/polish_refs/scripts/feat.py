# measure face features: python feat.py img x0 y0 x1 y1 [whiteThr]
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
f=sys.argv[1];x0,y0,x1,y1=map(int,sys.argv[2:6]);thr=int(sys.argv[6]) if len(sys.argv)>6 else 185
a=np.asarray(Image.open(f).convert('RGB').crop((x0,y0,x1,y1))).astype(int)
lum=a.mean(2);sat=a.max(2)-a.min(2)
import os;white=(lum>thr)&(sat<int(os.environ.get("SAT","40")))
lab,n=nd.label(white);cy,cx=white.shape[0]//2,white.shape[1]//2
sub=lab[cy-15:cy+15,cx-30:cx+30].ravel();sub=sub[sub>0];head=lab==np.bincount(sub).argmax()
head=nd.binary_fill_holes(head)
# close row gaps
ys,xs=np.nonzero(head);HW=xs.max()-xs.min()+1;HH=ys.max()-ys.min()+1
interior=head.copy()
for r in range(head.shape[0]):
    c=np.nonzero(head[r])[0]
    if len(c):interior[r,c.min():c.max()+1]=True
interior=nd.binary_erosion(interior,iterations=4)
feat=interior&~white
lab2,n2=nd.label(feat)
cx0=xs.min();cy0=ys.min()
print(f"{f} HW={HW}px HH={HH}px H/W={HH/HW:.2f}")
objs=nd.find_objects(lab2)
for i,s in enumerate(objs):
    area=(lab2[s]==i+1).sum()
    if area<0.0004*HW*HW:continue
    h=s[0].stop-s[0].start;w=s[1].stop-s[1].start
    col=a[s][lab2[s]==i+1].mean(0).astype(int)
    print(f" comp x={(s[1].start-cx0)/HW:.3f} y={(s[0].start-cy0)/HW:.3f} w={w/HW:.3f} h={h/HW:.3f} area={area/HW/HW:.4f} rgb={tuple(col)}")
