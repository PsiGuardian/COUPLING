#!/usr/bin/env python3
"""Offline trusted historical source adapter. No GLB is created or read."""
from pathlib import Path
import math,json,sys,gzip,hashlib,time
from collections import defaultdict
import numpy as np
import trimesh
from PIL import Image
from numba import njit
ROOT=Path(__file__).resolve().parents[3]; HERE=ROOT/'Coupling/imago'; BASE=ROOT/'docs/history/visual-reference-v1'; tools=BASE/'ARKHE/tools'; sys.path.insert(0,str(tools))
from surface_maps import maps,strands
s=(tools/'create-human.py').read_text(); b=(tools/'bake-human-sprites.py').read_text(); raster_source=(tools/'sprite_raster.py').read_text()
env={'np':np,'math':math,'trimesh':trimesh,'defaultdict':defaultdict,'bones':[],'lookup':{}}
exec(s[s.index('def bone('):s.index('# Assemble GLB')],env)
# Capture original attributes directly as arrays, never a GLTF or GLB container.
arrays=[]
def accessor(arr,*args):
 arrays.append(np.ascontiguousarray(arr));return len(arrays)-1
env['accessor']=accessor
exec(s[s.index('primitives=[];triangles=0'):s.index("nodes=[{'name':'HUM-001'")],env)
vs=[];ns=[];ws=[];js=[];uvs=[];cs=[];fs=[];ms=[];textures=[];cuts=[];double=[];off=0
materials=list(env['materials']); bones=env['bones']
for name,base in env['materials'].items():
 im=Image.new('RGBA',(256,256),(255,255,255,255)); cut=0; d=False
 if name=='hairCards': im=strands('hair'); cut=.45; d=True
 elif name in ('skin','hair','fur','hide','leather'): im=maps(name,512 if name=='skin' else 256)[0].convert('RGBA').resize((256,256))
 t=np.array(im,dtype=np.float32)/255;t[:,:,:3]=t[:,:,:3]**2.2*np.array(base[:3]);textures.append(t);cuts.append(cut);double.append(d)
for p in env['primitives']:
 a=p['attributes']; v=arrays[a['POSITION']];vs.append(v);ns.append(arrays[a['NORMAL']]);ws.append(arrays[a['WEIGHTS_0']]);js.append(arrays[a['JOINTS_0']]);uvs.append(arrays[a['TEXCOORD_0']]);cs.append(arrays[a['COLOR_0']]); f=arrays[p['indices']].reshape(-1,3)+off;fs.append(f);ms.extend([p['material']]*len(f));off+=len(v)
v,n,w,j,uv,col,f=[np.concatenate(x) for x in (vs,ns,ws,js,uvs,cs,fs)];f=f.astype(np.int32);mids=np.array(ms,np.int32);tex=np.array(textures);cuts=np.array(cuts);double=np.array(double)
# Same baker arithmetic; additionally return its depth buffer.
raster_code=raster_source[raster_source.index('@njit'):].replace('@njit(cache=True)','@njit(cache=False)').replace('return out','return out,depth')
exec(raster_code,globals())
ref=json.loads((ROOT/'Coupling/anatomy/results/reference.json').read_text()); manifest=ref['manifest'];size=manifest['frameSize'];D=manifest['directions'];box=manifest['worldSize'];center=manifest['centerAbovePivot']; ib=np.repeat(np.eye(4,dtype=np.float32)[None,:,:],len(bones),axis=0);ib[:,:3,3]=-np.array([g for _,_,_,g in bones]);
exec(b[b.index('cargo=trimesh.creation.cylinder'):b.index("manifest={'schema'")].replace("next(i for i,m in enumerate(g['materials']) if m['name']=='wood')","materials.index('wood')"),globals())
frames={a:[] for a in manifest['actions']}
for r in ref['frames']:
 mats=np.array([r['reference'][x[0]] for x in bones]).reshape(-1,4,4); mx=(mats@ib)[j];pos=np.sum((np.einsum('nkij,nj->nki',mx[:,:,:3,:3],v)+mx[:,:,:3,3])*w[:,:,None],axis=1);normal=np.sum(np.einsum('nkij,nj->nki',mx[:,:,:3,:3],n)*w[:,:,None],axis=1);normal/=np.maximum(1e-8,np.linalg.norm(normal,axis=1,keepdims=True));frames[r['action']].append((pos,normal))
report=[]; start=time.perf_counter(); total=0; identical=0; mismatches=0
for action,poses in frames.items():
 for ei,e in enumerate(manifest['elevations']):
  old=np.array(Image.open(BASE/'ARKHE/web/assets'/manifest['actions'][action]['paths'][ei]).convert('RGBA'));raw=bytearray();rows=[]
  for fi,(pos,normal) in enumerate(poses):
   pp,nn,uu,cc,ff,mm=pos,normal,uv,col,f,mids
   if action=='deliverWood':pp=np.concatenate([pos,cv]);nn=np.concatenate([normal,cn]);uu=np.concatenate([uv,cargoUV]);cc=np.concatenate([col,np.ones((len(cv),col.shape[1]))]);ff=np.concatenate([f,cf]);mm=np.concatenate([mids,np.full(len(cf),woodid,np.int32)])
   for di in range(D):
    a=di*2*math.pi/D;view=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]);right=np.array([math.cos(a),0,-math.sin(a)]);up=np.cross(view,right)
    proj=np.column_stack([(pp@right/box+.5)*size,(.5-(pp@up-center)/box)*size,pp@view]);rgba,depth=raster(proj,nn,uu,cc,ff,mm,tex,cuts,double,size);orig=old[fi*size:(fi+1)*size,di*size:(di+1)*size].copy();orig[orig[:,:,3]==0]=0
    mask=rgba[:,:,3]>0; q=np.full((size,size),-32768,dtype='<i2'); assert np.all(np.abs(depth[mask])<3.2766);q[mask]=np.rint(depth[mask]*10000).astype('<i2');assert np.all((q!=-32768)==mask)
    same=np.array_equal(rgba,orig); diff=int(np.count_nonzero(mask!=(orig[:,:,3]>0)));identical+=int(same);mismatches+=diff;total+=1;rows.append({'frame':fi,'direction':di,'identical':bool(same),'silhouetteDifferencePixels':diff,'changedPixels':int(np.count_nonzero(np.any(rgba!=orig,axis=2)))})
    raw.extend(orig.tobytes());raw.extend(rgba.tobytes());raw.extend(q.tobytes())
  path=HERE/'assets'/f'{action}-{ei}.bin.gz';path.write_bytes(gzip.compress(raw,compresslevel=6,mtime=0));report.append({'action':action,'elevationIndex':ei,'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'rawBytes':len(raw),'frames':rows})
 print(action,flush=True)
result={'schemaVersion':1,'format':'original RGBA8, paired RGBA8, int16le depth per frame, frame-major direction-minor','depthUnitsPerM':10000,'noDepth':-32768,'frameSize':size,'directions':D,'views':total,'identicalViews':identical,'silhouetteDifferencePixels':mismatches,'sourceTriangles':len(f),'seconds':time.perf_counter()-start,'assets':report,'sources':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [tools/'create-human.py',tools/'bake-human-sprites.py',tools/'sprite_raster.py',tools/'surface_maps.py',ROOT/'Coupling/anatomy/results/reference.json']}}
(HERE/'results/depth-audit.json').write_text(json.dumps(result,indent=2)+'\n');(HERE/'assets/manifest.json').write_text(json.dumps({k:result[k] for k in ['schemaVersion','format','depthUnitsPerM','noDepth','frameSize','directions','sources']}|{'assets':[{k:a[k] for k in ['action','elevationIndex','file','sha256','bytes','rawBytes']} for a in report]},indent=2)+'\n');print({k:v for k,v in result.items() if k not in ('assets','sources')})
