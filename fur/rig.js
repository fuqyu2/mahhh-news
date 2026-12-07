/* Mitzy's skeleton. Space: y up, z the way she faces, x her left.
   A pose is a local rotation (quaternion) and a local offset for every bone. Poses come from clips, or from solve(spec),
   which takes a description in her own space ("hips here, pitched so, this paw planted there") and works the bones out. */
(function(root){
function qmul(a,b){ return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]; }
function qconj(a){ return [-a[0],-a[1],-a[2],a[3]]; }
function qrot(q,v){ var x=q[0],y=q[1],z=q[2],w=q[3], tx=2*(y*v[2]-z*v[1]), ty=2*(z*v[0]-x*v[2]), tz=2*(x*v[1]-y*v[0]); return [v[0]+w*tx+y*tz-z*ty, v[1]+w*ty+z*tx-x*tz, v[2]+w*tz+x*ty-y*tx]; }
function qaxis(ax,an){ var l=Math.hypot(ax[0],ax[1],ax[2])||1, s=Math.sin(an/2)/l; return [ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(an/2)]; }
function qnorm(q){ var l=Math.hypot(q[0],q[1],q[2],q[3])||1; return [q[0]/l,q[1]/l,q[2]/l,q[3]/l]; }
function qnlerp(a,b,t){ var d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3], s=d<0?-1:1, u=1-t; return qnorm([a[0]*u+b[0]*t*s,a[1]*u+b[1]*t*s,a[2]*u+b[2]*t*s,a[3]*u+b[3]*t*s]); }
function qarc(a,b){ var d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; if(d<-0.99999){ var o=Math.abs(a[0])<0.9?[1,0,0]:[0,1,0], c=cross(a,o); return qaxis(c,Math.PI); } var c=cross(a,b); return qnorm([c[0],c[1],c[2],1+d]); }
var DEG=Math.PI/180;
/* pitch: nose up. yaw: turn to her left. roll: tip to her right. Degrees. */
function qeuler(r){ if(!r) return [0,0,0,1]; return qmul(qaxis([0,1,0],(r[1]||0)*DEG),qmul(qaxis([1,0,0],-(r[0]||0)*DEG),qaxis([0,0,1],(r[2]||0)*DEG))); }
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function sub(a,b){ return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; } function add(a,b){ return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]; }
function mulS(a,s){ return [a[0]*s,a[1]*s,a[2]*s]; } function len(a){ return Math.hypot(a[0],a[1],a[2]); } function nrm(a){ var l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; }
function dot(a,b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }

function Rig(data){ var n=data.names.length, self=this; this.n=n; this.names=data.names; this.parent=data.parent; this.I={}; data.names.forEach(function(nm,i){ self.I[nm]=i; });
  this.pos=data.pos; this.tip=data.tip; this.rot=data.rot.map(qnorm); this.clips=data.clips;
  this.restQ=[]; this.restT=[];
  for(var i=0;i<n;i++){ var p=this.parent[i]; if(p<0){ this.restQ.push(this.rot[i]); this.restT.push(this.pos[i].slice()); }
    else { var ip=qconj(this.rot[p]); this.restQ.push(qmul(ip,this.rot[i])); this.restT.push(qrot(ip,sub(this.pos[i],this.pos[p]))); } }
  this.gq=[]; this.gp=[]; for(var i=0;i<n;i++){ this.gq.push([0,0,0,1]); this.gp.push([0,0,0]); }
  this.rows=new Float32Array(n*12);
  var I=this.I; this.legs={FL:[I.armL,I.foreL,I.pawL],FR:[I.armR,I.foreR,I.pawR],BL:[I.thighL,I.shinL,I.footL],BR:[I.thighR,I.shinR,I.footR]};
  this.tail=[]; for(var k=1;k<=8;k++) this.tail.push(I['tail'+k]); }
Rig.prototype.rest=function(){ var q=[],t=[]; for(var i=0;i<this.n;i++){ q.push(this.restQ[i].slice()); t.push(this.restT[i].slice()); } return {q:q,t:t}; };
Rig.prototype.copy=function(a){ return {q:a.q.map(function(x){ return x.slice(); }),t:a.t.map(function(x){ return x.slice(); })}; };
/* a pose from a clip at a time in seconds (clips loop) */
Rig.prototype.sample=function(name,time){ var c=this.clips[name], f=((time*c.fps)%c.n+c.n)%c.n, f0=Math.floor(f), f1=(f0+1)%c.n, a=f-f0, P=this.rest(), n=this.n;
  for(var i=0;i<n;i++) P.q[i]=qnlerp(c.q[f0][i],c.q[f1][i],a);
  for(var k in c.t){ var i=this.I[k], A=c.t[k][f0], B=c.t[k][f1]; P.t[i]=[A[0]+(B[0]-A[0])*a,A[1]+(B[1]-A[1])*a,A[2]+(B[2]-A[2])*a]; }
  return P; };
Rig.prototype.blend=function(a,b,w){ if(w<=0) return this.copy(a); if(w>=1) return this.copy(b); var q=[],t=[]; for(var i=0;i<this.n;i++){ q.push(qnlerp(a.q[i],b.q[i],w)); t.push([a.t[i][0]+(b.t[i][0]-a.t[i][0])*w,a.t[i][1]+(b.t[i][1]-a.t[i][1])*w,a.t[i][2]+(b.t[i][2]-a.t[i][2])*w]); } return {q:q,t:t}; };
/* turn one bone a little, about her own axes as that bone carries them (pitch, yaw, roll in degrees) */
Rig.prototype.turn=function(P,name,r){ var i=typeof name==='number'?name:this.I[name], g=this.rot[i]; P.q[i]=qmul(P.q[i],qmul(qconj(g),qmul(qeuler(r),g))); return P; };
/* Work a pose out from a description in her space.
   spec: { hips:{p:[x,y,z] offset, r:[pitch,yaw,roll]}, spine:{r}, neck:{r}, head:{r, level:bool}, earL:{r}, earR:{r},
           tail:[[pitch,yaw],...] (each relative to the one before), legs:{FL|FR|BL|BR: {ik:[x,y,z] paw joint, hint:[x,y,z], foot:[pitch,yaw,roll]} or {fk:[[p,y,r],[p,y,r],[p,y,r]]}} } */
Rig.prototype.solve=function(spec){ var self=this, I=this.I, n=this.n, P=this.rest(), A=[], G=[], pp=[];
  function body(name,parentA){ var i=I[name], s=spec[name]||{}, D=qeuler(s.r), a=(s.level||s.abs)?D:qmul(parentA,D); A[i]=a; return a; }
  var hp=(spec.hips&&spec.hips.p)||[0,0,0], sh=spec.shift; if(sh) hp=add(hp,sh);
  var aH=body('hips',[0,0,0,1]), aS=body('spine',aH), aN=body('neck',aS), aHd=body('head',aN); body('earL',aHd); body('earR',aHd);
  var aT=aH; (spec.tail||[]).forEach(function(r,k){ var i=self.tail[k]; aT=qmul(aT,qeuler([r[0],0,r[1]])); A[i]=aT; });
  for(var k=(spec.tail||[]).length;k<8;k++) A[this.tail[k]]=aT;
  // posed joint positions down the body
  pp[I.hips]=add(this.pos[I.hips],hp);
  function place(name){ var i=I[name], p=self.parent[i]; pp[i]=add(pp[p],qrot(A[p],sub(self.pos[i],self.pos[p]))); }
  ['spine','neck','head'].forEach(place);
  ['FL','FR','BL','BR'].forEach(function(key){ var L=self.legs[key], s=(spec.legs||{})[key]||{}, u=L[0], m=L[1], f=L[2], par=self.parent[u], aP=A[par];
    pp[u]=add(pp[par],qrot(aP,sub(self.pos[u],self.pos[par]))); if(s.slide) pp[u]=add(pp[u],s.slide);
    var tgt=s.ik&&sh?add(s.ik,sh):s.ik;
    if(s.down){ var dn=s.down; tgt=[pp[u][0]+(dn[0]||0),(spec.ground||0)+0.012+(dn[1]||0),pp[u][2]+(dn[2]||0)]; }
    if(s.near){ var bi=I[s.near.bone], rp=sub(s.near.p,self.pos[bi]); tgt=add(pp[bi],qrot(A[bi],rp)); }
    if(tgt){ s={ik:tgt,hint:s.hint,foot:s.foot,slide:s.slide}; }
    if(s.ik){ var a=len(sub(self.pos[m],self.pos[u])), b=len(sub(self.pos[f],self.pos[m])), v=sub(s.ik,pp[u]), d=len(v); d=Math.max(Math.abs(a-b)+1e-3,Math.min(a+b-1e-3,d));
      var uu=nrm(v), hint=s.hint||[0,0.15,1], h=sub(hint,mulS(uu,dot(hint,uu))); h=nrm(h);
      var ca=(a*a+d*d-b*b)/(2*a*d), sa=Math.sqrt(Math.max(0,1-ca*ca)), knee=add(pp[u],add(mulS(uu,a*ca),mulS(h,a*sa))), ank=add(pp[u],mulS(uu,d));
      var d1=nrm(sub(knee,pp[u])), d2=nrm(sub(ank,knee)), r1=nrm(sub(self.pos[m],self.pos[u])), r2=nrm(sub(self.pos[f],self.pos[m]));
      A[u]=qmul(qarc(qrot(aP,r1),d1),aP); A[m]=qmul(qarc(qrot(A[u],r2),d2),A[u]); A[f]=qeuler(s.foot); pp[m]=knee; pp[f]=ank; }
    else { var fk=s.fk||[]; A[u]=qmul(aP,qeuler(fk[0])); A[m]=qmul(A[u],qeuler(fk[1])); A[f]=s.flat?qeuler(fk[2]):qmul(A[m],qeuler(fk[2])); } });
  // local rotations
  for(var i=0;i<n;i++){ if(!A[i]) A[i]=this.parent[i]<0?[0,0,0,1]:A[this.parent[i]]; }
  for(var i=0;i<n;i++){ var p=this.parent[i], g=qmul(A[i],this.rot[i]); P.q[i]=p<0?g:qmul(qconj(qmul(A[p],this.rot[p])),g); }
  P.t[I.hips]=pp[I.hips];
  ['FL','FR','BL','BR'].forEach(function(key){ var s=(spec.legs||{})[key]||{}; if(s.slide){ var u=self.legs[key][0], p=self.parent[u]; P.t[u]=add(self.restT[u],qrot(qconj(self.rot[p]),qrot(qconj(A[p]),s.slide))); } });
  return P; };
/* After a pose is built: move one leg so its paw joint reaches tgt (her space). The elbow keeps bending the way it was,
   each bone turns as little as it can, and the paw keeps its own angle. */
Rig.prototype.reach=function(P,key,tgt,hint){ var L=this.legs[key], u=L[0], m=L[1], f=L[2], par=this.parent[u], rot=this.rot;
  this.update(P,{pos:[0,0,0],yaw:0}); var gq=this.gq, gp=this.gp;
  var su=gp[u], a=len(sub(this.pos[m],this.pos[u])), b=len(sub(this.pos[f],this.pos[m])), v=sub(tgt,su), d=len(v); d=Math.max(Math.abs(a-b)+1e-3,Math.min(a+b-1e-3,d));
  var uu=nrm(v), h0=hint||sub(gp[m],add(su,mulS(uu,dot(sub(gp[m],su),uu)))), h=sub(h0,mulS(uu,dot(h0,uu)));
  if(len(h)<1e-5) h=sub([0,0,-1],mulS(uu,-uu[2])); h=nrm(h);
  var ca=(a*a+d*d-b*b)/(2*a*d), sa=Math.sqrt(Math.max(0,1-ca*ca)), knee=add(su,add(mulS(uu,a*ca),mulS(h,a*sa))), ank=add(su,mulS(uu,d));
  var r1=nrm(sub(this.pos[m],this.pos[u])), r2=nrm(sub(this.pos[f],this.pos[m]));
  var Au=qmul(gq[u],qconj(rot[u])), Am=qmul(gq[m],qconj(rot[m])), gf=gq[f].slice();
  var nAu=qmul(qarc(qrot(Au,r1),nrm(sub(knee,su))),Au), nAm=qmul(qarc(qrot(Am,r2),nrm(sub(ank,knee))),Am);
  var gu=qmul(nAu,rot[u]), gm=qmul(nAm,rot[m]);
  P.q[u]=qnorm(qmul(qconj(gq[par]),gu)); P.q[m]=qnorm(qmul(qconj(gu),gm)); P.q[f]=qnorm(qmul(qconj(gm),gf)); return P; };
/* After a pose is built: turn bone j about its joint so a point it carries (from) heads toward another (to). */
Rig.prototype.aim=function(P,j,from,to){ this.update(P,{pos:[0,0,0],yaw:0}); var g=this.gp[j], a=nrm(sub(from,g)), b=nrm(sub(to,g)), p=this.parent[j];
  var gj=qmul(qarc(a,b),this.gq[j]); P.q[j]=qnorm(p<0?gj:qmul(qconj(this.gq[p]),gj)); return P; };
/* bones to matrices. place: {pos:[x,y,z], yaw, tilt (a quaternion turning her whole body about pivot, for flips)} puts her in the scene. */
Rig.prototype.update=function(P,place){ var n=this.n, gq=this.gq, gp=this.gp, R=this.rows;
  var yq=qaxis([0,1,0],(place&&place.yaw)||0), wp=(place&&place.pos)||[0,0,0], tq=place&&place.tilt, pv=(place&&place.pivot)||[0,0.45,0];
  for(var i=0;i<n;i++){ var p=this.parent[i];
    if(p<0){ if(tq){ gq[i]=qmul(yq,qmul(tq,P.q[i])); gp[i]=add(wp,qrot(yq,add(qrot(tq,sub(P.t[i],pv)),pv))); } else { gq[i]=qmul(yq,P.q[i]); gp[i]=add(wp,qrot(yq,P.t[i])); } }
    else { gq[i]=qmul(gq[p],P.q[i]); gp[i]=add(gp[p],qrot(gq[p],P.t[i])); }
    var q=qmul(gq[i],qconj(this.rot[i])), x=q[0],y=q[1],z=q[2],w=q[3], o=i*12, bp=this.pos[i];
    var m00=1-2*(y*y+z*z), m01=2*(x*y-z*w), m02=2*(x*z+y*w), m10=2*(x*y+z*w), m11=1-2*(x*x+z*z), m12=2*(y*z-x*w), m20=2*(x*z-y*w), m21=2*(y*z+x*w), m22=1-2*(x*x+y*y);
    R[o]=m00; R[o+1]=m01; R[o+2]=m02; R[o+3]=gp[i][0]-(m00*bp[0]+m01*bp[1]+m02*bp[2]);
    R[o+4]=m10; R[o+5]=m11; R[o+6]=m12; R[o+7]=gp[i][1]-(m10*bp[0]+m11*bp[1]+m12*bp[2]);
    R[o+8]=m20; R[o+9]=m21; R[o+10]=m22; R[o+11]=gp[i][2]-(m20*bp[0]+m21*bp[1]+m22*bp[2]); }
  return R; };
/* one bone's matrix as a column-major mat4 */
Rig.prototype.mat4=function(name){ var o=this.I[name]*12, R=this.rows; return new Float32Array([R[o],R[o+4],R[o+8],0, R[o+1],R[o+5],R[o+9],0, R[o+2],R[o+6],R[o+10],0, R[o+3],R[o+7],R[o+11],1]); };
/* where a point given in her rest pose is now, carried by one bone */
Rig.prototype.carry=function(name,p){ var o=this.I[name]*12, R=this.rows; return [R[o]*p[0]+R[o+1]*p[1]+R[o+2]*p[2]+R[o+3], R[o+4]*p[0]+R[o+5]*p[1]+R[o+6]*p[2]+R[o+7], R[o+8]*p[0]+R[o+9]*p[1]+R[o+10]*p[2]+R[o+11]]; };
Rig.q={mul:qmul,conj:qconj,rot:qrot,axis:qaxis,euler:qeuler,nlerp:qnlerp,arc:qarc};
if(typeof module!=='undefined'&&module.exports) module.exports=Rig; else root.Rig=Rig;
})(this);
