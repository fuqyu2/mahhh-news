/* Builds the street she walks down, in pieces, from the real map in route.js: the snowy road and its plow banks, the woods,
   Spring Grove Cemetery behind its stone wall, the brook, the houses of Abbot Street and the real street signs.
   Everything is plain triangles with a colour per corner; nothing is loaded. A piece (CH units of road) is built when she
   gets near it and dropped when she has left it behind. Also the small moving things: geese, the plow, the box, paw prints.
   Materials (the fourth number): 0 matte, 1 snow, 2 glowing, 10 a picture from the sign sheet (colour holds its u,v), -1 soft shadow. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports, Route=CJS?require('./route.js'):root.Route;
var FLOOR=-0.645, CH=24, HALF=Route.HALF, PI=Math.PI, TAU=2*PI;
var SNOW=[0.93,0.95,0.98], SNOW2=[0.84,0.88,0.94], ROAD=[0.80,0.84,0.90], TRACK=[0.66,0.71,0.79], STONE=[0.50,0.50,0.52], STONE2=[0.40,0.40,0.43], PINE=[0.11,0.27,0.19], PINE2=[0.16,0.34,0.22], BARK=[0.30,0.22,0.17], BARK2=[0.42,0.37,0.33], ICE=[0.66,0.80,0.90], BRICK=[0.52,0.22,0.17], SLATE=[0.23,0.24,0.28];
function rng(seed){ var a=seed>>>0; return function(){ a=(a+0x6D2B79F5)>>>0; var t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function hash(x){ var s=Math.sin(x*127.1+311.7)*43758.5453; return s-Math.floor(s); }
function tint(c,k){ return [c[0]*k,c[1]*k,c[2]*k]; }
function geo(){ return {pos:[],nor:[],col:[],gl:[],idx:[]}; }
function vert(o,x,y,z,n,c,g){ o.pos.push(x,y,z); o.nor.push(n[0],n[1],n[2]); o.col.push(c[0],c[1],c[2]); o.gl.push(g); return o.pos.length/3-1; }
function quad(o,a,b,c,d,n,col,g){ var st=o.pos.length/3; [a,b,c,d].forEach(function(p){ vert(o,p[0],p[1],p[2],n,col,g); }); o.idx.push(st,st+1,st+2,st,st+2,st+3); }
/* a box: centre, half sizes */
function box(o,c,h,col,g){ var x0=c[0]-h[0],x1=c[0]+h[0],y0=c[1]-h[1],y1=c[1]+h[1],z0=c[2]-h[2],z1=c[2]+h[2];
  quad(o,[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[0,1,0],col,g); quad(o,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col,g); quad(o,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],col,g);
  quad(o,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col,g); quad(o,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col,g); }
/* a round post or a cone: from y0 up h, radius r0 at the foot and r1 at the top */
function cyl(o,c,r0,r1,h,col,g,seg,col1){ seg=seg||8; var st=o.pos.length/3, sl=(r0-r1)/h, nl=Math.hypot(1,sl);
  for(var i=0;i<=seg;i++){ var t=TAU*i/seg, cs=Math.cos(t), sn=Math.sin(t), n=[cs/nl,sl/nl,sn/nl]; vert(o,c[0]+cs*r0,c[1],c[2]+sn*r0,n,col,g); vert(o,c[0]+cs*r1,c[1]+h,c[2]+sn*r1,n,col1||col,g); }
  for(i=0;i<seg;i++){ var a=st+i*2; o.idx.push(a,a+1,a+2,a+1,a+3,a+2); }
  if(r1>0.01){ var ct=vert(o,c[0],c[1]+h,c[2],[0,1,0],col1||col,g), s2=o.pos.length/3; for(i=0;i<=seg;i++){ t=TAU*i/seg; vert(o,c[0]+Math.cos(t)*r1,c[1]+h,c[2]+Math.sin(t)*r1,[0,1,0],col1||col,g); } for(i=0;i<seg;i++) o.idx.push(ct,s2+i+1,s2+i); } }
function ball(o,c,r,col,g,U,V){ U=U||10; V=V||7; var st=o.pos.length/3; for(var j=0;j<=V;j++){ var ph=PI*j/V; for(var i=0;i<=U;i++){ var th=TAU*i/U, n=[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)], l=Math.hypot(n[0]/r[0],n[1]/r[1],n[2]/r[2]);
      vert(o,c[0]+n[0]*r[0],c[1]+n[1]*r[1],c[2]+n[2]*r[2],[n[0]/r[0]/l,n[1]/r[1]/l,n[2]/r[2]/l],typeof col==='function'?col(n):col,g); } }
  for(j=0;j<V;j++) for(i=0;i<U;i++){ var a=st+j*(U+1)+i,b=a+1,cc=a+U+1,d=cc+1; o.idx.push(a,b,cc,b,d,cc); } }
/* a flat round patch on the ground */
function disc(o,c,rx,rz,col,g,seg,edge){ seg=seg||20; var ct=vert(o,c[0],c[1],c[2],[0,1,0],col,g), st=o.pos.length/3; for(var i=0;i<=seg;i++){ var t=TAU*i/seg; vert(o,c[0]+Math.cos(t)*rx,c[1],c[2]+Math.sin(t)*rz,[0,1,0],edge||col,g); } for(i=0;i<seg;i++) o.idx.push(ct,st+i+1,st+i); }
/* put something made around its own middle (y from the ground, +z its front) into the world at x,z, turned by yaw */
function put(o,p,x,z,yaw,y){ var st=o.pos.length/3, c=Math.cos(yaw), s=Math.sin(yaw), i; y=(y||0)+FLOOR;
  for(i=0;i<p.pos.length;i+=3){ var lx=p.pos[i], lz=p.pos[i+2]; o.pos.push(x+lx*c+lz*s,y+p.pos[i+1],z-lx*s+lz*c); lx=p.nor[i]; lz=p.nor[i+2]; o.nor.push(lx*c+lz*s,p.nor[i+1],-lx*s+lz*c); }
  for(i=0;i<p.col.length;i++) o.col.push(p.col[i]); for(i=0;i<p.gl.length;i++) o.gl.push(p.gl[i]); for(i=0;i<p.idx.length;i++) o.idx.push(p.idx[i]+st); }

/* ---- the sign sheet: one picture holding every sign's words. Each entry: {text, style, x,y,w,h in pixels} ---- */
var SHEET=2048, SLOT={blade:[512,112],park:[512,224],gate:[1024,128],stop:[224,224],mcd:[512,256],marble:[1024,96],lib:[512,112],art:[256,256]};
function Signs(list){ var x=0, y=0, rowH=0, self=this; this.list=[]; this.by={};
  list.forEach(function(e){ var sz=SLOT[e.style]; if(x+sz[0]>SHEET){ x=0; y+=rowH; rowH=0; } var it={text:e.text,style:e.style,sub:e.sub,x:x,y:y,w:sz[0],h:sz[1]}; x+=sz[0]; rowH=Math.max(rowH,sz[1]); self.list.push(it); self.by[e.style+':'+e.text]=it; }); }
/* a board showing one sign, in its own space: w wide, h tall, its foot at height y */
function board(p,it,w,h,y,z){ var u0=it.x/SHEET, u1=(it.x+it.w)/SHEET, v0=it.y/SHEET, v1=(it.y+it.h)/SHEET, st=p.pos.length/3; z=z||0.05;
  vert(p,-w/2,y,z,[0,0,1],[u0,v1,0],10); vert(p,w/2,y,z,[0,0,1],[u1,v1,0],10); vert(p,w/2,y+h,z,[0,0,1],[u1,v0,0],10); vert(p,-w/2,y+h,z,[0,0,1],[u0,v0,0],10); p.idx.push(st,st+1,st+2,st,st+2,st+3); }

/* ---- things that stand beside the road, each made around its own middle ---- */
function pine(R,size){ var p=geo(), h=size*(2.6+R()*1.6), r=size*(0.85+R()*0.35), tiers=3+(R()<0.5?1:0), y=0.5*size; cyl(p,[0,0,0],0.13*size,0.10*size,y+0.3,BARK,0,6);
  for(var k=0;k<tiers;k++){ var f=k/tiers, rr=r*(1-0.72*f), hh=(h-y)/tiers*1.5, g=k%2?PINE2:PINE; cyl(p,[0,y,0],rr,0,hh,g,0,9,tint(g,0.8)); cyl(p,[0,y+hh*0.34,0],rr*0.62,0,hh*0.68,SNOW,1,9); y+=(h-0.5*size)/tiers*0.78; }
  return p; }
function bare(R,size){ var p=geo(), h=size*(2.2+R()*1.2); cyl(p,[0,0,0],0.17*size,0.07*size,h,BARK2,0,6);
  for(var k=0;k<5;k++){ var a=R()*TAU, y=h*(0.42+0.11*k), len=size*(0.8+R()*0.7), q=geo(); cyl(q,[0,0,0],0.055*size,0.02,len,BARK2,0,5); box(q,[0,len*0.55,0.03],[0.035,len*0.28,0.02],SNOW,1);
    var st=p.pos.length/3, t=0.9+R()*0.35, ct=Math.cos(t), sn=Math.sin(t), ca=Math.cos(a), sa=Math.sin(a);                     // lean each branch out and turn it round the trunk
    for(var i=0;i<q.pos.length;i+=3){ var x=q.pos[i], yy=q.pos[i+1], z=q.pos[i+2], y2=yy*ct-z*sn, z2=yy*sn+z*ct; p.pos.push(x*ca+z2*sa,y+y2,-x*sa+z2*ca); x=q.nor[i]; yy=q.nor[i+1]; z=q.nor[i+2]; y2=yy*ct-z*sn; z2=yy*sn+z*ct; p.nor.push(x*ca+z2*sa,y2,-x*sa+z2*ca); }
    p.col=p.col.concat(q.col); p.gl=p.gl.concat(q.gl); q.idx.forEach(function(j){ p.idx.push(j+st); }); }
  return p; }
var HOUSE=[[0.93,0.92,0.88],[0.90,0.80,0.52],[0.56,0.17,0.14],[0.57,0.64,0.54],[0.44,0.52,0.63],[0.63,0.60,0.56],[0.93,0.92,0.88]], DOOR=[[0.55,0.10,0.10],[0.10,0.28,0.16],[0.08,0.09,0.12],[0.15,0.22,0.42]];
/* a New England house: clapboard, shutters, a wreath on the door, snow on the roof, sometimes a lit window */
function house(R,brick,o){ o=o||{}; var p=geo(), w=1.75+R()*0.45, d=1.5+R()*0.3, h=2.0+(R()<0.5?0.9:0), wall=brick?BRICK:HOUSE[Math.floor(R()*HOUSE.length)], trim=[0.96,0.96,0.94], rh=1.0+R()*0.3, ov=0.16, i;
  if(brick){ w=3.0; d=1.9; h=2.9; }
  box(p,[0,h/2,0],[w,h/2,d],wall,0); box(p,[0,0.06,0],[w+0.03,0.06,d+0.03],STONE2,0);
  var n1=[0,d+ov,rh], l=Math.hypot(n1[1],n1[2]), nf=[0,n1[1]/l,n1[2]/l], nb=[0,nf[1],-nf[2]], e=w+ov, y0=h-0.02;            // roof: two slopes, the ridge running across the front
  quad(p,[-e,y0,d+ov],[e,y0,d+ov],[e,y0+rh,0],[-e,y0+rh,0],nf,SNOW,1); quad(p,[e,y0,-d-ov],[-e,y0,-d-ov],[-e,y0+rh,0],[e,y0+rh,0],nb,SNOW,1);
  [1,-1].forEach(function(sg){ var st=p.pos.length/3, nn=[sg,0,0]; vert(p,sg*w,h,d,nn,wall,0); vert(p,sg*w,h,-d,nn,wall,0); vert(p,sg*w,h+rh*d/(d+ov),0,nn,wall,0); p.idx.push(st,st+1,st+2);
    quad(p,[sg*e,y0-0.05,d+ov],[sg*e,y0+rh-0.05,0],[sg*e,y0+rh+0.03,0],[sg*e,y0+0.03,d+ov],nn,SLATE,0); quad(p,[sg*e,y0-0.05,-d-ov],[sg*e,y0+rh-0.05,0],[sg*e,y0+rh+0.03,0],[sg*e,y0+0.03,-d-ov],nn,SLATE,0); });
  box(p,[0,y0-0.04,d+ov],[e,0.04,0.03],SLATE,0);
  var cx=(R()<0.5?-1:1)*w*0.5; box(p,[cx,h+rh*0.75,-0.3],[0.2,rh*0.5,0.2],BRICK,0); box(p,[cx,h+rh*1.26,-0.3],[0.24,0.04,0.24],SNOW,1);
  var dc=DOOR[Math.floor(R()*DOOR.length)], dx=brick?0:(R()<0.5?0:(R()<0.5?-1:1)*w*0.45); box(p,[dx,0.62,d+0.02],[0.3,0.56,0.02],dc,0); box(p,[dx,1.22,d+0.02],[0.36,0.05,0.03],trim,0); box(p,[dx,0.05,d+0.3],[0.5,0.06,0.3],STONE,0); box(p,[dx,0.12,d+0.3],[0.48,0.02,0.28],SNOW,1);
  ball(p,[dx,0.86,d+0.06],[0.16,0.16,0.03],[0.10,0.36,0.16],0,8,4); ball(p,[dx,0.74,d+0.09],[0.045,0.045,0.02],[0.75,0.08,0.08],0,6,3);   // the wreath and its bow
  var rows=h>2.5?[0.85,2.0]:[0.85], cols=brick?[-2.2,-1.1,1.1,2.2]:[-w*0.62,w*0.62,0].filter(function(x){ return Math.abs(x-dx)>0.5; });
  rows.forEach(function(wy){ (wy>1.5&&!brick?[-w*0.62,0,w*0.62]:cols).forEach(function(wx){ var lit=R()<(o.lit==null?0.3:o.lit); box(p,[wx,wy,d+0.015],[0.2,0.3,0.015],lit?[1.0,0.84,0.50]:[0.30,0.38,0.50],lit?2:0); box(p,[wx,wy,d+0.02],[0.215,0.02,0.02],trim,0); box(p,[wx,wy+0.31,d+0.02],[0.23,0.025,0.03],trim,0);
      if(!brick){ box(p,[wx-0.27,wy,d+0.015],[0.055,0.3,0.015],dc,0); box(p,[wx+0.27,wy,d+0.015],[0.055,0.3,0.015],dc,0); } }); });
  for(i=0;i<3;i++) ball(p,[(i-1)*w*0.55+(dx===0&&i===1?0.9:0),0.16,d+0.42],[0.34,0.22,0.26],SNOW,1,8,5);                                  // bushes under the snow
  if(o.xmas) bulbs(p,e,y0-0.07,d+ov+0.02,o.xmas===2?1:R()<0.5?0:1);                                                                       // Christmas lights along the eave
  if(o.xmas===2){ bulbs(p,0.42,1.25,d+0.05,1,true,dx); bulbs(p,w*0.95,0.33,d+0.6,0); }                                                  // the house she was sent to: round the door and over the bushes too
  return {geo:p,w:w,d:d}; }
/* a string of Christmas bulbs along x from -e to e at height y, z out front. many colours (k 1) or all warm white (k 0). door: an arch round a door at dx instead */
var BULB=[[1.0,0.16,0.12],[0.15,0.85,0.30],[0.25,0.45,1.0],[1.0,0.70,0.12],[0.95,0.35,0.85]], WARM=[1.0,0.86,0.55];
function bulbs(p,e,y,z,k,door,dx){ var n, i, c;
  if(door){ n=11; for(i=0;i<n;i++){ var a=PI*i/(n-1); c=k?BULB[i%BULB.length]:WARM; box(p,[(dx||0)+Math.cos(a)*e,y-0.62+Math.sin(a)*0.75,z],[0.028,0.034,0.02],c,2); } return; }
  n=Math.max(4,Math.round(2*e/0.27)); box(p,[0,y+0.035,z-0.005],[e,0.006,0.006],[0.10,0.18,0.10],0);
  for(i=0;i<n;i++){ var x=-e+(i+0.5)*2*e/n, sag=0.045*Math.sin(PI*((x+e)%(2*e/3))/(2*e/3)); c=k?BULB[i%BULB.length]:WARM; box(p,[x,y-sag,z],[0.026,0.036,0.02],c,2); } }
/* Mom's building at the end of the way home: three storeys of brick, every window lit, a wreath on the door, lights along the cornice */
function homeBlock(){ var p=geo(), w=3.4, d=2.4, h=5.6, B=[0.55,0.25,0.19], T=[0.92,0.90,0.86], i, x, y;
  box(p,[0,h/2,0],[w,h/2,d],B,0); box(p,[0,0.08,0],[w+0.05,0.08,d+0.05],STONE2,0); box(p,[0,h+0.1,0],[w+0.12,0.1,d+0.12],T,0); box(p,[0,h+0.24,0],[w+0.1,0.05,d+0.1],SNOW,1);
  for(y=1.0;y<h-0.4;y+=1.6) for(x=-2.55;x<=2.6;x+=1.02){ if(y<1.5&&Math.abs(x)<0.6) continue; box(p,[x,y,d+0.015],[0.23,0.42,0.015],[1.0,0.82,0.48],2); box(p,[x,y-0.44,d+0.035],[0.29,0.03,0.04],T,0); box(p,[x,y+0.46,d+0.03],[0.28,0.035,0.035],T,0); box(p,[x,y-0.47,d+0.07],[0.27,0.012,0.04],SNOW,1); }
  box(p,[0,0.66,d+0.02],[0.36,0.6,0.02],[0.10,0.20,0.13],0); box(p,[0,1.33,d+0.03],[0.44,0.07,0.03],T,0); box(p,[0,1.45,d+0.04],[0.36,0.05,0.02],[1.0,0.86,0.58],2);
  box(p,[0,0.05,d+0.35],[0.7,0.06,0.35],STONE,0); box(p,[0,0.12,d+0.35],[0.68,0.02,0.33],SNOW,1); box(p,[0,0.2,d+0.75],[0.8,0.06,0.18],STONE,0);
  ball(p,[0,0.95,d+0.06],[0.2,0.2,0.03],[0.10,0.36,0.16],0,8,4); ball(p,[0,0.8,d+0.09],[0.05,0.05,0.02],[0.75,0.08,0.08],0,6,3);
  [-0.62,0.62].forEach(function(x){ box(p,[x,1.0,d+0.12],[0.05,0.12,0.05],[0.10,0.10,0.11],0); box(p,[x,1.0,d+0.17],[0.035,0.08,0.005],[1.0,0.84,0.5],2); });   // porch lamps
  bulbs(p,w+0.1,h-0.02,d+0.14,1); for(i=0;i<4;i++) ball(p,[(i-1.5)*1.6,0.18,d+0.55],[0.42,0.24,0.3],SNOW,1,8,5);
  return p; }
function grave(R){ var p=geo(), t=R(), g=tint(STONE,0.85+R()*0.3);
  if(t<0.6){ var w=0.2+R()*0.08, h=0.42+R()*0.2; box(p,[0,h/2,0],[w,h/2,0.06],g,0); cyl(p,[0,h-0.02,0],w,w*0.5,0.09,g,0,8); ball(p,[0,h+0.08,0],[w*0.85,0.045,0.08],SNOW,1,8,4); }
  else if(t<0.85){ box(p,[0,0.38,0],[0.06,0.38,0.05],g,0); box(p,[0,0.52,0],[0.2,0.055,0.05],g,0); box(p,[0,0.585,0],[0.2,0.012,0.05],SNOW,1); box(p,[0,0.77,0],[0.06,0.012,0.05],SNOW,1); }
  else { box(p,[0,0.1,0],[0.2,0.1,0.2],g,0); cyl(p,[0,0.2,0],0.13,0.07,0.95,g,0,4); cyl(p,[0,1.15,0],0.07,0,0.14,SNOW,1,4); }
  return p; }
/* a run of fieldstone wall, len long along its own x, with snow on top */
function wall(R,len,h){ var p=geo(), n=Math.max(1,Math.round(len/0.55)); for(var i=0;i<n;i++){ var x=-len/2+(i+0.5)*len/n, hh=h*(0.82+R()*0.3); box(p,[x,hh/2,0],[len/n*0.52,hh/2,0.2+R()*0.04],tint(R()<0.5?STONE:STONE2,0.85+R()*0.35),0); box(p,[x,hh+0.035,0],[len/n*0.5,0.04,0.2],SNOW,1); } return p; }
function pillar(h){ var p=geo(); box(p,[0,h/2,0],[0.3,h/2,0.3],STONE,0); box(p,[0,h+0.05,0],[0.36,0.05,0.36],STONE2,0); ball(p,[0,h+0.16,0],[0.3,0.12,0.3],SNOW,1,8,5); return p; }
function post(p,h,col){ cyl(p,[0,0,0],0.045,0.045,h,col||[0.36,0.38,0.40],0,6); }
function picnic(){ var p=geo(), W=[0.45,0.30,0.20]; box(p,[0,0.5,0],[0.8,0.03,0.36],W,0); box(p,[0,0.56,0],[0.78,0.04,0.34],SNOW,1); [-0.55,0.55].forEach(function(z){ box(p,[0,0.28,z],[0.8,0.025,0.12],W,0); box(p,[0,0.33,z],[0.78,0.03,0.11],SNOW,1); }); [-0.6,0.6].forEach(function(x){ box(p,[x,0.25,0],[0.04,0.25,0.6],W,0); }); return p; }

/* a shop front in town: brick or clapboard, two or three storeys, a lit window and an awning, snow on the cornice */
var AWN=[[0.12,0.30,0.20],[0.46,0.10,0.12],[0.14,0.20,0.40],[0.30,0.24,0.18]];
function shop(R){ var p=geo(), w=1.8+R()*0.5, d=2.2, h=2.6+(R()<0.5?1.0:0)+R()*0.4, brick=R()<0.65, wall=brick?tint(BRICK,0.8+R()*0.35):HOUSE[Math.floor(R()*HOUSE.length)], aw=AWN[Math.floor(R()*AWN.length)], trim=[0.94,0.93,0.90];
  box(p,[0,h/2,0],[w,h/2,d],wall,0); box(p,[0,h+0.08,0],[w+0.08,0.08,d+0.08],trim,0); box(p,[0,h+0.2,0],[w+0.06,0.04,d+0.06],SNOW,1);
  box(p,[0,0.62,d+0.015],[w*0.82,0.5,0.015],[1.0,0.86,0.58],2); box(p,[0,0.62,d+0.03],[w*0.84,0.03,0.02],trim,0); box(p,[0,1.18,d+0.02],[w*0.86,0.06,0.03],trim,0);
  var st=p.pos.length/3, n=[0,0.8,0.6]; vert(p,-w*0.9,1.32,d+0.03,n,aw,0); vert(p,w*0.9,1.32,d+0.03,n,aw,0); vert(p,w*0.9,1.12,d+0.55,n,aw,0); vert(p,-w*0.9,1.12,d+0.55,n,aw,0); p.idx.push(st,st+1,st+2,st,st+2,st+3);
  box(p,[0,1.15,d+0.56],[w*0.9,0.04,0.012],aw,0);
  for(var y=1.9;y<h-0.3;y+=1.0) [-w*0.5,w*0.5].forEach(function(x){ var lit=R()<0.35; box(p,[x,y,d+0.015],[0.22,0.3,0.015],lit?[1.0,0.84,0.50]:[0.30,0.38,0.50],lit?2:0); box(p,[x,y-0.32,d+0.03],[0.26,0.03,0.03],trim,0); });
  ball(p,[0,1.7,d+0.05],[0.2,0.2,0.04],[0.10,0.36,0.16],0,8,4); ball(p,[0,1.56,d+0.08],[0.05,0.05,0.02],[0.75,0.08,0.08],0,6,3);
  return p; }
/* a street lamp with a wreath and a red bow */
function lamp(){ var p=geo(), K=[0.10,0.11,0.12]; cyl(p,[0,0,0],0.06,0.045,2.6,K,0,6); box(p,[0,2.72,0],[0.13,0.14,0.13],[1.0,0.88,0.6],2); cyl(p,[0,2.86,0],0.17,0.02,0.16,K,0,6); ball(p,[0,2.95,0],[0.12,0.04,0.12],SNOW,1,6,3);
  ball(p,[0,1.9,0.07],[0.2,0.2,0.04],[0.10,0.36,0.16],0,8,4); ball(p,[0,1.77,0.1],[0.05,0.05,0.02],[0.75,0.08,0.08],0,6,3); return p; }
/* a roof of two slopes over a box w wide (x), d deep (z), ridge along z, eaves at y0 */
function gable(p,w,d,y0,rh,col,ov){ ov=ov||0.15; var e=w+ov, l=Math.hypot(rh,e), nl=[-rh/l,e/l,0], nr=[rh/l,e/l,0];
  quad(p,[-e,y0,-d-ov],[-e,y0,d+ov],[0,y0+rh,d+ov],[0,y0+rh,-d-ov],nl,col,1); quad(p,[e,y0,d+ov],[e,y0,-d-ov],[0,y0+rh,-d-ov],[0,y0+rh,d+ov],nr,col,1);
  [d,-d].forEach(function(z){ var st=p.pos.length/3, n=[0,0,z>0?1:-1]; vert(p,-w,y0,z,n,[0.94,0.93,0.90],0); vert(p,w,y0,z,n,[0.94,0.93,0.90],0); vert(p,0,y0+rh*w/e,z,n,[0.94,0.93,0.90],0); p.idx.push(st,st+1,st+2); }); }
function windows(p,w,d,rows,col,glow){ rows.forEach(function(y){ for(var x=-w+0.6;x<=w-0.5;x+=0.95){ box(p,[x,y,d+0.015],[0.2,0.38,0.015],glow&&hash(x*7+y)<0.4?[1.0,0.84,0.5]:[0.30,0.38,0.50],glow&&hash(x*7+y)<0.4?2:0); box(p,[x,y+0.4,d+0.02],[0.24,0.03,0.03],col,0); } }); }
/* the landmarks, each facing +z (the road) */
function mark(kind,o){ var p=geo(), W=[0.95,0.95,0.92], i;
  if(kind==='church'){ var sm=o.small?0.8:1, w=2.0*sm, d=3.2*sm, h=2.9*sm; box(p,[0,h/2,-0.6],[w,h/2,d],W,0); gable(p,w,d,h,1.4*sm,SNOW); box(p,[0,0.75,d-0.58],[0.42,0.75,0.02],[0.18,0.20,0.26],0);
    [-1.2,1.2].forEach(function(x){ box(p,[x*sm,1.5,d-0.585],[0.24,0.6,0.015],[0.98,0.82,0.48],2); });
    var tz=d-0.6+0.05; box(p,[0,h+0.6,tz-0.6],[0.7*sm,h/2+0.9,0.7*sm],W,0); box(p,[0,h*1.5+1.75,tz-0.6],[0.55*sm,0.5,0.55*sm],W,0); box(p,[0,h*1.5+1.75,tz-0.6+0.56*sm],[0.25,0.32,0.01],[0.1,0.1,0.12],0);
    cyl(p,[0,h*1.5+2.25,tz-0.6],0.5*sm,0,2.3*sm,W,0,8); ball(p,[0,h+1.6,tz-0.6+0.72*sm],[0.3,0.3,0.03],[0.94,0.93,0.86],0,10,4); ball(p,[0,h+1.6,tz-0.6+0.74*sm],[0.03,0.22,0.02],[0.1,0.1,0.1],0,4,3); }
  else if(kind==='stonechurch'){ var G=[0.55,0.53,0.50]; box(p,[0,1.6,-1],[2.0,1.6,3.0],G,0); gable(p,2.0,3.0,3.2-0,2.0,SNOW); box(p,[-2.1,2.4,1.5],[0.9,2.4,0.9],G,0); for(i=-1;i<=1;i+=2){ box(p,[-2.1+i*0.62,4.95,1.5+0.62],[0.2,0.18,0.2],G,0); box(p,[-2.1+i*0.62,4.95,1.5-0.62],[0.2,0.18,0.2],G,0); }
    box(p,[-2.1,4.8,1.5],[0.95,0.04,0.95],SNOW,1); box(p,[0,1.9,2.02],[0.5,0.9,0.02],[0.95,0.75,0.4],2); box(p,[0,0.6,2.02],[0.35,0.6,0.02],[0.22,0.12,0.06],0); for(i=-1;i<=1;i+=2) box(p,[i*1.3,1.7,2.01],[0.22,0.6,0.012],[0.75,0.55,0.32],2); }
  else if(kind==='memorial'){ box(p,[0,0.2,0],[0.7,0.2,0.7],STONE2,0); box(p,[0,0.42,0],[0.66,0.02,0.66],SNOW,1); box(p,[0,0.6,0],[0.45,0.2,0.45],STONE,0); cyl(p,[0,0.8,0],0.32,0.18,2.6,STONE,0,4); cyl(p,[0,3.4,0],0.18,0,0.35,STONE,0,4);
    ball(p,[0,0.95,0.47],[0.26,0.26,0.05],[0.10,0.36,0.16],0,8,4); ball(p,[0,0.82,0.52],[0.07,0.07,0.03],[0.75,0.08,0.08],0,6,3); [-1,1].forEach(function(x){ cyl(p,[x*1.2,0,0.4],0.03,0.03,2.1,[0.5,0.5,0.52],0,5); box(p,[x*1.2+x*0.3,1.85,0.4],[0.3,0.2,0.01],[0.70,0.12,0.14],0); }); }
  else if(kind==='school'){ var B=[0.56,0.30,0.22]; box(p,[0,1.4,-1],[4.2,1.4,2.2],B,0); box(p,[0,2.9,-1],[4.3,0.1,2.3],[0.9,0.9,0.88],0); box(p,[0,3.02,-1],[4.25,0.04,2.25],SNOW,1); windows(p,4.2,1.2,[0.9,2.1],[0.9,0.9,0.88],true); box(p,[0,0.6,1.22],[0.45,0.6,0.02],[0.12,0.22,0.35],0); }
  else if(kind==='library'){ var B=[0.50,0.24,0.18], T=[0.86,0.82,0.74]; box(p,[0,1.8,-1.2],[3.4,1.8,2.6],B,0); gable(p,3.4,2.6,3.6,1.6,SNOW); box(p,[0,0.2,1.42],[3.45,0.2,0.02],T,0);
    for(i=-2;i<=2;i++){ if(i===0) continue; box(p,[i*1.25,1.6,1.42],[0.28,0.6,0.015],[1.0,0.84,0.5],2); cyl(p,[i*1.25,2.2,1.425],0.28,0.28,0.01,T,0,10); }
    box(p,[0,2.5,1.5],[1.0,2.5,1.0],B,0); box(p,[0,5.1,1.5],[1.05,0.1,1.05],T,0); cyl(p,[0,5.2,1.5],0.95,0,1.8,SLATE,0,4); ball(p,[0,3.9,2.51],[0.42,0.42,0.02],[0.96,0.94,0.86],0,12,4); ball(p,[0,3.9,2.53],[0.03,0.3,0.02],[0.08,0.08,0.08],0,4,3);
    box(p,[0,0.75,2.51],[0.42,0.75,0.015],[0.22,0.12,0.06],0); box(p,[0,1.75,2.51],[0.5,0.25,0.015],[1.0,0.84,0.5],2); for(i=0;i<3;i++) box(p,[0,0.06+i*0.12,2.7+0.25*(2-i)],[0.9,0.06,0.13],T,0); }
  else if(kind==='fire'){ var B=[0.55,0.26,0.20]; box(p,[0,1.7,-1],[4.0,1.7,2.4],B,0); box(p,[0,3.45,-1],[4.1,0.06,2.5],[0.86,0.82,0.74],0); box(p,[0,3.53,-1],[4.05,0.04,2.45],SNOW,1);
    for(i=-1;i<=1;i++){ box(p,[i*2.4,1.05,1.42],[0.95,1.05,0.02],[0.62,0.10,0.10],0); for(var k=0;k<4;k++) box(p,[i*2.4,0.3+k*0.5,1.445],[0.9,0.02,0.005],[0.5,0.08,0.08],0); box(p,[i*2.4,1.5,1.445],[0.7,0.14,0.005],[0.9,0.85,0.7],2); }
    windows(p,4.0,1.4,[2.7],[0.86,0.82,0.74],true); }
  else if(kind==='grocery'){ var B=[0.42,0.36,0.30]; box(p,[0,1.5,-3],[8.0,1.5,4.0],B,0); box(p,[0,3.05,-3],[8.05,0.05,4.05],SNOW,1); box(p,[0,1.0,1.02],[6.0,0.7,0.02],[1.0,0.86,0.58],2); box(p,[0,2.1,1.06],[8.05,0.35,0.06],[0.18,0.30,0.20],0);
    for(i=-3;i<=3;i++){ var cc=[[0.6,0.1,0.1],[0.2,0.3,0.5],[0.85,0.85,0.85],[0.15,0.15,0.17]][Math.floor(hash(i*3.7)*4)]; var cx=i*2.0, cz=4.5+(i%2)*2.6; box(p,[cx,0.35,cz],[0.55,0.25,1.05],cc,0); box(p,[cx,0.75,cz-0.1],[0.5,0.2,0.6],tint(cc,0.9),0); box(p,[cx,0.98,cz-0.1],[0.5,0.05,0.62],SNOW,1); box(p,[cx,0.62,cz+0.7],[0.52,0.04,0.32],SNOW,1); } }
  else if(kind==='farmstand'){ var RB=[0.56,0.16,0.12], WD=[0.86,0.84,0.78]; box(p,[0,1.3,-1.2],[3.2,1.3,2.0],RB,0); gable(p,3.2,2.0,2.6,1.3,SNOW); box(p,[0,1.0,0.82],[2.4,0.75,0.02],[1.0,0.86,0.58],2);
    for(i=-1;i<=1;i+=2) box(p,[i*2.9,1.3,0.83],[0.08,1.3,0.03],WD,0); box(p,[0,2.0,0.84],[3.25,0.06,0.03],WD,0);
    for(i=-2;i<=2;i++){ var tz=2.2+Math.abs(i)*0.15; cyl(p,[i*1.25,0,tz],0.04,0.04,0.9,[0.32,0.22,0.15],0,5); cyl(p,[i*1.25,0.9,tz],0.55,0.02,1.6,PINE,0,8,tint(PINE,0.8)); cyl(p,[i*1.25,1.35,tz],0.34,0.0,0.9,SNOW,1,8); }   // Christmas trees for sale out front
    box(p,[-2.3,0.45,1.6],[0.55,0.45,0.35],[0.45,0.30,0.18],0); for(i=0;i<6;i++) ball(p,[-2.62+i*0.13,0.95,1.6+(i%2)*0.1],[0.1,0.1,0.1],[0.95,0.45,0.08],0,6,4);                      // a crate of pumpkins left from the fall
    bulbs(p,3.3,2.55,0.95,1); }
  else if(kind==='mcd'){ var B=[0.62,0.50,0.36], Y=[1.0,0.78,0.10]; box(p,[0,1.25,-1],[3.6,1.25,2.6],B,0); var st=p.pos.length/3;
    box(p,[0,2.75,-1],[3.9,0.25,2.9],[0.25,0.20,0.17],0); box(p,[0,3.04,-1],[3.85,0.04,2.85],SNOW,1); box(p,[0,1.2,1.62],[3.0,0.75,0.02],[1.0,0.86,0.58],2); box(p,[0,0.6,1.64],[0.45,0.6,0.02],[0.25,0.20,0.17],0);
    cyl(p,[4.6,0,2.6],0.12,0.12,5.7,[0.25,0.25,0.28],0,8); }
  return p; }
/* a boxy vehicle facing +z: the fire truck. Its lights are drawn separately so they can flash. */
function firetruck(){ var p=geo(), RD=[0.70,0.08,0.08], WH=[0.95,0.95,0.92], DK=[0.12,0.13,0.15];
  box(p,[0,1.15,-0.8],[1.05,0.7,1.9],RD,0); box(p,[0,1.25,1.55],[0.98,0.8,0.55],RD,0); box(p,[0,1.55,2.1],[0.85,0.33,0.02],[0.45,0.60,0.72],0); box(p,[0,0.8,-0.8],[1.06,0.06,1.92],WH,0);
  box(p,[0,2.0,-0.8],[0.35,0.06,1.9],[0.75,0.75,0.78],0); for(var z=-2.5;z<=0.9;z+=0.42) box(p,[0,2.07,z],[0.33,0.02,0.03],[0.75,0.75,0.78],0); box(p,[0,1.88,-0.8],[1.0,0.03,1.85],SNOW,1);
  [-0.6,0.6].forEach(function(x){ box(p,[x,0.85,2.12],[0.16,0.1,0.02],[1.0,0.95,0.75],2); });
  [[-0.95,1.45],[0.95,1.45],[-0.95,-1.6],[0.95,-1.6]].forEach(function(w){ var q=geo(); cyl(q,[0,0,0],0.42,0.42,0.3,DK,0,12); var s2=p.pos.length/3; for(var i=0;i<q.pos.length;i+=3){ p.pos.push(w[0]+(w[0]<0?-1:1)*(q.pos[i+1]-0.15),0.42+q.pos[i],w[1]+q.pos[i+2]); p.nor.push(q.nor[i+1],q.nor[i],q.nor[i+2]); } p.col=p.col.concat(q.col); p.gl=p.gl.concat(q.gl); q.idx.forEach(function(k){ p.idx.push(k+s2); }); });
  return p; }
function beacon(){ var p=geo(); box(p,[0,0,0],[0.18,0.09,0.12],[1,1,1],2); return p; }
/* a child in a puffy snowsuit, a pom-pom hat; colour comes from the tint */
function kid(){ var p=geo(), c=[1,1,1], F=[0.93,0.78,0.66], K=[0.15,0.15,0.18]; [-0.09,0.09].forEach(function(x){ cyl(p,[x,0,0],0.08,0.075,0.34,c,0,6); box(p,[x,0.04,0.04],[0.08,0.045,0.11],K,0); }); ball(p,[0,0.55,0],[0.22,0.25,0.18],c,0,10,7);
  [-1,1].forEach(function(s){ ball(p,[s*0.24,0.55,0.02],[0.07,0.18,0.07],c,0,6,5); }); ball(p,[0,0.92,0],[0.15,0.15,0.15],F,0,10,7); ball(p,[0,0.99,-0.01],[0.16,0.11,0.16],c,0,10,6); ball(p,[0,1.12,-0.01],[0.06,0.06,0.06],[0.96,0.96,0.94],0,6,4);
  ball(p,[-0.05,0.94,0.14],[0.018,0.022,0.01],K,0,4,3); ball(p,[0.05,0.94,0.14],[0.018,0.022,0.01],K,0,4,3); box(p,[0,0.75,0.13],[0.17,0.05,0.06],[0.95,0.95,0.94],0); return p; }
function guard(){ var p=geo(), O=[0.98,0.62,0.12], Y=[0.85,0.95,0.25], K=[0.15,0.15,0.18], F=[0.85,0.70,0.58]; [-0.12,0.12].forEach(function(x){ cyl(p,[x,0,0],0.1,0.09,0.75,K,0,6); }); ball(p,[0,1.05,0],[0.28,0.4,0.2],O,0,10,7); box(p,[0,1.1,0.17],[0.25,0.04,0.02],Y,0);
  ball(p,[0,1.6,0],[0.16,0.18,0.16],F,0,10,7); ball(p,[0,1.7,0],[0.17,0.1,0.17],K,0,10,5); ball(p,[0.32,1.1,0.08],[0.08,0.25,0.08],O,0,6,5); cyl(p,[0.4,1.1,0.12],0.025,0.025,1.0,[0.85,0.85,0.85],0,5); box(p,[0.4,2.25,0.12],[0.21,0.21,0.015],[0.97,0.97,0.95],0); box(p,[0.4,2.25,0.137],[0.18,0.18,0.004],[0.80,0.12,0.10],0); box(p,[0.4,2.25,0.142],[0.13,0.03,0.002],[0.97,0.97,0.95],0); return p; }
function pigeon(){ var p=geo(), G=[0.55,0.56,0.62], D=[0.36,0.38,0.44]; ball(p,[0,0.12,0],[0.08,0.08,0.13],G,0,8,6); ball(p,[0,0.2,0.1],[0.055,0.055,0.055],D,0,8,5); ball(p,[0,0.2,0.155],[0.012,0.012,0.03],[0.8,0.7,0.6],0,4,3); box(p,[0,0.11,-0.15],[0.04,0.012,0.06],D,0); [-0.03,0.03].forEach(function(x){ box(p,[x,0.03,0.01],[0.008,0.03,0.008],[0.8,0.35,0.35],0); }); return p; }
function pwing(){ var p=geo(); ball(p,[0.09,0,0],[0.1,0.012,0.06],[0.48,0.50,0.56],0,6,3); return p; }
/* a commuter train car, 6 long, its floor at y=0, facing +z */
function traincar(){ var p=geo(), P=[0.42,0.20,0.48], S=[0.78,0.79,0.82]; box(p,[0,0.95,0],[0.75,0.85,3.0],S,0); box(p,[0,0.95,0],[0.76,0.18,3.0],P,0); box(p,[0,1.82,0],[0.7,0.05,2.95],SNOW,1);
  for(var z=-2.6;z<=2.6;z+=0.65) [-1,1].forEach(function(s){ box(p,[s*0.765,1.32,z],[0.01,0.2,0.24],[1.0,0.86,0.58],2); }); box(p,[0,0.05,0],[0.6,0.1,2.8],[0.15,0.15,0.17],0); return p; }
/* a giant snowball, radius 1 about its middle, lumpy */
function snowball(){ var p=geo(), st=0; ball(p,[0,0,0],[1,1,1],SNOW,1,16,11); for(var i=0;i<p.pos.length;i+=3){ var x=p.pos[i], y=p.pos[i+1], z=p.pos[i+2], k=1+0.07*Math.sin(x*5.1+y*3.3)*Math.cos(z*4.7-y*2.1); p.pos[i]*=k; p.pos[i+1]*=k; p.pos[i+2]*=k; }
  [[0.6,0.5,0.55],[-0.7,-0.2,0.6],[0.1,0.8,-0.55],[-0.3,-0.75,-0.6]].forEach(function(c){ ball(p,c,[0.28,0.22,0.26],SNOW2,1,6,4); }); return p; }
/* lay a mesh down on its back: what pointed up now points toward -z */
function lie(q){ for(var i=0;i<q.pos.length;i+=3){ var y=q.pos[i+1], z=q.pos[i+2]; q.pos[i+1]=z; q.pos[i+2]=-y; y=q.nor[i+1]; z=q.nor[i+2]; q.nor[i+1]=z; q.nor[i+2]=-y; } return q; }
function addTo(p,q,dx,dy,dz){ var st=p.pos.length/3; for(var i=0;i<q.pos.length;i+=3) p.pos.push(q.pos[i]+dx,q.pos[i+1]+dy,q.pos[i+2]+dz); p.nor=p.nor.concat(q.nor); p.col=p.col.concat(q.col); p.gl=p.gl.concat(q.gl); q.idx.forEach(function(k){ p.idx.push(k+st); }); }
function wheels(p,list,r,w){ list.forEach(function(wh){ var q=geo(); cyl(q,[0,0,0],r,r,w,[0.12,0.13,0.15],0,12); var s2=p.pos.length/3; for(var i=0;i<q.pos.length;i+=3){ p.pos.push(wh[0]+(wh[0]<0?-1:1)*(q.pos[i+1]-w/2),r+q.pos[i],wh[1]+q.pos[i+2]); p.nor.push(q.nor[i+1],q.nor[i],q.nor[i+2]); } p.col=p.col.concat(q.col); p.gl=p.gl.concat(q.gl); q.idx.forEach(function(k){ p.idx.push(k+s2); }); }); }
/* a pickup with a Christmas tree lying in the bed, facing +z. Mitzy rides on the tailgate end of the bed (y 0.95, z -1.75). */
function pickup(){ var p=geo(), G=[0.16,0.33,0.26], DK=[0.12,0.13,0.15], GL=[0.45,0.60,0.72];
  box(p,[0,0.85,1.6],[1.0,0.42,1.45],G,0); box(p,[0,1.55,1.05],[0.95,0.42,0.75],G,0); box(p,[0,1.6,1.82],[0.85,0.28,0.02],GL,0); box(p,[0,1.99,1.05],[0.93,0.03,0.73],SNOW,1);
  box(p,[0,0.62,-0.85],[1.0,0.2,1.15],G,0); box(p,[0.97,1.0,-0.85],[0.04,0.25,1.15],G,0); box(p,[-0.97,1.0,-0.85],[0.04,0.25,1.15],G,0); box(p,[0,1.0,-1.98],[1.0,0.25,0.04],G,0); box(p,[0,0.84,-0.85],[0.93,0.02,1.1],[0.25,0.22,0.2],0);
  [-0.65,0.65].forEach(function(x){ box(p,[x,0.95,3.06],[0.17,0.1,0.02],[1.0,0.95,0.75],2); box(p,[x,0.95,-2.03],[0.12,0.08,0.02],[0.9,0.12,0.1],2); });
  var t=lie((function(){ var q=geo(); cyl(q,[0,0,0],0.07,0.07,0.45,BARK,0,6); cyl(q,[0,0.45,0],0.55,0.0,1.9,PINE,0,8); cyl(q,[0,0.25,0],0.45,0.0,1.2,PINE2,0,8); return q; })()); addTo(p,t,0.15,1.2,1.0);
  box(p,[0.15,1.25,-0.05],[0.6,0.04,0.04],[0.85,0.15,0.12],0);
  wheels(p,[[-0.95,2.1],[0.95,2.1],[-0.95,-1.2],[0.95,-1.2]],0.42,0.3); return p; }
/* the town bus, facing +z, 10 long. Mitzy rides on the roof at the back (y 2.95, z -4.2). */
function bus(){ var p=geo(), W=[0.93,0.92,0.88], B=[0.16,0.36,0.62], GL=[0.30,0.40,0.52];
  box(p,[0,1.65,0],[1.2,1.25,5.0],W,0); box(p,[0,0.75,0],[1.21,0.32,5.01],B,0); box(p,[0,2.92,0],[1.18,0.03,4.95],SNOW,1);
  for(var z=-4.2;z<=3.6;z+=1.2) [-1,1].forEach(function(sd){ box(p,[sd*1.21,1.85,z],[0.01,0.45,0.5],GL,0); });
  box(p,[0,1.9,5.01],[1.05,0.6,0.01],GL,0); box(p,[0,2.62,5.02],[0.8,0.15,0.01],[1.0,0.72,0.15],2); [-0.8,0.8].forEach(function(x){ box(p,[x,0.75,5.03],[0.15,0.1,0.02],[1.0,0.95,0.75],2); box(p,[x,0.85,-5.03],[0.12,0.12,0.02],[0.9,0.12,0.1],2); });
  wheels(p,[[-1.1,3.4],[1.1,3.4],[-1.1,-3.2],[1.1,-3.2]],0.5,0.32); return p; }
/* one McDonald's fry, for Floofy to hold in her mouth: along x, centred */
function fry(){ var p=geo(); box(p,[0,0,0],[0.08,0.012,0.012],[0.98,0.78,0.30],0); box(p,[0.081,0,0],[0.002,0.0125,0.0125],[0.85,0.62,0.22],0); return p; }
/* where she can hop on: a soft glow laid on a vehicle, 1 x 1 */
function glowq(){ var p=geo(); disc(p,[0,0,0],0.5,0.5,[1.0,0.85,0.4],2,20,[0,0,0]); return p; }
function sunpatch(){ var p=geo(), c=[1.0,0.88,0.62]; disc(p,[0,0,0],0.75,0.95,c,2,28,c); disc(p,[0,-0.0005,0],1.15,1.4,c,2,28,[1,1,1]); return p; }
/* a wooden toboggan, its front curled up, facing +z, 3.4 long. Mitzy sits up front (y 0.2, z 0.85); there is room for three behind her. */
function sled(){ var p=geo(), W=[0.66,0.44,0.26], W2=[0.52,0.33,0.19], RP=[0.80,0.12,0.12], i;
  for(i=-2;i<=2;i++) box(p,[i*0.13,0.06,-0.05],[0.058,0.022,1.6],i%2?W2:W,0);                                      // the slats
  var st=p.pos.length/3; for(var j=0;j<=8;j++){ var a=PI*j/8*0.95, y=0.06+0.3*(1-Math.cos(a)), z=1.55+0.3*Math.sin(a), n=[0,Math.cos(a),-Math.sin(a)]; vert(p,-0.33,y,z,n,W,0); vert(p,0.33,y,z,n,W,0); } for(j=0;j<8;j++){ var b=st+j*2; p.idx.push(b,b+2,b+1,b+1,b+2,b+3); }   // the curl
  for(i=-1;i<=1;i++) box(p,[0,0.1,i*1.1],[0.32,0.022,0.035],W2,0);                                                   // cross bars
  [-1,1].forEach(function(sx){ cyl(p,[sx*0.36,0.12,-1.5],0.02,0.02,0.01,RP,0,4); box(p,[sx*0.36,0.16,0.0],[0.018,0.018,1.5],RP,0); });   // the rope rails
  box(p,[0,0.0,-0.05],[0.3,0.006,1.58],[0.12,0.12,0.13],0); box(p,[0,0.09,-0.1],[0.31,0.004,1.4],SNOW,1); return p; }
function vhs(){ var p=geo(); box(p,[0,0.02,0],[0.19,0.025,0.105],[0.07,0.07,0.08],0); box(p,[0,0.046,0.0],[0.12,0.002,0.05],[0.95,0.93,0.86],0); return p; }

/* ---- the street ---- */
function Street(path){ var leg=path.leg, ob=leg.ob||{}, self=this, R=rng(7001+leg.id), i; this.path=path; this.leg=leg; this.items=[]; this.gaps=[]; this.clear=[]; this.sides=[];
  var S=function(m){ return path.sAt(m); }, L=path.L, endName=leg.end.name.replace('Street','St').replace('Road','Rd'), thru=leg.finish==='mcd'||leg.finish==='house'||leg.finish==='home', door=leg.finish==='house'||leg.finish==='home';
  this.thru=thru; this.door=door; var LIT=leg.id>=6?0.72:leg.id===5?0.55:leg.id===4?0.42:0.3, XM=leg.id>=4;   // the way home runs into the evening: more windows lit, and Christmas lights
  // every sign on this leg goes on one sheet
  var sl=[{text:'STOP',style:'stop'}], have={};
  function sign(text,style,sub){ if(have[style+':'+text]) return; have[style+':'+text]=1; sl.push({text:text,style:style,sub:sub}); }
  (leg.blades||[]).forEach(function(b){ sign(b,'blade'); }); leg.cross.forEach(function(c){ if(c.kind==='park') sign(c.name.toUpperCase(),'park','Andover'); else if(c.kind==='gate') sign(c.name.toUpperCase(),'gate'); else sign(c.name,'blade'); });
  if(leg.start==='pond') sign('POMPS POND','park','Town of Andover'); if(!thru&&leg.finish!=='main') sign(endName,'blade'); if(leg.finish==='main') sign('Main St','blade');
  (leg.marks||[]).forEach(function(mk){ if(mk.name) sign(mk.name,mk.kind==='library'||mk.kind==='fire'?'gate':'park'); }); if(leg.finish==='mcd') sign("McDonald's",'mcd');
  this.signs=new Signs(sl);
  function add(type,s,d,o){ o=o||{}; o.type=type; o.s=s; o.d=d; self.items.push(o); return o; }
  function land(m,side){ var z=leg.land[side]; for(var k=0;k<z.length;k++) if(m>=z[k][0]&&m<z[k][1]) return z[k][2]; return 'woods'; }
  function keepClear(s0,s1,sg,gap){ (sg?[sg]:[1,-1]).forEach(function(g){ self.clear.push([s0,s1,g]); if(gap) self.gaps.push([s0+0.6,s1-0.6,g]); }); }
  // side streets and gates: gaps in the plow banks, and nothing planted in the way
  leg.cross.forEach(function(c){ var s=S(c.m), sg=c.side==='L'?1:-1; self.sides.push({s:s,sg:sg,w:c.kind==='gate'?2.1:2.5,kind:c.kind}); self.gaps.push([s-3,s+3,sg]); self.clear.push([s-3.6,s+3.6,sg]);
    if(c.kind==='gate'){ add('pillar',s-2.6,-6.3); add('pillar',s+2.6,-6.3); add('gatesign',s,-6.3,{key:'gate:'+c.name.toUpperCase()}); }
    else if(c.kind==='park') add('sign',s-4.2,sg*4.9,{key:'park:'+c.name.toUpperCase(),w:2.5,h:1.1,y:0.9});
    else if(!c.quiet) add('sign',s-3.6,sg*4.5,{key:'blade:'+c.name,w:2.5,h:0.55,y:2.0}); });
  if(ob.crossers){ var cs=S(ob.crossers.m); keepClear(cs-4.2,cs+4.2,0,true); }
  if(leg.brook){ this.brookS=S(leg.brook); keepClear(this.brookS-3,this.brookS+3,0,true); }
  if(leg.finish==='mcd') this.gaps.push([L-7,L+9,-1]);
  if(leg.bridge){ this.bridge=[S(leg.bridge[0]),S(leg.bridge[1])]; var bm=(this.bridge[0]+this.bridge[1])/2; this.trench=[bm-7,bm+7]; keepClear(this.bridge[0]-1,this.bridge[1]+1,0,true); }
  if(door){ this.gaps.push([-40,-3.5,1],[-40,-3.5,-1]); var hs=this.doorS=L-2.2; keepClear(hs-(leg.finish==='home'?5.2:3.4),hs+(leg.finish==='home'?5.2:3.4),-1); this.gaps.push([hs-0.9,hs+0.9,-1]);   // the house at the end, its walk shoveled through the bank
    add(leg.finish==='home'?'home':'house',hs,leg.finish==='home'?-10.9:-9.6,{seed:3301,xmas:2,lit:0.95}); add('walk',hs,-3.4,{to:leg.finish==='home'?-8.3:-7.7}); }
  else { this.gaps.push([L-1,L+40,1],[L-1,L+40,-1],[-40,-3.5,1],[-40,-3.5,-1]); this.clear.push([L-2,L+7,1],[L-2,L+7,-1]); }
  (leg.marks||[]).forEach(function(mk){ var s=S(mk.m), sg=mk.side==='L'?1:-1, w=mk.kind==='grocery'?9:mk.kind==='mcd'?5:mk.kind==='memorial'?2:mk.kind==='library'?6:4.5;
    add('mark',s,sg*(mk.kind==='memorial'?6.2:mk.kind==='grocery'?17:mk.kind==='mcd'?7.5:11.5),{kind:mk.kind,name:mk.name,small:mk.small,sg:sg}); if(!mk.behind) keepClear(s-w,s+w,sg);
    if(mk.name&&mk.kind!=='library'&&mk.kind!=='fire'&&mk.kind!=='mcd') add('sign',s-(mk.kind==='church'?3.4:2.8),sg*4.9,{key:'park:'+mk.name,w:2.7,h:1.15,y:0.9}); });
  function open(s,d){ var sg=d>0?1:-1; for(var k=0;k<self.clear.length;k++){ var c=self.clear[k]; if(c[2]===sg&&s>c[0]&&s<c[1]) return false; } var p=path.at(s); return !(Math.abs(d)>5&&p.k*d>0.55); }   // not in a side street, and not where the road folds on the inside of a bend
  // the start and the end of the leg
  if(leg.start==='pond'){ add('sign',6,-4.9,{key:'park:POMPS POND',w:2.7,h:1.2,y:0.9}); add('picnic',2.5,-6.2,{yaw:0.3}); add('picnic',7.5,6.4,{yaw:-0.5}); }
  (leg.blades||[]).forEach(function(b,k){ var at=k===0?(leg.start==='pond'?S(251)+4:4):S(leg.streets[k]?leg.streets[k].m:0)+4; add('sign',at,4.5,{key:'blade:'+b,w:2.5,h:0.55,y:2.0}); if(k===(leg.blades.length-1)) add('sign',L-9,4.5,{key:'blade:'+b,w:2.5,h:0.55,y:2.0}); });
  if(leg.gate){ add('gatepost',S(leg.gate),4.1); add('gatepost',S(leg.gate),-4.1); }
  if(!thru){ add('sign',L+6.3,-1.2,{key:'blade:'+(leg.finish==='main'?'Main St':endName),w:3.0,h:0.66,y:1.7}); add('stop',L-1.6,-4.3); }
  // woods, houses, the cemetery, the town, by what the map says is on each side
  for(var sgn=-1;sgn<=1;sgn+=2){ var side=sgn>0?'L':'R', s;
    for(s=-10;s<L+14;s+=0.5){ var m=s/path.perM, z=s<0||s>L?(leg.start==='pond'||s>L?'woods':land(0,side)):land(m,side), d;
      if(s>L&&leg.finish!=='woods') z=door?land(leg.metres-1,side):'none';
      if(z==='woods'&&R()<0.62){ d=sgn*(6.4+Math.pow(R(),1.4)*17); if(open(s,d)&&(Math.abs(path.at(s).k)<0.05||Math.abs(d)>9)) add(R()<0.68?'pine':'bare',s,d,{size:(Math.abs(d)<9?0.72:0.95)+R()*0.35,seed:Math.floor(R()*1e6)}); }
      if(z==='houses'&&R()<0.10){ d=sgn*(6.6+R()*14); if(open(s,d)) add(R()<0.5?'pine':'bare',s,d,{size:0.7+R()*0.3,seed:Math.floor(R()*1e6),far:true}); }
      if(z==='town'){ if(Math.abs(s%4.5)<0.01&&open(s,sgn*8.6)&&open(s-1.9,sgn*8.6)&&open(s+1.9,sgn*8.6)) add('shop',s,sgn*8.6,{seed:Math.floor(R()*1e6)}); if(Math.abs(s%6)<0.01&&open(s,sgn*4.25)) add('lamp',s,sgn*4.25,{}); }
      if(z==='cemetery'){ if(Math.abs(s%1)<0.01&&open(s,sgn*6.3)) add('wall',s,sgn*6.3,{seed:Math.floor(R()*1e6)});
        for(var row=0;row<5;row++) if(Math.abs((s+row*0.5)%1.5)<0.01&&R()<0.72){ d=sgn*(8+row*1.9+R()*0.3); if(open(s,d)) add('grave',s+R()*0.3,d,{seed:Math.floor(R()*1e6)}); }
        if(R()<0.035){ d=sgn*(9+R()*10); if(open(s,d)) add(R()<0.5?'pine':'bare',s,d,{size:0.9+R()*0.4,seed:Math.floor(R()*1e6)}); } } }
    var H=leg.houses[side]; for(i=0;i<H.length;i++){ var n=Math.min(3,H[i]), s0=S(i*100), s1=S(Math.min(leg.metres,(i+1)*100)); for(var k=0;k<n;k++){ s=s0+(k+0.5)*(s1-s0)/n+(R()-0.5)*1.2; d=sgn*(8.9+R()*1.6); if(open(s,d)&&open(s-2,d)&&open(s+2,d)&&s<L-4) add('house',s,d,{seed:Math.floor(R()*1e6),brick:R()<0.12,lit:LIT,xmas:XM&&R()<0.6}); } }
    if(door) [L+3.5,L+9].forEach(function(hs2,k){ var d2=sgn*(9.1+k*0.7); if(open(hs2,d2)) add('house',hs2,d2,{seed:Math.floor(R()*1e6),lit:LIT,xmas:R()<0.6}); }); }   // the street goes on past her door
  if(leg.id===1) add('house',S(1703),-10.4,{seed:1703,brick:true});                               // Chapin House, where the map has it
  if(leg.finish==='woods') for(i=-22;i<=22;i+=1){ if(Math.abs(i)>0){ add('wall',L+7.2,i,{seed:900+i,across:true}); if(Math.abs(i)%3===0) add('pine',L+9.5+hash(i)*5,i+hash(i+9),{size:1.1,seed:i+50}); } }   // across the end of the street
  if(leg.finish==='main') for(i=-20;i<=20;i+=4.6) if(Math.abs(i)>3) add('shop',L+10.2,i,{seed:300+Math.round(i*7),across:true});
  this.items.sort(function(a,b){ return a.s-b.s; }); this.nCh=Math.ceil((L+Route.EXT1+Route.EXT0)/CH); }
/* how tall the plow bank stands here (0 where a side street or a gate opens through it) */
Street.prototype.bank=function(s,sg){ var f=1; for(var k=0;k<this.gaps.length;k++){ var g=this.gaps[k]; if(g[2]===sg) f=Math.min(f,1-sstep(g[0]-0.8,g[0]+0.2,s)*(1-sstep(g[1]-0.2,g[1]+0.8,s))); } return f; };
/* one piece of the street: everything from s0 to s0+CH */
Street.prototype.build=function(c){ var path=this.path, self=this, o=geo(), s0=path.s0+c*CH, s1=Math.min(s0+CH,path.s0+path.n-1), L=path.L, s, i, j, R;
  // the road: packed snow, with the wheel tracks showing
  var D=[-3.7,-3.2,-2.3,-1.5,-0.7,0,0.7,1.5,2.3,3.2,3.7], C=[SNOW,ROAD,TRACK,ROAD,TRACK,ROAD,TRACK,ROAD,TRACK,ROAD,SNOW], a0=Math.max(s0,-4), a1=Math.min(s1,this.thru?L+15:L+0.5), st, p;
  if(a1>a0){ st=o.pos.length/3; var rows=0; for(s=a0;s<=a1+1e-6;s+=1){ p=path.at(s); for(j=0;j<D.length;j++){ var k=0.965+0.05*hash(s*3.1+j*17.3), cc=C[j]; if(s<-3) cc=SNOW; vert(o,p.x+p.tz*D[j],FLOOR+0.004,p.z-p.tx*D[j],[0,1,0],tint(cc,k),1); } rows++; }
    for(i=0;i<rows-1;i++) for(j=0;j<D.length-1;j++){ var a=st+i*D.length+j, b=a+1, e=a+D.length, f=e+1; o.idx.push(a,e,b,b,e,f); } }
  // the plow banks, lumpy, on both sides
  var B=[3.5,3.95,4.6,5.3,6.1], Hh=[0,0.44,0.62,0.36,0.0];
  [1,-1].forEach(function(sg){ st=o.pos.length/3; var rows=0; for(s=s0;s<=s1+1e-6;s+=1){ p=path.at(s); var f=self.bank(s,sg)*(0.8+0.4*hash(s*1.7+sg)); for(j=0;j<B.length;j++){ var hh=Hh[j]*f*(0.85+0.3*hash(s*5.3+j*3.1+sg)), sl=j===0?0.75:j===B.length-1?-0.4:(Hh[j+1]-Hh[j-1])*f/(B[j+1]-B[j-1]), nl=Math.hypot(1,sl), d=sg*B[j];
        vert(o,p.x+p.tz*d,FLOOR+0.001+hh,p.z-p.tx*d,[-sg*p.tz*sl/nl,1/nl,sg*p.tx*sl/nl],hh>0.05?SNOW:SNOW2,1); } rows++; }
    for(i=0;i<rows-1;i++) for(j=0;j<B.length-1;j++){ var a=st+i*B.length+j, b=a+1, e=a+B.length, f2=e+1; if(sg>0) o.idx.push(a,e,b,b,e,f2); else o.idx.push(a,b,e,b,f2,e); } });
  // side streets: a plowed way leading off
  this.sides.forEach(function(sd){ if(sd.s<s0-4||sd.s>=s1+4||!(sd.s>=s0&&sd.s<s1)) return; var q=[], w=sd.w, far=sd.kind==='gate'?16:26; [[-w,3.4],[w,3.4],[w,far],[-w,far]].forEach(function(c){ var xz=path.xz(sd.s+c[0],sd.sg*c[1]); q.push([xz[0],FLOOR+0.003,xz[1]]); }); quad(o,q[0],q[1],q[2],q[3],[0,1,0],ROAD,1);
    for(var t=-1;t<=1;t+=2){ q=[]; [[t*0.9-0.3,3.4],[t*0.9+0.3,3.4],[t*0.9+0.3,far],[t*0.9-0.3,far]].forEach(function(c){ var xz=path.xz(sd.s+c[0],sd.sg*c[1]); q.push([xz[0],FLOOR+0.0045,xz[1]]); }); quad(o,q[0],q[1],q[2],q[3],[0,1,0],TRACK,1); } });
  // the brook: ice either side of the road, and stone parapets where the road goes over
  var bs=this.brookS; if(bs>=s0&&bs<s1){ [1,-1].forEach(function(sg){ var q=[]; [[-1.3,3.9],[1.3,3.9],[2.6,26],[-0.4,26]].forEach(function(c){ var xz=path.xz(bs+c[0]+(sg<0?0.8:0),sg*c[1]); q.push([xz[0],FLOOR+0.003,xz[1]]); }); quad(o,q[0],q[1],q[2],q[3],[0,1,0],ICE,0.6);
      var xz=path.xz(bs,sg*3.95), pt=path.at(bs); R=rng(41+sg); put(o,wall(R,5,0.5),xz[0],xz[1],Math.atan2(-pt.tz,pt.tx)); }); }
  // the bridge over the railroad: parapets along the deck, and the cut the trains run in
  var B=this.bridge; if(B&&B[1]>=s0&&B[0]<s1){ R=rng(77); for(s=Math.max(B[0],s0);s<Math.min(B[1],s1);s+=1){ var pt2=path.at(s+0.5); [1,-1].forEach(function(sg){ var xz=path.xz(s+0.5,sg*3.85); put(o,(function(){ var q=geo(); box(q,[0,0.35,0],[0.52,0.35,0.16],[0.62,0.62,0.64],0); box(q,[0,0.72,0],[0.52,0.03,0.17],SNOW,1); return q; })(),xz[0],xz[1],Math.atan2(-pt2.tz,pt2.tx)); }); } }
  // Phillips Street across the end, the crossing and the stop line
  if(this.leg.finish==='mcd'&&c===Math.floor((L-path.s0)/CH)){ var lq=[]; [[-6,3.6],[10,3.6],[10,-20],[-6,-20]].forEach(function(cn){ var xz=path.xz(L+cn[0],cn[1]); lq.push([xz[0],FLOOR+0.0035,xz[1]]); }); lq=[]; [[-8,-3.6],[12,-3.6],[12,-19],[-8,-19]].forEach(function(cn){ var xz=path.xz(L+cn[0],cn[1]); lq.push([xz[0],FLOOR+0.0035,xz[1]]); }); quad(o,lq[0],lq[3],lq[2],lq[1],[0,1,0],ROAD,1); }
  if(!this.thru&&L>=s0-8&&L<s1+8&&c===Math.floor((L-path.s0)/CH)){ var q=[]; [[0.4,-26],[0.4,26],[6.4,26],[6.4,-26]].forEach(function(cn){ var xz=path.xz(L+cn[0],cn[1]); q.push([xz[0],FLOOR+0.0035,xz[1]]); }); quad(o,q[0],q[3],q[2],q[1],[0,1,0],ROAD,1);
    for(var t=-3;t<=3;t+=1){ q=[]; [[-1.2,t-0.25],[-1.2,t+0.25],[0.2,t+0.25],[0.2,t-0.25]].forEach(function(cn){ var xz=path.xz(L+cn[0],cn[1]); q.push([xz[0],FLOOR+0.0055,xz[1]]); }); quad(o,q[0],q[3],q[2],q[1],[0,1,0],[0.97,0.97,0.95],1); } }
  // the pond behind her at the start: ice, out past the snowy beach
  if(c===0&&this.leg.start==='pond'){ var pc=path.xz(-42,0); disc(o,[pc[0],FLOOR+0.002,pc[1]],44,36,ICE,0.6,36,tint(ICE,1.08)); }
  // everything standing beside the road
  this.items.forEach(function(it){ if(it.s<s0||it.s>=s0+CH) return; var xz=path.xz(it.s,it.d), pt=path.at(it.s), face=Math.atan2(-pt.tx,-pt.tz), toRoad=Math.atan2(-(it.d>0?1:-1)*pt.tz,(it.d>0?1:-1)*pt.tx), R=rng(it.seed||1), p;
    if(it.type==='pine'){ put(o,pine(R,it.size),xz[0],xz[1],R()*TAU); disc(o,[xz[0],FLOOR+0.0015,xz[1]],0.9*it.size,0.9*it.size,[0.70,0.76,0.86],1,10,SNOW); }
    else if(it.type==='bare') put(o,bare(R,it.size),xz[0],xz[1],R()*TAU);
    else if(it.type==='house'){ var hs=house(R,it.brick,it); put(o,hs.geo,xz[0],xz[1],toRoad+(R()-0.5)*0.12); }
    else if(it.type==='home') put(o,homeBlock(),xz[0],xz[1],toRoad);
    else if(it.type==='walk'){ var wq=[]; [[-0.55,it.d],[0.55,it.d],[0.55,it.to],[-0.55,it.to]].forEach(function(cn){ var q2=path.xz(it.s+cn[0],cn[1]); wq.push([q2[0],FLOOR+0.0045,q2[1]]); }); quad(o,wq[0],wq[3],wq[2],wq[1],[0,1,0],TRACK,1); }
    else if(it.type==='grave') put(o,grave(R),xz[0],xz[1],toRoad+(R()-0.5)*0.25);
    else if(it.type==='wall') put(o,wall(R,1.04,0.62),xz[0],xz[1],it.across?face:Math.atan2(-pt.tz,pt.tx));
    else if(it.type==='pillar') put(o,pillar(1.7),xz[0],xz[1],toRoad);
    else if(it.type==='gatesign'){ p=geo(); var e=self.signs.by[it.key]; box(p,[0,2.2,0],[2.75,0.36,0.04],[0.10,0.11,0.13],0); board(p,e,5.3,0.66,1.87); put(o,p,xz[0],xz[1],face-0.32); }
    else if(it.type==='sign'){ p=geo(); var en=self.signs.by[it.key], park=it.key.indexOf('park')===0; if(park){ [-1,1].forEach(function(sx){ p2(p,sx*(it.w/2-0.12)); }); } else post(p,it.y+it.h+0.06);
      box(p,[0,it.y+it.h/2,0.09],[it.w/2,it.h/2,0.03],park?[0.33,0.20,0.11]:[0.05,0.33,0.19],0); board(p,en,it.w,it.h,it.y,0.125); if(park) box(p,[0,it.y+it.h+0.05,0],[it.w/2+0.03,0.05,0.07],SNOW,1); put(o,p,xz[0],xz[1],face+(it.d>0?-0.22:0.22)); }
    else if(it.type==='stop'){ p=geo(); post(p,2.5); var es=self.signs.by['stop:STOP']; board(p,es,0.95,0.95,1.6,0.06); put(o,p,xz[0],xz[1],face+0.2); }
    else if(it.type==='picnic') put(o,picnic(),xz[0],xz[1],face+it.yaw);
    else if(it.type==='shop') put(o,shop(R),xz[0],xz[1],it.across?face:toRoad);
    else if(it.type==='lamp') put(o,lamp(),xz[0],xz[1],toRoad);
    else if(it.type==='mark'){ put(o,mark(it.kind,it),xz[0],xz[1],toRoad);
      if(it.name&&(it.kind==='library'||it.kind==='fire')){ p=geo(); var eg=self.signs.by['gate:'+it.name], sw=it.kind==='fire'?4.2:4.8; box(p,[0,0,0],[sw/2+0.06,0.3,0.03],[0.10,0.11,0.13],0); board(p,eg,sw,0.5,-0.25,0.035); for(var t=0;t<p.pos.length;t+=3){ p.pos[t+1]+=it.kind==='fire'?3.05:3.25; p.pos[t+2]+=it.kind==='fire'?1.0:1.0; } put(o,p,xz[0],xz[1],toRoad); }
      if(it.kind==='mcd'){ p=geo(); var em=self.signs.by["mcd:McDonald's"]; board(p,em,2.2,1.1,5.6,0.0); for(var t2=0;t2<p.pos.length;t2+=3){ p.pos[t2]+=4.6; p.pos[t2+2]+=2.72; } put(o,p,xz[0],xz[1],toRoad); } }
    else if(it.type==='gatepost'){ p=geo(); cyl(p,[0,0,0],0.09,0.09,1.1,[0.80,0.66,0.12],0,8); cyl(p,[0,1.1,0],0.12,0,0.14,SNOW,1,8); put(o,p,xz[0],xz[1],0); } });
  function p2(p,x){ var q=geo(); cyl(q,[0,0,0],0.07,0.07,2.3,[0.33,0.20,0.11],0,6); for(var i=0;i<q.pos.length;i+=3) q.pos[i]+=x; var st=p.pos.length/3; p.pos=p.pos.concat(q.pos); p.nor=p.nor.concat(q.nor); p.col=p.col.concat(q.col); p.gl=p.gl.concat(q.gl); q.idx.forEach(function(j){ p.idx.push(j+st); }); }
  return o; };

/* ---- the moving things, each made around its own middle with its feet on y=0 and facing +z ---- */
function goose(){ var p=geo(), BR=[0.47,0.40,0.33], BLK=[0.06,0.06,0.07], W=[0.92,0.91,0.88];
  ball(p,[0,0.36,0],[0.21,0.19,0.36],function(n){ return n[1]<-0.2?W:n[2]>0.55?[0.72,0.68,0.60]:BR; },0,12,8); ball(p,[0,0.37,-0.36],[0.12,0.08,0.13],W,0,8,5); ball(p,[0,0.42,-0.42],[0.09,0.05,0.10],BLK,0,8,5);
  var st=p.pos.length/3; cyl(p,[0,0,0],0.062,0.05,0.44,BLK,0,8); for(var i=st*3;i<p.pos.length;i+=3){ var y=p.pos[i+1], z=p.pos[i+2]; p.pos[i+1]=0.46+y*0.94-z*0.34; p.pos[i+2]=0.26+y*0.34+z*0.94; }   // the neck leans forward
  ball(p,[0,0.92,0.43],[0.075,0.07,0.10],BLK,0,8,6); ball(p,[0,0.90,0.415],[0.079,0.045,0.06],W,0,8,5); cyl(p,[0,0.895,0.5],0.035,0.0,0.001,BLK,0,6); ball(p,[0,0.905,0.545],[0.03,0.022,0.06],BLK,0,6,4);
  [-0.09,0.09].forEach(function(x){ box(p,[x,0.09,0],[0.018,0.09,0.018],[0.10,0.10,0.11],0); box(p,[x,0.012,0.05],[0.05,0.012,0.07],[0.10,0.10,0.11],0); }); return p; }
function wing(){ var p=geo(); ball(p,[0.2,0,0],[0.26,0.03,0.17],[0.40,0.34,0.28],0,8,4); return p; }
function plow(){ var p=geo(), OR=[0.93,0.47,0.10], DK=[0.12,0.13,0.15], YL=[0.96,0.80,0.16];
  box(p,[0,1.15,-0.55],[1.05,0.6,1.45],OR,0); box(p,[0,1.81,-0.55],[1.02,0.07,1.42],SNOW,1); box(p,[0,1.25,1.35],[0.95,0.75,0.5],OR,0); box(p,[0,2.04,1.35],[0.93,0.05,0.48],SNOW,1); box(p,[0,0.95,2.05],[0.92,0.42,0.28],OR,0);
  box(p,[0,1.5,1.86],[0.8,0.33,0.02],[0.45,0.60,0.72],0); box(p,[0,2.18,1.3],[0.14,0.09,0.14],[1.0,0.72,0.12],2);
  [-0.6,0.6].forEach(function(x){ box(p,[x,0.98,2.34],[0.16,0.1,0.02],[1.0,0.95,0.75],2); });
  var st=p.pos.length/3; for(var j=0;j<=6;j++){ var a=-0.5+j*0.3, y=0.52+0.5*Math.sin(a), z=2.75+0.3*(1-Math.cos(a))-(a<0?0.0:0); vert(p,-1.45,y,z,[0,-Math.sin(a)*0.5,1],YL,0); vert(p,1.45,y,z,[0,-Math.sin(a)*0.5,1],YL,0); } for(j=0;j<6;j++){ var a2=st+j*2; p.idx.push(a2,a2+1,a2+2,a2+1,a2+3,a2+2); }
  box(p,[0,0.6,2.5],[0.5,0.08,0.25],DK,0); ball(p,[0,0.2,3.05],[1.4,0.2,0.3],SNOW,1,10,5);
  [[-0.95,1.45],[0.95,1.45],[-0.95,-1.2],[0.95,-1.2]].forEach(function(w){ var q=geo(); cyl(q,[0,0,0],0.46,0.46,0.34,DK,0,12); var s2=p.pos.length/3; for(var i=0;i<q.pos.length;i+=3){ p.pos.push(w[0]+(w[0]<0?-1:1)*(q.pos[i+1]-0.17),0.46+q.pos[i],w[1]+q.pos[i+2]); p.nor.push(q.nor[i+1],q.nor[i],q.nor[i+2]); } p.col=p.col.concat(q.col); p.gl=p.gl.concat(q.gl); q.idx.forEach(function(k){ p.idx.push(k+s2); }); });
  return p; }
function carton(){ var p=geo(), CB=[0.72,0.55,0.36], CB2=[0.60,0.45,0.29], w=0.52, h=0.46, t=0.025;
  box(p,[0,t,0],[w,t,w],CB2,0); box(p,[-w,h/2,0],[t,h/2,w],CB,0); box(p,[w,h/2,0],[t,h/2,w],CB,0); box(p,[0,h/2,-w],[w,h/2,t],CB,0); box(p,[0,h/2,w],[w,h/2,t],CB,0);
  [[-1,0],[1,0]].forEach(function(f){ var st=p.pos.length/3, x=f[0]*w, n=[f[0]*0.5,0.86,0]; vert(p,x,h,-w,n,CB2,0); vert(p,x,h,w,n,CB2,0); vert(p,x+f[0]*0.4,h-0.14,w,n,CB2,0); vert(p,x+f[0]*0.4,h-0.14,-w,n,CB2,0); p.idx.push(st,st+1,st+2,st,st+2,st+3); });
  box(p,[0,h*0.55,w+t+0.002],[0.2,0.012,0.002],[0.30,0.22,0.15],0); return p; }
function paw(){ var p=geo(), c=[1,1,1]; disc(p,[0,0,-0.012],0.034,0.03,c,0,8); [[-0.036,0.026],[-0.013,0.045],[0.013,0.045],[0.036,0.026]].forEach(function(t){ disc(p,[t[0],0,t[1]],0.013,0.016,c,0,6); }); return p; }
function ring(){ var p=geo(), seg=40, st=0, c=[1.0,0.79,0.35]; for(var i=0;i<=seg;i++){ var t=TAU*i/seg; vert(p,Math.cos(t)*0.2,0,Math.sin(t)*0.2,[0,1,0],c,2); vert(p,Math.cos(t)*0.26,0,Math.sin(t)*0.26,[0,1,0],c,2); } for(i=0;i<seg;i++){ var a=st+i*2; p.idx.push(a,a+2,a+1,a+1,a+2,a+3); } return p; }
function ridge(){ var p=geo(), n=14; for(var i=0;i<n;i++){ var x=-HALF-0.2+(i+0.5)*(2*HALF+0.4)/n; ball(p,[x,0.02,(hash(i*3.3)-0.5)*0.12],[0.34,0.2+0.07*hash(i*7.7),0.26],SNOW,1,8,5); } return p; }
function ground(){ var p=geo(), e=140; quad(p,[-e,0,-e],[-e,0,e],[e,0,e],[e,0,-e],[0,1,0],SNOW,1); return p; }
Street.props=function(){ return {goose:goose(),wing:wing(),plow:plow(),box:carton(),paw:paw(),ring:ring(),ridge:ridge(),ground:ground(),fire:firetruck(),beacon:beacon(),kid:kid(),guard:guard(),pigeon:pigeon(),pwing:pwing(),train:traincar(),sun:sunpatch(),vhs:vhs(),snowball:snowball(),pickup:pickup(),bus:bus(),glow:glowq(),fry:fry(),sled:sled()}; };
/* the ground that has to be cut away for the railroad: a quad, as four [x,z] corners */
/* the cut the trains run in, under the bridge. It is drawn on its own, after the ground above it has been cut away. */
Street.prototype.trenchGeo=function(){
  var T=this.trench, path=this.path, o=geo(); if(T){ var tm=(T[0]+T[1])/2, ta=path.at(tm), dep=3.0, a0=[ta.x,ta.z], U=(T[1]-T[0])/2, R=rng(91);
    function tq(u0,u1,v0,v1,y0,y1,n,col){ var P=[[u0,v0,y0],[u1,v0,y0],[u1,v1,y1],[u0,v1,y1]].map(function(q){ return [a0[0]+ta.tx*q[0]+ta.tz*q[1],FLOOR+q[2],a0[1]+ta.tz*q[0]-ta.tx*q[1]]; }); quad(o,P[0],P[1],P[2],P[3],n,col,0); }
    function wq(u,v0,v1,n,col){ var P=[[u,v0,0],[u,v1,0],[u,v1,-dep],[u,v0,-dep]].map(function(q){ return [a0[0]+ta.tx*q[0]+ta.tz*q[1],FLOOR+q[2],a0[1]+ta.tz*q[0]-ta.tx*q[1]]; }); quad(o,P[0],P[1],P[2],P[3],n,col,0); }
    tq(-U,U,-70,70,-dep,-dep,[0,1,0],[0.30,0.29,0.28]);                                                              // gravel
    tq(-U,-U+1.6,-70,70,-dep+0.01,-dep+0.01,[0,1,0],SNOW2); tq(U-1.6,U,-70,70,-dep+0.01,-dep+0.01,[0,1,0],SNOW2);           // snow along the foot of the walls
    for(var v=-70;v<70;v+=0.9) tq(-1.3,1.3,v,v+0.32,-dep+0.03,-dep+0.03,[0,1,0],[0.26,0.18,0.12]);                     // ties
    [-0.75,0.75].forEach(function(r){ tq(r-0.07,r+0.07,-70,70,-dep+0.09,-dep+0.09,[0,1,0],[0.62,0.60,0.58]); });         // rails
    for(v=-70;v<70;v+=2.0){ var k=0.85+0.2*R(); wq(-U,v,v+2,[ta.tx,0,ta.tz],tint([0.60,0.57,0.53],k)); wq(U,v,v+2,[-ta.tx,0,-ta.tz],tint([0.60,0.57,0.53],k*0.9)); }   // stone walls
    tq(-U-0.4,-U,-70,70,0.02,0.02,[0,1,0],SNOW); tq(U,U+0.4,-70,70,0.02,0.02,[0,1,0],SNOW);
    tq(-U,U,-4.05,-4.05,-0.6,-0.02,[ta.tz,0,-ta.tx],[0.58,0.58,0.60]); tq(U,-U,4.05,4.05,-0.6,-0.02,[-ta.tz,0,ta.tx],[0.58,0.58,0.60]); tq(-U,U,-4.05,4.05,-0.6,-0.6,[0,-1,0],[0.4,0.4,0.42]); } return o; };
/* the ground over the cut, either side of the bridge deck: two quads [x,z] x4, for the stencil */
Street.prototype.hole=function(){ var T=this.trench; if(!T) return null; var path=this.path, tm=(T[0]+T[1])/2, ta=path.at(tm), U=(T[1]-T[0])/2, out=[]; [[4.05,70],[-70,-4.05]].forEach(function(v){ var q=[]; [[-U,v[0]],[U,v[0]],[U,v[1]],[-U,v[1]]].forEach(function(c){ q.push([ta.x+ta.tx*c[0]+ta.tz*c[1],ta.z+ta.tz*c[0]-ta.tx*c[1]]); }); out.push(q); }); return out; };
Street.CH=CH; Street.FLOOR=FLOOR; Street.SHEET=SHEET; Street.geo=geo;
/* the makings, for the library's rooms (library.js) */
Street.kit={geo:geo,vert:vert,quad:quad,box:box,cyl:cyl,ball:ball,disc:disc,put:put,rng:rng,tint:tint,hash:hash,sstep:sstep,clamp:clamp,Signs:Signs,board:board,kid:kid,SNOW:SNOW};
if(CJS) module.exports=Street; else root.Street=Street;
})(this);
