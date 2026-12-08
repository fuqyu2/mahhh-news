/* Mitzy: reads her sculpted mesh, and draws what is not fur: the floor, the throne, her crown, eyes, nose, whiskers and her shadow.
   Everything is lit by the one spotlight (Fur.LIGHT). Crown, eyes, nose and whiskers ride on her bones. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var Fur=CJS?require('./fur.js'):root.Fur, Throne=CJS?require('./throne.js'):root.Throne, Room=CJS?require('./room.js'):root.Room;
var NB=Fur.NB;
function parse(buf,meta){ var nv=meta.nv, st=meta.stride, f=new Float32Array(buf,0,nv*st), idx=new Uint16Array(buf,nv*st*4,meta.nt*3);
  var m={pos:new Float32Array(nv*3),nor:new Float32Array(nv*3),dir:new Float32Array(nv*3),uv4:new Float32Array(nv*4),bone:new Float32Array(nv*4),wt:new Float32Array(nv*4),idx:idx};
  for(var i=0;i<nv;i++){ var o=i*st; m.pos.set(f.subarray(o,o+3),i*3); m.nor.set(f.subarray(o+3,o+6),i*3); m.dir.set(f.subarray(o+6,o+9),i*3);
    m.uv4[i*4]=f[o+9]; m.uv4[i*4+1]=f[o+10]; m.uv4[i*4+2]=f[o+11]; m.bone.set(f.subarray(o+12,o+16),i*4); m.wt.set(f.subarray(o+16,o+20),i*4); }
  return m; }
var LIGHTS='uniform vec3 uEye, uSpot, uSpotDir, uLightC; uniform vec2 uCone;';
var PVS=['attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute float aGloss;','uniform mat4 uVP, uBone; uniform mat3 uModel;','varying vec3 vP, vN, vCol; varying float vGloss;',
'void main(){ vec3 p=(uBone*vec4(aPos,1.)).xyz; vP=p; vN=(uBone*vec4(aNor,0.)).xyz; vCol=aCol; vGloss=aGloss; gl_Position=uVP*vec4(uModel*p,1.); }'].join('\n');
var PFS=['precision highp float;',LIGHTS,'uniform float uAlpha, uPink; varying vec3 vP, vN, vCol; varying float vGloss;',
'void main(){',
'  if(vGloss<-0.5){ gl_FragColor=vec4(0.,0.,0.,vCol.r*uAlpha); return; }',
'  vec3 N=normalize(vN), V=normalize(uEye-vP); if(dot(N,V)<0.) N=-N;',
'  vec3 L=normalize(uSpot-vP); float cone=smoothstep(uCone.x,uCone.y,dot(-L,uSpotDir));',
'  vec3 lc=uLightC*1.25*cone, amb=vec3(0.018,0.019,0.026);',
'  float ndl=max(dot(N,L),0.), nv=max(dot(N,V),0.); vec3 R=reflect(-V,N); float rl=max(dot(R,L),0.); vec3 col;',
'  if(vGloss>3.5){ col=vCol*lc*ndl*0.9+lc*pow(rl,24.)*0.06; }',
'  else if(vGloss>2.5){ col=vCol*(amb*4.+lc*(0.30+0.70*ndl))+lc*pow(rl,90.)*2.4+vCol*lc*pow(1.-nv,2.)*0.7; }',
'  else if(vGloss>1.5){ float fl=smoothstep(0.05,-0.7,R.y)*0.30;',
'    col=vCol*(amb*3.+lc*(0.42*ndl+0.75*pow(rl,4.)+fl+0.12))+mix(vCol,vec3(1.),0.45)*lc*pow(rl,140.)*1.8; }',
'  else { float g=vGloss, sheen=pow(1.-nv,2.0)*(1.-g); vec3 vc=mix(vCol,vCol*vec3(16.,9.,9.),uPink);',                  // uPink: a pink nose, for a cat with a white muzzle
'    col=vc*(amb+lc*(0.06+0.62*ndl))+vc*lc*sheen*(0.4+0.8*ndl)*1.1+lc*pow(max(dot(N,normalize(L+V)),0.),80.)*g; }',
'  gl_FragColor=vec4(col,1.); }'].join('\n');
var EVS=['attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aLoc;','uniform mat4 uVP, uBone; uniform mat3 uModel, uView;','varying vec3 vNor, vLoc;',
'void main(){ gl_Position=uVP*vec4(uModel*(uBone*vec4(aPos,1.)).xyz,1.); vNor=uView*(uModel*(uBone*vec4(aNor,0.)).xyz); vLoc=aLoc; }'].join('\n');
var EFS=['precision highp float; uniform float uLid, uSide, uLit; uniform vec2 uGaze; varying vec3 vNor, vLoc;',
'float hash(float x){ return fract(sin(x*127.1)*43758.5453); }',
'void main(){',
'  vec3 l=normalize(vLoc); vec2 q=l.xy; q.x*=uSide;',
'  float ca=cos(0.07), sa=sin(0.07); vec2 a=vec2(q.x*ca+q.y*sa,-q.x*sa+q.y*ca);',
'  float xx=clamp(a.x/0.78,-1.,1.), arch=1.-xx*xx, open=1.-uLid;',
'  float up=(0.62*pow(arch,0.62)+0.03*a.x)*open-0.06*uLid, lo=-(0.58*pow(arch,0.66)-0.03*a.x)*mix(1.,0.,uLid*uLid);',
'  float inside=smoothstep(0.,0.035,up-a.y)*smoothstep(0.,0.035,a.y-lo);',
'  vec2 g=(q-uGaze)/1.16; float r=length(g), ang=atan(g.y,g.x);',
'  float fib=0.5+0.5*sin(ang*46.+sin(ang*9.)*2.+r*14.); float fib2=hash(floor(ang*30.));',
'  vec3 inner=vec3(0.74,0.66,0.30), mid=vec3(0.66,0.61,0.27), outer=vec3(0.45,0.45,0.21);',
'  vec3 iris=mix(inner,mid,smoothstep(0.24,0.42,r)); iris=mix(iris,outer,smoothstep(0.44,0.70,r)); iris*=0.90+0.13*fib*(0.6+0.4*fib2);',
'  iris=mix(iris,vec3(0.05,0.045,0.02),smoothstep(0.70,0.78,r));',
'  float pup=1.-smoothstep(0.88,1.08,length(g/vec2(0.215,0.36)));',
'  iris=mix(iris,vec3(0.022,0.016,0.012),pup);',
'  iris*=mix(0.42,1.,smoothstep(0.0,0.30,up-a.y));',
'  vec3 N=normalize(vNor); float wrap=0.72+0.28*clamp(dot(N,normalize(vec3(-0.4,0.7,0.6))),0.,1.);',
'  vec3 col=iris*wrap*mix(0.35,1.,uLit);',
'  vec3 H=normalize(normalize(vec3(-0.5,0.75,0.6))+vec3(0.,0.,1.)); float sp=pow(max(dot(N,H),0.),260.)*1.6+pow(max(dot(N,H),0.),40.)*0.10;',
'  vec3 H2=normalize(normalize(vec3(0.55,0.15,0.7))+vec3(0.,0.,1.)); sp+=pow(max(dot(N,H2),0.),500.)*0.5;',
'  col+=sp*inside*mix(0.25,1.,uLit);',
'  vec3 lid=vec3(0.060,0.055,0.054)*(0.8+0.3*clamp(N.y,0.,1.)); lid=mix(lid,mix(vec3(0.012),lid,smoothstep(0.0,0.05,max(a.y-up,lo-a.y))),1.-smoothstep(0.70,0.80,abs(a.x)));',
'  lid+=vec3(0.05,0.045,0.043)*uLid*arch*(1.-smoothstep(0.0,0.035,abs(a.y+0.045)));',
'  gl_FragColor=vec4(mix(lid*mix(0.4,1.,uLit),col,inside),1.);',
'}'].join('\n');
var WVS=['attribute vec3 aPos; attribute vec3 aTan; attribute vec2 aSide; attribute vec4 aCol; attribute float aBone;',
'uniform mat4 uVP; uniform vec4 uB['+(NB*3)+']; uniform mat3 uModel; uniform vec2 uPx; uniform float uW; uniform vec4 uPaw[4]; varying float vS, vT; varying vec3 vCol;',
'void main(){ int i=int(aBone+0.5)*3; vec4 r0=uB[i], r1=uB[i+1], r2=uB[i+2]; vec4 P4=vec4(aPos,1.);',
'  vec3 p=vec3(dot(r0,P4),dot(r1,P4),dot(r2,P4)), tg=vec3(dot(r0.xyz,aTan),dot(r1.xyz,aTan),dot(r2.xyz,aTan));',
'  for(int k=0;k<4;k++){ vec3 d=p-uPaw[k].xyz; float l=length(d); if(l<uPaw[k].w&&l>1e-4) p+=d/l*(uPaw[k].w-l)*smoothstep(0.,0.25,aSide.y); }',
'  vec4 c=uVP*vec4(uModel*p,1.); vec4 c2=uVP*vec4(uModel*(p+tg*0.01),1.);',
'  vec2 d=normalize((c2.xy/c2.w-c.xy/c.w)*vec2(uPx.y/uPx.x,1.)+1e-6); vec2 nrm=vec2(-d.y,d.x);',
'  float wdt=aCol.a*mix(1.,0.35,aSide.y*aSide.y); c.xy+=nrm*aSide.x*(uW*wdt+1.)*uPx*c.w; gl_Position=c; vS=aSide.x*(uW*wdt+1.); vT=aSide.y; vCol=aCol.rgb; }'].join('\n');
var WFS=['precision highp float; uniform float uW, uLit; varying float vS, vT; varying vec3 vCol;',
'void main(){ float hw=abs(vS); float core=uW*mix(1.,0.35,vT*vT)*0.5;',
'  float a=(1.-smoothstep(core,core+1.,hw))*(1.-smoothstep(0.78,1.,vT))*smoothstep(0.,0.03,vT)*mix(0.3,1.,uLit);',
'  gl_FragColor=vec4(vCol*a*0.95,a*0.95); }'].join('\n');

function sphere(o,U,V,fn){ var st=o.pos.length/3; for(var j=0;j<=V;j++){ var ph=Math.PI*j/V; for(var i=0;i<=U;i++){ var th=2*Math.PI*i/U; fn([Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)]); } }
  for(var j=0;j<V;j++) for(var i=0;i<U;i++){ var a=st+j*(U+1)+i,b=a+1,c=a+U+1,d=c+1; o.idx.push(a,b,c,b,d,c); } }
function nrm(a){ var l=Math.hypot(a[0],a[1],a[2]); return [a[0]/l,a[1]/l,a[2]/l]; }
function crs(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
var I4=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);

var NOPAW=new Float32Array(16);
function Extras(gl,meta){ this.gl=gl; this.meta=meta; this.lid=0; this.gaze=[0,0]; this.lineWidth=1.2; this.lit=1;
  this.headM=I4; this.crownM=I4; this.blobM=null; this.blobA=0;
  this.pp=Fur.program(gl,PVS,PFS,['aPos','aNor','aCol','aGloss']); this.ep=Fur.program(gl,EVS,EFS,['aPos','aNor','aLoc']); this.wp=Fur.program(gl,WVS,WFS,['aPos','aTan','aSide','aCol','aBone']);
  var o={pos:[],nor:[],col:[],gl:[],idx:[]}, R={};
  Throne.floor(o); Throne.throne(o); R.still=o.idx.length; Throne.shadow(o); R.shadow=o.idx.length;
  var c0=o.pos.length/3; Throne.crown(o); var dc=[meta.crown[0]-Throne.CROWN[0],meta.crown[1]-Throne.CROWN[1],meta.crown[2]-Throne.CROWN[2]];
  for(var i=c0;i<o.pos.length/3;i++){ o.pos[i*3]+=dc[0]; o.pos[i*3+1]+=dc[1]; o.pos[i*3+2]+=dc[2]; } R.crown=o.idx.length;
  var N=meta.nose; sphere(o,28,18,function(n){ var t=n[1]*0.5+0.5, k=0.42+0.58*Math.pow(t,0.7), r=[0.031*k,0.021,0.017]; var y=n[1]*r[1]*(n[1]>0?0.75:1.15);
    o.pos.push(N[0]+n[0]*r[0],N[1]+y,N[2]+n[2]*r[2]+0.004*t); var m=nrm([n[0]/r[0],n[1]/r[1],n[2]/r[2]]); o.nor.push(m[0],m[1],m[2]);
    var nost=Math.abs(Math.abs(n[0])-0.55)<0.2&&n[1]<0.05&&n[1]>-0.6&&n[2]>0.3?0.25:1; o.col.push(0.032*nost,0.026*nost,0.026*nost); o.gl.push(0.38*nost); });
  R.nose=o.idx.length;
  // her own shadow: a soft disc, placed under her each frame
  var st=o.pos.length/3, RR=[0,0.45,0.75,1.0], AA=[0.62,0.50,0.20,0], seg=40;
  for(var j=0;j<RR.length;j++) for(var i=0;i<=seg;i++){ var t=2*Math.PI*i/seg; o.pos.push(Math.cos(t)*RR[j],0,Math.sin(t)*RR[j]); o.nor.push(0,1,0); o.col.push(AA[j],0,0); o.gl.push(-1); }
  for(var j=0;j<RR.length-1;j++) for(var i=0;i<seg;i++){ var a=st+j*(seg+1)+i,b=a+1,c=a+seg+1,d=c+1; o.idx.push(a,b,c,b,d,c); }
  R.blob=o.idx.length; this.R=R;
  this.plain=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx);
  var e={pos:[],nor:[],loc:[],idx:[]}, self=this; this.eyeRanges=[];
  meta.eyes.forEach(function(c,k){ var s=k===0?1:-1, f=nrm([0.07*s,0.02,1]), u=nrm([0,1,0]); var r=nrm(crs(u,f)); u=crs(f,r); var st=e.idx.length;
    sphere(e,40,26,function(n){ var l=[n[0],n[2],n[1]];
      var w=[r[0]*l[0]+u[0]*l[1]+f[0]*l[2], r[1]*l[0]+u[1]*l[1]+f[1]*l[2], r[2]*l[0]+u[2]*l[1]+f[2]*l[2]];
      e.pos.push(c[0]+w[0]*meta.eyeR,c[1]+w[1]*meta.eyeR,c[2]+w[2]*meta.eyeR); e.nor.push(w[0],w[1],w[2]); e.loc.push(l[0],l[1],l[2]); });
    self.eyeRanges.push([st,e.idx.length-st,s]); });
  for(var t=0;t<e.idx.length;t+=3){ var q=e.idx[t+1]; e.idx[t+1]=e.idx[t+2]; e.idx[t+2]=q; }
  this.eyes=Fur.buffers(gl,[[e.pos,3],[e.nor,3],[e.loc,3]],e.idx);
  var w={pos:[],tan:[],side:[],col:[],bone:[],idx:[]};
  (meta.hairs||[]).forEach(function(h){ var P=h.p, n=P.length, st=w.pos.length/3, wd=h.w/1.5, b=h.b;
    for(var i=0;i<n;i++){ var a=P[Math.max(0,i-1)], bb=P[Math.min(n-1,i+1)], tg=nrm([bb[0]-a[0],bb[1]-a[1],bb[2]-a[2]]);
      for(var k=-1;k<=1;k+=2){ w.pos.push(P[i][0],P[i][1],P[i][2]); w.tan.push(tg[0],tg[1],tg[2]); w.side.push(k,i/(n-1)); w.col.push(h.c[0],h.c[1],h.c[2],wd); w.bone.push(b); } }
    for(var i=0;i<n-1;i++){ var a=st+i*2; w.idx.push(a,a+1,a+2,a+1,a+3,a+2); } });
  this.hairs=w.idx.length?Fur.buffers(gl,[[w.pos,3],[w.tan,3],[w.side,2],[w.col,4],[w.bone,1]],w.idx):null;
  this.room=Room?new Room(gl):null; }
Extras.prototype.common=function(p,M){ var gl=this.gl; gl.useProgram(p); gl.uniformMatrix4fv(p.L.uVP,false,M.VP); gl.uniformMatrix3fv(p.L.uModel,false,M.model); if(p.L.uView) gl.uniformMatrix3fv(p.L.uView,false,M.view); };
Extras.prototype.opaque=function(M){ var gl=this.gl, p=this.pp, R=this.R, ib=this.plain.ib;
  gl.disable(gl.CULL_FACE); this.common(p,M); Fur.light(gl,p); gl.uniform3fv(p.L.uEye,M.eyeObj); gl.uniform1f(p.L.uAlpha,1); Fur.bind(gl,this.plain);
  gl.uniformMatrix4fv(p.L.uBone,false,I4); gl.drawElements(gl.TRIANGLES,R.still,this.plain.type,0);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.drawElements(gl.TRIANGLES,R.shadow-R.still,this.plain.type,R.still*ib);
  if(this.blobM&&this.blobA>0.01){ gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2,-2); gl.uniform1f(p.L.uAlpha,this.blobA); gl.uniformMatrix4fv(p.L.uBone,false,this.blobM);
    gl.drawElements(gl.TRIANGLES,R.blob-R.nose,this.plain.type,R.nose*ib); gl.disable(gl.POLYGON_OFFSET_FILL); gl.uniform1f(p.L.uAlpha,1); }
  gl.disable(gl.BLEND); gl.depthMask(true);
  gl.uniformMatrix4fv(p.L.uBone,false,this.crownM); gl.drawElements(gl.TRIANGLES,R.crown-R.shadow,this.plain.type,R.shadow*ib);
  gl.uniformMatrix4fv(p.L.uBone,false,this.headM); gl.drawElements(gl.TRIANGLES,R.nose-R.crown,this.plain.type,R.crown*ib);
  p=this.ep; this.common(p,M); gl.uniformMatrix4fv(p.L.uBone,false,this.headM); Fur.bind(gl,this.eyes); gl.uniform1f(p.L.uLid,this.lid); gl.uniform1f(p.L.uLit,this.lit);
  for(var k=0;k<this.eyeRanges.length;k++){ var r=this.eyeRanges[k]; gl.uniform1f(p.L.uSide,r[2]); gl.uniform2f(p.L.uGaze,this.gaze[0]*r[2],this.gaze[1]); gl.drawElements(gl.TRIANGLES,r[1],this.eyes.type,r[0]*2); }
  gl.enable(gl.CULL_FACE); };
Extras.prototype.over=function(M){ var gl=this.gl;
  if(this.hairs){ var p=this.wp; this.common(p,M); gl.uniform4fv(p.L.uB,M.bones); gl.uniform2f(p.L.uPx,2/M.width,2/M.height); gl.uniform1f(p.L.uW,this.lineWidth); gl.uniform1f(p.L.uLit,this.lit); gl.uniform4fv(p.L.uPaw,this.paws||NOPAW);
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    Fur.bind(gl,this.hairs); gl.drawElements(gl.TRIANGLES,this.hairs.n,this.hairs.type,0); gl.depthMask(true); gl.enable(gl.CULL_FACE);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); }
  if(this.room) this.room.draw(M); };
var Mitzy={parse:parse,Extras:Extras};
if(CJS) module.exports=Mitzy; else root.Mitzy=Mitzy;
})(this);
