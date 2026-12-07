/* Mitzy's body as spheres fitted to her skin, so her paws stay out of her face, her tail stays out of her legs,
   and none of her goes through the throne. Space: her own (y up, z the way she faces, x her left) unless said.
   Each sphere: [x, y, z (rest pose), skin radius, fur length]. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var S={"head":[[0.0,0.768,0.612,0.144,0.187],[0.0,0.72,0.816,0.087,0.029],[0.156,0.732,0.696,0.098,0.129],[-0.156,0.732,0.696,0.098,0.131],[0.0,0.876,0.684,0.113,0.036],[0.0,0.684,0.456,0.133,0.19],[0.132,0.816,0.648,0.099,0.054],[-0.132,0.816,0.648,0.095,0.059],[0.0,0.665,0.74,0.08,0.127],[0.075,0.745,0.8,0.105,0.008],[-0.075,0.745,0.8,0.105,0.008]],
"neck":[[0.0,0.648,0.408,0.128,0.19]],
"spine":[[0.0,0.54,0.252,0.206,0.148],[0.0,0.528,0.036,0.2,0.138],[0.0,0.612,0.348,0.163,0.186],[0.0,0.492,-0.072,0.182,0.162]],
"hips":[[0.0,0.552,-0.33,0.21,0.132],[0.0,0.528,-0.108,0.203,0.138],[0.072,0.492,-0.36,0.176,0.15],[-0.072,0.492,-0.36,0.177,0.152]],
"thighL":[[0.12,0.444,-0.372,0.132,0.168],[0.156,0.27,-0.426,0.098,0.155]],"thighR":[[-0.12,0.444,-0.372,0.132,0.168],[-0.156,0.27,-0.426,0.098,0.15]],
"shinL":[[0.156,0.156,-0.48,0.065,0.066],[0.144,0.048,-0.528,0.062,0.045]],"shinR":[[-0.156,0.156,-0.48,0.062,0.064],[-0.144,0.048,-0.528,0.063,0.045]],
"footL":[[0.144,0.036,-0.468,0.05,0.036]],"footR":[[-0.144,0.036,-0.468,0.05,0.036]],
"armL":[[0.096,0.38,0.312,0.082,0.139],[0.108,0.22,0.334,0.066,0.075]],"armR":[[-0.096,0.38,0.312,0.082,0.128],[-0.108,0.22,0.334,0.065,0.075]],
"foreL":[[0.108,0.13,0.318,0.055,0.064],[0.108,0.06,0.312,0.06,0.042]],"foreR":[[-0.108,0.13,0.318,0.056,0.064],[-0.108,0.06,0.312,0.06,0.041]],
"pawL":[[0.108,0.036,0.36,0.057,0.036]],"pawR":[[-0.108,0.036,0.36,0.056,0.036]],
"earL":[[0.15,0.93,0.648,0.074,0.041],[0.19,1.01,0.64,0.053,0.041]],"earR":[[-0.15,0.93,0.648,0.069,0.041],[-0.19,1.01,0.64,0.052,0.041]],
"tail1":[[0.0,0.732,-0.54,0.059,0.189]],"tail2":[[0.0,0.852,-0.588,0.057,0.225]],"tail3":[[0.0,0.948,-0.624,0.048,0.24]],"tail4":[[0.0,1.044,-0.648,0.056,0.247]],
"tail5":[[0.0,1.188,-0.684,0.071,0.24]],"tail6":[[0.0,1.356,-0.732,0.043,0.219]],"tail7":[[0.0,1.428,-0.744,0.058,0.201]],"tail8":[[0.0,1.572,-0.732,0.045,0.172]]};
function sub(a,b){ return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; } function add(a,b){ return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]; }
function mulS(a,s){ return [a[0]*s,a[1]*s,a[2]*s]; } function len(a){ return Math.hypot(a[0],a[1],a[2]); }
/* how close two spheres may come: skins apart, plus part of the fur (fur tips can mingle, the rest cannot) */
function gap(a,b,k){ return a.r+b.r+0.012+(k===undefined?0.30:k)*(Math.min(a.f,0.12)+Math.min(b.f,0.12)); }

function Body(rig){ var self=this; this.rig=rig; this.all=[]; this.by={};
  Object.keys(S).forEach(function(name){ var b=rig.I[name]; self.by[name]=S[name].map(function(s){ var o={name:name,b:b,p:[s[0],s[1],s[2]],r:s[3],f:s[4],c:[0,0,0]}; self.all.push(o); return o; }); });
  function grp(list){ var out=[]; list.forEach(function(n){ out=out.concat(self.by[n]); }); return out; }
  this.face=grp(['head','earL','earR','neck']); this.torso=grp(['spine','hips']);
  this.limb={FL:grp(['foreL','pawL']),FR:grp(['foreR','pawR']),BL:grp(['shinL','footL']),BR:grp(['shinR','footR'])};
  this.legBody=grp(['thighL','thighR','shinL','shinR','footL','footR','armL','armR','foreL','foreR','pawL','pawR']);
  this.tail=[]; for(var k=1;k<=8;k++) this.tail.push(this.by['tail'+k][0]); }
/* sphere centres for the pose last given to rig.update */
Body.prototype.place=function(list){ var rig=this.rig; (list||this.all).forEach(function(s){ s.c=rig.carry(s.name,s.p); }); };
/* the worst overlap of one sphere with a set: [depth, push direction] */
function worst(s,set,k){ var best=0, dir=null; for(var i=0;i<set.length;i++){ var o=set[i], d=sub(s.c,o.c), l=len(d), need=gap(s,o,k);
    if(l<need&&need-l>best){ best=need-l; dir=l>1e-6?mulS(d,1/l):[0,1,0]; } } return [best,dir]; }
/* Keep her paws out of her face and body, and her tail out of her legs. P is changed in place.
   o.contact: {FL:k} lets a paw come closer to her face (k is the share of fur that may mingle, 0..1) */
Body.prototype.keepOut=function(P,o){ o=o||{}; var rig=this.rig, self=this, I=rig.I, maxPen=0;
  var origin={pos:[0,0,0],yaw:0};
  for(var it=0;it<4;it++){ rig.update(P,origin); this.place(); var moved=false;
    ['FL','FR','BL','BR'].forEach(function(key){ var front=key[0]==='F', L=rig.legs[key], wrist=rig.gp[L[2]], raised=wrist[1]>0.16, k=o.contact&&o.contact[key]!==undefined?o.contact[key]:0.30;
      var obst=self.face; if(front&&raised) obst=obst.concat(self.torso);
      if(front&&raised){ var other=key==='FL'?self.limb.FR:self.limb.FL; if(rig.gp[rig.legs[key==='FL'?'FR':'FL'][2]][1]>0.16) obst=obst.concat(other); }
      var push=[0,0,0], pen=0;
      self.limb[key].forEach(function(s,j){ var w=worst(s,obst,k); if(w[0]>pen){ pen=w[0]; push=mulS(w[1],w[0]*(j===0&&s.name.indexOf('fore')===0?1.6:1.1)); } });
      if(pen>maxPen) maxPen=pen;
      if(pen>0.004){ rig.reach(P,key,add(wrist,push)); moved=true; rig.update(P,origin); self.place(); } });
    if(!moved) break; }
  // paws and feet out of the throne (a paw resting on a surface may press into it a little)
  var pl=o.place;
  if(pl){ rig.update(P,origin); this.place();
    ['FL','FR','BL','BR'].forEach(function(key){ var s=self.limb[key][self.limb[key].length-1], cw=toWorld(s.c,pl), d=sceneSD(cw)-Math.min(s.r,0.04);
      if(d<-0.015){ var g=toLocal(grad(cw),pl), wrist=rig.gp[rig.legs[key][2]]; rig.reach(P,key,add(wrist,mulS(g,-d-0.01))); rig.update(P,origin); self.place(); } }); }
  // the tail: bend each bone away from her legs, her body and the throne, root first
  if(!o.freeTail){ rig.update(P,origin); this.place(); var obstT=this.legBody.concat(this.by.hips).concat(this.face);
    for(var k=1;k<8;k++){ var s=this.tail[k], w=worst(s,k<3?this.legBody:obstT,0.15), push=w[0]>0.006?mulS(w[1],w[0]):null;
      if(pl){ var cw=toWorld(s.c,pl), d=sceneSD(cw)-s.r-0.012; if(d<0&&(!push||-d>w[0])) push=mulS(toLocal(grad(cw),pl),-d); }
      if(push){ var j=rig.tail[k-1]; rig.aim(P,j,s.c,add(s.c,push)); rig.update(P,origin); this.place(); } } }
  return maxPen; };
/* the throne and the floor as solids, in the scene. Returns distance from a point to the nearest surface (negative inside) */
var W=0.80, ZB=-0.60, FLOOR=-0.645;
function sdBox(p,c,h,r){ var q=[Math.abs(p[0]-c[0])-(h[0]-r),Math.abs(p[1]-c[1])-(h[1]-r),Math.abs(p[2]-c[2])-(h[2]-r)];
  return Math.hypot(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(q[0],q[1],q[2]),0)-r; }
function sdCap(p,a,b,r){ var pa=sub(p,a), ba=sub(b,a), h=Math.max(0,Math.min(1,(pa[0]*ba[0]+pa[1]*ba[1]+pa[2]*ba[2])/(ba[0]*ba[0]+ba[1]*ba[1]+ba[2]*ba[2]))); return len(sub(pa,mulS(ba,h)))-r; }
var ARCH=[]; for(var i=0;i<=16;i++){ var th=Math.PI*i/16; ARCH.push([W*Math.cos(th),1.30+0.36*Math.sin(th),ZB]); }
function archY(x){ return 1.30+0.36*Math.sqrt(Math.max(0,1-(x/W)*(x/W))); }
function throneSD(p){ var d=sdBox(p,[0,-0.065,0.09],[0.84,0.065,0.71],0.055);
  d=Math.min(d,sdBox(p,[0,-0.185,0.09],[0.87,0.055,0.74],0.022));
  for(var s=-1;s<=1;s+=2){ var x=W*s;
    d=Math.min(d,sdBox(p,[x,0.60,ZB],[0.052,0.74,0.052],0.016),len(sub(p,[x,1.49,ZB]))-0.088,sdCap(p,[x,1.335,ZB],[x,1.42,ZB],0.062),
      sdBox(p,[x,0.44,0.05],[0.056,0.046,0.66],0.03),sdCap(p,[x,-0.13,0.66],[x,0.40,0.66],0.068),len(sub(p,[x,0.455,0.72]))-0.082,
      sdCap(p,[x,FLOOR,ZB+0.02],[x,-0.24,ZB+0.02],0.07),sdCap(p,[x,FLOOR,0.74],[x,-0.24,0.74],0.07)); }
  for(var i=0;i<ARCH.length-1;i++) d=Math.min(d,sdCap(p,ARCH[i],ARCH[i+1],0.055));
  // the velvet back (puffed out in the middle) and the panel behind it
  if(Math.abs(p[0])<W){ var top=archY(p[0])-0.03, u=(p[0]+W)/(2*W), v=Math.max(0,Math.min(1,(p[1]+0.03)/(top+0.03))), puff=0.045*Math.pow(Math.sin(Math.PI*u),0.6)*Math.pow(Math.sin(Math.PI*Math.min(1,v*1.05)),0.6);
    var front=ZB+0.03+puff, back=ZB-0.035, dz=Math.max(back-p[2],p[2]-front), dy=Math.max(-0.03-p[1],p[1]-top), dx=Math.abs(p[0])-W;
    var inside=Math.max(dz,dy,dx); d=Math.min(d,inside>0?Math.hypot(Math.max(dz,0),Math.max(dy,0),Math.max(dx,0)):inside); }
  return d; }
function sceneSD(p){ return Math.min(throneSD(p),p[1]-FLOOR); }
function grad(p){ var e=0.01, g=[sceneSD([p[0]+e,p[1],p[2]])-sceneSD([p[0]-e,p[1],p[2]]),sceneSD([p[0],p[1]+e,p[2]])-sceneSD([p[0],p[1]-e,p[2]]),sceneSD([p[0],p[1],p[2]+e])-sceneSD([p[0],p[1],p[2]-e])], l=len(g)||1; return mulS(g,1/l); }
/* her space <-> the scene, for a place {pos, yaw} */
function toWorld(c,pl){ var cs=Math.cos(pl.yaw), sn=Math.sin(pl.yaw); return [pl.pos[0]+c[0]*cs+c[2]*sn,pl.pos[1]+c[1],pl.pos[2]-c[0]*sn+c[2]*cs]; }
function toLocal(v,pl){ var cs=Math.cos(pl.yaw), sn=Math.sin(pl.yaw); return [v[0]*cs-v[2]*sn,v[1],v[0]*sn+v[2]*cs]; }
/* how far her skin goes into the throne or the floor: the worst depth and which part, for a pose already placed in the scene */
Body.prototype.envProbe=function(){ var worstD=0, who=null; this.place(); for(var i=0;i<this.all.length;i++){ var s=this.all[i], pad=/^(paw|foot)/.test(s.name), d=sceneSD(s.c)-(pad?Math.min(s.r,0.04):s.r); if(-d>worstD){ worstD=-d; who=s.name; } } return [worstD,who]; };
/* the same for her own parts: the worst depth of paws in face, tail in legs */
Body.prototype.selfProbe=function(){ var self=this, out={paw:[0,''],tail:[0,'']}; this.place();
  out.fur=[0,''];
  ['FL','FR','BL','BR'].forEach(function(key){ var raised=self.rig.gp[self.rig.legs[key][2]][1]-self.rig.gp[0][1]+0.62>0.16, obst=key[0]==='F'&&raised?self.face.concat(self.torso):self.face;
    self.limb[key].forEach(function(s){ var w=worst(s,self.face,0.0); if(w[0]>out.paw[0]) out.paw=[w[0],s.name]; var w2=worst(s,obst,0.25); if(w2[0]>out.fur[0]) out.fur=[w2[0],s.name]; }); });
  for(var k=2;k<8;k++){ var w=worst(this.tail[k],this.legBody,0.0); if(w[0]>out.tail[0]) out.tail=[w[0],'tail'+(k+1)]; }
  return out; };
Body.S=S; Body.sceneSD=sceneSD; Body.throneSD=throneSD; Body.archY=archY;
if(CJS) module.exports=Body; else root.Body=Body;
})(this);
