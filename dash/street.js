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
var SHEET=1024, SLOT={blade:[512,112],park:[512,224],gate:[1024,128],stop:[224,224]};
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
function house(R,brick){ var p=geo(), w=1.75+R()*0.45, d=1.5+R()*0.3, h=2.0+(R()<0.5?0.9:0), wall=brick?BRICK:HOUSE[Math.floor(R()*HOUSE.length)], trim=[0.96,0.96,0.94], rh=1.0+R()*0.3, ov=0.16, i;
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
  rows.forEach(function(wy){ (wy>1.5&&!brick?[-w*0.62,0,w*0.62]:cols).forEach(function(wx){ var lit=R()<0.3; box(p,[wx,wy,d+0.015],[0.2,0.3,0.015],lit?[1.0,0.84,0.50]:[0.30,0.38,0.50],lit?2:0); box(p,[wx,wy,d+0.02],[0.215,0.02,0.02],trim,0); box(p,[wx,wy+0.31,d+0.02],[0.23,0.025,0.03],trim,0);
      if(!brick){ box(p,[wx-0.27,wy,d+0.015],[0.055,0.3,0.015],dc,0); box(p,[wx+0.27,wy,d+0.015],[0.055,0.3,0.015],dc,0); } }); });
  for(i=0;i<3;i++) ball(p,[(i-1)*w*0.55+(dx===0&&i===1?0.9:0),0.16,d+0.42],[0.34,0.22,0.26],SNOW,1,8,5);                                  // bushes under the snow
  return {geo:p,w:w,d:d}; }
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

/* ---- the street ---- */
function Street(path){ var leg=path.leg, self=this, R=rng(7001+leg.id), i; this.path=path; this.leg=leg; this.items=[]; this.gaps=[]; this.clear=[]; this.sides=[];
  var sl=[{text:'POMPS POND',sub:'Town of Andover',style:'park'},{text:'RECREATION PARK',sub:'Andover',style:'park'},{text:'SPRING GROVE CEMETERY',style:'gate'},{text:'STOP',style:'stop'},{text:'Abbot St',style:'blade'},{text:leg.end.name.replace('Street','St'),style:'blade'}];
  leg.cross.forEach(function(c){ if(!c.kind) sl.push({text:c.name,style:'blade'}); }); this.signs=new Signs(sl);
  var S=function(m){ return path.sAt(m); }, L=path.L;
  function add(type,s,d,o){ o=o||{}; o.type=type; o.s=s; o.d=d; self.items.push(o); return o; }
  function land(m,side){ var z=leg.land[side]; for(var k=0;k<z.length;k++) if(m>=z[k][0]&&m<z[k][1]) return z[k][2]; return 'woods'; }
  // side streets, gates and the way through for the geese: gaps in the plow banks, and nothing planted in the way
  leg.cross.forEach(function(c){ var s=S(c.m), sg=c.side==='L'?1:-1; self.sides.push({s:s,sg:sg,w:c.kind==='gate'?2.1:2.5,kind:c.kind}); self.gaps.push([s-3,s+3,sg]); self.clear.push([s-3.6,s+3.6,sg]);
    if(c.kind==='gate'){ add('pillar',s-2.6,-6.3); add('pillar',s+2.6,-6.3); add('gatesign',s,-6.3); }
    else if(c.kind==='park') add('sign',s-4.2,sg*4.9,{key:'park:RECREATION PARK',w:2.5,h:1.1,y:0.9});
    else add('sign',s-3.6,sg*4.5,{key:'blade:'+c.name,w:2.5,h:0.55,y:2.0}); });
  this.geeseS=S(leg.geese||112); this.gaps.push([this.geeseS-3.2,this.geeseS+3.2,1],[this.geeseS-3.2,this.geeseS+3.2,-1]); this.clear.push([this.geeseS-4.2,this.geeseS+4.2,1],[this.geeseS-4.2,this.geeseS+4.2,-1]);
  this.brookS=S(leg.brook); this.gaps.push([this.brookS-2.6,this.brookS+2.6,1],[this.brookS-2.6,this.brookS+2.6,-1]); this.clear.push([this.brookS-3,this.brookS+3,1],[this.brookS-3,this.brookS+3,-1]);
  this.gaps.push([L-1,L+40,1],[L-1,L+40,-1],[-40,-3.5,1],[-40,-3.5,-1]); this.clear.push([L-2,L+7,1],[L-2,L+7,-1]);
  function open(s,d){ var sg=d>0?1:-1; for(var k=0;k<self.clear.length;k++){ var c=self.clear[k]; if(c[2]===sg&&s>c[0]&&s<c[1]) return false; } var p=path.at(s); return !(Math.abs(d)>5&&p.k*d>0.55); }   // not in a side street, and not where the road folds on the inside of a bend
  // signs
  add('sign',6,-4.9,{key:'park:POMPS POND',w:2.7,h:1.2,y:0.9}); add('sign',S(251)+4,4.5,{key:'blade:Abbot St',w:2.5,h:0.55,y:2.0}); add('sign',L-9,4.5,{key:'blade:Abbot St',w:2.5,h:0.55,y:2.0});
  add('sign',L+6.3,-1.2,{key:'blade:'+leg.end.name.replace('Street','St'),w:3.0,h:0.66,y:1.7}); add('stop',L-1.6,-4.3);
  add('picnic',2.5,-6.2,{yaw:0.3}); add('picnic',7.5,6.4,{yaw:-0.5}); add('gatepost',S(leg.gate),4.1); add('gatepost',S(leg.gate),-4.1);
  // woods, houses, the cemetery, by what the map says is on each side
  for(var sgn=-1;sgn<=1;sgn+=2){ var side=sgn>0?'L':'R', s, lastWall=null;
    for(s=-10;s<L+14;s+=0.5){ var m=s/path.perM, z=s<0||s>L?'woods':land(m,side), d;
      if(z==='woods'&&R()<0.62){ d=sgn*(6.4+Math.pow(R(),1.4)*17); if(open(s,d)&&(Math.abs(path.at(s).k)<0.05||Math.abs(d)>9)) add(R()<0.68?'pine':'bare',s,d,{size:(Math.abs(d)<9?0.72:0.95)+R()*0.35,seed:Math.floor(R()*1e6)}); }
      if(z==='houses'&&R()<0.10){ d=sgn*(6.6+R()*14); if(open(s,d)) add(R()<0.5?'pine':'bare',s,d,{size:0.7+R()*0.3,seed:Math.floor(R()*1e6),far:true}); }
      if(z==='cemetery'){ if(Math.abs(s%1)<0.01&&open(s,sgn*6.3)) add('wall',s,sgn*6.3,{seed:Math.floor(R()*1e6)});
        for(var row=0;row<5;row++) if(Math.abs((s+row*0.5)%1.5)<0.01&&R()<0.72){ d=sgn*(8+row*1.9+R()*0.3); if(open(s,d)) add('grave',s+R()*0.3,d,{seed:Math.floor(R()*1e6)}); }
        if(R()<0.035){ d=sgn*(9+R()*10); if(open(s,d)) add(R()<0.5?'pine':'bare',s,d,{size:0.9+R()*0.4,seed:Math.floor(R()*1e6)}); } } }
    var H=leg.houses[side]; for(i=0;i<H.length;i++){ var n=Math.min(3,H[i]), s0=S(i*100), s1=S((i+1)*100); for(var k=0;k<n;k++){ s=s0+(k+0.5)*(s1-s0)/n+(R()-0.5)*1.2; d=sgn*(8.9+R()*1.6); if(open(s,d)&&open(s-2,d)&&open(s+2,d)&&s<L-4) add('house',s,d,{seed:Math.floor(R()*1e6),brick:side==='R'&&i===17}); } } }
  add('house',S(1703),-10.4,{seed:1703,brick:true});                                             // Chapin House, where the map has it
  for(i=-22;i<=22;i+=1) if(Math.abs(i)>0) { add('wall',L+7.2,i,{seed:900+i,across:true}); if(Math.abs(i)%3===0) add('pine',L+9.5+hash(i)*5,i+hash(i+9),{size:1.1,seed:i+50}); }   // across the end of the street
  this.items.sort(function(a,b){ return a.s-b.s; }); this.nCh=Math.ceil((L+Route.EXT1+Route.EXT0)/CH); }
/* how tall the plow bank stands here (0 where a side street or a gate opens through it) */
Street.prototype.bank=function(s,sg){ var f=1; for(var k=0;k<this.gaps.length;k++){ var g=this.gaps[k]; if(g[2]===sg) f=Math.min(f,1-sstep(g[0]-0.8,g[0]+0.2,s)*(1-sstep(g[1]-0.2,g[1]+0.8,s))); } return f; };
/* one piece of the street: everything from s0 to s0+CH */
Street.prototype.build=function(c){ var path=this.path, self=this, o=geo(), s0=path.s0+c*CH, s1=Math.min(s0+CH,path.s0+path.n-1), L=path.L, s, i, j, R;
  // the road: packed snow, with the wheel tracks showing
  var D=[-3.7,-3.2,-2.3,-1.5,-0.7,0,0.7,1.5,2.3,3.2,3.7], C=[SNOW,ROAD,TRACK,ROAD,TRACK,ROAD,TRACK,ROAD,TRACK,ROAD,SNOW], a0=Math.max(s0,-4), a1=Math.min(s1,L+0.5), st, p;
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
  // Phillips Street across the end, the crossing and the stop line
  if(L>=s0-8&&L<s1+8&&c===Math.floor((L-path.s0)/CH)){ var q=[]; [[0.4,-26],[0.4,26],[6.4,26],[6.4,-26]].forEach(function(cn){ var xz=path.xz(L+cn[0],cn[1]); q.push([xz[0],FLOOR+0.0035,xz[1]]); }); quad(o,q[0],q[3],q[2],q[1],[0,1,0],ROAD,1);
    for(var t=-3;t<=3;t+=1){ q=[]; [[-1.2,t-0.25],[-1.2,t+0.25],[0.2,t+0.25],[0.2,t-0.25]].forEach(function(cn){ var xz=path.xz(L+cn[0],cn[1]); q.push([xz[0],FLOOR+0.0055,xz[1]]); }); quad(o,q[0],q[3],q[2],q[1],[0,1,0],[0.97,0.97,0.95],1); } }
  // the pond behind her at the start: ice, out past the snowy beach
  if(c===0){ var pc=path.xz(-42,0); disc(o,[pc[0],FLOOR+0.002,pc[1]],44,36,ICE,0.6,36,tint(ICE,1.08)); }
  // everything standing beside the road
  this.items.forEach(function(it){ if(it.s<s0||it.s>=s0+CH) return; var xz=path.xz(it.s,it.d), pt=path.at(it.s), face=Math.atan2(-pt.tx,-pt.tz), toRoad=Math.atan2(-(it.d>0?1:-1)*pt.tz,(it.d>0?1:-1)*pt.tx), R=rng(it.seed||1), p;
    if(it.type==='pine'){ put(o,pine(R,it.size),xz[0],xz[1],R()*TAU); disc(o,[xz[0],FLOOR+0.0015,xz[1]],0.9*it.size,0.9*it.size,[0.70,0.76,0.86],1,10,SNOW); }
    else if(it.type==='bare') put(o,bare(R,it.size),xz[0],xz[1],R()*TAU);
    else if(it.type==='house'){ var hs=house(R,it.brick); put(o,hs.geo,xz[0],xz[1],toRoad+(R()-0.5)*0.12); }
    else if(it.type==='grave') put(o,grave(R),xz[0],xz[1],toRoad+(R()-0.5)*0.25);
    else if(it.type==='wall') put(o,wall(R,1.04,0.62),xz[0],xz[1],it.across?face:Math.atan2(-pt.tz,pt.tx));
    else if(it.type==='pillar') put(o,pillar(1.7),xz[0],xz[1],toRoad);
    else if(it.type==='gatesign'){ p=geo(); var e=self.signs.by['gate:SPRING GROVE CEMETERY']; box(p,[0,2.2,0],[2.75,0.36,0.04],[0.10,0.11,0.13],0); board(p,e,5.3,0.66,1.87); put(o,p,xz[0],xz[1],face-0.32); }
    else if(it.type==='sign'){ p=geo(); var en=self.signs.by[it.key], park=it.key.indexOf('park')===0; if(park){ [-1,1].forEach(function(sx){ p2(p,sx*(it.w/2-0.12)); }); } else post(p,it.y+it.h+0.06);
      box(p,[0,it.y+it.h/2,0.09],[it.w/2,it.h/2,0.03],park?[0.33,0.20,0.11]:[0.05,0.33,0.19],0); board(p,en,it.w,it.h,it.y,0.125); if(park) box(p,[0,it.y+it.h+0.05,0],[it.w/2+0.03,0.05,0.07],SNOW,1); put(o,p,xz[0],xz[1],face+(it.d>0?-0.22:0.22)); }
    else if(it.type==='stop'){ p=geo(); post(p,2.5); var es=self.signs.by['stop:STOP']; board(p,es,0.95,0.95,1.6,0.06); put(o,p,xz[0],xz[1],face+0.2); }
    else if(it.type==='picnic') put(o,picnic(),xz[0],xz[1],face+it.yaw);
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
Street.props=function(){ return {goose:goose(),wing:wing(),plow:plow(),box:carton(),paw:paw(),ring:ring(),ridge:ridge(),ground:ground()}; };
Street.CH=CH; Street.FLOOR=FLOOR; Street.SHEET=SHEET; Street.geo=geo;
if(CJS) module.exports=Street; else root.Street=Street;
})(this);
