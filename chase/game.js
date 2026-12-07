/* The chase. Kiki (the player) and Floofy fight over the crown in the throne room.
   Floofy has it and runs. A treat on the floor gives Kiki the zoomies. When she pounces on him the crown is hers, and
   then he chases her while she takes it back to the throne. Nobody can lose: a stolen crown just starts the chase again. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports, Cat=CJS?require('./cat.js'):root.Cat;
var PI=Math.PI, TAU=2*PI, FLOOR=Cat.FLOOR, SEAT=0;
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function lerp(a,b,t){ return a+(b-a)*t; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function wrapA(a){ while(a>PI) a-=TAU; while(a<-PI) a+=TAU; return a; }
function dist(a,b){ return Math.hypot(a.pos[0]-b.pos[0],a.pos[2]-b.pos[2]); }
/* a cat's body on the floor plan: a capsule from her rump to her chest, wide enough for legs and fur */
var BACK=0.42, FRONT=0.60, BODY_R=0.25;
function ends(c,x,z,yaw){ x=x===undefined?c.pos[0]:x; z=z===undefined?c.pos[2]:z; yaw=yaw===undefined?c.yaw:yaw; var s=Math.sin(yaw), k=Math.cos(yaw); return [[x-s*BACK,z-k*BACK],[x+s*FRONT,z+k*FRONT]]; }
function segSeg(a0,a1,b0,b1){ // closest points of two segments in the plane: [distance, point on a, point on b]
  var d1=[a1[0]-a0[0],a1[1]-a0[1]], d2=[b1[0]-b0[0],b1[1]-b0[1]], r=[a0[0]-b0[0],a0[1]-b0[1]], aa=d1[0]*d1[0]+d1[1]*d1[1], ee=d2[0]*d2[0]+d2[1]*d2[1], f=d2[0]*r[0]+d2[1]*r[1], c=d1[0]*r[0]+d1[1]*r[1], b=d1[0]*d2[0]+d1[1]*d2[1], den=aa*ee-b*b, s=den>1e-9?clamp((b*f-c*ee)/den,0,1):0, t=(b*s+f)/ee;
  if(t<0){ t=0; s=clamp(-c/aa,0,1); } else if(t>1){ t=1; s=clamp((b-c)/aa,0,1); }
  var pa=[a0[0]+d1[0]*s,a0[1]+d1[1]*s], pb=[b0[0]+d2[0]*t,b0[1]+d2[1]*t]; return [Math.hypot(pa[0]-pb[0],pa[1]-pb[1]),pa,pb]; }
/* the worst overlap between two cats counting their bodies and their heads (a head can turn out past the body): [gap, push direction for a] */
var HEAD_R=0.25;
function contact(a,b){ var best=gapOf(a,b), A=ends(a), B=ends(b);
  function headVs(h,cE,other,sign){ if(!h||h[1]>other.pos[1]+0.9) return; var r=segSeg([h[0],h[2]],[h[0],h[2]],cE[0],cE[1]), g=r[0]-HEAD_R-BODY_R; if(g<best[0]&&r[0]>1e-6){ var n=[(r[1][0]-r[2][0])/r[0]*sign,(r[1][1]-r[2][1])/r[0]*sign]; best=[g,n]; } }
  headVs(a.headC,B,b,1); headVs(b.headC,A,a,-1);
  if(a.headC&&b.headC){ var d=[a.headC[0]-b.headC[0],a.headC[1]-b.headC[1],a.headC[2]-b.headC[2]], l=Math.hypot(d[0],d[1],d[2]), l2=Math.hypot(d[0],d[2]), g2=l-2*HEAD_R; if(g2<best[0]&&l2>1e-6) best=[g2,[d[0]/l2,d[2]/l2]]; }
  return best; }
/* how far apart two cats' bodies are (negative: they overlap), and which way to push a from b */
function gapOf(a,b){ var A=ends(a), B=ends(b), r=segSeg(A[0],A[1],B[0],B[1]), n=r[0]>1e-6?[(r[1][0]-r[2][0])/r[0],(r[1][1]-r[2][1])/r[0]]:[Math.sin(a.yaw+PI/2),Math.cos(a.yaw+PI/2)]; return [r[0]-2*BODY_R,n]; }

/* the room: walls on three sides, open toward the camera. boxes are [x0,x1,z0,z1] */
var World={ROOM:[-4.0,4.0,-1.2,8.4], THRONE:[-1.02,1.02,-1.3,0.96], TRAPS:[[-3.5,-1.0,4.30,4.60],[1.0,3.5,6.20,6.50]], TRAPH:0.24,
  TREATS:[[2.7,6.5],[-2.9,2.5],[2.9,1.5]], SEATSPOT:[0,SEAT,0.36], FRONT:[0,FLOOR,1.85],
  pushOut:function(x,z,r,b){ var cx=clamp(x,b[0],b[1]), cz=clamp(z,b[2],b[3]), dx=x-cx, dz=z-cz, d=Math.hypot(dx,dz);
    if(d>=r) return [x,z];
    if(d>1e-6) return [cx+dx/d*r,cz+dz/d*r];
    var m=[x-b[0],b[1]-x,z-b[2],b[3]-z], i=m.indexOf(Math.min.apply(null,m)); return i===0?[b[0]-r,z]:i===1?[b[1]+r,z]:i===2?[x,b[2]-r]:[x,b[3]+r]; },
  collide:function(x,z,r,h,cat){ var R=World.ROOM;
    if(cat&&cat.ground>FLOOR+0.1) return [clamp(x,-0.42,0.42),clamp(z,0.08,0.5)];          // up on the seat
    var q=[x,z];
    if(cat){ var E=ends(cat,x,z), pts=[E[0],[(E[0][0]+E[1][0])/2,(E[0][1]+E[1][1])/2],E[1]];          // three circles along her body
      for(var it=0;it<2;it++) pts.forEach(function(p0,i){ var off=[p0[0]-x,p0[1]-z], p=[q[0]+off[0],q[1]+off[1]], rr=BODY_R;
        var n=[clamp(p[0],R[0]+rr,R[1]-rr),clamp(p[1],R[2]+rr,R[3]-rr)]; n=World.pushOut(n[0],n[1],rr,World.THRONE); if(h<World.TRAPH&&i!==2) World.TRAPS.forEach(function(b){ n=World.pushOut(n[0],n[1],rr*0.8,b); });
        q=[q[0]+n[0]-p[0],q[1]+n[1]-p[1]]; }); }
    else { q=World.pushOut(clamp(x,R[0]+r,R[1]-r),clamp(z,R[2]+r,R[3]-r),r,World.THRONE); if(h<World.TRAPH) World.TRAPS.forEach(function(b){ q=World.pushOut(q[0],q[1],r*0.8,b); }); }
    // she is eased out of anything solid, never snapped out (a landing on top of the trap slides off it)
    var dx=q[0]-x, dz=q[1]-z, l=Math.hypot(dx,dz), mx=cat?Math.max(cat.v*1.25,2.6)*(cat.dt||0.016):l; if(l>mx){ dx*=mx/l; dz*=mx/l; } return [x+dx,z+dz]; },
  free:function(x,z,r){ var R=World.ROOM; if(x<R[0]+r||x>R[1]-r||z<R[2]+r||z>R[3]-r) return false; var p=World.pushOut(x,z,r,World.THRONE); if(p[0]!==x||p[1]!==z) return false;
    for(var i=0;i<World.TRAPS.length;i++){ p=World.pushOut(x,z,r,World.TRAPS[i]); if(p[0]!==x||p[1]!==z) return false; } return true; },
  nearTrap:function(x,z,r){ for(var i=0;i<World.TRAPS.length;i++){ var p=World.pushOut(x,z,r,World.TRAPS[i]); if(p[0]!==x||p[1]!==z) return true; } return false; },
  wall:function(x,z){ var R=World.ROOM; return Math.min(x-R[0],R[1]-x,z-R[2],R[3]-z); } };

function Game(rig){ this.rig=rig; this.t=0;
  this.kiki=new Cat(rig,{name:'kiki',x:0,z:1.9,yaw:0}); this.floofy=new Cat(rig,{name:'floofy',x:0.5,z:5.3,yaw:PI,sit:true,phase:0.4});
  this.holder='floofy'; this.state='wait'; this.cool=0; this.fly=null; this.winT=0; this.fleeing=false; this.aiT=0; this.aiTo=null; this.finger=null; this.stolen=0; this.caught=0;
  this.treats=World.TREATS.map(function(p){ return {x:p[0],z:p[1],back:0}; });
  this.cam={eye:[0,6,10],target:[0,0,3],zoom:3,near:1,far:40}; this.focus=[0,FLOOR+0.4,3.4]; this.closeW=0; this.place(); }
/* in: {finger:[x,z] or null (where on the floor the finger is), jump: true on the frame a jump is asked for} */
Game.prototype.step=function(dt,inp){ inp=inp||{}; this.t+=dt; var K=this.kiki, F=this.floofy, d=dist(K,F), self=this; this.finger=inp.finger||null; if(this.cool>0) this.cool-=dt;
  if(this.state==='wait'&&this.finger) this.state='chase';
  // Kiki: goes where the finger is
  var kw={to:null,speed:K.boost>0?3.3:2.05,sit:true,look:F.headP};
  if(this.state==='chase'||this.state==='return'){ if(this.finger) kw.to=this.finger; if(inp.jump) K.jump(4.3,2.6); }
  if(this.state==='chase'&&this.holder==='floofy'&&!K.air&&K.daze<=0&&this.cool<=0&&d<1.3&&K.v>0.9&&Math.abs(wrapA(Math.atan2(F.pos[0]-K.pos[0],F.pos[2]-K.pos[2])-K.yaw))<0.7) K.jump(3.4,2.9);   // the pounce
  if(this.state==='crowned'){ kw={to:null,sit:true,face:0,look:[this.cam.eye[0],this.cam.eye[1],this.cam.eye[2]]}; }
  // Floofy: runs with the crown, or chases it
  var fw={to:null,speed:2.2,sit:true,look:K.headP};
  if(this.state==='chase'&&this.holder==='floofy'){
    if(!this.fleeing&&d<2.5) this.fleeing=true; if(this.fleeing&&d>3.9) this.fleeing=false;
    if(this.fleeing){ this.aiT-=dt; if(this.aiT<=0||!this.aiTo){ this.aiT=0.22; this.aiTo=this.flee(); } fw.to=this.aiTo; fw.through=true; fw.speed=K.boost>0?2.35:2.2; fw.sit=false; }
    else fw.face=Math.atan2(K.pos[0]-F.pos[0],K.pos[2]-F.pos[2]); }
  else if(this.state==='return'&&this.holder==='kiki'){ fw.to=[K.pos[0],K.pos[2]]; fw.through=true; fw.speed=1.72; fw.sit=false;
    if(!F.air&&F.daze<=0&&this.cool<=0&&d<1.05&&F.v>0.9) F.jump(3.2,2.6); }
  else if(this.state==='leap'||this.state==='crowned'){ fw.to=[1.25,2.5]; fw.speed=1.2; fw.face=Math.atan2(0-F.pos[0],0.3-F.pos[2]); fw.look=K.headP; }
  K.step(dt,kw,World); F.step(dt,fw,World);
  // nobody gets stuck: a cat that is pressed against a trap and still wants to go hops it
  [[K,kw],[F,fw]].forEach(function(cw){ var c=cw[0]; c.stuck=(cw[1].to&&!c.air&&c.v>0.6&&c.vg<0.5*c.v&&World.nearTrap(c.pos[0],c.pos[2],c.radius*0.8+0.06))?(c.stuck||0)+dt:0; if(c.stuck>0.3){ c.stuck=0; c.jump(4.3,2.6); } });
  this.separate(dt);
  // treats
  this.treats.forEach(function(tr){ if(tr.back>0){ tr.back-=dt; return; } if(Math.hypot(tr.x-K.pos[0],tr.z-K.pos[2])<0.5&&K.pos[1]-K.ground<0.3){ tr.back=9; K.boost=4.2; } });
  // the crown changes heads when they touch
  var gp=contact(K,F)[0];
  if(this.cool<=0&&gp<0.06&&Math.abs(K.pos[1]-F.pos[1])<0.5){
    if(this.state==='chase'&&this.holder==='floofy'&&(K.air||K.v>1)){ this.give('kiki'); K.v=Math.min(K.v,0.4); F.daze=1.5; this.state='return'; this.cool=1.6; this.caught++; }
    else if(this.state==='return'&&this.holder==='kiki'&&(F.air||F.v>1)){ this.give('floofy'); F.v=Math.min(F.v,0.4); K.daze=1.0; this.state='chase'; this.fleeing=true; this.cool=1.8; this.stolen++; } }
  // home: with the crown, at the foot of the throne, she leaps up
  if(this.state==='return'&&this.holder==='kiki'&&!K.air&&K.daze<=0&&Math.abs(K.pos[0])<0.85&&K.pos[2]>0.95&&K.pos[2]<2.15){ K.leapTo(World.SEATSPOT,0.52); this.state='leap'; }
  if(this.state==='leap'&&!K.leap){ this.state='crowned'; this.winT=0; }
  if(this.state==='crowned'){ this.winT+=dt; if(this.winT>7){ this.give('floofy'); K.leapTo(World.FRONT,0.5); this.state='chase'; this.fleeing=true; this.cool=1.5; } }
  if(this.fly){ this.fly.t+=dt; if(this.fly.t>=this.fly.T) this.fly=null; }
  this.place(); };
/* push the two bodies apart so they only ever touch; and swing each tail away from the other cat */
Game.prototype.separate=function(dt){ var K=this.kiki, F=this.floofy;
  // a cat coming down from above gets eased aside on the way down; a push is never faster than a strong shove, so nobody jumps across the floor
  var hw=1-sstep(0.45,1.0,Math.abs(K.pos[1]-F.pos[1])), budget=6*dt;
  if(hw>0&&!K.leap&&!F.leap){ for(var it=0;it<4&&budget>1e-5;it++){ var g=contact(K,F); if(g[0]>=0) break; var p=Math.min(budget,(-g[0]+0.002)*hw), wk=K.air?0.65:0.5, n=g[1]; budget-=p;
      var kq=World.collide(K.pos[0]+n[0]*p*wk,K.pos[2]+n[1]*p*wk,K.radius,K.pos[1]-K.ground,K), fq=World.collide(F.pos[0]-n[0]*p*(1-wk),F.pos[2]-n[1]*p*(1-wk),F.radius,F.pos[1]-F.ground,F);
      K.pos[0]=kq[0]; K.pos[2]=kq[1]; F.pos[0]=fq[0]; F.pos[2]=fq[1]; } }
  [[K,F],[F,K]].forEach(function(pr){ var c=pr[0], o=pr[1], want=0, E=ends(o);
    (c.tailPts||[]).forEach(function(tp){ var hc=o.headC, nearHead=hc&&Math.hypot(tp[0]-hc[0],tp[1]-hc[1],tp[2]-hc[2])<HEAD_R+0.22; if(tp[1]>o.pos[1]+0.95&&!nearHead) return; var r=segSeg([tp[0],tp[2]],[tp[0],tp[2]],E[0],E[1]); if(r[0]<BODY_R+0.16||nearHead){
        var lx=(o.pos[0]-c.pos[0])*Math.cos(c.yaw)-(o.pos[2]-c.pos[2])*Math.sin(c.yaw); want=lx>0?40:-40; } });   // the other cat on her left: tail to her right
    c.tailAvoid=want; c.tailLift=want?1:0; }); };
Game.prototype.give=function(to){ var from=this[this.holder]; this.fly={p0:from.headP.slice(),t:0,T:0.5}; this.holder=to; };
/* where Floofy runs: the spot a couple of strides away that keeps him furthest from Kiki, off the walls, without doubling back */
Game.prototype.flee=function(){ var F=this.floofy, K=this.kiki, best=null, bs=-1e9;
  for(var i=0;i<20;i++){ var a=i/20*TAU, x=F.pos[0]+Math.sin(a)*1.9, z=F.pos[2]+Math.cos(a)*1.9; if(!World.free(x,z,0.4)||!World.free((x+F.pos[0])/2,(z+F.pos[2])/2,0.34)) continue;
    var s=Math.hypot(x-K.pos[0],z-K.pos[2])*1.0-Math.abs(wrapA(a-F.yaw))*0.42+Math.min(World.wall(x,z),1.3)*0.75; if(s>bs){ bs=s; best=[x,z]; } }
  return best||[F.pos[0],F.pos[2]]; };
Game.prototype.place=function(){ this.kiki.place(); this.floofy.place(); };
/* the crown's place this frame: on the head of whoever has it, or in the air between two heads. Returns a column-major matrix */
Game.prototype.crownM=function(){ var c=this[this.holder], M=new Float32Array(c.headM);
  if(this.fly){ var u=this.fly.t/this.fly.T, e=1-sstep(0,1,u), p0=this.fly.p0, p1=c.headP; M[12]+=(p0[0]-p1[0])*e; M[13]+=(p0[1]-p1[1])*e+0.7*4*u*(1-u); M[14]+=(p0[2]-p1[2])*e; }
  return M; };
/* the camera: above and behind Kiki, looking up the room, never turning, so a finger on the floor always means the same thing */
Game.prototype.camera=function(dt,asp){ var K=this.kiki, F=this.floofy, lead=[F.pos[0]-K.pos[0],F.pos[2]-K.pos[2]], ll=Math.hypot(lead[0],lead[1])||1, m=Math.min(1.9,ll*0.42);
  var ft=[clamp(K.pos[0]+lead[0]/ll*m,-2.6,2.6),FLOOR+0.45,clamp(K.pos[2]+lead[1]/ll*m,1.4,7.2)], a=Math.min(1,dt*3.2); for(var i=0;i<3;i++) this.focus[i]+=(ft[i]-this.focus[i])*a;
  this.wide=(this.wide||0)+(clamp((ll-2.4)*0.42,0,1.1)-(this.wide||0))*Math.min(1,dt*1.5);
  var el=0.86, dd=9, half=Math.max(3.0,1.75/asp)+this.wide, eyeG=[this.focus[0]*0.85,this.focus[1]+dd*Math.sin(el),this.focus[2]+dd*Math.cos(el)];
  var close=this.state==='crowned'&&this.winT>0.5&&this.winT<6.3?1:0; this.closeW+=(close-this.closeW)*Math.min(1,dt*1.6); var e=sstep(0,1,this.closeW);
  var tC=[0,0.62,0.34], eyeC=[0.9,1.25,4.6], hC=Math.max(1.05,0.72/asp);
  this.cam={eye:[lerp(eyeG[0],eyeC[0],e),lerp(eyeG[1],eyeC[1],e),lerp(eyeG[2],eyeC[2],e)],target:[lerp(this.focus[0],tC[0],e),lerp(this.focus[1],tC[1],e),lerp(this.focus[2],tC[2],e)],near:1,far:40};
  var dc=Math.hypot(this.cam.eye[0]-this.cam.target[0],this.cam.eye[1]-this.cam.target[1],this.cam.eye[2]-this.cam.target[2]); this.cam.zoom=dc/lerp(half,hC,e); return this.cam; };
Game.World=World;
if(CJS) module.exports=Game; else root.Game=Game;
})(this);
