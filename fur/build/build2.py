# Sculpts Mitzy standing, on the skeleton from rig.json, as one smooth surface under the fur.
# Writes the mesh (with four bone weights a vertex), fur length, fur flow, her coat map, whiskers and the rig for the page.
import numpy as np, json, sys, time
from skimage import measure
import trimesh, fast_simplification, xatlas
from scipy import ndimage
from PIL import Image
OUT='/home/claude/mahhh-news/fur/'
TARGET=int(sys.argv[1]) if len(sys.argv)>1 else 14000
RIG=json.load(open('/home/claude/catbuild/rig.json')); BN=RIG['names']; BI={n:i for i,n in enumerate(BN)}; BP=np.array(RIG['pos']); BT=np.array(RIG['tip'])
def smin(a,b,k): h=np.clip(0.5+0.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r): q=(p-np.array(c))/np.array(r); l=np.linalg.norm(q,axis=1); return (l-1)*min(r)
def segdist(p,a,b):
    a=np.array(a,float); b=np.array(b,float); ab=b-a; t=np.clip(((p-a)@ab)/max(ab@ab,1e-12),0,1); return np.linalg.norm(p-(a+t[:,None]*ab),axis=1),t
def cap(p,a,b,ra,rb=None): d,t=segdist(p,a,b); rb=ra if rb is None else rb; return d-(ra+(rb-ra)*t)
def norm(v): v=np.array(v,float); return v/np.linalg.norm(v)
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def vnoise(p,f):
    q=p*f; return (np.sin(q[:,0]*1.7+np.sin(q[:,1]*2.3+1.3)*1.5)*np.sin(q[:,1]*1.9+np.sin(q[:,2]*2.1)*1.4)*np.sin(q[:,2]*1.6+np.sin(q[:,0]*2.7+0.7)*1.6))
# ---- the head, sculpted in its own space (as approved on the sitting build) and set on the head bone
HOFF=np.array([0.0,-0.235,0.55])
HEAD_C=np.array([0,1.035,0.14]); NOSE=np.array([0,0.972,0.336]); EYE=[np.array([0.090*s,1.060,0.236]) for s in (1,-1)]; EYE_R=0.066
EAR={}
for s in (1,-1):
    u=norm([0.42*s,1,-0.10]); f=norm([0.50*s,-0.06,1]); f=norm(f-u*(f@u)); w=np.cross(u,f); EAR[s]=dict(b=np.array([0.135*s,1.118,0.095]),u=u,f=f,w=w)
EAR_H=0.185; EAR_W=0.086
def ear_local(q,s): e=EAR[s]; r=q-e['b']; return r@e['w'],r@e['u'],r@e['f']
def ear_d(q,s):
    w,u,f=ear_local(q,s); t=np.clip(u/EAR_H,0,1); half=EAR_W*(1-t)**0.85+0.004
    d2=np.maximum(np.maximum(np.abs(w)-half,-u-0.05),u-EAR_H); th=0.017*(1-0.55*t)+0.006
    d=np.where(d2>0,np.sqrt(np.maximum(d2,0)**2+f**2)-th,np.maximum(np.abs(f)-th,d2))
    cup=(np.sqrt((w/0.054)**2+((u-0.062)/0.085)**2+((f-0.030)/0.026)**2)-1)*0.026
    return smax(d,-cup,0.012)
def head_d(q):
    h=ell(q,HEAD_C,[0.198,0.156,0.165])
    for s in (1,-1):
        h=smin(h,ell(q,[0.128*s,0.968,0.160],[0.112,0.098,0.108]),0.05)
        h=smin(h,ell(q,[0.080*s,1.104,0.222],[0.064,0.034,0.045]),0.04)
    h=smin(h,ell(q,[0,0.952,0.268],[0.094,0.062,0.064]),0.04)
    for s in (1,-1): h=smin(h,ell(q,[0.042*s,0.944,0.305],[0.047,0.040,0.041]),0.022)
    h=smin(h,ell(q,[0,0.904,0.258],[0.046,0.038,0.045]),0.03)
    h=smin(h,ell(q,[0,1.015,0.262],[0.038,0.065,0.056]),0.04)
    for c in EYE: h=smax(h,-(np.linalg.norm(q-c,axis=1)-EYE_R*0.99),0.004)
    return h
# ---- the body, around the skeleton's joints (left side; the right is mirrored)
J=lambda n: BP[BI[n]].copy()
HIP=J('thighL'); KNEE=J('shinL'); KNEE[0]=0.163; ANK=J('footL'); SHO=J('armL'); ELB=J('foreL'); WRI=J('pawL')
TAILJ=[BP[BI['tail%d'%k]] for k in range(1,9)]+[BT[BI['tail8']]]; TAILJ=[np.array([0.0,t[1],t[2]]) for t in TAILJ]
def mirror(fn): return lambda p: np.minimum(fn(p),fn(p*np.array([-1,1,1])))
def tail_d(p):
    d=np.full(len(p),9.0); n=len(TAILJ)-1
    for i in range(n): d=np.minimum(d,cap(p,TAILJ[i],TAILJ[i+1],0.047-0.017*i/n,0.047-0.017*(i+1)/n))
    return d
def tail_param(p):
    best=np.full(len(p),9.0); tan=np.zeros((len(p),3)); tt=np.zeros(len(p)); n=len(TAILJ)-1
    for i in range(n):
        d,t=segdist(p,TAILJ[i],TAILJ[i+1]); m=d<best; ab=TAILJ[i+1]-TAILJ[i]; best[m]=d[m]; tan[m]=ab/np.linalg.norm(ab); tt[m]=(i+t[m])/n
    return tan,tt
def parts(p):
    P={}; q=p-HOFF
    P['rump']=ell(p,[0,0.555,-0.36],[0.180,0.185,0.19])
    P['torso']=smin(cap(p,[0,0.555,-0.30],[0,0.55,0.22],0.178,0.172),ell(p,[0,0.50,-0.04],[0.170,0.185,0.30]),0.06)
    P['chest']=ell(p,[0,0.525,0.275],[0.160,0.195,0.165])
    P['neck']=cap(p,[0,0.585,0.31],[0,0.775,0.60],0.125,0.118)
    P['head']=head_d(q); P['ear']=np.minimum(ear_d(q,1),ear_d(q,-1))
    P['thigh']=mirror(lambda p: smin(ell(p,[HIP[0]-0.005,0.415,-0.385],[0.082,0.165,0.125]),cap(p,HIP,KNEE,0.085,0.058),0.04))(p)
    P['shin']=mirror(lambda p: cap(p,KNEE,[ANK[0],0.035,ANK[2]+0.012],0.055,0.040))(p)
    P['foot']=mirror(lambda p: ell(p,[ANK[0],0.036,ANK[2]+0.062],[0.050,0.040,0.086]))(p)
    P['arm']=mirror(lambda p: cap(p,[SHO[0],0.45,SHO[2]],ELB,0.066,0.050))(p)
    P['fore']=mirror(lambda p: cap(p,ELB,[WRI[0],0.04,WRI[2]],0.049,0.042))(p)
    P['paw']=mirror(lambda p: ell(p,[WRI[0],0.036,WRI[2]+0.040],[0.050,0.040,0.076]))(p)
    P['tail']=tail_d(p)
    return P
def sdf(p):
    P=parts(p); d=smin(P['rump'],P['torso'],0.08); d=smin(d,P['chest'],0.08); d=smin(d,P['neck'],0.07); d=smin(d,P['head'],0.05); d=smin(d,P['ear'],0.022)
    d=smin(d,P['thigh'],0.06); d=smin(d,P['shin'],0.035); d=smin(d,P['foot'],0.028); d=smin(d,P['arm'],0.05); d=smin(d,P['fore'],0.03); d=smin(d,P['paw'],0.026); d=smin(d,P['tail'],0.04)
    return np.maximum(d,-p[:,1])
def region(p,nrm):
    """fur length (in units of the base hair length) and the way the fur lies"""
    P=parts(p); n=len(p); q=p-HOFF; x=p[:,0]; y=p[:,1]; z=p[:,2]
    wt=lambda k,r=0.03: 1-sstep(0.0,r,P[k])
    headw=wt('head',0.04); earw=wt('ear',0.02); tailw=wt('tail',0.05); neckw=wt('neck',0.05)*(1-headw)
    armw=wt('arm',0.03)*sstep(0.0,0.08,0.44-y); forew=wt('fore',0.03); paww=np.maximum(wt('paw',0.02),wt('foot',0.02)); shinw=wt('shin',0.03)*sstep(0.0,0.06,0.30-y); thighw=wt('thigh',0.04)
    L=np.full(n,1.0)
    L=L+0.18*sstep(0.50,0.36,y)-0.10*sstep(0.66,0.74,y)                                  # longer along the flanks and belly, neater along the top of the back
    front=sstep(0.22,0.40,z)*sstep(0.74,0.60,y); L=L+0.42*front                           # the chest ruff
    L=L*(1-neckw)+1.38*neckw
    L=L*(1-thighw)+(1.22-0.25*sstep(0.34,0.20,y))*thighw                                 # britches
    L=L*(1-shinw)+(0.50-0.10*sstep(0.2,0.08,y))*shinw
    L=L*(1-armw)+(0.52+0.38*sstep(0.22,0.44,y))*armw; L=L*(1-forew)+(0.38+0.14*sstep(0.06,0.22,y))*forew
    L=L*(1-paww)+0.26*paww
    df=np.linalg.norm((q-np.array([0,1.005,0.30]))*np.array([1,1.15,1]),axis=1)
    Lh=0.12+0.22*sstep(0.05,0.12,df)+0.50*sstep(0.10,0.18,df)+0.60*sstep(0.16,0.25,df)
    Lh=Lh+0.75*sstep(0.10,0.17,np.abs(q[:,0]))*(1-sstep(1.02,1.09,q[:,1]))*sstep(0.14,0.22,df)
    Lh=np.where(q[:,1]>1.09,np.minimum(Lh,0.50+0.5*sstep(0.0,0.2,0.14-q[:,2])+0.5*sstep(0.10,0.2,np.abs(q[:,0]))),Lh)
    L=L*(1-headw)+Lh*headw
    for c in EYE: L=np.minimum(L,0.06+7.0*np.maximum(np.linalg.norm(q-c,axis=1)-EYE_R-0.006,0))
    L=np.minimum(L,0.03+7.0*np.maximum(np.linalg.norm((q-NOSE)*np.array([1,1.2,1]),axis=1)-0.036,0))
    L=L*(1-earw)+0.30*earw
    tan,tt=tail_param(p); L=L*(1-tailw)+(1.25+0.55*np.sin(np.clip(tt*1.15,0,1)*3.14))*tailw
    L=np.where(y<0.03,np.minimum(L,0.12),L)
    F=np.tile(np.array([0,-0.55,-0.62]),(n,1))
    F=F*(1-front[:,None])+np.array([0,-0.85,0.12])*front[:,None]
    F=F*(1-neckw[:,None])+np.array([0,-0.75,-0.25])*neckw[:,None]
    away=q-NOSE; away/=(np.linalg.norm(away,axis=1)[:,None]+1e-9)
    Fh=away*0.9+np.array([0,-0.42,-0.1])+np.stack([np.sign(q[:,0])*0.45*sstep(0.08,0.16,np.abs(q[:,0]))*(1-sstep(1.03,1.10,q[:,1])),np.zeros(n),np.zeros(n)],1)
    F=F*(1-headw[:,None])+Fh*headw[:,None]
    legw=np.maximum.reduce([armw,forew,shinw]); F=F*(1-legw[:,None])+np.array([0,-0.95,-0.08])*legw[:,None]
    F=F*(1-thighw[:,None])+np.array([0,-0.80,-0.45])*thighw[:,None]
    F=F*(1-paww[:,None])+np.array([0,-0.3,0.6])*paww[:,None]
    F=F*(1-tailw[:,None])+(tan*0.85)*tailw[:,None]
    for s in (1,-1): ew=1-sstep(0.0,0.02,ear_d(q,s)); F=F*(1-ew[:,None])+(EAR[s]['u']*0.8)*ew[:,None]
    F=F-nrm*np.sum(F*nrm,axis=1)[:,None]; D=nrm+F; D/=np.linalg.norm(D,axis=1)[:,None]
    return L,D
# ---- which bones carry each point
BONE_R={'hips':0.20,'spine':0.20,'neck':0.14,'head':0.215,'thighL':0.10,'shinL':0.055,'footL':0.05,'armL':0.07,'foreL':0.05,'pawL':0.05}
def skin(p):
    n=len(p); nb=len(BN); W=np.zeros((n,nb)); sig=0.04; q=p-HOFF
    seg={}
    for i,name in enumerate(BN):
        a=BP[i].copy(); b=BT[i].copy()
        if name=='hips': a=np.array([0,0.585,-0.44])
        if name=='head': a=np.array([0,0.775,0.60]); b=np.array([0,0.79,0.80])
        if name.startswith('ear'): continue
        if name.startswith('tail'): r=0.05
        else: r=BONE_R[name[:-1]+'L' if name[-1] in 'LR' and name not in BONE_R else name]
        if name.startswith('foot'): b=a+np.array([0,0.02,0.13])
        if name.startswith('paw'): b=a+np.array([0,0.02,0.09])
        d,_=segdist(p,a,b); W[:,i]=np.exp(-(np.maximum(0,d-r)/sig)**2)
    # the two sides never share a leg
    for nm in ['thigh','shin','foot','arm','fore','paw']:
        W[p[:,0]<-0.01,BI[nm+'L']]=0; W[p[:,0]>0.01,BI[nm+'R']]=0
    # the tail belongs to the tail, the body to the body
    P=parts(p); dT=P['tail']; dO=np.minimum.reduce([P['rump'],P['torso'],P['thigh']]); tw=sstep(0.0,0.035,dO-dT)
    tl=[BI['tail%d'%k] for k in range(1,9)]; rest=[i for i in range(nb) if i not in tl]
    W[:,tl]*=np.maximum(tw,1e-4)[:,None]*(dT<0.06)[:,None]; W[:,rest]*=(1-tw*(dT<0.06))[:,None]
    W/=np.maximum(W.sum(1,keepdims=True),1e-9)
    # the face is all head, so the eyes and nose stay set in it
    hf=(1-sstep(0.0,0.05,head_d(q)))*sstep(0.0,0.10,q[:,2]); H=np.zeros(nb); H[BI['head']]=1; W=W*(1-hf[:,None])+H[None,:]*hf[:,None]
    for s,nm in ((1,'earL'),(-1,'earR')):
        wl,ul,fl=ear_local(q,s); ew=(1-sstep(0.0,0.03,ear_d(q,s)))*sstep(0.005,0.05,ul); E=np.zeros(nb); E[BI[nm]]=1; W=W*(1-ew[:,None])+E[None,:]*ew[:,None]
    idx=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,idx,1); w[w<0.02]=0; w/=w.sum(1,keepdims=True); return idx.astype(np.float32),w
# ---- her markings
BLACK=np.array([0.070,0.064,0.063]); WHITE=np.array([1.0,0.985,0.96]); TAILC=np.array([0.088,0.076,0.072]); EARIN=np.array([0.17,0.125,0.12])
def coat(p):
    P=parts(p); n=len(p); q=p-HOFF; jit=0.012*vnoise(p,55)+0.02*vnoise(p,17)
    x=q[:,0]; y=q[:,1]; z=q[:,2]; ax=np.abs(x); w=np.zeros(n)
    c,s_=np.cos(0.30),np.sin(0.30); dx=ax-0.062; dy=y-0.942; rx=dx*c+dy*s_; ry=-dx*s_+dy*c       # the moustache
    m=1-sstep(0.85,1.15,np.sqrt((rx/0.070)**2+(ry/0.037)**2)+jit*3)
    m=np.maximum(m,1-sstep(0.8,1.2,np.sqrt(((ax-0.124)/0.034)**2+((y-0.950)/0.026)**2)+jit*8))
    m=np.maximum(m,1-sstep(0.8,1.2,np.sqrt((x/0.034)**2+((y-0.930)/0.017)**2)+jit*6))
    m*=sstep(0.19,0.23,z)*sstep(0.900,0.912,y+jit*0.4); m*=1-(1-sstep(0.024,0.034,ax+jit*0.5))*sstep(0.952,0.962,y)
    m*=1-sstep(0.0,0.03,P['head']); w=np.maximum(w,m)
    X=np.abs(p[:,0]); Y=p[:,1]; Z=p[:,2]
    hw=np.interp(Y,[0.20,0.27,0.38,0.52,0.62,0.70,0.745],[0.10,0.165,0.185,0.175,0.13,0.07,0.0])   # the bib: throat, chest front, down between the front legs
    zf=0.215+0.62*np.clip(Y-0.30,0,1)
    b=(1-sstep(-0.012,0.012,X-hw+jit*0.7))*sstep(-0.03,0.03,Z-zf+jit)
    under=(1-sstep(0.09,0.13,X+jit*0.5))*sstep(0.44,0.36,Y)*sstep(-0.16,0.0,Z)*sstep(0.50,0.40,Z)       # and back along the belly a little
    b=np.maximum(b,under)
    wedge=(1-sstep(-0.008,0.008,X-0.075*np.clip((Y-0.50)/0.20,0,1)+jit))*sstep(0.50,0.54,Y)*sstep(0.30,0.36,Z)   # the black wedge down her throat
    b*=1-wedge; b*=sstep(0.0,0.03,P['head']-0.0)
    w=np.maximum(w,b)
    w=np.maximum(w,(1-sstep(0.0,0.03,np.minimum(P['paw'],P['fore'])))*(1-sstep(0.11,0.15,Y+jit)))    # front mitts
    w=np.maximum(w,(1-sstep(0.0,0.03,np.minimum(P['foot'],P['shin'])))*(1-sstep(0.065,0.095,Y+jit)))  # back toes
    col=BLACK[None,:]*(1-w[:,None])+WHITE[None,:]*w[:,None]
    tw=(1-sstep(0.0,0.05,P['tail']))*(1-w); col=col*(1-tw[:,None])+TAILC[None,:]*tw[:,None]
    for s in (1,-1):
        wl,ul,fl=ear_local(q,s); ein=(1-sstep(0.0,0.012,ear_d(q,s)))*sstep(0.004,0.014,fl)*(1-sstep(0.7,1.0,np.sqrt((wl/0.056)**2+((ul-0.066)/0.09)**2)))
        col=col*(1-ein[:,None])+EARIN[None,:]*ein[:,None]
    return col
if __name__=='__main__':
    t0=time.time(); vox=0.011; lo=np.array([-0.44,-0.04,-0.98]); hi=np.array([0.44,1.76,1.02]); shape=np.ceil((hi-lo)/vox).astype(int)+1
    gx,gy,gz=[lo[i]+vox*np.arange(shape[i]) for i in range(3)]; G=np.stack(np.meshgrid(gx,gy,gz,indexing='ij'),-1).reshape(-1,3)
    D=np.concatenate([sdf(G[i:i+300000]) for i in range(0,len(G),300000)]).reshape(shape)
    v,f,_,_=measure.marching_cubes(D,0.0,spacing=(vox,vox,vox)); v=v+lo; print('marching cubes',len(v),len(f),round(time.time()-t0,1),'s')
    for tc in [TARGET,TARGET+2,TARGET+4,TARGET-2,TARGET+6,TARGET+10,TARGET-6]:
        v2,f2=fast_simplification.simplify(v.astype(np.float32),f.astype(np.int32),target_count=tc,agg=5)
        m=trimesh.Trimesh(v2,f2,process=True); m.remove_unreferenced_vertices(); comps=m.split(only_watertight=False); m=max(comps,key=lambda c:len(c.faces))
        if not m.is_watertight: trimesh.repair.fill_holes(m)
        if m.is_watertight: break
    print('pieces',[len(c.faces) for c in comps],'target',tc)
    trimesh.repair.fix_normals(m); v=np.asarray(m.vertices,float); f=np.asarray(m.faces)
    e=1e-3; g=np.stack([sdf(v+np.eye(3)[i]*e)-sdf(v-np.eye(3)[i]*e) for i in range(3)],1); nrm=g/(np.linalg.norm(g,axis=1)[:,None]+1e-12)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); flip=np.sum(fn*(nrm[f[:,0]]+nrm[f[:,1]]+nrm[f[:,2]]),axis=1)<0; f[flip]=f[flip][:,[0,2,1]]
    print('mesh',len(v),'verts',len(f),'tris  watertight',m.is_watertight,' flipped',int(flip.sum()))
    L,Dr=region(v,nrm); SI,SW=skin(v)
    atlas=xatlas.Atlas(); atlas.add_mesh(v.astype(np.float32),f.astype(np.uint32)); po=xatlas.PackOptions(); po.padding=6; po.resolution=1024; atlas.generate(pack_options=po)
    vmap,idx,uv=atlas[0]; V=v[vmap]; N=nrm[vmap]; Lm=L[vmap]; Dm=Dr[vmap]; BIx=SI[vmap]; BW=SW[vmap]
    a3=0.5*np.linalg.norm(np.cross(V[idx[:,1]]-V[idx[:,0]],V[idx[:,2]]-V[idx[:,0]]),axis=1); e1=uv[idx[:,1]]-uv[idx[:,0]]; e2=uv[idx[:,2]]-uv[idx[:,0]]; a2=0.5*np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0])
    wpu=float(np.sqrt(a3.sum()/a2.sum())); print('atlas verts',len(V),'charts',atlas.chart_count,'world per uv',round(wpu,3),'area',round(a3.sum(),2))
    S=1024; posmap=np.zeros((S,S,3)); mask=np.zeros((S,S),bool); px=uv*S
    for t in idx:
        a,b,c=px[t]; x0=int(max(0,np.floor(min(a[0],b[0],c[0]))-1)); x1=int(min(S-1,np.ceil(max(a[0],b[0],c[0]))+1)); y0=int(max(0,np.floor(min(a[1],b[1],c[1]))-1)); y1=int(min(S-1,np.ceil(max(a[1],b[1],c[1]))+1))
        xs,ys=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0,y1+1)+0.5); den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den)<1e-12: continue
        w0=((b[1]-c[1])*(xs-c[0])+(c[0]-b[0])*(ys-c[1]))/den; w1=((c[1]-a[1])*(xs-c[0])+(a[0]-c[0])*(ys-c[1]))/den; w2=1-w0-w1; ins=(w0>=-0.02)&(w1>=-0.02)&(w2>=-0.02)
        if not ins.any(): continue
        P3=w0[...,None]*V[t[0]]+w1[...,None]*V[t[1]]+w2[...,None]*V[t[2]]; yy=(ys[ins]-0.5).astype(int); xx=(xs[ins]-0.5).astype(int); posmap[yy,xx]=P3[ins]; mask[yy,xx]=True
    col=np.zeros((S,S,3)); col[mask]=coat(posmap[mask]); ind=ndimage.distance_transform_edt(~mask,return_distances=False,return_indices=True); col=col[ind[0],ind[1]]
    Image.fromarray(np.clip(col*255+0.5,0,255).astype(np.uint8),'RGB').save(OUT+'mitzy_coat.png',optimize=True)
    data=np.concatenate([V,N,Dm,uv,Lm[:,None],BIx,BW],1).astype(np.float32); assert len(V)<65536 and data.shape[1]==20
    with open(OUT+'mitzy.bin','wb') as fh: fh.write(data.tobytes()); fh.write(idx.astype(np.uint16).tobytes())
    rng=np.random.default_rng(5); hairs=[]; HB=BI['head']
    def root(x,y):
        zs=np.linspace(0.5,0.1,400); d=head_d(np.stack([np.full(400,x),np.full(400,y),zs],1)); k=int(np.argmax(d<0)); return np.array([x,y,zs[max(k-1,0)]-0.004])
    def strand(r,d0,Lw,droop,back,c,wd,n=18,b=HB):
        d0=norm(d0); t=np.linspace(0,1,n)[:,None]; Pp=r+d0*Lw*t+np.array([0,-1,0])*Lw*droop*t*t+np.array([0,0,-1])*Lw*back*t*t+HOFF; hairs.append(dict(p=np.round(Pp,4).tolist(),c=c,w=wd,b=b))
    for s in (1,-1):
        for i in range(4):
            for j in range(3):
                r=root(s*(0.040+0.017*j),0.954-0.012*i+0.003*j+rng.uniform(-0.002,0.002))
                strand(r,[s*1.0,0.16-0.11*i+rng.uniform(-0.03,0.03),0.26-0.07*j],0.27+0.06*j-0.025*abs(i-1.5)+rng.uniform(-0.02,0.02),0.20+0.05*i,0.16,[0.98,0.98,0.96],1.5)
        for k in range(3):
            r=root(s*(0.062+0.013*k),1.110+0.002*k); strand(r,[s*(0.55+0.22*k),0.85,0.35],0.15-0.02*k,0.04,0.45,[0.95,0.95,0.93],1.0)
        e=EAR[s]
        for k in range(8):
            wl=rng.uniform(-0.035,0.035); r=e['b']+e['w']*wl+e['u']*(0.025+0.045*rng.random())+e['f']*0.012
            strand(r,e['u']*0.75+e['f']*0.55+e['w']*wl*9,0.085+0.05*rng.random(),0.05,0.0,[0.74,0.72,0.70],1.15,8,BI['earL'] if s==1 else BI['earR'])
    rig=dict(RIG); pos=[list(x) for x in RIG['pos']]; tip=[list(x) for x in RIG['tip']]
    for s,nm in ((1,'earL'),(-1,'earR')):
        b=(EAR[s]['b']+HOFF); pos[BI[nm]]=b.round(5).tolist(); tip[BI[nm]]=(b+EAR[s]['u']*EAR_H).round(5).tolist()
    rig['pos']=pos; rig['tip']=tip
    meta=dict(hairs=hairs,rig=rig,nv=int(len(V)),nt=int(len(idx)),stride=20,worldPerUv=wpu,noiseScale=768*wpu/256,eyes=[(c+HOFF).tolist() for c in EYE],eyeR=EYE_R,nose=(NOSE+HOFF).tolist(),
              crown=(np.array([0.006,1.222,0.105])+HOFF).tolist(),headCentre=(HEAD_C+HOFF).tolist(),
              ears=[dict(b=(EAR[s]['b']+HOFF).tolist(),u=EAR[s]['u'].tolist(),f=EAR[s]['f'].tolist(),w=EAR[s]['w'].tolist()) for s in (1,-1)])
    json.dump(meta,open(OUT+'mitzy.json','w'))
    nw=(BW>0).sum(1); print('bones per vertex',np.bincount(nw)[1:],' fur length',round(float(Lm.min()),2),round(float(Lm.max()),2),' done',round(time.time()-t0,1),'s  json',round(len(json.dumps(meta))/1024),'KB')
