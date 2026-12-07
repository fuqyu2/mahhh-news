/* The camera and the spotlight follow Mitzy round the throne. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports, Fur=CJS?require('./fur.js'):root.Fur;
function lerp(a,b,t){ return a+(b-a)*t; }
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function Stage(){ this.focus=[0,0.60,0.05]; this.half=0; this.orbit=0; this.user=0; this.idle=9; this.lt=[0,0.25,0.05]; this.dist=4.4; this.el=0.15; }
/* dt, t: seconds; life: Mitzy; asp: width/height; drag: radians the person has turned the view this frame (or null) */
Stage.prototype.update=function(dt,t,life,asp,drag){ var c=life.centre||[0,0.5,0.1], s=life.surf, high=c[1]>1.0||life.pos[1]>0.8;
  var k=s==='seat'?0.42:s==='floor'?0.88:s==='top'?0.55:0.78, ft=[lerp(0,c[0],k),lerp(0.60,c[1]+0.12,k),lerp(0.05,c[2],k)];
  if(high||s==='top') ft[1]=Math.max(ft[1],s==='top'?1.40:1.15);
  var a=Math.min(1,dt*1.6); for(var i=0;i<3;i++) this.focus[i]+=(ft[i]-this.focus[i])*a;
  var r=Math.hypot(c[0],c[2]-0.1), need=Math.max(1.46,1.20/asp)+(s==='floor'?0.25+Math.max(0,r-0.8)*0.45:0)+(high||s==='top'?0.30:0);
  this.half=this.half?this.half+(need-this.half)*Math.min(1,dt*1.3):need;
  if(drag!==null&&drag!==undefined){ this.user+=drag; this.idle=0; } else { this.idle+=dt; if(this.idle>2.5) this.user*=1-Math.min(1,dt*0.9); }
  var her=Math.atan2(c[0],c[2]), follow=s==='floor'?clamp(her*0.8,-2.6,2.6):0;
  var want=follow+0.30*Math.sin(t*0.22)+this.user; this.orbit+=(want-this.orbit)*Math.min(1,dt*1.2);
  var o=this.orbit, F=this.focus, d=this.dist, el=this.el;
  this.eye=[F[0]+d*Math.sin(o)*Math.cos(el),F[1]+d*Math.sin(el),F[2]+d*Math.cos(o)*Math.cos(el)]; this.target=F.slice(); this.zoom=d/this.half;
  var lo=o*0.7, lamp=[5.0*Math.sin(lo)*0.55,5.4,2.6*Math.cos(lo)+0.0];
  var lw=s==='seat'?0.35:0.8, lt=[lerp(0,c[0],lw),lerp(0.2,c[1]-0.3,lw),lerp(0.05,c[2],lw)];
  for(var j=0;j<3;j++) this.lt[j]+=(lt[j]-this.lt[j])*Math.min(1,dt*1.8);
  Fur.aim(this.lt,lamp); };
/* the ray under a point on the screen (fractions of width and height), in the scene */
Stage.prototype.ray=function(M,fx,fy){ var c=M.cam, nx=fx*2-1, ny=1-fy*2, x=c.x, y=c.y, z=c.z;
  var d=[x[0]*nx*c.asp/c.f+y[0]*ny/c.f-z[0], x[1]*nx*c.asp/c.f+y[1]*ny/c.f-z[1], x[2]*nx*c.asp/c.f+y[2]*ny/c.f-z[2]], l=Math.hypot(d[0],d[1],d[2]);
  return {o:c.eye.slice(),d:[d[0]/l,d[1]/l,d[2]/l]}; };
if(CJS) module.exports=Stage; else root.Stage=Stage;
})(this);
