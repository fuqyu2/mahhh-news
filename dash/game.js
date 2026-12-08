/* Mitzy's Dash Home, the rules. One finger: hold it on the road and she goes to it; lift it and she sits.
   Nobody can lose and nothing is timed. What stands in her way is something to wait for, walk round, or get distracted by:
   the geese crossing from the pond, the town plow coming down Abbot Street (it always stops for her), and a cardboard box.
   She hops the plow ridges by herself. If she sits still for a while, paw prints show the way.
   Nothing here draws; view.js does that. The same file runs in the motion check (tools/audit.js). */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var Cat=CJS?require('../chase/cat.js'):root.Cat, Route=CJS?require('./route.js'):root.Route, Poses=CJS?require('../fur/poses.js'):root.Poses;
var PP=Poses.P, PI=Math.PI, TAU=2*PI, FLOOR=Cat.FLOOR, HALF=Route.HALF, BACK=0.42, FRONT=0.60, BODY_R=0.25, LIM=HALF-BODY_R-0.12, HOPH=0.24;
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function lerp(a,b,t){ return a+(b-a)*t; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function wrapA(a){ while(a>PI) a-=TAU; while(a<-PI) a+=TAU; return a; }
function ease(o,key,target,rate,dt){ var y=o[key]-target, v=o[key+'V']||0, e=Math.exp(-rate*dt), a=v+rate*y; o[key]=target+(y+a*dt)*e; o[key+'V']=(v-a*rate*dt)*e; }

/* Mitzy: the cat from the chase, who can also curl up asleep. Like everything about her, sleep is something she eases into. */
function Mitzy(rig,o){ Cat.call(this,rig,o); this.napW=o.nap?1:0; this.napT=this.napW; this.s=o.s||0; this.d=o.d||0; }
Mitzy.prototype=Object.create(Cat.prototype);
Mitzy.prototype.pose=function(){ var P=Cat.prototype.pose.call(this); if(this.napW>0.002){ P=this.rig.blend(P,this.rig.solve(PP.sleep({})),sstep(0,1,this.napW)); this.P=P; } return P; };

/* which: the leg (0 is the first). save: what was kept from last time on this leg ({s,d,best,seen,done}), or nothing */
function Dash(rig,save,which){ save=save||{}; which=which||0; var leg=Route.LEGS[which], path=this.path=new Route.Path(leg), L=path.L, ob=leg.ob||{}, self=this; this.which=which; this.leg=leg; this.rig=rig; this.t=0; this.L=L;
  var s=clamp(save.s||0,0,L-5), d=clamp(save.d||0,-2.6,2.6), xz=path.xz(s,d), p=path.at(s);
  this.cat=new Mitzy(rig,{name:'mitzy',x:xz[0],z:xz[1],yaw:Math.atan2(p.tx,p.tz),nap:true,sit:true,s:s,d:d});
  this.state='nap'; this.finger=null; this.best=Math.max(s,save.best||0); this.done=!!save.done; this.idle=0; this.hintW=0; this.arriveT=0; this.sat=false;
  this.ridges=(ob.ridges||[]).map(function(m){ return path.sAt(m); });
  this.box={done:true,phase:'',t:0,kind:''}; if(ob.distract){ var D=ob.distract, bs=path.sAt(D.m)+(D.ds||0), bx=path.xz(bs,D.d), bp=path.at(bs); this.box={kind:D.kind,s:bs,d:D.d,x:bx[0],z:bx[1],yaw:Math.atan2(bp.tz,-bp.tx)+0.25,done:!!save.box,phase:'',t:0}; }
  this.geese={s:0,q:-7.4,dir:1,v:0,pause:1.5,list:[],kind:''}; if(ob.crossers){ var kids=ob.crossers.kind==='kids', n=kids?4:5, sp=kids?1.75:1.25; this.geese.kind=ob.crossers.kind; this.geese.s=path.sAt(ob.crossers.m); this.geese.speed=kids?0.7:0.85;
    for(var i=0;i<n;i++) this.geese.list.push({i:i,off:(i-(n-1)/2)*sp,ds:(kids?0.25:0.4)*Math.sin(i*1.9),x:0,z:0,yaw:0,y:0,up:0,block:0,honk:0,walk:i*0.3,tint:kids?[[0.85,0.20,0.25],[0.20,0.45,0.85],[0.95,0.75,0.15],[0.35,0.70,0.40]][i]:null}); }
  this.vehicle=ob.vehicle||null; this.plow=null; this.plowSeen=false; this.solids=[]; this.prints=[]; this.walked=0; this.side=1;
  this.pigeons=null; if(ob.pigeons){ this.pigeons={s:path.sAt(ob.pigeons.m),hops:0,list:[]}; for(i=0;i<6;i++) this.pigeons.list.push({i:i,ds:(hash(i*3.1)-0.5)*3,d:(hash(i*7.7)-0.5)*4.4,y:0,vy:0,peck:hash(i)*6,yaw:hash(i*5.3)*6.28,x:0,z:0}); this.placePigeons(); }
  this.bridge=leg.bridge?[path.sAt(leg.bridge[0]),path.sAt(leg.bridge[1])]:null; this.train=ob.train?{t:-1,pos:-90,on:false,seen:false}:null; if(this.bridge){ var bm=(this.bridge[0]+this.bridge[1])/2, ba=path.at(bm); this.trainAt={s:bm,x:ba.x,z:ba.z,tx:ba.tx,tz:ba.tz}; }
  this.hx=p.tx; this.hz=p.tz; this.focus=[xz[0]+p.tx*2.4,FLOOR+0.45,xz[1]+p.tz*2.4]; this.wide=1; this.closeW=0; this.cam={eye:[0,6,10],target:[0,0,0],zoom:3,near:1,far:70};
  this.world={collide:function(x,z,r,h,cat){ return self.collide(x,z,r,h,cat); }}; this.moveGeese(0.016); this.cat.place(); this.camera(0.016,0.75); this.wide=1; }
function hash(x){ var s=Math.sin(x*127.1+311.7)*43758.5453; return s-Math.floor(s); }
/* keep her on the road and out of anything solid. She is eased out, never snapped out. */
Dash.prototype.collide=function(x,z,r,h,cat){ if(!cat||cat.free) return [x,z]; var path=this.path, L=this.L, self=this, s=Math.sin(cat.yaw), k=Math.cos(cat.yaw), offs=[[-s*BACK,-k*BACK],[s*(FRONT-BACK)/2,k*(FRONT-BACK)/2],[s*FRONT,k*FRONT]], q=[x,z];
  for(var it=0;it<2;it++) offs.forEach(function(off,i){ var px=q[0]+off[0], pz=q[1]+off[1], loc=path.locate(px,pz,cat.s), ls=clamp(loc.s,-1.8,L+1.4), ld=clamp(loc.d,-LIM,LIM), nx=px, nz=pz;
    if(h<HOPH&&i!==2) self.ridges.forEach(function(rs){ var e=ls-rs, lim=0.2+BODY_R*0.8; if(Math.abs(e)<lim) ls=rs+(e<0?-lim:lim); });         // a plow ridge: solid unless she is in the air over it
    if(ls!==loc.s||ld!==loc.d){ var xz=path.xz(ls,ld); nx=xz[0]; nz=xz[1]; }
    self.solids.forEach(function(o){ if(h>o.top) return; var dx=nx-o.x, dz=nz-o.z, l=Math.hypot(dx,dz), rr=o.r+BODY_R; if(l>=rr) return; if(l<1e-5){ dx=o.bx||1; dz=o.bz||0; l=1; } dx/=l; dz/=l;
      if(o.bx!==undefined){ dx+=o.bx*0.45; dz+=o.bz*0.45; var m=Math.hypot(dx,dz); dx/=m; dz/=m; } nx=o.x+dx*rr; nz=o.z+dz*rr; });
    q=[q[0]+nx-px,q[1]+nz-pz]; });
  var dx=q[0]-x, dz=q[1]-z, l=Math.hypot(dx,dz), mx=Math.max(cat.v*1.25,2.6)*(cat.dt||0.016); if(l>mx){ dx*=mx/l; dz*=mx/l; } return [x+dx,z+dz]; };
/* the geese: five in a line, walking from the pond side to the woods and back. They stop for her; pressed, one flaps up out of her way. */
Dash.prototype.moveGeese=function(dt,wants){ var G=this.geese, C=this.cat, path=this.path, blocked=false;
  G.list.forEach(function(g){ var d=G.q+g.off, ahead=(C.d-d)*G.dir; if(g.y<0.5&&Math.abs(C.s-(G.s+g.ds))<0.8&&ahead>0&&ahead<1.05&&C.pos[1]-C.ground<0.5) blocked=true; });
  if(G.pause>0) G.pause-=dt; if(!G.list.length) return; ease(G,'v',G.pause>0||blocked?0:G.speed,4,dt); G.q+=G.dir*G.v*dt; if(G.dir*G.q>=7.4){ G.q=G.dir*7.4; G.dir=-G.dir; G.pause=4.5; G.v=0; G.vV=0; }
  var p=path.at(G.s), want=Math.atan2(G.dir*p.tz,-G.dir*p.tx);
  G.list.forEach(function(g){ var xz=path.xz(G.s+g.ds,G.q+g.off); g.x=xz[0]; g.z=xz[1]; g.yaw=wrapA(g.yaw+wrapA(want-g.yaw)*Math.min(1,dt*(2.2+0.3*g.i))); g.walk+=G.v*dt;
    var near=Math.hypot(C.pos[0]-g.x,C.pos[2]-g.z); g.block=(wants&&near<1.0&&C.vg<0.5&&!C.air)?g.block+dt:Math.max(0,g.block-dt*2); if(g.block>0.8){ if(G.kind==='geese') g.up=2.2; g.block=0; g.honk=0.6; }
    if(near<0.85&&g.honk<=-1.5) g.honk=0.6; g.honk-=dt; if(g.up>0) g.up-=dt; ease(g,'y',g.up>0?1.75:0,g.up>0?6:3.5,dt); if(g.y<0.001) g.y=Math.max(0,g.y); }); };
/* the town plow: comes down Abbot Street toward her on its own side, and stops for her if she is in front of it */
Dash.prototype.movePlow=function(dt){ var C=this.cat, path=this.path, P=this.plow;
  var V=this.vehicle; if(!V) return; if(!P){ if(!this.plowSeen&&this.state==='play'&&C.s>path.sAt(V.from)&&C.s<path.sAt(V.to)){ this.plowSeen=true; this.plow={kind:V.kind,s:Math.min(C.s+40,this.L+4),d:1.75,v:1.6,x:0,z:0,yaw:0}; } P=this.plow; if(!P) return; }
  var ahead=P.s-C.s, stop=ahead>0&&ahead<6.6&&C.d>-0.2; ease(P,'v',stop?0:1.6,2.5,dt); P.v=Math.max(0,P.v); P.s-=P.v*dt; var p=path.at(P.s), xz=path.xz(P.s,P.d); P.x=xz[0]; P.z=xz[1]; P.yaw=Math.atan2(-p.tx,-p.tz); P.waiting=stop;
  if(P.s<C.s-22||P.s<path.sAt(V.from)-7) this.plow=null; };
/* inp: {finger:[x,z] on the ground or null, down: true on the frame a finger lands} */
Dash.prototype.step=function(dt,inp){ inp=inp||{}; this.t+=dt; var C=this.cat, path=this.path, L=this.L, self=this, B=this.box, finger=inp.finger||null, cam=this.cam; this.finger=null;
  if(this.state==='nap'&&(inp.down||finger)){ this.state='play'; this.idle=0; }
  C.napT=(this.state==='nap'||(this.state==='sun'&&B.phase==='in'))?1:0; ease(C,'napW',C.napT,2.4,dt); C.napW=clamp(C.napW,0,1); var awake=C.napW<0.02;
  var w={to:null,speed:2.3,sit:true,look:null}, here=path.at(C.s);
  if(this.state==='play'){
    if(finger&&awake){ var f=path.locate(finger[0],finger[1],C.s,30), to=path.xz(clamp(f.s,-1.2,L+0.6),clamp(f.d,-3.0,3.0)), dist=Math.hypot(to[0]-C.pos[0],to[1]-C.pos[2]); w.to=to; w.speed=lerp(1.25,2.5,sstep(1.0,3.6,dist)); this.finger=to; this.fs=f.s; this.fd=f.d; this.idle=0; }
    else this.idle+=dt;
    var PL=this.plow; if(w.to&&PL&&PL.s-C.s>-2.8&&PL.s-C.s<7.5&&this.fs>C.s+0.5&&(C.d>-1.3||this.fd>-1.3)){ w.to=path.xz(Math.min(Math.max(this.fs,C.s+1.5),C.s+2.6),-1.9); w.speed=Math.max(w.speed,2.0); }   // the plow is in the way: she walks round it on the open side
    if(!B.done&&awake&&!C.air&&Math.hypot(B.x-C.pos[0],B.z-C.pos[2])<3.5&&C.s<B.s+0.5){ this.state=B.kind==='sun'?'sun':'box'; B.phase='go'; B.t=0; }       // a box, or a patch of sun. She has to.
    var TR=this.train; if(TR&&TR.on&&!TR.seen&&Math.abs(C.s-this.trainAt.s)<9&&TR.pos>-30&&TR.pos<8&&!C.air){ this.state='watch'; }
    if(C.s>L-3.4&&!C.air){ this.state='arrive'; this.arriveT=0; this.sat=false; } }
  if(this.state==='box'){ B.t+=dt; this.idle=0;
    if(B.phase==='go'){ var side=path.xz(B.s,B.d+1.05), at=Math.hypot(side[0]-C.pos[0],side[1]-C.pos[2])<0.3||B.t>3.5, fy=Math.atan2(B.x-C.pos[0],B.z-C.pos[2]);
      if(!at){ w.to=side; w.speed=1.6; } else { w={to:null,sit:false,face:fy,look:[B.x,FLOOR+0.3,B.z]}; if(Math.abs(wrapA(fy-C.yaw))<0.03&&C.v<0.08&&!C.air&&!C.leap) this.hop([B.x,FLOOR+0.05,B.z],0.42,0,'in'); } }
    else if(B.phase==='in'){ w={to:null,sit:true,face:Math.atan2(-this.hx,-this.hz),look:cam.eye}; if(inp.down&&B.t>1.2){ B.phase='turn'; B.t=0; } }
    else if(B.phase==='turn'){ var out=path.xz(B.s+1.5,B.d+1.9), oy=Math.atan2(out[0]-C.pos[0],out[1]-C.pos[2]); w={to:null,sit:false,face:oy,look:[out[0],FLOOR+0.4,out[1]]}; if(Math.abs(wrapA(oy-C.yaw))<0.03||B.t>3) this.hop([out[0],FLOOR,out[1]],0.46,1.2,'out'); }
    else if(!C.leap){ C.free=false; B.done=true; B.phase=''; this.state='play'; } }
  if(this.state==='sun'){ B.t+=dt; this.idle=0;
    if(B.phase==='go'){ var spt=[B.x,B.z]; if(Math.hypot(spt[0]-C.pos[0],spt[1]-C.pos[2])>0.25&&B.t<4){ w.to=spt; w.speed=1.3; } else { B.phase='in'; B.t=0; } }
    else if(B.phase==='in'){ w={to:null,sit:true,look:null}; if(inp.down&&B.t>1.2){ B.phase='out'; B.t=0; } }
    else { w={to:null,sit:true,look:cam.eye}; if(C.napW<0.02){ B.done=true; B.phase=''; this.state='play'; } } }
  if(this.state==='watch'){ var TT=this.train, ta=this.trainAt, tp=[ta.x+ta.tz*TT.pos,FLOOR-1.6,ta.z-ta.tx*TT.pos]; w={to:null,sit:true,face:Math.atan2(tp[0]-C.pos[0],tp[2]-C.pos[2]),look:tp}; this.idle=0; if(TT.pos>14||!TT.on){ TT.seen=true; this.state='play'; } }
  if(this.state==='arrive'){ this.arriveT+=dt; this.idle=0; var spot=path.xz(L-1.3,this.leg.finish==='mcd'?-2.6:-0.9); if(!this.sat&&Math.hypot(spot[0]-C.pos[0],spot[1]-C.pos[2])>0.3&&this.arriveT<5){ w.to=spot; w.speed=1.5; } else { this.sat=true; w={to:null,sit:true,face:Math.atan2(-this.hx,-this.hz),look:cam.eye}; this.done=true; } }
  // what she looks at: a goose in her way, the plow, the road ahead; the person holding the iPad when she has nothing to do
  var G=this.geese, P=this.plow, near=null, nd=3.6; G.list.forEach(function(g){ var e=Math.hypot(g.x-C.pos[0],g.z-C.pos[2]); if(e<nd){ nd=e; near=g; } });
  var PG=this.pigeons, pn=null; if(PG&&!PG.gone) PG.list.forEach(function(b){ var e=Math.hypot(b.x-C.pos[0],b.z-C.pos[2]); if(e<5&&(!pn||e<pn[0])) pn=[e,b]; });
  if(!w.look){ if(near) w.look=[near.x,FLOOR+0.9+near.y,near.z]; else if(pn) w.look=[pn[1].x,FLOOR+0.15+pn[1].y,pn[1].z]; else if(P&&Math.abs(P.s-C.s)<10) w.look=[P.x,FLOOR+1.2,P.z]; else if(w.to){ var a=path.at(C.s+5); w.look=[a.x,FLOOR+0.55,a.z]; } else if(this.idle>1.5) w.look=cam.eye; }
  // she hops a plow ridge by herself
  if(!C.air&&!C.leap&&awake){ var vs=C.v*(Math.sin(C.yaw)*here.tx+Math.cos(C.yaw)*here.tz); this.ridges.forEach(function(rs){ var e=(rs-C.s)*(vs>0?1:-1); if(Math.abs(vs)>0.55&&e>0&&e<1.0+0.12*Math.abs(vs)) C.jump(4.3,2.6); }); }
  var px=C.pos[0], pz=C.pos[2]; C.step(dt,w,this.world); var loc=path.locate(C.pos[0],C.pos[2],C.s); C.s=loc.s; C.d=loc.d; this.best=Math.max(this.best,C.s);
  // nobody gets stuck: pressed against a ridge and still wanting to go, she hops it
  var nearRidge=this.ridges.some(function(rs){ return Math.abs(rs-C.s)<1.1; }); C.stuck=(w.to&&!C.air&&C.v>0.6&&C.vg<0.5*C.v&&nearRidge)?(C.stuck||0)+dt:0; if(C.stuck>0.3){ C.stuck=0; C.jump(4.3,2.6); }
  this.moveGeese(dt,!!w.to); this.movePlow(dt); this.movePigeons(dt); this.moveTrain(dt); P=this.plow;
  // what is solid this moment
  var S=this.solids=[]; G.list.forEach(function(g){ if(g.y<0.55) S.push({x:g.x,z:g.z,r:G.kind==='kids'?0.3:0.36,top:0.9}); });
  if(P){ var pt=path.at(P.s), bx=-pt.tz, bz=pt.tx; [-0.9,0.9,2.35].forEach(function(lz){ S.push({x:P.x-pt.tx*lz,z:P.z-pt.tz*lz,r:1.35,top:9,bx:bx,bz:bz}); }); }
  if(this.state!=='box'&&B.kind==='box') S.push({x:B.x,z:B.z,r:0.62,top:0.5});
  // her prints in the snow
  if(!C.air&&!C.leap){ this.walked+=Math.hypot(C.pos[0]-px,C.pos[2]-pz); if(this.walked>0.34){ this.walked=0; this.side=-this.side; var cy=Math.cos(C.yaw), sy=Math.sin(C.yaw); this.prints.push({x:C.pos[0]+cy*0.1*this.side-sy*0.25,z:C.pos[2]-sy*0.1*this.side-cy*0.25,yaw:C.yaw,t:this.t}); if(this.prints.length>44) this.prints.shift(); } }
  ease(this,'hintW',this.state==='play'&&this.idle>8?1:0,2.5,dt); this.hintW=clamp(this.hintW,0,1);
  this.lid=Math.max(C.lid,sstep(0.25,0.8,C.napW)); C.place(); };
/* the pigeons in town: they peck, and when she comes close they flutter a few strides up the road; the third time they fly off */
Dash.prototype.placePigeons=function(){ var PG=this.pigeons, path=this.path; PG.list.forEach(function(b){ var xz=path.xz(PG.s+b.ds,b.d); b.x=xz[0]; b.z=xz[1]; }); };
Dash.prototype.movePigeons=function(dt){ var PG=this.pigeons, C=this.cat, path=this.path; if(!PG||PG.gone) return;
  if(PG.fly){ var F=PG.fly; F.t+=dt; var u=Math.min(1,F.t/F.T); PG.s=F.s0+(F.s1-F.s0)*sstep(0,1,u); PG.list.forEach(function(b){ b.y=(PG.hops>=3?u*u*14:1.4*Math.sin(Math.PI*u))*(0.8+0.4*hash(b.i*9.1)); b.flap=1; }); if(u>=1){ PG.fly=null; if(PG.hops>=3) PG.gone=true; PG.list.forEach(function(b){ b.y=0; b.flap=0; }); } }
  else if(PG.list.some(function(b){ return Math.hypot(b.x-C.pos[0],b.z-C.pos[2])<2.3; })){ PG.hops++; PG.fly={t:0,T:PG.hops>=3?2.4:1.3,s0:PG.s,s1:Math.min(this.L-6,PG.s+(PG.hops>=3?16:6.5))}; }
  PG.list.forEach(function(b){ b.peck+=dt; }); this.placePigeons(); };
/* the commuter train under the bridge: the first one comes as she reaches the bridge, then one every half minute */
Dash.prototype.moveTrain=function(dt){ var TR=this.train, C=this.cat; if(!TR) return;
  if(!TR.on){ if(TR.t<0){ if(C.s>this.bridge[0]-10) TR.t=0.01; } else { TR.t+=dt; if(TR.t>0.01&&(TR.next===undefined||TR.t>TR.next)){ TR.on=true; TR.pos=-80; } } }
  else { TR.pos+=8.5*dt; if(TR.pos>110){ TR.on=false; TR.t=0.02; TR.next=30; } } };
/* a leap into or out of the box. She has already turned to face it, so she keeps the way she is facing: nothing snaps. */
Dash.prototype.hop=function(to,T,keep,phase){ var C=this.cat, y=C.yaw; C.free=true; if(C.leapTo(to,T,keep)){ C.yaw=y; this.box.phase=phase; this.box.t=0; } };
/* the paw prints that show the way: [x,z,yaw] */
Dash.prototype.hints=function(){ var out=[], C=this.cat, path=this.path; for(var i=0;i<8;i++){ var s=C.s+1.3+i*0.72, d=C.d*Math.max(0,1-i/5)+(i%2?0.11:-0.11), p=path.at(s), xz=path.xz(s,d); out.push([xz[0],xz[1],Math.atan2(p.tx,p.tz)]); } return out; };
Dash.prototype.snapshot=function(){ var C=this.cat; return {v:2,leg:this.which+1,s:Math.round(C.s*100)/100,d:Math.round(C.d*100)/100,best:Math.round(this.best*100)/100,box:this.box.done,done:this.done,L:this.L}; };
/* the camera rides behind and above her and turns with the road, so up the screen is always the way home */
Dash.prototype.camera=function(dt,asp){ var C=this.cat, p=this.path.at(C.s+3.5), a=Math.min(1,dt*1.5); this.hx+=(p.tx-this.hx)*a; this.hz+=(p.tz-this.hz)*a; var l=Math.hypot(this.hx,this.hz)||1, hx=this.hx/l, hz=this.hz/l;
  var ft=[C.pos[0]+hx*3.4,FLOOR+0.45,C.pos[2]+hz*3.4]; a=Math.min(1,dt*3.2); for(var i=0;i<3;i++) this.focus[i]+=(ft[i]-this.focus[i])*a;
  ease(this,'wide',this.state==='nap'?1:0,1.1,dt); var wd=clamp(this.wide,0,1.2), el=(asp>1?0.56:0.66)+0.10*wd, dd=11+3.5*wd, half=Math.max(5.0,5.5/asp)*(1+0.2*wd);
  var eyeG=[this.focus[0]-hx*dd*Math.cos(el),this.focus[1]+dd*Math.sin(el),this.focus[2]-hz*dd*Math.cos(el)];
  var close=(this.state==='arrive'&&this.sat)||(this.state==='box'&&this.box.phase==='in'&&this.box.t>0.5)||(this.state==='sun'&&this.box.phase==='in'&&this.box.t>1)?1:0; ease(this,'closeW',close,1.4,dt); var e=sstep(0,1,clamp(this.closeW,0,1));
  var tC=[C.pos[0],C.pos[1]+0.5,C.pos[2]], eyeC=[tC[0]-hx*4.4,tC[1]+2.7,tC[2]-hz*4.4], hC=Math.max(1.5,1.25/asp);
  this.cam={eye:[lerp(eyeG[0],eyeC[0],e),lerp(eyeG[1],eyeC[1],e),lerp(eyeG[2],eyeC[2],e)],target:[lerp(this.focus[0],tC[0],e),lerp(this.focus[1],tC[1],e),lerp(this.focus[2],tC[2],e)],near:1,far:70,h:[hx,hz]};
  var dc=Math.hypot(this.cam.eye[0]-this.cam.target[0],this.cam.eye[1]-this.cam.target[1],this.cam.eye[2]-this.cam.target[2]); this.cam.zoom=dc/lerp(half,hC,e); return this.cam; };
Dash.FLOOR=FLOOR;
if(CJS) module.exports=Dash; else root.Dash=Dash;
})(this);
