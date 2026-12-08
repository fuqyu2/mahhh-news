/* Draws Mitzy's Dash Home: the street in daylight and snow, Mitzy in fur, and the things in her way.
   WebGL1, no libraries. The fur and her face come from ../fur; the street is built by street.js, a piece at a time. */
(function(root){
var Fur=root.Fur, MitzyParts=root.Mitzy, Street=root.Street, Dash=root.Dash;
var FLOOR=Street.FLOOR, CH=Street.CH, NOPAW=new Float32Array(16), I4=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
var FOG=[0.80,0.86,0.93], SUN=(function(){ var d=[-0.42,0.74,-0.30], l=Math.hypot(d[0],d[1],d[2]); return [d[0]/l,d[1]/l,d[2]/l]; })();
var VS=['attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute float aGloss;','uniform mat4 uVP, uBone; uniform mat3 uModel;','varying vec3 vP, vN, vCol; varying float vGloss;',
'void main(){ vec3 p=(uBone*vec4(aPos,1.)).xyz; vP=p; vN=(uBone*vec4(aNor,0.)).xyz; vCol=aCol; vGloss=aGloss; gl_Position=uVP*vec4(uModel*p,1.); }'].join('\n');
var FS=['precision highp float;','uniform vec3 uEye, uSun, uSunC, uSky, uGnd, uFog, uTint; uniform vec2 uFogR; uniform float uAlpha; uniform sampler2D uTex;','varying vec3 vP, vN, vCol; varying float vGloss;',
'void main(){',
'  vec3 base=vCol*mix(vec3(1.),uTint,step(2.97,vCol.r+vCol.g+vCol.b)); vec3 N=normalize(vN), V=normalize(uEye-vP); if(dot(N,V)<0.) N=-N;',
'  float ndl=max(dot(N,uSun),0.); vec3 col;',
'  if(vGloss>9.5){ vec4 t=texture2D(uTex,vCol.xy); if(t.a<0.5) discard; col=t.rgb*(0.80+0.20*ndl); }',
'  else if(vGloss>1.5){ col=base; }',                                                                   // glowing: a lit window, a headlamp
'  else { vec3 amb=mix(uGnd,uSky,N.y*0.5+0.5); col=base*(amb+uSunC*ndl); if(vGloss>0.5) col+=vec3(0.03,0.035,0.05)*pow(1.-max(dot(N,V),0.),2.); }',
'  float f=smoothstep(uFogR.x,uFogR.y,length(uEye-vP)); col=mix(col,uFog,f);',
'  gl_FragColor=vec4(col*uAlpha,uAlpha); }'].join('\n');
function mat(x,y,z,yaw,roll,sc){ var c=Math.cos(yaw), n=Math.sin(yaw), cr=Math.cos(roll||0), sr=Math.sin(roll||0); sc=sc||1; return new Float32Array([c*cr*sc,sr*sc,-n*cr*sc,0, -c*sr*sc,cr*sc,n*sr*sc,0, n*sc,0,c*sc,0, x,y,z,1]); }
function blobM(x,z,yaw,sx,sz,y){ var cy=Math.cos(yaw), sy=Math.sin(yaw); return new Float32Array([cy*sx,0,-sy*sx,0, 0,1,0,0, sy*sz,0,cy*sz,0, x,(y===undefined?FLOOR:y)+0.008,z,1]); }
/* the sheet of sign faces, painted once */
function paintSigns(signs){ var cv=document.createElement('canvas'), S=Street.SHEET; cv.width=cv.height=S; var g=cv.getContext('2d'); g.clearRect(0,0,S,S); g.textAlign='center'; g.textBaseline='middle';
  function fit(text,font,px,maxW){ g.font=font.replace('%',px); while(g.measureText(text).width>maxW&&px>20){ px-=2; g.font=font.replace('%',px); } }
  signs.list.forEach(function(e){ var x=e.x, y=e.y, w=e.w, h=e.h, cx=x+w/2, cy=y+h/2;
    if(e.style==='blade'){ g.fillStyle='#0b6a3a'; g.fillRect(x,y,w,h); g.strokeStyle='#fff'; g.lineWidth=5; g.strokeRect(x+7,y+7,w-14,h-14); g.fillStyle='#fff'; fit(e.text,'700 %px Arial, Helvetica, sans-serif',74,w-44); g.fillText(e.text,cx,cy+3); }
    else if(e.style==='park'){ g.fillStyle='#55331b'; g.fillRect(x,y,w,h); g.strokeStyle='#f1e2bd'; g.lineWidth=6; g.strokeRect(x+10,y+10,w-20,h-20); g.fillStyle='#f6e9c8'; fit(e.text,'700 %px Georgia, serif',72,w-56); g.fillText(e.text,cx,cy-(e.sub?24:0)); if(e.sub){ g.font='italic 34px Georgia, serif'; g.fillText(e.sub,cx,cy+48); } }
    else if(e.style==='gate'){ g.fillStyle='#16171b'; g.fillRect(x,y,w,h); g.fillStyle='#efe6cf'; fit(e.text,'700 %px Georgia, serif',74,w-60); g.fillText(e.text,cx,cy+2); }
    else if(e.style==='stop'){ var r=w/2-6; g.beginPath(); for(var i=0;i<8;i++){ var a=Math.PI/8+i*Math.PI/4; g[i?'lineTo':'moveTo'](cx+r*Math.cos(a),cy+r*Math.sin(a)); } g.closePath(); g.fillStyle='#fff'; g.fill(); g.beginPath(); r-=10; for(i=0;i<8;i++){ a=Math.PI/8+i*Math.PI/4; g[i?'lineTo':'moveTo'](cx+r*Math.cos(a),cy+r*Math.sin(a)); } g.closePath(); g.fillStyle='#c5261c'; g.fill(); g.fillStyle='#fff'; g.font='700 72px Arial, Helvetica, sans-serif'; g.fillText('STOP',cx,cy+4); }
    else if(e.style==='mcd'){ g.fillStyle='#d81f1f'; g.fillRect(x,y,w,h); g.fillStyle='#ffc72c'; g.font='700 150px Arial, Helvetica, sans-serif'; g.fillText('M',cx,cy-28); fit(e.text,'700 %px Arial, Helvetica, sans-serif',58,w-40); g.fillStyle='#fff'; g.fillText(e.text,cx,cy+78); } });
  return cv; }
/* a: {meta, bin, noise, coat} */
function View(gl,a,game){ this.gl=gl; this.fur=new Fur(gl,MitzyParts.parse(a.bin,a.meta),a.noise,a.coat,{noiseScale:a.meta.noiseScale}); var ex=this.ex=new MitzyParts.Extras(gl,a.meta); ex.room=null;
  this.prog=Fur.program(gl,VS,FS,['aPos','aNor','aCol','aGloss']); this.chunks={}; this.setGame(game);
  var P=Street.props(), o=Street.geo(), R=this.R={}, self=this; Object.keys(P).forEach(function(k){ var p=P[k], st=o.pos.length/3, i0=o.idx.length; o.pos=o.pos.concat(p.pos); o.nor=o.nor.concat(p.nor); o.col=o.col.concat(p.col); o.gl=o.gl.concat(p.gl); p.idx.forEach(function(j){ o.idx.push(j+st); }); R[k]=[i0,p.idx.length]; });
  this.props=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx);
  Fur.LIGHT.cone=[Math.cos(52*Math.PI/180),Math.cos(28*Math.PI/180)]; Fur.LIGHT.color=[1.0,0.97,0.92]; }
/* a new leg: a new street, its signs, and the cut under its bridge if it has one */
View.prototype.setGame=function(game){ var gl=this.gl, self=this; if(this.street&&this.street.path===game.path) return; Object.keys(this.chunks).forEach(function(k){ self.drop(k); });
  if(this.sheet) gl.deleteTexture(this.sheet); if(this.cut){ this.cut.a.forEach(function(x){ if(x) gl.deleteBuffer(x[0]); }); gl.deleteBuffer(this.cut.idx); this.cut=null; } if(this.holeB){ gl.deleteBuffer(this.holeB); this.holeB=null; }
  this.street=new Street(game.path); this.sheet=Fur.texture(gl,paintSigns(this.street.signs),false,true); this.started=false;
  var h=this.street.hole(); if(h){ var o=this.street.trenchGeo(); this.cut=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx); var v=[]; h.forEach(function(q){ [0,1,2,0,2,3].forEach(function(i){ v.push(q[i][0],FLOOR+0.2,q[i][1]); }); }); this.holeN=v.length/3; this.holeB=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.holeB); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW); } };
View.prototype.drop=function(k){ var gl=this.gl, b=this.chunks[k]; b.a.forEach(function(x){ if(x) gl.deleteBuffer(x[0]); }); gl.deleteBuffer(b.idx); delete this.chunks[k]; };
View.prototype.chunk=function(c){ var gl=this.gl, o=this.street.build(c); this.chunks[c]=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx); };
/* keep the pieces of street near her built, one new piece a frame at most, and let go of the ones far behind */
View.prototype.stream=function(s,all){ var gl=this.gl, st=this.street, cur=Math.floor((s-st.path.s0)/CH), lo=Math.max(0,cur-1), hi=Math.min(st.nCh-1,cur+3), c, self=this;
  for(c=lo;c<=hi;c++) if(!this.chunks[c]){ this.chunk(c); if(!all) break; }
  Object.keys(this.chunks).forEach(function(k){ if(+k<lo-1||+k>hi+1) self.drop(k); }); return [lo,hi]; };
View.prototype.draw=function(G,width,height,t,shells){ var gl=this.gl, ex=this.ex, fur=this.fur, cam=G.cam, C=G.cat, self=this, path=G.path, h=cam.h||[0,-1];
  Fur.aim([C.pos[0],C.pos[1]+0.25,C.pos[2]],[C.pos[0]-h[0]*1.8-h[1]*1.2,C.pos[1]+8.2,C.pos[2]-h[1]*1.8+h[0]*1.2]);
  var M=fur.frame({eye:cam.eye,target:cam.target,fov:90,zoom:cam.zoom,near:cam.near,far:cam.far,width:width,height:height,time:t});
  var p=this.prog, L=p.L, range=this.stream(C.s,!this.started); this.started=true;
  gl.useProgram(p); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(L.uVP,false,M.VP); gl.uniformMatrix3fv(L.uModel,false,M.model); gl.uniform3fv(L.uEye,M.eyeObj); gl.uniform3fv(L.uSun,SUN); gl.uniform3f(L.uSunC,0.50,0.44,0.33); gl.uniform3f(L.uSky,0.60,0.67,0.80); gl.uniform3f(L.uGnd,0.50,0.53,0.62);
  gl.uniform3fv(L.uFog,FOG); gl.uniform2f(L.uFogR,26,62); gl.uniform3f(L.uTint,1,1,1); gl.uniform1f(L.uAlpha,1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.sheet); gl.uniform1i(L.uTex,0);
  var pb=this.props, R=this.R; function prop(k,m){ gl.uniformMatrix4fv(L.uBone,false,m); gl.drawElements(gl.TRIANGLES,R[k][1],pb.type,R[k][0]*pb.ib); }
  var cut=this.cut&&this.holeB&&Math.abs(this.street.trench[0]-C.s)<90;
  if(cut){ gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS,1,0xff); gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE); gl.colorMask(false,false,false,false); gl.depthMask(false);
    for(var ai=0;ai<8;ai++) gl.disableVertexAttribArray(ai); gl.bindBuffer(gl.ARRAY_BUFFER,this.holeB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0); gl.vertexAttrib3f(1,0,1,0); gl.vertexAttrib3f(2,1,1,1); gl.vertexAttrib1f(3,0);
    gl.uniformMatrix4fv(L.uBone,false,I4); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES,0,this.holeN); gl.enable(gl.DEPTH_TEST); gl.colorMask(true,true,true,true); gl.depthMask(true); gl.stencilFunc(gl.NOTEQUAL,1,0xff); gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP); }
  Fur.bind(gl,pb); prop('ground',mat(Math.round(C.pos[0]/8)*8,FLOOR-0.002,Math.round(C.pos[2]/8)*8,0));
  gl.uniformMatrix4fv(L.uBone,false,I4); for(var c=range[0];c<=range[1];c++){ var b=this.chunks[c]; if(b){ Fur.bind(gl,b); gl.drawElements(gl.TRIANGLES,b.n,b.type,0); } }
  if(cut){ gl.disable(gl.STENCIL_TEST); Fur.bind(gl,this.cut); gl.drawElements(gl.TRIANGLES,this.cut.n,this.cut.type,0); }
  Fur.bind(gl,pb);
  G.ridges.forEach(function(rs){ if(Math.abs(rs-C.s)>70) return; var a=path.at(rs); prop('ridge',mat(a.x,FLOOR,a.z,Math.atan2(a.tx,a.tz))); });
  var kids=G.geese.kind==='kids';
  if(kids){ G.geese.list.forEach(function(g){ var wad=Math.sin(g.walk*9+g.i)*0.09*Math.min(1,G.geese.v*2), y=FLOOR+Math.abs(Math.sin(g.walk*9+g.i))*0.04+Math.max(0,Math.sin((0.6-g.honk)/0.6*Math.PI))*(g.honk>0?0.12:0); gl.uniform3fv(L.uTint,g.tint); prop('kid',mat(g.x,y,g.z,g.yaw,wad)); }); gl.uniform3f(L.uTint,1,1,1);
    var gd=G.geese, ga=path.at(gd.s+1.6), gs=gd.dir>0?-1:1, gxz=path.xz(gd.s+1.6,gs*3.65); prop('guard',mat(gxz[0],FLOOR,gxz[1],Math.atan2(-gs*ga.tz,gs*ga.tx),0)); }
  else G.geese.list.forEach(function(g){ var wad=Math.sin(g.walk*9+g.i)*0.13*Math.min(1,G.geese.v*2), up=Math.min(1,g.y/0.5), sc=1+(g.honk>0?0.10*Math.sin((0.6-g.honk)/0.6*Math.PI):0), y=FLOOR+g.y+Math.abs(Math.sin(g.walk*9+g.i))*0.03;
    prop('goose',mat(g.x,y,g.z,g.yaw,wad*(1-up),sc)); var fl=up>0.02||g.honk>0?0.9*Math.sin(t*22+g.i)*Math.max(up,0.5):-1.2; if(fl>-1.1){ prop('wing',mat(g.x,y+0.44,g.z,g.yaw,fl)); prop('wing',mat(g.x,y+0.44,g.z,g.yaw+Math.PI,fl)); } });
  var V=G.plow; if(V){ prop(V.kind==='fire'?'fire':'plow',mat(V.x,FLOOR+0.012*Math.sin(t*31),V.z,V.yaw));
    if(V.kind==='fire'){ var cy=Math.cos(V.yaw), sy=Math.sin(V.yaw); [-0.55,0.55].forEach(function(lx,i){ var on=Math.sin(t*9+i*Math.PI)>0; gl.uniform3fv(L.uTint,on?[1.0,0.12,0.08]:[0.35,0.05,0.05]); prop('beacon',mat(V.x+lx*cy+1.55*sy,FLOOR+2.12,V.z-lx*sy+1.55*cy,V.yaw)); }); gl.uniform3f(L.uTint,1,1,1); } }
  if(G.box.kind==='box') prop('box',mat(G.box.x,FLOOR,G.box.z,G.box.yaw));
  var PG=G.pigeons; if(PG&&!PG.gone){ var pa=path.at(PG.s), fy=Math.atan2(pa.tx,pa.tz); PG.list.forEach(function(b){ var fl=b.flap&&b.y>0.01, yaw=fl?fy:b.yaw, y=FLOOR+b.y+(fl?0:Math.max(0,Math.sin(b.peck*2.6+b.i))*0.025); prop('pigeon',mat(b.x,y,b.z,yaw,fl?0:Math.sin(b.peck*1.3+b.i)*0.08,1.4));
    if(fl){ var w=0.9*Math.sin(t*34+b.i*1.7); prop('pwing',mat(b.x,y+0.24,b.z,yaw,w,1.4)); prop('pwing',mat(b.x,y+0.24,b.z,yaw+Math.PI,w,1.4)); } }); }
  var TR=G.train; if(TR&&TR.on){ var ta=G.trainAt, ty=Math.atan2(ta.tz,-ta.tx); for(var ci=0;ci<4;ci++){ var u=TR.pos-ci*6.15; if(u<-75||u>75) continue; prop('train',mat(ta.x+ta.tz*u,FLOOR-2.95+0.01*Math.sin(t*23+ci),ta.z-ta.tx*u,ty)); } }
  // on the snow: her prints, the prints that show the way, the ring under the finger, and soft shadows
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2,-2);
  gl.uniform3f(L.uTint,0.36,0.44,0.60); G.prints.forEach(function(pr){ var a=Math.max(0,1-(G.t-pr.t)/16)*0.55; if(a<0.02) return; gl.uniform1f(L.uAlpha,a); prop('paw',mat(pr.x,FLOOR+0.006,pr.z,pr.yaw,0,1.25)); });
  if(G.hintW>0.01){ gl.uniform3f(L.uTint,0.86,0.52,0.10); G.hints().forEach(function(q,i){ var a=G.hintW*(0.45+0.45*Math.sin(t*3.2-i*0.75)); if(a<0.02) return; gl.uniform1f(L.uAlpha,Math.min(1,a)); prop('paw',mat(q[0],FLOOR+0.007,q[1],q[2],0,2.3)); }); }
  if(G.box.kind==='sun'&&!G.box.done&&Math.abs(G.box.s-C.s)<60){ gl.blendFunc(gl.DST_COLOR,gl.ZERO); gl.uniform3f(L.uTint,1,1,1); gl.uniform1f(L.uAlpha,1); prop('sun',mat(G.box.x,FLOOR+0.009,G.box.z,0.3)); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); }
  gl.uniform3f(L.uTint,1,1,1); if(G.finger&&G.state==='play'){ gl.uniform1f(L.uAlpha,0.9); prop('ring',mat(G.finger[0],FLOOR+0.008,G.finger[1],0,0,1.25+0.14*Math.sin(t*7))); }
  gl.uniform1f(L.uAlpha,1);
  var pp=ex.pp, Rx=ex.R, ib=ex.plain.ib; ex.common(pp,M); Fur.light(gl,pp); gl.uniform3fv(pp.L.uEye,M.eyeObj); Fur.bind(gl,ex.plain); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function shadow(m,a){ gl.uniform1f(pp.L.uAlpha,a); gl.uniformMatrix4fv(pp.L.uBone,false,m); gl.drawElements(gl.TRIANGLES,Rx.blob-Rx.nose,ex.plain.type,Rx.nose*ib); }
  var ca=Math.max(0,1-(C.pos[1]-C.ground)/0.9)*0.75; if(ca>0.02&&!C.free) shadow(blobM(C.pos[0],C.pos[2],C.yaw,0.40,0.62,C.ground),ca);
  G.geese.list.forEach(function(g){ shadow(blobM(g.x,g.z,g.yaw,0.3,0.44),0.6*Math.max(0.25,1-g.y/2)); }); if(G.plow) shadow(blobM(G.plow.x,G.plow.z,G.plow.yaw,1.75,3.3),0.7); if(G.box.kind==='box') shadow(blobM(G.box.x,G.box.z,G.box.yaw,0.9,0.9),0.6);
  if(PG&&!PG.gone) PG.list.forEach(function(b){ shadow(blobM(b.x,b.z,0,0.14,0.2),0.5*Math.max(0.2,1-b.y/1.5)); }); if(kids){ var gd2=G.geese, gx2=path.xz(gd2.s+1.6,(gd2.dir>0?-1:1)*3.65); shadow(blobM(gx2[0],gx2[1],0,0.5,0.5),0.55); }
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.uniform1f(pp.L.uAlpha,1); gl.disable(gl.BLEND); gl.depthMask(true);
  // Mitzy: her crown and nose, her eyes, her coat, her whiskers
  var crown=new Float32Array(C.headM); gl.uniformMatrix4fv(pp.L.uBone,false,crown); gl.drawElements(gl.TRIANGLES,Rx.crown-Rx.shadow,ex.plain.type,Rx.shadow*ib);
  gl.uniformMatrix4fv(pp.L.uBone,false,C.headM); gl.drawElements(gl.TRIANGLES,Rx.nose-Rx.crown,ex.plain.type,Rx.crown*ib);
  pp=ex.ep; ex.common(pp,M); Fur.bind(gl,ex.eyes); gl.uniform1f(pp.L.uLit,1); gl.uniformMatrix4fv(pp.L.uBone,false,C.headM); gl.uniform1f(pp.L.uLid,G.lid||0);
  for(var k=0;k<ex.eyeRanges.length;k++){ var r=ex.eyeRanges[k]; gl.uniform1f(pp.L.uSide,r[2]); gl.uniform2f(pp.L.uGaze,0,0); gl.drawElements(gl.TRIANGLES,r[1],ex.eyes.type,r[0]*2); }
  gl.enable(gl.CULL_FACE); fur.coat(M,{bones:C.rows,fluff:C.fluff,shells:shells});
  if(ex.hairs){ pp=ex.wp; ex.common(pp,M); gl.uniform2f(pp.L.uPx,2/M.width,2/M.height); gl.uniform1f(pp.L.uW,Math.max(1,height/900)); gl.uniform1f(pp.L.uLit,1); gl.uniform4fv(pp.L.uPaw,NOPAW);
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); Fur.bind(gl,ex.hairs); gl.uniform4fv(pp.L.uB,C.rows); gl.drawElements(gl.TRIANGLES,ex.hairs.n,ex.hairs.type,0); gl.depthMask(true); gl.enable(gl.CULL_FACE); }
  gl.disable(gl.BLEND); gl.depthMask(true); return M; };
/* the point on the ground under a place on the screen (fractions of its width and height), or null */
View.floorAt=function(M,fx,fy){ var c=M.cam, nx=fx*2-1, ny=1-fy*2, x=c.x, y=c.y, z=c.z, d=[x[0]*nx*c.asp/c.f+y[0]*ny/c.f-z[0],x[1]*nx*c.asp/c.f+y[1]*ny/c.f-z[1],x[2]*nx*c.asp/c.f+y[2]*ny/c.f-z[2]];
  if(d[1]>-0.04) return null; var k=(FLOOR-c.eye[1])/d[1]; return [c.eye[0]+d[0]*k,c.eye[2]+d[2]*k]; };
View.FOG=FOG; root.View=View;
})(this);
