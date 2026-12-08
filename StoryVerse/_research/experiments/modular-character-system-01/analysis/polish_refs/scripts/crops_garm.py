import os,sys,json
from PIL import Image
S=sys.argv[1];OUT=sys.argv[2]
Z=lambda n:f'{S}/z/n{n}.png'; R=lambda r,i:f'{S}/r/R{r}_{i:03d}.png'
E='C:/StoryVerse/_research/experiments/modular-character-system-01/analysis/reference_kit/frames_every5/'
C=[
('coat_pirate','Zonked n207',Z(207),(280,900,820,1560)),
('gown_royal','Zonked n205',Z(205),(280,900,820,1560)),
('armour_samurai','Zonked n201',Z(201),(280,900,820,1560)),
('chef_jacket','Zonked n199',Z(199),(280,900,820,1560)),
('shirt_floral','Zonked n203',Z(203),(280,900,820,1560)),
('firefighter','Zonked n430',Z(430),(260,640,820,1480)),
('waistcoat_captain','Zonked n606 right',Z(606),(540,880,940,1500)),
('coat_pirate_anim','Zonked n606 left',Z(606),(30,880,420,1500)),
('labcoat_doctor','Zonked n400 cell r5c3',Z(400),(545,1335,800,1565)),
('dress_princess','Zonked n400 cell r3c4',Z(400),(812,835,1068,1065)),
('headdress_pharaoh','Zonked n400 cell r2c4',Z(400),(812,580,1068,815)),
('hat_crown','Zonked n185',E+'n185.jpg',(300,500,800,1000)),
('hat_tricorne','Zonked n190',E+'n190.jpg',(240,540,840,1020)),
('hat_propeller','Zonked n400 cell r5c4',Z(400),(812,1335,1068,1565)),
('vest_suspenders','REF-05 f221',R(5,221),(260,600,800,1300)),
('cap_newsboy','REF-05 f221 cap',R(5,221),(260,100,800,380)),
('vest_watchchain','REF-05 f071',R(5,71),(330,980,960,1600)),
('tophat_tailcoat','REF-05 f047',R(5,47),(420,780,1000,1620)),
('uniform_naval','REF-02 f043',R(2,43),(20,560,440,1320)),
('chef_toque_apron','REF-02 f043 chef',R(2,43),(360,280,760,1320)),
('coat_pirate_captain','REF-02 f097',R(2,97),(270,500,660,1240)),
('coat_brown_parrot','REF-02 f097 right',R(2,97),(680,560,940,1240)),
('robe_scholar','REF-04 f001',R(4,1),(140,700,600,1900)),
('armour_guards_robe','REF-04 f027',R(4,27),(20,760,1000,1760)),
('hat_emperor','REF-04 f087',R(4,87),(200,360,940,800)),
('armour_helmet_guard','REF-04 f165',R(4,165),(420,820,1000,1800)),
('suit_tie_lanyard','REF-03 f021',R(3,21),(160,660,940,1520)),
('robes_court','REF-04 f093',R(4,93),(300,700,1080,1300)),
('tuxedo_bowtie','REF-01 f087',R(1,87),(280,1000,720,1600)),
('chef_toque','REF-02 f189',R(2,189),(300,280,880,1000)),
]
os.makedirs(OUT,exist_ok=True);rows=[]
for t,src,f,b in C:
    im=Image.open(f).convert('RGB').crop(b);w,h=im.size;sc=3 if max(w,h)<400 else 2
    fn=f'{OUT}/garm_{t}_{"_".join(src.lower().replace("ref-","r").split())}.png'
    im.resize((w*sc,h*sc),Image.LANCZOS).save(fn);rows.append((t,src,fn))
json.dump(rows,open(f'{OUT}/_garm_index.json','w'),indent=0);print(len(rows))
