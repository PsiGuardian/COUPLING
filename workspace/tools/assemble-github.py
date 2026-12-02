#!/usr/bin/env python3
"""Run from a COUPLING clone at Coupling/ in a new workspace."""
from pathlib import Path
import json,shutil,subprocess
support=Path(__file__).resolve().parent
if not (support/'pins.json').is_file(): raise SystemExit('Use the published Coupling/workspace/assemble.py with pins.json.')
root=support.parent.parent
pins=json.loads((support/'pins.json').read_text())['dependencies']
for folder,entry in pins.items():
 p=root/folder
 if not p.exists():
  subprocess.run(['git','clone','--no-checkout',entry['url'],str(p)],check=True)
  subprocess.run(['git','-C',str(p),'checkout','--detach',entry['sha']],check=True)
 actual=subprocess.check_output(['git','-C',str(p),'rev-parse','HEAD'],text=True).strip()
 if actual!=entry['sha']: raise SystemExit(f'{folder}: HEAD differs from pinned SHA; no overwrite.')
for item in ['docs','labs','tools','README.md','CHANGELOG.md','AGENTS.md','LICENSE','GITHUB.md','.gitignore','lancer.sh','workspace.json','release-lock.json']:
 src=support/item; dst=root/item
 if src.is_dir():
  for f in src.rglob('*'):
   if f.is_file():
    out=dst/f.relative_to(src)
    if out.exists() and out.read_bytes()!=f.read_bytes(): raise SystemExit(f'Local file differs: {out}')
    out.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(f,out)
 else:
  if dst.exists() and dst.read_bytes()!=src.read_bytes(): raise SystemExit(f'Local file differs: {dst}')
  shutil.copy2(src,dst)
print('Workspace assembled with pinned dependency commits.')
