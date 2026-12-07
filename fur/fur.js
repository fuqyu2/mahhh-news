/* Shells-and-fins fur, WebGL1, no libraries.
   Opaque support mesh, then fins (a fur card on every edge), then 50 see-through shells, inner to outer.
   A noise map says where hairs grow, how long (red) and how bright (green); each hair fades out toward its tip. */
(function(root){
var VS=[
'attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv; attribute vec3 aCol; attribute float aLen; attribute float aHt;',
'uniform mat4 uVP; uniform mat3 uModel, uView, uBrush; uniform vec3 uOffset; uniform float uH, uHmax, uFin, uComb;',
'varying vec3 vNor, vCol; varying float vRel; varying vec2 vUv;',
'void main(){',
'  float h=mix(uH,0.8*aHt*uHmax,uFin);',
'  vec3 dir=uBrush*aNor; if(uComb>0.) dir=normalize(dir+vec3(0.,-uComb,0.));',
'  vec3 p=aPos+h*aLen*dir;',
'  gl_Position=uVP*vec4(uModel*p+uOffset,1.);',
'  vNor=uView*(uModel*aNor); vRel=mix(uH/uHmax,aHt,uFin); vUv=aUv; vCol=aCol;',
'}'].join('\n');
var FS=[
'precision highp float;',
'uniform sampler2D uNoise, uTex; uniform vec3 uColor; uniform float uNoiseScale, uSoft, uMaxAo, uSupport;',
'varying vec3 vNor, vCol; varying float vRel; varying vec2 vUv;',
'void main(){',
'  vec3 lightPosition=normalize(vec3(1.,0.2,1.)); vec3 normal=normalize(vNor); float dotLight=dot(lightPosition,normal);',
'  float light=0.8+0.1*(0.5+0.5*dotLight)+0.1*pow(max(0.,dotLight),6.);',
'  vec3 tex=texture2D(uTex,vUv).rgb*vCol;',
'  if(uSupport>0.5){ gl_FragColor=vec4(tex*uMaxAo*uColor*light,1.); return; }',
'  vec4 n=texture2D(uNoise,uNoiseScale*vUv);',
'  float len=max(0.01,n.r), rel=vRel/len;',
'  if(rel>=1.) discard;',
'  float ao=uMaxAo+(1.-uMaxAo)*0.9*rel*rel;',
'  gl_FragColor=vec4(tex*uColor*n.g*ao*light,pow(1.-rel,uSoft));',
'}'].join('\n');
var PVS=['attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; uniform mat4 uVP; uniform mat3 uModel, uView; uniform vec3 uOffset; varying vec3 vNor, vCol;',
'void main(){ gl_Position=uVP*vec4(uModel*aPos+uOffset,1.); vNor=uView*(uModel*aNor); vCol=aCol; }'].join('\n');
var PFS=['precision highp float; varying vec3 vNor, vCol; void main(){ vec3 N=normalize(vNor), L=normalize(vec3(-0.4,0.7,0.8));',
' float d=clamp(dot(N,L)*0.5+0.5,0.,1.); float sp=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),80.); gl_FragColor=vec4(vCol*(0.25+0.9*d*d)+sp*0.6,1.); }'].join('\n');

function program(gl,vs,fs,attrs){ function sh(t,s){ var o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  var p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));
  attrs.forEach(function(n,i){ gl.bindAttribLocation(p,i,n); }); gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  var L={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(var i=0;i<n;i++){ var u=gl.getActiveUniform(p,i).name; L[u]=gl.getUniformLocation(p,u); } p.L=L; return p; }
function texture(gl,src,w,h,repeat,mip){ var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
  if(w) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,src); else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  if(mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  var wr=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr); return t; }

/* mesh: {pos,nor,uv,idx, col?, len?}  plain: {pos,nor,col,idx}?  noise: {data,width,height} or an image */
function Fur(gl,mesh,noise,opts){ opts=opts||{}; this.gl=gl;
  this.shells=opts.shells||50; this.maxLength=opts.maxLength||1.5; this.density=opts.density||1.5; this.smoothness=opts.smoothness===undefined?0.5:opts.smoothness;
  this.maxAo=opts.maxAo||0.7; this.brush=opts.brush||0; this.comb=opts.comb||0; this.color=opts.color||[1,1,1];
  this.prog=program(gl,VS,FS,['aPos','aNor','aUv','aCol','aLen','aHt']); this.pprog=program(gl,PVS,PFS,['aPos','aNor','aCol']);
  this.noise=noise.data?texture(gl,noise.data,noise.width,noise.height,true,true):texture(gl,noise,0,0,true,true);
  this.tex=opts.texture?texture(gl,opts.texture.data,opts.texture.width,opts.texture.height,true,true):texture(gl,new Uint8Array([255,255,255,255]),1,1,false,false);
  var nv=mesh.pos.length/3, col=mesh.col||fill(nv*3,1), len=mesh.len||fill(nv,1), idx=windCCW(mesh);
  this.body=this.upload({pos:mesh.pos,nor:mesh.nor,uv:mesh.uv,col:col,len:len},idx);
  // fins: every vertex twice (foot and tip), one quad per edge
  var f={pos:[],nor:[],uv:[],col:[],len:[],ht:[]}, fi=[], seen={};
  for(var v=0;v<nv;v++) for(var k=0;k<2;k++){ f.pos.push(mesh.pos[v*3],mesh.pos[v*3+1],mesh.pos[v*3+2]); f.nor.push(mesh.nor[v*3],mesh.nor[v*3+1],mesh.nor[v*3+2]); f.uv.push(mesh.uv[v*2],mesh.uv[v*2+1]); f.col.push(col[v*3],col[v*3+1],col[v*3+2]); f.len.push(len[v]); f.ht.push(k); }
  function edge(a,b){ var lo=Math.min(a,b),hi=Math.max(a,b),key=lo*65536+hi; if(seen[key]) return; seen[key]=1; fi.push(a*2,b*2,b*2+1, a*2,b*2+1,a*2+1); }
  for(var t=0;t<idx.length;t+=3){ edge(idx[t],idx[t+1]); edge(idx[t+1],idx[t+2]); edge(idx[t+2],idx[t]); }
  this.fins=this.upload(f,fi);
  if(opts.plain) this.plain=this.upload({pos:opts.plain.pos,nor:opts.plain.nor,col:opts.plain.col},windCCW(opts.plain));
  this.tris={body:idx.length/3,fins:fi.length/3}; }
function fill(n,v){ var a=new Float32Array(n); for(var i=0;i<n;i++) a[i]=v; return a; }
function windCCW(m){ var idx=Array.prototype.slice.call(m.idx), p=m.pos, n=m.nor; for(var t=0;t<idx.length;t+=3){ var a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
    var ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    var fx=uy*vz-uz*vy,fy=uz*vx-ux*vz,fz=ux*vy-uy*vx, d=fx*(n[a]+n[b]+n[c])+fy*(n[a+1]+n[b+1]+n[c+1])+fz*(n[a+2]+n[b+2]+n[c+2]);
    if(d<0){ var s=idx[t+1]; idx[t+1]=idx[t+2]; idx[t+2]=s; } } return idx; }
Fur.prototype.upload=function(m,idx){ var gl=this.gl,o={n:idx.length};
  function buf(a){ if(!a) return null; var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW); return b; }
  o.a=[[buf(m.pos),3],[buf(m.nor),3],[buf(m.uv),2],[buf(m.col),3],[buf(m.len),1],[buf(m.ht),1]];
  var big=m.pos.length/3>65535; o.type=big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT; if(big&&!gl.getExtension('OES_element_index_uint')) throw new Error('mesh too big');
  o.idx=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,big?new Uint32Array(idx):new Uint16Array(idx),gl.STATIC_DRAW); return o; };
Fur.prototype.bind=function(o,order){ var gl=this.gl; for(var i=0;i<6;i++){ var a=o.a[order?order[i]:i]; if(a&&a[0]){ gl.bindBuffer(gl.ARRAY_BUFFER,a[0]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,a[1],gl.FLOAT,false,0,0); } else { gl.disableVertexAttribArray(i); gl.vertexAttrib4f(i,0,0,0,0); } } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.idx); };
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function norm(a){ var l=Math.hypot(a[0],a[1],a[2]); return [a[0]/l,a[1]/l,a[2]/l]; }
/* s: {eye,target,fov(deg),zoom,yaw,bob,width,height,mode} */
Fur.prototype.draw=function(s){ var gl=this.gl, asp=s.width/s.height, eye=s.eye, tg=s.target||[0,0,0];
  var z=norm([eye[0]-tg[0],eye[1]-tg[1],eye[2]-tg[2]]), x=norm(cross([0,1,0],z)), y=cross(z,x);
  var f=(s.zoom||1)/Math.tan((s.fov||75)*Math.PI/360), zn=0.1, zf=20, P=[f/asp,0,0,0, 0,f,0,0, 0,0,(zf+zn)/(zn-zf),-1, 0,0,2*zf*zn/(zn-zf),0];
  var d=function(a){ return -(a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2]); }, Vm=[x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, d(x),d(y),d(z),1];
  var VP=new Float32Array(16); for(var c=0;c<4;c++) for(var r=0;r<4;r++){ var a=0; for(var k=0;k<4;k++) a+=P[k*4+r]*Vm[c*4+k]; VP[c*4+r]=a; }
  var view3=new Float32Array([x[0],y[0],z[0], x[1],y[1],z[1], x[2],y[2],z[2]]);
  var yw=s.yaw||0, cy=Math.cos(yw), sy=Math.sin(yw), model=new Float32Array([cy,0,-sy, 0,1,0, sy,0,cy]);
  var bt=-0.65*Math.PI/2*this.brush, cb=Math.cos(bt), sb=Math.sin(bt), brush=new Float32Array([1,0,0, 0,cb,sb, 0,-sb,cb]);
  var off=[0,(s.bob||0)+(s.lift||0),0], hmax=0.05*this.maxLength, n=this.shells, mode=s.mode||'all';
  gl.viewport(0,0,s.width,s.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
  if(this.plain){ var q=this.pprog; gl.useProgram(q); gl.uniformMatrix4fv(q.L.uVP,false,VP); gl.uniformMatrix3fv(q.L.uModel,false,model); gl.uniformMatrix3fv(q.L.uView,false,view3); gl.uniform3f(q.L.uOffset,off[0],off[1],off[2]);
    this.bind(this.plain,[0,1,3,2,4,5]); gl.drawElements(gl.TRIANGLES,this.plain.n,this.plain.type,0); }
  var p=this.prog, L=p.L; gl.useProgram(p);
  gl.uniformMatrix4fv(L.uVP,false,VP); gl.uniformMatrix3fv(L.uModel,false,model); gl.uniformMatrix3fv(L.uView,false,view3); gl.uniformMatrix3fv(L.uBrush,false,brush); gl.uniform3f(L.uOffset,off[0],off[1],off[2]);
  gl.uniform1f(L.uHmax,hmax); gl.uniform1f(L.uComb,this.comb); gl.uniform1f(L.uNoiseScale,this.density); gl.uniform1f(L.uSoft,Math.pow(this.smoothness+0.5,2)); gl.uniform1f(L.uMaxAo,this.maxAo); gl.uniform3f(L.uColor,this.color[0],this.color[1],this.color[2]);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.noise); gl.uniform1i(L.uNoise,0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.tex); gl.uniform1i(L.uTex,1);
  // support
  gl.uniform1f(L.uSupport,1); gl.uniform1f(L.uFin,0); gl.uniform1f(L.uH,0); this.bind(this.body); gl.drawElements(gl.TRIANGLES,this.body.n,this.body.type,0);
  gl.uniform1f(L.uSupport,0); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(mode==='all'||mode==='fins'){ gl.uniform1f(L.uFin,1); gl.depthMask(false); gl.disable(gl.CULL_FACE); this.bind(this.fins); gl.drawElements(gl.TRIANGLES,this.fins.n,this.fins.type,0); gl.depthMask(true); gl.enable(gl.CULL_FACE); }
  if(mode==='all'||mode==='shells'){ gl.uniform1f(L.uFin,0); this.bind(this.body); for(var i=0;i<n;i++){ gl.uniform1f(L.uH,hmax*(i+1)/n); gl.drawElements(gl.TRIANGLES,this.body.n,this.body.type,0); } }
  gl.disable(gl.BLEND); };
if(typeof module!=='undefined'&&module.exports) module.exports=Fur; else root.Fur=Fur;
})(this);
