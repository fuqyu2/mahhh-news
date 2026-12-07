/* The camera and the spotlight follow Mitzy round the throne. The camera keeps all of her in the frame,
   pushes in for her close moments, pulls back for her big jumps, and holds the front for peekaboo. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports, Fur=CJS?require('./fur.js'):root.Fur;
function lerp(a,b,t){ return a+(b-a)*t; }
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function Stage(){ this.focus=[0,0.60,0.30]; this.half=0; this.orbit=0; this.user=0; this.idle=9; this.lt=[0,0.25,0.25]; this.dist=4.4; this.el=0.15; }
/* dt, t: seconds; life: Mitzy; asp: width/height; drag: radians the person has turned the view this frame (or null) */
Stage.prototype.update=function(dt,t,life,asp,drag){ var c=life.centre||[0,0.5,0.3], s=life.surf, act=life.act||{}, cam=act.cam||{}, high=c[1]>1.0||life.pos[1]>0.8;
  var rig=life.rig, I=rig.I, head=rig.gp[I.head];
  // where to look: between the throne and her, more her the further she roams
  var k=s==='seat'?0.42:s==='floor'?0.88:s==='top'?0.6:0.78, ft=[lerp(0,c[0],k),lerp(0.60,c[1]+0.12,k),lerp(0.25,c[2],k)];
  if(high||s==='top') ft[1]=Math.max(ft[1],s==='top'?1.40:1.15);
  var close=cam.close||0; if(close){ ft=[lerp(c[0],head[0],0.55),lerp(c[1],head[1],0.55)+0.05,lerp(c[2],head[2],0.55)]; }
  // how much to show
  var r=Math.hypot(c[0],c[2]-0.1), need=Math.max(1.46,1.20/asp)+(s==='floor'?0.25+Math.max(0,r-0.8)*0.45:0)+(high||s==='top'?0.30:0);
  if(close) need=Math.max(0.62,0.70/asp)/0.66*close; if(cam.wide) need*=cam.wide;
  // the camera's own axes, for keeping her in the frame
  if(drag!==null&&drag!==undefined){ this.user+=drag; this.idle=0; } else { this.idle+=dt; if(this.idle>2.5) this.user*=1-Math.min(1,dt*0.9); }
  var her=Math.atan2(c[0],c[2]), follow=s==='floor'&&!cam.front?clamp(her*0.8,-2.6,2.6):0;
  var want=follow+(cam.front?0:0.30*Math.sin(t*0.22))+this.user; this.orbit+=(want-this.orbit)*Math.min(1,dt*1.2);
  var o=this.orbit, el=this.el, right=[Math.cos(o),0,-Math.sin(o)], back=[Math.sin(o)*Math.cos(el),Math.sin(el),Math.cos(o)*Math.cos(el)];
  var up=[back[1]*right[2]-back[2]*right[1],back[2]*right[0]-back[0]*right[2],back[0]*right[1]-back[1]*right[0]];
  var tail=rig.gp[I.tail8], crown=[head[0],head[1]+0.32,head[2]], pts=[crown,tail,rig.gp[I.pawL],rig.gp[I.pawR],rig.gp[I.footL],rig.gp[I.footR],rig.gp[I.hips],head];
  // move the aim toward her if she would sit too near an edge, then open up enough to hold all of her
  var lo=[1e9,1e9], hi=[-1e9,-1e9]; pts.forEach(function(p){ var v=[p[0]-ft[0],p[1]-ft[1],p[2]-ft[2]], x=v[0]*right[0]+v[1]*right[1]+v[2]*right[2], y=v[0]*up[0]+v[1]*up[1]+v[2]*up[2];
    lo[0]=Math.min(lo[0],x); hi[0]=Math.max(hi[0],x); lo[1]=Math.min(lo[1],y); hi[1]=Math.max(hi[1],y); });
  var mx=(lo[0]+hi[0])/2, my=(lo[1]+hi[1])/2, hw=(hi[0]-lo[0])/2+0.14, hh=(hi[1]-lo[1])/2+0.14;
  var shx=close?mx:clamp(mx,-0.6,0.6)*0.6, shy=close?my:clamp(my,-0.6,0.6)*0.6;
  for(var i=0;i<3;i++) ft[i]+=right[i]*shx+up[i]*shy;
  var fitH=Math.max(hh+Math.abs(my-shy),(hw+Math.abs(mx-shx))/asp)/0.86; need=Math.max(need,fitH);
  // follow quickly when she is leaving the frame, gently otherwise
  var fast=act.kind==='jump'||act.kind==='run'||act.kind==='skid', a=Math.min(1,dt*(fast?3.2:1.6)); for(var j=0;j<3;j++) this.focus[j]+=(ft[j]-this.focus[j])*a;
  var zr=need>this.half?(fast?4.5:2.2):(close?1.0:1.2); this.half=this.half?this.half+(need-this.half)*Math.min(1,dt*zr):need;
  var F=this.focus, d=this.dist;
  this.eye=[F[0]+d*back[0],F[1]+d*back[1],F[2]+d*back[2]]; this.target=F.slice(); this.zoom=d/this.half;
  var lo2=o*0.7, lamp=[5.0*Math.sin(lo2)*0.55,5.4,2.6*Math.cos(lo2)+0.0];
  var lw=s==='seat'?0.35:0.8, lt=[lerp(0,c[0],lw),lerp(0.2,c[1]-0.3,lw),lerp(0.25,c[2],lw)];
  for(var j2=0;j2<3;j2++) this.lt[j2]+=(lt[j2]-this.lt[j2])*Math.min(1,dt*(fast?3:1.8));
  Fur.aim(this.lt,lamp); };
/* the ray under a point on the screen (fractions of width and height), in the scene */
Stage.prototype.ray=function(M,fx,fy){ var c=M.cam, nx=fx*2-1, ny=1-fy*2, x=c.x, y=c.y, z=c.z;
  var d=[x[0]*nx*c.asp/c.f+y[0]*ny/c.f-z[0], x[1]*nx*c.asp/c.f+y[1]*ny/c.f-z[1], x[2]*nx*c.asp/c.f+y[2]*ny/c.f-z[2]], l=Math.hypot(d[0],d[1],d[2]);
  return {o:c.eye.slice(),d:[d[0]/l,d[1]/l,d[2]/l]}; };
if(CJS) module.exports=Stage; else root.Stage=Stage;
})(this);
