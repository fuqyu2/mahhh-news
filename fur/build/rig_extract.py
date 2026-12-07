# Pulls the skeleton, bind pose, skin and the two clips out of the Quaternius cat, and checks them against the file's own bind matrices.
import sys, json, numpy as np
sys.path.insert(0,'/home/claude/catbuild'); import fbx
ZIP='/home/claude/catbuild/src/quaternius_animal_pack_vol2_CC0.zip'; MEM='Animal Pack Vol.2 by @Quaternius/FBX/Cat.fbx'
top=fbx.load(ZIP,MEM); objs=fbx.find(top,'Objects')[0][2]; conns=fbx.find(top,'Connections')[0][2]
gs=fbx.p70(fbx.find(top,'GlobalSettings')[0]); print('up axis',gs.get('UpAxis'),'front',gs.get('FrontAxis'),'unit',gs.get('UnitScaleFactor'))
models={n[1][0]:n for n in fbx.find(objs,'Model')}; name={i:fbx.nm(n[1][1]) for i,n in models.items()}; kind={i:n[1][2] for i,n in models.items()}
parent={}; opc=[]
for c in conns:
    p=c[1]
    if p[0]=='OO' and p[1] in models and p[2] in models: parent[p[1]]=p[2]
    opc.append(p)
def local(i,ov=None):
    P=fbx.p70(models[i]); g=lambda k,d: np.array((ov or {}).get(k, P.get(k,d)),float)
    pre=np.array(P['PreRotation'],float) if 'PreRotation' in P else None
    return fbx.trs(g('Lcl Translation',[0,0,0]),g('Lcl Rotation',[0,0,0]),g('Lcl Scaling',[1,1,1]),pre)
def glob(i,ovs=None):
    M=local(i,(ovs or {}).get(i)); 
    while i in parent: i=parent[i]; M=local(i,(ovs or {}).get(i))@M
    return M
# clusters
clusters={}
defs={n[1][0]:n for n in fbx.find(objs,'Deformer')}
for c in conns:
    p=c[1]
    if p[0]=='OO' and p[1] in models and p[2] in defs and defs[p[2]][1][2]=='Cluster':
        d=defs[p[2]]; g=lambda k: fbx.kids(d,k)[0][1][0] if fbx.kids(d,k) else np.array([])
        clusters[p[1]]=dict(idx=np.array(g('Indexes')),w=np.array(g('Weights')),T=np.array(g('Transform')).reshape(4,4).T,TL=np.array(g('TransformLink')).reshape(4,4).T)
deform=[i for i in models if i in clusters]
print('deform bones',len(deform))
for i in deform:
    e=np.abs(glob(i)-clusters[i]['TL']); P=fbx.p70(models[i])
    if e.max()>0.01: print('  differs',name[i],'pos err',round(float(e[:3,3].max()),3),'rot err',round(float(e[:3,:3].max()),3),'pre' if 'PreRotation' in P else '', 'wts',len(clusters[i]['w']))
print('weights per bone',{name[i]:len(clusters[i]['w']) for i in deform})
# order bones parent-first, keep only deform bones and their ancestors among limb nodes
keep=set()
for i in deform:
    j=i
    while j in models and kind[j]=='LimbNode': keep.add(j); j=parent.get(j)
order=[]
def visit(i):
    if i in order: return
    if parent.get(i) in keep: visit(parent[i])
    order.append(i)
for i in sorted(keep,key=lambda k:name[k]): visit(i)
def depth(i):
    d=0
    while parent.get(i) in keep: i=parent[i]; d+=1
    return d
G={i:glob(i) for i in order}
for i in order:
    pos=G[i][:3,3]; print('  '+'  '*depth(i)+name[i],' pos',np.round(pos,2),' deform' if i in clusters else ' (no skin)')
# mesh
geo=fbx.find(objs,'Geometry')[0]; V=np.array(fbx.kids(geo,'Vertices')[0][1][0]).reshape(-1,3); PVI=np.array(fbx.kids(geo,'PolygonVertexIndex')[0][1][0])
meshid=[i for i in models if kind[i]=='Mesh'][0]; MG=glob(meshid); print('mesh verts',len(V),'mesh global scale',np.round(np.linalg.norm(MG[:3,:3],axis=0),3))
polys=[]; cur=[]
for q in PVI:
    if q<0: cur.append(-q-1); polys.append(cur); cur=[]
    else: cur.append(int(q))
# materials per polygon
mats=fbx.kids(geo,'LayerElementMaterial'); pm=np.array(fbx.kids(mats[0],'Materials')[0][1][0]) if mats else np.zeros(len(polys),int)
mcols=[]
for n in fbx.find(objs,'Material'): mcols.append((fbx.nm(n[1][1]),[round(float(x),3) for x in fbx.p70(n).get('DiffuseColor',[0.5,0.5,0.5])]))
print('materials',mcols,'poly material counts',np.bincount(pm) if len(pm)==len(polys) else pm[:4])
# animation
stacks={n[1][0]:fbx.nm(n[1][1]) for n in fbx.find(objs,'AnimationStack')}; layers={n[1][0] for n in fbx.find(objs,'AnimationLayer')}
cnodes={n[1][0] for n in fbx.find(objs,'AnimationCurveNode')}; curves={n[1][0]:n for n in fbx.find(objs,'AnimationCurve')}
layer_stack={p[1]:p[2] for p in opc if p[0]=='OO' and p[1] in layers and p[2] in stacks}
cn_layer={p[1]:p[2] for p in opc if p[0]=='OO' and p[1] in cnodes and p[2] in layers}
cn_model={p[1]:(p[2],p[3]) for p in opc if p[0]=='OP' and p[1] in cnodes and p[2] in models}
cv_cn={p[1]:(p[2],p[3]) for p in opc if p[0]=='OP' and p[1] in curves and p[2] in cnodes}
T=46186158000.0; clips={}
for cv,(cn,ch) in cv_cn.items():
    if cn not in cn_model or cn not in cn_layer: continue
    st=stacks[layer_stack[cn_layer[cn]]]; mid,prop=cn_model[cn]; n=curves[cv]
    kt=np.array(fbx.kids(n,'KeyTime')[0][1][0])/T; kv=np.array(fbx.kids(n,'KeyValueFloat')[0][1][0],float)
    clips.setdefault(st,{}).setdefault(mid,{}).setdefault(prop,{})['XYZ'.index(ch[-1])]=(kt,kv)
out={'names':[name[i] for i in order],'parent':[order.index(parent[i]) if parent.get(i) in keep else -1 for i in order],'deform':[i in clusters for i in order]}
out['rest']=[G[i].tolist() for i in order]; out['bind']=[(clusters[i]['TL'] if i in clusters else G[i]).tolist() for i in order]
out['skin']={name[i]:dict(idx=clusters[i]['idx'].tolist(),w=clusters[i]['w'].tolist(),T=clusters[i]['T'].tolist()) for i in deform}
out['verts']=V.tolist(); out['polys']=[[int(q) for q in p] for p in polys]; out['polymat']=pm.tolist() if len(pm)==len(polys) else [0]*len(polys); out['mats']=mcols; out['meshGlobal']=MG.tolist(); out['clips']={}
ends={}
for i,n in models.items():
    nmn=name[i]
    if nmn.endswith('_end') and parent.get(i) in clusters: ends[name[parent[i]]]=(clusters[parent[i]]['TL']@local(i))[:3,3].tolist()
out['ends']=ends; print('chain ends',sorted(ends.keys()))
FPS=30
for st,per in clips.items():
    t0=min(k[0].min() for m in per.values() for p in m.values() for k in p.values()); t1=max(k[0].max() for m in per.values() for p in m.values() for k in p.values())
    nfr=int(round((t1-t0)*FPS))+1; frames=[]
    animated=set(per.keys()); print('clip',st,'%.3fs'%(t1-t0),'frames',nfr,'animated models',len(animated),'of which kept bones',len([i for i in animated if i in keep]), 'others',[name[i] for i in animated if i not in keep][:8])
    for f in range(nfr):
        t=t0+f/FPS; ovs={}
        for mid,props in per.items():
            P=fbx.p70(models[mid]); o={}
            for prop,chs in props.items():
                base=list(P.get(prop,[1,1,1] if 'Scal' in prop else [0,0,0]))
                for ax,(kt,kv) in chs.items(): base[ax]=float(np.interp(t,kt,kv))
                o[prop]=base
            ovs[mid]=o
        frames.append([glob(i,ovs).tolist() for i in order])
    out['clips'][st.split('|')[-1]]=frames
json.dump(out,open('/home/claude/catbuild/qcat_raw.json','w')); print('saved')
