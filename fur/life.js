/* What Mitzy does: where she goes, how she gets there, what she does when she is tapped, and what she does on her own.
   Space: the scene. The throne's seat top is y=0, the floor y=-0.645. She faces +z when her yaw is 0. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var Rig=CJS?require('./rig.js'):root.Rig, Poses=CJS?require('./poses.js'):root.Poses;
var PP=Poses.P, Q=Rig.q, PI=Math.PI;
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function lerp(a,b,t){ return a+(b-a)*t; }
function wrapA(a){ while(a>PI) a-=2*PI; while(a<-PI) a+=2*PI; return a; }
function rnd(a,b){ return a+Math.random()*(b-a); }
function pick(list){ return list[Math.floor(Math.random()*list.length)]; }
function pulse(u,a,b){ return u>a&&u<b?Math.sin(PI*(u-a)/(b-a)):0; }
function env(u,d,a,b){ return sstep(0,a,u)*(1-sstep(d-b,d,u)); }

/* ---------------- the room ---------------- */
var FLOOR=-0.645, SEAT=0.0, ARM=0.486, TOPY=1.712, TOPZ=-0.60;
var HOME=[0,SEAT,0.14];
var LINKS={   // where she takes off from, which way she faces, where she lands
  'seat>floor':{from:[0,SEAT,0.42],yaw:0,to:[0,FLOOR,1.58]},
  'floor>seat':{from:[0,FLOOR,1.62],yaw:PI,to:[0,SEAT,0.32]},
  'seat>armL':{from:[0.20,SEAT,0.10],yaw:PI/2,to:[0.80,ARM,0.10]},
  'armL>seat':{from:[0.80,ARM,0.10],yaw:-PI/2,to:[0.20,SEAT,0.10]},
  'armL>floor':{from:[0.80,ARM,0.10],yaw:PI/2,to:[1.66,FLOOR,0.10]},
  'floor>armL':{from:[1.70,FLOOR,0.10],yaw:-PI/2,to:[0.80,ARM,0.10]},
  'seat>armR':{from:[-0.20,SEAT,0.10],yaw:-PI/2,to:[-0.80,ARM,0.10]},
  'armR>seat':{from:[-0.80,ARM,0.10],yaw:PI/2,to:[-0.20,SEAT,0.10]},
  'armR>floor':{from:[-0.80,ARM,0.10],yaw:-PI/2,to:[-1.66,FLOOR,0.10]},
  'floor>armR':{from:[-1.70,FLOOR,0.10],yaw:PI/2,to:[-0.80,ARM,0.10]},
  'top>seat':{from:[0,TOPY,TOPZ],yaw:0,to:[0,SEAT,0.30]}
};
var NEXT={seat:['floor','armL','armR','top'],floor:['seat','armL','armR'],armL:['seat','floor'],armR:['seat','floor'],top:['seat']};
function route(a,b){ if(a===b) return [a]; var prev={}, q=[a]; prev[a]=null;
  while(q.length){ var s=q.shift(); if(s===b) break; NEXT[s].forEach(function(n){ if(!(n in prev)){ prev[n]=s; q.push(n); } }); }
  var out=[b]; while(prev[out[0]]!==null) out.unshift(prev[out[0]]); return out; }
// walking on the floor goes round the throne
var BOX=[-1.25,1.25,-1.02,1.20], CORN=[[1.36,1.30],[1.36,-1.12],[-1.36,-1.12],[-1.36,1.30]];
function blocked(a,b){ var t0=0,t1=1,dx=b[0]-a[0],dz=b[1]-a[1],p=[-dx,dx,-dz,dz],q=[a[0]-BOX[0],BOX[1]-a[0],a[1]-BOX[2],BOX[3]-a[1]];
  for(var i=0;i<4;i++){ if(Math.abs(p[i])<1e-9){ if(q[i]<0) return false; } else { var r=q[i]/p[i]; if(p[i]<0){ if(r>t1) return false; if(r>t0) t0=r; } else { if(r<t0) return false; if(r<t1) t1=r; } } }
  return t1-t0>1e-3; }
function plen(p){ var s=0; for(var i=1;i<p.length;i++) s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]); return s; }
function floorPath(a,b){ if(!blocked(a,b)) return [a,b]; var best=null;
  function ok(p){ for(var i=1;i<p.length;i++) if(blocked(p[i-1],p[i])) return false; return true; }
  CORN.forEach(function(c,i){ var p=[a,c,b]; if(ok(p)&&(!best||plen(p)<plen(best))) best=p;
    [CORN[(i+1)%4],CORN[(i+3)%4]].forEach(function(c2){ var p2=[a,c,c2,b]; if(ok(p2)&&(!best||plen(p2)<plen(best))) best=p2; }); });
  return best||[a,b]; }
function clampFloor(x,z){ var r=Math.hypot(x,z-0.1); if(r>2.35){ x*=2.35/r; z=0.1+(z-0.1)*2.35/r; }
  if(x>BOX[0]&&x<BOX[1]&&z>BOX[2]&&z<BOX[3]){ var d=[x-BOX[0],BOX[1]-x,z-BOX[2],BOX[3]-z], m=Math.min.apply(null,d), k=d.indexOf(m);
    if(k===0) x=BOX[0]-0.05; else if(k===1) x=BOX[1]+0.05; else if(k===2) z=BOX[2]-0.05; else z=BOX[3]+0.05; }
  return [x,z]; }

/* ---------------- activities ----------------
   Each has begin(L), step(L,dt) -> pose. It may move L.pos / L.yaw. It sets this.done when finished. */
function Act(kind,o){ this.kind=kind; this.t=0; this.done=false; this.blend=0.35; this.lookW=1; this.tailW=1; this.busy=false; this.lid=-1; for(var k in o) this[k]=o[k]; }
var WALK_V=0.537;
function walkTo(pts,rate){ return new Act('walk',{pts:pts,rate:rate||1.15,blend:0.25,lookW:0.35,i:1,
  step:function(L,dt){ var a=this.pts[this.i], dx=a[0]-L.pos[0], dz=a[1]-L.pos[2], d=Math.hypot(dx,dz);
    var want=Math.atan2(dx,dz), err=wrapA(want-L.yaw), turn=clamp(err,-3.2*dt,3.2*dt); L.yaw=wrapA(L.yaw+turn);
    var v=WALK_V*this.rate*(0.35+0.65*Math.max(0,Math.cos(err))), stepD=Math.min(d,v*dt);
    if(d>1e-4){ L.pos[0]+=dx/d*stepD; L.pos[2]+=dz/d*stepD; }
    if(d<0.02){ if(this.i<this.pts.length-1) this.i++; else this.done=true; }
    L.walkPh+=dt*this.rate*(0.55+0.45*Math.max(0,Math.cos(err))); return L.rig.sample('walking',L.walkPh); } }); }
function turnTo(yaw){ return new Act('turn',{yaw:yaw,blend:0.2,lookW:0.4,
  begin:function(L){ if(Math.abs(wrapA(this.yaw-L.yaw))<0.12){ L.yaw=this.yaw; this.done=true; } },
  step:function(L,dt){ var e=wrapA(this.yaw-L.yaw), s=clamp(e,-2.6*dt,2.6*dt); L.yaw=wrapA(L.yaw+s); if(Math.abs(e)<0.03){ L.yaw=this.yaw; this.done=true; }
    L.walkPh+=dt*0.95; return L.rig.sample('walking',L.walkPh); } }); }
/* a jump from where she stands to a point, with an optional turn in the air (spin, radians) */
function jumpTo(to,surf,o){ o=o||{}; return new Act('jump',{to:to,surf:surf,spin:o.spin||0,crouchT:o.crouchT||0.38,wiggle:o.wiggle||0,busy:true,lookW:0,tailW:0.3,blend:0.25,
  begin:function(L){ this.from=L.pos.slice(); this.y0=L.yaw; var dx=this.to[0]-this.from[0], dz=this.to[2]-this.from[2], dy=this.to[1]-this.from[1];
    this.dist=Math.hypot(dx,dz); this.T=0.40+0.12*this.dist+0.10*Math.abs(dy)+(this.spin?0.25:0); this.h=0.16+0.10*this.dist+(dy>0?0.10:0)+(this.spin?0.22:0)+(o.high||0);
    this.land=0.22; this.rest=0.32; this.dur=this.crouchT+this.wiggle+this.T+this.land+this.rest; },
  step:function(L,dt){ var t=this.t, c=this.crouchT+this.wiggle, f=(t-c)/this.T, S=this.from, E=this.to;
    if(t<c){ var d=sstep(0,this.crouchT*0.8,t), w=this.wiggle?Math.sin((t-this.crouchT)*PI*2*5.5)*sstep(this.crouchT,this.crouchT+0.2,t):0, sp=PP.crouch({d:d*(this.wiggle?1.15:1)});
      sp.hips.r[2]=7*w; sp.tail[7][1]=30*w; return L.rig.solve(sp); }
    if(f<1){ var u=clamp(f,0,1); L.pos=[lerp(S[0],E[0],u),lerp(S[1],E[1],u)+this.h*4*u*(1-u),lerp(S[2],E[2],u)];
      if(this.spin) L.yaw=wrapA(this.y0+this.spin*sstep(0.05,0.95,u));
      var vy=(E[1]-S[1])+this.h*4*(1-2*u), vh=Math.max(0.3,this.dist), pitch=clamp(Math.atan2(vy,vh)*180/PI*0.55,-40,40);
      var k=u<0.3?1-u/0.3*0.8:0.2, reach=sstep(0.55,0.9,u);
      return L.rig.solve(PP.air({k:this.spin?0.1:k,reach:reach,pitch:this.spin?0:pitch})); }
    if(!this.landed){ this.landed=true; L.pos=E.slice(); L.surf=this.surf; if(this.spin) L.yaw=wrapA(this.y0+this.spin); }
    var g=t-c-this.T; if(g>=this.land+this.rest) this.done=true;
    var cd=g<this.land?0.75*sstep(0,0.08,g):0.75*(1-sstep(this.land,this.land+this.rest,g));
    return L.rig.solve(PP.crouch({d:cd})); } }); }
/* hold a pose. name: a pose; o: options; dur: seconds (Infinity to rest there) */
function hold(name,dur,o){ o=o||{}; return new Act('hold',{name:name,dur:dur,o:o,rest:dur===Infinity,blend:o.blend||0.55,lookW:o.lookW===undefined?1:o.lookW,tailW:o.tailW===undefined?1:o.tailW,lid:o.lid===undefined?-1:o.lid,
  step:function(L,dt){ if(this.t>=this.dur) this.done=true; var sp=PP[this.name](this.o); if(this.o.yawOff) sp.hips.r[1]=(sp.hips.r[1]||0)+this.o.yawOff; return L.rig.solve(sp); } }); }
/* a scripted little performance: fn(L,t) returns a pose spec */
function show(name,dur,fn,o){ o=o||{}; return new Act('show',{name:name,dur:dur,fn:fn,blend:o.blend||0.45,lookW:o.lookW===undefined?0:o.lookW,tailW:o.tailW===undefined?0.6:o.tailW,busy:!!o.busy,lid:o.lid===undefined?-1:o.lid,
  begin:o.begin, step:function(L,dt){ if(this.t>=this.dur) this.done=true; var r=this.fn.call(this,L,this.t,dt); return r.q?r:L.rig.solve(r); } }); }
/* up the velvet and onto the top of the throne */
function climb(){ return new Act('climb',{busy:true,lookW:0,tailW:0.4,blend:0.4,
  begin:function(L){ this.z0=L.pos[2]; },
  step:function(L,dt){ var t=this.t;
    if(t<0.9){ return L.rig.solve(PP.rear({h:lerp(0.7,1.0,sstep(0,0.8,t)),d:0.46})); }
    if(t<2.5){ var u=(t-0.9)/1.6; L.pos=[0,lerp(0,0.70,sstep(0,1,u)),lerp(this.z0,-0.26,sstep(0,0.35,u))]; var sp=PP.climb({phase:u*PI*2*2.4,d:0.30});
      return L.rig.blend(L.rig.solve(PP.rear({h:1.0,d:0.46})),L.rig.solve(sp),sstep(0,0.25,u)); }
    if(!this.hop){ this.hop=true; L.queueFront([jumpTo([0,TOPY,TOPZ],'top',{crouchT:0.12,high:0.12}),turnTo(PI/2),hold('loaf',Infinity,{top:true})]); this.done=true; }
    return L.rig.solve(PP.climb({phase:0,d:0.30})); } }); }

/* ---------------- tricks: what she does when tapped ---------------- */
var TRICKS={
  dance:function(L){ var y0=L.yaw; return [show('dance',7.2,function(L,t){
      var sway=Math.sin(t*PI*2*0.85)*sstep(0.5,1.2,t)*(1-sstep(6.2,6.9,t)), up=sstep(0.3,1.1,t)*(1-sstep(6.3,7.0,t)), sp, b=0.025*Math.abs(Math.sin(t*PI*2*1.7));
      if(t>3.1&&t<4.5){ L.yaw=wrapA(y0+2*PI*sstep(3.1,4.4,t)); b=0.07*pulse(t,3.1,4.4); }
      if(t>=4.5) L.yaw=y0;
      sp=PP.stand2({sway:sway,paws:0.4+0.6*up,bounce:b*up,wave:[t*PI*2*1.7,t*PI*2*1.7+PI],turn:0});
      if(t<0.6||t>6.6){ var k=t<0.6?sstep(0,0.6,t):1-sstep(6.6,7.2,t); return L.rig.blend(L.rig.solve(PP.sit()),L.rig.solve(sp),k); }
      return sp; },{blend:0.3,busy:true,tailW:0.2})]; },
  wave:function(L){ return [hold('sit',0.5),show('wave',3.0,function(L,t){ var sp=PP.sit({turn:-8}), up=sstep(0,0.5,t)*(1-sstep(2.4,3.0,t)), w=Math.sin(t*PI*2*2.2)*sstep(0.4,0.7,t);
      sp.legs.FR={ik:[lerp(-0.12,-0.20+0.05*w,up),lerp(0.012,0.80+0.03*Math.abs(w),up),lerp(0.33,0.46,up)],hint:[-0.6,-1,0.2],foot:[lerp(0,70,up),0,lerp(0,-30*w,up)]};
      sp.head.r=[6*up,-10*up,-8*up]; return sp; },{lookW:0.6})]; },
  spin:function(L){ return [jumpTo(L.pos.slice(),L.surf,{spin:2*PI*(Math.random()<0.5?1:-1),crouchT:0.3})]; },
  groom:function(L){ return [hold('sit',0.5),show('groom',6.0,function(L,t){ var sp=PP.sit(), nose=L.meta.nose, lick=t<2.6, k=sstep(0,0.5,t)*(1-sstep(5.4,6.0,t));
      var bob=Math.sin(t*PI*2*3.2)*(lick?1:0.3);
      sp.neck.r[0]+= -14*k; sp.head.level=true; sp.head.r=[(-26+5*bob)*k,-14*k,(lick?0:16*Math.sin((t-2.6)*PI*2*0.8))*k];
      var p=lick?[nose[0]-0.02,nose[1]-0.10,nose[2]-0.06]:[nose[0]-0.10-0.04*Math.sin((t-2.6)*PI*2*0.8),nose[1]+0.03+0.10*(0.5+0.5*Math.sin((t-2.6)*PI*2*0.8)),nose[2]-0.10];
      if(k>0.05) sp.legs.FR={near:{bone:'head',p:p},hint:[-0.4,-1,0.3],foot:[70*k,0,-20*k]};
      return sp; },{lid:0.45})]; },
  stretch:function(L){ return [show('stretch',4.0,function(L,t){ var k=sstep(0.1,1.0,t)*(1-sstep(2.9,3.8,t)); var sp=PP.stretch({k:k}); sp.legs.BL.down=[0,0,-0.17]; return sp; },{lid:0,tailW:0.3,
      begin:function(){} }),hold('sit',Infinity)]; },
  tilt:function(L){ var lie=L.surf==='top'||L.surf==='armL'||L.surf==='armR'; return [hold(lie?'loaf':'sit',0.3,lie?{top:true}:{}),show('tilt',2.8,function(L,t){ var s=L.side, e=env(t,2.8,0.5,0.8), o={tilt:28*s*e,turn:10*s*e,chin:-4*e}; return lie?PP.loaf(o):PP.sit(o); },{lookW:0.5,lid:-1})]; },
  knead:function(L){ return [show('knead',5.2,function(L,t){ var ph=t*PI*2*1.7, k=sstep(0.2,0.8,t)*(1-sstep(4.6,5.2,t)), sp=PP.crouch({d:0.45});
      sp.legs.FL={ik:[0.105,0.012+0.075*Math.max(0,Math.sin(ph))*k,0.36],hint:[0,0.3,-1]}; sp.legs.FR={ik:[-0.105,0.012+0.075*Math.max(0,Math.sin(ph+PI))*k,0.36],hint:[0,0.3,-1]};
      sp.spine.r[2]=3*Math.sin(ph)*k; sp.head.r=[-6*k,0,2*Math.sin(ph)*k]; sp.hips.p[1]+=0.004*Math.sin(t*90)*k; sp.tail=[[-10,0],[-6,0],[0,0],[4,0],[6,0],[8,0],[14,0],[18,0]]; return sp; },{lid:0.6,lookW:0.3}),hold('sit',Infinity)]; },
  chase:function(L){ var y0=L.yaw, dir=Math.random()<0.5?1:-1; return [show('chase',3.0,function(L,t){ var sp=L.rig.sample('walking',t*1.9); L.yaw=wrapA(y0+dir*3.4*sstep(0,0.3,t)*t*(1-0.25*sstep(2.3,3,t)));
      L.rig.turn(sp,'neck',[0,40*dir,0]); L.rig.turn(sp,'head',[0,45*dir,0]); return sp; },{tailW:1.5,busy:true}),hold('stand',0.7,{lookW:1})]; },
  crownslip:function(L){ return [show('crownslip',1.3,function(L,t){ var s=L.side, q=Math.min(1,t/0.55); L.crown=[s*0.55*q,-s*0.032*q,-0.014*q]; var sp=PP.sit({tilt:-10*s*env(t,1.3,0.3,0.6)}); if(t>1.25) L.crooked=s; return sp; },{lookW:0.8})]; },
  straighten:function(L){ var s=L.crooked||1; return [show('straighten',1.7,function(L,t){ var q=1-sstep(0.15,0.9,t); L.crown=[s*0.55*q,-s*0.032*q,-0.014*q];
      var sp=PP.sit({turn:16*Math.sin(2*PI*3.2*t)*env(t,1.7,0.1,0.5)}); if(t>1.6) L.crooked=0; return sp; },{lookW:0})]; },
  pounce:function(L){ var f=[L.pos[0]+Math.sin(L.yaw)*0.32,L.pos[1],L.pos[2]+Math.cos(L.yaw)*0.32];
    if(L.surf==='seat'&&(f[2]>0.5||Math.abs(f[0])>0.4)) return TRICKS.spin(L);
    if(L.surf==='arm'||L.surf==='armL'||L.surf==='armR'||L.surf==='top') return TRICKS.tilt(L);
    return [jumpTo(f,L.surf,{wiggle:1.1,crouchT:0.4}),hold('sit',Infinity)]; },
  loaf:function(L){ return [hold('loaf',Infinity)]; },
  snow:function(L){ var cy=Math.cos(L.yaw), sy=Math.sin(L.yaw), side=L.side, p0=L.pos.slice();
    function at(f,l,h){ return [p0[0]+sy*f+cy*l,p0[1]+h,p0[2]+cy*f-sy*l]; }
    return [hold('sit',0.4),show('snow',4.2,function(L,t){ var u=sstep(0,2.7,t); L.lookOverride=at(0.62,side*lerp(0.45,0.10,u),lerp(1.75,0.74,u)+0.05*Math.sin(t*3));
      var sp=PP.sit(), sw=pulse(t,2.55,3.05);
      if(sw>0) sp.legs.FR={ik:[-0.13+0.05*sw,lerp(0.012,0.70,sw),lerp(0.33,0.58,sw)],hint:[-0.5,-1,0.2],foot:[60*sw,0,0]};
      if(t>4.1) L.lookOverride=null; return sp; },{lookW:1})]; }
};
var TRICK_ORDER=['dance','wave','spin','groom','stretch','tilt','knead','chase','crownslip','pounce','snow'];

/* ---------------- Mitzy ---------------- */
function Life(meta,rig){ this.meta=meta; this.rig=rig; this.pos=HOME.slice(); this.yaw=0; this.surf='seat'; this.walkPh=0;
  this.act=null; this.queue=[]; this.pose=rig.solve(PP.sit()); this.t=0; this.idle=0; this.idleAt=rnd(8,13); this.side=1;
  this.lid=0; this.gaze=[0,0]; this.blinkAt=2.5; this.blinkLen=0.2; this.wander=[0,0]; this.wanderAt=0; this.twitch=null; this.twitchAt=4; this.flickAt=6; this.flick=null;
  this.crooked=0; this.crown=[0,0,0]; this.tricks=TRICK_ORDER.slice(); this.look=[0,0]; this.lookTarget=null; this.lookYaw=0; this.lookPitch=0;
  this.start([hold('sit',Infinity)]); }
Life.prototype.start=function(list){ this.queue=list.slice(); this.next(); };
Life.prototype.queueFront=function(list){ this.queue=list.concat(this.queue); };
Life.prototype.next=function(){ this.lookOverride=null; var a=this.queue.shift(); if(!a){ var r=this.restAct(); if((this.surf==='seat'||this.surf==='floor')&&Math.abs(wrapA(this.faceYaw()-this.yaw))>0.7){ this.queue=[r]; a=turnTo(this.faceYaw()); } else a=r; } this.act=a; a.t=0; a.snap=this.rig.copy(this.pose); if(a.begin) a.begin(this); if(a.done){ this.next(); } };
Life.prototype.faceYaw=function(){ return this.surf==='floor'?Math.atan2(-this.pos[0]*0.6,3.6-this.pos[2]):0; };
Life.prototype.restAct=function(){ if(this.surf==='armL'||this.surf==='armR') return hold('loaf',Infinity); if(this.surf==='top') return hold('loaf',Infinity,{top:true}); return hold('sit',Infinity); };
/* plan a trip to a surface (and a point on it), then what to do there */
Life.prototype.goTo=function(surf,pt,then){ var acts=[], here=this.surf, path=route(here,surf), cur=this.pos.slice(), self=this;
  function walk(points){ if(points.length>1) acts.push(walkTo(points,points.length>2||plen(points)>1.4?1.6:1.15)); }
  for(var k=0;k<path.length-1;k++){ var a=path[k], b=path[k+1];
    if(a==='seat'&&b==='top'){ walk([[cur[0],cur[2]],[0,-0.06]]); acts.push(turnTo(PI)); acts.push(climb()); cur=[0,TOPY,TOPZ]; continue; }
    if(a==='top'){ acts.push(hold('stand',0.5,{lookW:0})); acts.push(turnTo(0)); }
    var lk=LINKS[a+'>'+b];
    if(a==='floor') walk(floorPath([cur[0],cur[2]],[lk.from[0],lk.from[2]]));
    else if(a==='seat') walk([[cur[0],cur[2]],[lk.from[0],lk.from[2]]]);
    acts.push(turnTo(lk.yaw)); acts.push(jumpTo(lk.to,b)); cur=lk.to.slice(); }
  if(pt&&surf==='floor'){ var c=clampFloor(pt[0],pt[2]); walk(floorPath([cur[0],cur[2]],c)); cur=[c[0],FLOOR,c[1]]; }
  if(pt&&surf==='seat'){ var x=clamp(pt[0],-0.38,0.38), z=clamp(pt[2],-0.05,0.42); walk([[cur[0],cur[2]],[x,z]]); cur=[x,SEAT,z]; }
  if(surf==='armL'||surf==='armR') acts.push(turnTo(0));
  if(surf==='seat'||surf==='floor'){ var face=surf==='floor'?Math.atan2(-cur[0]*0.6,3.6-cur[2]):0; acts.push(turnTo(face)); }
  this.start(acts.concat(then||[])); };
/* taps. kind: 'cat' | 'seat' | 'armL' | 'armR' | 'top' | 'floor' | 'none' */
Life.prototype.command=function(kind,pt){ this.idle=0; this.idleAt=rnd(10,16); var a=this.act;
  if(a&&a.busy){ this.pending=[kind,pt]; if(kind!=='cat') return; this.flickNow(); return; }
  this.pending=null; this.side=Math.random()<0.5?-1:1;
  if(kind==='cat'){ if(this.crooked){ this.start(TRICKS.straighten(this).concat([this.restAct()])); return; }
    var n=this.tricks.shift(); if(!this.tricks.length) this.tricks=TRICK_ORDER.slice();
    if((this.surf==='top'||this.surf==='armL'||this.surf==='armR')&&['dance','chase','pounce','stretch','knead','spin'].indexOf(n)>=0) n='tilt';
    if(this.surf==='top'||this.surf==='armL'||this.surf==='armR'){ if(n==='wave'||n==='groom') n='tilt'; }
    this.start(TRICKS[n](this).concat(n==='stretch'||n==='knead'||n==='chase'?[]:[this.restAct()])); return; }
  if(kind==='none'){ this.flickNow(); return; }
  if(kind==='seat'){ this.goTo('seat',pt,[hold('sit',Infinity)]); return; }
  if(kind==='floor'){ this.goTo('floor',pt,[hold('sit',Infinity)]); return; }
  if(kind==='armL'||kind==='armR'){ this.goTo(kind,null,[hold('loaf',Infinity)]); return; }
  if(kind==='top'){ this.goTo('top',null,[]); return; } };
Life.prototype.flickNow=function(){ this.flick={t0:this.t,ear:Math.random()<0.5?0:1}; };
/* on her own, when nobody has tapped for a while */
Life.prototype.wonder=function(){ var s=this.surf, r=Math.random();
  if(s!=='seat'){ if(r<0.25&&s==='floor'){ this.start(TRICKS[pick(['groom','stretch','tilt'])](this)); this.idleAt=rnd(5,8); return; } this.goTo('seat',HOME,[hold('sit',Infinity)]); return; }
  var opts=[['groom',3],['stretch',2],['knead',2],['nap',1.6],['stroll',2.4],['climb',1.8],['arm',1.3],['snow',2.2],['portrait',0.6],['dance',0.5],['chase',0.6],['pounce',0.8]], tot=0; opts.forEach(function(o){ tot+=o[1]; });
  var x=Math.random()*tot, n=opts[0][0]; for(var i=0;i<opts.length;i++){ x-=opts[i][1]; if(x<=0){ n=opts[i][0]; break; } }
  if(n===this.lastWonder) n='groom'; this.lastWonder=n;
  if(n==='nap'){ this.start([hold('loaf',2.0),hold('sleep',rnd(18,30),{lid:1,lookW:0,tailW:0.2,blend:1.6}),hold('loaf',1.5),hold('sit',Infinity)]); this.idleAt=rnd(10,15); return; }
  if(n==='stroll'){ var side=Math.random()<0.5?1:-1; var loop=[[0,1.65],[1.5*side,1.4],[1.55*side,-0.2],[1.3*side,-1.25],[0,-1.45],[-1.3*side,-1.25],[-1.55*side,-0.2],[-1.5*side,1.4],[0,1.65]];
    this.goTo('floor',[0,FLOOR,1.6],[walkTo(loop,1.15),turnTo(PI)]); var self=this; this.queue.push(new Act('then',{begin:function(L){ L.goTo('seat',HOME,[hold('sit',Infinity)]); this.done=true; }})); return; }
  if(n==='climb'){ this.goTo('top',null,[]); this.idleAt=rnd(12,18); return; }
  if(n==='arm'){ var a=Math.random()<0.5?'armL':'armR'; this.goTo(a,null,[hold('loaf',Infinity)]); this.idleAt=rnd(10,15); return; }
  if(n==='portrait'){ this.start([hold('sit',rnd(5,7),{chin:6,neck:6,lookW:1}),hold('sit',Infinity)]); return; }
  this.start(TRICKS[n](this).concat(n==='stretch'||n==='knead'||n==='chase'?[]:[this.restAct()])); };
/* the frame. inp: {down, ray (a point she looks toward), eye (the camera)} */
Life.prototype.update=function(dt,inp){ var t=(this.t+=dt), a=this.act;
  a.t+=dt; var P=a.step(this,dt);
  if(a.t<a.blend&&a.snap) P=this.rig.blend(a.snap,P,sstep(0,a.blend,a.t)); else P=this.rig.copy(P);
  if(a.done){ this.pose=P; var pend=this.pending; this.next(); if(pend&&!this.act.busy){ this.pending=null; this.command(pend[0],pend[1]); } }
  // idle
  if(a.rest){ this.idle+=dt; if(this.idle>this.idleAt){ this.idle=0; this.idleAt=rnd(9,15); this.wonder(); } }
  // breathing
  var bw=a.name==='sleep'?2.2:1; this.rig.turn(P,'spine',[1.1*bw*Math.sin(t*(a.name==='sleep'?1.2:1.9)),0,0]);
  // looking at mom (the camera), or at her finger
  var lw=a.lookW, tgt=this.lookOverride||(inp.down&&inp.point?inp.point:inp.eye);
  if(lw>0.01&&tgt){ this.rig.update(P,{pos:this.pos,yaw:this.yaw}); var hp=this.rig.gp[this.rig.I.head], hq=this.rig.gq[this.rig.I.head], R=this.rig.rot[this.rig.I.head];
    var fw=Q.rot(Q.mul(hq,Q.conj(R)),[0,-0.12,1]), d=[tgt[0]-hp[0],tgt[1]-hp[1]-0.15,tgt[2]-hp[2]];
    var wy=Math.atan2(d[0],d[2])-Math.atan2(fw[0],fw[2]), wp=Math.atan2(d[1],Math.hypot(d[0],d[2]))-Math.atan2(fw[1],Math.hypot(fw[0],fw[2]));
    wy=clamp(wrapA(wy),-1.3,1.3)*lw; wp=clamp(wp,-0.45,0.4)*lw;
    var k=Math.min(1,dt*(inp.down?5:2.4)); this.lookYaw+=(wy-this.lookYaw)*k; this.lookPitch+=(wp-this.lookPitch)*k; }
  else { var k2=Math.min(1,dt*3); this.lookYaw*=1-k2; this.lookPitch*=1-k2; }
  if(Math.abs(this.lookYaw)+Math.abs(this.lookPitch)>0.002) this.turnHead(P,this.lookYaw,this.lookPitch);
  // ears
  if(t>this.twitchAt){ this.twitch={t0:t,ear:Math.random()<0.5?0:1}; this.twitchAt=t+rnd(4,11); }
  var e0=[0,0,0], e1=[0,0,0];
  if(this.twitch){ var u=t-this.twitch.t0, v=24*pulse(u,0,0.18); (this.twitch.ear?e1:e0)[2]+=this.twitch.ear?-v:v; if(u>0.3) this.twitch=null; }
  if(this.flick){ var u2=t-this.flick.t0, v2=40*(pulse(u2,0.02,0.2)+pulse(u2,0.4,0.58)); (this.flick.ear?e1:e0)[2]+=this.flick.ear?-v2:v2; (this.flick.ear?e1:e0)[0]-=14*pulse(u2,0.02,0.2); if(u2>0.7) this.flick=null; }
  if(a.name==='stretch'){ var fl=-30*sstep(0.6,1.2,a.t)*(1-sstep(2.8,3.4,a.t)); e0[0]+=fl; e1[0]+=fl; }
  if(a.name==='knead'||a.name==='sleep'){ e0[0]-=10; e1[0]-=10; }
  this.rig.turn(P,'earL',e0); this.rig.turn(P,'earR',e1);
  // tail
  var tw=a.tailW; if(t>this.flickAt){ this.tflick={t0:t}; this.flickAt=t+rnd(4,9); }
  var tf=this.tflick?env(t-this.tflick.t0,1.4,0.25,0.5):0; if(this.tflick&&t-this.tflick.t0>1.4) this.tflick=null;
  for(var j=0;j<8;j++){ var ph=t*(a.kind==='walk'?2.4:1.3)-j*0.55, amp=tw*(a.kind==='walk'?2.6:1.2)*(0.4+j*0.12)+tf*(j>4?(j-4)*9:0)*Math.sin(t*9-j*0.7);
    this.rig.turn(P,'tail'+(j+1),[0,0,amp*Math.sin(ph)]); }
  // eyes
  var bl=(t-this.blinkAt)/this.blinkLen, blink=bl>0&&bl<1?Math.sin(bl*PI):0; if(bl>=1){ this.blinkAt=t+rnd(2.5,7); this.blinkLen=Math.random()<0.25?0.9:0.2; }
  var lid=a.lid>=0?Math.max(a.lid*sstep(0,0.6,a.t),blink*(a.lid<1?1:0)):blink; if(a.name==='stretch') lid=Math.max(lid,sstep(0.7,1.1,a.t)*(1-sstep(2.7,3.2,a.t)));
  this.lid=lid;
  if(t>this.wanderAt){ this.wander=[rnd(-0.06,0.06),rnd(-0.035,0.035)]; this.wanderAt=t+rnd(1.2,3.8); }
  var g=this.wander; if(inp.down) g=[0,0]; var kk=Math.min(1,dt*9); this.gaze[0]+=(g[0]-this.gaze[0])*kk; this.gaze[1]+=(g[1]-this.gaze[1])*kk;
  // crown
  if(this.crooked&&a.name!=='straighten'){ var s=this.crooked; this.crown=[s*0.55,-s*0.032,-0.014]; } else if(!this.crooked&&a.name!=='crownslip'&&a.name!=='straighten') this.crown=[0,0,0];
  this.pose=P; this.rig.update(P,{pos:this.pos,yaw:this.yaw}); this.outputs(); };
/* turn her head toward a direction: yaw and pitch in radians, shared between neck and head */
Life.prototype.turnHead=function(P,wy,wp){ var rig=this.rig, I=rig.I;
  rig.update(P,{pos:[0,0,0],yaw:0});
  var shares=[['neck',0.35],['head',0.65]];
  for(var s=0;s<2;s++){ var i=I[shares[s][0]], k=shares[s][1], p=rig.parent[i];
    var gq=rig.gq[i], gp=rig.gq[p], E=Q.mul(Q.axis([0,1,0],wy*k),Q.axis(Q.rot(Q.axis([0,1,0],wy*k),Q.rot(rig.gq[I.hips],[1,0,0])),-wp*k));
    P.q[i]=Q.mul(Q.conj(gp),Q.mul(E,gq)); rig.update(P,{pos:[0,0,0],yaw:0}); } };
Life.prototype.outputs=function(){ var rig=this.rig, I=rig.I;
  this.headM=rig.mat4('head'); var c=this.meta.crown, cr=this.crown;
  var cosr=Math.cos(cr[0]), sinr=Math.sin(cr[0]);
  var L=new Float32Array([cosr,sinr,0,0, -sinr,cosr,0,0, 0,0,1,0, c[0]+cr[1]-(cosr*c[0]-sinr*c[1]), c[1]+cr[2]-(sinr*c[0]+cosr*c[1]), 0,1]);
  this.crownM=mul4(this.headM,L);
  // her shadow: under the middle of her, on whatever she is standing on
  var a=rig.gp[I.pawL], b=rig.gp[I.footR], cx=(a[0]+b[0])/2, cz=(a[2]+b[2])/2, gy=this.groundAt(cx,cz), h=this.pos[1]-gy;
  this.blobA=gy===null?0:clamp(1-h/0.9,0,1)*(this.act.name==='sleep'?0.9:1);
  var cy=Math.cos(this.yaw), sy=Math.sin(this.yaw), sx=0.40, sz=0.62;
  this.blobM=new Float32Array([cy*sx,0,-sy*sx,0, 0,1,0,0, sy*sz,0,cy*sz,0, cx,(gy===null?0:gy)+0.004,cz,1]);
  var hp=rig.gp[I.hips], np=rig.gp[I.neck]; this.centre=[(hp[0]+np[0])/2,(hp[1]+np[1])/2,(hp[2]+np[2])/2]; };
Life.prototype.groundAt=function(x,z){ var y=this.pos[1];
  if(this.surf==='top'&&!this.act.busy) return null;
  if(Math.abs(x)<0.82&&z>-0.6&&z<0.78&&y>-0.3) return Math.abs(x)>0.7&&y>0.3?ARM:SEAT;
  if(Math.abs(x)>0.72&&Math.abs(x)<0.9&&z>-0.6&&z<0.7&&y>0.3) return ARM;
  if(Math.abs(x)<0.95&&z>-0.75&&z<0.85) return null;
  return FLOOR; };
function mul4(a,b){ var o=new Float32Array(16); for(var c=0;c<4;c++) for(var r=0;r<4;r++){ var s=0; for(var k=0;k<4;k++) s+=a[k*4+r]*b[c*4+k]; o[c*4+r]=s; } return o; }
/* what a tap hit: ray from o along d (scene space) */
Life.prototype.pick=function(o,d){ var rig=this.rig, I=rig.I, best=[1e9,'none',null];
  function sph(c,r){ var oc=[o[0]-c[0],o[1]-c[1],o[2]-c[2]], b=oc[0]*d[0]+oc[1]*d[1]+oc[2]*d[2], cc=oc[0]*oc[0]+oc[1]*oc[1]+oc[2]*oc[2]-r*r, h=b*b-cc; if(h<0) return 1e9; var t=-b-Math.sqrt(h); return t>0?t:1e9; }
  function box(lo,hi){ var t0=0,t1=1e9; for(var i=0;i<3;i++){ if(Math.abs(d[i])<1e-9){ if(o[i]<lo[i]||o[i]>hi[i]) return 1e9; continue; } var a=(lo[i]-o[i])/d[i], b=(hi[i]-o[i])/d[i]; if(a>b){ var s=a; a=b; b=s; } t0=Math.max(t0,a); t1=Math.min(t1,b); if(t0>t1) return 1e9; } return t0; }
  function hit(t,k){ if(t<best[0]) best=[t,k,[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t]]; }
  var head=rig.carry('head',this.meta.headCentre);
  [[head,0.30],[rig.gp[I.neck],0.24],[rig.gp[I.spine],0.28],[rig.gp[I.hips],0.30],[rig.gp[I.tail3],0.16],[rig.gp[I.tail6],0.16],[rig.gp[I.pawL],0.13],[rig.gp[I.pawR],0.13],[rig.gp[I.footL],0.13],[rig.gp[I.footR],0.13]].forEach(function(s){ hit(sph(s[0],s[1]),'cat'); });
  hit(box([-0.86,-0.22,-0.64],[0.86,0.03,0.82]),'seat');
  hit(box([0.70,0.36,-0.64],[0.90,0.56,0.80]),'armL'); hit(box([-0.90,0.36,-0.64],[-0.70,0.56,0.80]),'armR');
  hit(box([-0.92,0.03,-0.70],[0.92,1.80,-0.46]),'top');
  if(d[1]<-1e-4){ var tf=(FLOOR-o[1])/d[1], p=[o[0]+d[0]*tf,FLOOR,o[2]+d[2]*tf]; if(Math.hypot(p[0],p[2]-0.1)<3.2) hit(tf,'floor'); }
  return {kind:best[1],point:best[2]}; };
Life.FLOOR=FLOOR; Life.HOME=HOME; Life.TRICKS=TRICK_ORDER; Life.floorPath=floorPath;
if(CJS) module.exports=Life; else root.Life=Life;
})(this);
