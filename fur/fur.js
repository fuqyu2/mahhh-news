/* Shell fur proof: a simple seated cat shape in Mitzy's coat, real fur volume, WebGL1, no libraries. */
(function(root){
var SHELLS=50;
var VS=[
'attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute vec2 aFur;',
'uniform mat4 uVP; uniform mat3 uRot; uniform float uH, uOmega, uTime, uBob, uSq, uKick;',
'varying vec3 vBase, vNor, vTan, vCol, vWorld, vObjN; varying float vH, vWhite, vLen;',
'void main(){',
'  float h=uH; vObjN=aNor; vec3 n=aNor;',
'  vec3 vel=cross(vec3(0.,uOmega,0.),aPos);',
'  float breeze=sin(uTime*1.3+aPos.x*4.+aPos.y*3.)*0.05+sin(uTime*2.1+aPos.z*5.)*0.03;',
'  vec3 bend=vec3(breeze,-0.85-uKick,breeze*0.6)-vel*0.9;',
'  vec3 dir=normalize(n+bend*h*(0.35+0.65*h));',
'  vec3 p=aPos+dir*aFur.x*h;',
'  float s=uSq; p=vec3(p.x*(2.-s),p.y*s,p.z*(2.-s)); p.y+=uBob;',
'  vec3 w=uRot*p; vWorld=w; gl_Position=uVP*vec4(w,1.);',
'  vBase=aPos; vNor=uRot*n; vTan=uRot*dir; vCol=aCol; vH=h; vWhite=aFur.y; vLen=aFur.x;',
'}'].join('\n');
var FS=[
'precision highp float;',
'uniform vec3 uEye, uKey; uniform float uDens, uSoft; uniform sampler2D uNoise;',
'varying vec3 vBase, vNor, vTan, vCol, vWorld, vObjN; varying float vH, vWhite, vLen;',
'void main(){',
'  vec3 N=normalize(vNor), V=normalize(uEye-vWorld), L=normalize(uKey), Hv=normalize(L+V);',
'  float d=clamp(dot(N,L)*0.5+0.5,0.,1.);',
'  if(vLen<=0.0){',
'    float sp=pow(max(dot(N,Hv),0.),70.);',
'    gl_FragColor=vec4(vCol*(0.18+0.95*d*d)+sp*0.55,1.); return; }',
'  vec3 w=abs(vObjN); w=w*w; w=w*w; w/=(w.x+w.y+w.z);',
'  vec3 q=vBase*uDens;',
'  vec4 nx=texture2D(uNoise,q.zy), ny=texture2D(uNoise,q.xz+0.37), nz=texture2D(uNoise,q.xy+0.71);',
'  vec4 n=nx; if(w.y>w.x&&w.y>w.z) n=ny; else if(w.z>w.x) n=nz;',
'  n=mix(n,nx*w.x+ny*w.y+nz*w.z,0.35);',
'  float len=max(0.01,n.r), rel=vH/len, a=1.;',
'  if(vH>0.001){ if(rel>=1.) discard; a=pow(1.-rel,uSoft); }',
'  float wm=smoothstep(0.34,0.66,vWhite+(n.r-0.5)*0.12);',
'  float ao=mix(0.16+0.84*rel*rel,0.42+0.58*rel*rel,wm);',
'  vec3 dark=vec3(0.20,0.168,0.155), lite=vec3(1.0,0.975,0.93);',
'  vec3 T=normalize(vTan); float th=dot(T,Hv); float sheen=pow(sqrt(max(1.-th*th,0.)),40.)*rel;',
'  float rim=pow(1.-max(dot(N,V),0.),2.5)*rel;',
'  vec3 col=mix(dark,lite,wm)*n.g*ao*(0.35+1.0*d*d)+sheen*mix(vec3(0.16,0.14,0.13),vec3(0.12),wm)*d+rim*mix(vec3(0.16,0.14,0.13),vec3(0.10),wm);',
'  gl_FragColor=vec4(col*a,a);',
'}'].join('\n');

function noiseTex(gl){ var S=256, r=new Float32Array(S*S), px=new Uint8Array(S*S*4), seed=7;
  function rnd(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
  for(var i=0;i<S*S;i++) r[i]=rnd();
  for(var y=0;y<S;y++) for(var x=0;x<S;x++){ var a=0; for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++) a+=r[((y+dy+S)%S)*S+(x+dx+S)%S];
    a/=9; var o=(y*S+x)*4, v=Math.min(1,Math.max(0,(a-0.5)*9+0.5));     // blobby, near binary: half the surface grows a hair
    px[o]=v>0.5?Math.round(255*(0.55+0.45*rnd())):Math.round(40*v); px[o+1]=Math.round(255*(0.66+0.34*rnd())); px[o+2]=Math.round(255*a*1.0+0.5*0); px[o+3]=255; }
  for(var i=0;i<S*S;i++) px[i*4+2]=Math.round(255*Math.min(1,Math.max(0,(r[i]))));
  var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT); return t; }
function sm(a,b,x){ var t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); }
function blob(p,c,r){ var x=(p[0]-c[0])/r[0],y=(p[1]-c[1])/r[1],z=(p[2]-c[2])/r[2]; return 1-sm(0.8,1.2,Math.sqrt(x*x+y*y+z*z)); }
var BLACK=[0.157,0.123,0.109];
function whiteAt(p){
  var w=blob(p,[0,0.955,0.33],[0.135,0.10,0.14]);                 // muzzle and chin
  w=Math.max(w,blob(p,[0,0.60,0.30],[0.20,0.36,0.22]));            // bib
  w=Math.max(w,blob(p,[0.095,0.06,0.37],[0.13,0.12,0.15]));        // paws
  w=Math.max(w,blob(p,[-0.095,0.06,0.37],[0.13,0.12,0.15]));
  return w; }
function Mesh(){ this.pos=[]; this.nor=[]; this.col=[]; this.fur=[]; this.idx=[]; }
Mesh.prototype.vert=function(p,n,col,len,white){ this.pos.push(p[0],p[1],p[2]); this.nor.push(n[0],n[1],n[2]); this.col.push(col[0],col[1],col[2]); this.fur.push(len,white); };
Mesh.prototype.grid=function(start,U,V){ for(var j=0;j<V;j++) for(var i=0;i<U;i++){ var a=start+j*(U+1)+i,b=a+1,c=a+U+1,d=c+1; this.idx.push(a,c,b,b,c,d); } };
/* o: {c,r,tiltZ,taper,len(p,n0),col(n0),U,V} */
Mesh.prototype.ellipsoid=function(o){ var U=o.U||40,V=o.V||26,start=this.pos.length/3, cz=Math.cos(o.tiltZ||0), sz=Math.sin(o.tiltZ||0);
  for(var j=0;j<=V;j++){ var ph=Math.PI*j/V; for(var i=0;i<=U;i++){ var th=2*Math.PI*i/U;
    var n0=[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)];
    var k=o.taper?1-o.taper*(n0[1]*0.5+0.5):1;
    var l=[n0[0]*o.r[0]*k,n0[1]*o.r[1],n0[2]*o.r[2]*k], m=[n0[0]/o.r[0],n0[1]/o.r[1],n0[2]/o.r[2]];
    var p=[o.c[0]+l[0]*cz-l[1]*sz,o.c[1]+l[0]*sz+l[1]*cz,o.c[2]+l[2]], n=[m[0]*cz-m[1]*sz,m[0]*sz+m[1]*cz,m[2]];
    var q=Math.hypot(n[0],n[1],n[2]); n=[n[0]/q,n[1]/q,n[2]/q];
    var len=typeof o.len==='function'?o.len(p,n0):o.len;
    this.vert(p,n,o.col?o.col(n0):BLACK,len,len>0?whiteAt(p):0); } }
  this.grid(start,U,V); };
Mesh.prototype.tube=function(pts,rad,len){ var S=44,A=18,start=this.pos.length/3;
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
      this.vert(p,[n[0]/q,n[1]/q,n[2]/q],BLACK,len,0); } }
  this.grid(start,A,S); };

function buildCat(){ var m=new Mesh();
  m.ellipsoid({c:[0,0.31,-0.05],r:[0.40,0.33,0.42],len:function(p){ return p[1]<0.06?0.03:0.15; },U:48,V:30});           // haunches
  m.ellipsoid({c:[0,0.63,0.05],r:[0.265,0.35,0.26],len:0.16,U:44,V:28});                                                   // chest and ruff
  var face=[0,1.03,0.36];
  m.ellipsoid({c:[0,1.04,0.12],r:[0.25,0.22,0.23],U:48,V:32,len:function(p){ var d=Math.hypot(p[0]-face[0],(p[1]-face[1])*1.2,p[2]-face[2]); return 0.03+0.11*sm(0.12,0.3,d); }}); // head
  [1,-1].forEach(function(s){
    m.ellipsoid({c:[0.155*s,1.25,0.08],r:[0.095,0.15,0.05],tiltZ:-0.32*s,taper:0.82,len:0.028,U:22,V:16});                 // ears
    m.ellipsoid({c:[0.095*s,0.30,0.27],r:[0.075,0.27,0.085],len:0.06,U:22,V:18});                                          // front legs
    m.ellipsoid({c:[0.095*s,0.06,0.37],r:[0.085,0.065,0.115],len:0.028,U:22,V:14}); });                                    // paws
  m.tube([[-0.12,0.13,-0.44],[0.30,0.12,-0.40],[0.54,0.12,-0.08],[0.47,0.11,0.30],[0.22,0.10,0.50],[-0.02,0.10,0.53]],function(t){ return 0.085-0.03*t; },0.17); // tail, wrapped round to the front
  return m; }
function buildPlain(){ var m=new Mesh();
  m.ellipsoid({c:[0,-0.07,0.02],r:[0.74,0.10,0.70],len:0,U:48,V:16,col:function(n0){ var t=n0[1]*0.5+0.5; return [0.42*(0.55+0.45*t),0.06,0.06]; }}); // cushion
  [1,-1].forEach(function(s){ m.ellipsoid({c:[0.098*s,1.074,0.31],r:[0.043,0.039,0.043],len:0,U:40,V:28,col:function(n0){
    var fx=n0[0]+0.12*s; if(n0[2]>0.5){ if(Math.abs(fx)<0.2&&Math.abs(n0[1])<0.5) return [0.01,0.01,0.01]; return [0.56,0.60,0.26]; } return [0.03,0.025,0.02]; }}); });
  m.ellipsoid({c:[0,0.995,0.352],r:[0.028,0.02,0.02],len:0,U:16,V:10,col:function(){ return [0.07,0.045,0.045]; }});                                   // nose
  return m; }

function Fur(gl){ this.gl=gl; this.shells=SHELLS;
  var p=this.prog=program(gl,VS,FS); this.loc={}; var self=this;
  ['uVP','uRot','uH','uOmega','uTime','uBob','uSq','uKick','uEye','uKey','uDens','uSoft','uNoise'].forEach(function(n){ self.loc[n]=gl.getUniformLocation(p,n); });
  this.noise=noiseTex(gl); this.cat=this.upload(buildCat()); this.plain=this.upload(buildPlain()); }
function program(gl,vs,fs){ function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  var p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));
  ['aPos','aNor','aCol','aFur'].forEach(function(n,i){ gl.bindAttribLocation(p,i,n); }); gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
Fur.prototype.upload=function(m){ var gl=this.gl,o={n:m.idx.length,tris:m.idx.length/3};
  function buf(a){ var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW); return b; }
  o.pos=buf(m.pos); o.nor=buf(m.nor); o.col=buf(m.col); o.fur=buf(m.fur);
  o.idx=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.idx),gl.STATIC_DRAW); return o; };
Fur.prototype.bind=function(o){ var gl=this.gl; [[o.pos,3],[o.nor,3],[o.col,3],[o.fur,2]].forEach(function(a,i){ gl.bindBuffer(gl.ARRAY_BUFFER,a[0]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,a[1],gl.FLOAT,false,0,0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.idx); };
/* s: {time,yaw,omega,bob,squash,kick,width,height} in drawing-buffer pixels */
Fur.prototype.draw=function(s){ var gl=this.gl,L=this.loc, asp=s.width/s.height;
  var fov=30*Math.PI/180, need=Math.max(0.98,0.80/asp), dist=need/Math.tan(fov/2)+0.4, pitch=0.16;
  var tgt=[0,0.62,0], eye=[0,tgt[1]+Math.sin(pitch)*dist,Math.cos(pitch)*dist];
  var f=1/Math.tan(fov/2), zn=0.5, zf=20, P=[f/asp,0,0,0, 0,f,0,0, 0,0,(zf+zn)/(zn-zf),-1, 0,0,2*zf*zn/(zn-zf),0];
  var cp=Math.cos(pitch),sp=Math.sin(pitch);                       // view: rows are right, up, back
  var Vm=[1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,-(cp*eye[1]-sp*eye[2]),-(sp*eye[1]+cp*eye[2]),1];
  var VP=new Float32Array(16); for(var c=0;c<4;c++) for(var r=0;r<4;r++){ var a=0; for(var k=0;k<4;k++) a+=P[k*4+r]*Vm[c*4+k]; VP[c*4+r]=a; }
  var cy=Math.cos(s.yaw),sy=Math.sin(s.yaw);
  gl.viewport(0,0,s.width,s.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.useProgram(this.prog); gl.uniformMatrix4fv(L.uVP,false,VP); gl.uniformMatrix3fv(L.uRot,false,new Float32Array([cy,0,-sy, 0,1,0, sy,0,cy]));
  gl.uniform1f(L.uOmega,s.omega||0); gl.uniform1f(L.uTime,s.time||0); gl.uniform1f(L.uBob,s.bob||0); gl.uniform1f(L.uSq,s.squash||1); gl.uniform1f(L.uKick,s.kick||0);
  gl.uniform3f(L.uEye,eye[0],eye[1],eye[2]); gl.uniform3f(L.uKey,-0.55,0.85,0.75); gl.uniform1f(L.uDens,s.density||1.9); gl.uniform1f(L.uSoft,s.soft||1.0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.noise); gl.uniform1i(L.uNoise,0);
  this.bind(this.plain); gl.uniform1f(L.uH,0); gl.drawElements(gl.TRIANGLES,this.plain.n,gl.UNSIGNED_SHORT,0);
  this.bind(this.cat); var n=s.shells||this.shells;
  gl.drawElements(gl.TRIANGLES,this.cat.n,gl.UNSIGNED_SHORT,0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  for(var i=1;i<n;i++){ gl.uniform1f(L.uH,i/n); gl.drawElements(gl.TRIANGLES,this.cat.n,gl.UNSIGNED_SHORT,0); }
  gl.disable(gl.BLEND); };
if(typeof module!=='undefined'&&module.exports) module.exports=Fur; else root.Fur=Fur;
})(this);
