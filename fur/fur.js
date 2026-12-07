/* Shells-and-fins fur, WebGL1, no libraries.
   Solid base, then fins (a fur card on every edge), then see-through shells, inner to outer.
   A noise map says where hairs grow, how long (red) and how bright (green); each hair fades out toward its tip.
   Per vertex: which way the fur lies (aDir), how long it is there (aLen), and two bones with a weight (aSkin).
   Lit by one spotlight from above (Fur.LIGHT), in the cat's own space. */
(function(root){
var NB=9;
var LIGHT={pos:[0,5.4,2.6],target:[0,0.25,0.0],color:[1.0,0.95,0.86]};
(function(){ var p=LIGHT.pos,t=LIGHT.target,d=[t[0]-p[0],t[1]-p[1],t[2]-p[2]],l=Math.hypot(d[0],d[1],d[2]);
  LIGHT.dir=[d[0]/l,d[1]/l,d[2]/l]; LIGHT.cone=[Math.cos(17*Math.PI/180),Math.cos(9.5*Math.PI/180)]; })();
var VS=[
'attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aDir; attribute vec2 aUv; attribute float aLen; attribute float aHt; attribute vec3 aSkin;',
'uniform mat4 uVP; uniform mat3 uModel, uView; uniform mat4 uBones['+NB+']; uniform float uH, uHmax, uFin, uFluff;',
'varying vec3 vNor, vP, vN; varying float vRel, vLen; varying vec2 vUv;',
'void main(){',
'  mat4 B=uBones[int(aSkin.x+0.5)]*(1.-aSkin.z)+uBones[int(aSkin.y+0.5)]*aSkin.z;',
'  vec3 pos=(B*vec4(aPos,1.)).xyz, nor=normalize((B*vec4(aNor,0.)).xyz), dir=normalize((B*vec4(aDir,0.)).xyz);',
'  float h=mix(uH,0.8*aHt*uHmax,uFin);',
'  vec3 p=pos+h*aLen*uFluff*dir;',
'  gl_Position=uVP*vec4(uModel*p,1.);',
'  vNor=uView*(uModel*nor); vP=p; vN=nor; vRel=mix(uH/uHmax,aHt,uFin); vUv=aUv; vLen=aLen;',
'}'].join('\n');
var FS=[
'precision highp float;',
'uniform sampler2D uNoise, uTex; uniform vec3 uColor, uSpot, uSpotDir, uLightC; uniform vec2 uCone; uniform float uNoiseScale, uSoft, uMaxAo, uSupport;',
'varying vec3 vNor, vP, vN; varying float vRel, vLen; varying vec2 vUv;',
'void main(){',
'  vec3 lightPosition=normalize(vec3(1.,0.2,1.)); vec3 normal=normalize(vNor); float dotLight=dot(lightPosition,normal);',
'  float light=0.8+0.1*(0.5+0.5*dotLight)+0.1*pow(max(0.,dotLight),6.);',
'  vec3 Lo=normalize(uSpot-vP); float cone=smoothstep(uCone.x,uCone.y,dot(-Lo,uSpotDir));',
'  float key=clamp(dot(normalize(vN),Lo)*0.5+0.5,0.,1.);',
'  light*=0.09+cone*(0.40+0.68*key); key*=cone;',
'  vec3 tex=texture2D(uTex,vUv).rgb;',
'  float shortness=1.-smoothstep(0.22,0.7,vLen);',                       // short fur grows dense, so the skin never shows through it
'  float dark=1.-smoothstep(0.08,0.45,dot(tex,vec3(0.333)));',
'  vec3 lift=dark*shortness*vec3(0.010,0.009,0.008)*(0.35+0.65*key);',
'  if(uSupport>0.5){ gl_FragColor=vec4((tex*mix(uMaxAo,0.95,shortness)*uColor*light+lift*0.8)*uLightC,1.); return; }',
'  vec4 n=texture2D(uNoise,uNoiseScale*vUv);',
'  float dense=max(n.r,0.5+0.5*fract(n.g*7.31+n.r*3.17));',
'  float len=max(0.01,mix(n.r,dense,shortness)), rel=vRel/len;',
'  if(rel>=1.) discard;',
'  float ao=uMaxAo+(1.-uMaxAo)*0.9*rel*rel; ao=mix(ao,1.,shortness*0.6);',
'  vec3 col=tex*uColor*n.g*ao*light;',
'  col+=dark*vec3(0.105,0.092,0.085)*rel*rel*n.g*(0.35+0.65*key)*mix(1.,0.30,shortness)+lift;',   // black fur catches a little light along its tips
'  gl_FragColor=vec4(col*uLightC,pow(1.-rel,uSoft));',
'}'].join('\n');

function program(gl,vs,fs,attrs){ function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)+'\n'+s); return o; }
  var p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));
  attrs.forEach(function(n,i){ gl.bindAttribLocation(p,i,n); }); gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  var L={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(var i=0;i<n;i++){ var u=gl.getActiveUniform(p,i).name; L[u]=gl.getUniformLocation(p,u); L[u.replace('[0]','')]=L[u]; } p.L=L; return p; }
function texture(gl,src,repeat,mip){ var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
  if(src.data) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,src.width,src.height,0,gl.RGBA,gl.UNSIGNED_BYTE,src.data); else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  if(mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  var wr=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr); return t; }
function buffers(gl,list,idx){ var o={n:idx.length,a:[]};
  list.forEach(function(a){ if(!a){ o.a.push(null); return; } var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,a[0] instanceof Float32Array?a[0]:new Float32Array(a[0]),gl.STATIC_DRAW); o.a.push([b,a[1]]); });
  var big=false; for(var i=0;i<idx.length;i++) if(idx[i]>65535){ big=true; break; }
  o.type=big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT; o.ib=big?4:2; if(big&&!gl.getExtension('OES_element_index_uint')) throw new Error('mesh too big');
  o.idx=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,big?new Uint32Array(idx):new Uint16Array(idx),gl.STATIC_DRAW); return o; }
function bind(gl,o){ for(var i=0;i<8;i++){ var a=o.a[i]; if(a){ gl.bindBuffer(gl.ARRAY_BUFFER,a[0]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,a[1],gl.FLOAT,false,0,0); } else { gl.disableVertexAttribArray(i); gl.vertexAttrib4f(i,0,0,0,0); } } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.idx); }
function identity(n){ var a=new Float32Array(16*n); for(var i=0;i<n;i++){ a[i*16]=a[i*16+5]=a[i*16+10]=a[i*16+15]=1; } return a; }
function light(gl,p){ var L=p.L; gl.uniform3fv(L.uSpot,LIGHT.pos); gl.uniform3fv(L.uSpotDir,LIGHT.dir); gl.uniform2fv(L.uCone,LIGHT.cone); if(L.uLightC) gl.uniform3fv(L.uLightC,LIGHT.color); }

/* mesh: {pos,nor,dir,uv,len,skin,idx}   noise, coat: an image, or {data,width,height} */
function Fur(gl,mesh,noise,coat,opts){ opts=opts||{}; this.gl=gl;
  this.shells=opts.shells||60; this.maxLength=opts.maxLength||2.75; this.noiseScale=opts.noiseScale||12; this.smoothness=opts.smoothness===undefined?0.5:opts.smoothness;
  this.maxAo=opts.maxAo||0.7; this.color=opts.color||[1,1,1];
  this.prog=program(gl,VS,FS,['aPos','aNor','aDir','aUv','aLen','aHt','aSkin']);
  this.noise=texture(gl,noise,true,true); this.tex=texture(gl,coat||{data:new Uint8Array([255,255,255,255]),width:1,height:1},false,false);
  var nv=mesh.pos.length/3, dir=mesh.dir||mesh.nor, len=mesh.len, skin=mesh.skin||new Float32Array(nv*3), idx=mesh.idx; if(!len){ len=new Float32Array(nv); for(var i=0;i<nv;i++) len[i]=1; }
  this.body=buffers(gl,[[mesh.pos,3],[mesh.nor,3],[dir,3],[mesh.uv,2],[len,1],null,[skin,3]],idx);
  var f={pos:new Float32Array(nv*6),nor:new Float32Array(nv*6),dir:new Float32Array(nv*6),uv:new Float32Array(nv*4),len:new Float32Array(nv*2),ht:new Float32Array(nv*2),skin:new Float32Array(nv*6)}, fi=[], seen={};
  for(var v=0;v<nv;v++) for(var k=0;k<2;k++){ var o=v*2+k; for(var c=0;c<3;c++){ f.pos[o*3+c]=mesh.pos[v*3+c]; f.nor[o*3+c]=mesh.nor[v*3+c]; f.dir[o*3+c]=dir[v*3+c]; f.skin[o*3+c]=skin[v*3+c]; } f.uv[o*2]=mesh.uv[v*2]; f.uv[o*2+1]=mesh.uv[v*2+1]; f.len[o]=len[v]; f.ht[o]=k; }
  function edge(a,b){ var lo=Math.min(a,b),hi=Math.max(a,b),key=lo*65536+hi; if(seen[key]) return; seen[key]=1; fi.push(a*2,b*2,b*2+1, a*2,b*2+1,a*2+1); }
  for(var t=0;t<idx.length;t+=3){ edge(idx[t],idx[t+1]); edge(idx[t+1],idx[t+2]); edge(idx[t+2],idx[t]); }
  this.fins=buffers(gl,[[f.pos,3],[f.nor,3],[f.dir,3],[f.uv,2],[f.len,1],[f.ht,1],[f.skin,3]],fi);
  this.tris={body:idx.length/3,fins:fi.length/3}; }
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function norm(a){ var l=Math.hypot(a[0],a[1],a[2]); return [a[0]/l,a[1]/l,a[2]/l]; }
/* s: {eye,target,fov(deg),zoom,yaw,bones,fluff,shells,width,height,mode,time}   extras: {opaque(M), over(M)} drawn before and after the fur.
   Returns the frame's matrices, for hit testing. */
Fur.prototype.draw=function(s,extras){ var gl=this.gl, asp=s.width/s.height, eye=s.eye, tg=s.target||[0,0,0];
  var z=norm([eye[0]-tg[0],eye[1]-tg[1],eye[2]-tg[2]]), x=norm(cross([0,1,0],z)), y=cross(z,x);
  var dist=Math.hypot(eye[0]-tg[0],eye[1]-tg[1],eye[2]-tg[2]), f=(s.zoom||1)/Math.tan((s.fov||75)*Math.PI/360), zn=Math.max(0.3,dist-3.0), zf=dist+9;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(zf+zn)/(zn-zf),-1, 0,0,2*zf*zn/(zn-zf),0];
  var d=function(a){ return -(a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2]); }, Vm=[x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, d(x),d(y),d(z),1];
  var VP=new Float32Array(16); for(var c=0;c<4;c++) for(var r=0;r<4;r++){ var a=0; for(var k=0;k<4;k++) a+=P[k*4+r]*Vm[c*4+k]; VP[c*4+r]=a; }
  var yw=s.yaw||0, cy=Math.cos(yw), sy=Math.sin(yw), bones=s.bones||identity(NB);
  var M={VP:VP,view:new Float32Array([x[0],y[0],z[0], x[1],y[1],z[1], x[2],y[2],z[2]]),model:new Float32Array([cy,0,-sy, 0,1,0, sy,0,cy]),
         eyeObj:[cy*eye[0]-sy*eye[2],eye[1],sy*eye[0]+cy*eye[2]],f:f,width:s.width,height:s.height,time:s.time||0,bones:bones,state:s};
  var hmax=0.05*this.maxLength, n=s.shells||this.shells, mode=s.mode||'all';
  gl.viewport(0,0,s.width,s.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
  if(extras&&extras.opaque) extras.opaque(M);
  var p=this.prog, L=p.L; gl.useProgram(p); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
  gl.uniformMatrix4fv(L.uVP,false,VP); gl.uniformMatrix3fv(L.uModel,false,M.model); gl.uniformMatrix3fv(L.uView,false,M.view); gl.uniformMatrix4fv(L.uBones,false,bones);
  gl.uniform1f(L.uHmax,hmax); gl.uniform1f(L.uFluff,s.fluff||1); gl.uniform1f(L.uNoiseScale,this.noiseScale); gl.uniform1f(L.uSoft,Math.pow(this.smoothness+0.5,2)); gl.uniform1f(L.uMaxAo,this.maxAo); gl.uniform3f(L.uColor,this.color[0],this.color[1],this.color[2]);
  light(gl,p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.noise); gl.uniform1i(L.uNoise,0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.tex); gl.uniform1i(L.uTex,1);
  gl.uniform1f(L.uSupport,1); gl.uniform1f(L.uFin,0); gl.uniform1f(L.uH,0); bind(gl,this.body); gl.drawElements(gl.TRIANGLES,this.body.n,this.body.type,0);
  gl.uniform1f(L.uSupport,0); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(mode==='all'||mode==='fins'){ gl.uniform1f(L.uFin,1); gl.depthMask(false); gl.disable(gl.CULL_FACE); bind(gl,this.fins); gl.drawElements(gl.TRIANGLES,this.fins.n,this.fins.type,0); gl.depthMask(true); gl.enable(gl.CULL_FACE); }
  if(mode==='all'||mode==='shells'){ gl.uniform1f(L.uFin,0); bind(gl,this.body); for(var i=0;i<n;i++){ gl.uniform1f(L.uH,hmax*(i+1)/n); gl.drawElements(gl.TRIANGLES,this.body.n,this.body.type,0); } }
  if(extras&&extras.over) extras.over(M);
  gl.disable(gl.BLEND); gl.depthMask(true); return M; };
Fur.program=program; Fur.buffers=buffers; Fur.bind=bind; Fur.texture=texture; Fur.light=light; Fur.identity=identity; Fur.LIGHT=LIGHT; Fur.NB=NB;
if(typeof module!=='undefined'&&module.exports) module.exports=Fur; else root.Fur=Fur;
})(this);
