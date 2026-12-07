# Sculpts Mitzy's body under the fur as one smooth surface, then writes the mesh, fur length, fur flow and coat map for the page.
import numpy as np, json, sys, time
from skimage import measure
import trimesh, fast_simplification, xatlas
from scipy import ndimage
from PIL import Image
OUT='/home/claude/mahhh-news/fur/'
TARGET=int(sys.argv[1]) if len(sys.argv)>1 else 12000
def smin(a,b,k): h=np.clip(0.5+0.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r): q=(p-np.array(c))/np.array(r); l=np.linalg.norm(q,axis=1); return (l-1)*min(r)          # good enough near the surface
def cap(p,a,b,ra,rb=None):
    a=np.array(a,float); b=np.array(b,float); rb=ra if rb is None else rb; ab=b-a; t=np.clip(((p-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(p-(a+t[:,None]*ab),axis=1)-(ra+(rb-ra)*t)
def norm(v): v=np.array(v,float); return v/np.linalg.norm(v)
TAIL=np.array([[0.0,0.10,-0.40],[0.30,0.095,-0.36],[0.48,0.09,-0.10],[0.45,0.09,0.22],[0.27,0.09,0.42],[0.03,0.085,0.47]])
def tail_d(p):
    d=np.full(len(p),9.0); n=len(TAIL)-1
    for i in range(n): d=np.minimum(d,cap(p,TAIL[i],TAIL[i+1],0.062-0.022*i/n,0.062-0.022*(i+1)/n))
    return d
def tail_param(p):   # nearest point along the tail: tangent and 0..1 position
    best=np.full(len(p),9.0); tan=np.zeros((len(p),3)); tt=np.zeros(len(p)); n=len(TAIL)-1
    for i in range(n):
        a,b=TAIL[i],TAIL[i+1]; ab=b-a; t=np.clip(((p-a)@ab)/(ab@ab),0,1); d=np.linalg.norm(p-(a+t[:,None]*ab),axis=1); m=d<best
        best[m]=d[m]; tan[m]=ab/np.linalg.norm(ab); tt[m]=(i+t[m])/n
    return tan,tt
EAR={}
for s in (1,-1):
    u=norm([0.42*s,1,-0.10]); f=norm([0.50*s,-0.06,1]); f=norm(f-u*(f@u)); w=np.cross(u,f); EAR[s]=dict(b=np.array([0.135*s,1.118,0.095]),u=u,f=f,w=w)
EAR_H=0.185; EAR_W=0.086
def ear_local(p,s): e=EAR[s]; q=p-e['b']; return q@e['w'],q@e['u'],q@e['f']
def ear_d(p,s):
    w,u,f=ear_local(p,s); t=np.clip(u/EAR_H,0,1); half=EAR_W*(1-t)**0.85+0.004
    d2=np.maximum(np.maximum(np.abs(w)-half,-u-0.05),u-EAR_H); th=0.017*(1-0.55*t)+0.006
    d=np.where(d2>0,np.sqrt(np.maximum(d2,0)**2+f**2)-th,np.maximum(np.abs(f)-th,d2))
    cup=(np.sqrt((w/0.054)**2+((u-0.062)/0.085)**2+((f-0.030)/0.026)**2)-1)*0.026
    return smax(d,-cup,0.012)
HEAD_C=np.array([0,1.035,0.14]); NOSE=np.array([0,0.972,0.336]); EYE=[np.array([0.090*s,1.060,0.236]) for s in (1,-1)]; EYE_R=0.066
def parts(p):
    P={}
    P['rump']=ell(p,[0,0.27,-0.10],[0.31,0.27,0.34]); P['torso']=ell(p,[0,0.50,0.00],[0.245,0.34,0.25]); P['chest']=ell(p,[0,0.69,0.09],[0.19,0.24,0.185])
    P['thigh']=np.minimum(ell(p,[0.215,0.22,0.03],[0.13,0.20,0.20]),ell(p,[-0.215,0.22,0.03],[0.13,0.20,0.20]))
    P['neck']=cap(p,[0,0.80,0.10],[0,0.96,0.12],0.15,0.15)
    h=ell(p,HEAD_C,[0.198,0.156,0.165])
    for s in (1,-1):
        h=smin(h,ell(p,[0.128*s,0.968,0.160],[0.112,0.098,0.108]),0.05)       # cheeks
        h=smin(h,ell(p,[0.080*s,1.104,0.222],[0.064,0.034,0.045]),0.04)    # brow
    h=smin(h,ell(p,[0,0.952,0.268],[0.094,0.062,0.064]),0.04)               # muzzle
    for s in (1,-1): h=smin(h,ell(p,[0.042*s,0.944,0.305],[0.047,0.040,0.041]),0.022)   # whisker pads
    h=smin(h,ell(p,[0,0.904,0.258],[0.046,0.038,0.045]),0.03)               # chin
    h=smin(h,ell(p,[0,1.015,0.262],[0.038,0.065,0.056]),0.04)                # nose bridge
    for s,c in zip((1,-1),EYE): h=smax(h,-(np.linalg.norm(p-c,axis=1)-EYE_R*0.99),0.004)   # sockets
    P['head']=h
    P['ear']=np.minimum(ear_d(p,1),ear_d(p,-1))
    P['leg']=np.minimum(cap(p,[0.085,0.56,0.15],[0.078,0.10,0.265],0.070,0.050),cap(p,[-0.085,0.56,0.15],[-0.078,0.10,0.265],0.070,0.050))
    P['paw']=np.minimum(ell(p,[0.078,0.047,0.315],[0.060,0.046,0.085]),ell(p,[-0.078,0.047,0.315],[0.060,0.046,0.085]))
    P['foot']=np.minimum(ell(p,[0.215,0.042,0.20],[0.062,0.042,0.11]),ell(p,[-0.215,0.042,0.20],[0.062,0.042,0.11]))
    P['tail']=tail_d(p)
    return P
def sdf(p):
    P=parts(p); d=smin(P['rump'],P['torso'],0.10); d=smin(d,P['chest'],0.09); d=smin(d,P['thigh'],0.08); d=smin(d,P['neck'],0.07); d=smin(d,P['head'],0.045)
    d=smin(d,P['ear'],0.022); d=smin(d,P['leg'],0.04); d=smin(d,P['paw'],0.025); d=smin(d,P['foot'],0.035); d=smin(d,P['tail'],0.05)
    return np.maximum(d,-(p[:,1]+0.0))                                        # flat on the ground
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def vnoise(p,f):   # cheap smooth 3D noise, -1..1
    q=p*f; return (np.sin(q[:,0]*1.7+np.sin(q[:,1]*2.3+1.3)*1.5)*np.sin(q[:,1]*1.9+np.sin(q[:,2]*2.1)*1.4)*np.sin(q[:,2]*1.6+np.sin(q[:,0]*2.7+0.7)*1.6))
def region(p,nrm):
    """fur length (in units of the base hair length), fur flow, and soft part weights"""
    P=parts(p); n=len(p)
    wt=lambda k,r=0.03: 1-sstep(0.0,r,P[k])
    tailw=wt('tail',0.05); earw=wt('ear',0.02); legw=wt('leg',0.03)*sstep(0.0,0.06,0.52-p[:,1]); paww=np.maximum(wt('paw',0.02),wt('foot',0.02)); headw=wt('head',0.04)
    L=np.full(n,1.0)
    L=np.where(p[:,1]>0.55,1.0+0.45*sstep(0.55,0.8,p[:,1]),L)                      # ruff grows toward the neck
    df=np.linalg.norm((p-np.array([0,1.005,0.30]))*np.array([1,1.15,1]),axis=1)      # distance from the middle of the face
    Lh=0.12+0.22*sstep(0.05,0.12,df)+0.50*sstep(0.10,0.18,df)+0.60*sstep(0.16,0.25,df)
    Lh=Lh+0.75*sstep(0.10,0.17,np.abs(p[:,0]))*(1-sstep(1.02,1.09,p[:,1]))*sstep(0.14,0.22,df)
    Lh=np.where(p[:,1]>1.09,np.minimum(Lh,0.50+0.5*sstep(0.0,0.2,0.14-p[:,2])+0.5*sstep(0.10,0.2,np.abs(p[:,0]))),Lh)  # forehead and crown stay neat
    L=L*(1-headw)+Lh*headw
    for c in EYE: L=np.minimum(L,0.06+7.0*np.maximum(np.linalg.norm(p-c,axis=1)-EYE_R-0.006,0))
    L=np.minimum(L,0.03+7.0*np.maximum(np.linalg.norm((p-NOSE)*np.array([1,1.2,1]),axis=1)-0.036,0))
    L=L*(1-legw)+(0.45+0.4*sstep(0.1,0.5,p[:,1]))*legw
    L=L*(1-paww)+0.26*paww
    L=L*(1-earw)+0.30*earw
    tan,tt=tail_param(p); L=L*(1-tailw)+(1.55+0.25*np.sin(tt*3.14))*tailw
    L=np.where(p[:,1]<0.03,np.minimum(L,0.12),L); L=L*(0.9+0.1*sstep(-0.9,0.2,nrm[:,1]))
    # flow: which way the fur lies
    F=np.tile(np.array([0,-0.75,-0.12]),(n,1))
    away=p-NOSE; away/= (np.linalg.norm(away,axis=1)[:,None]+1e-9); Fh=away*0.9+np.array([0,-0.42,-0.1])+np.stack([np.sign(p[:,0])*0.45*sstep(0.08,0.16,np.abs(p[:,0]))*(1-sstep(1.03,1.10,p[:,1])),np.zeros(n),np.zeros(n)],1); F=F*(1-headw[:,None])+Fh*headw[:,None]
    F=F*(1-tailw[:,None])+(tan*0.9+np.array([0,-0.25,0]))*tailw[:,None]
    F=F*(1-legw[:,None])+np.array([0,-0.95,0.1])*legw[:,None]; F=F*(1-paww[:,None])+np.array([0,-0.3,0.6])*paww[:,None]
    for s in (1,-1): ew=1-sstep(0.0,0.02,ear_d(p,s)); F=F*(1-ew[:,None])+(EAR[s]['u']*0.8)*ew[:,None]
    F=F-nrm*np.sum(F*nrm,axis=1)[:,None]; D=nrm+F; D/=np.linalg.norm(D,axis=1)[:,None]
    return L,D
HEAD_PIV=np.array([0.0,0.86,0.08]); ROOT_PIV=np.array([0.0,0.0,-0.05])
def skin(p):
    P=parts(p); n=len(p); y=p[:,1]; z=p[:,2]
    b0=np.zeros(n); b1=np.ones(n); w=sstep(0.83,0.99,y+0.12*(z-0.05))
    for s,bi in ((1,2),(-1,3)):
        wl,ul,fl=ear_local(p,s); ew=(1-sstep(0.0,0.03,ear_d(p,s)))*sstep(0.005,0.05,ul)
        m=ew>0.01; b0[m]=1; b1[m]=bi; w[m]=ew[m]
    dT=P['tail']; dO=np.minimum.reduce([P['rump'],P['torso'],P['chest'],P['thigh'],P['leg'],P['paw'],P['foot']])
    tw=sstep(0.006,0.036,dO-dT); tan,tt=tail_param(p)
    seg=tt*5; i=np.minimum(4,np.floor(seg)); f=seg-i; j=np.minimum(4,i+1)
    m=tw>0.02; full=m&(tw>0.98); part=m&~full
    b0[full]=4+i[full]; b1[full]=4+j[full]; w[full]=f[full]
    b0[part]=0; b1[part]=4+i[part]; w[part]=tw[part]
    return b0,b1,w
BLACK=np.array([0.070,0.064,0.063]); WHITE=np.array([1.0,0.985,0.96]); TAILC=np.array([0.088,0.076,0.072]); EARIN=np.array([0.17,0.125,0.12])
def coat(p):
    """her markings: black coat, white moustache, black chin and throat wedge, white bib and mitts"""
    P=parts(p); n=len(p); x=p[:,0]; y=p[:,1]; z=p[:,2]; ax=np.abs(x); jit=0.012*vnoise(p,55)+0.02*vnoise(p,17)
    w=np.zeros(n)
    # moustache: a patch on each whisker pad, inner end high beside the nose, outer end feathering out, joined under the nose
    c,s_=np.cos(0.30),np.sin(0.30); dx=ax-0.062; dy=y-0.942; rx=dx*c+dy*s_; ry=-dx*s_+dy*c
    m=1-sstep(0.85,1.15,np.sqrt((rx/0.070)**2+(ry/0.037)**2)+jit*3)
    m=np.maximum(m,1-sstep(0.8,1.2,np.sqrt(((ax-0.124)/0.034)**2+((y-0.950)/0.026)**2)+jit*8))
    m=np.maximum(m,1-sstep(0.8,1.2,np.sqrt((x/0.034)**2+((y-0.930)/0.017)**2)+jit*6))
    m*=sstep(0.19,0.23,z)*sstep(0.900,0.912,y+jit*0.4)                                       # front of the muzzle only, chin stays black
    m*=1-(1-sstep(0.024,0.034,ax+jit*0.5))*sstep(0.952,0.962,y)                          # black nose bridge
    w=np.maximum(w,m)
    # bib
    hw=np.interp(y,[0.14,0.22,0.40,0.62,0.78,0.86,0.90],[0.0,0.13,0.19,0.20,0.165,0.11,0.0])
    b=(1-sstep(-0.012,0.012,ax-hw+jit*0.7))*sstep(0.02,0.08,z+jit)*sstep(0.12,0.18,y)
    wedge=(1-sstep(-0.008,0.008,ax-0.085*np.clip((y-0.66)/0.20,0,1)+jit))*sstep(0.64,0.68,y)   # black goatee wedge down the throat
    b*=1-wedge; b*=1-(1-sstep(0.0,0.03,P['head']))*sstep(0.86,0.9,y)
    w=np.maximum(w,b)
    # mitts and toes
    w=np.maximum(w,(1-sstep(0.0,0.025,np.minimum(P['paw'],P['leg'])))*(1-sstep(0.115,0.15,y+jit))*sstep(0.18,0.22,z))
    w=np.maximum(w,(1-sstep(0.0,0.02,P['foot']))*sstep(0.22,0.26,z+jit))
    col=BLACK[None,:]*(1-w[:,None])+WHITE[None,:]*w[:,None]
    tw=(1-sstep(0.0,0.05,P['tail']))*(1-w); col=col*(1-tw[:,None])+TAILC[None,:]*tw[:,None]
    for s in (1,-1):
        wl,ul,fl=ear_local(p,s); ein=(1-sstep(0.0,0.012,ear_d(p,s)))*sstep(0.004,0.014,fl)*(1-sstep(0.7,1.0,np.sqrt((wl/0.056)**2+((ul-0.066)/0.09)**2)))
        col=col*(1-ein[:,None])+EARIN[None,:]*ein[:,None]
    return col
if __name__=='__main__':
    t0=time.time(); vox=0.011; lo=np.array([-0.72,-0.04,-0.60]); hi=np.array([0.72,1.42,0.66]); shape=np.ceil((hi-lo)/vox).astype(int)+1
    gx,gy,gz=[lo[i]+vox*np.arange(shape[i]) for i in range(3)]; G=np.stack(np.meshgrid(gx,gy,gz,indexing='ij'),-1).reshape(-1,3)
    D=np.concatenate([sdf(G[i:i+400000]) for i in range(0,len(G),400000)]).reshape(shape)
    v,f,_,_=measure.marching_cubes(D,0.0,spacing=(vox,vox,vox)); v=v+lo; print('marching cubes',len(v),len(f),round(time.time()-t0,1),'s')
    v2,f2=fast_simplification.simplify(v.astype(np.float32),f.astype(np.int32),target_count=TARGET,agg=5)
    m=trimesh.Trimesh(v2,f2,process=True); m.remove_unreferenced_vertices(); comps=m.split(only_watertight=False); m=max(comps,key=lambda c:len(c.faces))
    trimesh.repair.fix_normals(m); v=np.asarray(m.vertices,float); f=np.asarray(m.faces)
    # normals from the sculpt itself
    e=1e-3; g=np.stack([sdf(v+np.eye(3)[i]*e)-sdf(v-np.eye(3)[i]*e) for i in range(3)],1); nrm=g/(np.linalg.norm(g,axis=1)[:,None]+1e-12)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); flip=np.sum(fn*(nrm[f[:,0]]+nrm[f[:,1]]+nrm[f[:,2]]),axis=1)<0; f[flip]=f[flip][:,[0,2,1]]
    print('mesh',len(v),'verts',len(f),'tris  watertight',m.is_watertight,' flipped',int(flip.sum()))
    L,Dr=region(v,nrm); SB0,SB1,SW=skin(v)
    atlas=xatlas.Atlas(); atlas.add_mesh(v.astype(np.float32),f.astype(np.uint32)); po=xatlas.PackOptions(); po.padding=6; po.resolution=1024; atlas.generate(pack_options=po)
    vmap,idx,uv=atlas[0]; V=v[vmap]; N=nrm[vmap]; Lm=L[vmap]; Dm=Dr[vmap]; B0=SB0[vmap]; B1=SB1[vmap]; WT=SW[vmap]
    a3=0.5*np.linalg.norm(np.cross(V[idx[:,1]]-V[idx[:,0]],V[idx[:,2]]-V[idx[:,0]]),axis=1); e1=uv[idx[:,1]]-uv[idx[:,0]]; e2=uv[idx[:,2]]-uv[idx[:,0]]; a2=0.5*np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0])
    wpu=float(np.sqrt(a3.sum()/a2.sum())); print('atlas verts',len(V),'charts',atlas.chart_count,'world per uv',round(wpu,3),'area',round(a3.sum(),2))
    # bake the coat into a map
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
    vc=coat(V)
    data=np.concatenate([V,N,Dm,uv,Lm[:,None],B0[:,None],B1[:,None],WT[:,None]],1).astype(np.float32); assert len(V)<65536
    with open(OUT+'mitzy.bin','wb') as fh: fh.write(data.tobytes()); fh.write(idx.astype(np.uint16).tobytes())
    rng=np.random.default_rng(5); hairs=[]
    def root(x,y):
        zs=np.linspace(0.5,0.1,400); d=sdf(np.stack([np.full(400,x),np.full(400,y),zs],1)); k=int(np.argmax(d<0)); return np.array([x,y,zs[max(k-1,0)]-0.004])
    def strand(r,d0,Lw,droop,back,c,wd,n=18,b=1):
        d0=norm(d0); t=np.linspace(0,1,n)[:,None]; P=r+d0*Lw*t+np.array([0,-1,0])*Lw*droop*t*t+np.array([0,0,-1])*Lw*back*t*t; hairs.append(dict(p=np.round(P,4).tolist(),c=c,w=wd,b=b))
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
            strand(r,e['u']*0.75+e['f']*0.55+e['w']*wl*9,0.085+0.05*rng.random(),0.05,0.0,[0.74,0.72,0.70],1.15,8,2 if s==1 else 3)
    meta=dict(hairs=hairs,rig=dict(root=ROOT_PIV.tolist(),head=HEAD_PIV.tolist()),nv=int(len(V)),nt=int(len(idx)),stride=15,worldPerUv=wpu,noiseScale=768*wpu/256,eyes=[c.tolist() for c in EYE],eyeR=EYE_R,nose=NOSE.tolist(),
              ears=[dict(b=EAR[s]['b'].tolist(),u=EAR[s]['u'].tolist(),f=EAR[s]['f'].tolist(),w=EAR[s]['w'].tolist()) for s in (1,-1)],tail=TAIL.tolist())
    json.dump(meta,open(OUT+'mitzy.json','w')); np.save('/home/claude/catbuild/vcol.npy',vc.astype(np.float32))
    print('len range',round(float(Lm.min()),2),round(float(Lm.max()),2),'white share of verts',round(float((vc[:,0]>0.5).mean()),3),'done',round(time.time()-t0,1),'s')
