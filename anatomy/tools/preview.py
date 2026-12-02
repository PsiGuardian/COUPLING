from pathlib import Path
import json
from PIL import Image,ImageDraw,ImageFont
here=Path(__file__).resolve().parents[1]; root=here.parents[1]
rows=json.loads((here/'results/preview-data.json').read_text()); scale=2; size=128*scale; margin=12; w=size+2*margin; height=size+53
im=Image.new('RGB',(w*4,height*2+45),'#101b22');draw=ImageDraw.Draw(im);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11)
draw.text((12,10),'ARKHÉ W6 — RIG-001 / diagnostic des attaches (superposition, sans occlusion)',font=font,fill='#e5c984')
for i,r in enumerate(rows):
 x=i%4*w+margin;y=i//4*height+45; s=r['frameSize'];a=Image.open(root/'ARKHE/web/assets'/r['path']).convert('RGBA');d=r['direction'];f=r['frame'];a=a.crop((d*s,f*s,(d+1)*s,(f+1)*s)).resize((size,size),Image.Resampling.NEAREST); im.paste('#25333a',(x,y,x+size,y+size));im.paste(a,(x,y),a)
 p=lambda q:(x+q[0]*scale,y+q[1]*scale)
 for a,b in r['bones']:draw.line([p(r['joints'][a]),p(r['joints'][b])],fill='#efd17b',width=2)
 for v in r['joints'].values():X,Y=p(v);draw.ellipse((X-2,Y-2,X+2,Y+2),fill='#efd17b')
 for t in r['triangles']:draw.line([p(v) for v in t+[t[0]]],fill='#83d8c6',width=1)
 X,Y=p(r['sockets'][r['socket']]);draw.ellipse((X-5,Y-5,X+5,Y+5),outline='#ffffff',width=2)
 draw.text((x,y+size+4),f"{r['action']} · frame {f} · D{d}",font=font,fill='#e3e7e5');draw.text((x,y+size+24),'hand.R · sonde filaire',font=small,fill='#a7b6bc')
im.save(here/'results/preview.png')
