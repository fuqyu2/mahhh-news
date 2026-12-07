# Turns the raw skeleton and clips into Mitzy's rig: my axes (z forward, y up, x her left), my scale, named bones,
# ears added, tail lengthened and split into eight.
import json, numpy as np
d=json.load(open('/home/claude/catbuild/qcat_raw.json')); qn=d['names']
S=0.0028; NR=np.array([[0,0,-1],[0,1,0],[1,0,0]],float)
def orth(M):
    U,_,Vt=np.linalg.svd(M); R=U@Vt
    if np.linalg.det(R)<0: U[:,-1]*=-1; R=U@Vt
    return R
def conv(G): G=np.array(G); return NR@orth(G[:3,:3]), S*(NR@G[:3,3])
def quat(R):
    t=np.trace(R)
    if t>0: s=np.sqrt(t+1)*2; q=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,0.25*s]
    elif R[0,0]>R[1,1] and R[0,0]>R[2,2]: s=np.sqrt(1+R[0,0]-R[1,1]-R[2,2])*2; q=[0.25*s,(R[0,1]+R[1,0])/s,(R[0,2]+R[2,0])/s,(R[2,1]-R[1,2])/s]
    elif R[1,1]>R[2,2]: s=np.sqrt(1+R[1,1]-R[0,0]-R[2,2])*2; q=[(R[0,1]+R[1,0])/s,0.25*s,(R[1,2]+R[2,1])/s,(R[0,2]-R[2,0])/s]
    else: s=np.sqrt(1+R[2,2]-R[0,0]-R[1,1])*2; q=[(R[0,2]+R[2,0])/s,(R[1,2]+R[2,1])/s,0.25*s,(R[1,0]-R[0,1])/s]
    q=np.array(q); return q/np.linalg.norm(q)
MAP=[('hips','Bone',None),('spine','Bone.001','hips'),('neck','Bone.002','spine'),('head','Bone.003','neck'),
     ('thighL','Bone.008','hips'),('shinL','Bone.009','thighL'),('footL','Bone.010','shinL'),
     ('thighR','Bone.011','hips'),('shinR','Bone.012','thighR'),('footR','Bone.013','shinR'),
     ('armL','Bone.017','spine'),('foreL','Bone.018','armL'),('pawL','Bone.019','foreL'),
     ('armR','Bone.014','spine'),('foreR','Bone.015','armR'),('pawR','Bone.016','foreR')]
TAILQ=['Bone.004','Bone.005','Bone.006','Bone.007']; TAIL_LEN=1.70
bind={n:conv(d['bind'][qn.index(n)]) for n in qn}; end={k:S*(NR@np.array(v)) for k,v in d['ends'].items()}
bones=[]   # name, parent, R (rest global), p (rest head), tip
def add(name,parent,R,p,tip,src=None): bones.append(dict(name=name,parent=parent,R=R,p=np.array(p,float),tip=np.array(tip,float),src=src))
kids={}
for n,q,par in MAP: kids.setdefault(par,[]).append(n)
pos={n:bind[q][1] for n,q,_ in MAP}
for n,q,par in MAP:
    R,p=bind[q]
    tip={'hips':pos['spine'],'spine':pos['neck'],'neck':pos['head'],'thighL':pos['shinL'],'shinL':pos['footL'],'thighR':pos['shinR'],'shinR':pos['footR'],'armL':pos['foreL'],'foreL':pos['pawL'],'armR':pos['foreR'],'foreR':pos['pawR']}.get(n)
    if tip is None: tip=end[q]
    add(n,par,R,p,tip,q)
    if n=='head':
        add('earL','head',R,p,p,None); add('earR','head',R,p,p,None)     # pivots are set by the sculpt
    if n=='hips':
        T=[bind[q2][1] for q2 in TAILQ]+[end[TAILQ[-1]]]; T=[T[0]+TAIL_LEN*(t-T[0]) for t in T]; prev='hips'
        for k in range(4):
            mid=(T[k]+T[k+1])/2; Rk=bind[TAILQ[k]][0]
            add('tail%d'%(2*k+1),prev,Rk,T[k],mid,TAILQ[k]); add('tail%d'%(2*k+2),'tail%d'%(2*k+1),Rk,mid,T[k+1],None); prev='tail%d'%(2*k+2)
names=[b['name'] for b in bones]
order=['hips','spine','neck','head','earL','earR']+['tail%d'%k for k in range(1,9)]+['thighL','shinL','footL','thighR','shinR','footR','armL','foreL','pawL','armR','foreR','pawR']
bones=[bones[names.index(n)] for n in order]; names=order; par=[names.index(b['parent']) if b['parent'] else -1 for b in bones]
ANIM_T={'hips','thighL','thighR','armL','armR'}
rig=dict(names=names,parent=par,pos=[b['p'].round(5).tolist() for b in bones],tip=[b['tip'].round(5).tolist() for b in bones],rot=[quat(b['R']).round(6).tolist() for b in bones],clips={})
for cname,frames in d['clips'].items():
    F=frames[:-1]; Q=[]; Tr={n:[] for n in ANIM_T}
    for fr in F:
        g={n:conv(fr[qn.index(n)]) for n in qn}; row=[]
        for b in bones:
            if b['src'] is None: row.append([0,0,0,1.0]); continue
            R,p=g[b['src']]
            if b['parent'] is None: Rl=R; tl=p
            else:
                psrc=bones[names.index(b['parent'])]; 
                while psrc['src'] is None: psrc=bones[names.index(psrc['parent'])]
                Rp,pp=g[psrc['src']]; Rl=Rp.T@R; tl=Rp.T@(p-pp)
            # local rotation is stored relative to the rest local rotation of my rig being the same construction
            row.append(quat(Rl).tolist())
            if b['name'] in ANIM_T: Tr[b['name']].append(tl.tolist())
        Q.append(row)
    Q=np.array(Q)
    for i in range(1,len(Q)):       # keep quaternions on the same side from frame to frame
        flip=np.sum(Q[i]*Q[i-1],axis=1)<0; Q[i][flip]*=-1
    rig['clips'][cname.lower()]=dict(fps=30,n=len(F),q=np.round(Q,5).tolist(),t={n:np.round(v,5).tolist() for n,v in Tr.items()})
json.dump(rig,open('/home/claude/catbuild/rig.json','w'))
for i,b in enumerate(bones): print('%2d %-7s parent %-6s head %s tip %s len %.3f'%(i,b['name'],b['parent'],np.round(b['p'],3),np.round(b['tip'],3),np.linalg.norm(b['tip']-b['p'])))
print('clips',{k:v['n'] for k,v in rig['clips'].items()})
