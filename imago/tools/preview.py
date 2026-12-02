from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
p=Path(__file__).resolve().parents[1]/'results'; rows=json.loads((p/'preview.json').read_text()); im=Image.new('RGB',(960,90+260*((len(rows)+1)//2)),'#142129');d=ImageDraw.Draw(im);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',23);d.text((24,16),'ARKHÉ W7 — IMAGO historique',font=title,fill='#dbc390');d.text((24,46),'Atlas original / composition équipée — profondeur commune, candidats visuels',font=font,fill='#cadbd8')
for i,r in enumerate(rows):
 x=24+(i%2)*468;y=80+(i//2)*260;raw=(p/f'preview-{i}.rgba').read_bytes();d.rounded_rectangle((x,y,x+448,y+244),radius=10,fill='#1d3039',outline='#40565d');d.text((x+12,y+9),f"{r['action']} · {r['socket']} · {r['kind']} · {r['direction']*45}°",font=font,fill='#dbc390');
 for k in range(2):
  sprite=Image.frombytes('RGBA',(128,128),raw[k*65536:(k+1)*65536]).resize((192,192),Image.Resampling.NEAREST);im.paste(sprite,(x+18+k*217,y+32),sprite);d.text((x+60+k*217,y+225),['Original','Équipé'][k],font=font,fill='#cadbd8')
(p/'preview.png').unlink(missing_ok=True);im.save(p/'preview.png')
