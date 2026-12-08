import json,sys
from PIL import Image,ImageDraw,ImageFont
idx,prefix,title=sys.argv[1],sys.argv[2],sys.argv[3]
rows=json.load(open(idx));T=320;cols=6;per=24
try: font=ImageFont.truetype('arial.ttf',17);fb=ImageFont.truetype('arialbd.ttf',18);ft=ImageFont.truetype('arialbd.ttf',26)
except: font=fb=ft=ImageFont.load_default()
for s in range(0,len(rows),per):
    ch=rows[s:s+per];r=(len(ch)+cols-1)//cols
    o=Image.new('RGB',(cols*T,r*(T+48)+50),(240,236,228));d=ImageDraw.Draw(o)
    d.text((10,12),f'{title} ({s//per+1}) - reference study only, not for tracing',font=ft,fill=(30,25,30))
    for i,(t,src,fn) in enumerate(ch):
        im=Image.open(fn).convert('RGB');im.thumbnail((T-10,T-10))
        x=(i%cols)*T;y=50+(i//cols)*(T+48)
        o.paste(im,(x+(T-im.width)//2,y+(T-im.height)//2))
        d.text((x+6,y+T+2),t,font=fb,fill=(150,30,30));d.text((x+6,y+T+23),src,font=font,fill=(30,30,30))
    o.save(f'{prefix}_{s//per+1}.png')
