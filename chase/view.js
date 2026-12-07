/* Draws the chase: the throne room, both cats in fur, the crown, treats, and the ring under the player's finger.
   WebGL1, no libraries. Uses the fur renderer and Mitzy's face parts from ../fur. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var Fur=CJS?require('../fur/fur.js'):root.Fur, Mitzy=CJS?require('../fur/mitzy.js'):root.Mitzy, Game=CJS?require('./game.js'):root.Game, Cat=CJS?require('./cat.js'):root.Cat;
var W=Game.World, FLOOR=Cat.FLOOR, I4=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]), NOPAW=new Float32Array(16);
var STONE=[0.34,0.32,0.35], STONE2=[0.25,0.23,0.27], FLOORC=[0.40,0.35,0.31], RED=[0.40,0.030,0.050], GOLD=[1.0,0.79,0.35], WOOD=[0.20,0.12,0.05], TREAT=[1.0,0.50,0.12];
function quad(o,a,b,c,d,n,col,g){ var st=o.pos.length/3; [a,b,c,d].forEach(function(p){ o.pos.push(p[0],p[1],p[2]); o.nor.push(n[0],n[1],n[2]); o.col.push(col[0],col[1],col[2]); o.gl.push(g); }); o.idx.push(st,st+1,st+2,st,st+2,st+3); }
function box(o,c,h,col,g){ var x0=c[0]-h[0],x1=c[0]+h[0],y0=c[1]-h[1],y1=c[1]+h[1],z0=c[2]-h[2],z1=c[2]+h[2];
  quad(o,[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[0,1,0],col,g); quad(o,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col,g); quad(o,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],col,g);
  quad(o,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col,g); quad(o,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col,g); }
function ball(o,c,r,col,g,U,V){ U=U||14; V=V||10; var st=o.pos.length/3; for(var j=0;j<=V;j++){ var ph=Math.PI*j/V; for(var i=0;i<=U;i++){ var th=2*Math.PI*i/U, n=[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)];
      o.pos.push(c[0]+n[0]*r[0],c[1]+n[1]*r[1],c[2]+n[2]*r[2]); var l=Math.hypot(n[0]/r[0],n[1]/r[1],n[2]/r[2]); o.nor.push(n[0]/r[0]/l,n[1]/r[1]/l,n[2]/r[2]/l); o.col.push(col[0],col[1],col[2]); o.gl.push(g); } }
  for(var j=0;j<V;j++) for(var i=0;i<U;i++){ var a=st+j*(U+1)+i,b=a+1,cc=a+U+1,d=cc+1; o.idx.push(a,b,cc,b,d,cc); } }
function ring(o,r0,r1,y,col,g,seg){ var st=o.pos.length/3; for(var i=0;i<=seg;i++){ var t=2*Math.PI*i/seg, c=Math.cos(t), s=Math.sin(t); [r0,r1].forEach(function(r){ o.pos.push(c*r,y,s*r); o.nor.push(0,1,0); o.col.push(col[0],col[1],col[2]); o.gl.push(g); }); }
  for(var i=0;i<seg;i++){ var a=st+i*2; o.idx.push(a,a+2,a+1,a+1,a+2,a+3); } }

/* a: {meta, bin (ArrayBuffer of the mesh), noise, coat} (images, or {data,width,height}) */
function View(gl,a){ this.gl=gl; this.fur=new Fur(gl,Mitzy.parse(a.bin,a.meta),a.noise,a.coat,{noiseScale:a.meta.noiseScale}); var ex=this.ex=new Mitzy.Extras(gl,a.meta); ex.room=null;
  this.white=Fur.texture(gl,{data:new Uint8Array([242,238,230,255]),width:1,height:1},false,false);
  var o={pos:[],nor:[],col:[],gl:[],idx:[]}, R=this.R={}, r=W.ROOM, y0=FLOOR, wallH=2.6, T=0.25;
  box(o,[0,y0+wallH/2,r[2]-T],[ (r[1]-r[0])/2+2*T,wallH/2,T],STONE,0.7);                                   // back wall
  box(o,[r[0]-T,y0+wallH/2,(r[2]+r[3])/2],[T,wallH/2,(r[3]-r[2])/2],STONE,0.7); box(o,[r[1]+T,y0+wallH/2,(r[2]+r[3])/2],[T,wallH/2,(r[3]-r[2])/2],STONE,0.7);   // side walls
  for(var i=0;i<4;i++){ var z=r[2]+0.4+i*2.6; [r[0]+0.18,r[1]-0.18].forEach(function(x){ box(o,[x,y0+wallH/2,z],[0.2,wallH/2,0.2],STONE2,0.7); box(o,[x,y0+wallH+0.06,z],[0.27,0.06,0.27],GOLD,2); }); }   // pillars
  quad(o,[-0.75,y0+0.004,1.0],[-0.75,y0+0.004,8.2],[0.75,y0+0.004,8.2],[0.75,y0+0.004,1.0],[0,1,0],RED,0.02);     // the carpet up to the throne
  quad(o,[-0.85,y0+0.003,1.0],[-0.85,y0+0.003,8.2],[-0.75,y0+0.003,8.2],[-0.75,y0+0.003,1.0],[0,1,0],GOLD,2); quad(o,[0.75,y0+0.003,1.0],[0.75,y0+0.003,8.2],[0.85,y0+0.003,8.2],[0.85,y0+0.003,1.0],[0,1,0],GOLD,2);
  quad(o,[-9,y0-0.002,-3],[-9,y0-0.002,17],[9,y0-0.002,17],[9,y0-0.002,-3],[0,1,0],FLOORC,4);                      // floor out past the old round one
  W.TRAPS.forEach(function(t){ var tx=(t[0]+t[1])/2, tz=(t[2]+t[3])/2; box(o,[tx,y0+0.09,tz],[(t[1]-t[0])/2,0.09,0.12],WOOD,0.3);     // the traps: spiked beams to jump or go round
    for(var x=t[0]+0.12;x<t[1];x+=0.24){ ball(o,[x,y0+0.21,tz],[0.045,0.10,0.045],GOLD,2,8,6); } });
  R.room=o.idx.length;
  ball(o,[0,0.16,0],[0.11,0.065,0.05],TREAT,2,14,10); ball(o,[-0.13,0.16,0],[0.05,0.07,0.03],TREAT,2,8,6); R.treat=o.idx.length;   // a little fish
  ring(o,0.20,0.26,0.006,GOLD,2,40); R.ring=o.idx.length;
  this.world=Fur.buffers(gl,[[o.pos,3],[o.nor,3],[o.col,3],[o.gl,1]],o.idx);
  Fur.LIGHT.cone=[Math.cos(50*Math.PI/180),Math.cos(26*Math.PI/180)]; }
function blob(c){ var cy=Math.cos(c.yaw), sy=Math.sin(c.yaw), sx=0.40, sz=0.62; return new Float32Array([cy*sx,0,-sy*sx,0, 0,1,0,0, sy*sz,0,cy*sz,0, c.pos[0],c.ground+0.005,c.pos[2],1]); }
function at(x,y,z,yaw,s){ var c=Math.cos(yaw)*s, n=Math.sin(yaw)*s; return new Float32Array([c,0,-n,0, 0,s,0,0, n,0,c,0, x,y,z,1]); }
/* G: the game; t: seconds; shells: fur layers */
View.prototype.draw=function(G,width,height,t,shells){ var gl=this.gl, ex=this.ex, fur=this.fur, cam=G.cam, K=G.kiki, F=G.floofy, cats=[K,F], self=this;
  Fur.aim([K.pos[0],FLOOR+0.2,K.pos[2]],[K.pos[0]*0.6,7.6,K.pos[2]+1.4]);
  var M=fur.frame({eye:cam.eye,target:cam.target,fov:90,zoom:cam.zoom,near:cam.near,far:cam.far,width:width,height:height,time:t});
  var p=ex.pp, R=ex.R, ib=ex.plain.ib, wb=this.world.ib, WR=this.R;
  gl.disable(gl.CULL_FACE); ex.common(p,M); Fur.light(gl,p); gl.uniform3fv(p.L.uEye,M.eyeObj); gl.uniform1f(p.L.uAlpha,1);
  Fur.bind(gl,ex.plain); gl.uniformMatrix4fv(p.L.uBone,false,I4); gl.drawElements(gl.TRIANGLES,R.still,ex.plain.type,0);                      // floor and throne
  Fur.bind(gl,this.world); gl.drawElements(gl.TRIANGLES,WR.room,this.world.type,0);
  G.treats.forEach(function(tr,i){ if(tr.back>0) return; gl.uniformMatrix4fv(p.L.uBone,false,at(tr.x,FLOOR+0.05+0.05*Math.sin(t*2.4+i),tr.z,t*1.6+i,1.25)); gl.drawElements(gl.TRIANGLES,WR.treat-WR.room,self.world.type,WR.room*wb); });
  if(G.finger&&(G.state==='chase'||G.state==='return')){ gl.uniformMatrix4fv(p.L.uBone,false,at(G.finger[0],FLOOR,G.finger[1],0,1+0.12*Math.sin(t*7))); gl.drawElements(gl.TRIANGLES,WR.ring-WR.treat,this.world.type,WR.treat*wb); }
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); Fur.bind(gl,ex.plain);
  gl.uniformMatrix4fv(p.L.uBone,false,I4); gl.drawElements(gl.TRIANGLES,R.shadow-R.still,ex.plain.type,R.still*ib);                           // the throne's shadow, then each cat's
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2,-2);
  cats.forEach(function(c){ var a=Math.max(0,1-(c.pos[1]-c.ground)/0.9); if(a<0.02) return; gl.uniform1f(p.L.uAlpha,a); gl.uniformMatrix4fv(p.L.uBone,false,blob(c)); gl.drawElements(gl.TRIANGLES,R.blob-R.nose,ex.plain.type,R.nose*ib); });
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.uniform1f(p.L.uAlpha,1); gl.disable(gl.BLEND); gl.depthMask(true);
  gl.uniformMatrix4fv(p.L.uBone,false,G.crownM()); gl.drawElements(gl.TRIANGLES,R.crown-R.shadow,ex.plain.type,R.shadow*ib);                  // the crown
  cats.forEach(function(c){ gl.uniformMatrix4fv(p.L.uBone,false,c.headM); gl.drawElements(gl.TRIANGLES,R.nose-R.crown,ex.plain.type,R.crown*ib); });   // noses
  p=ex.ep; ex.common(p,M); Fur.bind(gl,ex.eyes); gl.uniform1f(p.L.uLit,1);
  cats.forEach(function(c){ gl.uniformMatrix4fv(p.L.uBone,false,c.headM); gl.uniform1f(p.L.uLid,c.lid); for(var k=0;k<ex.eyeRanges.length;k++){ var r=ex.eyeRanges[k]; gl.uniform1f(p.L.uSide,r[2]); gl.uniform2f(p.L.uGaze,0,0); gl.drawElements(gl.TRIANGLES,r[1],ex.eyes.type,r[0]*2); } });
  gl.enable(gl.CULL_FACE);
  fur.coat(M,{bones:K.rows,fluff:K.fluff,shells:shells}); fur.coat(M,{bones:F.rows,fluff:F.fluff,shells:shells,tex:this.white});
  if(ex.hairs){ p=ex.wp; ex.common(p,M); gl.uniform2f(p.L.uPx,2/M.width,2/M.height); gl.uniform1f(p.L.uW,Math.max(1,height/900)); gl.uniform1f(p.L.uLit,1); gl.uniform4fv(p.L.uPaw,NOPAW);
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); Fur.bind(gl,ex.hairs);
    cats.forEach(function(c){ gl.uniform4fv(p.L.uB,c.rows); gl.drawElements(gl.TRIANGLES,ex.hairs.n,ex.hairs.type,0); });
    gl.depthMask(true); gl.enable(gl.CULL_FACE); }
  gl.disable(gl.BLEND); gl.depthMask(true); return M; };
/* the point on the floor under a place on the screen (fractions of its width and height), or null */
View.floorAt=function(M,fx,fy){ var c=M.cam, nx=fx*2-1, ny=1-fy*2, x=c.x, y=c.y, z=c.z, d=[x[0]*nx*c.asp/c.f+y[0]*ny/c.f-z[0],x[1]*nx*c.asp/c.f+y[1]*ny/c.f-z[1],x[2]*nx*c.asp/c.f+y[2]*ny/c.f-z[2]];
  if(d[1]>-1e-4) return null; var k=(FLOOR-c.eye[1])/d[1], r=W.ROOM; return [Math.max(r[0]+0.2,Math.min(r[1]-0.2,c.eye[0]+d[0]*k)),Math.max(r[2]+0.2,Math.min(r[3]-0.2,c.eye[2]+d[2]*k))]; };
if(CJS) module.exports=View; else root.View=View;
})(this);
