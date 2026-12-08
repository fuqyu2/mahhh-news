/* The throne and the crown, built from simple turned and rounded forms. Materials: 0 velvet, 0..1 glossy, 2 gold, 3 gem, -1 soft shadow. */
(function(root){
var GOLD=[1.0,0.79,0.35], GOLD2=[0.88,0.63,0.24], RED=[0.40,0.030,0.050], WOOD=[0.30,0.19,0.07], GEM=[0.75,0.03,0.06];
function nrm(a){ var l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }
function vert(o,p,n,c,m){ o.pos.push(p[0],p[1],p[2]); o.nor.push(n[0],n[1],n[2]); o.col.push(c[0],c[1],c[2]); o.gl.push(m); return o.pos.length/3-1; }
function grid(o,st,U,V){ for(var j=0;j<V;j++) for(var i=0;i<U;i++){ var a=st+j*(U+1)+i,b=a+1,c=a+U+1,d=c+1; o.idx.push(a,b,c,b,d,c); } }
function samples(h,r,n){ var s=[-h,-h+0.35*r,-h+r]; for(var i=1;i<n;i++) s.push(-(h-r)+2*(h-r)*i/n); s.push(h-r,h-0.35*r,h); return s; }
/* rounded box: centre c, half sizes h, edge radius r; colour may be a function of position */
function rbox(o,c,h,r,col,m,sub){ sub=sub||[1,1,1]; var S=[samples(h[0],r,sub[0]),samples(h[1],r,sub[1]),samples(h[2],r,sub[2])];
  for(var ax=0;ax<3;ax++) for(var sg=-1;sg<=1;sg+=2){ var u=(ax+1)%3, v=(ax+2)%3, st=o.pos.length/3, A=S[u], B=S[v];
    for(var j=0;j<B.length;j++) for(var i=0;i<A.length;i++){ var p=[0,0,0]; p[ax]=sg*h[ax]; p[u]=A[i]; p[v]=B[j];
      var q=[0,0,0], d=[0,0,0]; for(var k=0;k<3;k++){ q[k]=Math.max(-(h[k]-r),Math.min(h[k]-r,p[k])); d[k]=p[k]-q[k]; }
      var n=nrm(d), w=[c[0]+q[0]+n[0]*r,c[1]+q[1]+n[1]*r,c[2]+q[2]+n[2]*r]; vert(o,w,n,typeof col==='function'?col(w):col,m); }
    grid(o,st,A.length-1,B.length-1); } }
/* turned piece about a vertical axis: profile is [[y,r],...] */
function lathe(o,c,prof,col,m,seg){ seg=seg||20; var st=o.pos.length/3, n=prof.length;
  for(var j=0;j<n;j++){ var a=prof[Math.max(0,j-1)], b=prof[Math.min(n-1,j+1)], dy=b[0]-a[0], dr=b[1]-a[1], l=Math.hypot(dy,dr)||1, nr=-dy/l, ny=dr/l; if(prof[0][0]<prof[n-1][0]){ nr=dy/l; ny=-dr/l; }
    for(var i=0;i<=seg;i++){ var t=2*Math.PI*i/seg, cs=Math.cos(t), sn=Math.sin(t); vert(o,[c[0]+cs*prof[j][1],c[1]+prof[j][0],c[2]+sn*prof[j][1]],nrm([cs*nr,ny,sn*nr]),col,m); } }
  grid(o,st,seg,n-1); }
function ball(o,c,r,col,m,U,V){ U=U||18; V=V||12; var st=o.pos.length/3; for(var j=0;j<=V;j++){ var ph=Math.PI*j/V; for(var i=0;i<=U;i++){ var th=2*Math.PI*i/U, n=[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)];
      vert(o,[c[0]+n[0]*r[0],c[1]+n[1]*r[1],c[2]+n[2]*r[2]],nrm([n[0]/r[0],n[1]/r[1],n[2]/r[2]]),col,m); } } grid(o,st,U,V); }
/* tube along a path lying in a plane of constant z, with an oval section (ry in the plane, rz across it) */
function tubeXY(o,pts,ry,rz,col,m,seg){ seg=seg||12; var st=o.pos.length/3, n=pts.length;
  for(var j=0;j<n;j++){ var a=pts[Math.max(0,j-1)], b=pts[Math.min(n-1,j+1)], t=nrm([b[0]-a[0],b[1]-a[1],0]), s=[-t[1],t[0],0];
    for(var i=0;i<=seg;i++){ var an=2*Math.PI*i/seg, cs=Math.cos(an), sn=Math.sin(an); vert(o,[pts[j][0]+s[0]*cs*ry,pts[j][1]+s[1]*cs*ry,pts[j][2]+sn*rz],nrm([s[0]*cs/ry,s[1]*cs/ry,sn/rz]),col,m); } }
  grid(o,st,seg,n-1); }
var W=0.80, ZB=-0.60, FLOOR=-0.645;
function archY(x){ return 1.30+0.36*Math.sqrt(Math.max(0,1-(x/W)*(x/W))); }
function throne(o){
  // seat: a velvet cushion on a gold rail; the velvet darkens where she sits
  rbox(o,[0,-0.065,0.09],[0.84,0.065,0.71],0.055,function(p){ var d=Math.hypot(p[0]/0.62,(p[2]-0.02)/0.60), s=p[1]>-0.03?0.42+0.58*Math.min(1,Math.max(0,(d-0.45)/0.6)):1; return [RED[0]*s,RED[1]*s,RED[2]*s]; },0,[14,1,12]);
  rbox(o,[0,-0.185,0.09],[0.87,0.055,0.74],0.022,GOLD,2,[2,1,2]);
  // legs
  var leg=[[-0.235,0.078],[-0.29,0.078],[-0.305,0.052],[-0.33,0.07],[-0.365,0.092],[-0.41,0.075],[-0.47,0.052],[-0.545,0.04],[-0.575,0.045],[-0.595,0.066],[-0.625,0.06],[-0.645,0.03]];
  [[W,ZB+0.02],[-W,ZB+0.02],[W,0.74],[-W,0.74]].forEach(function(q){ lathe(o,[q[0],0,q[1]],leg,GOLD,2,18); });
  // back: two posts with ball finials, an arched rail, velvet inside, a plain panel behind
  [1,-1].forEach(function(s){ rbox(o,[W*s,0.60,ZB],[0.052,0.74,0.052],0.016,GOLD,2);
    lathe(o,[W*s,0,ZB],[[1.335,0.06],[1.36,0.065],[1.375,0.04],[1.40,0.032],[1.42,0.05]],GOLD,2,16); ball(o,[W*s,1.49,ZB],[0.088,0.088,0.088],GOLD,2,22,14);
    // arms: rail, front post, rounded front
    rbox(o,[W*s,0.44,0.05],[0.056,0.046,0.66],0.03,GOLD,2,[1,1,3]);
    lathe(o,[W*s,0,0.66],[[-0.13,0.06],[-0.07,0.06],[-0.05,0.04],[0.02,0.058],[0.10,0.07],[0.20,0.05],[0.30,0.04],[0.36,0.05],[0.40,0.06]],GOLD,2,16);
    ball(o,[W*s,0.455,0.72],[0.072,0.078,0.085],GOLD,2,18,12); });
  var arch=[]; for(var i=0;i<=40;i++){ var th=Math.PI*(1-i/40); arch.push([W*Math.cos(th),1.30+0.36*Math.sin(th),ZB]); } tubeXY(o,arch,0.052,0.058,GOLD,2,12);
  var inner=[]; for(var i=0;i<=40;i++){ var th=Math.PI*(1-i/40); inner.push([(W-0.085)*Math.cos(th),1.30+0.29*Math.sin(th),ZB+0.03]); } tubeXY(o,inner,0.014,0.02,GOLD2,2,8);
  var U=26,V=22, st=o.pos.length/3, x0=W-0.045;
  for(var j=0;j<=V;j++) for(var i=0;i<=U;i++){ var u=i/U, v=j/V, x=-x0+2*x0*u, top=archY(x)-0.03, y=-0.03+(top+0.03)*v, puff=0.045*Math.pow(Math.sin(Math.PI*u),0.6)*Math.pow(Math.sin(Math.PI*Math.min(1,v*1.05)),0.6);
    var sh=0.55+0.45*Math.min(1,Math.max(0,(Math.hypot(x/0.5,(y-0.55)/0.75)-0.5)/0.7)); vert(o,[x,y,ZB+0.03+puff],nrm([-(u-0.5)*0.5,-(v-0.5)*0.25,1]),[RED[0]*sh,RED[1]*sh,RED[2]*sh],0); }
  grid(o,st,U,V); st=o.pos.length/3;
  for(var j=0;j<=V;j++) for(var i=0;i<=U;i++){ var u=i/U, v=j/V, x=-x0+2*x0*u, top=archY(x)-0.03, y=-0.03+(top+0.03)*v; vert(o,[x,y,ZB-0.035],[0,0,-1],WOOD,0.25); }
  grid(o,st,U,V); }
var FLOORC=[0.40,0.35,0.31];
function floor(o){ var st=o.pos.length/3, R=[0,0.25,0.55,0.9,1.3,1.75,2.3,3.0,3.9,5.2,7.0,9.5], seg=72;
  for(var j=0;j<R.length;j++) for(var i=0;i<=seg;i++){ var t=2*Math.PI*i/seg; vert(o,[Math.cos(t)*R[j],FLOOR,-0.04+Math.sin(t)*R[j]],[0,1,0],FLOORC,4); }
  grid(o,st,seg,R.length-1); }
function shadow(o){ var st=o.pos.length/3, R=[0,0.55,0.95,1.35], A=[0.72,0.62,0.25,0], seg=48;
  for(var j=0;j<R.length;j++) for(var i=0;i<=seg;i++){ var t=2*Math.PI*i/seg; vert(o,[Math.cos(t)*R[j]*1.0,FLOOR+0.003,-0.42+Math.sin(t)*R[j]*1.15],[0,1,0],[A[j],0,0],-1); } grid(o,st,seg,R.length-1); }
/* crown: one piece of gold. A band with five points (one facing forward), a lip along the top edge, two rims,
   a ball on each point and a gem under it. Built upright at the origin, then tipped and set in the fur between her ears. */
var CROWN=[0.006,1.222,0.105];
function crown(o){ var st0=o.pos.length/3, P=5, seg=100, rows=8, r0=0.098, base=0.040, amp=0.075, th=0.0055;
  function point(t){ var u=(t-Math.PI/2)*P/(2*Math.PI), d=Math.abs(u-Math.round(u)); return 1-2*d; }
  function hgt(t){ return base+amp*Math.pow(point(t),1.6); }
  function rad(h){ return r0+0.16*h; }
  [1,-1].forEach(function(side){ var st=o.pos.length/3;
    for(var j=0;j<=rows;j++) for(var i=0;i<=seg;i++){ var t=2*Math.PI*i/seg, h=hgt(t)*j/rows, r=rad(h)-(side<0?th:0); vert(o,[Math.cos(t)*r,h,Math.sin(t)*r],nrm([Math.cos(t)*side,-0.16*side,Math.sin(t)*side]),side>0?GOLD:GOLD2,2); }
    grid(o,st,seg,rows); });
  var st=o.pos.length/3, K=6;                                          // the lip joins the outer and inner faces along the top edge
  for(var i=0;i<=seg;i++){ var t=2*Math.PI*i/seg, h=hgt(t), r=rad(h)-th/2; for(var k=0;k<=K;k++){ var a=Math.PI*k/K, cr=Math.cos(a), sr=Math.sin(a);
      vert(o,[Math.cos(t)*(r+cr*th/2),h+sr*th/2,Math.sin(t)*(r+cr*th/2)],nrm([Math.cos(t)*cr,sr,Math.sin(t)*cr]),GOLD,2); } }
  grid(o,st,K,seg);
  [[0.0,0.0068,rad(0)-th/2],[0.040,0.0052,rad(0.040)]].forEach(function(b){ var st=o.pos.length/3, tb=10; for(var j=0;j<=seg;j++){ var t=2*Math.PI*j/seg; for(var i=0;i<=tb;i++){ var a=2*Math.PI*i/tb, rr=b[2]+Math.cos(a)*b[1];
      vert(o,[Math.cos(t)*rr,b[0]+Math.sin(a)*b[1],Math.sin(t)*rr],nrm([Math.cos(t)*Math.cos(a),Math.sin(a),Math.sin(t)*Math.cos(a)]),GOLD,2); } } grid(o,st,tb,seg); });
  for(var k=0;k<P;k++){ var t=Math.PI/2+2*Math.PI*k/P, top=base+amp, r=rad(top)-th/2;
    ball(o,[Math.cos(t)*r,top+0.009,Math.sin(t)*r],[0.0135,0.0135,0.0135],GOLD,2,14,10);
    var gr=rad(0.020)+0.0015; ball(o,[Math.cos(t)*gr,0.020,Math.sin(t)*gr],k===0?[0.018,0.016,0.011]:[0.0125,0.0125,0.0075],GEM,3,14,10);
    var tm=t+Math.PI/P, sr=rad(0.020)+0.001; ball(o,[Math.cos(tm)*sr,0.020,Math.sin(tm)*sr],[0.0075,0.0075,0.005],GOLD,2,10,8); }
  var n=o.pos.length/3, rx=-0.16, rz=0.07;
  for(var i=st0;i<n;i++){ ['pos','nor'].forEach(function(key){ var a=o[key], x=a[i*3], y=a[i*3+1], z=a[i*3+2], c, s, t1;
      c=Math.cos(rx); s=Math.sin(rx); t1=y*c-z*s; z=y*s+z*c; y=t1; c=Math.cos(rz); s=Math.sin(rz); t1=x*c-y*s; y=x*s+y*c; x=t1;
      a[i*3]=x; a[i*3+1]=y; a[i*3+2]=z; }); o.pos[i*3]+=CROWN[0]; o.pos[i*3+1]+=CROWN[1]; o.pos[i*3+2]+=CROWN[2]; } }
var Throne={throne:throne,floor:floor,shadow:shadow,crown:crown,FLOOR:FLOOR,CROWN:CROWN};
if(typeof module!=='undefined'&&module.exports) module.exports=Throne; else root.Throne=Throne;
})(this);
