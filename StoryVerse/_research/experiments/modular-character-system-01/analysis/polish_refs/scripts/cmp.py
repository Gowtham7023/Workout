import sys
from PIL import Image,ImageDraw,ImageFont
P=sys.argv[1]
K='C:/StoryVerse/_research/experiments/modular-character-system-01/review/phase9h_final_review/05_faces_expressions/expressions_50.png'
kim=Image.open(K).convert('RGB')
def ours(r,c):
    cx=int((111+222*c)*1.2);cy=int((155+197*r)*1.2);return kim.crop((cx-105,cy-90,cx+105,cy+80))
pairs=[('laugh',1,4,'expr_laugh_open_r02_f095.png'),('grin',2,0,'expr_toothy_grin_r01_f147.png'),('furious',2,4,'expr_rage_yell_zonked_n137.png'),
('terrified',2,6,'expr_scream_O_zonked_n143.png'),('shocked',1,0,'expr_gritted_teeth_r03_f235.png'),('sobbing',2,3,'expr_laugh_cry_r04_f027.png'),
('lovestruck',3,5,'expr_love_blush_zonked_n140.png'),('suspicious',2,8,'expr_squint_suspicious_r01_f081.png'),('smug',3,0,'expr_closed_smug_zonked_n148.png'),
('nervous',3,7,'expr_worried_sweat_r01_f141.png'),('sad',0,2,'expr_sad_frown_r04_f177.png'),('angry',0,3,'expr_gritted_teeth_r05_f083.png')]
T=300;font=ImageFont.truetype('arialbd.ttf',18);fs=ImageFont.truetype('arial.ttf',15)
o=Image.new('RGB',(4*2*T,3*(T+30)+50),(240,236,228));d=ImageDraw.Draw(o)
d.text((10,12),'Ours (left, expressions_50.png) vs reference type (right). Same tile size; compare feature scale.',font=ImageFont.truetype('arialbd.ttf',22),fill=(30,25,30))
for i,(n,r,c,f) in enumerate(pairs):
    x=(i%4)*2*T;y=50+(i//4)*(T+30)
    a=ours(r,c).resize((T-10,int((T-10)*170/210)));o.paste(a,(x+5,y+20))
    b=Image.open(f'{P}/crops/{f}').convert('RGB');b.thumbnail((T-10,T-10));o.paste(b,(x+T+5,y))
    d.text((x+6,y+T+4),f'ours: {n}',font=font,fill=(150,30,30));d.text((x+T+6,y+T+6),f[5:-4],font=fs,fill=(30,30,30))
o.save(f'{P}/sheets/expressions_compare_ours_vs_ref.png')
