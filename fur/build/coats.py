# Paints coats for Matt's three cats onto Mitzy's mesh, so the same body can wear them.
# Reads fur/mitzy.bin and fur/mitzy.json, writes fur/coat_tux.jpg, coat_floofy.jpg, coat_spidey.jpg.
#   Tux: black-and-white tuxedo, short hair (white muzzle, chest, belly and socks).
#   Floofy: white, with dark tabby patches on her ears and forehead.
#   Spidey: grey tabby and white (white muzzle, chest, belly and boots).
import numpy as np, json, os, sys
from scipy import ndimage
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); FUR=os.path.join(HERE,'..'); S=int(sys.argv[1]) if len(sys.argv)>1 else 512
meta=json.load(open(os.path.join(FUR,'mitzy.json'))); raw=open(os.path.join(FUR,'mitzy.bin'),'rb').read(); nv=meta['nv']; nt=meta['nt']; st=meta['stride']
V=np.frombuffer(raw,dtype=np.float32,count=nv*st).reshape(nv,st).astype(np.float64); T=np.frombuffer(raw,dtype=np.uint16,offset=nv*st*4,count=nt*3).reshape(nt,3)
pos=V[:,0:3]; uv=V[:,9:11]; bone=V[:,12:16].astype(int); wt=V[:,16:20]
def group(ids): return sum((wt[:,k]*np.isin(bone[:,k],ids)) for k in range(4))
tidx=sum(wt[:,k]*np.where((bone[:,k]>=6)&(bone[:,k]<=13),(bone[:,k]-6)/7.0,0) for k in range(4))
G=np.stack([group([3]),group([4,5]),group(list(range(6,14))),group(list(range(14,20))),group(list(range(20,26))),tidx],1)   # head, ears, tail, hind legs, front legs, how far along the tail
G[:,5]=G[:,5]/np.maximum(G[:,2],1e-6)
# ---- rest position and the groups at every texel of the atlas
data=np.concatenate([pos,G],1); D=data.shape[1]; img=np.zeros((S,S,D)); mask=np.zeros((S,S),bool); px=uv*S
for t in T:
    a,b,c=px[t]; x0=int(max(0,np.floor(min(a[0],b[0],c[0]))-1)); x1=int(min(S-1,np.ceil(max(a[0],b[0],c[0]))+1)); y0=int(max(0,np.floor(min(a[1],b[1],c[1]))-1)); y1=int(min(S-1,np.ceil(max(a[1],b[1],c[1]))+1))
    xs,ys=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0,y1+1)+0.5); den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-12: continue
    w0=((b[1]-c[1])*(xs-c[0])+(c[0]-b[0])*(ys-c[1]))/den; w1=((c[1]-a[1])*(xs-c[0])+(a[0]-c[0])*(ys-c[1]))/den; w2=1-w0-w1; ins=(w0>=-0.02)&(w1>=-0.02)&(w2>=-0.02)
    if not ins.any(): continue
    P=w0[...,None]*data[t[0]]+w1[...,None]*data[t[1]]+w2[...,None]*data[t[2]]; yy=(ys[ins]-0.5).astype(int); xx=(xs[ins]-0.5).astype(int); img[yy,xx]=P[ins]; mask[yy,xx]=True
p=img[mask][:,0:3]; head,ear,tail,hind,fore,tt=[img[mask][:,3+i] for i in range(6)]
X=np.abs(p[:,0]); Y=p[:,1]; Z=p[:,2]; HOFF=np.array([0.0,-0.235,0.55]); q=p-HOFF; qx=np.abs(q[:,0]); qy=q[:,1]; qz=q[:,2]
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def vnoise(p,f): q=p*f; return np.sin(q[:,0]*1.7+np.sin(q[:,1]*2.3+1.3)*1.5)*np.sin(q[:,1]*1.9+np.sin(q[:,2]*2.1)*1.4)*np.sin(q[:,2]*1.6+np.sin(q[:,0]*2.7+0.7)*1.6)
jit=0.012*vnoise(p,55)+0.02*vnoise(p,17); grain=0.5+0.5*vnoise(p,140)
def earloc(s):
    e=meta['ears'][0 if s>0 else 1]; r=p-np.array(e['b']); return r@np.array(e['w']),r@np.array(e['u']),r@np.array(e['f'])
def inner_ear():
    out=np.zeros(len(p))
    for s in (1,-1):
        w,u,f=earloc(s); out=np.maximum(out,sstep(0.004,0.014,f)*(1-sstep(0.7,1.0,np.sqrt((w/0.056)**2+((u-0.066)/0.09)**2)))*(1-sstep(0.0,0.02,np.abs(f)-0.03)))
    return out*sstep(0.3,0.6,ear)
def bib(k):
    hw=np.interp(Y,[0.20,0.27,0.38,0.52,0.62,0.70,0.745,0.80],[0.10,0.165,0.185,0.175,0.13,0.07,0.0,0.0])*k
    zf=0.215+0.62*np.clip(Y-0.30,0,1); return (1-sstep(-0.012,0.012,X-hw+jit*0.7))*sstep(-0.03,0.03,Z-zf+jit)*(1-sstep(0.3,0.6,ear))*sstep(0.0,0.012,hw)
def belly(wide,back):
    return (1-sstep(wide-0.02,wide+0.02,X+jit*0.5))*sstep(0.46,0.38,Y+jit*0.3)*sstep(back-0.06,back+0.04,Z)*sstep(0.52,0.42,Z)
def muzzle(top,slope):
    # an upside-down V from the nose bridge: everything on the front of the face below the line is white
    line=top-slope*qx; return sstep(0.165,0.205,qz+jit*0.3)*sstep(0.012,-0.012,qy-line+jit*0.5)*sstep(0.3,0.6,head+0.4*sstep(0.62,0.70,Y))
def socks(fy,by):
    return np.maximum(sstep(0.3,0.6,fore)*(1-sstep(fy-0.02,fy+0.02,Y+jit)),sstep(0.3,0.6,hind)*(1-sstep(by-0.02,by+0.02,Y+jit)))
def tabby(dark,base,contrast=1.0):
    """mackerel tabby: rings round the body, bars on the legs, rings down the tail, lines on the forehead and cheeks"""
    n=0.35*vnoise(p,9)+0.15*vnoise(p,23)
    body=(Z+0.30*(0.56-Y))/0.105+n
    legs=Y/0.07+n*0.8
    tl=tt*9.5+n*0.5
    fore_h=q[:,0]/0.032+0.6*n
    cheek=(qy+0.55*qx)/0.034+n
    lw=np.clip(fore+hind,0,1)*(1-sstep(0.55,0.70,Y)); hw=np.clip(head,0,1); tw=np.clip(tail,0,1)
    top=sstep(1.06,1.12,qy)*sstep(0.0,0.1,qz+0.12)                                      # the forehead, above the eyes
    ph=body*(1-lw-hw-tw).clip(0,1)+legs*lw+tl*tw+(fore_h*top+cheek*(1-top))*hw
    s=0.5+0.5*np.sin(2*np.pi*ph); stripe=sstep(0.62-0.2*contrast,0.88,s)
    dorsal=(1-sstep(0.015,0.05,X+jit*0.5))*sstep(0.60,0.66,Y)*(1-hw)*(1-tw)               # the dark line down the spine
    stripe=np.maximum(stripe,dorsal*0.9); stripe=np.maximum(stripe,(tt>0.92)*tw)          # and a dark tail tip
    col=base[None,:]*(1-stripe[:,None])+dark[None,:]*stripe[:,None]
    return col*(0.88+0.24*grain[:,None])
def blend(a,b,w): return a*(1-w[:,None])+b[None,:]*w[:,None] if b.ndim==1 else a*(1-w[:,None])+b*w[:,None]
BLACK=np.array([0.070,0.064,0.063]); WHITE=np.array([1.0,0.985,0.96]); PINK=np.array([0.78,0.52,0.50]); EARDK=np.array([0.17,0.125,0.12])
def tux():
    w=np.maximum.reduce([muzzle(0.998,0.50),bib(1.25),belly(0.13,-0.30),socks(0.31,0.14)])
    col=blend(np.tile(BLACK,(len(p),1)),WHITE,w); return blend(col,EARDK,inner_ear()*(1-w))
def floofy():
    cap=sstep(1.085,1.12,qy+jit*0.8+0.10*sstep(0.10,0.0,qz))*sstep(-0.10,0.0,qz+0.05)*(1-sstep(0.15,0.19,qx+jit))   # over the top of her head, down to just above her eyes
    blaze=(1-sstep(0.010,0.020,qx+jit*0.3))*sstep(1.20,1.14,qy)*sstep(0.12,0.18,qz)                                   # a white line up the middle
    patch=np.maximum(np.clip(cap*(1-blaze),0,1),sstep(0.3,0.6,ear))*sstep(0.3,0.6,head+ear)
    dk=tabby(np.array([0.11,0.088,0.072]),np.array([0.46,0.38,0.30]),1.2)
    col=blend(np.tile(WHITE,(len(p),1)),dk,patch); return blend(col,PINK,inner_ear())
def spidey():
    w=np.maximum.reduce([muzzle(1.07,0.95),bib(1.35),belly(0.15,-0.36),socks(0.34,0.22)])
    tb=tabby(np.array([0.20,0.19,0.18]),np.array([0.56,0.54,0.51]),0.8)
    col=blend(tb,WHITE,w); return blend(col,PINK,inner_ear()*(1-w))
if __name__!="dbg":
  for name,fn in (('tux',tux),('floofy',floofy),('spidey',spidey)):
    col=np.zeros((S,S,3)); col[mask]=fn(); ind=ndimage.distance_transform_edt(~mask,return_distances=False,return_indices=True); col=col[ind[0],ind[1]]
    out=os.path.join(FUR,'coat_%s.jpg'%name); Image.fromarray(np.clip(col*255+0.5,0,255).astype(np.uint8),'RGB').save(out,quality=90,optimize=True); print(out,os.path.getsize(out))
