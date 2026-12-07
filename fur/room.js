/* The dark room: falling snow, bright inside the spotlight and faint outside it, and the beam itself. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports, Fur=CJS?require('./fur.js'):root.Fur, Throne=CJS?require('./throne.js'):root.Throne;
var SVS=['attribute vec4 aSeed;',
'uniform mat4 uVP; uniform mat3 uModel; uniform float uTime, uPx; uniform vec3 uSpot, uSpotDir; uniform vec2 uCone;',
'varying float vB;',
'void main(){',
'  float H=5.2, top=4.4, fl='+Throne.FLOOR.toFixed(3)+';',
'  float y=top-mod(aSeed.z*H+uTime*(0.17+0.11*aSeed.w),H);',
'  vec3 p=vec3(aSeed.x+0.11*sin(uTime*0.63+aSeed.z*17.)+0.05*sin(uTime*1.7+aSeed.w*9.),y,aSeed.y+0.10*cos(uTime*0.55+aSeed.z*13.)+0.04*sin(uTime*1.3+aSeed.w*5.));',
'  vec3 L=normalize(uSpot-p); float cone=smoothstep(uCone.x-0.02,uCone.y,dot(-L,uSpotDir));',
'  vB=(0.07+0.93*cone)*smoothstep(fl,fl+0.25,y)*smoothstep(top,top-0.7,y);',
'  vec4 c=uVP*vec4(uModel*p,1.); gl_Position=c; gl_PointSize=clamp((0.011+0.013*aSeed.w)*uPx/c.w,1.,24.);',
'}'].join('\n');
var SFS=['precision mediump float; varying float vB;',
'void main(){ vec2 d=gl_PointCoord-0.5; float a=(1.-smoothstep(0.12,0.5,length(d)))*vB; gl_FragColor=vec4(vec3(1.,0.97,0.93)*a,a); }'].join('\n');
var BVS=['attribute vec3 aPos; attribute vec3 aNor; attribute float aT;','uniform mat4 uVP, uBeam; uniform mat3 uModel;','varying vec3 vP, vN; varying float vT;',
'void main(){ vec4 w=uBeam*vec4(aPos,1.); vP=w.xyz; vN=normalize(mat3(uBeam)*aNor); vT=aT; gl_Position=uVP*vec4(uModel*w.xyz,1.); }'].join('\n');
var BFS=['precision mediump float; uniform vec3 uEye; varying vec3 vP, vN; varying float vT;',
'void main(){ float f=dot(normalize(vN),normalize(uEye-vP)); if(f<=0.) discard;',
'  float a=pow(f,2.0)*0.13*smoothstep(0.0,0.35,vT)*(1.-0.35*vT)*(1.-smoothstep(0.88,1.0,vT));',
'  gl_FragColor=vec4(vec3(1.,0.95,0.86)*a,a); }'].join('\n');
function Room(gl,count){ this.gl=gl; count=count||900; var L=Fur.LIGHT;
  this.sp=Fur.program(gl,SVS,SFS,['aSeed']); this.bp=Fur.program(gl,BVS,BFS,['aPos','aNor','aT']);
  var seed=new Float32Array(count*4), s=7; function rnd(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }
  for(var i=0;i<count;i++){ seed[i*4]=-2.7+5.4*rnd(); seed[i*4+1]=-2.0+4.6*rnd(); seed[i*4+2]=rnd(); seed[i*4+3]=rnd(); }
  this.count=count; this.snow=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.snow); gl.bufferData(gl.ARRAY_BUFFER,seed,gl.STATIC_DRAW);
  // the beam: a unit cone opening down from its tip; placed along the light each frame
  var ang=15*Math.PI/180, T=Math.tan(ang), cn=1/Math.sqrt(1+T*T); this.T=T;
  var pos=[],nor=[],tt=[],idx=[],seg=56,rings=14;
  for(var j=0;j<=rings;j++){ var v=j/rings; for(var i=0;i<=seg;i++){ var a=2*Math.PI*i/seg, c=Math.cos(a), s=Math.sin(a);
      pos.push(c*T*v,-v,s*T*v); nor.push(c*cn,T*cn,s*cn); tt.push(v); } }
  for(var j=0;j<rings;j++) for(var i=0;i<seg;i++){ var a=j*(seg+1)+i,b=a+1,c=a+seg+1,dd=c+1; idx.push(a,b,c,b,dd,c); }
  this.beam=Fur.buffers(gl,[[pos,3],[nor,3],[tt,1]],idx); }
Room.prototype.draw=function(M){ var gl=this.gl, L=Fur.LIGHT;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  var S=L.pos, d=L.dir, len=(Throne.FLOOR-S[1])/d[1], y=[-d[0],-d[1],-d[2]], x=Math.abs(y[1])<0.99?[y[1]*0-y[2]*0+0, 0, 0]:[1,0,0];
  x=[y[2],0,-y[0]]; var xl=Math.hypot(x[0],x[1],x[2])||1; x=[x[0]/xl,x[1]/xl,x[2]/xl]; var z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
  var B=new Float32Array([x[0]*len,x[1]*len,x[2]*len,0, y[0]*len,y[1]*len,y[2]*len,0, z[0]*len,z[1]*len,z[2]*len,0, S[0],S[1],S[2],1]);
  var p=this.bp; gl.useProgram(p); gl.uniformMatrix4fv(p.L.uVP,false,M.VP); gl.uniformMatrix3fv(p.L.uModel,false,M.model); gl.uniform3fv(p.L.uEye,M.eyeObj); gl.uniformMatrix4fv(p.L.uBeam,false,B);
  Fur.bind(gl,this.beam); gl.drawElements(gl.TRIANGLES,this.beam.n,this.beam.type,0);
  p=this.sp; gl.useProgram(p); gl.uniformMatrix4fv(p.L.uVP,false,M.VP); gl.uniformMatrix3fv(p.L.uModel,false,M.model); Fur.light(gl,p);
  gl.uniform1f(p.L.uTime,M.time); gl.uniform1f(p.L.uPx,M.height*0.5*M.f);
  for(var i=1;i<8;i++) gl.disableVertexAttribArray(i);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.snow); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0); gl.drawArrays(gl.POINTS,0,this.count);
  gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); };
if(CJS) module.exports=Room; else root.Room=Room;
})(this);
