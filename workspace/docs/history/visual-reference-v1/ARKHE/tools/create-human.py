#!/usr/bin/env python3
"""Original procedural skinned humanoid prototype. Run with numpy/trimesh.
No external models or images. Y up, +Z front, units meters. Continuous limb/torso profiles with local blended weights; artist-authored sculpt and clips remain future.
"""
from pathlib import Path
import math, json, struct
from collections import defaultdict
import numpy as np
import trimesh
from surface_maps import attach
ROOT=Path(__file__).resolve().parents[1]
bones=[]; lookup={}
def bone(name,parent,p):
    p=np.asarray(p,dtype=float); i=len(bones); lookup[name]=i
    bones.append((name,parent,p,p+(bones[lookup[parent]][3] if parent else 0)))
    return name
bone('pelvis',None,(0,.91,0));bone('spine','pelvis',(0,.19,0));bone('chest','spine',(0,.26,0));bone('head','chest',(0,.25,0))
for s,sign in [('L',-1),('R',1)]:
    bone('upperArm'+s,'chest',(sign*.235,.07,0));bone('forearm'+s,'upperArm'+s,(0,-.28,0));bone('hand'+s,'forearm'+s,(0,-.255,0))
    bone('thigh'+s,'pelvis',(sign*.12,-.025,0));bone('shin'+s,'thigh'+s,(0,-.395,0));bone('foot'+s,'shin'+s,(0,-.40,0))
# Colors are glTF linear base color values, original stylized prototypes.
materials={'skin':(.49,.29,.19,1),'hair':(.065,.033,.019,1),'hide':(.29,.145,.063,1),'fur':(.13,.072,.036,1),'leather':(.105,.057,.024,1),'bone':(.69,.61,.43,1),'eye':(.68,.65,.56,1),'pupil':(.035,.021,.013,1),'lip':(.25,.095,.063,1),'stone':(.22,.24,.21,1),'wood':(.19,.10,.045,1),'hairCards':(1,1,1,1)}
parts=defaultdict(list)
def append(m,b,mesh):
    parts[m].append((lookup[b],np.asarray(mesh.vertices),np.asarray(mesh.vertex_normals),np.asarray(mesh.faces)))
def ell(m,b,center,scale,sub=2,tilt=0):
    g=trimesh.creation.icosphere(subdivisions=min(sub,1) if m not in ('hair','skin') else min(sub,2),radius=1);g.apply_scale(scale)
    if tilt:g.apply_transform(trimesh.transformations.rotation_matrix(tilt,[0,0,1]))
    g.apply_translation(center);append(m,b,g)
def local(m,b,center,scale,sub=2,tilt=0):
    ell(m,b,np.asarray(center)+bones[lookup[b]][3],scale,sub,tilt)
def profile(m,b,rings,n=24):
    # ring tuple: y, radius x, radius z, center z. y increasing.
    v=[];f=[]
    for y,rx,rz,cz in rings:
        for k in range(n):
            a=k*2*math.pi/n;v.append([rx*math.cos(a),y,cz+rz*math.sin(a)])
    for j in range(len(rings)-1):
        for k in range(n):
            a=j*n+k;c=j*n+(k+1)%n;d=(j+1)*n+k;e=(j+1)*n+(k+1)%n;f.extend([[a,d,c],[c,d,e]])
    for j,flip in [(0,True),(len(rings)-1,False)]:
        c=len(v);v.append([0,rings[j][0],rings[j][3]])
        for k in range(n):
            a=j*n+k;d=j*n+(k+1)%n;f.append([c,a,d] if flip else [c,d,a])
    g=trimesh.Trimesh(vertices=v,faces=f,process=False);g.fix_normals();append(m,b,g)
# Body proportions; hide wraps a pelvis with asymmetric lower fringe.
# Continuous torso, with weighted pelvis/spine/chest transitions.
profile('skin','pelvis',[(.84,.12,.105,0),(.91,.18,.13,0),(1.00,.16,.11,0),(1.08,.14,.10,0),(1.15,.151,.108,0),(1.24,.188,.13,0),(1.32,.224,.15,0),(1.39,.231,.14,0),(1.46,.17,.106,0),(1.50,.085,.085,0),(1.57,.072,.075,0)],32)
profile('hide','pelvis',[(.70,.22,.15,0),(.79,.215,.16,0),(.91,.185,.143,0),(1.015,.168,.123,0)])
profile('leather','pelvis',[(.955,.183,.137,0),(1.01,.179,.134,0)])
for i in range(13):
    a=i*2*math.pi/13;ell('fur','pelvis',(.215*math.cos(a),.748+(i%3)*.016,.156*math.sin(a)),(.052,.105-(i%3)*.012,.045),1,math.sin(a)*.12)
ell('bone','pelvis',(0,.986,.142),(.06,.035,.018),1)
# Continuous sculpted head: deform a dense ellipsoid in anatomical regions.
# Still procedural, not an artist-authored photogrammetric head.
head=trimesh.creation.icosphere(subdivisions=3,radius=1)
v=head.vertices.copy();x=v[:,0]*.126;y=v[:,1]*.162+.046;z=v[:,2]*.115
front=np.maximum(0,v[:,2])**2
G=lambda cx,cy,sx,sy:np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
# Taper temple/jaw; cheekbones, brow ridge, recessed eye sockets, chin and lips.
x*=1-.14*np.clip((-y-.025)/.12,0,1)+.075*np.exp(-((y-.015)/.038)**2)
z+=front*(.020*G(0,.067,.095,.023)-.018*(G(-.053,.043,.033,.020)+G(.053,.043,.033,.020))+.022*(G(-.076,.007,.040,.035)+G(.076,.007,.040,.035))+.028*G(0,-.071,.064,.033)+.017*G(0,-.033,.057,.024)+.049*G(0,.034,.022,.051)+.036*G(0,.005,.028,.021))
head.vertices=np.column_stack([x,y,z])+bones[lookup['head']][3];head.fix_normals();append('skin','head',head)
# Small separate lips, eyes with eyelid rims, ears, nostrils; no ball-like cheeks.
local('lip','head',(0,-.036,.123),(.042,.008,.010),2)
local('lip','head',(0,-.047,.119),(.039,.008,.011),2)
for side in [-1,1]:
    local('skin','head',(side*.119,.025,-.002),(.024,.043,.021),2,side*.12)
    local('lip','head',(side*.132,.025,.007),(.009,.025,.009),1)
    local('eye','head',(side*.052,.048,.095),(.025,.010,.018),2)
    local('pupil','head',(side*.052,.048,.111),(.009,.009,.006),2)
    local('skin','head',(side*.052,.057,.109),(.027,.005,.010),2)
    local('skin','head',(side*.052,.039,.107),(.027,.005,.009),2)
    local('hair','head',(side*.054,.073,.112),(.036,.005,.008),1,-side*.12)
    local('pupil','head',(side*.017,-.008,.140),(.008,.004,.005),1)
# Fitted scalp and swept, finer hair tufts rather than large spherical clumps.
local('hair','head',(0,.126,-.021),(.130,.091,.119),3)
local('hair','head',(0,.049,-.086),(.124,.109,.065),2)
for i in range(24):
    a=i*2.399963;h=(i%9)/8;rad=.104*(1-.35*h)
    local('hair','head',(rad*math.cos(a),.103+.087*h,-.024+rad*.78*math.sin(a)),(.014+.007*(i%3),.038+.013*(i%4),.016),1,math.cos(a)*.5)
for side in [-1,1]:
    for i in range(5):
        local('hair','head',(side*(.086-.002*i),-.015-i*.005,.052+.003*i),(.017,.027,.014),1,side*.18)
for i in range(11):
    a=(i-5)/5;local('hair','head',(a*.069,-.079-.018*(1-abs(a)),.088+.013*(1-abs(a))),(.014,.031+.012*(1-abs(a)),.017),1,-a*.30)
# Textured hair cards: follow the scalp, temples and beard; no per-hair geometry.
for i in range(68):
    a=i*2.399963; row=(i%9)/8; r=.115*(1-.45*row); y=.075+.112*row
    # Keep front hairline high; low cards primarily behind ears.
    if math.sin(a)>.30 and y<.13: continue
    center=np.array([r*math.cos(a),y,-.025+r*.83*math.sin(a)])+bones[lookup['head']][3]
    side=np.array([-math.sin(a),0,math.cos(a)])*.019
    drop=np.array([.012*math.cos(a),-.065-.035*(i%4)/3,.015*math.sin(a)])
    verts=np.array([center-side,center+side,center+drop-side*.55,center+drop+side*.55]);g=trimesh.Trimesh(vertices=verts,faces=[[0,2,1],[1,2,3]],process=False);append('hairCards','head',g)
for i in range(24):
    a=(i%12)/11*2-1; center=np.array([a*.086,-.043-(i//12)*.028,.105+.022*(1-abs(a))])+bones[lookup['head']][3];side=np.array([.011,0,0]);drop=np.array([a*.009,-.045,.012]);g=trimesh.Trimesh(vertices=[center-side,center+side,center+drop-side*.65,center+drop+side*.65],faces=[[0,2,1],[1,2,3]],process=False);append('hairCards','head',g)
# Limbs with articulated joints, tapering musculature, hands and feet.
for s,sign in [('L',-1),('R',1)]:
    u='upperArm'+s;f='forearm'+s;h='hand'+s;th='thigh'+s;sh='shin'+s;ft='foot'+s
    # Single tapered surface from shoulder to wrist. Blend at the elbow.
    bx,by,bz=bones[lookup[u]][3]
    # profile is centered on x=0, so translate the resulting vertices.
    profile('skin',u,[(by-.535,.039,.037,.005),(by-.46,.048,.045,.002),(by-.39,.065,.060,.005),(by-.31,.058,.060,.006),(by-.28,.059,.059,0),(by-.23,.068,.071,0),(by-.13,.081,.080,.003),(by-.045,.090,.092,0),(by+.035,.075,.078,0),(by+.065,.04,.05,0)],24)
    q,vs,ns,fs=parts['skin'][-1];parts['skin'][-1]=(q,vs+np.array([bx,0,0]),ns,fs)
    local('skin',h,(0,-.044,.004),(.044,.066,.026),2)
    for k in range(4):local('skin',h,(-.03+k*.019,-.094+(k in (0,3))*.009,.008),(.010,.033,.012),1)
    local('skin',h,(-sign*.04,-.043,.014),(.015,.036,.014),1,sign*.40)
    # Single continuous thigh and shin, blend weights at knee.
    bx,by,bz=bones[lookup[th]][3]
    profile('skin',th,[(by-.795,.045,.049,0),(by-.70,.055,.057,-.012),(by-.59,.074,.081,-.022),(by-.50,.077,.078,-.015),(by-.42,.073,.075,0),(by-.395,.073,.080,.005),(by-.34,.088,.089,0),(by-.24,.11,.105,0),(by-.13,.118,.11,0),(by-.045,.112,.104,0),(by+.025,.087,.085,0)],24)
    q,vs,ns,fs=parts['skin'][-1];parts['skin'][-1]=(q,vs+np.array([bx,0,0]),ns,fs)
    local('skin',ft,(0,-.019,.05),(.068,.045,.112),2)
    for k in range(5):local('skin',ft,(-.045+k*.021,-.025,.139-abs(k-2)*.008),(.014,.019,.027),1)
    local('leather',f,(0,-.185,0),(.05,.037,.053),2)
# Necklace beads, tooth pendants; visual identity separate from the chief's role.
for i in range(9):
    a=(i-4)*.21;ell('bone','chest',(math.sin(a)*.15,1.45-.085*math.cos(a),.118+.027*math.cos(a)),(.013,.023,.013),1)
# Assemble GLB with one skinned mesh and one primitive per material.
buf=bytearray();views=[];access=[]
def accessor(arr,typ,component,target=None,limits=False):
    arr=np.ascontiguousarray(arr);pad=(-len(buf))%4;buf.extend(b'\0'*pad);off=len(buf);raw=arr.tobytes();buf.extend(raw)
    view={'buffer':0,'byteOffset':off,'byteLength':len(raw)}
    if target:view['target']=target
    views.append(view);a={'bufferView':len(views)-1,'componentType':component,'count':len(arr),'type':typ}
    if limits:a.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
    access.append(a);return len(access)-1
primitives=[];triangles=0
for m,items in parts.items():
    v=[];n=[];f=[];j=[];weights=[];colors=[];uv=[];offset=0
    def smooth(x):
        x=max(0,min(1,x));return x*x*(3-2*x)
    for bi,verts,norm,faces in items:
        v.extend(verts);n.extend(norm);f.extend((faces+offset).reshape(-1));offset+=len(verts);triangles+=len(faces)
        name=bones[bi][0]
        if m=='hairCards': uv.extend([[0,0],[1,0],[0,1],[1,1]])
        else:
            # Continuous planar blend coordinates (no wrap seam inside a face).
            scale=2.2 if m=='skin' else 4.0
            uv.extend(np.column_stack([(verts[:,0]+.73*verts[:,2])*scale,verts[:,1]*scale]).tolist())
        for x,y,z in verts:
            first=bi;second=0;t=0
            if m=='skin' and name=='pelvis':
                if y<1.22: first=lookup['pelvis'];second=lookup['spine'];t=smooth((y-1.015)/.16)
                else: first=lookup['spine'];second=lookup['chest'];t=smooth((y-1.22)/.17)
            elif m=='skin' and (name.startswith('upperArm') or name.startswith('thigh')):
                child=('forearm' if name.startswith('upperArm') else 'shin')+name[-1];second=lookup[child];jointY=bones[second][3][1];t=smooth((jointY+.075-y)/.15)
            j.append([first,second,0,0]);weights.append([1-t,t,0,0])
            # Subtle original surface variation, no external textures.
            q=.91+.045*math.sin(111*x+43*z)*math.sin(91*y-57*z)+.045*math.sin(29*x-37*y+12*z)
            if m in ('hide','fur','hair'):q=.77+.13*math.sin(83*x+49*z)*math.sin(65*y)+.10*math.cos(19*x-27*y+7*z)
            if m=='skin':
                # Pigment variation in linear RGB: slightly warmer face and joint areas.
                warm=.025*math.sin(47*x+13*y)*math.sin(31*z-9*y)
                colors.append([min(1,q+warm),max(0,q*.97-warm),max(0,q*.94-warm)])
            else:colors.append([q,q*.99,q*.97])
    a={'POSITION':accessor(np.array(v,dtype='<f4'),'VEC3',5126,34962,True),'NORMAL':accessor(np.array(n,dtype='<f4'),'VEC3',5126,34962),'JOINTS_0':accessor(np.array(j,dtype='<u2'),'VEC4',5123,34962),'WEIGHTS_0':accessor(np.array(weights,dtype='<f4'),'VEC4',5126,34962),'COLOR_0':accessor(np.array(colors,dtype='<f4'),'VEC3',5126,34962),'TEXCOORD_0':accessor(np.array(uv,dtype='<f4'),'VEC2',5126,34962)}
    primitives.append({'attributes':a,'indices':accessor(np.array(f,dtype='<u4'),'SCALAR',5125,34963),'material':list(materials).index(m)})
nodes=[{'name':'HUM-001','children':[1,2]},{'name':'HumanMesh','mesh':0,'skin':0}]
for name,parent,p,g in bones:
    node={'name':name,'translation':p.tolist()};child=[2+i for i,b in enumerate(bones) if b[1]==name]
    if child:node['children']=child
    nodes.append(node)
ib=[]
for _,_,_,g in bones:
    mat=np.eye(4,dtype=np.float32);mat[:3,3]=-g;ib.append(mat.T.flatten())
ibm=accessor(np.array(ib,dtype='<f4'),'MAT4',5126)
while len(buf)%4:buf.append(0)
gltf={'asset':{'version':'2.0','generator':'ARKHE original procedural rig 0.0.6'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'meshes':[{'name':'HUM-001 skin','primitives':primitives}],'skins':[{'name':'RIG-001','inverseBindMatrices':ibm,'skeleton':2,'joints':list(range(2,len(nodes)))}],'materials':[{'name':name,'pbrMetallicRoughness':{'baseColorFactor':list(color),'metallicFactor':0,'roughnessFactor':.84}} for name,color in materials.items()],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':access}
attach(gltf,buf,views,'human')
j=json.dumps(gltf,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
out=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf
path=ROOT/'tools/source-models/HUM-001.glb';path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(out);print(f'{path.name}: {len(out)} bytes, {len(bones)} joints, {triangles} triangles')
