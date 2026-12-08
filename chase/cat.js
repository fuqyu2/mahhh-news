/* A cat that moves by rules instead of by canned moves.
   Her feet are planted by the code from how fast she is actually travelling, so they never slide; her spine, tail, ears
   and weight follow on springs. Nothing here switches from one pose to another: every change is a target that the
   body eases toward, so no part of her can jump from one frame to the next.
   Space: y up. A cat faces +z when its yaw is 0. The floor is at FLOOR. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var Rig=CJS?require('../fur/rig.js'):root.Rig, Poses=CJS?require('../fur/poses.js'):root.Poses;
var PP=Poses.P, PI=Math.PI, TAU=2*PI, FLOOR=-0.645, GRAV=15;
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function lerp(a,b,t){ return a+(b-a)*t; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function wrapA(a){ while(a>PI) a-=TAU; while(a<-PI) a+=TAU; return a; }
function frac(x){ return x-Math.floor(x); }
/* ease a value toward a target with no sudden start and no overshoot (a critically damped spring); o[key] is the value, o[key+'V'] its speed */
function ease(o,key,target,rate,dt){ var y=o[key]-target, v=o[key+'V']||0, e=Math.exp(-rate*dt), a=v+rate*y; o[key]=target+(y+a*dt)*e; o[key+'V']=(v-a*rate*dt)*e; }

function Cat(rig,o){ o=o||{}; this.rig=rig; this.name=o.name||'cat'; this.pos=[o.x||0,FLOOR,o.z||0]; this.ground=FLOOR; this.yaw=o.yaw||0; this.radius=0.30;
  this.v=0; this.vg=0; this.vS=0; this.gS=0; this.mvS=0; this.D=0.4; this.vy=0; this.air=false; this.leap=null; this.ph=o.phase||0; this.yawRate=0; this.accelS=0;
  this.airW=0; this.airVy=0; this.airPitch=0; this.sitW=o.sit?1:0; this.hOff=0; this.hVel=0; this.lean=0; this.bend=0; this.tailSide=0; this.tailVel=0; this.tailAvoid=0; this.tailAv=0; this.tailLift=0; this.tailLf=0; this.lookYaw=0; this.lookPitch=0; this.earBack=0;
  this.boost=0; this.fluff=1; this.daze=0; this.t=Math.random()*10; this.lid=0; this.blinkAt=this.t+2+Math.random()*3; this.rows=new Float32Array(rig.n*12); this.headM=null; this.headP=[0,0,0]; this.P=null; }
/* one step of time. w: {to:[x,z] where she wants to be (or null), speed, sit: sit down when still, look:[x,y,z], face: a yaw to turn to when still}
   world: {collide(x,z,r,height,cat) -> [x,z]} */
Cat.prototype.step=function(dt,w,world){ w=w||{}; this.t+=dt; this.dt=dt; var px=this.pos[0], pz=this.pos[2], tv=0, yawT=null;
  if(this.daze>0){ this.daze-=dt; w={sit:true,look:w.look}; }
  if(this.leap){ var L=this.leap; L.t+=dt; var u=Math.min(1,L.t/L.T), tt=u*L.T;
    this.pos=[lerp(L.from[0],L.to[0],u),L.from[1]+L.vy*tt-0.5*GRAV*tt*tt,lerp(L.from[2],L.to[2],u)]; this.vy=L.vy-GRAV*tt; this.v=L.v;
    if(u>=1){ this.pos=L.to.slice(); this.ground=L.to[1]; this.air=false; this.hVel-=Math.min(2.4,-this.vy*0.34); this.vy=0; this.leap=null; this.v=L.keep||0; } }
  else {
    if(w.to){ var dx=w.to[0]-px, dz=w.to[1]-pz, d=Math.hypot(dx,dz); if(d>0.10){ yawT=Math.atan2(dx,dz); var e0=wrapA(yawT-this.yaw);
        tv=(w.speed||2)*(w.through?1:Math.min(1,d/0.55+0.12))*(0.22+0.78*Math.max(0,Math.cos(e0))); } }
    if(yawT===null&&w.face!==undefined&&!this.air&&Math.abs(wrapA(w.face-this.yaw))>0.02) yawT=w.face;
    var rate=0; if(yawT!==null){ var err=wrapA(yawT-this.yaw), mx=this.air?1.2:lerp(7.5,4.4,sstep(0.5,3,this.v)); rate=clamp(err*8,-mx,mx); }
    this.yawRate+=(rate-this.yawRate)*Math.min(1,dt*10); this.yaw=wrapA(this.yaw+this.yawRate*dt);
    if(!this.air){ var dv=clamp(tv-this.v,-11*dt,7.5*dt); this.accelS+=(dv/dt-this.accelS)*Math.min(1,dt*7); this.v+=dv; } else this.accelS*=1-Math.min(1,dt*5);
    var nx=px+Math.sin(this.yaw)*this.v*dt, nz=pz+Math.cos(this.yaw)*this.v*dt, c=world?world.collide(nx,nz,this.radius,this.pos[1]-this.ground,this):[nx,nz];
    this.pos[0]=c[0]; this.pos[2]=c[1];
    if(this.air){ this.vy-=GRAV*dt; this.pos[1]+=this.vy*dt; if(this.pos[1]<=this.ground&&this.vy<0){ this.pos[1]=this.ground; this.air=false; this.hVel-=Math.min(2.4,-this.vy*0.34); this.vy=0; } } }
  // how fast her feet have to go: what she really covered, or enough to step round when she turns on the spot
  var moved=Math.hypot(this.pos[0]-px,this.pos[2]-pz), vEff=Math.max(moved/dt,Math.abs(this.yawRate)*0.20);
  this.vg+=(vEff-this.vg)*Math.min(1,dt*12); ease(this,'vS',this.vg,10,dt); this.D=0.40+0.30*Math.max(0,this.vS);
  if(!this.air) this.ph=frac(this.ph+Math.max(moved,Math.abs(this.yawRate)*0.20*dt)/this.D);
  ease(this,'gS',sstep(0.9,1.6,this.vS),6,dt); ease(this,'mvS',sstep(0.03,0.35,this.vS),10,dt); this.gS=clamp(this.gS,0,1); this.mvS=clamp(this.mvS,0,1);
  // everything that follows, on springs and eases
  var sitT=(w.sit&&!this.air&&this.v<0.05&&!w.to)?1:0;
  if(this.air){ ease(this,'airVy',this.vy,26,dt); ease(this,'airPitch',clamp(Math.atan2(this.vy,Math.max(1.4,this.v))*180/PI*0.55,-30,30),20,dt); } else ease(this,'airVy',3,7*(1-this.airW),dt);            // how she holds herself in the air follows her rise and fall; it keeps its last shape while she lands
  ease(this,'airW',this.air?1:0,this.air?15:12,dt); this.airW=clamp(this.airW,0,1); ease(this,'sitW',sitT,sitT?5.5:10,dt); this.sitW=clamp(this.sitW,0,1);
  this.hVel+=(-230*this.hOff-19*this.hVel)*dt; this.hOff=clamp(this.hOff+this.hVel*dt,-0.2,0.08);
  ease(this,'lean',clamp(-this.yawRate*this.v*2.3,-17,17),9,dt); ease(this,'bend',clamp(this.yawRate*5.5,-15,15),9,dt);
  this.tailVel+=(46*(-this.yawRate*0.9-this.tailSide)-7.5*this.tailVel)*dt; this.tailSide+=this.tailVel*dt;
  var ly=0, lp=0; if(w.look){ var lx=w.look[0]-this.pos[0], lz=w.look[2]-this.pos[2]; var lm=this.lookMax||75; ly=clamp(wrapA(Math.atan2(lx,lz)-this.yaw)*180/PI,-lm,lm); lp=clamp(Math.atan2(w.look[1]-(this.pos[1]+0.75),Math.hypot(lx,lz))*180/PI,-25,30); }
  ease(this,'tailAv',this.tailAvoid,6,dt); ease(this,'tailLf',this.tailLift,5,dt); ease(this,'lookYaw',ly,7,dt); ease(this,'lookPitch',lp,7,dt); ease(this,'earBack',this.air?0.8:sstep(1.6,3,this.v),9,dt);
  if(this.boost>0) this.boost-=dt; ease(this,'fluff',this.boost>0?1.3:1,this.boost>0?11:3,dt);
  var bl=(this.t-this.blinkAt)/0.2; this.lid=bl>0&&bl<1?Math.sin(bl*PI):0; if(bl>=1) this.blinkAt=this.t+2.5+Math.random()*4; };
/* a hop: straight up from where she is, carrying her speed (a pounce when she is running) */
Cat.prototype.jump=function(vy,minSpeed){ if(this.air||this.leap||this.daze>0) return false; this.air=true; this.vy=vy||4.3; this.v=Math.max(this.v,minSpeed||0); return true; };
/* a leap to an exact spot, which may be higher or lower than where she stands */
Cat.prototype.leapTo=function(to,T,keep){ if(this.air||this.leap) return false; var from=this.pos.slice(), d=Math.hypot(to[0]-from[0],to[2]-from[2]);
  this.yaw=Math.atan2(to[0]-from[0],to[2]-from[2]); this.yawRate=0; this.air=true; this.leap={from:from,to:to.slice(),T:T,t:0,vy:(to[1]-from[1]+0.5*GRAV*T*T)/T,v:d/T,keep:keep||0}; this.vy=this.leap.vy; return true; };
/* her pose for this moment. One description (body angles, where each paw is) built from her gait on the ground and her shape in the air,
   mixed as numbers before the bones are worked out, so there is nothing to switch between */
var AIR={ rise:{F:[0.10,0.30,0.62],B:[0.14,0.18,-0.80],spine:8,fp:25,bp:-45}, apex:{F:[0.10,0.22,0.42],B:[0.14,0.20,-0.50],spine:-10,fp:-10,bp:-10}, fall:{F:[0.10,0.02,0.52],B:[0.14,0.10,-0.38],spine:4,fp:-25,bp:15} };
Cat.prototype.pose=function(){ var rig=this.rig, g=this.gS, mv=this.mvS, gm=g*mv, ph=this.ph, t=this.t, aw=this.airW, gw=1-aw;
  var duty=lerp(0.65,0.36,g), D=this.D, lift=lerp(0.045,0.125,g)*mv, half=duty*D/2;
  var off={BL:0,FL:lerp(0.25,0.5,g),BR:lerp(0.5,0.12,g),FR:lerp(0.75,0.62,g)};          // a walk becomes a gallop as she speeds up
  var vy=this.airVy, wr=sstep(0.5,3.5,vy), wf=sstep(-0.5,-3.5,vy), wa=1-wr-wf;
  function mix3(k){ return AIR.rise[k]*wr+AIR.apex[k]*wa+AIR.fall[k]*wf; }
  var reach=1+0.45*sstep(3.2,4.4,this.vS)+0.5*sstep(4.4,5.8,this.vS)+0.6*sstep(5.8,8.8,this.vS);                                                 // a long run (faster than anything in the castle) opens the stride so the paws don't slide
  function foot(key,x,zc,amax){ var u=frac(ph-off[key]), a=Math.min(amax*reach,half)*mv, z, y=0, pt=0, F=key[0]==='F', A=F?'F':'B', sx=x>0?1:-1;
    if(u<duty) z=zc+a*(1-2*u/duty);                                                      // on the ground: the paw goes back exactly as fast as she goes forward
    else { var q=(u-duty)/(1-duty); z=zc-a*Math.cos(PI*q); y=lift*Math.sin(PI*q); pt=-38*Math.sin(PI*q)*mv; }   // off the ground: it swings forward
    var ax=(AIR.rise[A][0]*wr+AIR.apex[A][0]*wa+AIR.fall[A][0]*wf)*sx, ay=AIR.rise[A][1]*wr+AIR.apex[A][1]*wa+AIR.fall[A][1]*wf, az=AIR.rise[A][2]*wr+AIR.apex[A][2]*wa+AIR.fall[A][2]*wf;
    return {ik:[x*gw+ax*aw,(0.012+y)*gw+ay*aw,z*gw+az*aw],hint:F?[0,0.25,-1]:[0,0.4,1],foot:[pt*gw+mix3(F?'fp':'bp')*aw,0,0]}; }
  var drop=0.02+(0.03+0.06*g)*mv, bob=gm*0.04*Math.sin(TAU*(ph-0.30))+(1-g)*mv*0.008*Math.sin(TAU*2*ph);
  var pitch=gm*6*Math.sin(TAU*(ph-0.08))+clamp(this.accelS,-9,6)*0.7, spineP=gm*(-3+11*Math.cos(TAU*(ph-0.42))), eb=this.earBack, still=1-mv;
  var airPitch=this.airPitch, run=1-(1-gm)*(1-aw);
  var spec={hips:{p:[0,(-drop+bob)*gw+0.02*aw+this.hOff,0],r:[pitch*gw+airPitch*aw,0,this.lean]},spine:{r:[spineP*gw+mix3('spine')*aw+1.1*still*gw*Math.sin(t*1.9),this.bend,0]},
    neck:{r:[(-9*gm-0.5*spineP)*gw-(6+0.4*airPitch)*aw,this.lookYaw*0.3,0]},head:{r:[this.lookPitch-3*gm*gw,this.lookYaw,0],level:true},earL:{r:[-30*eb,0,18*eb]},earR:{r:[-30*eb,0,-18*eb]},
    legs:{FL:foot('FL',0.105,0.33,0.20),FR:foot('FR',-0.105,0.33,0.20),BL:foot('BL',0.15,-0.46,0.24),BR:foot('BR',-0.15,-0.46,0.24)},tail:[]};
  var up=[-8,-4,0,4,6,8,12,16], out=[50,12,2,0,-2,-2,0,2];                               // tail up when she stands, streaming behind when she runs or flies
  for(var k=0;k<8;k++) spec.tail.push([lerp(up[k],out[k],run*(1-this.tailLf))-this.tailLf*(k<3?16:2)+gm*gw*4*Math.sin(TAU*(ph-0.09*k)),this.tailSide*(0.6+0.25*k)+this.tailAv*(0.35+0.2*k)+(1.4+0.45*k)*Math.sin(t*1.3-k*0.55)*(0.35+0.65*still)]);
  var P=rig.solve(spec);
  if(this.sitW>0.002) P=rig.blend(P,rig.solve(PP.sit({turn:this.lookYaw,chin:this.lookPitch*0.6})),sstep(0,1,this.sitW));
  this.P=P; return P; };
/* bones for drawing, and where her head is */
Cat.prototype.place=function(){ var rig=this.rig, P=this.pose(); rig.update(P,{pos:this.pos,yaw:this.yaw}); this.rows.set(rig.rows); this.headM=rig.mat4('head'); this.headP=rig.gp[rig.I.head].slice(); this.headC=rig.carry('head',[0,0.78,0.70]); this.tailPts=['tail3','tail5','tail7','tail8'].map(function(n){ return rig.gp[rig.I[n]].slice(); }); };
Cat.FLOOR=FLOOR; Cat.GRAV=GRAV;
if(CJS) module.exports=Cat; else root.Cat=Cat;
})(this);
