"""Original reproducible material maps. No photographic samples or third-party assets."""
import io, numpy as np
from PIL import Image, ImageDraw

def maps(name,n=512):
    rng=np.random.default_rng(sum(map(ord,name))+177)
    def noise(s):
        a=(rng.random((s,s))*255).astype('uint8')
        return np.asarray(Image.fromarray(a).resize((n,n),Image.Resampling.BICUBIC),float)/255-.5
    fine=noise(n); mid=noise(64); broad=noise(12); y,x=np.mgrid[:n,:n]
    if name=='skin':
        pores=np.maximum(0,-fine-.29)*2; h=.12*mid-.32*pores+.04*fine
        tone=.89+.11*broad+.07*mid-.18*pores
        rgb=np.stack([tone+.035*mid,tone-.035*broad,tone-.065*broad],-1)
    elif name in ('hair','fur','mammothFur'):
        h=.21*np.sin(x*.71+np.sin(y*.025)*3+mid*2)+.18*mid+.04*fine
        tone=.79+.35*h+.20*broad; rgb=np.stack([tone,tone*.94,tone*.86],-1)
    elif name in ('hide','leather','mammothSkin'):
        grain=np.sin(x*.17+mid*5)*np.sin(y*.19+broad*5); h=.16*mid+.10*grain+.05*fine
        tone=.82+.22*broad+.18*mid+.11*grain; rgb=np.stack([tone,tone*.96,tone*.90],-1)
    else:
        h=.04*mid+.03*fine; tone=.94+.09*broad+.06*mid; rgb=np.stack([tone]*3,-1)
    dy,dx=np.gradient(h); normal=np.stack([-dx*2.8,-dy*2.8,np.ones_like(h)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    return Image.fromarray(np.uint8(np.clip(rgb,0,1)*255),'RGB'),Image.fromarray(np.uint8((normal*.5+.5)*255),'RGB')

def strands(name,n=256):
    rng=np.random.default_rng(116 if name=='hair' else 227)
    im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im)
    for i in range(1300):
        x=rng.uniform(8,n-8); root=rng.uniform(0,30); taper=1-abs(x-n/2)/(n/2); length=rng.uniform(.36,1)*n*(.45+.55*taper); end=min(n-1,root+length); bend=rng.uniform(-22,22); width=int(rng.integers(1,4)); base=rng.uniform(.65,1.23)
        c=np.array([49,32,22] if name=='hair' else [114,78,49])*base
        p=[(x,root),(x+bend*.23,root+(end-root)*.35),(x+bend*.7,root+(end-root)*.75),(x+bend,end)]
        d.line(p,fill=(*np.uint8(np.clip(c,0,255)),int(rng.integers(170,256))),width=width)
        if width>1:d.line(p[2:],fill=(*np.uint8(np.clip(c*1.15,0,255)),230),width=1)
    return im

def png(im):
    b=io.BytesIO();im.save(b,format='PNG',optimize=True);return b.getvalue()

def add_image(buf,views,images,textures,im):
    buf.extend(b'\0'*((-len(buf))%4)); raw=png(im); views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(raw)});buf.extend(raw)
    images.append({'bufferView':len(views)-1,'mimeType':'image/png'}); textures.append({'source':len(images)-1,'sampler':0}); return len(textures)-1

def attach(g,buf,views,kind):
    images=[];textures=[]
    for m in g['materials']:
        name=m['name'];p=m['pbrMetallicRoughness']
        if name in ('hairCards','furCards'):
            p['baseColorTexture']={'index':add_image(buf,views,images,textures,strands('hair' if name=='hairCards' else 'mammoth'))};p['baseColorFactor']=[1,1,1,1];m.update(alphaMode='MASK',alphaCutoff=.45,doubleSided=True);continue
        if name not in ('skin','hair','fur','hide','leather','mammothSkin','mammothFur','ivory'):continue
        albedo,normal=maps(name,512 if name=='skin' else 256)
        p['baseColorTexture']={'index':add_image(buf,views,images,textures,albedo)};m['normalTexture']={'index':add_image(buf,views,images,textures,normal),'scale':.36 if name=='skin' else .7}
    buf.extend(b'\0'*((-len(buf))%4));g.update(images=images,textures=textures,samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]);g['buffers'][0]['byteLength']=len(buf)
