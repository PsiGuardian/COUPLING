#!/usr/bin/env python3
"""CPU sprite bake: original GLB, skeletal poses from JS, orthographic alpha frames."""
from pathlib import Path
import io,json,struct,subprocess,math,sys
import numpy as np
import trimesh
from PIL import Image
from numba import njit
ROOT=Path(__file__).resolve().parents[1];ASSETS=ROOT/'web/assets';OUT=ASSETS/'sprites';OUT.mkdir(exist_ok=True)
raw=(ROOT/'tools/source-models/HUM-001.glb').read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);binary=raw[28+n:]
def array(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];return np.frombuffer(binary,dtype={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']],count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
parents={c:i for i,nd in enumerate(g['nodes']) for c in nd.get('children',[])};joints=g['skins'][0]['joints'];ib=array(g['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
verts=[];norms=[];weights=[];ids=[];uv=[];colors=[];faces=[];matids=[];textures=[];cuts=[];double=[]
for m in g['materials']:
 p=m['pbrMetallicRoughness'];idx=p.get('baseColorTexture',{}).get('index');im=Image.new('RGBA',(256,256),(255,255,255,255))
 if idx is not None:
  v=g['bufferViews'][g['images'][g['textures'][idx]['source']]['bufferView']];im=Image.open(io.BytesIO(binary[v['byteOffset']:v['byteOffset']+v['byteLength']])).convert('RGBA').resize((256,256))
 t=np.array(im,dtype=np.float32)/255;t[:,:,:3]=t[:,:,:3]**2.2*np.array(p['baseColorFactor'][:3]);textures.append(t);cuts.append(m.get('alphaCutoff',0));double.append(m.get('doubleSided',False))
for p in g['meshes'][0]['primitives']:
 a=p['attributes'];off=sum(len(v) for v in verts);v=array(a['POSITION']);verts.append(v);norms.append(array(a['NORMAL']));weights.append(array(a['WEIGHTS_0']));ids.append(array(a['JOINTS_0']));uv.append(array(a['TEXCOORD_0']));colors.append(array(a['COLOR_0']));f=array(p['indices']).reshape(-1,3)+off;faces.append(f);matids.extend([p['material']]*len(f))
v=np.concatenate(verts);n=np.concatenate(norms);w=np.concatenate(weights);j=np.concatenate(ids);uv=np.concatenate(uv);col=np.concatenate(colors);f=np.concatenate(faces).astype(np.int32);mids=np.array(matids,np.int32);tex=np.array(textures);cuts=np.array(cuts);double=np.array(double)
SIZE=128;ELEV=[.28,.70,1.12];D=8;BOX=2.8;CENTER=.92
spec={'idle':('wander',False,4,2*math.pi),'walk':('wander',True,8,2*math.pi),'chicken':('chicken',True,12,4*math.pi),'laugh':('laugh',False,6,2*math.pi),'watch':('watch',False,6,4*math.pi),'concern':('concern',False,1,2*math.pi)}
spec.update({'gait':('gait',True,8,2*math.pi),'attack':('assault',False,6,2*math.pi),'talk':('talk',False,4,2*math.pi),'gatherWood':('gatherWood',False,4,2*math.pi),'build':('build',False,4,2*math.pi),'forage':('forage',False,4,2*math.pi),'fish':('fish',False,4,2*math.pi),'rest':('rest',False,2,2*math.pi),'down':('down',False,1,2*math.pi),'deliverWood':('deliverWood',True,6,2*math.pi)})
requests=[(a,b,i*period/count/7,.99-i*.38/max(1,count-1) if name=='attack' else 0) for name,(a,b,count,period) in spec.items() for i in range(count)];script="import {poseFor} from './tools/pose-library.js'; const req="+json.dumps(requests)+";console.log(JSON.stringify(req.map(([a,b,t,c])=>poseFor(a,t,0,b,c))))";poses=iter(json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=ROOT)))
def rot(r):
 x,y,z=r;cx,sx=np.cos(x),np.sin(x);cy,sy=np.cos(y),np.sin(y);cz,sz=np.cos(z),np.sin(z);return np.array([[cy*cz,-cy*sz,sy],[cx*sz+sx*sy*cz,cx*cz-sx*sy*sz,-sx*cy],[sx*sz-cx*sy*cz,sx*cz+cx*sy*sz,cx*cy]])
def align_minus_y(direction):
 y=-direction/max(1e-9,np.linalg.norm(direction));x=np.cross(y,np.array([0.,0.,1.]))
 if np.linalg.norm(x)<1e-5:x=np.cross(y,np.array([1.,0.,0.]))
 x/=np.linalg.norm(x);return np.column_stack([x,y,np.cross(x,y)])
def deform(pose,phase=0):
 transforms={};mats=[]
 for node in joints:
  nd=g['nodes'][node];name=nd['name'];t=np.array(nd['translation']);r=pose['joints'][name]
  if name=='pelvis':t[1]=pose['pelvis']['y'];r=[pose['pelvis']['x'],0,0]
  m=np.eye(4);m[:3,:3]=rot(r);m[:3,3]=t;m=transforms.get(parents.get(node),np.eye(4))@m;transforms[node]=m;mats.append(m)
 if pose.get('gait'):
  names={g['nodes'][node]['name']:node for node in joints};k=math.sin(phase*6)*.07
  def solve(upper,lower,end,target,pole):
   u,l,e=[names[x] for x in (upper,lower,end)];a=transforms[u][:3,3].copy();d=np.array(target)-a;dist=np.linalg.norm(d);d/=max(dist,1e-9);l1=np.linalg.norm(g['nodes'][l]['translation']);l2=np.linalg.norm(g['nodes'][e]['translation']);dist=np.clip(dist,abs(l1-l2)+.0001,l1+l2-.0001);along=(l1*l1-l2*l2+dist*dist)/(2*dist);perp=np.array(pole)-a;perp-=d*np.dot(perp,d);perp/=max(np.linalg.norm(perp),1e-9);joint=a+d*along+perp*math.sqrt(max(0,l1*l1-along*along));finish=a+d*dist
   transforms[u][:3,:3]=align_minus_y(joint-a);transforms[l][:3,:3]=align_minus_y(finish-joint);transforms[l][:3,3]=joint;transforms[e][:3,3]=finish;transforms[e][:3,:3]=rot([-math.pi/2,0,0]) if end.startswith('hand') else np.eye(3)
  solve('upperArmL','forearmL','handL',[-.27,.045,.40+k],[-.65,.28,.30]);solve('thighR','shinR','footR',[.16,.065,-.14-k],[.37,.23,.3]);solve('upperArmR','forearmR','handR',[.44,.32,.30],[.65,.40,-.1]);solve('thighL','shinL','footL',[-.25,.25,-.45],[-.42,.4,.1]);mats=[transforms[node] for node in joints]
 ms=(np.array(mats)@ib)[j];pos=np.sum((np.einsum('nkij,nj->nki',ms[:,:,:3,:3],v)+ms[:,:,:3,3])*w[:,:,None],axis=1);normal=np.sum(np.einsum('nkij,nj->nki',ms[:,:,:3,:3],n)*w[:,:,None],axis=1);normal/=np.maximum(1e-8,np.linalg.norm(normal,axis=1,keepdims=True));return pos,normal
from sprite_raster import raster

cargo=trimesh.creation.cylinder(radius=.07,height=.68,sections=12);cargo.apply_transform(trimesh.transformations.rotation_matrix(math.pi/2,[0,1,0]));cargo.apply_translation([0,1.05,.33]);cv=np.asarray(cargo.vertices);cn=np.asarray(cargo.vertex_normals);cf=np.asarray(cargo.faces,dtype=np.int32)+len(v);woodid=next(i for i,m in enumerate(g['materials']) if m['name']=='wood');cargoUV=np.column_stack([(cv[:,0]+.34)/.68,(cv[:,2]-.26)/.14]);
manifest={'schema':1,'frameSize':SIZE,'directions':D,'elevations':ELEV,'worldSize':BOX,'centerAbovePivot':CENTER,'actions':{}}
for name,(_,_,count,period) in spec.items():
 frames=[deform(next(poses),i*period/count/7) for i in range(count)];paths=[]
 for ei,e in enumerate(ELEV):
  path=f'{name}-{ei}.webp'
  if '--keep-existing-base' in sys.argv and name in ['idle','walk','chicken','laugh','watch','concern'] and (OUT/path).exists():
   paths.append('sprites/'+path);continue
  atlas=Image.new('RGBA',(D*SIZE,count*SIZE))
  for di in range(D):
   a=di*2*math.pi/D;view=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]);right=np.array([math.cos(a),0,-math.sin(a)]);up=np.cross(view,right)
   for fi,(pos,normal) in enumerate(frames):
    pp,nn,uu,cc,ff,mm=pos,normal,uv,col,f,mids
    if name=='deliverWood':pp=np.concatenate([pos,cv]);nn=np.concatenate([normal,cn]);uu=np.concatenate([uv,cargoUV]);cc=np.concatenate([col,np.ones((len(cv),col.shape[1]))]);ff=np.concatenate([f,cf]);mm=np.concatenate([mids,np.full(len(cf),woodid,np.int32)])
    proj=np.column_stack([(pp@right/BOX+.5)*SIZE,(.5-(pp@up-CENTER)/BOX)*SIZE,pp@view]);im=Image.fromarray(raster(proj,nn,uu,cc,ff,mm,tex,cuts,double,SIZE),'RGBA');atlas.paste(im,(di*SIZE,fi*SIZE))
  path=f'{name}-{ei}.webp';atlas.save(OUT/path,format='WEBP',lossless=True,method=3);paths.append('sprites/'+path)
 manifest['actions'][name]={'frames':count,'phasePeriod':period,'paths':paths};print(name,flush=True)
(OUT/'HUM-001.json').write_text(json.dumps(manifest,indent=2)+'\n')
