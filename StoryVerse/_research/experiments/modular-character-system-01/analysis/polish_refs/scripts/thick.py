import sys,numpy as np,os
from PIL import Image
from scipy import ndimage as nd
f=sys.argv[1];x0,y0,x1,y1=map(int,sys.argv[2:6]);HW=float(sys.argv[6])
a=np.asarray(Image.open(f).convert('RGB').crop((x0,y0,x1,y1))).astype(int)
ink=a.mean(2)<int(os.environ.get('INK','100'))
lab,n=nd.label(ink);dt=nd.distance_transform_edt(ink)
out=[]
for i,s in enumerate(nd.find_objects(lab)):
    m=lab[s]==i+1
    if m.sum()<30:continue
    d=dt[s][m]
    # median of skeleton-ish: use 90th pct of dt *2
    out.append((s[1].start,s[0].start,round(2*np.percentile(d,95)/HW,3),round(m.sum()/HW/HW,4)))
for o in sorted(out):print(' x%d y%d thick=%.3f area=%.4f'%o)
