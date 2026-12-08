/* Mitzy's Dash Home, part B: trouble and rides. Nobody loses: a hit is a funny moment that costs a few seconds.
   - The plow no longer stops. Stay in front of its blade and the wave of snow tosses her onto the bank; she pops out, sneezes, shakes it off.
   - Giant snowballs: kids up a side street lose one and it rolls across the road, growing. Get caught and she rolls along inside it, head and
     tail sticking out, until it bursts on the far bank. Backflip over it, or wait for it to go by.
   - Kids spot her ("KITTY!") and chase her. Outrun them, or they catch her and pet her until her fur is a mess.
   - A pickup with a Christmas tree in the back, or the town bus, slows down beside her with its tailgate glowing. Flick up (or run at it)
     to hop on; she rides facing backward, looking at you, and gets off at the next place worth seeing. A flick hops her off early.
   - She talks in bubbles, with a Boston accent. The first time each thing happens, time slows and a ghost finger shows what to do.
   Nothing here draws; view.js does that. Installed onto Dash by game.js, so the motion check runs it too. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
function install(Dash,U){
var clamp=U.clamp, lerp=U.lerp, sstep=U.sstep, wrapA=U.wrapA, ease=U.ease, hash=U.hash, FLOOR=U.FLOOR, HALF=U.HALF, PI=Math.PI, TAU=2*PI;
var CARS={ pickup:{tail:-2.0,seat:[0,0.86,-1.6],front:3.1,half:1.05,rad:1.05,lumps:[-1.2,0.6,2.2],top:2.1,speed:8.5,say:'Thanks for the lift, guy!'},
           bus:{tail:-5.05,seat:[0,2.96,-4.1],front:5.05,half:1.25,rad:1.3,lumps:[-3.8,-1.3,1.3,3.8],top:3.0,speed:7.0,say:'Bus is heah. Wicked nice.'},
           sled:{tail:-1.65,seat:[0,0.2,0.85],front:1.9,half:0.4,rad:0.5,lumps:[-1.0,0.0,1.0],top:0.42,speed:10.5,fwd:true,say:'Wheee! Wicked fast!'} };   // a toboggan left at the side of the road: she rides it facing forward and steers it with your finger

Dash.prototype.setupTrouble=function(){ var path=this.path, ob=this.leg.ob||{}, s=this.cat.s, self=this;
  this.bubbles=[]; this.puffs=[]; this.cue=null; this.shake=0; this.tr=null; this.balls=[]; this.chase=null; this.car=null; this.rideC=0; this.messy=0; this.hits=0; this.chasing=false;
  this.snowEv=(ob.snow||[]).map(function(e){ var es=path.sAt(e.m); return {s:es,sg:e.side==='R'?-1:1,done:es<s+4}; });
  this.chaseEv=ob.chase?{s:path.sAt(ob.chase.m),sg:ob.chase.side==='R'?-1:1}:null; if(this.chaseEv) this.chaseEv.done=this.chaseEv.s<s+2;
  this.sledEv=(ob.sleds||[]).map(function(e){ var a=path.sAt(e.m), b=path.sAt(e.to); return {s0:a,s1:b,done:b-20<s}; });
  this.rideEv=ob.ride?{kind:ob.ride.kind,s0:path.sAt(ob.ride.from),s1:path.sAt(ob.ride.to)}:null; if(this.rideEv) this.rideEv.done=this.rideEv.s1-30<s; };

/* words over someone's head. who: 'mitzy' or 'kids'. One bubble each at a time. */
Dash.prototype.say=function(text,who,T){ who=who||'mitzy'; this.bubbles=this.bubbles.filter(function(b){ return b.who!==who; }); this.bubbles.push({text:text,who:who,t:0,T:T||2.6}); };
Dash.prototype.bubbleAt=function(b){ var C=this.cat; if(b.who==='kids'&&this.chase&&this.chase.kids.length){ var k=this.chase.kids[0]; return [k.x,FLOOR+1.55,k.z]; } var h=C.headP||C.pos; return [h[0],h[1]+0.55,h[2]]; };
/* a burst of snow: lumps that fly out and shrink away */
Dash.prototype.puff=function(p,n,up,spread){ for(var i=0;i<n;i++){ var a=hash(this.t*13.1+i*7.7)*TAU, sp=(spread||2.2)*(0.4+0.6*hash(i*3.3+this.t)); this.puffs.push({x:p[0],y:p[1],z:p[2],vx:Math.cos(a)*sp,vy:(up||2.6)*(0.5+0.8*hash(i*5.1+this.t*2)),vz:Math.sin(a)*sp,r:0.10+0.12*hash(i*9.7+this.t),t:0,T:0.7+0.5*hash(i*1.9)}); } if(this.puffs.length>60) this.puffs.splice(0,this.puffs.length-60); };
/* a leap that does not snap her round: she keeps her heading and turns toward where she is going as she flies */
Dash.prototype.leap=function(to,T,keep,turn){ var C=this.cat, y=C.yaw; C.air=false; C.leap=null; if(!C.leapTo(to,T,keep)) return false; var aim=C.yaw; C.yaw=y; C.yawRate=0; this.yawTo=turn===false?null:aim; return true; };
Dash.prototype.lesson=function(key,text,ghost){ this.cue={key:key,text:text,ghost:ghost}; };

/* each step, before she moves: start what is due, and run whatever is happening to her. Returns what she wants this moment. */
Dash.prototype.troubleStep=function(dt,inp,w){ var C=this.cat, path=this.path, self=this, cam=this.cam, st=this.state;
  this.bubbles.forEach(function(b){ b.t+=dt; }); this.bubbles=this.bubbles.filter(function(b){ return b.t<b.T; });
  this.puffs.forEach(function(q){ q.t+=dt; q.vy-=9*dt; q.x+=q.vx*dt; q.y=Math.max(FLOOR+0.03,q.y+q.vy*dt); q.z+=q.vz*dt; }); this.puffs=this.puffs.filter(function(q){ return q.t<q.T; });
  this.shake=Math.max(0,this.shake-dt*1.6); if(this.messy>0) this.messy=Math.max(0,this.messy-dt);
  var play=st==='play', ground=!C.air&&!C.leap;
  // the plow: in front of the blade means a ride onto the bank
  var P=this.plow; if(P&&P.kind==='plow'){ if(!P.told){ P.told=true; this.lesson('plow','Here comes the plow! Move Mitzy over to the side.','side'); }
    var e=P.s-C.s; if(play&&e>1.0&&e<4.2&&Math.abs(C.d-P.d)<1.7&&C.pos[1]-C.ground<1.0) this.toss(); }
  // snowballs
  this.snowEv.forEach(function(ev){ if(ev.done||!play) return; var gap=ev.s-C.s; if(gap<0){ ev.done=true; return; } var tb=Math.abs(ev.sg*7.5-C.d)/3.5; if(gap<Math.max(3.2,C.v*tb+0.5)&&C.v>0.9&&!self.car){ ev.done=true; self.roll(ev); } });
  this.moveBalls(dt);
  // the kids
  var K=this.chaseEv; if(K&&!K.done&&play&&C.s>K.s&&!this.car){ K.done=true; this.startChase(K); }
  this.moveKids(dt);
  // the ride
  var R=this.rideEv; if(R&&!R.done&&play&&C.s>R.s0&&C.s<R.s1-24&&!this.plow&&!this.chase&&!this.car){ R.done=true; this.callCar(R); }
  this.sledEv.forEach(function(E){ if(!E.done&&play&&C.s>E.s0-30&&!self.car&&!self.plow&&!self.chase){ E.done=true; if(C.s<E.s0-4) self.parkSled(E); } });
  if(this.car) w=this.moveCar(dt,inp,w)||w;
  // what is happening to her
  var T=this.tr; if(st==='tossed') w=this.tossStep(dt,T,w); else if(st==='rolled') w=this.rollStep(dt,T,w); else if(st==='petted') w=this.petStep(dt,T,inp,w); else if(st==='dizzy') w=this.dizzyStep(dt,T,w);
  this.chasing=!!(this.chase&&this.chase.phase==='run');
  return w; };

/* after she has moved: hold her where the trouble puts her */
Dash.prototype.troubleAfter=function(dt){ var C=this.cat, T=this.tr, st=this.state;
  if(this.yawTo!=null){ if(C.leap){ C.yaw+=wrapA(this.yawTo-C.yaw)*Math.min(1,dt*12); C.yawRate=0; } else this.yawTo=null; }
  if(st==='tossed'&&T&&(T.phase==='stuck'||T.phase==='pop'||T.phase==='shake')){ C.pos=T.at.slice(); C.pos[1]=T.at[1]-T.sink; C.v=0; }
  if(st==='rolled'&&T&&T.phase==='in'){ var b=T.ball, k=sstep(0,0.25,T.t); C.pos=[lerp(T.from[0],b.x,k),lerp(T.from[1],FLOOR+b.r*0.96-0.32,k),lerp(T.from[2],b.z,k)]; C.v=0; }
  if(st==='petted'&&T) C.v=0;
  if(this.car&&this.car.on&&st==='ride'){ var V=this.car, sp=this.seat(V); C.pos=sp; C.ground=sp[1]; C.air=false; C.v=0; C.vy=0; }
  if(this.messy>0) C.fluff=Math.max(C.fluff,1+0.42*Math.min(1,this.messy/1.5)); };

/* ---------- the plow ---------- */
Dash.prototype.toss=function(){ var C=this.cat, P=this.plow, path=this.path, sg=P.d>0?1:-1, ls=Math.max(0.6,C.s-1.4), to=path.xz(ls,sg*4.5);
  this.state='tossed'; this.dodge=null; C.flip=null; C.air=false; C.leap=null; C.free=true; C.v=0; this.hits++;
  this.leap([to[0],FLOOR+0.52,to[1]],0.9,0,false); this.tr={phase:'fly',t:0,sg:sg,ls:ls,sink:0,at:null};
  this.puff([C.pos[0],FLOOR+0.4,C.pos[2]],12,3.4,2.6); this.shake=0.7; this.say("Wicked rude!",'mitzy',2.4); };
Dash.prototype.tossStep=function(dt,T,w){ var C=this.cat, path=this.path, P=this.plow; T.t+=dt;
  if(T.phase==='fly'){ var u=clamp(T.t/0.9,0,1); C.spin={axis:[1,0,0],a:-TAU*sstep(0.08,0.92,u)}; if(!C.leap){ C.spin=null; T.phase='stuck'; T.t=0; T.at=C.pos.slice(); this.puff([C.pos[0],C.pos[1]+0.2,C.pos[2]],10,2.2,1.6); } return {to:null,sit:false,look:null}; }
  var look=this.cam.eye;
  if(T.phase==='stuck'){ ease(T,'sink',0.34,9,dt); if(T.t>1.1){ T.phase='pop'; T.t=0; } return {to:null,sit:true,look:look}; }
  if(T.phase==='pop'){ ease(T,'sink',0,10,dt); if(T.t>0.4){ T.phase='shake'; T.t=0; T.sink=0; T.sinkV=0; this.say('Ah... ah... CHOO!','mitzy',1.6); this.messy=1.6; this.puff([C.pos[0],C.pos[1]+0.45,C.pos[2]],8,1.6,1.4); } return {to:null,sit:true,look:look}; }
  if(T.phase==='shake'){ var k=clamp(T.t/0.9,0,1); C.spin={axis:[0,0,1],a:0.34*Math.sin(T.t*TAU*4.5)*(1-k)*sstep(0,0.08,T.t)}; if(T.t>0.9){ C.spin=null; if(!P||P.s<T.ls-3.5){ T.phase='down'; T.t=0; var to=path.xz(T.ls+0.8,T.sg*2.3); this.leap([to[0],FLOOR,to[1]],0.5,0.6); } } return {to:null,sit:true,look:look}; }
  if(T.phase==='down'){ if(!C.leap){ C.free=false; this.tr=null; this.state='play'; } return {to:null,sit:false,look:null}; }
  return w; };

/* ---------- the snowballs ---------- */
Dash.prototype.roll=function(ev){ var path=this.path, d0=ev.sg*7.5, xz=path.xz(ev.s,d0); this.balls.push({s:ev.s,d:d0,dir:-ev.sg,r:0.62,a:0,v:3.5,x:xz[0],z:xz[1],held:false,t:0});
  this.lesson('snowball','A giant snowball! Tap Mitzy to backflip over it.','tap'); };
Dash.prototype.moveBalls=function(dt){ var C=this.cat, path=this.path, self=this;
  this.balls.forEach(function(b){ b.t+=dt; var step=b.v*dt; b.d+=b.dir*step; if(Math.abs(b.d)<HALF+1.5) b.r=Math.min(1.0,b.r+0.05*step); b.a+=step/b.r; var xz=path.xz(b.s,b.d); b.x=xz[0]; b.z=xz[1];
    var near=Math.hypot(b.x-C.pos[0],b.z-C.pos[2]); if(!b.held) self.shake=Math.max(self.shake,0.32*clamp(1-near/12,0,1)*sstep(HALF+4,HALF+1,Math.abs(b.d)));
    if(!b.held&&self.state==='play'&&!C.flip&&near<b.r+0.34&&C.pos[1]-C.ground<2*b.r-0.3) self.rolled(b);   // a backflip always carries her over
    if(b.dir*b.d>HALF+0.4){ b.gone=true; self.puff([b.x,FLOOR+b.r,b.z],16,3.0,2.4); if(b.held) self.burst(b); } });
  this.balls=this.balls.filter(function(b){ return !b.gone; }); };
Dash.prototype.rolled=function(b){ var C=this.cat; this.state='rolled'; b.held=true; b.v=3.2; this.dodge=null; C.flip=null; C.air=false; C.leap=null; C.free=true; C.v=0; this.hits++;
  this.tr={phase:'in',t:0,ball:b,from:C.pos.slice(),yaw:Math.atan2(b.dir*this.path.at(b.s).tz,-b.dir*this.path.at(b.s).tx),a0:b.a}; this.say('Whoa, whoa, WHOA!','mitzy',2.2); this.shake=0.5; };
Dash.prototype.rollStep=function(dt,T,w){ var C=this.cat; T.t+=dt;
  if(T.phase==='in'){ var dy=wrapA(T.yaw-C.yaw); C.yaw+=dy*Math.min(1,dt*10); C.yawRate=0; C.spin={axis:[1,0,0],a:-(T.ball.a-T.a0)*sstep(0,0.3,T.t)}; return {to:null,sit:true,look:null}; }
  if(T.phase==='out'){ var u=clamp(T.t/0.45,0,1); C.spin={axis:[1,0,0],a:T.spinA*(1-sstep(0,1,u))}; if(!C.leap){ C.spin=null; this.state='dizzy'; this.tr={t:0}; C.free=false; this.say("Ahh, I'm wicked dizzy.",'mitzy',2.0); } return {to:null,sit:false,look:null}; }
  return w; };
Dash.prototype.burst=function(b){ var C=this.cat, T=this.tr, path=this.path, to=path.xz(b.s+0.6,b.dir*(HALF-0.9));
  var a=wrapA(-(b.a-T.a0)); C.spin={axis:[1,0,0],a:a}; this.leap([to[0],FLOOR,to[1]],0.45,0,false); this.tr={phase:'out',t:0,spinA:a}; this.shake=0.6; };
Dash.prototype.dizzyStep=function(dt,T,w){ var C=this.cat; T.t+=dt; var k=clamp(T.t/1.4,0,1); C.spin={axis:[0,0,1],a:0.16*Math.sin(T.t*TAU*1.6)*(1-k)*sstep(0,0.15,T.t)};
  if(T.t>1.4){ C.spin=null; this.tr=null; this.state='play'; } var a=this.path.at(C.s+3); return {to:null,sit:true,look:[a.x,FLOOR+0.6+0.3*Math.sin(T.t*7),a.z]}; };

/* ---------- the kids ---------- */
var TINTS=[[0.85,0.25,0.22],[0.25,0.45,0.80],[0.95,0.75,0.25]];
Dash.prototype.startChase=function(K){ var C=this.cat, path=this.path, kids=[]; for(var i=0;i<3;i++){ var ks=C.s+8.5+i*1.0, kd=K.sg*(HALF+2.2+i*0.6), xz=path.xz(ks,kd); kids.push({s:ks,d:kd,x:xz[0],z:xz[1],yaw:0,v:0,walk:0,i:i,tint:TINTS[i],crouch:0,off:(i-1)*0.9}); }
  this.chase={kids:kids,t:0,phase:'run'}; this.say('KITTY!','kids',2.0); this.lesson('kids','Kids! Put your finger far up the road to run.','far'); };
Dash.prototype.moveKids=function(dt){ var H=this.chase; if(!H) return; var C=this.cat, path=this.path, self=this; H.t+=dt;
  var lead=H.kids.reduce(function(m,k){ return k.s>m.s?k:m; },H.kids[0]);
  if(H.phase==='run'){ if(this.state==='play'&&H.t>0.6&&H.kids.some(function(k){ return Math.hypot(k.x-C.pos[0],k.z-C.pos[2])<0.95; })&&!C.air&&!C.leap) this.caught();
    else if(H.t>7||C.s-lead.s>10){ H.phase='bye'; H.t=0; if(this.state==='play') this.say("Can't catch me! I'm wicked fast!",'mitzy',2.4); } }
  H.kids.forEach(function(k){ var tx, td, sp;
    if(H.phase==='run'){ tx=C.s-0.2; td=clamp(C.d+k.off*0.6,-HALF+0.4,HALF-0.4); sp=Math.min(4.4,0.8+H.t*2.2); }
    else if(H.phase==='pet'){ var ang=(k.i-1)*1.1+PI, r=0.95; tx=C.s+Math.cos(ang)*r; td=C.d+Math.sin(ang)*r; sp=1.4; }
    else { tx=k.s; td=k.d; sp=0; }
    var ds=tx-k.s, dd=td-k.d, dist=Math.hypot(ds,dd); ease(k,'v',dist>0.15?sp:0,5,dt); var mv=Math.min(dist,Math.max(0,k.v)*dt); if(dist>1e-4){ k.s+=ds/dist*mv; k.d+=dd/dist*mv; }
    var xz=path.xz(k.s,k.d), a=path.at(k.s); if(dist>0.2&&k.v>0.1) k.yaw=Math.atan2(a.tx*ds/dist+a.tz*dd/dist,a.tz*ds/dist-a.tx*dd/dist); else k.yaw=Math.atan2(C.pos[0]-xz[0],C.pos[2]-xz[1]);
    k.x=xz[0]; k.z=xz[1]; k.walk+=k.v*dt*0.55; ease(k,'crouch',H.phase==='pet'&&dist<0.3?1:0,6,dt); });
  if(H.phase==='bye'&&C.s-lead.s>34) this.chase=null; };
Dash.prototype.caught=function(){ var C=this.cat; this.state='petted'; this.dodge=null; C.flip=null; C.v=0; this.chase.phase='pet'; this.chase.t=0; this.tr={t:0}; this.say('Sooo fluffy!','kids',2.0); this.hits++; };
Dash.prototype.petStep=function(dt,T,inp,w){ var C=this.cat, H=this.chase; T.t+=dt; this.messy=Math.max(this.messy,1.5);
  if(T.t>1.6&&!T.said){ T.said=true; this.say("Okay, okay. That's enough, kid.",'mitzy',2.0); }
  if(T.t>3.2){ var a=this.path.at(C.s), to=this.path.xz(C.s+2.6,clamp(C.d,-HALF+0.6,HALF-0.6)); this.leap([to[0],FLOOR,to[1]],0.5,1.6); this.state='play'; this.tr=null; if(H){ H.phase='bye'; H.t=0; } this.say('Bye kitty!','kids',2.0); this.messy=5; return w; }
  var lead=H&&H.kids[0], look=lead?[lead.x,FLOOR+0.9,lead.z]:this.cam.eye; return {to:null,sit:true,look:look,face:lead?Math.atan2(lead.x-C.pos[0],lead.z-C.pos[2]):undefined}; };

/* ---------- the rides ---------- */
Dash.prototype.callCar=function(R){ var C=this.cat, k=CARS[R.kind], sd=C.d<-0.2?1:-1; this.car={kind:R.kind,k:k,s:C.s-12-k.tail,d:sd*1.75,v:Math.max(7,C.v+5),phase:'come',t:0,on:false,end:R.s1,x:0,z:0,yaw:0}; this.placeCar(this.car); };
Dash.prototype.parkSled=function(E){ var C=this.cat, sd=C.d>0.6?-1:1; this.car={kind:'sled',k:CARS.sled,s:E.s0,d:sd*2.05,v:0,phase:'wait',t:0,on:false,end:E.s1,x:0,z:0,yaw:0,sled:true}; this.placeCar(this.car); this.lesson('sled','A sled! Run Mitzy into it, or flick up, to hop on.','up'); };
Dash.prototype.placeCar=function(V){ var a=this.path.at(V.s), xz=this.path.xz(V.s,V.d); V.x=xz[0]; V.z=xz[1]; V.yaw=Math.atan2(a.tx,a.tz); };
/* a point on the car: lz forward, lx to its left, y up */
Dash.prototype.carPt=function(V,lx,y,lz){ var c=Math.cos(V.yaw), s=Math.sin(V.yaw); return [V.x+s*lz+c*lx,FLOOR+y,V.z+c*lz-s*lx]; };
Dash.prototype.rideFace=function(V){ return V.k&&V.k.fwd?V.yaw:V.yaw+PI; };
Dash.prototype.seat=function(V){ var q=V.k.seat; return this.carPt(V,q[0],q[1],q[2]); };
Dash.prototype.tailgate=function(V){ return this.carPt(V,0,0,V.k.tail-0.55); };
/* the car speeds up and brakes like a car (a limited rate, not a spring), so it stops where it means to */
Dash.prototype.moveCar=function(dt,inp,w){ var V=this.car, C=this.cat, K=V.k, path=this.path, st=this.state; V.t+=dt; var want=V.v;
  // it pulls up with its tailgate beside her and keeps pace: braking in time, like a driver who has seen her
  var vs=this.state==='play'&&!C.air?Math.max(0,C.v*Math.cos(C.yaw-V.yaw)):0, gap=(C.s-0.4)-(V.s+K.tail), arrive=gap>0?vs+Math.sqrt(2*4.2*gap):Math.max(0,vs+gap*1.6);
  if(V.phase==='come'){ var tailS=V.s+K.tail; want=Math.min(Math.max(7,C.v+5),arrive); if(gap<2.5){ V.phase='wait'; V.t=0; this.lesson('ride',V.kind==='bus'?'Flick up to hop on the bus!':'Flick up to hop on the truck!','up'); } }
  if(V.phase==='wait'){ want=V.sled?0:clamp(arrive,0,9);
    var tg=this.tailgate(V), near=Math.hypot(tg[0]-C.pos[0],tg[2]-C.pos[2]), mid=V.sled?Math.hypot(V.x-C.pos[0],V.z-C.pos[2]):9;
    if(V.sled&&C.s>V.s+4){ V.phase='park'; V.t=0; }
    else if(st==='play'&&!C.leap&&((inp.flick==='up'&&Math.min(near,mid)<4.5)||near<0.75||mid<1.05)){ V.phase='board'; V.t=0; this.state='ride'; this.dodge=null; C.flip=null; C.air=false; C.leap=null; C.free=true; this.leap(this.seat(V),0.55,0); inp.flick=null; }
    else if(!V.sled&&(V.t>14||V.s+K.tail>V.end-6)){ V.phase='leave'; V.t=0; } }
  if(V.phase==='board'){ want=0; if(C.leap) C.leap.to=this.seat(V); if(!C.leap){ if(!V.on){ V.on=true; this.rides=(this.rides||0)+1; this.say(K.say,'mitzy',2.6); } if(!this.friendsReady||this.friendsReady(V)||V.t>6){ V.phase='ride'; V.t=0; } } }   // it waits for her friends to get on too
  if(V.phase==='ride'){ var left=V.end-(V.s+K.seat[2]); want=left>0?Math.min(K.speed,Math.sqrt(Math.max(0,2*3.2*left))+0.4):0;
    if(V.sled){ var aim=V.aimD==null?V.d:V.aimD; if(inp.finger){ var fl=path.locate(inp.finger[0],inp.finger[1],V.s,30); if(fl.s>V.s-2) aim=V.aimD=clamp(fl.d,-2.4,2.4); } V.d+=clamp(aim-V.d,-1.8*dt,1.8*dt); }
    if((inp.flick&&V.t>0.8)||(left<=0.2&&V.v<0.3)){ V.phase='off'; V.t=0; V.on=false; var sd=V.d>0?-1:1, to=path.xz(V.s+K.seat[2]-(V.v>0.5?0.5:0)+V.v*0.3,V.d+sd*2.0); this.leap([to[0],FLOOR,to[1]],0.55,V.v>0.5?Math.min(2,V.v*0.4):0); if(left<=0.2) this.say('This is my stop.','mitzy',2.2); } }
  if(V.phase==='off'){ want=V.sled?0:V.t<0.6?V.v:9; if(!C.leap&&st==='ride'){ C.free=false; this.state='play'; this.afterRide(); } if(V.t>0.6) V.phase=V.sled?'park':'leave'; }
  if(V.phase==='park'){ want=0; if(Math.abs(V.s-C.s)>45&&st!=='ride') this.car=null; }   // the sled stays where she left it
  if(V.phase==='leave'){ want=9; if(V.s-C.s>70||V.s>this.L+30) this.car=null; }
  if(!this.car) return w; var acc=want>V.v?(V.phase==='ride'?(V.sled?3.2:2.4):4.0):(V.sled&&V.phase!=='ride'?9:5.0); V.v=Math.max(0,V.v+clamp(want-V.v,-acc*dt,acc*dt)); V.s+=V.v*dt; this.placeCar(V);
  if(this.state==='ride'&&V.on){ if(V.sled){ var la=path.at(V.s+6); return {to:null,sit:true,face:V.yaw,look:[la.x+la.tz*V.d,FLOOR+0.4,la.z-la.tx*V.d]}; } return {to:null,sit:true,face:V.yaw+PI,look:this.cam.eye}; }
  if(this.state==='ride') return {to:null,sit:false,look:null};
  return w; };
/* places passed on the ride count as seen */
Dash.prototype.afterRide=function(){ var C=this.cat, B=this.box; this.poses.forEach(function(ps){ if(ps.s<C.s) ps.done=true; }); if(B&&!B.done&&B.s<C.s-2) B.done=true; this.snowEv.forEach(function(e){ if(e.s<C.s+6) e.done=true; }); };
/* what is solid: the car, unless she is on it */
Dash.prototype.troubleSolids=function(S){ var V=this.car; if(V&&!(this.state==='ride')){ var a=this.path.at(V.s), self=this; V.k.lumps.forEach(function(lz){ S.push({x:V.x+a.tx*lz,z:V.z+a.tz*lz,r:V.k.rad,top:9}); }); } };
}
if(CJS) module.exports=install; else root.DashTrouble=install;
})(this);
