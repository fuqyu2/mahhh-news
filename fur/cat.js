/* Stand-in seated cat in Mitzy's coat, built from round forms. Only here to carry the fur until the real model exists. */
(function(root){
function sm(a,b,x){ var t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); }
function blob(p,c,r){ var x=(p[0]-c[0])/r[0],y=(p[1]-c[1])/r[1],z=(p[2]-c[2])/r[2]; return 1-sm(0.8,1.2,Math.sqrt(x*x+y*y+z*z)); }
var DARK=[0.12,0.105,0.10], WHITE=[1,1,1], UVW=4.65;   // UVW: world units per unit of uv, the same mapping scale as the demo's models
function whiteAt(p){
  var w=blob(p,[0,0.955,0.33],[0.135,0.10,0.14]);                 // muzzle and chin
  w=Math.max(w,blob(p,[0,0.60,0.30],[0.20,0.36,0.22]));            // bib
  w=Math.max(w,blob(p,[0.095,0.06,0.37],[0.13,0.12,0.15]));        // paws
  w=Math.max(w,blob(p,[-0.095,0.06,0.37],[0.13,0.12,0.15]));
  return w; }
function Mesh(){ this.pos=[]; this.nor=[]; this.col=[]; this.uv=[]; this.len=[]; this.idx=[]; this.part=0; }
Mesh.prototype.vert=function(p,n,col,len,uv){ this.pos.push(p[0],p[1],p[2]); this.nor.push(n[0],n[1],n[2]); this.col.push(col[0],col[1],col[2]); this.len.push(len); if(uv) this.uv.push(uv[0],uv[1]); };
function coat(p){ var w=whiteAt(p); return [DARK[0]+(WHITE[0]-DARK[0])*w,DARK[1]+(WHITE[1]-DARK[1])*w,DARK[2]+(WHITE[2]-DARK[2])*w]; }
Mesh.prototype.grid=function(start,U,V){ for(var j=0;j<V;j++) for(var i=0;i<U;i++){ var a=start+j*(U+1)+i,b=a+1,c=a+U+1,d=c+1; this.idx.push(a,c,b,b,c,d); } };
/* o: {c,r,tiltZ,taper,len(p,n0),col(n0),U,V} */
Mesh.prototype.ellipsoid=function(o){ var U=o.U||40,V=o.V||26,start=this.pos.length/3, uo=(this.part++)*0.37, eq=Math.PI*(o.r[0]+o.r[2])/UVW, mer=Math.PI*o.r[1]/UVW, cz=Math.cos(o.tiltZ||0), sz=Math.sin(o.tiltZ||0);
  for(var j=0;j<=V;j++){ var ph=Math.PI*j/V; for(var i=0;i<=U;i++){ var th=2*Math.PI*i/U;
    var n0=[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)];
    var k=o.taper?1-o.taper*(n0[1]*0.5+0.5):1;
    var l=[n0[0]*o.r[0]*k,n0[1]*o.r[1],n0[2]*o.r[2]*k], m=[n0[0]/o.r[0],n0[1]/o.r[1],n0[2]/o.r[2]];
    var p=[o.c[0]+l[0]*cz-l[1]*sz,o.c[1]+l[0]*sz+l[1]*cz,o.c[2]+l[2]], n=[m[0]*cz-m[1]*sz,m[0]*sz+m[1]*cz,m[2]];
    var q=Math.hypot(n[0],n[1],n[2]); n=[n[0]/q,n[1]/q,n[2]/q];
    var len=typeof o.len==='function'?o.len(p,n0):o.len;
    this.vert(p,n,o.col?o.col(n0):coat(p),len,[uo+eq*i/U,uo*0.61+mer*j/V]); } }
  this.grid(start,U,V); };
Mesh.prototype.tube=function(pts,rad,len,span){ var S=44,A=18,start=this.pos.length/3, uo=(this.part++)*0.37;
  function cr(t){ var n=pts.length-1,f=t*n,i=Math.min(n-1,Math.floor(f)),u=f-i, p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n,i+2)],o=[];
    for(var k=0;k<3;k++) o[k]=0.5*((2*p1[k])+(-p0[k]+p2[k])*u+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*u*u+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*u*u*u); return o; }
  for(var s=0;s<=S;s++){ var t=s/S,c=cr(t),a=cr(Math.max(0,t-0.01)),b=cr(Math.min(1,t+0.01));
    var d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],dl=Math.hypot(d[0],d[1],d[2]); d=[d[0]/dl,d[1]/dl,d[2]/dl];
    var side=[d[2],0,-d[0]],sl=Math.hypot(side[0],side[2]); side=[side[0]/sl,0,side[2]/sl];
    var up=[side[1]*d[2]-side[2]*d[1],side[2]*d[0]-side[0]*d[2],side[0]*d[1]-side[1]*d[0]];
    var R=rad(t)*Math.sqrt(Math.min(1,t*14+0.02))*Math.sqrt(Math.min(1,(1-t)*9+0.02));
    for(var i=0;i<=A;i++){ var an=2*Math.PI*i/A,cx=Math.cos(an),sy=Math.sin(an), n=[side[0]*cx+up[0]*sy,side[1]*cx+up[1]*sy,side[2]*cx+up[2]*sy];
      if(s===0){ n=[n[0]*0.5-d[0],n[1]*0.5-d[1],n[2]*0.5-d[2]]; } if(s===S){ n=[n[0]*0.5+d[0],n[1]*0.5+d[1],n[2]*0.5+d[2]]; }
      var q=Math.hypot(n[0],n[1],n[2]); var p=[c[0]+(side[0]*cx+up[0]*sy)*R,c[1]+(side[1]*cx+up[1]*sy)*R,c[2]+(side[2]*cx+up[2]*sy)*R];
      this.vert(p,[n[0]/q,n[1]/q,n[2]/q],coat(p),len,[uo+2*Math.PI*0.07*i/A/UVW,uo*0.61+span*t/UVW]); } }
  this.grid(start,A,S); };

function buildCat(){ var m=new Mesh();
  m.ellipsoid({c:[0,0.31,-0.05],r:[0.40,0.33,0.42],len:function(p){ return p[1]<0.06?0.25:1; },U:48,V:30});           // haunches
  m.ellipsoid({c:[0,0.63,0.05],r:[0.265,0.35,0.26],len:1,U:44,V:28});                                                   // chest and ruff
  var face=[0,1.03,0.36];
  m.ellipsoid({c:[0,1.04,0.12],r:[0.25,0.22,0.23],U:48,V:32,len:function(p){ var d=Math.hypot(p[0]-face[0],(p[1]-face[1])*1.2,p[2]-face[2]); return 0.2+0.8*sm(0.10,0.32,d); }}); // head
  [1,-1].forEach(function(s){
    m.ellipsoid({c:[0.155*s,1.25,0.08],r:[0.095,0.15,0.05],tiltZ:-0.32*s,taper:0.82,len:0.3,U:22,V:16});                 // ears
    m.ellipsoid({c:[0.095*s,0.30,0.27],r:[0.075,0.27,0.085],len:0.5,U:22,V:18});                                          // front legs
    m.ellipsoid({c:[0.095*s,0.06,0.37],r:[0.085,0.065,0.115],len:0.3,U:22,V:14}); });                                    // paws
  m.tube([[-0.12,0.13,-0.44],[0.30,0.12,-0.40],[0.54,0.12,-0.08],[0.47,0.11,0.30],[0.22,0.10,0.50],[-0.02,0.10,0.53]],function(t){ return 0.085-0.03*t; },1,1.9); // tail, wrapped round to the front
  return m; }
function buildPlain(){ var m=new Mesh();
  m.ellipsoid({c:[0,-0.07,0.02],r:[0.74,0.10,0.70],len:0,U:48,V:16,col:function(n0){ var t=n0[1]*0.5+0.5; return [0.42*(0.55+0.45*t),0.06,0.06]; }}); // cushion
  [1,-1].forEach(function(s){ m.ellipsoid({c:[0.098*s,1.074,0.325],r:[0.043,0.039,0.043],len:0,U:40,V:28,col:function(n0){
    var fx=n0[0]+0.12*s; if(n0[2]>0.5){ if(Math.abs(fx)<0.2&&Math.abs(n0[1])<0.5) return [0.01,0.01,0.01]; return [0.56,0.60,0.26]; } return [0.03,0.025,0.02]; }}); });
  m.ellipsoid({c:[0,0.995,0.375],r:[0.028,0.02,0.02],len:0,U:16,V:10,col:function(){ return [0.07,0.045,0.045]; }});                                   // nose
  return m; }

var Cat={build:function(){ return {fur:buildCat(),plain:buildPlain()}; }};
if(typeof module!=='undefined'&&module.exports) module.exports=Cat; else root.Cat=Cat;
})(this);
