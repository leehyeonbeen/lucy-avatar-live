"""Makes avatar/page/assets/moon.webp: the near side of the moon from NASA's colour and height maps, lit from one side.

Quick test, with lroc_color_2k.jpg and ldem_3_8bit.jpg from https://svs.gsfc.nasa.gov/4720/ (CGI Moon Kit) in this folder:
    uv run --with numpy --with pillow python moon.py lroc_color_2k.jpg ldem_3_8bit.jpg moon.webp 420
"""
import sys, numpy as np
from PIL import Image
c=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)/255; h=np.asarray(Image.open(sys.argv[2]).convert('L')).astype(float)/255; n=int(sys.argv[4])
def sample(m,u,v):
    H,W=m.shape[:2]; x=(u*W-.5)%W; y=np.clip(v*H-.5,0,H-1.001); i=x.astype(int); j=y.astype(int); f=x-i; g=y-j; k=(i+1)%W
    if m.ndim==3: f=f[...,None]; g=g[...,None]
    return (m[j,i%W]*(1-f)+m[j,k]*f)*(1-g)+(m[j+1,i%W]*(1-f)+m[j+1,k]*f)*g
s=n*3; t=(np.arange(s)+.5)/s*2-1; x,y=np.meshgrid(t*1.02,-t*1.02); r=np.hypot(x,y); z=np.sqrt(np.clip(1-r**2,0,1))
def at(x,y,z): return .5+np.arctan2(x,z)/(2*np.pi), .5-np.arcsin(np.clip(y,-1,1))/np.pi
u,v=at(x,y,z); col=sample(c,u,v)
e=.006; hs=lambda a,b: sample(h,*at(*(lambda p:(p[0]/p[3],p[1]/p[3],p[2]/p[3]))((x+a*e,y+b*e,z,np.sqrt((x+a*e)**2+(y+b*e)**2+z**2)))))
k=.034/e/2*1.0; gx=(hs(1,0)-hs(-1,0))*k*1.6; gy=(hs(0,1)-hs(0,-1))*k*1.6
N=np.stack([x-gx,y-gy,z],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True)
sun=np.array([.62,.16,.77]); sun/=np.linalg.norm(sun); d=np.clip(N@sun,0,1); flat=np.clip(np.stack([x,y,z],-1)@sun,0,1)
light=(d**.62)*np.clip(flat*9,0,1)                       # the moon is nearly as bright at its edge as in its middle
out=np.clip((np.clip(col-.02,0,1)*1.32)**1.3*light[...,None]*1.12,0,1); out=out/(1+out*.18)*1.16; night=1-np.clip(light*3.2,0,1); out=out*(1-night[...,None])+night[...,None]*(np.array([.10,.13,.22])*(.5+col)); a=np.clip((1-r)*s/2/1.02+.5,0,1)*(1-night*.72)
im=np.dstack([out,a]).reshape(n,3,n,3,4); w=im[...,3:].copy(); rgb=(im[...,:3]*w).sum((1,3))/np.maximum(w.sum((1,3)),1e-6); A=w.mean((1,3))
Image.fromarray((np.dstack([rgb,A])*255+.5).astype('uint8'),'RGBA').save(sys.argv[3],lossless=False,quality=88,alpha_quality=95); print(sys.argv[3])
