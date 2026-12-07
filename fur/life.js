/* What Mitzy does: where she goes, how she gets there, what she does when she is tapped, and what she does on her own.
   Space: the scene. The throne's seat top is y=0, the floor y=-0.645. She faces +z when her yaw is 0. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var Rig=CJS?require('./rig.js'):root.Rig, Poses=CJS?require('./poses.js'):root.Poses, Body=CJS?require('./body.js'):root.Body;
var PP=Poses.P, Q=Rig.q, PI=Math.PI;
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function lerp(a,b,t){ return a+(b-a)*t; }
function wrapA(a){ while(a>PI) a-=2*PI; while(a<-PI) a+=2*PI; return a; }
function rnd(a,b){ return a+Math.random()*(b-a); }
function pick(list){ return list[Math.floor(Math.random()*list.length)]; }
function pulse(u,a,b){ return u>a&&u<b?Math.sin(PI*(u-a)/(b-a)):0; }
function env(u,d,a,b){ return sstep(0,a,u)*(1-sstep(d-b,d,u)); }
function wpick(opts){ var tot=0; opts.forEach(function(o){ tot+=o[1]; }); var x=Math.random()*tot; for(var i=0;i<opts.length;i++){ x-=opts[i][1]; if(x<=0) return opts[i][0]; } return opts[0][0]; }

/* ---------------- the room ---------------- */
var FLOOR=-0.645, SEAT=0.0, ARM=0.486, TOPZ=-0.60;
function railY(x){ return Body.archY(x)+0.052; }
var TOPY=railY(0), HOME=[0,SEAT,0.40];
function narrow(s){ return s==='armL'||s==='armR'||s==='top'; }
function supportY(s,x){ return s==='floor'?FLOOR:s==='seat'?SEAT:s==='top'?railY(x):ARM; }
/* the jumps between surfaces: where she takes off, which way she faces, where she lands, which way she turns after */
function linkL(a,b,x){
  switch(a+'>'+b){
    case 'seat>floor': x=clamp(x,-0.3,0.3); return {from:[x,SEAT,0.50],yaw:0,to:[x*1.15,FLOOR,1.62]};
    case 'floor>seat': x=clamp(x,-0.3,0.3); return {from:[x,FLOOR,1.66],yaw:PI,to:[x,SEAT,0.47]};
    case 'seat>armL': return {from:[0.30,SEAT,0.30],yaw:PI/2,to:[0.80,ARM,0.24],after:0};
    case 'armL>seat': return {from:[0.80,ARM,0.30],yaw:-PI/2,to:[0.12,SEAT,0.38]};
    case 'armL>floor': return {from:[0.80,ARM,0.24],yaw:PI/2,to:[1.62,FLOOR,0.24]};
    case 'floor>armL': return {from:[1.68,FLOOR,0.24],yaw:-PI/2,to:[0.80,ARM,0.24],after:0};
    case 'armL>armR': return {from:[0.80,ARM,0.26],yaw:-PI/2,to:[-0.80,ARM,0.26],after:0,o:{clear:0.30}};
    case 'armL>top': return {from:[0.80,ARM,0.40],yaw:Math.atan2(0.42-0.80,TOPZ-0.40),to:[0.42,railY(0.42),TOPZ],after:-PI/2,o:{clear:0.20}};
    case 'top>armL': return {from:[0.42,railY(0.42),TOPZ],yaw:Math.atan2(0.80-0.42,0.30-TOPZ),to:[0.80,ARM,0.30],after:0};
    case 'top>seat': return {from:[0,TOPY,TOPZ],yaw:0,to:[0,SEAT,0.30]};
    case 'top>floor': return {from:[0,TOPY,TOPZ],yaw:0,to:[0,FLOOR,1.50],o:{flip:1,g:14,clear:0.45}};
  } return null; }
function link(a,b,x){ var m=function(s){ return s==='armL'?'armR':s==='armR'?'armL':s; }, l=linkL(a,b,x);
  if(l) return l; l=linkL(m(a),m(b),-x); if(!l) return null;
  return {from:[-l.from[0],l.from[1],l.from[2]],yaw:-l.yaw,to:[-l.to[0],l.to[1],l.to[2]],after:l.after===undefined?undefined:-l.after,o:l.o}; }
var NEXT={seat:['armL','armR','floor','top'],floor:['seat','armL','armR'],armL:['seat','top','armR','floor'],armR:['seat','top','armL','floor'],top:['seat','armL','armR','floor']};
function route(a,b,x){ if(a===b) return [a]; var prev={}, q=[a]; prev[a]=null;
  while(q.length){ var s=q.shift(); if(s===b) break; var nx=NEXT[s].slice(); if(x<0) nx.sort(function(u,v){ return (u==='armR'?-1:0)-(v==='armR'?-1:0); });
    nx.forEach(function(n){ if(!(n in prev)){ prev[n]=s; q.push(n); } }); }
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
   Each has begin(L), step(L,dt) -> pose. It may move L.pos / L.yaw. It sets this.done when finished.
   Options: blend (s), lookW (0..1 how much she looks at Mom), tailW, busy (taps wait), lid, cam (a hint for the camera), fluff, contact */
function Act(kind,o){ this.kind=kind; this.t=0; this.done=false; this.blend=0.35; this.lookW=1; this.tailW=1; this.busy=false; this.lid=-1; for(var k in o) this[k]=o[k]; }
var WALK_V=0.537, G=20;
function walkTo(pts,rate){ return new Act('walk',{pts:pts,rate:rate||1.15,blend:0.25,lookW:0.35,i:1,
  step:function(L,dt){ var a=this.pts[this.i], dx=a[0]-L.pos[0], dz=a[1]-L.pos[2], d=Math.hypot(dx,dz);
    var want=Math.atan2(dx,dz), err=wrapA(want-L.yaw), turn=clamp(err,-3.2*dt,3.2*dt); L.yaw=wrapA(L.yaw+turn);
    var v=WALK_V*this.rate*(0.35+0.65*Math.max(0,Math.cos(err))), stepD=Math.min(d,v*dt);
    if(d>1e-4){ L.pos[0]+=dx/d*stepD; L.pos[2]+=dz/d*stepD; }
    if(d<0.02){ if(this.i<this.pts.length-1) this.i++; else this.done=true; }
    L.walkPh+=dt*this.rate*(0.55+0.45*Math.max(0,Math.cos(err))); return L.rig.sample('walking',L.walkPh); } }); }
/* along the top of the throne's back, like a tightrope */
function railTo(x1,rate){ return new Act('walk',{x1:x1,rate:rate||0.7,blend:0.25,lookW:0.3,rail:true,
  step:function(L,dt){ var d=this.x1-L.pos[0], yawT=d>=0?PI/2:-PI/2, e=wrapA(yawT-L.yaw);
    L.yaw=Math.abs(e)<0.04?yawT:wrapA(L.yaw+clamp(e,-2.4*dt,2.4*dt));
    if(Math.abs(e)<0.7) L.pos[0]+=clamp(d,-WALK_V*this.rate*dt,WALK_V*this.rate*dt); L.pos[1]=railY(L.pos[0]); L.pos[2]=TOPZ;
    if(Math.abs(d)<0.01&&Math.abs(e)<0.05) this.done=true;
    L.walkPh+=dt*this.rate; return L.rig.sample('walking',L.walkPh); } }); }
function turnTo(yaw){ return new Act('turn',{yaw:yaw,blend:0.2,lookW:0.4,
  begin:function(L){ if(Math.abs(wrapA(this.yaw-L.yaw))<0.12){ L.yaw=this.yaw; this.done=true; } },
  step:function(L,dt){ var e=wrapA(this.yaw-L.yaw), s=clamp(e,-2.6*dt,2.6*dt); L.yaw=wrapA(L.yaw+s); if(Math.abs(e)<0.03){ L.yaw=this.yaw; this.done=true; }
    L.walkPh+=dt*0.95; return L.rig.sample('walking',L.walkPh); } }); }
/* a jump: she gathers, springs, flies a real arc (fast up, hangs, fast down), reaches for the landing and soaks it up.
   o: spin (radians about her up), flip (turns head over heels), wiggle (s), clear (height over the higher end), g, crouchT */
function jumpTo(to,surf,o){ o=o||{}; return new Act('jump',{to:to,surf:surf,spin:o.spin||0,flip:o.flip||0,wiggle:o.wiggle||0,busy:true,lookW:0,tailW:0.3,blend:0.22,
  begin:function(L){ var S=this.from=L.pos.slice(), E=this.to; this.y0=L.yaw; this.dist=Math.hypot(E[0]-S[0],E[2]-S[2]);
    var g=this.g=o.g||G, top=Math.max(S[1],E[1])+(o.clear!==undefined?o.clear:0.14+0.10*this.dist)+(this.spin?0.18:0);
    this.tu=Math.sqrt(2*(top-S[1])/g); this.td=Math.sqrt(2*(top-E[1])/g); this.T=this.tu+this.td; this.vy=g*this.tu; this.vh=this.dist/this.T;
    var up=top-S[1], drop=top-E[1]; this.crouchT=o.crouchT||clamp(0.26+0.14*up,0.26,0.5); this.depth=clamp(0.75+0.25*up,0.75,1.1);
    this.land=0.14+Math.min(0.16,drop*0.07); this.rest=0.26+Math.min(0.2,drop*0.08); this.sq=clamp(0.45+drop*0.22,0.45,1.0);
    this.dur=this.crouchT+this.wiggle+this.T+this.land+this.rest; this.cam={wide:this.flip?1.35:drop>1.2?1.2:1}; },
  step:function(L,dt){ var t=this.t, c=this.crouchT+this.wiggle, ft=t-c, S=this.from, E=this.to;
    if(t<c){ var d=sstep(0,this.crouchT*0.85,t)*this.depth, w=this.wiggle?Math.sin((t-this.crouchT)*PI*2*5.5)*sstep(this.crouchT,this.crouchT+0.2,t):0, sp=PP.crouch({d:d*(this.wiggle?1.1:1)});
      sp.hips.r[2]=7*w; sp.tail[7][1]=30*w; sp.tail[0][0]-=20*d; return L.rig.solve(sp); }
    if(ft<this.T){ var u=ft/this.T; L.pos=[lerp(S[0],E[0],u),S[1]+this.vy*ft-0.5*this.g*ft*ft,lerp(S[2],E[2],u)];
      if(this.spin) L.yaw=wrapA(this.y0+this.spin*sstep(0.05,0.95,u));
      if(this.flip){ var fa=2*PI*this.flip*sstep(0.12,0.86,u); L.tilt=Q.axis([1,0,0],fa); }
      var vy=this.vy-this.g*ft, pitch=this.flip?0:clamp(Math.atan2(vy,Math.max(0.6,this.vh))*180/PI*0.6,-38,38);
      var k=u<0.25?1-u/0.25*0.85:0.15, reach=sstep(0.6,0.92,u); if(this.flip){ k=u<0.12||u>0.86?0.4:0; reach=sstep(0.86,0.98,u); }
      return L.rig.solve(PP.air({k:this.spin?0.1:k,reach:reach,pitch:pitch})); }
    if(!this.landed){ this.landed=true; L.pos=E.slice(); L.surf=this.surf; L.tilt=null; if(this.spin) L.yaw=wrapA(this.y0+this.spin); L.bump=this.sq; }
    var g=t-c-this.T; if(g>=this.land+this.rest) this.done=true;
    var cd=g<this.land?this.sq*sstep(0,0.07,g):this.sq*(1-sstep(this.land,this.land+this.rest,g));
    return L.rig.solve(PP.crouch({d:cd})); } }); }
/* hold a pose. name: a pose; o: options; dur: seconds (Infinity to rest there) */
function hold(name,dur,o){ o=o||{}; return new Act('hold',{name:name,dur:dur,o:o,rest:dur===Infinity,blend:o.blend||0.55,lookW:o.lookW===undefined?1:o.lookW,tailW:o.tailW===undefined?1:o.tailW,lid:o.lid===undefined?-1:o.lid,cam:o.cam,
  step:function(L,dt){ if(this.t>=this.dur) this.done=true; var sp=PP[this.name](this.o); if(this.o.yawOff) sp.hips.r[1]=(sp.hips.r[1]||0)+this.o.yawOff; return L.rig.solve(sp); } }); }
/* a scripted little performance: fn(L,t) returns a pose spec (or a pose) */
function show(name,dur,fn,o){ o=o||{}; return new Act('show',{name:name,dur:dur,fn:fn,blend:o.blend||0.45,lookW:o.lookW===undefined?0:o.lookW,tailW:o.tailW===undefined?0.6:o.tailW,busy:!!o.busy,lid:o.lid===undefined?-1:o.lid,
  cam:o.cam,fluff:o.fluff,contact:o.contact,freeTail:o.freeTail,ownFeet:o.ownFeet,begin:o.begin,
  step:function(L,dt){ if(this.t>=this.dur) this.done=true; var r=this.fn.call(this,L,this.t,dt); return r.q?r:L.rig.solve(r); } }); }
/* up the velvet and onto the top of the throne */
function climb(){ return new Act('climb',{busy:true,lookW:0,tailW:0.4,blend:0.4,cam:{wide:1.1},
  begin:function(L){ this.z0=L.pos[2]; this.x0=L.pos[0]; },
  step:function(L,dt){ var t=this.t;
    if(t<0.9){ L.pos[2]=lerp(this.z0,-0.06,sstep(0,0.9,t)); return L.rig.solve(PP.rear({h:lerp(0.7,1.0,sstep(0,0.8,t)),d:0.46})); }
    if(t<2.5){ var u=(t-0.9)/1.6; L.pos=[this.x0,lerp(0,0.70,sstep(0,1,u)),lerp(-0.06,-0.26,sstep(0,0.35,u))]; var sp=PP.climb({phase:u*PI*2*2.4,d:0.30});
      return L.rig.blend(L.rig.solve(PP.rear({h:1.0,d:0.46})),L.rig.solve(sp),sstep(0,0.25,u)); }
    if(!this.hop){ this.hop=true; L.queueFront([jumpTo([this.x0,railY(this.x0),TOPZ],'top',{crouchT:0.12,clear:0.14}),turnTo(this.x0>=0?PI/2:-PI/2)]); this.done=true; }
    return L.rig.solve(PP.climb({phase:0,d:0.30})); } }); }
/* full tilt round the throne, then a skid */
var RUNC=[[1.72,1.62],[1.72,-1.42],[-1.72,-1.42],[-1.72,1.62]];
function zoomies(L,laps){ var CORN=RUNC, c0=0, best=1e9; CORN.forEach(function(c,i){ var d=Math.hypot(c[0]-L.pos[0],c[1]-L.pos[2]); if(d<best){ best=d; c0=i; } });
  var dir=Math.random()<0.5?1:-1, pts=[[L.pos[0],L.pos[2]]]; for(var k=0;k<=4*(laps||1);k++) pts.push(CORN[((c0+dir*k)%4+4)%4]);
  var end=[CORN[((c0+dir*4*(laps||1))%4+4)%4][0]*0.55,1.65]; pts.push(end);
  return [new Act('run',{pts:pts,i:1,busy:true,lookW:0,tailW:0.15,blend:0.2,v:0,ph:0,cam:{wide:1.15},
    step:function(L,dt){ var a=this.pts[this.i], dx=a[0]-L.pos[0], dz=a[1]-L.pos[2], d=Math.hypot(dx,dz), want=Math.atan2(dx,dz), err=wrapA(want-L.yaw), tr=clamp(err,-5.5*dt,5.5*dt);
      L.yaw=wrapA(L.yaw+tr); this.v=Math.min(2.5,this.v+dt*5); var stp=Math.min(d,this.v*dt*(0.45+0.55*Math.max(0,Math.cos(err))));
      if(d>1e-4){ L.pos[0]+=dx/d*stp; L.pos[2]+=dz/d*stp; } if(d<0.12){ if(this.i<this.pts.length-1) this.i++; else this.done=true; }
      this.ph+=dt*(1.4+this.v*0.62); return L.rig.solve(PP.gallop({ph:this.ph,lean:clamp(-tr/dt*6,-18,18)})); } }),
    new Act('skid',{busy:true,lookW:0.5,tailW:0.5,blend:0.15,v:2.2,dur:0.75,
    step:function(L,dt){ this.v=Math.max(0,this.v-dt*3.4); L.pos[0]+=Math.sin(L.yaw)*this.v*dt; L.pos[2]+=Math.cos(L.yaw)*this.v*dt; if(this.t>=this.dur) this.done=true;
      return L.rig.solve(PP.skid({k:1-sstep(0.45,0.75,this.t)})); } })]; }

/* ---------------- tricks: what she does when tapped ---------------- */
function sitOr(L){ return narrow(L.surf)?'loaf':'sit'; }
function backOf(L){ return L.surf==='seat'?clamp(L.pos[2]-0.04,0,0.36):narrow(L.surf)&&L.surf!=='top'?0.16:0; }
var TRICKS={
  dance:function(L){ return [show('dance',9.4,function(L,t){ var y0=this.y0, x0=this.x0, cy=Math.cos(y0), sy=Math.sin(y0);
      var beat=t*1.8, up=sstep(0.2,0.9,t)*(1-sstep(8.0,8.8,t)), sp, sway=0, wave=[0,0], paws=1, bounce=0.022*Math.abs(Math.sin(beat*PI));
      if(t<3.2){ sway=Math.sin(beat*PI)*sstep(0.6,1.2,t); wave=[beat*PI*2,beat*PI*2+PI]; paws=0.35; }
      else if(t<4.6){ L.yaw=wrapA(y0+2*PI*sstep(3.2,4.5,t)); bounce=0.06*pulse(t,3.2,4.5); paws=1.25; wave=[PI/2,PI/2]; }
      else if(t<7.0){ L.yaw=y0; var side=Math.sin((t-4.6)*PI*1.8); L.pos[0]=x0+cy*0.07*side; L.pos[2]=this.z0-sy*0.07*side; sway=-side*0.8; paws=0.6; }
      else { paws=1.3; wave=[PI/2,PI/2]; }
      sp=PP.stand2({sway:sway,paws:paws,bounce:bounce*up,wave:wave,turn:0});
      if(t>=4.6&&t<7.0){ var hi=Math.sin((t-4.6)*PI*1.8)>0; sp.legs.FL={ik:hi?[0.30,1.42,0.30]:[0.16,0.62,0.36],hint:[0.5,-1,0.2],foot:[70,0,0]}; sp.legs.FR={ik:hi?[-0.16,0.62,0.36]:[-0.30,1.42,0.30],hint:[-0.5,-1,0.2],foot:[70,0,0]}; sp.head.r=[8,hi?16:-16,hi?-8:8]; }
      if(t>=7.0&&t<8.0){ sp.legs.FL={ik:[0.26,1.45,0.32],hint:[0.5,-1,0.2],foot:[80,0,0]}; sp.legs.FR={ik:[-0.26,1.45,0.32],hint:[-0.5,-1,0.2],foot:[80,0,0]}; sp.head.r=[14,0,0]; }
      if(t<0.6||t>8.4){ var k=t<0.6?sstep(0,0.6,t):1-sstep(8.4,9.4,t); return L.rig.blend(L.rig.solve(PP.sit()),L.rig.solve(sp),k); }
      return sp; },{blend:0.3,busy:true,tailW:0.3,lookW:0.4,cam:{wide:1.05},begin:function(L){ this.y0=L.yaw; this.x0=L.pos[0]; this.z0=L.pos[2]; }}),hold('sit',0.01)]; },
  wave:function(L){ return [hold('sit',0.5),show('wave',3.0,function(L,t){ var sp=PP.sit({turn:-8}), up=sstep(0,0.5,t)*(1-sstep(2.4,3.0,t)), w=Math.sin(t*PI*2*2.2)*sstep(0.4,0.7,t);
      sp.legs.FR={ik:[lerp(-0.12,-0.26+0.05*w,up),lerp(0.012,0.86+0.03*Math.abs(w),up),lerp(0.33,0.44,up)],hint:[-0.6,-1,0.2],foot:[lerp(0,70,up),0,lerp(0,-30*w,up)]};
      sp.head.r=[6*up,-10*up,-8*up]; return sp; },{lookW:0.6})]; },
  spin:function(L){ return roomy(L,[jumpTo(L.pos.slice(),L.surf,{spin:2*PI*(Math.random()<0.5?1:-1),crouchT:0.3})]); },
  groom:function(L){ return [hold('sit',0.5),show('groom',6.0,function(L,t){ var sp=PP.sit(), nose=L.meta.nose, lick=t<2.6, k=sstep(0,0.5,t)*(1-sstep(5.4,6.0,t));
      var bob=Math.sin(t*PI*2*3.2)*(lick?1:0.3);
      sp.neck.r[0]+= -14*k; sp.head.level=true; sp.head.r=[(-26+5*bob)*k,-14*k,(lick?0:16*Math.sin((t-2.6)*PI*2*0.8))*k];
      var p=lick?[nose[0]-0.02,nose[1]-0.10,nose[2]-0.06]:[nose[0]-0.10-0.04*Math.sin((t-2.6)*PI*2*0.8),nose[1]+0.03+0.10*(0.5+0.5*Math.sin((t-2.6)*PI*2*0.8)),nose[2]-0.10];
      if(k>0.05) sp.legs.FR={near:{bone:'head',p:p},hint:[-0.4,-1,0.3],foot:[70*k,0,-20*k]};
      return sp; },{lid:0.45,contact:{FR:0.08}})]; },
  stretch:function(L){ return [show('stretch',4.0,function(L,t){ var k=sstep(0.1,1.0,t)*(1-sstep(2.9,3.8,t)); var sp=PP.stretch({k:k}); sp.legs.BL.down=[0,0,-0.17]; return sp; },{lid:0,tailW:0.3}),hold('sit',0.01)]; },
  tilt:function(L){ var lie=narrow(L.surf); return [hold(lie?'loaf':'sit',0.3,lie?{top:true,back:backOf(L)}:{}),show('tilt',2.8,function(L,t){ var s=L.side, e=env(t,2.8,0.5,0.8), o={tilt:28*s*e,turn:10*s*e,chin:-4*e,back:backOf(L)}; return lie?PP.loaf(o):PP.sit(o); },{lookW:0.5,lid:-1})]; },
  knead:function(L){ return [show('knead',5.2,function(L,t){ var ph=t*PI*2*1.7, k=sstep(0.2,0.8,t)*(1-sstep(4.6,5.2,t)), sp=PP.crouch({d:0.45});
      sp.legs.FL={ik:[0.105,0.012+0.075*Math.max(0,Math.sin(ph))*k,0.36],hint:[0,0.3,-1]}; sp.legs.FR={ik:[-0.105,0.012+0.075*Math.max(0,Math.sin(ph+PI))*k,0.36],hint:[0,0.3,-1]};
      sp.spine.r[2]=3*Math.sin(ph)*k; sp.head.r=[-6*k,0,2*Math.sin(ph)*k]; sp.hips.p[1]+=0.004*Math.sin(t*90)*k; sp.tail=[[-10,0],[-6,0],[0,0],[4,0],[6,0],[8,0],[14,0],[18,0]]; return sp; },{lid:0.6,lookW:0.3}),hold('sit',0.01)]; },
  chase:function(L){ return roomy(L,[show('chase',3.0,function(L,t){ var sp=L.rig.sample('walking',t*1.9); L.yaw=wrapA(this.y0+this.dir*3.4*sstep(0,0.3,t)*t*(1-0.25*sstep(2.3,3,t)));
      L.rig.turn(sp,'neck',[0,40*this.dir,0]); L.rig.turn(sp,'head',[0,45*this.dir,0]); return sp; },{tailW:1.5,busy:true,begin:function(L){ this.y0=L.yaw; this.dir=Math.random()<0.5?1:-1; }}),hold('stand',0.7,{lookW:1})]); },
  crownslip:function(L){ return [show('crownslip',1.3,function(L,t){ var s=L.side, q=Math.min(1,t/0.55); L.crown=[s*0.55*q,-s*0.032*q,-0.014*q]; var sp=PP.sit({tilt:-10*s*env(t,1.3,0.3,0.6)}); if(t>1.25) L.crooked=s; return sp; },{lookW:0.8})]; },
  straighten:function(L){ var s=L.crooked||1; return [show('straighten',1.7,function(L,t){ var q=1-sstep(0.15,0.9,t); L.crown=[s*0.55*q,-s*0.032*q,-0.014*q];
      var sp=PP[sitOr(L)]({turn:16*Math.sin(2*PI*3.2*t)*env(t,1.7,0.1,0.5),top:true,back:backOf(L)}); if(t>1.6) L.crooked=0; return sp; },{lookW:0})]; },
  pounce:function(L){ var f=[L.pos[0]+Math.sin(L.yaw)*0.32,L.pos[1],L.pos[2]+Math.cos(L.yaw)*0.32];
    if(L.surf==='seat'&&(f[2]>0.5||Math.abs(f[0])>0.4)) return TRICKS.spin(L);
    if(narrow(L.surf)) return TRICKS.tilt(L);
    return [jumpTo(f,L.surf,{wiggle:1.1,crouchT:0.4}),hold('sit',0.01)]; },
  loaf:function(L){ return [hold('loaf',Infinity)]; },
  snow:function(L){ var cy=Math.cos(L.yaw), sy=Math.sin(L.yaw), side=L.side, p0=L.pos.slice();
    function at(f,l,h){ return [p0[0]+sy*f+cy*l,p0[1]+h,p0[2]+cy*f-sy*l]; }
    return [hold('sit',0.4),show('snow',4.2,function(L,t){ var u=sstep(0,2.7,t); L.lookOverride=at(0.62,side*lerp(0.45,0.10,u),lerp(1.75,0.74,u)+0.05*Math.sin(t*3));
      var sp=PP.sit(), sw=pulse(t,2.55,3.05);
      if(sw>0) sp.legs.FR={ik:[-0.13+0.05*sw,lerp(0.012,0.70,sw),lerp(0.33,0.58,sw)],hint:[-0.5,-1,0.2],foot:[60*sw,0,0]};
      if(t>4.1) L.lookOverride=null; return sp; },{lookW:1})]; },
  /* the slow blink: a cat's kiss */
  slowblink:function(L){ var lie=narrow(L.surf); return [hold(lie?'loaf':'sit',0.4,lie?{top:true,back:backOf(L)}:{}),show('slowblink',3.6,function(L,t){
      var c=sstep(0.3,0.95,t)*(1-sstep(1.55,2.2,t)), c2=pulse(t,2.7,3.15); this.lid=Math.max(c,c2*0.85); var o={chin:-7*c,tilt:9*c*L.side,top:true,back:backOf(L)}; return lie?PP.loaf(o):PP.sit(o); },
      {lookW:1,cam:{close:0.66},lid:0})]; },
  /* rolls onto her back, wriggles with her paws up, rolls back and sits up */
  rollover:function(L){ var sd=L.side, bk=backOf(L); return [hold('loaf',0.7,{blend:0.6,back:bk}),show('rollover',6.4,function(L,t){
      var r=sstep(0,0.9,t)*90+sstep(0.9,1.7,t)*90-sstep(4.3,5.0,t)*90-sstep(5.0,5.7,t)*90, w=(t>1.7&&t<4.3)?18*Math.sin((t-1.7)*PI*2*0.9)*sstep(1.7,2.1,t)*(1-sstep(3.9,4.3,t)):0;
      var pa=(t>1.7&&t<4.3)?Math.sin((t-1.7)*PI*2*2.1):0, sp=PP.side({side:sd,roll:Math.max(r,0.001),w:w,paw:pa,back:bk});
      if(r<45){ var k=r/45; return L.rig.blend(L.rig.solve(PP.loaf({back:bk})),L.rig.solve(sp),k); }
      return sp; },{blend:0.5,busy:true,lookW:0,tailW:0.3,lid:-1,cam:{close:0.85}}),hold('sit',0.01,{blend:0.7})]; },
  /* a royal bow */
  bow:function(L){ return [hold('stand',0.6,{blend:0.5}),show('bow',3.0,function(L,t){ var k=sstep(0,0.8,t)*(1-sstep(2.0,2.8,t)); this.lid=sstep(0.5,0.9,t)*(1-sstep(1.8,2.1,t)); return PP.bow({k:k}); },{blend:0.4,lookW:0.3,lid:0,cam:{close:0.9}}),hold('sit',0.01,{blend:0.6})]; },
  /* flicks her crown into the air and catches it on her head */
  crowntoss:function(L){ var lie=narrow(L.surf); return [hold(lie?'loaf':'sit',0.3,lie?{top:true,back:backOf(L)}:{}),show('crowntoss',3.4,function(L,t){
      var dip=sstep(0,0.32,t)*(1-sstep(0.32,0.44,t)), flick=sstep(0.32,0.44,t)*(1-sstep(0.6,1.0,t)), catchB=pulse(t,1.55,1.85);
      if(t>=0.42&&!this.tossed){ this.tossed=true; L.tossCrown(1.15,Math.random()<0.35?L.side:0); }
      var o={chin:-20*dip+26*flick-8*catchB,top:true,back:backOf(L)}, sp=lie?PP.loaf(o):PP.sit(o); if(!lie) sp.hips.p[1]-=0.03*catchB;
      if(t>2.1){ var c=sstep(2.2,2.5,t)*(1-sstep(2.9,3.3,t)); this.lid=c; } return sp; },{busy:true,lookW:1,lid:0,cam:{close:0.95}})]; },
  /* Halloween: fur on end, back arched, sideways hops, then pretends nothing happened */
  puff:function(L){ return [show('puff',5.0,function(L,t){ var s=this.s, k=sstep(0,0.25,t)*(1-sstep(3.2,3.8,t)), n=clamp((t-0.6)/0.42,0,3), f=n-Math.floor(n), hop=n<3?0.10*Math.sin(PI*f):0;
      var lat=s*0.15*(n<3?Math.floor(n)+sstep(0,1,f):3); L.pos[0]=this.p0[0]+this.cy*lat; L.pos[2]=this.p0[2]-this.sy*lat;
      this.fluff=1+0.32*sstep(0,0.2,t)*(1-sstep(3.3,4.2,t)); var sp=PP.arch({k:k,hop:hop,turn:-24*s*k});
      if(t>3.4){ var g=sstep(3.4,3.9,t); return L.rig.blend(L.rig.solve(sp),L.rig.solve(PP.sit({turn:20*s,chin:-6})),g); }
      return sp; },{busy:true,lookW:0.4,tailW:0.15,blend:0.12,fluff:1,cam:{wide:1.05},begin:function(L){ this.s=L.side; this.p0=L.pos.slice(); this.cy=Math.cos(L.yaw); this.sy=Math.sin(L.yaw); }}),hold('sit',0.01)]; },
  /* up on her hind legs, looking about */
  meerkat:function(L){ return [show('meerkat',4.4,function(L,t){ var k=sstep(0,0.7,t)*(1-sstep(3.6,4.4,t)), turn=k*(t<1.6?0:t<2.5?42:t<3.4?-38:0);
      this.trn=this.trn===undefined?0:this.trn+(turn-this.trn)*0.12; var sp=PP.meerkat({turn:this.trn,chin:4});
      return L.rig.blend(L.rig.solve(PP.sit()),L.rig.solve(sp),k); },{blend:0.35,lookW:0.2,tailW:0.6,cam:{wide:1.05}})]; },
  /* watches a snowflake fall, wiggles, leaps straight up and claps it between her paws */
  snowleap:function(L){ return [hold('sit',0.3),show('snowleap',5.0,function(L,t){ var sp, p0=this.p0, base=p0[1], cy=Math.cos(this.y0), sy=Math.sin(this.y0); function at(f,h){ return [p0[0]+sy*f,base+h,p0[2]+cy*f]; }
      if(t<1.5){ L.lookOverride=at(0.35,lerp(2.4,1.65,sstep(0,1.5,t))); return PP.sit({chin:10}); }
      if(t<2.15){ L.lookOverride=at(0.3,1.6); var w=Math.sin((t-1.5)*PI*2*5)*sstep(1.6,1.75,t); sp=PP.crouch({d:0.9}); sp.hips.r[2]=7*w; sp.tail[7][1]=30*w; return sp; }
      var ft=t-2.15, T=0.52, vy=0.5*G*0.85*T;
      if(ft<T){ L.pos[1]=base+vy*ft-0.5*G*0.85*ft*ft; var u=ft/T, clap=pulse(u,0.35,0.75); L.lookOverride=at(0.25,1.75);
        sp=PP.stand2({paws:1.35,sway:0,wave:[PI/2,PI/2]}); sp.hips.p[1]+=0.06; sp.legs.BL={fk:[[-40,0,0],[-30,0,0],[-40,0,0]]}; sp.legs.BR={fk:[[-40,0,0],[-30,0,0],[-40,0,0]]};
        sp.legs.FL={ik:[0.34-0.27*clap,1.48+0.06*clap,0.34],hint:[0.6,-1,0.2],foot:[80,0,0]}; sp.legs.FR={ik:[-0.34+0.27*clap,1.48+0.06*clap,0.34],hint:[-0.6,-1,0.2],foot:[80,0,0]}; return sp; }
      L.pos[1]=base; L.lookOverride=null; var g=ft-T;
      if(g<0.35) return PP.crouch({d:0.6*(1-sstep(0.1,0.35,g))});
      sp=PP.sit({chin:-26*sstep(0.35,0.7,g)*(1-sstep(1.5,1.9,g)),tilt:14*L.side*sstep(1.1,1.4,g)*(1-sstep(1.6,1.9,g))});
      var hk=sstep(0.35,0.7,g)*(1-sstep(1.4,1.8,g)); if(hk>0.02){ sp.legs.FL={ik:[0.07,lerp(0.012,0.52,hk),lerp(0.33,0.44,hk)],hint:[0.4,-1,0.3],foot:[60*hk,0,0]}; sp.legs.FR={ik:[-0.07,lerp(0.012,0.52,hk),lerp(0.33,0.44,hk)],hint:[-0.4,-1,0.3],foot:[60*hk,0,0]}; }
      return sp; },{busy:true,lookW:1,blend:0.3,tailW:0.5,cam:{wide:1.12},begin:function(L){ this.p0=L.pos.slice(); this.y0=L.yaw; }})]; },
  /* sniffs at Mom through the glass */
  sniff:function(L){ var z0=L.pos[2], tgt=L.surf==='seat'?0.48:z0; return [walkTo([[L.pos[0],L.pos[2]],[L.pos[0],tgt]],0.9),turnTo(0),show('sniff',3.4,function(L,t){ var k=sstep(0,0.6,t)*(1-sstep(2.7,3.4,t)), bob=Math.sin(t*PI*2*6.5)*pulse(t,0.6,2.6);
      var sp=PP.stand(); sp.neck.r=[-14*k,0,0]; sp.head.r=[16*k+2.2*bob,0,0]; sp.head.level=true; sp.hips.r=[-4*k,0,0]; return sp; },{lookW:0.6,cam:{close:0.62}}),hold('sit',0.01)]; },
  /* stands up against the velvet and sharpens her claws on it */
  claws:function(L){ if(L.surf!=='seat') return TRICKS.tilt(L); return [walkTo([[L.pos[0],L.pos[2]],[clamp(L.pos[0],-0.3,0.3),0.40]],1.0),turnTo(PI),show('claws',3.8,function(L,t){
      var k=sstep(0,0.7,t)*(1-sstep(3.1,3.8,t)), ph=t*PI*2*2.4; L.pos[2]=lerp(0.40,-0.04,k); var sp=PP.rear({h:lerp(0.7,1.05,k),d:0.46,paws:[-Math.max(0,Math.sin(ph))*k,-Math.max(0,Math.sin(ph+PI))*k]}); return sp; },{lookW:0,tailW:0.8}),
    turnTo(0),hold('sit',2.2,{lid:0.5,cam:{close:0.85}})]; },
  /* rubs her cheek on the gold ball at the end of an arm */
  cheekrub:function(L){ if(L.surf!=='seat') return TRICKS.tilt(L); var s=L.pos[0]>=0?1:-1, ball=[0.80*s,0.455,0.72], st=[0.33*s,0.36], yaw=Math.atan2(ball[0]-st[0],ball[2]-st[1]);
    return [walkTo([[L.pos[0],L.pos[2]],st],1.0),turnTo(yaw),show('cheekrub',4.2,function(L,t){ var k=sstep(0,0.5,t)*(1-sstep(3.6,4.2,t)), sw=Math.sin(t*PI*2*0.75);
      var sp=PP.stand(); sp.neck.r=[-26*k,0,-10*s*k]; sp.head.r=[-10*k,(-34*s+14*sw*s)*k,(26*s)*k]; sp.head.level=false; sp.hips.r=[0,0,-6*s*k*sw]; sp.tail=[[-30,0],[-14,0],[0,0],[10,0],[20,0],[26,0],[26,0],[20,0]]; return sp; },{lookW:0,lid:0.55,tailW:0.4}),
      turnTo(0),hold('sit',0.01)]; },
  /* lies on the arm and lets a paw hang over the edge, swatting at snowflakes */
  dangle:function(L){ var s=L.surf==='armR'?-1:1; return [hold('loaf',0.4,{top:true,back:0.16}),show('dangle',5.2,function(L,t){ var k=sstep(0,0.7,t)*(1-sstep(4.5,5.2,t)), sw=Math.sin(t*PI*2*0.7)*k, swat=pulse(t,2.4,2.8)+pulse(t,3.6,3.95);
      var sp=PP.loaf({top:true,tilt:-8*s*k,turn:-14*s*k,back:0.16}); var key=s>0?'FL':'FR';
      sp.legs[key]={fk:[[-30*k+12*sw+40*swat,0,-60*s*k],[10*k-20*swat,0,0],[30*k,0,0]]}; return sp; },{lookW:0.5,tailW:0.6,ownFeet:true})]; },
  /* hides behind the throne and peeks out at Mom */
  peekaboo:function(L){ return [show('hide',1.0,function(L,t){ return PP.stand(); },{lookW:1})]; }
};
/* moves her to the front of the seat first, so a spin has room */
function roomy(L,acts){ if(L.surf==='seat'&&(L.pos[2]<0.38||Math.abs(L.pos[0])>0.25)) return [walkTo([[L.pos[0],L.pos[2]],[clamp(L.pos[0],-0.2,0.2),0.42]],1.0)].concat(acts); return acts; }
function dt0(a,t){ var d=t-(a.last||0); a.last=t; return d/0.42; }
var TRICK_ORDER=['crowntoss','dance','slowblink','rollover','puff','bow','snowleap','meerkat','wave','spin','groom','sniff','chase','stretch','claws','knead','pounce','tilt','crownslip'];
var LIE_OK={tilt:1,slowblink:1,crowntoss:1,dangle:1,crownslip:0};

/* ---------------- Mitzy ---------------- */
function Life(meta,rig){ this.meta=meta; this.rig=rig; this.body=new Body(rig); this.pos=HOME.slice(); this.yaw=0; this.surf='seat'; this.walkPh=0; this.tilt=null; this.fluff=1; this.bump=0;
  this.act=null; this.queue=[]; this.pose=rig.solve(PP.sit()); this.t=0; this.idle=0; this.idleAt=rnd(4,7); this.side=1; this.pawW=0;
  this.lid=0; this.gaze=[0,0]; this.blinkAt=2.5; this.blinkLen=0.2; this.wander=[0,0]; this.wanderAt=0; this.twitch=null; this.twitchAt=4; this.flickAt=6; this.flick=null;
  this.crooked=0; this.crown=[0,0,0]; this.crownFly=null; this.tricks=TRICK_ORDER.slice(); this.look=[0,0]; this.lookTarget=null; this.lookYaw=0; this.lookPitch=0; this.paws=new Float32Array(16);
  this.start([hold('sit',Infinity)]); }
Life.prototype.start=function(list){ this.queue=list.slice(); this.next(); };
Life.prototype.queueFront=function(list){ this.queue=list.concat(this.queue); };
Life.prototype.next=function(){ this.lookOverride=null; var a=this.queue.shift(); if(!a){ var r=this.restAct(); if((this.surf==='seat'||this.surf==='floor')&&Math.abs(wrapA(this.faceYaw()-this.yaw))>0.7){ this.queue=[r]; a=turnTo(this.faceYaw()); } else a=r; } this.act=a; a.t=0; a.snap=this.rig.copy(this.pose); if(a.begin) a.begin(this); if(a.done){ this.next(); } };
Life.prototype.faceYaw=function(){ return this.surf==='floor'?Math.atan2(-this.pos[0]*0.6,3.6-this.pos[2]):0; };
Life.prototype.restAct=function(){ if(this.surf==='armL'||this.surf==='armR') return hold('loaf',Infinity,{back:backOf(this)}); if(this.surf==='top') return hold('loaf',Infinity,{top:true}); return hold('sit',Infinity); };
Life.prototype.placeArgs=function(){ return {pos:this.pos,yaw:this.yaw,tilt:this.tilt}; };
/* plan a trip from st {surf,pos} to a surface (and a point on it). Returns the steps; st ends where she will be */
Life.prototype.trip=function(st,surf,pt){ var acts=[], path=route(st.surf,surf,st.pos[0]), cur=st.pos.slice();
  function walkOn(s,b){ if(Math.hypot(b[0]-cur[0],b[2]-cur[2])<0.03) return;
    if(s==='floor') acts.push(walkTo(floorPath([cur[0],cur[2]],[b[0],b[2]]),1.25));
    else if(s==='top') acts.push(railTo(b[0]));
    else acts.push(walkTo([[cur[0],cur[2]],[b[0],b[2]]],s==='seat'?1.1:0.8)); cur=b.slice(); }
  for(var k=0;k<path.length-1;k++){ var a=path[k], b=path[k+1];
    if(a==='seat'&&b==='top'){ walkOn('seat',[clamp(cur[0],-0.3,0.3),0,0.34]); acts.push(turnTo(PI)); acts.push(climb()); cur=[cur[0],railY(cur[0]),TOPZ]; continue; }
    var lk=link(a,b,cur[0]); walkOn(a,lk.from); if(a==='top'&&Math.abs(wrapA(lk.yaw))<0.3) acts.push(hold('stand',0.35,{lookW:0.5}));
    acts.push(turnTo(lk.yaw)); acts.push(jumpTo(lk.to,b,lk.o)); cur=lk.to.slice(); if(lk.after!==undefined) acts.push(turnTo(lk.after)); }
  if(pt&&surf==='floor'){ var c=clampFloor(pt[0],pt[2]); walkOn('floor',[c[0],FLOOR,c[1]]); }
  if(pt&&surf==='seat'){ walkOn('seat',[clamp(pt[0],-0.36,0.36),SEAT,clamp(pt[2],0.32,0.48)]); }
  if(pt&&surf==='top'){ var x=clamp(pt[0],-0.5,0.5); walkOn('top',[x,railY(x),TOPZ]); }
  if(surf==='seat'||surf==='floor') acts.push(turnTo(surf==='floor'?Math.atan2(-cur[0]*0.6,3.6-cur[2]):0));
  st.surf=surf; st.pos=cur; return acts; };
Life.prototype.goTo=function(surf,pt,then){ var st={surf:this.surf,pos:this.pos.slice()}; this.start(this.trip(st,surf,pt).concat(then||[])); };
/* taps. kind: 'cat' | 'seat' | 'armL' | 'armR' | 'top' | 'floor' | 'none' */
Life.prototype.command=function(kind,pt){ this.idle=0; this.idleAt=rnd(7,11); var a=this.act;
  if(a&&a.busy){ this.pending=[kind,pt]; if(kind!=='cat') return; this.flickNow(); return; }
  this.pending=null; this.side=Math.random()<0.5?-1:1;
  if(kind==='cat'){ if(this.crooked){ this.start(TRICKS.straighten(this).concat([this.restAct()])); return; }
    var n; if(narrow(this.surf)){ n=pick(this.surf==='top'?['slowblink','crowntoss','tilt']:['dangle','slowblink','crowntoss','tilt']); }
    else { n=this.tricks.shift(); if(!this.tricks.length) this.tricks=TRICK_ORDER.slice(); if(this.surf==='floor'&&(n==='claws'||n==='sniff')) n='rollover'; }
    this.start(TRICKS[n](this)); return; }
  if(kind==='none'){ this.flickNow(); return; }
  if(kind==='seat'){ this.goTo('seat',pt); return; }
  if(kind==='floor'){ this.goTo('floor',pt); return; }
  if(kind==='armL'||kind==='armR'){ this.goTo(kind,null); return; }
  if(kind==='top'){ this.goTo('top',pt); return; } };
Life.prototype.flickNow=function(){ this.flick={t0:this.t,ear:Math.random()<0.5?0:1}; };
Life.prototype.tossCrown=function(T,crooked){ if(crooked) this.crooked=crooked; this.crownFly={t0:this.t,T:T,H:0.62,spins:2,init:false}; };
/* on her own, when nobody has tapped for a while: she roams the throne and plays */
Life.prototype.wonder=function(){ var s=this.surf, self=this, st={surf:s,pos:this.pos.slice()}, acts=[];
  function go(surf,pt){ acts=acts.concat(self.trip(st,surf,pt)); }
  function home(){ go('seat',HOME); }
  this.idleAt=rnd(4,7);
  if(s==='floor'){ var f=wpick([['zoomies',2],['puff',1],['rollover',1.2],['peekaboo',1.2],['home',2],['arm',1.2]]);
    if(f==='zoomies'){ acts=zoomies(this,1); st.pos=[0,FLOOR,1.65]; home(); }
    else if(f==='peekaboo'){ acts=this.peek(st); home(); }
    else if(f==='arm'){ go(this.pos[0]>=0?'armL':'armR'); acts=acts.concat(TRICKS.dangle(this)); }
    else if(f==='home') home();
    else { acts=TRICKS[f](this); }
    this.start(acts); return; }
  if(s==='armL'||s==='armR'){ var a=wpick([['leap',1.6],['top',1.6],['dangle',1.2],['seat',1.2],['floor',1],['slowblink',0.6]]), o=s==='armL'?'armR':'armL';
    if(a==='leap'){ go(o); } else if(a==='top'){ go('top',[0,0,0]); } else if(a==='seat'){ home(); } else if(a==='floor'){ go('floor',[this.pos[0]*2.1,FLOOR,0.6]); } else acts=TRICKS[a](this);
    this.start(acts); return; }
  if(s==='top'){ var b=wpick([['walk',1.6],['flip',1.4],['arm',1.2],['seat',0.8],['slowblink',0.6],['crowntoss',0.5]]);
    if(b==='walk'){ var x=this.pos[0]>0?-0.42:0.42; acts=[railTo(x),railTo(0)]; }
    else if(b==='flip'){ go('floor',null); acts=acts.concat(zoomies({pos:[0,FLOOR,1.50]},1)); st.pos=[0,FLOOR,1.65]; home(); }
    else if(b==='arm'){ go(Math.random()<0.5?'armL':'armR'); } else if(b==='seat'){ home(); } else acts=TRICKS[b](this);
    this.start(acts); return; }
  var n=wpick([['tour',2.2],['armhop',1.6],['floorplay',1.8],['climbtour',1.0],['groom',1.0],['knead',0.6],['stretch',0.8],['slowblink',1.0],['crowntoss',1.0],['meerkat',0.9],
    ['bow',0.5],['snowleap',1.0],['rollover',0.9],['puff',0.7],['dance',0.5],['sniff',0.7],['cheekrub',0.8],['claws',0.7],['nap',0.5],['chase',0.4],['pounce',0.5]]);
  if(n===this.lastWonder) n='groom'; this.lastWonder=n;
  if(n==='tour'){ var sd=Math.random()<0.5?'armL':'armR'; go(sd); go('top',[0,0,0]); acts.push(railTo(sd==='armL'?-0.4:0.4)); acts.push(railTo(0)); st.pos=[0,TOPY,TOPZ]; go('floor',null); acts=acts.concat(zoomies({pos:[0,FLOOR,1.50]},1)); st.pos=[0,FLOOR,1.65]; home(); this.idleAt=rnd(6,9); }
  else if(n==='armhop'){ var a1=Math.random()<0.5?'armL':'armR', a2=a1==='armL'?'armR':'armL'; go(a1); acts=acts.concat([hold('loaf',1.4,{back:0.16})]); go(a2); acts=acts.concat([hold('loaf',1.2,{back:0.16})]); home(); }
  else if(n==='floorplay'){ go('floor',[rnd(-0.8,0.8),FLOOR,1.75]); var p=pick(['zoomies','puff','rollover','peekaboo']);
    if(p==='zoomies'){ acts=acts.concat(zoomies({pos:st.pos},1)); st.pos=[0,FLOOR,1.65]; } else if(p==='peekaboo') acts=acts.concat(this.peek(st)); else acts=acts.concat(TRICKS[p](this));
    home(); }
  else if(n==='climbtour'){ go('top',[0,0,0]); acts.push(railTo(0.4)); acts.push(railTo(-0.4)); acts.push(railTo(0)); go(Math.random()<0.5?'armL':'armR'); home(); }
  else if(n==='nap'){ var bk=backOf(this); acts=[hold('loaf',2.0,{back:bk}),hold('sleep',rnd(14,22),{lid:1,lookW:0,tailW:0.2,blend:1.6,back:bk}),hold('loaf',1.5,{back:bk}),hold('sit',0.01)]; this.idleAt=rnd(6,9); }
  else acts=TRICKS[n](this);
  this.start(acts); };
/* peekaboo: round behind the throne, a peek out past one side, then the other, then back round the front */
Life.prototype.peek=function(st){ var acts=[], s=st.pos[0]>=0?1:-1;
  var behind=[0.45*s,-1.15], p1=floorPath([st.pos[0],st.pos[2]],behind); acts.push(walkTo(p1,1.2));
  var cam={front:1,wide:1.2};
  acts.push(new Act('turn',{yaw:s*PI/2,blend:0.2,lookW:0,cam:cam,begin:function(L){},step:function(L,dt){ var e=wrapA(this.yaw-L.yaw); L.yaw=wrapA(L.yaw+clamp(e,-2.6*dt,2.6*dt)); if(Math.abs(e)<0.03) this.done=true; L.walkPh+=dt*0.95; return L.rig.sample('walking',L.walkPh); }}));
  acts.push(show('peek',3.2,function(L,t){ var k=sstep(0.2,0.7,t)*(1-sstep(2.5,3.0,t)); var sp=PP.stand(); sp.neck.r=[18*k,0,0]; sp.head.r=[8*k,-60*s*k,-16*s*k]; sp.head.level=true; sp.hips.r=[0,-10*s*k,0]; return sp; },{lookW:0.5,cam:cam}));
  acts.push(walkTo([[behind[0],behind[1]],[-0.45*s,-1.15]],1.3)); acts.push(turnTo(-s*PI/2));
  acts.push(show('peek',3.0,function(L,t){ var k=sstep(0.2,0.7,t)*(1-sstep(2.3,2.9,t)); var sp=PP.stand(); sp.neck.r=[18*k,0,0]; sp.head.r=[8*k,60*s*k,16*s*k]; sp.head.level=true; sp.hips.r=[0,10*s*k,0]; return sp; },{lookW:0.5,cam:cam}));
  st.pos=[-0.45*s,FLOOR,-1.15]; st.surf='floor'; return acts; };
/* the frame. inp: {down, point (where her finger is, near Mitzy), eye (the camera)} */
Life.prototype.update=function(dt,inp){ var t=(this.t+=dt), a=this.act;
  a.t+=dt; var P=a.step(this,dt);
  if(a.t<a.blend&&a.snap) P=this.rig.blend(a.snap,P,sstep(0,a.blend,a.t)); else P=this.rig.copy(P);
  if(narrow(this.surf)&&!a.ownFeet&&(a.kind!=='jump'||a.t<a.crouchT+a.wiggle||a.landed)) P=this.footPlace(P,a);
  if(a.done){ this.pose=P; var pend=this.pending; this.next(); if(pend&&!this.act.busy){ this.pending=null; this.command(pend[0],pend[1]); } }
  // idle
  if(a.rest){ this.idle+=dt; if(this.idle>this.idleAt){ this.idle=0; this.wonder(); } }
  // landing bump
  if(this.bump>0.01){ this.bump*=Math.exp(-dt*6); }
  // breathing
  var bw=a.name==='sleep'?2.2:1; this.rig.turn(P,'spine',[1.1*bw*Math.sin(t*(a.name==='sleep'?1.2:1.9)),0,0]);
  // a paw for Mom's finger
  var fingerNear=false; if(inp.down&&inp.point&&a.rest&&!narrow(this.surf)){ var hp0=this.rig.gp[this.rig.I.head]; fingerNear=Math.hypot(inp.point[0]-hp0[0],inp.point[1]-hp0[1],inp.point[2]-hp0[2])<1.3; }
  this.pawW=clamp(this.pawW+(fingerNear?dt*3:-dt*3),0,1);
  if(this.pawW>0.01&&inp.point){ var lp=this.toLocal(inp.point), key=lp[0]>=0?'FL':'FR', sh=this.rig.pos[this.rig.legs[key][0]];
    this.rig.update(P,{pos:[0,0,0],yaw:0}); var shp=this.rig.gp[this.rig.legs[key][0]], d=[lp[0]-shp[0],lp[1]-shp[1],lp[2]-shp[2]], dl=Math.hypot(d[0],d[1],d[2])||1, reach=Math.min(dl,0.40)*(0.82+0.18*Math.sin(t*PI*2*2.3));
    var tgt=[shp[0]+d[0]/dl*reach,Math.max(0.1,shp[1]+d[1]/dl*reach),shp[2]+d[2]/dl*reach], w0=this.rig.gp[this.rig.legs[key][2]], w=sstep(0,1,this.pawW);
    this.rig.reach(P,key,[lerp(w0[0],tgt[0],w),lerp(w0[1],tgt[1],w),lerp(w0[2],tgt[2],w)]); }
  // looking at Mom (the camera), or at her finger, or at what she is watching
  var lw=a.lookW, tgt=this.lookOverride||(this.crownFly&&this.crownPos?this.crownPos:null)||(inp.down&&inp.point?inp.point:inp.eye); if(this.lookOverride||this.crownFly) lw=Math.max(lw,0.9);
  if(lw>0.01&&tgt&&!this.tilt){ this.rig.update(P,this.placeArgs()); var hp=this.rig.gp[this.rig.I.head], hq=this.rig.gq[this.rig.I.head], R=this.rig.rot[this.rig.I.head];
    var fw=Q.rot(Q.mul(hq,Q.conj(R)),[0,-0.12,1]), d2=[tgt[0]-hp[0],tgt[1]-hp[1]-0.15,tgt[2]-hp[2]];
    var wy=Math.atan2(d2[0],d2[2])-Math.atan2(fw[0],fw[2]), wp=Math.atan2(d2[1],Math.hypot(d2[0],d2[2]))-Math.atan2(fw[1],Math.hypot(fw[0],fw[2]));
    wy=clamp(wrapA(wy),-1.3,1.3)*lw; wp=clamp(wp,-0.45,0.55)*lw;
    var k=Math.min(1,dt*(inp.down||this.crownFly?5:2.4)); this.lookYaw+=(wy-this.lookYaw)*k; this.lookPitch+=(wp-this.lookPitch)*k; }
  else { var k2=Math.min(1,dt*3); this.lookYaw*=1-k2; this.lookPitch*=1-k2; }
  if(Math.abs(this.lookYaw)+Math.abs(this.lookPitch)>0.002) this.turnHead(P,this.lookYaw,this.lookPitch);
  // ears: twitches, flicks, back when flying or puffed, forward for her finger
  if(t>this.twitchAt){ this.twitch={t0:t,ear:Math.random()<0.5?0:1}; this.twitchAt=t+rnd(4,11); }
  var e0=[0,0,0], e1=[0,0,0];
  if(this.twitch){ var u=t-this.twitch.t0, v=24*pulse(u,0,0.18); (this.twitch.ear?e1:e0)[2]+=this.twitch.ear?-v:v; if(u>0.3) this.twitch=null; }
  if(this.flick){ var u2=t-this.flick.t0, v2=40*(pulse(u2,0.02,0.2)+pulse(u2,0.4,0.58)); (this.flick.ear?e1:e0)[2]+=this.flick.ear?-v2:v2; (this.flick.ear?e1:e0)[0]-=14*pulse(u2,0.02,0.2); if(u2>0.7) this.flick=null; }
  var back=(a.kind==='jump'&&a.t>a.crouchT?0.8:0)+(a.kind==='run'?1:0)+(this.fluff-1)*2.5; if(back>0){ e0[0]-=30*Math.min(1,back); e1[0]-=30*Math.min(1,back); e0[2]+=18*Math.min(1,back); e1[2]-=18*Math.min(1,back); }
  if(a.name==='stretch'){ var fl=-30*sstep(0.6,1.2,a.t)*(1-sstep(2.8,3.4,a.t)); e0[0]+=fl; e1[0]+=fl; }
  if(a.name==='knead'||a.name==='sleep'){ e0[0]-=10; e1[0]-=10; }
  if(this.pawW>0){ e0[0]+=12*this.pawW; e1[0]+=12*this.pawW; }
  this.rig.turn(P,'earL',e0); this.rig.turn(P,'earR',e1);
  // tail
  var tw=a.tailW; if(t>this.flickAt){ this.tflick={t0:t}; this.flickAt=t+rnd(4,9); }
  var tf=this.tflick?env(t-this.tflick.t0,1.4,0.25,0.5):0; if(this.tflick&&t-this.tflick.t0>1.4) this.tflick=null;
  for(var j=0;j<8;j++){ var ph=t*(a.kind==='walk'?2.4:1.3)-j*0.55, amp=tw*(a.kind==='walk'?2.6:1.2)*(0.4+j*0.12)+tf*(j>4?(j-4)*9:0)*Math.sin(t*9-j*0.7);
    this.rig.turn(P,'tail'+(j+1),[0,0,amp*Math.sin(ph)]); }
  // eyes
  var bl=(t-this.blinkAt)/this.blinkLen, blink=bl>0&&bl<1?Math.sin(bl*PI):0; if(bl>=1){ this.blinkAt=t+rnd(2.5,7); this.blinkLen=Math.random()<0.25?0.9:0.2; }
  var lid=a.lid>=0?Math.max(a.lid*sstep(0,0.6,a.t),blink*(a.lid<1?1:0)):blink; if(a.name==='stretch') lid=Math.max(lid,sstep(0.7,1.1,a.t)*(1-sstep(2.7,3.2,a.t)));
  if(a.name==='puff') lid=0;
  this.lid=lid;
  if(t>this.wanderAt){ this.wander=[rnd(-0.06,0.06),rnd(-0.035,0.035)]; this.wanderAt=t+rnd(1.2,3.8); }
  var g=this.wander; if(inp.down||this.crownFly||this.lookOverride) g=[0,0]; var kk=Math.min(1,dt*9); this.gaze[0]+=(g[0]-this.gaze[0])*kk; this.gaze[1]+=(g[1]-this.gaze[1])*kk;
  // fur on end
  var fT=a.fluff!==undefined?a.fluff:1; this.fluff+=(fT-this.fluff)*Math.min(1,dt*(fT>this.fluff?14:2.2));
  // crown
  if(this.crooked&&a.name!=='straighten'){ var s=this.crooked; this.crown=[s*0.55,-s*0.032,-0.014]; } else if(!this.crooked&&a.name!=='crownslip'&&a.name!=='straighten') this.crown=[0,0,0];
  // paws, tail and body kept out of each other and out of the throne
  this.body.keepOut(P,{contact:a.contact,place:this.tilt?null:{pos:this.pos,yaw:this.yaw},freeTail:a.freeTail});
  this.pose=P; this.rig.update(P,this.placeArgs()); this.outputs(); };
/* on a rail or an arm her paws go on the narrow top, one in front of the other; on the curved rail her body follows the slope */
Life.prototype.footPlace=function(P,a){ var rig=this.rig, self=this, cy=Math.cos(this.yaw), sy=Math.sin(this.yaw);
  if(this.surf==='top'){ var e=0.01, slope=(railY(this.pos[0]+e)-railY(this.pos[0]-e))/(2*e), pitch=Math.atan(slope*sy)*180/PI; if(Math.abs(pitch)>0.5) rig.turn(P,'hips',[clamp(pitch,-30,30)*0.85,0,0]); }
  rig.update(P,{pos:[0,0,0],yaw:0});
  ['FL','FR','BL','BR'].forEach(function(key){ var w=rig.gp[rig.legs[key][2]].slice(); if(w[1]>0.11||w[1]<-0.04) return;
    var wx=self.pos[0]+w[0]*cy+w[2]*sy, g=supportY(self.surf,wx)-self.pos[1];
    rig.reach(P,key,[w[0]*0.28,Math.max(w[1],0.012)+g,w[2]]); });
  return P; };
Life.prototype.toLocal=function(p){ var d=[p[0]-this.pos[0],p[1]-this.pos[1],p[2]-this.pos[2]], c=Math.cos(this.yaw), s=Math.sin(this.yaw); return [d[0]*c-d[2]*s,d[1],d[0]*s+d[2]*c]; };
/* turn her head toward a direction: yaw and pitch in radians, shared between neck and head */
Life.prototype.turnHead=function(P,wy,wp){ var rig=this.rig, I=rig.I;
  rig.update(P,{pos:[0,0,0],yaw:0});
  var shares=[['neck',0.35],['head',0.65]];
  for(var s=0;s<2;s++){ var i=I[shares[s][0]], k=shares[s][1], p=rig.parent[i];
    var gq=rig.gq[i], gp=rig.gq[p], E=Q.mul(Q.axis([0,1,0],wy*k),Q.axis(Q.rot(Q.axis([0,1,0],wy*k),Q.rot(rig.gq[I.hips],[1,0,0])),-wp*k));
    P.q[i]=Q.mul(Q.conj(gp),Q.mul(E,gq)); rig.update(P,{pos:[0,0,0],yaw:0}); } };
function m2q(m){ var t=m[0]+m[5]+m[10], q; if(t>0){ var s=Math.sqrt(t+1)*2; q=[(m[6]-m[9])/s,(m[8]-m[2])/s,(m[1]-m[4])/s,0.25*s]; }
  else if(m[0]>m[5]&&m[0]>m[10]){ var s=Math.sqrt(1+m[0]-m[5]-m[10])*2; q=[0.25*s,(m[4]+m[1])/s,(m[8]+m[2])/s,(m[6]-m[9])/s]; }
  else if(m[5]>m[10]){ var s=Math.sqrt(1+m[5]-m[0]-m[10])*2; q=[(m[4]+m[1])/s,0.25*s,(m[9]+m[6])/s,(m[8]-m[2])/s]; }
  else { var s=Math.sqrt(1+m[10]-m[0]-m[5])*2; q=[(m[8]+m[2])/s,(m[9]+m[6])/s,0.25*s,(m[1]-m[4])/s]; }
  var l=Math.hypot(q[0],q[1],q[2],q[3]); return [q[0]/l,q[1]/l,q[2]/l,q[3]/l]; }
function xf(m,p){ return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]; }
function qt4(q,t){ var x=q[0],y=q[1],z=q[2],w=q[3]; return new Float32Array([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0, 2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0, 2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0, t[0],t[1],t[2],1]); }
Life.prototype.outputs=function(){ var rig=this.rig, I=rig.I;
  this.headM=rig.mat4('head'); var c=this.meta.crown, cr=this.crown;
  var cosr=Math.cos(cr[0]), sinr=Math.sin(cr[0]);
  var L=new Float32Array([cosr,sinr,0,0, -sinr,cosr,0,0, 0,0,1,0, c[0]+cr[1]-(cosr*c[0]-sinr*c[1]), c[1]+cr[2]-(sinr*c[0]+cosr*c[1]), 0,1]);
  var Ms=mul4(this.headM,L); this.crownM=Ms; this.crownPos=null;
  if(this.crownFly){ var f=this.crownFly, u=(this.t-f.t0)/f.T, ps=xf(Ms,c), qs=m2q(Ms);
    if(!f.init){ f.init=true; f.p0=ps; f.q0=qs; var ax=[this.headM[0],this.headM[1],this.headM[2]], al=Math.hypot(ax[0],ax[1],ax[2])||1; f.ax=[ax[0]/al,ax[1]/al,ax[2]/al]; }
    if(u>=1){ this.crownFly=null; this.bump=Math.max(this.bump,0.3); }
    else { var e=sstep(0,1,u), p=[lerp(f.p0[0],ps[0],e),lerp(f.p0[1],ps[1],e)+f.H*4*u*(1-u),lerp(f.p0[2],ps[2],e)];
      var q=Q.mul(Q.axis(f.ax,-2*PI*f.spins*sstep(0.04,0.92,u)),Q.nlerp(f.q0,qs,sstep(0.5,0.95,u))), rc=Q.rot(q,c);
      this.crownM=qt4(q,[p[0]-rc[0],p[1]-rc[1],p[2]-rc[2]]); this.crownPos=p; } }
  // her shadow: under the middle of her, on whatever she is standing on
  var a=rig.gp[I.pawL], b=rig.gp[I.footR], cx=(a[0]+b[0])/2, cz=(a[2]+b[2])/2, gy=this.groundAt(cx,cz), h=this.pos[1]-gy;
  this.blobA=gy===null?0:clamp(1-h/0.9,0,1)*(this.act.name==='sleep'?0.9:1);
  var cy=Math.cos(this.yaw), sy=Math.sin(this.yaw), sx=0.40, sz=0.62;
  this.blobM=new Float32Array([cy*sx,0,-sy*sx,0, 0,1,0,0, sy*sz,0,cy*sz,0, cx,(gy===null?0:gy)+0.004,cz,1]);
  var hp=rig.gp[I.hips], np=rig.gp[I.neck]; this.centre=[(hp[0]+np[0])/2,(hp[1]+np[1])/2,(hp[2]+np[2])/2];
  // where her paws are, so her whiskers can bend round them
  var B=this.body; ['pawL','pawR','footL','footR'].forEach(function(n,i){ var s=B.by[n][0], p=rig.carry(n,s.p); this.paws[i*4]=p[0]; this.paws[i*4+1]=p[1]; this.paws[i*4+2]=p[2]; this.paws[i*4+3]=s.r+0.06; },this); };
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
Life.FLOOR=FLOOR; Life.HOME=HOME; Life.TRICKS=TRICK_ORDER; Life.floorPath=floorPath; Life.railY=railY; Life.T=TRICKS; Life.zoomies=zoomies;
if(CJS) module.exports=Life; else root.Life=Life;
})(this);
