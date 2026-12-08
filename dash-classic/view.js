/* Draws Mitzy's Dash Home: the street in daylight and snow, Mitzy in fur, and the things in her way.
   WebGL1, no libraries. The fur and her face come from ../fur; the street is built by street.js, a piece at a time. */
(function(root){
var Fur=root.Fur, MitzyParts=root.Mitzy, Street=root.Street, Dash=root.Dash;
var FLOOR=Street.FLOOR, CH=Street.CH, NOPAW=new Float32Array(16), I4=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
var FOG=[0.80,0.86,0.93], SUN=(function(){ var d=[-0.42,0.74,-0.30], l=Math.hypot(d[0],d[1],d[2]); return [d[0]/l,d[1]/l,d[2]/l]; })();
var VS=['attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute float aGloss;','uniform mat4 uVP, uBone; uniform mat3 uModel;','varying vec3 vP, vN, vCol; varying float vGloss;',
'void main(){ vec3 p=(uBone*vec4(aPos,1.)).xyz; vP=p; vN=(uBone*vec4(aNor,0.)).xyz; vCol=aCol; vGloss=aGloss; gl_Position=uVP*vec4(uModel*p,1.); }'].join('\n');
var NOISE=['float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
'float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }'].join('\n');
var FS=['precision highp float;','uniform vec3 uEye, uSun, uSunC, uSky, uGnd, uFog, uTint; uniform vec2 uFogR, uCloudOff; uniform float uAlpha, uPatch, uSunny, uTime; uniform sampler2D uTex;','varying vec3 vP, vN, vCol; varying float vGloss;',NOISE,
'void main(){',
'  vec3 base=vCol*mix(vec3(1.),uTint,step(2.97,vCol.r+vCol.g+vCol.b)); vec3 N=normalize(vN), V=normalize(uEye-vP); if(dot(N,V)<0.) N=-N;',
'  vec2 cp=vP.xz*0.035+uCloudOff; float cs=1.-0.72*uPatch*smoothstep(0.42,0.68,0.65*vn(cp)+0.35*vn(cp*2.3+7.1));',   // the shadows of clouds passing over
'  float ndl=max(dot(N,uSun),0.)*cs; vec3 col;',
'  if(vGloss>9.5){ vec4 t=texture2D(uTex,vCol.xy); if(t.a<0.5) discard; col=t.rgb*(0.80+0.20*ndl); }',
'  else if(vGloss>1.5){ col=base; }',                                                                   // glowing: a lit window, a headlamp
'  else { vec3 amb=mix(uGnd,uSky,N.y*0.5+0.5); col=base*(amb+uSunC*ndl); if(vGloss>0.5){ col+=vec3(0.03,0.035,0.05)*pow(1.-max(dot(N,V),0.),2.);',
'    vec3 g=floor(vP*26.); float r=h2(g.xz+g.y*7.3); if(r>0.988){ float tw=pow(max(0.,sin(r*90.+dot(uEye,vec3(1.3,0.7,1.1))*3.+uTime*0.8)),12.); col+=vec3(1.,0.97,0.9)*tw*uSunny*cs*N.y*0.9; } } }',   // sun glinting on the snow
'  float f=smoothstep(uFogR.x,uFogR.y,length(uEye-vP)); col=mix(col,uFog,f);',
'  gl_FragColor=vec4(col*uAlpha,uAlpha); }'].join('\n');
/* the sky: a fullscreen pass that works out where each pixel looks */
var SKY_VS='attribute vec2 aP; varying vec2 vS; void main(){ vS=aP; gl_Position=vec4(aP,0.99999,1.); }';
var SKY_FS=['precision highp float;','uniform vec3 uX, uY, uZ, uFog, uZen, uSun, uGlow; uniform float uF, uAsp, uSunny, uCloud, uTime; uniform vec2 uCloudOff; varying vec2 vS;',NOISE,
'void main(){ vec3 d=normalize(uX*vS.x*uAsp/uF+uY*vS.y/uF-uZ); float e=d.y;',
'  vec3 col=mix(uFog,uZen,smoothstep(-0.02,0.5,e));',
'  vec2 q=d.xz/(max(e,0.02)+0.25)*1.4+uCloudOff*3.; float c=smoothstep(0.35,0.85,0.6*vn(q)+0.4*vn(q*2.7+3.1))*smoothstep(0.0,0.12,e);',      // soft clouds
'  col=mix(col,mix(vec3(0.96,0.97,0.99),uFog,0.35+0.4*uCloud),c*(0.35+0.55*uCloud));',
'  float sd=max(dot(d,uSun),0.); col+=uGlow*(pow(sd,900.)*1.6+pow(sd,40.)*0.25+pow(sd,5.)*0.08)*uSunny*(1.-c*0.7);',
'  gl_FragColor=vec4(col,1.); }'].join('\n');
/* falling snow: points that wrap round a box that travels with the camera */
var SNOW_VS=['attribute vec4 aSeed; uniform mat4 uVP; uniform mat3 uModel; uniform vec3 uCenter, uWind, uEye; uniform float uBox, uT, uDens, uPx; uniform vec2 uFogR; varying float vA;',
'void main(){ vec3 b=vec3(uBox,uBox*0.55,uBox); vec3 p=aSeed.xyz*b+uWind*uT+vec3(0.35*sin(uT*1.3+aSeed.w*61.),-(0.9+0.6*aSeed.w)*uT,0.35*cos(uT*1.1+aSeed.w*37.));',
'  p=mod(p-uCenter+b*0.5,b)-b*0.5+uCenter; vec4 cp=uVP*vec4(uModel*p,1.); gl_Position=cp; float dist=length(p-uEye);',
'  vA=step(aSeed.w,uDens)*(1.-smoothstep(uFogR.x*0.4,uFogR.y*0.6,dist)); gl_PointSize=clamp(0.06*uPx/cp.w,1.,10.); }'].join('\n');
var SNOW_FS='precision mediump float; varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; float r=dot(c,c); if(r>0.25||vA<0.01) discard; float a=vA*smoothstep(0.25,0.05,r)*0.9; gl_FragColor=vec4(vec3(1.,1.,1.)*a,a); }';
function mat(x,y,z,yaw,roll,sc){ var c=Math.cos(yaw), n=Math.sin(yaw), cr=Math.cos(roll||0), sr=Math.sin(roll||0); sc=sc||1; return new Float32Array([c*cr*sc,sr*sc,-n*cr*sc,0, -c*sr*sc,cr*sc,n*sr*sc,0, n*sc,0,c*sc,0, x,y,z,1]); }
function mul4(a,b){ var o=new Float32Array(16); for(var c=0;c<4;c++) for(var r=0;r<4;r++){ var v=0; for(var k=0;k<4;k++) v+=a[k*4+r]*b[c*4+k]; o[c*4+r]=v; } return o; }
function blobM(x,z,yaw,sx,sz,y){ var cy=Math.cos(yaw), sy=Math.sin(yaw); return new Float32Array([cy*sx,0,-sy*sx,0, 0,1,0,0, sy*sz,0,cy*sz,0, x,(y===undefined?FLOOR:y)+0.008,z,1]); }
/* the sheet of sign faces, painted once */
function paintSigns(signs){ var cv=document.createElement('canvas'), S=Street.SHEET; cv.width=cv.height=S; var g=cv.getContext('2d'); g.clearRect(0,0,S,S); g.textAlign='center'; g.textBaseline='middle';
  function fit(text,font,px,maxW){ g.font=font.replace('%',px); while(g.measureText(text).width>maxW&&px>20){ px-=2; g.font=font.replace('%',px); } }
  signs.list.forEach(function(e){ var x=e.x, y=e.y, w=e.w, h=e.h, cx=x+w/2, cy=y+h/2;
    if(e.style==='blade'){ g.fillStyle='#0b6a3a'; g.fillRect(x,y,w,h); g.strokeStyle='#fff'; g.lineWidth=5; g.strokeRect(x+7,y+7,w-14,h-14); g.fillStyle='#fff'; fit(e.text,'700 %px Arial, Helvetica, sans-serif',74,w-44); g.fillText(e.text,cx,cy+3); }
    else if(e.style==='park'){ g.fillStyle='#55331b'; g.fillRect(x,y,w,h); g.strokeStyle='#f1e2bd'; g.lineWidth=6; g.strokeRect(x+10,y+10,w-20,h-20); g.fillStyle='#f6e9c8'; fit(e.text,'700 %px Georgia, serif',72,w-56); g.fillText(e.text,cx,cy-(e.sub?24:0)); if(e.sub){ g.font='italic 34px Georgia, serif'; g.fillText(e.sub,cx,cy+48); } }
    else if(e.style==='gate'){ g.fillStyle='#16171b'; g.fillRect(x,y,w,h); g.fillStyle='#efe6cf'; fit(e.text,'700 %px Georgia, serif',74,w-60); g.fillText(e.text,cx,cy+2); }
    else if(e.style==='stop'){ var r=w/2-6; g.beginPath(); for(var i=0;i<8;i++){ var a=Math.PI/8+i*Math.PI/4; g[i?'lineTo':'moveTo'](cx+r*Math.cos(a),cy+r*Math.sin(a)); } g.closePath(); g.fillStyle='#fff'; g.fill(); g.beginPath(); r-=10; for(i=0;i<8;i++){ a=Math.PI/8+i*Math.PI/4; g[i?'lineTo':'moveTo'](cx+r*Math.cos(a),cy+r*Math.sin(a)); } g.closePath(); g.fillStyle='#c5261c'; g.fill(); g.fillStyle='#fff'; g.font='700 72px Arial, Helvetica, sans-serif'; g.fillText('STOP',cx,cy+4); }
    else if(e.style==='marble'){ g.fillStyle='#e8e5df'; g.fillRect(x,y,w,h); g.fillStyle='#3c3a37'; fit(e.text,'600 %px Georgia, serif',60,w-50); g.fillText(e.text,cx,cy+2); }
    else if(e.style==='lib'){ g.fillStyle='#173a2a'; g.fillRect(x,y,w,h); g.fillStyle='#f3ecd8'; fit(e.text,'700 %px Georgia, serif',64,w-40); g.fillText(e.text,cx,cy+3); }
    else if(e.style==='art'){ var b2=e.text==='banner2'; g.fillStyle=b2?'#d9cdb0':'#ddd2b6'; g.fillRect(x,y,w,h); g.strokeStyle=b2?'#7b2a22':'#2b3d6b'; g.lineWidth=12; g.strokeRect(x+12,y+12,w-24,h-24); g.lineWidth=4; g.strokeRect(x+30,y+30,w-60,h-60);
      g.fillStyle=b2?'#2b3d6b':'#7b2a22'; g.beginPath(); g.arc(cx,cy-18,46,0,7); g.fill(); g.fillStyle='#ddd2b6'; g.beginPath(); g.arc(cx,cy-18,30,0,7); g.fill(); g.fillStyle=b2?'#7b2a22':'#2b3d6b'; g.fillRect(cx-60,cy+50,120,10); g.fillRect(cx-44,cy+70,88,8); g.fillRect(cx-52,cy+88,104,8); }
    else if(e.style==='mcd'){ g.fillStyle='#d81f1f'; g.fillRect(x,y,w,h); g.fillStyle='#ffc72c'; g.font='700 150px Arial, Helvetica, sans-serif'; g.fillText('M',cx,cy-28); fit(e.text,'700 %px Arial, Helvetica, sans-serif',58,w-40); g.fillStyle='#fff'; g.fillText(e.text,cx,cy+78); } });
  return cv; }
/* a: {meta, bin, noise, coat} */
function View(gl,a,game){ this.gl=gl; this.fur=new Fur(gl,MitzyParts.parse(a.bin,a.meta),a.noise,a.coat,{noiseScale:a.meta.noiseScale}); var ex=this.ex=new MitzyParts.Extras(gl,a.meta); ex.room=null;
  this.prog=Fur.program(gl,VS,FS,['aPos','aNor','aCol','aGloss']); this.chunks={}; this.setGame(game);
  this.skyP=Fur.program(gl,SKY_VS,SKY_FS,['aP']); this.tri=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.tri); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  this.snowP=Fur.program(gl,SNOW_VS,SNOW_FS,['aSeed']); var NS=this.nSnow=3000, sd=new Float32Array(NS*4); for(var i=0;i<NS*4;i++) sd[i]=Math.random(); this.flakes=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.flakes); gl.bufferData(gl.ARRAY_BUFFER,sd,gl.STATIC_DRAW);
  var P=Street.props(), o=Street.geo(), R=this.R={}, self=this; Object.keys(P).forEach(function(k){ var p=P[k], st=o.pos.length/3, i0=o.idx.length; o.pos=o.pos.concat(p.pos); o.nor=o.nor.concat(p.nor); o.col=o.col.concat(p.col); o.gl=o.gl.concat(p.gl); p.idx.forEach(function(j){ o.idx.push(j+st); }); R[k]=[i0,p.idx.length]; });
  this.props=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx);
  Fur.LIGHT.cone=[Math.cos(52*Math.PI/180),Math.cos(28*Math.PI/180)]; Fur.LIGHT.color=[1.0,0.97,0.92];
  var one=function(r,g,b){ return Fur.texture(gl,{data:new Uint8Array([r,g,b,255]),width:1,height:1},false,false); }; this.coats={tux:one(20,18,18),spidey:one(128,123,116),floofy:one(242,238,230)}; }
/* a friend's painted coat (fur/coat_*.jpg), when it has arrived */
View.prototype.setCoat=function(name,img){ this.coats[name]=Fur.texture(this.gl,img,false,false); };
/* a new leg: a new street, its signs, and the cut under its bridge if it has one */
View.prototype.setGame=function(game){ var gl=this.gl, self=this; if(this.street&&this.street.path===game.path) return; Object.keys(this.chunks).forEach(function(k){ self.drop(k); });
  if(this.sheet) gl.deleteTexture(this.sheet); if(this.cut){ this.cut.a.forEach(function(x){ if(x) gl.deleteBuffer(x[0]); }); gl.deleteBuffer(this.cut.idx); this.cut=null; } if(this.holeB){ gl.deleteBuffer(this.holeB); this.holeB=null; }
  this.street=game.path.leg.inside?new root.DashLibrary(game.path):new Street(game.path);   // part D: a room of the library is built whole (library.js)
  this.sheet=Fur.texture(gl,paintSigns(this.street.signs),false,true); this.started=false;
  var h=this.street.hole(); if(h){ var o=this.street.trenchGeo(); this.cut=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx); var v=[]; h.forEach(function(q){ [0,1,2,0,2,3].forEach(function(i){ v.push(q[i][0],FLOOR+0.2,q[i][1]); }); }); this.holeN=v.length/3; this.holeB=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.holeB); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW); } };
View.prototype.drop=function(k){ var gl=this.gl, b=this.chunks[k]; b.a.forEach(function(x){ if(x) gl.deleteBuffer(x[0]); }); gl.deleteBuffer(b.idx); delete this.chunks[k]; };
View.prototype.chunk=function(c){ var gl=this.gl, o=this.street.build(c); this.chunks[c]=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx); };
/* keep the pieces of street near her built, one new piece a frame at most, and let go of the ones far behind */
View.prototype.stream=function(s,all){ var gl=this.gl, st=this.street; if(st.whole){ if(!this.chunks[0]) this.chunk(0); return [0,0]; } st=this.street; var cur=Math.floor((s-st.path.s0)/CH), lo=Math.max(0,cur-1), hi=Math.min(st.nCh-1,cur+6), c, self=this;
  for(c=lo;c<=hi;c++) if(!this.chunks[c]){ this.chunk(c); if(!all) break; }
  Object.keys(this.chunks).forEach(function(k){ if(+k<lo-1||+k>hi+1) self.drop(k); }); return [lo,hi]; };
View.prototype.draw=function(G,width,height,t,shells){ var gl=this.gl, ex=this.ex, fur=this.fur, cam=G.cam, C=G.cat, self=this, path=G.path, K=G.sky;
  var hx=cam.eye[0]-C.pos[0], hz=cam.eye[2]-C.pos[2], hl=Math.hypot(hx,hz)||1; hx/=hl; hz/=hl;                                        // her key light comes from over the camera's shoulder
  Fur.aim([C.pos[0],C.pos[1]+0.25,C.pos[2]],[C.pos[0]+hx*1.8-hz*1.2,C.pos[1]+8.2,C.pos[2]+hz*1.8+hx*1.2]); var fk=K.furK, gw=K.glow; Fur.LIGHT.color=[fk*(0.82+0.18*gw[0]),fk*(0.80+0.17*gw[1]),fk*(0.78+0.14*gw[2])];
  var M=fur.frame({eye:cam.eye,target:cam.target,fov:90,zoom:cam.zoom,near:cam.near,far:cam.far,width:width,height:height,time:t});
  var p=this.prog, L=p.L, range=this.stream(C.s,!this.started); this.started=true; var co=[K.wind[0]*G.t*0.006,K.wind[2]*G.t*0.006];
  // the sky first, behind everything
  var sp=this.skyP, SL=sp.L, mc=M.cam; gl.useProgram(sp); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); for(var ai=1;ai<8;ai++) gl.disableVertexAttribArray(ai); gl.bindBuffer(gl.ARRAY_BUFFER,this.tri); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.uniform3fv(SL.uX,mc.x); gl.uniform3fv(SL.uY,mc.y); gl.uniform3fv(SL.uZ,mc.z); gl.uniform1f(SL.uF,mc.f); gl.uniform1f(SL.uAsp,mc.asp); gl.uniform3fv(SL.uFog,K.fog); gl.uniform3fv(SL.uZen,K.zen); gl.uniform3fv(SL.uSun,K.sun); gl.uniform3fv(SL.uGlow,K.glow);
  gl.uniform1f(SL.uSunny,K.sunny); gl.uniform1f(SL.uCloud,K.cloud); gl.uniform2f(SL.uCloudOff,co[0],co[1]); gl.drawArrays(gl.TRIANGLES,0,3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  gl.useProgram(p); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(L.uVP,false,M.VP); gl.uniformMatrix3fv(L.uModel,false,M.model); gl.uniform3fv(L.uEye,M.eyeObj); gl.uniform3fv(L.uSun,K.sun); gl.uniform3fv(L.uSunC,K.sunC); gl.uniform3fv(L.uSky,K.sky); gl.uniform3fv(L.uGnd,K.gnd);
  gl.uniform3fv(L.uFog,K.fog); gl.uniform2fv(L.uFogR,K.fogR); gl.uniform2f(L.uCloudOff,co[0],co[1]); gl.uniform1f(L.uPatch,K.inside?0:0.35+0.65*Math.min(1,K.cloud*2.5)*(1-Math.max(0,(K.cloud-0.7)/0.25))); gl.uniform1f(L.uSunny,K.sunny); gl.uniform1f(L.uTime,t); gl.uniform3f(L.uTint,1,1,1); gl.uniform1f(L.uAlpha,1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.sheet); gl.uniform1i(L.uTex,0);
  var pb=this.props, R=this.R; function prop(k,m){ gl.uniformMatrix4fv(L.uBone,false,m); gl.drawElements(gl.TRIANGLES,R[k][1],pb.type,R[k][0]*pb.ib); }
  var cut=this.cut&&this.holeB&&Math.abs(this.street.trench[0]-C.s)<90;
  if(cut){ gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS,1,0xff); gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE); gl.colorMask(false,false,false,false); gl.depthMask(false);
    for(var ai=0;ai<8;ai++) gl.disableVertexAttribArray(ai); gl.bindBuffer(gl.ARRAY_BUFFER,this.holeB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0); gl.vertexAttrib3f(1,0,1,0); gl.vertexAttrib3f(2,1,1,1); gl.vertexAttrib1f(3,0);
    gl.uniformMatrix4fv(L.uBone,false,I4); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES,0,this.holeN); gl.enable(gl.DEPTH_TEST); gl.colorMask(true,true,true,true); gl.depthMask(true); gl.stencilFunc(gl.NOTEQUAL,1,0xff); gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP); }
  Fur.bind(gl,pb); if(!path.leg.inside) prop('ground',mat(Math.round(C.pos[0]/8)*8,FLOOR-0.002,Math.round(C.pos[2]/8)*8,0));
  gl.uniformMatrix4fv(L.uBone,false,I4); for(var c=range[0];c<=range[1];c++){ var b=this.chunks[c]; if(b){ Fur.bind(gl,b); gl.drawElements(gl.TRIANGLES,b.n,b.type,0); } }
  if(cut){ gl.disable(gl.STENCIL_TEST); Fur.bind(gl,this.cut); gl.drawElements(gl.TRIANGLES,this.cut.n,this.cut.type,0); }
  Fur.bind(gl,pb);
  (this.street.doors||[]).forEach(function(d){ var op=1-Math.min(1,Math.max(0,(Math.hypot(C.pos[0]-d.x,C.pos[2]-d.z)-2.6)/3.4)); op=op*op*(3-2*op); [-1,1].forEach(function(sd){ prop('gdoor',mat(d.x+sd*(0.86+op*1.75)*Math.cos(d.yaw),FLOOR,d.z-sd*(0.86+op*1.75)*Math.sin(d.yaw),d.yaw)); }); });   // part D: the back doors slide open as she comes
  G.ridges.forEach(function(rs){ if(Math.abs(rs-C.s)>70) return; var a=path.at(rs); prop('ridge',mat(a.x,FLOOR,a.z,Math.atan2(a.tx,a.tz))); });
  var kids=G.geese.kind==='kids';
  if(kids){ G.geese.list.forEach(function(g){ var wad=Math.sin(g.walk*9+g.i)*0.09*Math.min(1,G.geese.v*2), y=FLOOR+Math.abs(Math.sin(g.walk*9+g.i))*0.04+Math.max(0,Math.sin((0.6-g.honk)/0.6*Math.PI))*(g.honk>0?0.12:0); gl.uniform3fv(L.uTint,g.tint); prop('kid',mat(g.x,y,g.z,g.yaw,wad)); }); gl.uniform3f(L.uTint,1,1,1);
    var gd=G.geese, ga=path.at(gd.s+1.6), gs=gd.dir>0?-1:1, gxz=path.xz(gd.s+1.6,gs*3.65); prop('guard',mat(gxz[0],FLOOR,gxz[1],Math.atan2(-gs*ga.tz,gs*ga.tx),0)); }
  else G.geese.list.forEach(function(g){ var wad=Math.sin(g.walk*9+g.i)*0.13*Math.min(1,G.geese.v*2), up=Math.min(1,g.y/0.5), sc=1+(g.honk>0?0.10*Math.sin((0.6-g.honk)/0.6*Math.PI):0), y=FLOOR+g.y+Math.abs(Math.sin(g.walk*9+g.i))*0.03;
    prop('goose',mat(g.x,y,g.z,g.yaw,wad*(1-up),sc)); var fl=up>0.02||g.honk>0?0.9*Math.sin(t*22+g.i)*Math.max(up,0.5):-1.2; if(fl>-1.1){ prop('wing',mat(g.x,y+0.44,g.z,g.yaw,fl)); prop('wing',mat(g.x,y+0.44,g.z,g.yaw+Math.PI,fl)); } });
  var FR=(G.friends||[]).filter(function(f){ return !f.far; });   // part C: the friends who tag along (friends.js)
  FR.forEach(function(f){ if(f.kind==='goose'){ var wad=Math.sin(f.walk*9)*0.13*Math.min(1,(f.v||0)*0.8)*(1-Math.min(1,f.flap||0)), gy=FLOOR+f.y+Math.abs(Math.sin(f.walk*9))*0.03*Math.min(1,(f.v||0)); prop('goose',mat(f.x,gy,f.z,f.yaw,wad));
      var gf=(f.flap||0)>0.02?0.9*Math.sin(t*22)*Math.max(f.flap,0.5):-1.2; if(gf>-1.1){ prop('wing',mat(f.x,gy+0.44,f.z,f.yaw,gf)); prop('wing',mat(f.x,gy+0.44,f.z,f.yaw+Math.PI,gf)); } }
    else if(f.fry>0.01&&f.cat&&f.cat.headM) prop('fry',mul4(f.cat.headM,mat(0.075,0.69,0.862,0,-0.35,f.fry))); });
  var V=G.plow; if(V){ prop(V.kind==='fire'?'fire':'plow',mat(V.x,FLOOR+0.012*Math.sin(t*31),V.z,V.yaw));
    if(V.kind==='fire'){ var cy=Math.cos(V.yaw), sy=Math.sin(V.yaw); [-0.55,0.55].forEach(function(lx,i){ var on=Math.sin(t*9+i*Math.PI)>0; gl.uniform3fv(L.uTint,on?[1.0,0.12,0.08]:[0.35,0.05,0.05]); prop('beacon',mat(V.x+lx*cy+1.55*sy,FLOOR+2.12,V.z-lx*sy+1.55*cy,V.yaw)); }); gl.uniform3f(L.uTint,1,1,1); } }
  if(G.box.kind==='box') prop('box',mat(G.box.x,FLOOR,G.box.z,G.box.yaw));
  var PG=G.pigeons; if(PG&&!PG.gone){ var pa=path.at(PG.s), fy=Math.atan2(pa.tx,pa.tz); PG.list.forEach(function(b){ var fl=b.flap&&b.y>0.01, yaw=fl?fy:b.yaw, y=FLOOR+b.y+(fl?0:Math.max(0,Math.sin(b.peck*2.6+b.i))*0.025); prop('pigeon',mat(b.x,y,b.z,yaw,fl?0:Math.sin(b.peck*1.3+b.i)*0.08,1.4));
    if(fl){ var w=0.9*Math.sin(t*34+b.i*1.7); prop('pwing',mat(b.x,y+0.24,b.z,yaw,w,1.4)); prop('pwing',mat(b.x,y+0.24,b.z,yaw+Math.PI,w,1.4)); } }); }
  // part B: the kids who chase her, the snowballs (and the lumps they burst into), the pickup and the bus
  var CH=G.chase; if(CH) CH.kids.forEach(function(k){ var wad=Math.sin(k.walk*9+k.i)*0.09*Math.min(1,k.v/2), y=FLOOR+Math.abs(Math.sin(k.walk*9+k.i))*0.05*Math.min(1,k.v/2)-0.2*(k.crouch||0); gl.uniform3fv(L.uTint,k.tint); prop('kid',mat(k.x,y,k.z,k.yaw,wad)); }); gl.uniform3f(L.uTint,1,1,1);
  (G.balls||[]).forEach(function(b){ var a=path.at(b.s); prop('snowball',mat(b.x,FLOOR+b.r*0.96,b.z,Math.atan2(a.tx,a.tz),-b.dir*b.a,b.held?Math.min(0.62,b.r*0.8):b.r)); });
  (G.puffs||[]).forEach(function(q){ var k=1-q.t/q.T; if(k>0.02) prop('snowball',mat(q.x,q.y,q.z,q.t*3,q.t*2,q.r*k)); });
  var CR=G.car; if(CR) prop(CR.kind,mat(CR.x,FLOOR+0.012*Math.sin(t*27)*Math.min(1,CR.v),CR.z,CR.yaw));
  var TR=G.train; if(TR&&TR.on){ var ta=G.trainAt, ty=Math.atan2(ta.tz,-ta.tx); for(var ci=0;ci<4;ci++){ var u=TR.pos-ci*6.15; if(u<-75||u>75) continue; prop('train',mat(ta.x+ta.tz*u,FLOOR-2.95+0.01*Math.sin(t*23+ci),ta.z-ta.tx*u,ty)); } }
  // on the snow: her prints, the prints that show the way, the ring under the finger, and soft shadows
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2,-2);
  gl.uniform3f(L.uTint,0.36,0.44,0.60); G.prints.forEach(function(pr){ var a=Math.max(0,1-(G.t-pr.t)/16)*0.55; if(a<0.02) return; gl.uniform1f(L.uAlpha,a); prop('paw',mat(pr.x,FLOOR+0.006,pr.z,pr.yaw,0,1.25)); });
  if(G.hintW>0.01){ gl.uniform3f(L.uTint,0.86,0.52,0.10); G.hints().forEach(function(q,i){ var a=G.hintW*(0.45+0.45*Math.sin(t*3.2-i*0.75)); if(a<0.02) return; gl.uniform1f(L.uAlpha,Math.min(1,a)); prop('paw',mat(q[0],FLOOR+0.007,q[1],q[2],0,2.3)); }); }
  if(G.box.kind==='sun'&&!G.box.done&&Math.abs(G.box.s-C.s)<60){ gl.blendFunc(gl.DST_COLOR,gl.ZERO); gl.uniform3f(L.uTint,1,1,1); gl.uniform1f(L.uAlpha,1); prop('sun',mat(G.box.x,FLOOR+0.009,G.box.z,0.3)); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); }
  if(CR&&CR.phase==='wait'){ var sp=G.seat(CR), pul=0.5+0.5*Math.sin(t*5); gl.blendFunc(gl.ONE,gl.ONE); gl.uniform3f(L.uTint,1,1,1); gl.uniform1f(L.uAlpha,0.55+0.4*pul); prop('glow',mat(sp[0],sp[1]+0.02,sp[2],CR.yaw,0,1.2+0.35*pul)); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); }   // where she hops on
  gl.uniform3f(L.uTint,1,1,1); if(G.finger&&G.state==='play'){ gl.uniform1f(L.uAlpha,0.9); prop('ring',mat(G.finger[0],FLOOR+0.008,G.finger[1],0,0,1.25+0.14*Math.sin(t*7))); }
  gl.uniform1f(L.uAlpha,1);
  var pp=ex.pp, Rx=ex.R, ib=ex.plain.ib; ex.common(pp,M); Fur.light(gl,pp); gl.uniform3fv(pp.L.uEye,M.eyeObj); Fur.bind(gl,ex.plain); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function shadow(m,a){ gl.uniform1f(pp.L.uAlpha,a); gl.uniformMatrix4fv(pp.L.uBone,false,m); gl.drawElements(gl.TRIANGLES,Rx.blob-Rx.nose,ex.plain.type,Rx.nose*ib); }
  var ca=Math.max(0,1-(C.pos[1]-C.ground)/0.9)*0.75; if(ca>0.02&&!C.free) shadow(blobM(C.pos[0],C.pos[2],C.yaw,0.40,0.62,C.ground),ca);
  G.geese.list.forEach(function(g){ shadow(blobM(g.x,g.z,g.yaw,0.3,0.44),0.6*Math.max(0.25,1-g.y/2)); }); if(G.plow) shadow(blobM(G.plow.x,G.plow.z,G.plow.yaw,1.75,3.3),0.7); if(G.box.kind==='box') shadow(blobM(G.box.x,G.box.z,G.box.yaw,0.9,0.9),0.6);
  if(PG&&!PG.gone) PG.list.forEach(function(b){ shadow(blobM(b.x,b.z,0,0.14,0.2),0.5*Math.max(0.2,1-b.y/1.5)); });
  FR.forEach(function(f){ if(f.kind==='goose') shadow(blobM(f.x,f.z,f.yaw,0.3,0.44),0.6*Math.max(0.2,1-f.y/2.5)); else if(f.cat){ var fc=f.cat; if(!fc.free||fc.leap) shadow(blobM(fc.pos[0],fc.pos[2],fc.yaw,0.36,0.56,fc.leap?FLOOR:fc.ground),0.7*Math.max(0,1-(fc.pos[1]-(fc.leap?FLOOR:fc.ground))/1.2)); } });
  if(CH) CH.kids.forEach(function(k){ shadow(blobM(k.x,k.z,0,0.3,0.3),0.55); }); (G.balls||[]).forEach(function(b){ shadow(blobM(b.x,b.z,0,b.r*1.15,b.r*1.15),0.6); }); if(CR) shadow(blobM(CR.x,CR.z,CR.yaw,CR.k.half*1.15,(CR.k.front-CR.k.tail)*0.55),0.65); if(kids){ var gd2=G.geese, gx2=path.xz(gd2.s+1.6,(gd2.dir>0?-1:1)*3.65); shadow(blobM(gx2[0],gx2[1],0,0.5,0.5),0.55); }
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.uniform1f(pp.L.uAlpha,1); gl.disable(gl.BLEND); gl.depthMask(true);
  // Mitzy: her crown and nose, her eyes, her coat, her whiskers
  var crown=new Float32Array(C.headM); gl.uniformMatrix4fv(pp.L.uBone,false,crown); gl.drawElements(gl.TRIANGLES,Rx.crown-Rx.shadow,ex.plain.type,Rx.shadow*ib);
  gl.uniformMatrix4fv(pp.L.uBone,false,C.headM); gl.drawElements(gl.TRIANGLES,Rx.nose-Rx.crown,ex.plain.type,Rx.crown*ib);
  pp=ex.ep; ex.common(pp,M); Fur.bind(gl,ex.eyes); gl.uniform1f(pp.L.uLit,1); gl.uniformMatrix4fv(pp.L.uBone,false,C.headM); gl.uniform1f(pp.L.uLid,G.lid||0);
  for(var k=0;k<ex.eyeRanges.length;k++){ var r=ex.eyeRanges[k]; gl.uniform1f(pp.L.uSide,r[2]); gl.uniform2f(pp.L.uGaze,0,0); gl.drawElements(gl.TRIANGLES,r[1],ex.eyes.type,r[0]*2); }
  gl.enable(gl.CULL_FACE); fur.coat(M,{bones:C.rows,fluff:C.fluff,shells:shells});
  if(ex.hairs){ pp=ex.wp; ex.common(pp,M); gl.uniform2f(pp.L.uPx,2/M.width,2/M.height); gl.uniform1f(pp.L.uW,Math.max(1,height/900)); gl.uniform1f(pp.L.uLit,1); gl.uniform4fv(pp.L.uPaw,NOPAW);
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); Fur.bind(gl,ex.hairs); gl.uniform4fv(pp.L.uB,C.rows); gl.drawElements(gl.TRIANGLES,ex.hairs.n,ex.hairs.type,0); gl.depthMask(true); gl.enable(gl.CULL_FACE); }
  var fsh=Math.max(6,Math.round(shells*0.6));
  var LP=Fur.LIGHT.pos.slice(), LT=Fur.LIGHT.target.slice();
  FR.forEach(function(f){ var c=f.cat; if(!c||!c.headM) return; Fur.aim([c.pos[0],c.pos[1]+0.25,c.pos[2]],[c.pos[0]+LP[0]-LT[0],c.pos[1]+0.25+LP[1]-LT[1],c.pos[2]+LP[2]-LT[2]]); var q=ex.pp; /* each one lit the way she is */ ex.common(q,M); Fur.light(gl,q); gl.uniform3fv(q.L.uEye,M.eyeObj); Fur.bind(gl,ex.plain); gl.uniform1f(q.L.uAlpha,1); gl.uniform1f(q.L.uPink,f.pink||0);
    gl.uniformMatrix4fv(q.L.uBone,false,c.headM); gl.drawElements(gl.TRIANGLES,Rx.nose-Rx.crown,ex.plain.type,Rx.crown*ib); gl.uniform1f(q.L.uPink,0);
    q=ex.ep; ex.common(q,M); Fur.bind(gl,ex.eyes); gl.uniform1f(q.L.uLit,1); gl.uniformMatrix4fv(q.L.uBone,false,c.headM); gl.uniform1f(q.L.uLid,f.lid||0);
    for(var k2=0;k2<ex.eyeRanges.length;k2++){ var r2=ex.eyeRanges[k2]; gl.uniform1f(q.L.uSide,r2[2]); gl.uniform2f(q.L.uGaze,0,0); gl.drawElements(gl.TRIANGLES,r2[1],ex.eyes.type,r2[0]*2); }
    gl.enable(gl.CULL_FACE); fur.coat(M,{bones:c.rows,fluff:f.fluff*(c.fluff||1),shells:fsh,tex:self.coats[f.coat]}); });
  Fur.aim(LT,LP);
  // falling snow, in front of everything, when the weather brings it
  if(K.snow>0.01){ var np=this.snowP, NL=np.L, tg=cam.target, ey=cam.eye; gl.useProgram(np); for(ai=1;ai<8;ai++) gl.disableVertexAttribArray(ai); gl.bindBuffer(gl.ARRAY_BUFFER,this.flakes); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
    gl.uniformMatrix4fv(NL.uVP,false,M.VP); gl.uniformMatrix3fv(NL.uModel,false,M.model); gl.uniform3f(NL.uCenter,tg[0]+(ey[0]-tg[0])*0.45,tg[1]+(ey[1]-tg[1])*0.45,tg[2]+(ey[2]-tg[2])*0.45); gl.uniform3fv(NL.uWind,K.wind); gl.uniform3fv(NL.uEye,ey);
    gl.uniform1f(NL.uBox,34); gl.uniform1f(NL.uT,G.t); gl.uniform1f(NL.uDens,K.snow); gl.uniform1f(NL.uPx,M.f*height/2); gl.uniform2fv(NL.uFogR,K.fogR);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS,0,this.nSnow); }
  gl.disable(gl.BLEND); gl.depthMask(true); return M; };
/* where a point in the world lands on the screen, as fractions of its width and height (or null if behind the camera) */
View.project=function(M,p){ var c=M.cam, d=[p[0]-c.eye[0],p[1]-c.eye[1],p[2]-c.eye[2]], zc=-(d[0]*c.z[0]+d[1]*c.z[1]+d[2]*c.z[2]); if(zc<0.05) return null;
  var xs=(d[0]*c.x[0]+d[1]*c.x[1]+d[2]*c.x[2])/zc*c.f/c.asp, ys=(d[0]*c.y[0]+d[1]*c.y[1]+d[2]*c.y[2])/zc*c.f; return [(xs+1)/2,(1-ys)/2]; };
/* the point on the ground under a place on the screen (fractions of its width and height), or null */
View.floorAt=function(M,fx,fy){ var c=M.cam, nx=fx*2-1, ny=1-fy*2, x=c.x, y=c.y, z=c.z, d=[x[0]*nx*c.asp/c.f+y[0]*ny/c.f-z[0],x[1]*nx*c.asp/c.f+y[1]*ny/c.f-z[1],x[2]*nx*c.asp/c.f+y[2]*ny/c.f-z[2]];
  if(d[1]>-0.04) return null; var k=(FLOOR-c.eye[1])/d[1]; return [c.eye[0]+d[0]*k,c.eye[2]+d[2]*k]; };
View.FOG=FOG; root.View=View;
})(this);
