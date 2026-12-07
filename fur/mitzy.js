/* Mitzy: reads her sculpted mesh, and draws what is not fur (eyes, nose, whiskers, the cushion). */
(function(root){
var Fur=(typeof module!=='undefined'&&module.exports)?require('./fur.js'):root.Fur;
var Throne=(typeof module!=='undefined'&&module.exports)?require('./throne.js'):root.Throne;
function parse(buf,meta){ var nv=meta.nv, f=new Float32Array(buf,0,nv*12), idx=new Uint16Array(buf,nv*48,meta.nt*3);
  var m={pos:new Float32Array(nv*3),nor:new Float32Array(nv*3),dir:new Float32Array(nv*3),uv:new Float32Array(nv*2),len:new Float32Array(nv),idx:idx};
  for(var i=0;i<nv;i++){ var o=i*12; m.pos.set(f.subarray(o,o+3),i*3); m.nor.set(f.subarray(o+3,o+6),i*3); m.dir.set(f.subarray(o+6,o+9),i*3); m.uv[i*2]=f[o+9]; m.uv[i*2+1]=f[o+10]; m.len[i]=f[o+11]; } return m; }
var HEAD='uniform mat4 uVP; uniform mat3 uModel, uView; uniform vec3 uOffset;';
var PVS=['attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute float aGloss;',HEAD,'varying vec3 vNor, vCol; varying float vGloss;',
'void main(){ gl_Position=uVP*vec4(uModel*aPos+uOffset,1.); vNor=uView*(uModel*aNor); vCol=aCol; vGloss=aGloss; }'].join('\n');
var PFS=['precision highp float; varying vec3 vNor, vCol; varying float vGloss;',
'void main(){ if(vGloss<-0.5){ gl_FragColor=vec4(0.,0.,0.,vCol.r); return; }',
'  vec3 N=normalize(vNor); if(N.z<0.) N=-N; vec3 L=normalize(vec3(-0.45,0.8,0.55)); float d=clamp(dot(N,L)*0.5+0.5,0.,1.);',
'  vec3 R=reflect(vec3(0.,0.,-1.),N), col;',
'  if(vGloss>2.5){ float sp=pow(max(dot(R,L),0.),70.); col=vCol*(0.30+0.95*d)+vCol*pow(1.-N.z,2.)*0.9+sp*1.3; }',                      // gem
'  else if(vGloss>1.5){ float sky=smoothstep(-0.45,0.8,R.y);',                                                                     // gold: a soft studio reflected in it
'    float box=pow(max(dot(R,normalize(vec3(-0.5,0.75,0.45))),0.),9.)+0.55*pow(max(dot(R,normalize(vec3(0.75,0.3,0.58))),0.),22.);',
'    float e=0.20+0.60*sky+1.2*box; col=vCol*e*(0.55+0.45*d)+vec3(1.,0.93,0.75)*pow(max(dot(R,L),0.),110.)*0.9; }',
'  else { float g=min(vGloss,1.), sp=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),90.)*g, rim=pow(1.-max(N.z,0.),3.)*(1.-g);',
'    col=vCol*(0.36+0.74*d*d)+vCol*rim*1.6+sp; }',
'  gl_FragColor=vec4(col,1.); }'].join('\n');
var EVS=['attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aLoc;',HEAD,'varying vec3 vNor, vLoc;',
'void main(){ gl_Position=uVP*vec4(uModel*aPos+uOffset,1.); vNor=uView*(uModel*aNor); vLoc=aLoc; }'].join('\n');
var EFS=['precision highp float; uniform float uLid, uSide; uniform vec2 uGaze; varying vec3 vNor, vLoc;',
'float hash(float x){ return fract(sin(x*127.1)*43758.5453); }',
'void main(){',
'  vec3 l=normalize(vLoc); vec2 q=l.xy; q.x*=uSide;',                                   // q.x runs from the nose side (-) to the outer corner (+)
'  float ca=cos(0.07), sa=sin(0.07); vec2 a=vec2(q.x*ca+q.y*sa,-q.x*sa+q.y*ca);',        // outer corner a little higher
'  float xx=clamp(a.x/0.78,-1.,1.), arch=1.-xx*xx, open=1.-uLid;',
'  float up=(0.62*pow(arch,0.62)+0.03*a.x)*open-0.06*uLid, lo=-(0.58*pow(arch,0.66)-0.03*a.x)*mix(1.,0.,uLid*uLid);',
'  float inside=smoothstep(0.,0.035,up-a.y)*smoothstep(0.,0.035,a.y-lo);',
'  vec2 g=(q-uGaze)/1.16; float r=length(g), ang=atan(g.y,g.x);',
'  float fib=0.5+0.5*sin(ang*46.+sin(ang*9.)*2.+r*14.); float fib2=hash(floor(ang*30.));',
'  vec3 inner=vec3(0.74,0.66,0.30), mid=vec3(0.66,0.61,0.27), outer=vec3(0.45,0.45,0.21);',
'  vec3 iris=mix(inner,mid,smoothstep(0.24,0.42,r)); iris=mix(iris,outer,smoothstep(0.44,0.70,r)); iris*=0.90+0.13*fib*(0.6+0.4*fib2);',
'  iris=mix(iris,vec3(0.05,0.045,0.02),smoothstep(0.70,0.78,r));',                     // dark ring at the rim
'  float pup=1.-smoothstep(0.88,1.08,length(g/vec2(0.215,0.36)));',                     // big soft indoor pupils
'  iris=mix(iris,vec3(0.022,0.016,0.012),pup);',
'  iris*=mix(0.42,1.,smoothstep(0.0,0.30,up-a.y));',                                    // shadow under the upper lid
'  vec3 N=normalize(vNor); float wrap=0.72+0.28*clamp(dot(N,normalize(vec3(-0.4,0.7,0.6))),0.,1.);',
'  vec3 col=iris*wrap;',
'  vec3 H=normalize(normalize(vec3(-0.5,0.75,0.6))+vec3(0.,0.,1.)); float sp=pow(max(dot(N,H),0.),260.)*1.6+pow(max(dot(N,H),0.),40.)*0.10;',
'  vec3 H2=normalize(normalize(vec3(0.55,0.15,0.7))+vec3(0.,0.,1.)); sp+=pow(max(dot(N,H2),0.),500.)*0.5;',
'  col+=sp*inside;',
'  vec3 lid=vec3(0.060,0.055,0.054)*(0.8+0.3*clamp(N.y,0.,1.)); lid=mix(lid,mix(vec3(0.012),lid,smoothstep(0.0,0.05,max(a.y-up,lo-a.y))),1.-smoothstep(0.70,0.80,abs(a.x)));',
'  lid+=vec3(0.05,0.045,0.043)*uLid*arch*(1.-smoothstep(0.0,0.035,abs(a.y+0.045)));',                 // the closed lid line
'  gl_FragColor=vec4(mix(lid,col,inside),1.);',
'}'].join('\n');
var WVS=['attribute vec3 aPos; attribute vec3 aTan; attribute vec2 aSide; attribute vec3 aCol;',HEAD,'uniform vec2 uPx; varying float vS, vT; varying vec3 vCol;',
'void main(){ vec4 c=uVP*vec4(uModel*aPos+uOffset,1.); vec4 c2=uVP*vec4(uModel*(aPos+aTan*0.01)+uOffset,1.);',
'  vec2 d=normalize((c2.xy/c2.w-c.xy/c.w)*vec2(uPx.y/uPx.x,1.)+1e-6); vec2 nrm=vec2(-d.y,d.x);',
'  float wdt=mix(1.,0.25,aSide.y*aSide.y); c.xy+=nrm*aSide.x*wdt*uPx*c.w; gl_Position=c; vS=aSide.x; vT=aSide.y; vCol=aCol; }'].join('\n');
var WFS=['precision highp float; varying float vS, vT; varying vec3 vCol;',
'void main(){ float a=(1.-smoothstep(0.35,1.,abs(vS)))*(1.-smoothstep(0.75,1.,vT))*smoothstep(0.,0.04,vT); gl_FragColor=vec4(vCol,a*0.92); }'].join('\n');

function sphere(o,U,V,fn){ var st=o.pos.length/3; for(var j=0;j<=V;j++){ var ph=Math.PI*j/V; for(var i=0;i<=U;i++){ var th=2*Math.PI*i/U; fn([Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)]); } }
  for(var j=0;j<V;j++) for(var i=0;i<U;i++){ var a=st+j*(U+1)+i,b=a+1,c=a+U+1,d=c+1; o.idx.push(a,b,c,b,d,c); } }
function nrm(a){ var l=Math.hypot(a[0],a[1],a[2]); return [a[0]/l,a[1]/l,a[2]/l]; }
function crs(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }

function Extras(gl,meta){ this.gl=gl; this.meta=meta; this.lid=0; this.gaze=[0,0];
  this.pp=Fur.program(gl,PVS,PFS,['aPos','aNor','aCol','aGloss']); this.ep=Fur.program(gl,EVS,EFS,['aPos','aNor','aLoc']); this.wp=Fur.program(gl,WVS,WFS,['aPos','aTan','aSide','aCol']);
  // cushion and nose
  var o={pos:[],nor:[],col:[],gl:[],idx:[]};
  Throne.throne(o); this.nThrone=o.idx.length; Throne.shadow(o); this.nShadow=o.idx.length-this.nThrone; Throne.crown(o);
  var N=meta.nose; sphere(o,28,18,function(n){ var t=n[1]*0.5+0.5, k=0.42+0.58*Math.pow(t,0.7), r=[0.031*k,0.021,0.017]; var y=n[1]*r[1]*(n[1]>0?0.75:1.15);
    o.pos.push(N[0]+n[0]*r[0],N[1]+y,N[2]+n[2]*r[2]+0.004*t); var m=nrm([n[0]/r[0],n[1]/r[1],n[2]/r[2]]); o.nor.push(m[0],m[1],m[2]);
    var nost=Math.abs(Math.abs(n[0])-0.55)<0.2&&n[1]<0.05&&n[1]>-0.6&&n[2]>0.3?0.25:1; o.col.push(0.032*nost,0.026*nost,0.026*nost); o.gl.push(0.38*nost); });
  this.plain=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx); this.ib=this.plain.type===gl.UNSIGNED_INT?4:2;
  // eyes: a cap of each eyeball; the shader paints iris, pupil and lids
  var e={pos:[],nor:[],loc:[],idx:[]}, self=this; this.eyeRanges=[];
  meta.eyes.forEach(function(c,k){ var s=k===0?1:-1, f=nrm([0.07*s,0.02,1]), u=nrm([0,1,0]); var r=nrm(crs(u,f)); u=crs(f,r); var st=e.idx.length;
    sphere(e,40,26,function(n){ var l=[n[0],n[2],n[1]];            // local: x right, y up, z forward (the sphere's pole looks forward)
      var w=[r[0]*l[0]+u[0]*l[1]+f[0]*l[2], r[1]*l[0]+u[1]*l[1]+f[1]*l[2], r[2]*l[0]+u[2]*l[1]+f[2]*l[2]];
      e.pos.push(c[0]+w[0]*meta.eyeR,c[1]+w[1]*meta.eyeR,c[2]+w[2]*meta.eyeR); e.nor.push(w[0],w[1],w[2]); e.loc.push(l[0],l[1],l[2]); });
    self.eyeRanges.push([st,e.idx.length-st,s]); });
  // the sphere helper winds for an outward y-pole; the axis swap above mirrors it, so flip
  for(var t=0;t<e.idx.length;t+=3){ var q=e.idx[t+1]; e.idx[t+1]=e.idx[t+2]; e.idx[t+2]=q; }
  this.eyes=Fur.buffers(gl,[[e.pos,3],[e.nor,3],[e.loc,3]],e.idx);
  // whiskers, brows, ear tufts: ribbons a couple of pixels wide
  var w={pos:[],tan:[],side:[],col:[],idx:[]};
  (meta.hairs||[]).forEach(function(h){ var P=h.p, n=P.length, st=w.pos.length/3;
    for(var i=0;i<n;i++){ var a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], tg=nrm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
      for(var k=-1;k<=1;k+=2){ w.pos.push(P[i][0],P[i][1],P[i][2]); w.tan.push(tg[0],tg[1],tg[2]); w.side.push(k*h.w,i/(n-1)); w.col.push(h.c[0],h.c[1],h.c[2]); } }
    for(var i=0;i<n-1;i++){ var a=st+i*2; w.idx.push(a,a+1,a+2,a+1,a+3,a+2); } });
  this.hairs=w.idx.length?Fur.buffers(gl,[[w.pos,3],[w.tan,3],[w.side,2],[w.col,3]],w.idx):null; }
Extras.prototype.common=function(p,M){ var gl=this.gl; gl.useProgram(p); gl.uniformMatrix4fv(p.L.uVP,false,M.VP); gl.uniformMatrix3fv(p.L.uModel,false,M.model); gl.uniformMatrix3fv(p.L.uView,false,M.view); gl.uniform3f(p.L.uOffset,M.offset[0],M.offset[1],M.offset[2]); };
Extras.prototype.opaque=function(M){ var gl=this.gl; gl.disable(gl.CULL_FACE);
  this.common(this.pp,M); Fur.bind(gl,this.plain); gl.uniform3f(this.pp.L.uOffset,0,0,0);
  gl.drawElements(gl.TRIANGLES,this.nThrone,this.plain.type,0);                                             // the throne stays put when she hops
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.drawElements(gl.TRIANGLES,this.nShadow,this.plain.type,this.nThrone*this.ib); gl.disable(gl.BLEND); gl.depthMask(true);
  var rest=this.nThrone+this.nShadow; gl.uniform3f(this.pp.L.uOffset,M.offset[0],M.offset[1],M.offset[2]); gl.drawElements(gl.TRIANGLES,this.plain.n-rest,this.plain.type,rest*this.ib);
  this.common(this.ep,M); Fur.bind(gl,this.eyes); gl.uniform1f(this.ep.L.uLid,this.lid);
  for(var k=0;k<this.eyeRanges.length;k++){ var r=this.eyeRanges[k]; gl.uniform1f(this.ep.L.uSide,r[2]); gl.uniform2f(this.ep.L.uGaze,this.gaze[0]*r[2],this.gaze[1]); gl.drawElements(gl.TRIANGLES,r[1],this.eyes.type,r[0]*2); }
  gl.enable(gl.CULL_FACE); };
Extras.prototype.over=function(M){ if(!this.hairs) return; var gl=this.gl; this.common(this.wp,M); gl.uniform2f(this.wp.L.uPx,2/M.width,2/M.height);
  gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  Fur.bind(gl,this.hairs); gl.drawElements(gl.TRIANGLES,this.hairs.n,this.hairs.type,0); gl.depthMask(true); gl.enable(gl.CULL_FACE); };
var Mitzy={parse:parse,Extras:Extras};
if(typeof module!=='undefined'&&module.exports) module.exports=Mitzy; else root.Mitzy=Mitzy;
})(this);
