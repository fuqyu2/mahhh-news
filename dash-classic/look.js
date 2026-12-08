/* Mitzy's Dash Home: THE LOOK. Aesthetics only, as a drop-in layer over the engine.
   It touches no controls, physics, routing or game state. It wraps three things the engine already exposes:
     1. Sky.at        -> a richer palette (warmer sun, bluer shade, deeper winter sky). Wind and snow amounts pass through untouched.
     2. Fur.LIGHT     -> Mitzy's key light a touch warmer and brighter, so her black coat reads against the snow.
     3. View.prototype.draw -> the frame is drawn into an offscreen buffer, then finished in one pass:
          colour grade, soft bloom, a gentle far-distance blur, sun glow, big soft snowflakes near the lens,
          edge smoothing, vignette and a little film grain.
   Merge: load this file right after view.js (and look.css after the page's <style>). Nothing else changes.
   Switch off at runtime with DashLook.on=false, or open the page with ?look=0. Tune with DashLook.opt. */
(function(root){
var View=root.View, Sky=root.Sky, Fur=root.Fur;
if(!View||!Sky||!Fur){ if(root.console) console.warn('look.js: load it after view.js'); return; }
var q=(root.location&&root.location.search)||'';
var LOOK=root.DashLook={on:!/[?&]look=0/.test(q),
  tier:'lite',auto:true,opt:{exposure:1.0,contrast:1.22,sat:1.04,warm:0.7,cool:0.35,bloom:0.30,bloomAt:0.84,dof:0.45,vignette:0.30,grain:0.022,flakes:0.8,sunGlow:0.5,fxaa:1,catLight:1.18}};
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function mix(a,b,t){ return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]; }
function mul(a,b){ return [a[0]*b[0],a[1]*b[1],a[2]*b[2]]; }

/* ---------- 1. the palette ---------- */
var baseAt=Sky.at;
Sky.at=function(leg,f,t,off){ var K=baseAt.apply(this,arguments); if(!LOOK.on) return K; var o={}, k; for(k in K) o[k]=K[k];
  var sunny=K.sunny, dusk=clamp((10-K.el)/14,0,1);
  o.sunC=mul(K.sunC,[1.30,1.18,0.98]);                                     // the sun: warm cream, a little stronger
  o.sky=mul(K.sky,[0.86,0.92,1.0]);                                       // light from the sky fills shade with blue
  o.gnd=mul(K.gnd,[0.96,0.93,0.90]);                                       // a warm bounce off the snow
  o.zen=mix(K.zen,[0.24,0.44,0.82],0.55*sunny*(1-dusk));                   // a deeper blue overhead on clear spells
  o.zen=mix(o.zen,[0.36,0.30,0.52],0.35*dusk);                             // and a violet one toward dusk
  o.fog=mix(K.fog,[0.93,0.94,0.96],0.35*(1-K.squall));                     // distance turns to a soft white haze
  o.fog=mix(o.fog,[1.0,0.78,0.60],0.25*dusk*sunny);                        // with a warm band at the horizon late in the day
  o.glow=mix(K.glow,[1.0,0.80,0.55],0.35);
  o.furK=K.furK; return o; };
Sky.at.base=baseAt;

/* ---------- 2. Mitzy's key light ---------- */
var raw=Fur.LIGHT.color;
try{ Object.defineProperty(Fur.LIGHT,'color',{configurable:true,enumerable:true,
  get:function(){ if(!LOOK.on) return raw; var b=LOOK.opt.catLight; return [raw[0]*b*1.03,raw[1]*b,raw[2]*b*0.94]; },
  set:function(v){ raw=v; } }); }catch(e){}

/* ---------- 3. the finishing pass ---------- */
var QUAD_VS='attribute vec2 aP; varying vec2 vU; void main(){ vU=aP*0.5+0.5; gl_Position=vec4(aP,0.,1.); }';
var BLUR_FS=['precision mediump float; uniform sampler2D uT; uniform vec2 uD; varying vec2 vU;',
'void main(){ vec4 c=texture2D(uT,vU)*0.227027;',
'  c+=(texture2D(uT,vU+uD*1.3846)+texture2D(uT,vU-uD*1.3846))*0.316216;',
'  c+=(texture2D(uT,vU+uD*3.2308)+texture2D(uT,vU-uD*3.2308))*0.070270; gl_FragColor=c; }'].join('\n');
var POST_FS=['precision highp float;',
'uniform sampler2D uScene, uBlur, uDepth; uniform vec2 uPx, uSunP; uniform float uT, uHasDepth, uNear, uFar, uSunny, uSnow, uSunVis, uAsp;',
'uniform float uExp, uCon, uSat, uWarm, uCool, uBloom, uBloomAt, uDof, uVig, uGrain, uFlakes, uSunGlow, uFxaa;',
'varying vec2 vU;',
'float luma(vec3 c){ return dot(c,vec3(0.299,0.587,0.114)); }',
'float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }',
'vec3 fxaa(vec2 u){ vec3 m=texture2D(uScene,u).rgb; if(uFxaa<0.5) return m;',
'  vec3 n=texture2D(uScene,u+vec2(0.,uPx.y)).rgb, s=texture2D(uScene,u-vec2(0.,uPx.y)).rgb, e=texture2D(uScene,u+vec2(uPx.x,0.)).rgb, w=texture2D(uScene,u-vec2(uPx.x,0.)).rgb;',
'  float lm=luma(m), ln=luma(n), ls=luma(s), le=luma(e), lw=luma(w); float lo=min(lm,min(min(ln,ls),min(le,lw))), hi=max(lm,max(max(ln,ls),max(le,lw)));',
'  if(hi-lo<max(0.04,hi*0.12)) return m; vec2 dir=normalize(vec2((ls-ln),(le-lw))+1e-5)*uPx;',
'  vec3 a=0.5*(texture2D(uScene,u+dir*0.5).rgb+texture2D(uScene,u-dir*0.5).rgb); return mix(m,a,0.75); }',
'float lin(float d){ float z=d*2.-1.; return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }',
// big soft flakes drifting close to the lens: a few layers of cells, one flake per cell at most
'float flakes(vec2 u){ float a=0.; for(int i=0;i<3;i++){ float fi=float(i), sc=3.5+fi*2.5, sp=0.05+0.035*fi;',
'  vec2 p=vec2(u.x*uAsp,u.y)*sc+vec2(sin(uT*0.31+fi*2.)*0.6+uT*0.06,uT*sp*sc); vec2 c=floor(p), f=fract(p)-0.5; float r=h1(c+fi*17.);',
'  if(r>0.62){ vec2 o=vec2(h1(c+3.1)-0.5,h1(c+7.7)-0.5)*0.55; float rad=0.06+0.10*h1(c+1.3); float d=length(f-o);',
'    a+=smoothstep(rad,rad*0.25,d)*(0.35+0.4*h1(c+9.2))*(1.-fi*0.25); } } return a; }',
'void main(){ vec3 c=fxaa(vU); vec3 b=texture2D(uBlur,vU).rgb;',
'  float z=uHasDepth>0.5?lin(texture2D(uDepth,vU).r):30.;',
'  float far=smoothstep(38.,120.,z)*uDof*(texture2D(uDepth,vU).r>0.9999?0.6:1.);',      // the distance softens, like a long lens
'  c=mix(c,b,far);',
'  vec3 bl=max(b-uBloomAt,0.)/(1.-uBloomAt); c+=bl*bl*uBloom*1.6+bl*uBloom*0.25;',          // soft bloom from the brightest snow, the windows and the sun
'  vec2 sv=vec2((vU.x-uSunP.x)*uAsp,vU.y-uSunP.y); float sd=length(sv);',
'  c+=vec3(1.,0.86,0.62)*uSunVis*uSunny*uSunGlow*(0.30*exp(-sd*5.)+0.10*exp(-sd*1.6));',     // the warmth of the sun across the lens
'  vec2 gv=vec2((1.-vU.x-uSunP.x)*uAsp*0.6,(1.-vU.y)-uSunP.y)*1.;',
'  c+=vec3(0.55,0.75,1.)*uSunVis*uSunny*uSunGlow*0.06*smoothstep(0.09,0.02,length(vec2((vU.x-(1.-uSunP.x))*uAsp,vU.y-(1.-uSunP.y))));',  // one faint ghost
'  c*=uExp;',
'  float l=luma(c); vec3 sh=vec3(0.88,0.97,1.06), hl=vec3(1.04,1.02,0.95);',                // split tone: cool shade, warm light
'  float hk=smoothstep(0.45,0.95,l); c=mix(c,vec3(l)*1.02,hk*0.45*uWarm);',   // highlights settle toward a clean white
'  c*=mix(mix(vec3(1.),sh,uCool),mix(vec3(1.),hl,uWarm*(0.4+0.6*uSunny)),smoothstep(0.25,0.85,l));',
'  c=mix(vec3(luma(c)),c,uSat);',
'  c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),uCon-1.);',                                        // a gentle S-curve
'  c=mix(c,vec3(1.),flakes(vU)*uSnow*uFlakes*0.85);',
'  vec2 v=vU-0.5; c*=1.-uVig*smoothstep(0.25,0.85,dot(v*vec2(uAsp*0.75,1.),v*vec2(uAsp*0.75,1.))*1.6);',
'  c+=(h1(vU*vec2(911.,577.)+fract(uT*7.))-0.5)*uGrain;',
'  gl_FragColor=vec4(c,1.); }'].join('\n');

function Post(gl){ this.gl=gl; this.dt=gl.getExtension('WEBGL_depth_texture')||gl.getExtension('WEBKIT_WEBGL_depth_texture');
  this.blurP=Fur.program(gl,QUAD_VS,BLUR_FS,['aP']); this.postP=Fur.program(gl,QUAD_VS,POST_FS,['aP']);
  this.quad=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.quad); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW); this.w=0; this.h=0; this.ok=true; }
function tex(gl,w,h,fmt,type,filter){ var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,fmt,type,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); return t; }
function fbo(gl,color,depth,isTex){ var f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
  if(depth){ if(isTex) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,depth,0); else gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,depth); } return f; }
Post.prototype.size=function(w,h){ var gl=this.gl; if(w===this.w&&h===this.h) return; this.free(); this.w=w; this.h=h;
  this.color=tex(gl,w,h,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);
  if(this.dt){ this.depth=tex(gl,w,h,gl.DEPTH_STENCIL,this.dt.UNSIGNED_INT_24_8_WEBGL,gl.NEAREST); this.sceneF=fbo(gl,this.color,this.depth,true);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){ gl.deleteFramebuffer(this.sceneF); gl.deleteTexture(this.depth); this.depth=null; this.dt=null; } }
  if(!this.dt){ this.rb=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,this.rb); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_STENCIL,w,h); this.sceneF=fbo(gl,this.color,this.rb,false); }
  this.ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  var bw=Math.max(1,w>>2), bh=Math.max(1,h>>2); this.bw=bw; this.bh=bh; this.bA=tex(gl,bw,bh,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR); this.bB=tex(gl,bw,bh,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);
  this.fA=fbo(gl,this.bA); this.fB=fbo(gl,this.bB); gl.bindFramebuffer(gl.FRAMEBUFFER,null); };
Post.prototype.free=function(){ var gl=this.gl; ['color','depth','bA','bB'].forEach(function(k){ if(this[k]) gl.deleteTexture(this[k]); this[k]=null; },this);
  ['sceneF','fA','fB'].forEach(function(k){ if(this[k]) gl.deleteFramebuffer(this[k]); this[k]=null; },this); if(this.rb){ gl.deleteRenderbuffer(this.rb); this.rb=null; } };
Post.prototype.quadDraw=function(){ var gl=this.gl; for(var i=1;i<8;i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER,this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); };
Post.prototype.blur=function(src,dstF,dx,dy){ var gl=this.gl, p=this.blurP; gl.bindFramebuffer(gl.FRAMEBUFFER,dstF); gl.viewport(0,0,this.bw,this.bh); gl.useProgram(p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,src); gl.uniform1i(p.L.uT,0); gl.uniform2f(p.L.uD,dx,dy); this.quadDraw(); };
Post.prototype.finish=function(G,M,width,height,t){ var gl=this.gl, o=LOOK.opt, K=G.sky, cam=G.cam;
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.depthMask(false);
  // a quarter-size, blurred copy of the frame: the bloom and the soft distance both come from it
  var full=LOOK.tier==='full'; if(full){ this.blur(this.color,this.fA,1.5/this.w,0); this.blur(this.bA,this.fB,0,1/this.bh); this.blur(this.bB,this.fA,1/this.bw,0); this.blur(this.bA,this.fB,0,1/this.bh); }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,width,height); var p=this.postP, L=p.L; gl.useProgram(p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.color); gl.uniform1i(L.uScene,0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.bB); gl.uniform1i(L.uBlur,1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,this.depth||this.bB); gl.uniform1i(L.uDepth,2); gl.uniform1f(L.uHasDepth,this.depth?1:0);
  gl.uniform1f(L.uNear,cam.near||0.6); gl.uniform1f(L.uFar,cam.far||160);
  var e=M.cam.eye, sp=View.project(M,[e[0]+K.sun[0]*500,e[1]+K.sun[1]*500,e[2]+K.sun[2]*500]), vis=sp?clamp(1.4-Math.max(Math.abs(sp[0]-0.5),Math.abs(sp[1]-0.5))*1.2,0,1):0;
  gl.uniform2f(L.uSunP,sp?sp[0]:0.5,sp?1-sp[1]:2); gl.uniform1f(L.uSunVis,vis); gl.uniform1f(L.uSunny,K.sunny); gl.uniform1f(L.uSnow,K.snow); gl.uniform1f(L.uAsp,width/height);
  gl.uniform2f(L.uPx,1/width,1/height); gl.uniform1f(L.uT,t);
  gl.uniform1f(L.uExp,o.exposure); gl.uniform1f(L.uCon,o.contrast); gl.uniform1f(L.uSat,o.sat); gl.uniform1f(L.uWarm,o.warm); gl.uniform1f(L.uCool,o.cool); gl.uniform1f(L.uBloom,full?o.bloom:0); gl.uniform1f(L.uBloomAt,o.bloomAt);
  gl.uniform1f(L.uDof,full?o.dof:0); gl.uniform1f(L.uVig,o.vignette); gl.uniform1f(L.uGrain,o.grain); gl.uniform1f(L.uFlakes,o.flakes); gl.uniform1f(L.uSunGlow,o.sunGlow); gl.uniform1f(L.uFxaa,o.fxaa);
  this.quadDraw(); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); };

/* tiers: it starts light (grade, vignette, near snow: one cheap pass) so the first frames come at once,
   steps up to full (bloom and the soft distance) once the frame rate has held for a few seconds,
   and steps back down if the device struggles. Pin it with DashLook.auto=false and DashLook.tier='full' or 'lite'. */
var gov={last:0,n:0,acc:0,good:0,bad:0,since:0};
function govern(t){ if(!LOOK.auto) return; if(gov.last){ var dt=t-gov.last; if(dt>0&&dt<1){ gov.acc+=dt; gov.n++; } } gov.last=t;
  if(gov.acc<1.5) return; var fps=gov.n/gov.acc; gov.acc=0; gov.n=0;
  if(fps>=52){ gov.good++; gov.bad=0; } else if(fps<40){ gov.bad++; gov.good=0; } else { gov.good=0; gov.bad=0; }
  if(LOOK.tier==='lite'&&gov.good>=2){ LOOK.tier='full'; gov.good=0; }
  else if(LOOK.tier==='full'&&gov.bad>=2){ LOOK.tier='lite'; gov.bad=0; gov.good=-6; } }
LOOK.govern=gov;
var baseDraw=View.prototype.draw;
View.prototype.draw=function(G,width,height,t,shells){ if(!LOOK.on||this.lookBroken) return baseDraw.apply(this,arguments); var gl=this.gl;
  try{ if(!this.post) this.post=new Post(gl); this.post.size(width,height); }catch(err){ this.lookBroken=true; console.warn('look.js off:',err); return baseDraw.apply(this,arguments); }
  if(!this.post.ok){ this.lookBroken=true; return baseDraw.apply(this,arguments); }
  govern(t); gl.bindFramebuffer(gl.FRAMEBUFFER,this.post.sceneF); var M=baseDraw.apply(this,arguments); this.post.finish(G,M,width,height,t); return M; };
View.prototype.draw.base=baseDraw;
})(this);
