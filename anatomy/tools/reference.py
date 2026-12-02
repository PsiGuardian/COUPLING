"""Offline audit: recover rest rig and frame matrices from the historical source.
No GLB generated; execute only inspected rig/pose math snippets, not asset generators.
Requires numpy; standard runtime consumes generated JS, not Python.
"""
from pathlib import Path
import ast,json,math,subprocess,hashlib
import numpy as np
ROOT=Path(__file__).resolve().parents[3]; HERE=ROOT/'Coupling/anatomy'
BASE=ROOT/'docs/history/visual-reference-v1'
create=BASE/'ARKHE/tools/create-human.py'; bake=BASE/'ARKHE/tools/bake-human-sprites.py'; pose=BASE/'ARKHE/tools/pose-library.js'; manifest=BASE/'ARKHE/web/assets/sprites/HUM-001.json'
s=create.read_text(); b=bake.read_text(); env={'np':np,'bones':[],'lookup':{}}
exec(s[s.index('def bone('):s.index('# Colors are glTF')],env)
bones=env['bones']; rig=[{'id':n,'parentId':p,'position':t.tolist()} for n,p,t,_ in bones]
# Read the exact bake specification (including updates), no duplicate action table.
tree=ast.parse(b); spec_env={'math':math}
for stmt in tree.body:
 if isinstance(stmt,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='spec' for t in stmt.targets) or isinstance(stmt,ast.Expr) and isinstance(stmt.value,ast.Call) and isinstance(stmt.value.func,ast.Attribute) and isinstance(stmt.value.func.value,ast.Name) and stmt.value.func.value.id=='spec' and stmt.value.func.attr=='update':exec(compile(ast.Module(body=[stmt],type_ignores=[]),str(bake),'exec'),spec_env)
spec=spec_env['spec']; atlas=json.loads(manifest.read_text()); assert set(spec)==set(atlas['actions']); requests=[]; frames=[]
for name,(action,moving,count,period) in spec.items():
 assert count==atlas['actions'][name]['frames'] and period==atlas['actions'][name]['phasePeriod']
 for i in range(count):
  t=i*period/count/7;c=.99-i*.38/max(1,count-1) if name=='attack' else 0
  requests.append([action,moving,t,c]);frames.append({'action':name,'frame':i,'time':t,'attackCooldown':c})
js="import {poseFor} from './tools/pose-library.js'; const req="+json.dumps(requests)+";console.log(JSON.stringify(req.map(([a,b,t,c])=>poseFor(a,t,0,b,c))))"
poses=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=BASE/'ARKHE'))
# Original NumPy deform code, truncated before mesh skinning. Recreate only the node table.
code=b[b.index('def rot('):b.index(' ms=(np.array(mats)@ib)')]+ '\n return transforms\n'
idx={r['id']:i for i,r in enumerate(rig)}; e={'np':np,'math':math,'g':{'nodes':[{'name':r['id'],'translation':r['position']} for r in rig]},'joints':list(range(len(rig))),'parents':{i:idx[r['parentId']] for i,r in enumerate(rig) if r['parentId'] is not None}}
exec(code,e)
for f,p in zip(frames,poses):
 f['pose']=p
 m=e['deform'](p,f['time']);f['reference']={r['id']:m[i].reshape(-1).tolist() for i,r in enumerate(rig)}
result={'schemaVersion':1,'sources':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [create,bake,pose,manifest]},'rig':rig,'manifest':atlas,'spec':spec,'frames':frames}
(HERE/'results/reference.json').write_text(json.dumps(result,separators=(',',':'),allow_nan=False)+'\n')
print(f'{len(rig)} joints, {len(frames)} historical frames')
