/* Mitzy's Dash Home, the rules. One finger: hold it on the road and she goes to it; lift it and she sits.
   Nobody can lose and nothing is timed. What stands in her way is something to wait for, walk round, or get distracted by:
   the geese crossing from the pond, the town plow coming down Abbot Street (it always stops for her), and a cardboard box.
   She hops the plow ridges by herself. If she sits still for a while, paw prints show the way.
   Nothing here draws; view.js does that. The same file runs in the motion check (tools/audit.js). */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var Trouble=CJS?require('./trouble.js'):root.DashTrouble, Friends=CJS?require('./friends.js'):root.DashFriends, Cat=CJS?require('../../chase/cat.js'):root.Cat, Route=CJS?require('./route.js'):root.Route, Poses=CJS?require('../../fur/poses.js'):root.Poses, Sky=CJS?require('./sky.js'):root.Sky, Rig=CJS?require('../../fur/rig.js'):root.Rig;
var PP=Poses.P, PI=Math.PI, TAU=2*PI, FLOOR=Cat.FLOOR, HALF=Route.HALF, BACK=0.42, FRONT=0.60, BODY_R=0.25, LIM=HALF-BODY_R-0.12, HOPH=0.24, RUN=5.6, SPRINT=8.8, WALK=2.8, FLIPV=6.4, HOPV=4.6;
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function lerp(a,b,t){ return a+(b-a)*t; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function wrapA(a){ while(a>PI) a-=TAU; while(a<-PI) a+=TAU; return a; }
function ease(o,key,target,rate,dt){ var y=o[key]-target, v=o[key+'V']||0, e=Math.exp(-rate*dt), a=v+rate*y; o[key]=target+(y+a*dt)*e; o[key+'V']=(v-a*rate*dt)*e; }

/* Mitzy: the cat from the chase, who can also curl up asleep. Like everything about her, sleep is something she eases into. */
function Mitzy(rig,o){ Cat.call(this,rig,o); this.napW=o.nap?1:0; this.napT=this.napW; this.s=o.s||0; this.d=o.d||0; }
Mitzy.prototype=Object.create(Cat.prototype);
/* her whole body turned about her middle, for the backflip: nose up and over, eased in and out so nothing snaps */
Mitzy.prototype.place=function(){ var rig=this.rig, P=this.pose(), F=this.flip, place={pos:this.pos,yaw:this.yaw};
  var SP=this.spin; if(SP){ if(Math.abs(SP.a)>1e-4){ place.tilt=Rig.q.axis(SP.axis,SP.a); place.pivot=SP.pivot||[0,0.32,0]; } }   // tumbles, rolls and shakes from trouble.js
  else if(F){ var u=clamp(F.t/F.T,0,1), a=-TAU*sstep(0.06,0.94,u); if(Math.abs(a)>1e-4&&Math.abs(a+TAU)>1e-4){ place.tilt=Rig.q.axis([1,0,0],a); place.pivot=[0,0.32,0]; } }
  rig.update(P,place); this.rows.set(rig.rows); this.headM=rig.mat4('head'); this.headP=rig.gp[rig.I.head].slice(); this.headC=rig.carry('head',[0,0.78,0.70]); };
Mitzy.prototype.pose=function(){ var P=Cat.prototype.pose.call(this); if(this.napW>0.002){ P=this.rig.blend(P,this.rig.solve(PP.sleep({})),sstep(0,1,this.napW)); this.P=P; } return P; };

/* which: the leg (0 is the first). save: what was kept from last time on this leg ({s,d,best,seen,done}), or nothing */
function Dash(rig,save,which){ save=save||{}; which=which||0; var leg=Route.TRIP[which], path=this.path=new Route.Path(leg), L=path.L, ob=leg.ob||{}, self=this; this.which=which; this.leg=leg; this.rig=rig; this.t=0; this.L=L;
  var s=clamp(save.s||0,0,L-5), d=clamp(save.d||0,-2.6,2.6), xz=path.xz(s,d), p=path.at(s);
  var enter=!!save.enter; this.cat=new Mitzy(rig,{name:'mitzy',x:xz[0],z:xz[1],yaw:Math.atan2(p.tx,p.tz),nap:!enter,sit:!enter,s:s,d:d});
  this.state=enter?'play':'nap'; /* enter: she has just come down the stairs into this room, awake */ this.startS=s; this.finger=null; this.best=Math.max(s,save.best||0); this.done=!!save.done; this.idle=0; this.hintW=0; this.arriveT=0; this.sat=false;
  this.ridges=(ob.ridges||[]).map(function(m){ return path.sAt(m); });
  this.box={done:true,phase:'',t:0,kind:''}; if(ob.distract){ var D=ob.distract, bs=path.sAt(D.m)+(D.ds||0), bx=path.xz(bs,D.d), bp=path.at(bs); this.box={kind:D.kind,s:bs,d:D.d,x:bx[0],z:bx[1],yaw:Math.atan2(bp.tz,-bp.tx)+0.25,done:!!save.box,phase:'',t:0}; }
  this.geese={s:0,q:-7.4,dir:1,v:0,pause:1.5,list:[],kind:''}; if(ob.crossers){ var kids=ob.crossers.kind==='kids', n=kids?4:5, sp=kids?1.75:1.25; this.geese.kind=ob.crossers.kind; this.geese.s=path.sAt(ob.crossers.m); this.geese.speed=kids?0.7:0.85;
    for(var i=0;i<n;i++) this.geese.list.push({i:i,off:(i-(n-1)/2)*sp,ds:(kids?0.25:0.4)*Math.sin(i*1.9),x:0,z:0,yaw:0,y:0,up:0,block:0,honk:0,walk:i*0.3,tint:kids?[[0.85,0.20,0.25],[0.20,0.45,0.85],[0.95,0.75,0.15],[0.35,0.70,0.40]][i]:null}); }
  this.vehicle=ob.vehicle||null; this.plow=null; this.plowSeen=false; this.solids=[]; this.prints=[]; this.walked=0; this.side=1;
  this.pigeons=null; if(ob.pigeons){ this.pigeons={s:path.sAt(ob.pigeons.m),hops:0,list:[]}; for(i=0;i<6;i++) this.pigeons.list.push({i:i,ds:(hash(i*3.1)-0.5)*3,d:(hash(i*7.7)-0.5)*4.4,y:0,vy:0,peck:hash(i)*6,yaw:hash(i*5.3)*6.28,x:0,z:0}); this.placePigeons(); }
  this.bridge=leg.bridge?[path.sAt(leg.bridge[0]),path.sAt(leg.bridge[1])]:null; this.train=ob.train?{t:-1,pos:-90,on:false,seen:false}:null; if(this.bridge){ var bm=(this.bridge[0]+this.bridge[1])/2, ba=path.at(bm); this.trainAt={s:bm,x:ba.x,z:ba.z,tx:ba.tx,tz:ba.tz}; }
  // where she walks rather than runs: the landmarks, the crossing, the patch of sun, the pigeons, the bridge, the start and the end
  var Z=this.zones=[[L-10,L+20]]; (leg.marks||[]).forEach(function(mk){ var ms=path.sAt(mk.m); Z.push([ms-6,ms+5]); }); if(ob.crossers) Z.push([this.geese.s-10,this.geese.s+5]); if(ob.distract) Z.push([this.box.s-8,this.box.s+3]); if(this.pigeons) Z.push([this.pigeons.s-8,this.pigeons.s+12]); if(this.bridge) Z.push([this.bridge[0]-3,this.bridge[1]+1]); (leg.walk||[]).forEach(function(z){ Z.push(z); });
  // the long open stretches between landmarks, where she can open up into a sprint: nothing to walk for within 8 behind and 30 ahead, the road nearly straight
  var OPEN=this.open=new Uint8Array(Math.max(1,Math.ceil(L)+2)); var SZ=Z.slice(); (leg.stops||[]).forEach(function(st){ if(st.m>0&&st.m<leg.metres-5){ var q=path.sAt(st.m); SZ.push([q-6,q+4]); } }); (ob.sleds||[]).forEach(function(e){ var q=path.sAt(e.m); SZ.push([q-2,q+2]); });
  for(var os=0;os<OPEN.length;os++){ var ok=os>12&&os<L-30; for(var zi=0;ok&&zi<SZ.length;zi++) if(SZ[zi][1]>os-8&&SZ[zi][0]<os+30) ok=false; for(var ks=os-2;ok&&ks<=os+16;ks+=1) if(Math.abs(path.at(ks).k)>0.07) ok=false; OPEN[os]=ok?1:0; }
  this.sprintW=0; this.boundT=0;
  // the places where she stops a moment and turns to you, with the place behind her
  this.poses=[]; (leg.stops||[]).forEach(function(st){ if(st.m<=0||st.quiet||st.m>=leg.metres-5||/(Street|Road|Lane|St|Rd|Ln)$/.test(st.name)) return; var ps=path.sAt(st.m), side=1, best=1e9; (leg.marks||[]).forEach(function(mk){ var e=Math.abs(mk.m-st.m); if(e<best&&e<60){ best=e; side=mk.side==='R'?-1:1; } }); self.poses.push({s:ps+1.5,name:st.name,side:side,done:ps+1.5<s+2}); });
  this.poseT=0; this.posing=null; this.poseW=0; this.zoneW=0; this.glance=0; this.glanceAt=9+hash(which+1)*6; this.runW=0; this.cap=WALK; this.dodge=null; this.skyOff=hash(which*7.3+0.5)*Sky.LOOP; this.sky=leg.inside?Sky.inside(leg.room):Sky.at(leg.id-1,s/L,0,this.skyOff); this.flips=0;
  this.hx=p.tx; this.hz=p.tz; this.focus=[xz[0]+p.tx*2.4,FLOOR+0.45,xz[1]+p.tz*2.4]; this.wide=1; this.closeW=0; this.cam={eye:[0,6,10],target:[0,0,0],zoom:3,near:1,far:160};
  var tp=ob.tape; this.tape=!tp?null:tp==='find'?(this.done?'mouth':'ground'):tp==='home'?(this.done?'down':'mouth'):'mouth';   // the tape: found on the step at 33 Balmoral, carried home in her mouth, set down at Mom's door
  if(this.tape){ var tq=path.xz(L-2.2,tp==='home'?-3.6:-3.35), ta=path.at(L-2.2); this.tapeGround={x:tq[0],z:tq[1],yaw:Math.atan2(ta.tx,ta.tz)+0.4}; }
  this.setupTrouble(); this.setupFriends(save);
  this.world={collide:function(x,z,r,h,cat){ return self.collide(x,z,r,h,cat); }}; this.moveGeese(0.016); this.cat.place(); this.camera(0.016,0.75); this.wide=1; }
/* The camera swings round when she turns back. A finger held still keeps her going the way she was going, not the way the swung screen now points;
   moving the finger a good way (unit = the short side of the screen, in the same units as touch.x and touch.y) takes the new view. */
Dash.prototype.steer=function(touch,f,unit){ if(!f||this.cy===undefined) return f; var far=Math.hypot(touch.x-touch.lx,touch.y-touch.ly)>unit*0.09;
  if(touch.dir===undefined||touch.dir===this.dir||far){ touch.dir=this.dir; touch.cy=this.cy; touch.lx=touch.x; touch.ly=touch.y; return f; }
  var C=this.cat, vx=f[0]-C.pos[0], vz=f[1]-C.pos[2], a=wrapA(touch.cy-this.cy), c=Math.cos(a), sn=Math.sin(a); return [C.pos[0]+vx*c+vz*sn,C.pos[2]+vz*c-vx*sn]; };
Dash.prototype.inZone=function(s){ for(var i=0;i<this.zones.length;i++){ var z=this.zones[i]; if(s>z[0]&&s<z[1]) return true; } return false; };
function hash(x){ var s=Math.sin(x*127.1+311.7)*43758.5453; return s-Math.floor(s); }
/* keep her on the road and out of anything solid. She is eased out, never snapped out. */
Dash.prototype.collide=function(x,z,r,h,cat){ if(!cat||cat.free) return [x,z]; var path=this.path, L=this.L, self=this, s=Math.sin(cat.yaw), k=Math.cos(cat.yaw), offs=[[-s*BACK,-k*BACK],[s*(FRONT-BACK)/2,k*(FRONT-BACK)/2],[s*FRONT,k*FRONT]], q=[x,z];
  for(var it=0;it<2;it++) offs.forEach(function(off,i){ var px=q[0]+off[0], pz=q[1]+off[1], loc=path.locate(px,pz,cat.s), ls=clamp(loc.s,-1.8,L+1.4), ld=clamp(loc.d,-LIM,LIM), nx=px, nz=pz;
    if(h<HOPH&&i!==2) self.ridges.forEach(function(rs){ var e=ls-rs, lim=0.2+BODY_R*0.8; if(Math.abs(e)<lim) ls=rs+(e<0?-lim:lim); });         // a plow ridge: solid unless she is in the air over it
    if(ls!==loc.s||ld!==loc.d){ var ta=path.at(loc.s), es=ls-loc.s, ed=ld-loc.d; nx=px+ta.tx*es+ta.tz*ed; nz=pz+ta.tz*es-ta.tx*ed; }   // move only by the correction, so a point held at the edge never drags her back
    self.solids.forEach(function(o){ if(h>o.top||(o.who&&o.who===cat.name)) return; var dx=nx-o.x, dz=nz-o.z, l=Math.hypot(dx,dz), rr=o.r+BODY_R; if(l>=rr) return; if(l<1e-5){ dx=o.bx||1; dz=o.bz||0; l=1; } dx/=l; dz/=l;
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
/* the plow does not stop for her any more (a hit is in trouble.js); the fire truck still does */
Dash.prototype.movePlow=function(dt){ var C=this.cat, path=this.path, P=this.plow;
  var V=this.vehicle; if(!V) return; if(!P){ if(!this.plowSeen&&this.state==='play'&&C.s>path.sAt(V.from)&&C.s<path.sAt(V.to)){ this.plowSeen=true; this.plow={kind:V.kind,s:Math.min(C.s+40,this.L+4),d:1.75,v:1.6,x:0,z:0,yaw:0}; } P=this.plow; if(!P) return; }
  var plow=P.kind==='plow', ahead=P.s-C.s, stop=!plow&&ahead>0&&ahead<6.6&&C.d>-0.2; ease(P,'v',stop?0:plow?2.6:1.6,2.5,dt); P.v=Math.max(0,P.v); P.s-=P.v*dt; var p=path.at(P.s), xz=path.xz(P.s,P.d); P.x=xz[0]; P.z=xz[1]; P.yaw=Math.atan2(-p.tx,-p.tz); P.waiting=stop;
  if(P.s<C.s-22||P.s<path.sAt(V.from)-7) this.plow=null; };
/* inp: {finger:[x,z] on the ground or null, down: true on the frame a finger lands} */
Dash.prototype.step=function(dt,inp){ inp=inp||{}; this.t+=dt; var C=this.cat, path=this.path, L=this.L, self=this, B=this.box, finger=inp.finger||null, cam=this.cam; this.finger=null;
  if(this.state==='nap'&&(inp.down||finger)){ this.state='play'; this.idle=0; }
  C.napT=(this.state==='nap'||(this.state==='sun'&&B.phase==='in'))?1:0; ease(C,'napW',C.napT,C.napT?2.4:5.5,dt); C.napW=clamp(C.napW,0,1); var awake=C.napW<0.02;
  var w={to:null,speed:2.3,sit:true,look:null}, here=path.at(C.s);
  if(this.state==='play'){
    if(finger&&awake){ var f=path.locate(finger[0],finger[1],C.s,30), to=path.xz(clamp(f.s,-1.2,L+0.6),clamp(f.d,-3.0,3.0)), dist=Math.hypot(to[0]-C.pos[0],to[1]-C.pos[2]); w.to=to; var far=inp.reach!=null?Math.min(sstep(0.05,0.34,inp.reach),sstep(0.3,2.4,dist)):sstep(0.5,7.5,dist); w.speed=Math.min(lerp(1.15,RUN+(SPRINT-RUN)*this.sprintW,far),this.cap);   // reach: how far the finger is from her on the screen, a share of its short side, so a finger far below her counts as much as one far up the road
    this.finger=to; this.fs=f.s; this.fd=f.d; this.idle=0; }
    else this.idle+=dt;
    var PL=this.plow; if(w.to&&PL&&PL.kind!=='plow'&&PL.s-C.s>-2.8&&PL.s-C.s<7.5&&this.fs>C.s+0.5&&(C.d>-1.3||this.fd>-1.3)){ w.to=path.xz(Math.min(Math.max(this.fs,C.s+1.5),C.s+2.6),-1.9); w.speed=Math.max(w.speed,2.0); }   // the plow is in the way: she walks round it on the open side
    // the gestures: tap her for a backflip, flick up to jump, flick sideways to dodge
    if(awake&&inp.tapCat&&!C.air&&!C.leap){ if(C.jump(FLIPV,0)){ C.flip={t:0,T:2*FLIPV/Cat.GRAV}; this.flips++; } }
    else if(awake&&inp.flick==='up'&&!C.air&&!C.leap) C.jump(HOPV,Math.max(1.4,C.v));
    else if(awake&&(inp.flick==='left'||inp.flick==='right')&&!this.dodge&&!C.leap&&!C.air){ var dside=inp.flick==='left'?1:-1, dto=clamp(C.d+dside*1.9,-LIM+0.1,LIM-0.1); if(Math.abs(dto-C.d)>0.3){ this.dodge={t:0,T:0.42,from:C.d,to:dto}; C.jump(2.6,C.v); } }
    // now and then she glances back at you over her shoulder
    if(this.glance>0) this.glance-=dt; else if(this.t>this.glanceAt&&C.v>0.8&&!C.air){ this.glance=1.5; this.glanceAt=this.t+13+hash(this.t)*10; }
    if(this.glance>0&&w.to) w.look=cam.eye;
    // at a landmark she stops a moment and turns to you
    if(awake&&!C.air&&!C.flip) this.poses.forEach(function(ps){ if(!ps.done&&C.s>ps.s&&self.state==='play'){ ps.done=true; self.state='pose'; self.posing=ps; self.poseT=0; } });
    if(!B.done&&awake&&!C.air&&Math.hypot(B.x-C.pos[0],B.z-C.pos[2])<3.5&&C.s<B.s+0.5){ this.state=B.kind==='sun'?'sun':'box'; B.phase='go'; B.t=0; }       // a box, or a patch of sun. She has to.
    var TR=this.train; if(TR&&TR.on&&!TR.seen&&Math.abs(C.s-this.trainAt.s)<9&&TR.pos>-30&&TR.pos<8&&!C.air){ this.state='watch'; }
    if(C.s>L-(this.leg.finish==='house'||this.leg.finish==='home'?3.0:3.4)&&!C.air&&!this.leg.stairs){ this.state='arrive'; this.arriveT=0; this.sat=false; }
    if(this.leg.stairs&&C.s>L-1.2){ this.atStairs=true; w.to=path.xz(L+4,clamp(C.d,-1,1)); w.speed=Math.max(w.speed||0,2.4); w.sit=false; } }   // part D: at a stair door she goes on through, and the next room follows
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
  if(this.state==='pose'){ this.poseT+=dt; this.idle=0; var pe=this.poseEye(); w={to:null,sit:true,face:Math.atan2(pe[0]-C.pos[0],pe[2]-C.pos[2]),look:[pe[0],pe[1]-0.6,pe[2]]}; if(this.poseT>3.6||(inp.down&&this.poseT>1.2)){ this.state='play'; this.posing=null; } }
  if(this.state==='watch'){ var TT=this.train, ta=this.trainAt, tp=[ta.x+ta.tz*TT.pos,FLOOR-1.6,ta.z-ta.tx*TT.pos]; w={to:null,sit:true,face:Math.atan2(tp[0]-C.pos[0],tp[2]-C.pos[2]),look:tp}; this.idle=0; if(TT.pos>14||!TT.on){ TT.seen=true; this.state='play'; } }
  if(this.state==='arrive'){ this.arriveT+=dt; this.idle=0; var fin=this.leg.finish, door=fin==='house'||fin==='home', spot=door?path.xz(L-2.2,-2.75):path.xz(L-1.3,fin==='mcd'?-2.6:-0.9); if(!this.sat&&Math.hypot(spot[0]-C.pos[0],spot[1]-C.pos[2])>0.3&&this.arriveT<5){ w.to=spot; w.speed=1.5; } else { this.sat=true; w={to:null,sit:true,face:Math.atan2(-this.hx,-this.hz),look:cam.eye}; if(!this.done) this.tapeAt(); this.done=true; } }
  w=this.troubleStep(dt,inp,w);   // the plow, snowballs, the kids and the rides (trouble.js)
  // what she looks at: a goose in her way, the plow, the road ahead; the person holding the iPad when she has nothing to do
  var G=this.geese, P=this.plow, near=null, nd=3.6; G.list.forEach(function(g){ var e=Math.hypot(g.x-C.pos[0],g.z-C.pos[2]); if(e<nd){ nd=e; near=g; } });
  var PG=this.pigeons, pn=null; if(PG&&!PG.gone) PG.list.forEach(function(b){ var e=Math.hypot(b.x-C.pos[0],b.z-C.pos[2]); if(e<5&&(!pn||e<pn[0])) pn=[e,b]; });
  if(!w.look){ if(near) w.look=[near.x,FLOOR+0.9+near.y,near.z]; else if(pn) w.look=[pn[1].x,FLOOR+0.15+pn[1].y,pn[1].z]; else if(P&&Math.abs(P.s-C.s)<10) w.look=[P.x,FLOOR+1.2,P.z]; else if(w.to){ var a=path.at(C.s+5); w.look=[a.x,FLOOR+0.55,a.z]; } else if(this.idle>1.5) w.look=cam.eye; }
  C.lookMax=this.glance>0?100:75; var openNow=this.state==='play'&&!this.leg.inside&&this.open[Math.max(0,Math.min(this.open.length-1,Math.round(C.s)))]&&!this.car&&!this.plow&&!this.chase&&!this.balls.length&&w.to&&w.speed>RUN-0.4;
  this.sprintW=clamp(this.sprintW+(openNow?0.5:-3.0)*dt,0,1); ease(this,'cap',this.inZone(C.s)&&!this.chasing?WALK:RUN+(SPRINT-RUN)*sstep(0,1,this.sprintW),1.6,dt);
  // she hops a plow ridge by herself
  if(!C.air&&!C.leap&&awake){ var vs=C.v*(Math.sin(C.yaw)*here.tx+Math.cos(C.yaw)*here.tz); this.ridges.forEach(function(rs){ var e=(rs-C.s)*(vs>0?1:-1); if(Math.abs(vs)>0.55&&e>0&&e<1.0+0.12*Math.abs(vs)) C.jump(4.3,2.6); }); }
  // flat out on an open stretch she bounds: long low leaps, one after another, each carrying her speed
  this.boundT=Math.max(0,this.boundT-dt); if(this.sprintW>0.7&&C.v>6.6&&!C.air&&!C.leap&&!C.flip&&this.state==='play'&&w.to&&this.boundT<=0&&!this.ridges.some(function(rs){ return rs-C.s>-1&&rs-C.s<7; })){ if(C.jump(2.9+1.1*this.sprintW,C.v)) this.boundT=0.95+0.25*hash(this.t); }
  var px=C.pos[0], pz=C.pos[2]; C.step(dt,w,this.world);
  if(this.dodge){ var DG=this.dodge; DG.t+=dt; var du=clamp(DG.t/DG.T,0,1), dl=path.locate(C.pos[0],C.pos[2],C.s), da=path.at(dl.s), dd=lerp(DG.from,DG.to,sstep(0,1,du))-dl.d; C.pos[0]+=da.tz*dd; C.pos[2]-=da.tx*dd; if(du>=1) this.dodge=null; }
  if(C.flip){ C.flip.t+=dt; if(!C.air&&C.flip.t>0.1) C.flip=null; }
  this.troubleAfter(dt);
  var loc=path.locate(C.pos[0],C.pos[2],C.s); C.s=loc.s; C.d=loc.d; this.best=Math.max(this.best,C.s);
  // nobody gets stuck: pressed against a ridge and still wanting to go, she hops it
  var nearRidge=this.ridges.some(function(rs){ return Math.abs(rs-C.s)<1.1; }); C.stuck=(w.to&&!C.air&&C.v>0.6&&C.vg<0.5*C.v&&nearRidge)?(C.stuck||0)+dt:0; if(C.stuck>0.3){ C.stuck=0; C.jump(4.3,2.6); }
  this.moveGeese(dt,!!w.to); this.movePlow(dt); this.movePigeons(dt); this.moveTrain(dt); P=this.plow;
  // what is solid this moment
  var S=this.solids=[]; G.list.forEach(function(g){ if(g.y<0.55) S.push({x:g.x,z:g.z,r:G.kind==='kids'?0.3:0.36,top:0.9}); });
  if(P){ var pt=path.at(P.s), bx=-pt.tz, bz=pt.tx; [-0.9,0.9,2.35].forEach(function(lz){ S.push({x:P.x-pt.tx*lz,z:P.z-pt.tz*lz,r:1.35,top:9,bx:bx,bz:bz}); }); }
  if(this.state!=='box'&&B.kind==='box') S.push({x:B.x,z:B.z,r:0.62,top:0.5}); this.troubleSolids(S); this.friendsSolids(S);
  // her prints in the snow
  if(!C.air&&!C.leap){ this.walked+=Math.hypot(C.pos[0]-px,C.pos[2]-pz); if(this.walked>0.34){ this.walked=0; this.side=-this.side; var cy=Math.cos(C.yaw), sy=Math.sin(C.yaw); this.prints.push({x:C.pos[0]+cy*0.1*this.side-sy*0.25,z:C.pos[2]-sy*0.1*this.side-cy*0.25,yaw:C.yaw,t:this.t}); if(this.prints.length>44) this.prints.shift(); } }
  ease(this,'hintW',this.state==='play'&&this.idle>8?1:0,2.5,dt); this.hintW=clamp(this.hintW,0,1);
  this.friendsStep(dt);   // the friends who tag along (friends.js); their bodies are placed before hers, so she is the last one the rig holds
  this.lid=Math.max(C.lid,sstep(0.25,0.8,C.napW)); this.sky=this.leg.inside?Sky.inside(this.leg.room):Sky.at(this.leg.id-1,clamp(C.s/L,0,1),this.t,this.skyOff); C.place(); };
/* where the camera stands when she poses: across the road from the landmark, a little ahead, so the place is behind her */
Dash.prototype.tapeAt=function(){ var tp=(this.leg.ob||{}).tape; if(tp==='find'){ this.tape='mouth'; this.say("The tape! Mahhh's gonna love this.",'mitzy',3.4); } else if(tp==='home'){ this.tape='down'; this.say('Happy birthday, Mahhh.','mitzy',5); } };
Dash.prototype.poseEye=function(){ var C=this.cat, ps=this.posing||{side:1}, a=this.path.at(C.s), lx=a.tz, lz=-a.tx; return [C.pos[0]-lx*ps.side*3.4+a.tx*1.6,FLOOR+1.55,C.pos[2]-lz*ps.side*3.4+a.tz*1.6]; };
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
Dash.prototype.snapshot=function(){ var C=this.cat; return {v:2,leg:this.leg.id,s:Math.round(C.s*100)/100,d:Math.round(clamp(C.d,-HALF+0.6,HALF-0.6)*100)/100,best:Math.round(this.best*100)/100,box:this.box.done,done:this.done,L:this.L,friends:this.partyList()}; };
/* the camera rides behind and above her, low enough to see the road ahead to the horizon, and turns with the road, so up the screen is always the way home.
   It pulls back when she runs, comes in where there is something to see, and swings round to her face when she poses. */
Dash.prototype.camera=function(dt,asp){ var C=this.cat, path=this.path, land=asp>1, a0=path.at(C.s), vs=C.air?0:C.v*(Math.sin(C.yaw)*a0.tx+Math.cos(C.yaw)*a0.tz);
  // which way she is going along the road. Turned back for a moment, the camera swings round behind her: any way she goes is up the screen.
  if(this.dir===undefined){ this.dir=1; this.backT=0; } if(this.state==='play'){ if(vs<-0.8) this.backT=Math.min(0.5,this.backT+dt); else if(vs>0.8) this.backT=Math.max(0,this.backT-dt); if(this.dir>0&&this.backT>=0.4) this.dir=-1; else if(this.dir<0&&this.backT<=0.1) this.dir=1; }
  var p=path.at(C.s+5*this.dir), want=Math.atan2(this.dir*p.tx,this.dir*p.tz); if(this.cy===undefined){ this.cy=want; this.cyV=0; } ease(this,'cy',this.cy+wrapA(want-this.cy),2.4,dt); var hx=Math.sin(this.cy), hz=Math.cos(this.cy); this.hx=hx; this.hz=hz;
  ease(this,'runW',sstep(2.6,4.0,C.v),1.2,dt); ease(this,'sprC',sstep(6.0,8.6,C.v)*(this.state==='play'?1:0),0.9,dt); var sw=clamp(this.sprC||0,0,1); ease(this,'zoneW',this.inZone(C.s)?1:0,0.9,dt); var rw=clamp(this.runW,0,1), zw=clamp(this.zoneW,0,1);
  var ahead=(land?3.4:4.6)+1.6*rw-0.8*zw+2.2*clamp(this.rideC||0,0,1)+1.8*sw, ft=[C.pos[0]+hx*ahead,FLOOR+0.45,C.pos[2]+hz*ahead], a=Math.min(1,dt*3.2); for(var i=0;i<3;i++) this.focus[i]+=(ft[i]-this.focus[i])*a;
  ease(this,'wide',this.state==='nap'?1:0,1.1,dt); ease(this,'rideC',this.state==='ride'&&this.car&&this.car.on?1:0,1.1,dt); var rc=clamp(this.rideC,0,1); var wd=clamp(this.wide,0,1.2), el=(land?0.34:0.40)+0.16*wd+0.05*zw+0.16*rc, dd=10.5+3.5*wd+2.5*rw-1.6*zw+4.0*rc+2.2*sw, half=Math.max(4.9,5.3/asp)*(1+0.2*wd+0.12*rw-0.10*zw);
  var eyeG=[this.focus[0]-hx*dd*Math.cos(el),this.focus[1]+dd*Math.sin(el),this.focus[2]-hz*dd*Math.cos(el)];
  var close=(this.state==='arrive'&&this.sat)||(this.state==='box'&&this.box.phase==='in'&&this.box.t>0.5)||(this.state==='sun'&&this.box.phase==='in'&&this.box.t>1)?1:0; ease(this,'closeW',close,1.4,dt); var e=sstep(0,1,clamp(this.closeW,0,1));
  var tC=[C.pos[0],C.pos[1]+0.5,C.pos[2]], eyeC=[tC[0]-hx*4.4,tC[1]+2.7,tC[2]-hz*4.4], hC=Math.max(1.5,1.25/asp);
  var eye=[lerp(eyeG[0],eyeC[0],e),lerp(eyeG[1],eyeC[1],e),lerp(eyeG[2],eyeC[2],e)], tg=[lerp(this.focus[0],tC[0],e),lerp(this.focus[1],tC[1],e),lerp(this.focus[2],tC[2],e)], hh=lerp(half,hC,e);
  ease(this,'poseW',this.state==='pose'&&this.poseT>0.25?1:0,1.6,dt); var pw=sstep(0,1,clamp(this.poseW,0,1));
  if(pw>0.001){ var pe=this.poseEye(), ps=this.posing||this.lastPose||{side:1}, pa=path.at(C.s), pt=[C.pos[0]+pa.tz*ps.side*0.9,FLOOR+0.55,C.pos[2]-pa.tx*ps.side*0.9]; if(this.posing) this.lastPose=this.posing;
    for(i=0;i<3;i++){ eye[i]=lerp(eye[i],pe[i],pw); tg[i]=lerp(tg[i],pt[i],pw); } hh=lerp(hh,Math.max(2.2,2.0/asp),pw); }
  var bx=path.box; if(bx){ eye[0]=clamp(eye[0],bx.x0+0.7,bx.x1-0.7); eye[2]=clamp(eye[2],bx.z0+0.7,bx.z1-0.7); eye[1]=Math.min(eye[1],FLOOR+bx.h-0.45); }   // inside, the camera stays in the room
  if(this.shake>0.001){ var sk=this.shake*this.shake, tt=this.t; eye[0]+=sk*0.09*Math.sin(tt*43); eye[1]+=sk*0.07*Math.sin(tt*37+1.3); eye[2]+=sk*0.09*Math.sin(tt*51+2.1); }
  this.cam={eye:eye,target:tg,near:0.6,far:160,h:[hx,hz]};
  var dc=Math.hypot(eye[0]-tg[0],eye[1]-tg[1],eye[2]-tg[2]); this.cam.zoom=dc/hh; return this.cam; };
Dash.FLOOR=FLOOR;
Trouble(Dash,{clamp:clamp,lerp:lerp,sstep:sstep,wrapA:wrapA,ease:ease,hash:hash,FLOOR:FLOOR,HALF:HALF});
Friends(Dash,{tripOf:Route.tripOf,clamp:clamp,lerp:lerp,sstep:sstep,wrapA:wrapA,ease:ease,hash:hash,FLOOR:FLOOR,HALF:HALF,Cat:Cat,Mitzy:Mitzy});
if(CJS) module.exports=Dash; else root.Dash=Dash;
})(this);
