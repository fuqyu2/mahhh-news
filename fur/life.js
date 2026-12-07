/* What Mitzy does. Bones: 0 body, 1 head, 2 and 3 ears, 4..8 tail from base to tip.
   Idle: she breathes, blinks, glances about, twitches an ear or the tip of her tail, and looks toward whoever is touching the screen.
   A tap on her plays one little thing; a tap while her crown is crooked straightens it. */
(function(root){
var NB=9, CROWN=[0.006,1.222,0.105];
function I(){ return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]); }
function mul(a,b){ var o=new Float32Array(16); for(var c=0;c<4;c++) for(var r=0;r<4;r++){ var s=0; for(var k=0;k<4;k++) s+=a[k*4+r]*b[c*4+k]; o[c*4+r]=s; } return o; }
function T(x,y,z){ var m=I(); m[12]=x; m[13]=y; m[14]=z; return m; }
function S(x,y,z){ var m=I(); m[0]=x; m[5]=y; m[10]=z; return m; }
function R(ax,an){ var l=Math.hypot(ax[0],ax[1],ax[2]), x=ax[0]/l, y=ax[1]/l, z=ax[2]/l, c=Math.cos(an), s=Math.sin(an), t=1-c;
  return new Float32Array([t*x*x+c,t*x*y+s*z,t*x*z-s*y,0, t*x*y-s*z,t*y*y+c,t*y*z+s*x,0, t*x*z+s*y,t*y*z-s*x,t*z*z+c,0, 0,0,0,1]); }
function about(p,m){ return mul(T(p[0],p[1],p[2]),mul(m,T(-p[0],-p[1],-p[2]))); }
function sstep(a,b,x){ var t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); }
function env(u,d,a,b){ return sstep(0,a,u)*(1-sstep(d-b,d,u)); }
function pulse(u,a,b){ return u>a&&u<b?Math.sin(Math.PI*(u-a)/(b-a)):0; }
function clamp(x,a,b){ return Math.min(b,Math.max(a,x)); }
function backOut(x){ x=clamp(x,0,1); var c=1.9; return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2); }
var ORDER=['tilt','swish','slowblink','hop','crownslip','purr','earflick','turn'];
var DUR={hop:1.4,tilt:2.6,slowblink:2.4,swish:3.0,crownslip:1.4,straighten:1.7,purr:3.8,earflick:1.0,turn:6.4};
function shuffle(list,avoid){ var a=list.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } if(a[0]===avoid){ a.push(a.shift()); } return a; }

function Life(meta){ this.meta=meta; var tl=meta.tail; this.tail=[];
  for(var k=0;k<5;k++){ var a=tl[k], b=tl[k+1], t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]]; this.tail.push({p:a,lift:[-t[2],0,t[0]]}); }
  this.ears=meta.ears; this.rootP=meta.rig.root; this.headP=meta.rig.head;
  this.act=null; this.flickA=null; this.queue=ORDER.slice(); this.crooked=0; this.lid=0; this.gaze=[0,0]; this.fluff=1;
  this.blinkAt=2.5; this.blinkLen=0.2; this.wander=[0,0]; this.wanderAt=0; this.lookYaw=0; this.lookPitch=0;
  this.lift=0; this.liftV=0; this.twitchAt=5; this.tailAt=7; this.twitch=null; this.tailTw=null; this.t=0;
  this.bones=I(); this.head=I(); this.crownM=I(); }
Life.prototype.start=function(name,t){ this.act={name:name,t0:t,side:Math.random()<0.5?-1:1}; if(name==='hop') this.liftV=1.65; };
Life.prototype.flick=function(t){ this.flickA={t0:t,ear:Math.random()<0.5?0:1}; };
/* x,y: tap position as fractions of the screen; M: the frame's matrices from Fur.draw */
Life.prototype.tap=function(x,y,M){ var t=this.t;
  if(!this.hit(x,y,M)){ this.flick(t); return false; }
  if(this.act){ this.flick(t); return true; }
  if(this.crooked){ this.start('straighten',t); return true; }
  var n=this.queue.shift(); if(!this.queue.length) this.queue=shuffle(ORDER,n);
  this.start(n,t); return true; };
Life.prototype.project=function(p,B,M){ var q=[0,0,0]; for(var r=0;r<3;r++) q[r]=B[r]*p[0]+B[4+r]*p[1]+B[8+r]*p[2]+B[12+r];
  var m=M.model, w=[m[0]*q[0]+m[3]*q[1]+m[6]*q[2], m[1]*q[0]+m[4]*q[1]+m[7]*q[2], m[2]*q[0]+m[5]*q[1]+m[8]*q[2]], V=M.VP, c=[0,0,0,0];
  for(var r=0;r<4;r++) c[r]=V[r]*w[0]+V[4+r]*w[1]+V[8+r]*w[2]+V[12+r]; return [c[0]/c[3]*0.5+0.5,0.5-c[1]/c[3]*0.5,c[3]]; };
Life.prototype.hit=function(x,y,M){ if(!M) return false; var asp=M.width/M.height, self=this, B0=this.bones.subarray(0,16), H=this.head;
  var probes=[[[0,1.03,0.15],0.24,H],[[0.006,1.29,0.10],0.12,H],[[0,0.62,0.12],0.27,B0],[[0,0.32,-0.02],0.36,B0],[[0.40,0.12,0.12],0.16,B0],[[0.12,0.10,0.42],0.13,B0]];
  return probes.some(function(pr){ var s=self.project(pr[0],pr[2],M), r=pr[1]*M.f/s[2]*0.5, dx=(x-s[0])*asp, dy=y-s[1]; return dx*dx+dy*dy<r*r; }); };
/* inp: {down, x, y (fractions of the screen), camYaw} */
Life.prototype.update=function(t,dt,inp){ this.t=t; var self=this;
  var P={yaw:0,sx:0,sy:0,sz:0,bx:1,by:1,hy:0,hp:0,hr:0,eb:[0,0],et:[0,0],sw:[0,0,0,0,0],tl:[0,0,0,0,0],cr:this.crooked*0.55,cx:-this.crooked*0.032,cy:this.crooked?-0.014:0};
  var lid=0, fluff=1, look=1;
  var br=Math.sin(t*1.8); P.by=1+0.006*br; P.bx=1+0.004*Math.sin(t*1.8+0.6);
  P.hy+=0.07*Math.sin(t*0.31)+0.03*Math.sin(t*0.77); P.hp+=0.025*Math.sin(t*0.43);
  // blinks
  var b=(t-this.blinkAt)/this.blinkLen; var blink=b>0&&b<1?Math.sin(b*Math.PI):0; if(b>=1){ this.blinkAt=t+2.5+Math.random()*4.5; this.blinkLen=Math.random()<0.25?0.9:0.2; }
  // an ear twitch, the tip of the tail
  if(t>this.twitchAt){ this.twitch={t0:t,ear:Math.random()<0.5?0:1}; this.twitchAt=t+4+Math.random()*7; }
  if(this.twitch){ var u=t-this.twitch.t0; P.et[this.twitch.ear]+=0.30*pulse(u,0,0.18); if(u>0.3) this.twitch=null; }
  if(t>this.tailAt){ this.tailTw={t0:t}; this.tailAt=t+5+Math.random()*8; }
  if(this.tailTw){ var u=t-this.tailTw.t0; var e=env(u,1.6,0.3,0.5); P.sw[3]+=0.10*Math.sin(u*7)*e; P.sw[4]+=0.16*Math.sin(u*7-0.8)*e; P.tl[4]+=0.12*e; if(u>1.6) this.tailTw=null; }
  if(this.flickA){ var u=t-this.flickA.t0, i=this.flickA.ear; P.et[i]+=0.5*(pulse(u,0.02,0.2)+pulse(u,0.4,0.58)); P.eb[i]-=0.2*pulse(u,0.02,0.2); if(u>0.7) this.flickA=null; }
  // the action
  var A=this.act;
  if(A){ var u=t-A.t0, d=DUR[A.name], s=A.side;
    if(A.name==='tilt'){ var e=env(u,d,0.45,0.7); P.hr+=0.38*s*e; P.hy+=0.12*s*e; P.hp-=0.04*e; P.eb[0]-=0.15*e; P.eb[1]-=0.15*e; }
    if(A.name==='slowblink'){ lid=u<0.8?sstep(0,0.8,u):u<1.4?1:1-sstep(1.4,2.2,u); P.hp+=0.08*env(u,d,0.6,0.8); look=0.5; }
    if(A.name==='swish'){ var e=env(u,d,0.4,0.8); for(var k=0;k<5;k++){ P.sw[k]+=0.075*(0.3+0.7*k/4)*Math.sin(2*Math.PI*0.9*u-0.9*k)*e; P.tl[k]+=[0.0,0.02,0.07,0.10,0.10][k]*e; } }
    if(A.name==='hop'){ P.eb[0]-=0.2*env(u,d,0.1,0.5); P.eb[1]-=0.2*env(u,d,0.1,0.5); }
    if(A.name==='crownslip'){ var q=backOut(u/0.55); P.cr=s*0.55*q; P.cx=-s*0.032*q; P.cy=-0.014*q; P.hr-=s*0.10*env(u,d,0.25,0.6); if(u>=d-0.02) this.crooked=s; }
    if(A.name==='straighten'){ var c=this.crooked||s, q=1-sstep(0.15,0.9,u); P.cr=c*0.55*q; P.cx=-c*0.032*q; P.cy=-0.014*q; P.hy+=0.17*Math.sin(2*Math.PI*3.2*u)*env(u,d,0.1,0.5); if(u>=d-0.02) this.crooked=0; }
    if(A.name==='purr'){ var e=env(u,d,0.5,0.8); lid=Math.max(lid,0.55*e); fluff=1+0.12*e; P.sx+=0.0016*Math.sin(t*88)*e; P.sz+=0.0016*Math.cos(t*73)*e; P.hp-=0.06*e; P.eb[0]-=0.10*e; P.eb[1]-=0.10*e; }
    if(A.name==='earflick'){ var i=s>0?0:1; P.et[i]+=0.55*(pulse(u,0.05,0.25)+pulse(u,0.45,0.65)); P.eb[i]-=0.25*pulse(u,0.05,0.25); P.et[1-i]+=0.2*pulse(u,0.5,0.7); }
    if(A.name==='turn'){ P.yaw=Math.PI*(sstep(0,1.7,u)+sstep(4.4,6.1,u))*s; var lk=sstep(1.3,1.9,u)*(1-sstep(3.9,4.5,u)); P.hy+=1.1*s*lk; P.hp-=0.05*lk; look=1-sstep(0,0.6,u)*(1-sstep(5.6,6.3,u)); }
    if(u>=d){ if(A.name==='crownslip') this.crooked=s; if(A.name==='straighten') this.crooked=0; this.act=null; } }
  // looking toward the person: always a little, more while she touches the screen
  var wy=-0.45*inp.camYaw, wp=0; if(inp.down){ wy=-inp.camYaw+(inp.x-0.5)*1.0; wp=(inp.y-0.38)*0.6; }
  wy=clamp(wy,-0.6,0.6)*look; wp=clamp(wp,-0.25,0.25)*look; var k=Math.min(1,dt*3); this.lookYaw+=(wy-this.lookYaw)*k; this.lookPitch+=(wp-this.lookPitch)*k;
  P.hy+=this.lookYaw; P.hp+=this.lookPitch;
  // hop
  this.liftV-=5.5*dt; this.lift+=this.liftV*dt; if(this.lift<0){ this.lift=0; this.liftV=this.liftV<-0.5?-this.liftV*0.28:0; }
  // eyes
  if(t>this.wanderAt){ this.wander=[(Math.random()-0.5)*0.12,(Math.random()-0.5)*0.07]; this.wanderAt=t+1.2+Math.random()*2.6; }
  var g=this.wander; if(inp.down) g=[clamp((inp.x-0.5)*0.35,-0.10,0.10),clamp((0.36-inp.y)*0.3,-0.08,0.10)];
  var kk=Math.min(1,dt*9); this.gaze[0]+=(g[0]-this.gaze[0])*kk; this.gaze[1]+=(g[1]-this.gaze[1])*kk;
  this.lid=Math.max(blink,lid); this.fluff=fluff; this.pose=P; this.build(); };
Life.prototype.build=function(){ var P=this.pose, self=this, out=new Float32Array(16*NB);
  var root=mul(T(P.sx,this.lift+P.sy,P.sz),about(this.rootP,mul(R([0,1,0],P.yaw),S(P.bx,P.by,P.bx))));
  var head=mul(root,about(this.headP,mul(R([0,1,0],P.hy),mul(R([1,0,0],P.hp),R([0,0,1],P.hr)))));
  var list=[root,head];
  this.ears.forEach(function(e,i){ list.push(mul(head,about(e.b,mul(R(e.w,P.eb[i]),R(e.f,P.et[i]*(i===0?1:-1)))))); });
  var prev=root; this.tail.forEach(function(tb,k){ prev=mul(prev,about(tb.p,mul(R([0,1,0],P.sw[k]),R(tb.lift,P.tl[k])))); list.push(prev); });
  list.forEach(function(m,i){ out.set(m,i*16); });
  this.bones=out; this.head=head; this.crownM=mul(head,about(CROWN,mul(T(P.cx,P.cy,0),R([0,0,1],P.cr)))); };
Life.ACTIONS=ORDER; Life.DUR=DUR;
if(typeof module!=='undefined'&&module.exports) module.exports=Life; else root.Life=Life;
})(this);
