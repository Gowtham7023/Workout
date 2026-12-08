import os,sys
from PIL import Image,ImageDraw,ImageFont
S=sys.argv[1];OUT=sys.argv[2]
Z=lambda n:f'{S}/z/n{n}.png'; R=lambda r,i:f'{S}/r/R{r}_{i:03d}.png'
C=[
('laugh_open','Zonked n620 captain',Z(620),(580,600,960,960)),
('laugh_open','REF-02 f095',R(2,95),(0,800,380,1240)),
('laugh_open','REF-03 f063',R(3,63),(250,320,830,940)),
('laugh_open','REF-03 f127',R(3,127),(180,760,940,1920)),
('toothy_grin','Zonked n136',Z(136),(300,540,800,980)),
('toothy_grin','REF-01 f147',R(1,147),(10,440,640,1220)),
('toothy_grin','REF-05 f221',R(5,221),(236,260,770,980)),
('rage_yell','Zonked n137',Z(137),(300,520,820,980)),
('rage_yell','REF-02 f059',R(2,59),(30,900,490,1350)),
('rage_steam','REF-05 f071',R(5,71),(240,560,1040,1200)),
('gritted_teeth','REF-05 f083',R(5,83),(760,660,1080,1210)),
('gritted_teeth','REF-03 f235',R(3,235),(480,680,960,1220)),
('scream_O','Zonked n143',Z(143),(300,480,800,1000)),
('scream_O','Zonked n400 cell r1c2',Z(400),(280,370,530,560)),
('shock_rings','REF-01 f077',R(1,77),(200,500,920,1220)),
('shock_rings','REF-04 f021',R(4,21),(260,700,880,1400)),
('shock_rings','REF-03 f007',R(3,7),(320,600,780,980)),
('worried_sweat','REF-01 f141',R(1,141),(190,760,540,1150)),
('worried_sweat','REF-02 f055',R(2,55),(0,760,400,1240)),
('worried_sweat','REF-05 f123',R(5,123),(330,740,880,1260)),
('sad_frown','REF-04 f177',R(4,177),(380,780,720,1220)),
('sad_frown','REF-04 f087',R(4,87),(240,240,900,1080)),
('laugh_cry','REF-04 f027',R(4,27),(40,620,900,1180)),
('laugh_cry','Zonked n400 cell r4c1',Z(400),(15,1085,265,1315)),
('closed_smug','Zonked n148',Z(148),(300,540,800,980)),
('closed_smug','REF-01 f015',R(1,15),(240,440,840,1200)),
('squint_suspicious','REF-02 f107',R(2,107),(220,860,840,1600)),
('squint_suspicious','REF-01 f081',R(1,81),(120,300,960,1380)),
('squint_suspicious','REF-02 f059 chef',R(2,59),(480,440,880,920)),
('love_blush','Zonked n140',Z(140),(300,540,800,980)),
('love_blush','Zonked n257',Z(257),(240,520,840,1000)),
('wink','Zonked n141',Z(141),(300,540,800,980)),
('money_eyes','Zonked n139',Z(139),(300,540,800,980)),
('cool_shades','Zonked n144',Z(144),(300,540,800,980)),
('stunned_star_frazzle','Zonked n620 pirate',Z(620),(160,560,560,980)),
('stunned_star_frazzle','Zonked n606 pirate',Z(606),(40,540,460,1000)),
('sleep_zzz','REF-04 f135',R(4,135),(0,560,620,1560)),
('sleep_closed','REF-01 f003',R(1,3),(300,420,800,1020)),
('motion_marks','REF-01 f137 impact arcs',R(1,137),(150,600,950,1560)),
('motion_marks','REF-01 f083 shake lines',R(1,83),(60,240,1060,1400)),
('motion_marks','REF-04 f021 speed burst',R(4,21),(0,0,1080,1500)),
('manic','REF-04 f157',R(4,157),(300,780,760,1360)),
('serious_brow','REF-01 f017',R(1,17),(280,280,800,900)),
]
os.makedirs(OUT,exist_ok=True)
rows=[]
for k,(t,src,f,b) in enumerate(C):
    im=Image.open(f).convert('RGB').crop(b);w,h=im.size;sc=max(2,min(4,int(900/max(w,h))+1)) if max(w,h)<450 else 2
    big=im.resize((w*sc,h*sc),Image.LANCZOS)
    fn=f'{OUT}/expr_{t}_{src.split()[0].replace("REF-","R").lower()}_{src.split()[1]}{"_"+src.split()[-1] if len(src.split())>2 else ""}.png'.replace(' ','_')
    big.save(fn);rows.append((t,src,fn))
import json;json.dump(rows,open(f'{OUT}/_expr_index.json','w'),indent=0)
print(len(rows))
