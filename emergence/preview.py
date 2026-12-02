from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
p=Path(__file__).resolve().parent/'results'; rows=json.loads((p/'preview.json').read_text()); im=Image.new('RGB',(1260,990),'#142129');d=ImageDraw.Draw(im);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',25);d.text((24,16),'ARKHÉ W8 — Objets issus de transactions HYDROS 1.0',font=title,fill='#dbc390');d.text((24,50),'Sélection visuelle explicite · pièces encore détenues · modèle idéal, pas de validation de la prise',font=font,fill='#cadbd8')
for i,r in enumerate(rows):
 x=24+(i%3)*410;y=82+(i//3)*300;raw=(p/f'preview-{i}.rgba').read_bytes();d.rounded_rectangle((x,y,x+390,y+282),radius=10,fill='#1d3039',outline='#40565d');item=r['item'];part=item['parts'][0];d.text((x+12,y+10),f"{item['owner']} / {part['massG']} g / {r['view']['direction']*45}°",font=font,fill='#dbc390');d.text((x+12,y+32),' × '.join(map(str,part['shape']['sizeMm']))+' mm',font=font,fill='#cadbd8')
 for k in range(2):
  sprite=Image.frombytes('RGBA',(128,128),raw[k*65536:(k+1)*65536]).resize((184,184),Image.Resampling.NEAREST);im.paste(sprite,(x+8+k*190,y+58),sprite);d.text((x+54+k*190,y+250),['Original','Équipé'][k],font=font,fill='#cadbd8')
im.save(p/'preview.png')
