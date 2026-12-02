"""Shared offline alpha rasterizer for original ARKHE sprite assets."""
import numpy as np
import math
from numba import njit
@njit(cache=True)
def raster(p,normal,uv,col,faces,matids,tex,cuts,double,size):
 out=np.zeros((size,size,4),np.uint8);depth=np.full((size,size),-1e9,np.float32)
 for i in range(len(faces)):
  a,b,c=faces[i];x0,y0,z0=p[a];x1,y1,z1=p[b];x2,y2,z2=p[c];m=matids[i];den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-7 or (den>0 and not double[m]):continue
  for y in range(max(0,int(math.floor(min(y0,y1,y2)))),min(size,int(math.ceil(max(y0,y1,y2)))+1)):
   for x in range(max(0,int(math.floor(min(x0,x1,x2)))),min(size,int(math.ceil(max(x0,x1,x2)))+1)):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;vv=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;q=1-u-vv
    if min(u,vv,q)<-1e-5:continue
    z=u*z0+vv*z1+q*z2
    if z<=depth[y,x]:continue
    tx=int(((u*uv[a,0]+vv*uv[b,0]+q*uv[c,0])%1)*256)%256;ty=int(((u*uv[a,1]+vv*uv[b,1]+q*uv[c,1])%1)*256)%256;rgba=tex[m,ty,tx]
    if rgba[3]<cuts[m]:continue
    nx=u*normal[a,0]+vv*normal[b,0]+q*normal[c,0];ny=u*normal[a,1]+vv*normal[b,1]+q*normal[c,1];nz=u*normal[a,2]+vv*normal[b,2]+q*normal[c,2]
    shade=.53+.74*max(0,(-.42*nx+.83*ny+.36*nz))+.12*max(0,ny);depth[y,x]=z
    for k in range(3):
     value=max(0,rgba[k]*(u*col[a,k]+vv*col[b,k]+q*col[c,k])*shade);out[y,x,k]=min(255,int((value**(1/2.2))*255))
    out[y,x,3]=255
 return out
