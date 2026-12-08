/* Mitzy's Dash Home, part D: inside Memorial Hall Library. Builds the three rooms in route.js (HALL, LEVEL1, KIDS) the way street.js
   builds a street, and hands view.js the same things: a sign sheet, build(c), and nothing to cut away. A room is built whole, as one piece.
   What is on the walls comes from the library's own pages: the marble tablets "To the Memory of Our Patriotic Dead", the Lincoln and Grant
   prints over glass cases of Civil War things, the G.A.R. flag, the two big banner paintings by the Main Street doors, the circulation
   desk on Level 1, the Children's Room just inside the rear door. Where things stand in each room is made up.
   Laid out in the room's own units: x to the right as she comes in, y ahead, h up from the floor. Materials as in street.js. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports, Street=CJS?require('./street.js'):root.Street;
var K=Street.kit, geo=K.geo, vert=K.vert, quad=K.quad, box=K.box, cyl=K.cyl, ball=K.ball, disc=K.disc, rng=K.rng, tint=K.tint, hash=K.hash, board=K.board, Signs=K.Signs;
var PI=Math.PI;
var OAK=[0.55,0.38,0.22], OAK2=[0.42,0.27,0.15], DARK=[0.26,0.16,0.10], PLASTER=[0.86,0.80,0.68], TRIM=[0.93,0.90,0.83], MARBLE=[0.90,0.89,0.86], MARBLE2=[0.62,0.61,0.60],
    GLASS=[0.86,0.92,1.0], GOLD=[0.70,0.55,0.25], BRASS=[0.80,0.64,0.30], CARPET=[0.34,0.39,0.47], LAMP=[1.0,0.86,0.60], RED=[0.66,0.12,0.12], NAVY=[0.13,0.18,0.36],
    SPINES=[[0.55,0.10,0.10],[0.13,0.20,0.40],[0.15,0.32,0.20],[0.72,0.55,0.20],[0.86,0.82,0.70],[0.36,0.22,0.14],[0.10,0.10,0.11],[0.12,0.40,0.42],[0.45,0.18,0.30],[0.62,0.32,0.14]],
    BRIGHT=[[0.92,0.26,0.22],[0.98,0.62,0.12],[0.98,0.86,0.22],[0.30,0.68,0.32],[0.22,0.52,0.86],[0.56,0.32,0.74],[0.96,0.50,0.62]];

/* a thing made around its own middle (front +z, feet at h 0) put into a room at x,y, turned by yaw. yaw 0 faces back toward the way in. */
function place(o,p,X,Y,yaw,h){ var st=o.pos.length/3, c=Math.cos(yaw), s=Math.sin(yaw), i; h=h||0;
  for(i=0;i<p.pos.length;i+=3){ var lx=p.pos[i], lz=p.pos[i+2]; o.pos.push(X+lx*c+lz*s,h+p.pos[i+1],-Y-lx*s+lz*c); lx=p.nor[i]; lz=p.nor[i+2]; o.nor.push(lx*c+lz*s,p.nor[i+1],-lx*s+lz*c); }
  for(i=0;i<p.col.length;i++) o.col.push(p.col[i]); for(i=0;i<p.gl.length;i++) o.gl.push(p.gl[i]); for(i=0;i<p.idx.length;i++) o.idx.push(p.idx[i]+st); }
/* a box by its edges, in room units */
function B(o,x0,x1,y0,y1,h0,h1,col,g){ box(o,[(x0+x1)/2,(h0+h1)/2,-(y0+y1)/2],[Math.abs(x1-x0)/2,Math.abs(h1-h0)/2,Math.abs(y1-y0)/2],col,g||0); }
/* a patch on the floor */
function F(o,x0,x1,y0,y1,col,h,g){ h=h||0.002; quad(o,[x0,h,-y0],[x1,h,-y0],[x1,h,-y1],[x0,h,-y1],[0,1,0],col,g||0); }

/* ---- furniture, each around its own middle, front +z ---- */
function chair(col){ var p=geo(); box(p,[0,0.5,0],[0.25,0.035,0.24],col,0); box(p,[0,0.86,-0.22],[0.25,0.3,0.03],col,0); [[-0.21,-0.2],[0.21,-0.2],[-0.21,0.2],[0.21,0.2]].forEach(function(l){ box(p,[l[0],0.25,l[1]],[0.025,0.25,0.025],tint(col,0.8),0); }); return p; }
function table(w,d,h,col){ var p=geo(); box(p,[0,h-0.03,0],[w/2,0.03,d/2],col,0); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(l){ box(p,[l[0]*(w/2-0.08),(h-0.06)/2,l[1]*(d/2-0.08)],[0.035,(h-0.06)/2,0.035],tint(col,0.8),0); }); return p; }
function armchair(col){ var p=geo(), lg=tint(col,0.75); box(p,[0,0.32,0.05],[0.48,0.16,0.42],col,0); box(p,[0,0.8,-0.36],[0.48,0.4,0.1],col,0); [-0.43,0.43].forEach(function(x){ box(p,[x,0.55,0.02],[0.07,0.2,0.42],lg,0); }); box(p,[0,0.08,0.05],[0.46,0.08,0.4],DARK,0); return p; }
function floorlamp(){ var p=geo(); cyl(p,[0,0,0],0.16,0.16,0.03,DARK,0,10); cyl(p,[0,0.03,0],0.025,0.025,1.5,BRASS,0,6); cyl(p,[0,1.45,0],0.26,0.16,0.32,LAMP,2,12); return p; }
function pendant(len){ var p=geo(); cyl(p,[0,-len,0],0.015,0.015,len,DARK,0,5); ball(p,[0,-len-0.22,0],[0.26,0.26,0.26],LAMP,2,12,8); cyl(p,[0,-len-0.02,0],0.12,0.12,0.04,BRASS,0,8); return p; }
/* shelves of books, one side: w wide, n shelves, front +z. face: picture books turned to show their covers */
function shelves(R,w,n,gap,face){ var p=geo(), d=0.45, H=n*gap+0.12;
  box(p,[0,H/2,-0.02],[w/2,H/2,d/2-0.02],tint(OAK2,0.9),0); [-1,1].forEach(function(sd){ box(p,[sd*(w/2+0.02),H/2,0],[0.03,H/2+0.01,d/2],OAK2,0); }); box(p,[0,H+0.02,0],[w/2+0.05,0.025,d/2+0.02],OAK2,0);
  for(var k=0;k<n;k++){ var y=0.1+k*gap; box(p,[0,y-0.02,0.01],[w/2,0.02,d/2-0.01],OAK,0);
    for(var x=-w/2+0.04;x<w/2-0.06;){ var bw=face?0.28+R()*0.08:0.05+R()*0.07, bh=face?gap*0.78:gap*(0.62+R()*0.26); if(x+bw>w/2-0.04) break; if(!face&&R()<0.05){ x+=bw; continue; }
      var col=tint((face?BRIGHT:SPINES)[Math.floor(R()*(face?BRIGHT.length:SPINES.length))],0.85+R()*0.25), z=d/2-0.03-(face?0.1:R()*0.05);
      quad(p,[x,y,z],[x+bw,y,z],[x+bw,y+bh,z],[x,y+bh,z],[0,0,1],col,0); if(!face) quad(p,[x,y+bh,z],[x+bw,y+bh,z],[x+bw,y+bh,z-0.22],[x,y+bh,z-0.22],[0,1,0],tint(col,0.7),0);
      else { var st=p.pos.length/3; quad(p,[x+0.05,y+bh*0.5,z+0.002],[x+bw-0.05,y+bh*0.5,z+0.002],[x+bw-0.05,y+bh*0.88,z+0.002],[x+0.05,y+bh*0.88,z+0.002],[0,0,1],tint(BRIGHT[Math.floor(R()*BRIGHT.length)],1.1),0); }
      x+=bw+(face?0.05:0.004); } } return p; }
/* a glass case of Civil War things: swords, a rifle, papers, under glass shown by its edges */
function glasscase(R){ var p=geo(), w=1.3, d=0.45; box(p,[0,0.42,0],[w,0.42,d],DARK,0); box(p,[0,0.86,0],[w-0.02,0.02,d-0.02],[0.20,0.22,0.24],0);
  [[-w,-d],[w,-d],[-w,d],[w,d]].forEach(function(c){ box(p,[c[0],1.13,c[1]],[0.015,0.27,0.015],BRASS,0); }); [-d,d].forEach(function(z){ box(p,[0,1.4,z],[w,0.015,0.015],BRASS,0); }); [-w,w].forEach(function(x){ box(p,[x,1.4,0],[0.015,0.015,d],BRASS,0); });
  var k=R(); if(k<0.4){ box(p,[-0.3,0.9,0],[0.75,0.012,0.02],[0.80,0.82,0.85],0); box(p,[0.55,0.9,0],[0.1,0.02,0.07],BRASS,0); box(p,[-0.1,0.9,0.18],[0.7,0.012,0.02],[0.75,0.77,0.80],0); }
  else if(k<0.7){ box(p,[0,0.91,0],[1.1,0.025,0.05],[0.40,0.25,0.14],0); box(p,[0.5,0.92,0],[0.6,0.018,0.02],[0.55,0.56,0.58],0); }
  for(var i=0;i<3;i++) box(p,[-0.9+i*0.75+R()*0.2,0.885,(R()-0.5)*0.4],[0.2,0.004,0.26],[0.92,0.88,0.76],0); return p; }
/* a framed picture: w by h, its foot at y; kind: portrait (a figure on dark), print, or plain colours */
function frame(R,w,h,kind){ var p=geo(); box(p,[0,h/2,0.02],[w/2+0.08,h/2+0.08,0.03],GOLD,0); box(p,[0,h/2,0.05],[w/2,h/2,0.01],kind==='print'?[0.86,0.84,0.76]:[0.20,0.16,0.12],0);
  if(kind!=='plain'){ var dk=kind==='print'?[0.18,0.16,0.14]:[0.10,0.08,0.07]; ball(p,[0,h*0.62,0.065],[w*0.16,h*0.15,0.01],kind==='print'?[0.50,0.46,0.40]:[0.78,0.62,0.50],0,10,5); box(p,[0,h*0.25,0.065],[w*0.32,h*0.22,0.006],dk,0); } return p; }
/* the doors: double doors with glass in them, the daylight behind */
function doors(w,h){ var p=geo(); [-1,1].forEach(function(sd){ var cx=sd*w/4; box(p,[cx,h/2,0],[w/4-0.03,h/2,0.06],DARK,0); box(p,[cx,h*0.66,0.065],[w/4-0.2,h*0.22,0.004],GLASS,2); box(p,[cx+(-sd)*(w/4-0.22),h*0.48,0.09],[0.03,0.12,0.03],BRASS,0); });
  box(p,[0,h+0.45,0],[w/2,0.4,0.04],GLASS,2); box(p,[0,h+0.04,0.05],[w/2+0.1,0.05,0.05],TRIM,0); box(p,[0,h+0.88,0.05],[w/2+0.1,0.05,0.05],TRIM,0); return p; }
/* the G.A.R. flag: thirteen stripes and thirty-eight stars, hung from a rod */
function flag(){ var p=geo(), w=3.4, h=2.1; for(var i=0;i<13;i++){ var y=i*h/13; box(p,[0,y+h/26,0.02],[w/2,h/26,0.01],i%2?[0.94,0.92,0.86]:[0.70,0.12,0.14],0); }
  var cw=w*0.42, ch=h*7/13; box(p,[-w/2+cw/2,h-ch/2,0.035],[cw/2,ch/2,0.006],[0.14,0.17,0.40],0); for(var r=0;r<6;r++) for(var c=0;c<7;c++) if(r*7+c<38) box(p,[-w/2+0.14+c*(cw-0.25)/6,h-0.12-r*(ch-0.22)/5,0.043],[0.035,0.035,0.002],[0.96,0.95,0.90],0);
  box(p,[0,h+0.06,0.05],[w/2+0.25,0.03,0.03],BRASS,0); [-1,1].forEach(function(sd){ ball(p,[sd*(w/2+0.3),h+0.06,0.05],[0.07,0.07,0.07],BRASS,0,6,4); }); box(p,[0,-0.03,0.035],[w/2,0.03,0.006],GOLD,0); return p; }
function beanbag(col){ var p=geo(); ball(p,[0,0.32,0],[0.62,0.34,0.58],col,0,12,7); return p; }
function rocker(){ var p=geo(); box(p,[0,0.55,0],[0.32,0.04,0.3],OAK,0); box(p,[0,1.05,-0.27],[0.32,0.5,0.04],OAK,0); [-0.3,0.3].forEach(function(x){ box(p,[x,0.3,0],[0.03,0.25,0.03],OAK2,0); box(p,[x,0.05,0],[0.03,0.04,0.45],OAK2,0); box(p,[x,0.75,0.02],[0.03,0.03,0.3],OAK2,0); }); return p; }
function openbook(){ var p=geo(); [-1,1].forEach(function(sd){ var st=p.pos.length/3; quad(p,[0,0.02,-0.3],[sd*0.42,0.05,-0.3],[sd*0.42,0.05,0.3],[0,0.02,0.3],[0,1,0],[0.95,0.92,0.84],0); box(p,[sd*0.21,0.012,0],[0.22,0.012,0.31],[0.50,0.12,0.12],0); }); for(var i=0;i<6;i++) box(p,[-0.36+(i%3)*0.1+(i>2?0.42:0),0.056,-0.15+Math.floor(i/3)*0.0+(i%2)*0.1],[0.035,0.002,0.003],[0.25,0.22,0.2],0); return p; }

/* ---- a room ---- */
function Library(path){ var leg=path.leg, self=this, room=leg.room; this.path=path; this.leg=leg; this.items=[]; this.whole=true; this.nCh=1; this.doors=[];
  var sl=[{text:'STAIRS',style:'lib'}];
  if(room==='hall') sl.push({text:'TO THE MEMORY OF OUR PATRIOTIC DEAD',style:'marble'},{text:'STAIRS  ·  LEVEL 1',style:'lib'},{text:'banner1',style:'art'},{text:'banner2',style:'art'});
  if(room==='level1') sl.push({text:'CIRCULATION',style:'lib'},{text:'LARGE PRINT',style:'lib'},{text:'NEW BOOKS',style:'lib'},{text:"STAIRS  ·  CHILDREN'S ROOM",style:'lib'});
  if(room==='kids') sl.push({text:"CHILDREN'S ROOM",style:'lib'},{text:'STORY TIME',style:'lib'});
  this.signs=new Signs(sl);
  if(room==='kids'){ var dc=path.w(0,31.05); this.doors.push({x:dc[0],z:dc[1],yaw:0,w:3.4,h:3.0}); } }
Library.prototype.hole=function(){ return null; };
Library.prototype.trenchGeo=function(){ return geo(); };
Library.prototype.build=function(c){ var o=geo(); if(c!==0) return o; var r=geo(), leg=this.leg, path=this.path, bx=leg.box, x0=bx[0], y0=bx[1], x1=bx[2], y1=bx[3], H=leg.h, R=rng(5100+leg.id), self=this, S=this.signs.by;
  function sign(key,w,h,X,Y,yaw,hh,back){ var p=geo(), e=S[key]; if(!e) return; if(back) box(p,[0,h/2,0],[w/2+0.08,h/2+0.08,0.03],back,0); board(p,e,w,h,0,0.045); place(r,p,X,Y,yaw,hh); }
  /* the walls, with their openings: [from, to, top] along each wall (x along the ends, y along the sides) */
  function walls(col,opens,wain){ var t=0.3;
    function run(side,a,b){ var os=(opens[side]||[]).slice().sort(function(p,q){ return p[0]-q[0]; }), u=a;
      function seg(u0,u1,h0,h1){ if(u1-u0<1e-3) return; if(side==='N') B(r,u0,u1,y1,y1+t,h0,h1,col); else if(side==='S') B(r,u0,u1,y0-t,y0,h0,h1,col); else if(side==='E') B(r,x1,x1+t,u0,u1,h0,h1,col); else B(r,x0-t,x0,u0,u1,h0,h1,col); }
      function strip(u0,u1,h0,h1,out,c2){ if(u1-u0<1e-3) return; if(side==='N') B(r,u0,u1,y1-out,y1,h0,h1,c2); else if(side==='S') B(r,u0,u1,y0,y0+out,h0,h1,c2); else if(side==='E') B(r,x1-out,x1,u0,u1,h0,h1,c2); else B(r,x0,x0+out,u0,u1,h0,h1,c2); }
      os.forEach(function(op){ seg(u,op[0],0,H); seg(op[0],op[1],op[2],H); strip(op[0]-0.12,op[0],0,op[2]+0.12,0.08,TRIM); strip(op[1],op[1]+0.12,0,op[2]+0.12,0.08,TRIM); strip(op[0],op[1],op[2],op[2]+0.12,0.08,TRIM);
        if(wain){ strip(u,op[0]-0.12,0,1.15,0.05,wain); strip(u,op[0]-0.12,1.15,1.22,0.09,TRIM); } u=op[1]; });
      seg(u,b,0,H); if(wain){ strip(u+(os.length?0.12:0),b,0,1.15,0.05,wain); strip(u+(os.length?0.12:0),b,1.15,1.22,0.09,TRIM); }
      strip(a,b,H-0.32,H,0.14,TRIM); strip(a,b,0,0.14,wain?0.07:0.04,wain?DARK:tint(col,0.7)); }
    run('N',x0-0.3,x1+0.3); run('S',x0-0.3,x1+0.3); run('E',y0,y1); run('W',y0,y1); }
  /* a tall window full of daylight, on a wall: centre u, width w, from h0 to h1 */
  function windowAt(side,u,w,h0,h1){ var p=geo(); box(p,[0,(h0+h1)/2,0.02],[w/2,(h1-h0)/2,0.02],GLASS,2); box(p,[0,(h0+h1)/2,0.06],[0.04,(h1-h0)/2,0.03],TRIM,0); for(var k=1;k<4;k++) box(p,[0,h0+(h1-h0)*k/4,0.06],[w/2,0.03,0.03],TRIM,0);
    box(p,[0,h0-0.06,0.1],[w/2+0.15,0.06,0.12],TRIM,0); box(p,[0,h1+0.08,0.04],[w/2+0.15,0.1,0.06],TRIM,0); [-1,1].forEach(function(sd){ box(p,[sd*(w/2+0.08),(h0+h1)/2,0.05],[0.08,(h1-h0)/2+0.08,0.05],TRIM,0); }); wallPut(p,side,u,0); }
  function wallPut(p,side,u,hh,out){ out=out||0; if(side==='N') place(r,p,u,y1-out,0,hh); else if(side==='S') place(r,p,u,y0+out,PI,hh); else if(side==='E') place(r,p,x1-out,u,-PI/2,hh); else place(r,p,x0+out,u,PI/2,hh); }
  function wallSign(key,w,h,side,u,hh,back){ var p=geo(), e=S[key]; if(!e) return; if(back) box(p,[0,h/2,0.0],[w/2+0.1,h/2+0.1,0.03],back,0); board(p,e,w,h,0,0.045); wallPut(p,side,u,hh,0.02); }
  /* a stair door: a dark way through the wall, a few steps going down (or up) into it */
  function stairDoor(side,u,down){ var w=2.6, h=3.3, p=geo(); box(p,[0,h/2,-1.6],[w/2,h/2,0.02],[0.10,0.08,0.07],0); [-1,1].forEach(function(sd){ box(p,[sd*w/2,h/2,-0.8],[0.02,h/2,0.8],[0.20,0.17,0.15],0); }); box(p,[0,h,-0.8],[w/2,0.02,0.8],[0.14,0.12,0.11],0);
    for(var k=0;k<5;k++){ var top=down?-0.22*(k+1):0.22*(k+1); box(p,[0,top/2-0.001,-0.15-k*0.3],[w/2-0.02,Math.abs(top)/2+0.002,0.15],tint(OAK2,1-0.1*k),0); } wallPut(p,side,u,0); }
  function floorWood(col,ax0,ax1,ay0,ay1,pw){ for(var x=ax0;x<ax1-1e-3;x+=pw){ var xe=Math.min(ax1,x+pw), yy=ay0; while(yy<ay1-1e-3){ var len=2.2+R()*2.6, ye=Math.min(ay1,yy+len); F(r,x+0.008,xe-0.008,yy+0.01,ye-0.01,tint(col,0.88+R()*0.2)); yy=ye; } } F(r,ax0,ax1,ay0,ay1,tint(col,0.45),0.0005); }
  function light(ax0,ax1,ay0,ay1,col){ F(r,ax0,ax1,ay0,ay1,col,0.006); }

  if(leg.room==='hall'){
    floorWood(OAK,x0,x1,y0,y1,0.42);
    walls(PLASTER,{S:[[-1.7,1.7,4.0]],E:[[25.7,28.3,3.4]]},DARK);
    place(r,doors(3.4,4.0),0,y0+0.02,PI);                                                                             // the Main Street doors, behind her as she comes in
    [3,11,19].forEach(function(y){ windowAt('W',y,2.3,1.5,5.0); windowAt('E',y,2.3,1.5,5.0); light(x1-5.5,x1-0.1,y-1.0,y+1.3,tint(OAK,1.18)); });
    [7,15,23].forEach(function(y,i){ place(r,glasscase(R),x0+0.75,y,PI/2); if(i<2) wallPut(frame(R,1.5,1.9,'print'),'W',y,2.3,0.02); });   // Lincoln and Grant over two of the cases
    [7,15].forEach(function(y){ place(r,glasscase(R),x1-0.75,y,-PI/2); });
    // the marble tablets on the far wall, and their words
    B(r,-4.9,4.9,y1-0.2,y1,0,0.7,MARBLE2,1); B(r,-4.7,4.7,y1-0.14,y1,0.7,5.2,MARBLE,1); [-1.55,1.55].forEach(function(x){ B(r,x-0.03,x+0.03,y1-0.17,y1-0.13,0.7,4.15,MARBLE2,0); });
    for(var col=0;col<3;col++) for(var ln=0;ln<13;ln++){ var cx=-3.1+col*3.1, lw=0.55+R()*0.65; B(r,cx-lw,cx+lw,y1-0.16,y1-0.15,0.95+ln*0.24,1.0+ln*0.24,[0.35,0.34,0.33],0); }
    sign('marble:TO THE MEMORY OF OUR PATRIOTIC DEAD',8.6,0.8,0,y1-0.17,0,4.25);
    wallPut(flag(),'N',8.2,2.6,0.02); wallPut(frame(R,1.4,1.8,'portrait'),'N',-7.6,2.3,0.02);                         // the flag, and Walter L. Raymond to the left of the tablets
    [6.2,9.9].forEach(function(u,i){ var p=geo(), e=S['art:banner'+(i+1)]; box(p,[0,1.9,0.02],[1.55,1.95,0.03],GOLD,0); board(p,e,3.0,3.7,0.05,0.055); wallPut(p,'S',u,1.3,0.02); });   // the two banner paintings, right of the doors
    wallSign('lib:STAIRS  ·  LEVEL 1',2.6,0.57,'E',27,3.75);
    for(var row=0;row<7;row++) [-1,1].forEach(function(sd){ for(var k=0;k<4;k++){ var x=sd*(5.3+k*1.6), y=4+row*2.2; place(r,chair(tint(DARK,1.1)),x+(R()-0.5)*0.06,y,PI+(R()-0.5)*0.06); } });   // rows of chairs facing the tablets
    [4,12,20].forEach(function(y){ [-7.2,7.2].forEach(function(x){ place(r,pendant(0.9),x,y+1.1,0,H); }); });
    stairDoor('E',27,true); }
  else if(leg.room==='level1'){
    F(r,x0,x1,y0,y1,CARPET,0.001); for(var ty=y0;ty<y1;ty+=2) for(var tx=x0;tx<x1;tx+=2) if(hash(tx*3.1+ty*7.7)<0.5) F(r,tx,tx+2,ty,ty+2,tint(CARPET,0.97),0.002);
    floorWood(OAK,4.2,x1,y0,9,0.42);
    walls([0.84,0.80,0.72],{S:[[-1.3,1.3,3.3]],W:[[32.7,35.3,3.4]]},OAK2);
    stairDoor('S',0,false); stairDoor('W',34,true);
    [6,18,30].forEach(function(y){ windowAt('E',y,2.6,1.4,4.4); }); [-8,0,8].forEach(function(x){ windowAt('N',x,2.6,1.4,4.4); }); [6,18].forEach(function(y){ windowAt('W',y,2.4,1.4,4.4); });
    // the circulation desk, by the way in
    B(r,5.0,12.0,2.4,3.4,0,1.1,OAK2); B(r,4.9,12.1,2.3,3.5,1.1,1.16,[0.80,0.72,0.58]); B(r,11.0,12.0,3.4,7.0,0,1.1,OAK2); B(r,10.9,12.1,3.3,7.1,1.1,1.16,[0.80,0.72,0.58]);
    [6.6,9.2].forEach(function(x){ B(r,x-0.32,x+0.32,2.85,2.95,1.3,1.75,[0.10,0.10,0.11]); B(r,x-0.28,x+0.28,2.79,2.8,1.34,1.71,[0.55,0.75,0.92],2); B(r,x-0.05,x+0.05,2.9,3.0,1.16,1.3,[0.1,0.1,0.11]); });
    sign('lib:CIRCULATION',3.0,0.65,8.5,4.6,0,3.3,[0.12,0.25,0.18]); B(r,7.2,7.24,4.6,4.64,3.95,H,[0.2,0.2,0.2]); B(r,9.8,9.84,4.6,4.64,3.95,H,[0.2,0.2,0.2]);
    // large print along the left wall, new books on a table
    place(r,shelves(R,6,5,0.48),x0+0.25,4,PI/2); wallSign('lib:LARGE PRINT',2.4,0.53,'W',4,3.0);
    place(r,table(2.6,1.2,0.8,OAK),-7.2,3.6,0); for(var nb=0;nb<6;nb++) B(r,-8.2+nb*0.4,-7.9+nb*0.4,3.2+(nb%2)*0.3,3.6+(nb%2)*0.3,0.8,0.86+(nb%3)*0.04,SPINES[(nb*3)%SPINES.length]); sign('lib:NEW BOOKS',1.6,0.35,-7.2,3.0,0,0.88);
    // the stacks: rows of shelves end-on to the aisle, books both sides
    [10,13,16,19,22].forEach(function(y){ [0,PI].forEach(function(a){ place(r,shelves(R,8.2,5,0.48),8.8,y+(a?0.25:-0.25),a); }); B(r,4.66,4.74,y-0.5,y+0.5,0,2.55,OAK2); });
    [10,13,16].forEach(function(y){ [0,PI].forEach(function(a){ place(r,shelves(R,8.2,5,0.48),-8.8,y+(a?0.25:-0.25),a); }); B(r,-4.74,-4.66,y-0.5,y+0.5,0,2.55,OAK2); });
    // the reading tables, and the book Tux is asleep on
    place(r,table(2.4,1.3,0.8,OAK),-9,20,PI/2); [[-10.1,19.3],[-10.1,20.7],[-7.9,19.3],[-7.9,20.7]].forEach(function(c){ place(r,chair(OAK2),c[0],c[1],c[0]<-9?-PI/2:PI/2); });
    (leg.ob.friends||[]).forEach(function(f){ if(!f.book) return; var xz=path.xz(path.sAt(f.m),(f.side==='R'?-1:1)*(Route().HALF-0.75)), a=path.at(path.sAt(f.m)); place(r,openbook(),xz[0]+path.ox,-(xz[1]+path.oz),Math.atan2(a.tx,a.tz)+0.4); });
    // the reading corner in the sun: armchairs, a lamp, the light from the big window across the floor
    place(r,armchair([0.46,0.20,0.18]),10.5,27.2,-PI/2-0.4); place(r,armchair([0.24,0.34,0.30]),10.8,32.4,-PI/2+0.3); place(r,table(0.9,0.9,0.5,OAK),11.6,29.8,0); place(r,floorlamp(),13.6,30,0);
    var D=leg.ob.distract, sp=path.xz(path.sAt(D.m),D.d), sx=sp[0]+path.ox, sy=-(sp[1]+path.oz); light(sx+1.2,x1-0.1,sy-0.9,sy+1.5,[0.42,0.43,0.46]);
    wallSign("lib:STAIRS  ·  CHILDREN'S ROOM",3.4,0.57,'W',34,3.75);
    [11.5,20.5].forEach(function(y){ [-9,9].forEach(function(x){ place(r,pendant(0.6),x,y,0,H); }); }); }
  else if(leg.room==='kids'){
    floorWood([0.78,0.66,0.48],x0,x1,y0,y1,0.6);
    walls([0.95,0.87,0.60],{S:[[-1.3,1.3,3.3]],N:[[-1.9,1.9,3.2]]},[0.62,0.78,0.86]);
    stairDoor('S',0,false);
    for(var mx=x0;mx<x1;mx+=1.6) ['N','S'].forEach(function(sd){ var c=BRIGHT[Math.floor(hash(mx*1.7+(sd==='N'?3:0))*BRIGHT.length)]; if(sd==='N') B(r,mx,mx+1.6,y1-0.04,y1,3.5,3.9,c); else B(r,mx,mx+1.6,y0,y0+0.04,3.5,3.9,c); });   // a painted band of colours round the top
    for(var my=y0;my<y1;my+=1.6) ['E','W'].forEach(function(sd){ var c=BRIGHT[Math.floor(hash(my*2.3+(sd==='E'?5:0))*BRIGHT.length)]; if(sd==='E') B(r,x1-0.04,x1,my,my+1.6,3.5,3.9,c); else B(r,x0,x0+0.04,my,my+1.6,3.5,3.9,c); });
    [4,12,20,27].forEach(function(y){ windowAt('E',y,1.8,2.5,3.3); windowAt('W',y,1.8,2.5,3.3); });
    // the way out: glass doors, the snow and the daylight through them
    B(r,-1.9,1.9,y1+0.3,y1+0.35,0,3.2,[0.94,0.96,1.0],2); [-1,1].forEach(function(sd){ B(r,sd*2.0,sd*2.9,y1-0.04,y1,0.2,3.1,GLASS,2); B(r,sd*1.9,sd*2.02,y1-0.1,y1,0,3.2,[0.55,0.57,0.60]); B(r,sd*2.9,sd*3.0,y1-0.1,y1,0,3.2,[0.55,0.57,0.60]); });
    B(r,-3.0,3.0,y1-0.1,y1,3.2,3.35,[0.55,0.57,0.60]); F(r,-1.6,1.6,y1-1.6,y1-0.15,[0.25,0.24,0.26],0.004); light(-2.4,2.4,y1-4.5,y1-1.6,[0.94,0.84,0.66]);
    // the alphabet rug where she comes in, and the round story-time rug where the kids sit
    for(var gy=0;gy<5;gy++) for(var gx=0;gx<5;gx++) F(r,-2.5+gx,-1.5+gx-0.03,2+gy,3+gy-0.03,BRIGHT[(gx+gy*2)%BRIGHT.length],0.004);
    [[4.6,BRIGHT[5]],[3.9,BRIGHT[4]],[3.2,BRIGHT[3]],[2.5,BRIGHT[2]],[1.8,BRIGHT[1]],[1.1,BRIGHT[0]]].forEach(function(q,i){ disc(r,[-7.4,0.004+i*0.0012,-18],q[0],q[0],q[1],0,40); });
    place(r,rocker(),-11.0,18,PI/2); sign('lib:STORY TIME',2.0,0.44,-11.6,18,PI/2,2.6,[0.16,0.36,0.58]);
    [[-10.3,12.6,0],[-4.6,13.2,4],[-10.6,23.4,1],[-4.7,23.0,2]].forEach(function(b){ place(r,beanbag(tint(BRIGHT[b[2]],0.85)),b[0],b[1],hash(b[0])*6); });
    // low shelves of picture books, covers out, along both walls
    [6,10,14].forEach(function(y){ place(r,shelves(R,3.6,2,0.5,true),x1-0.25,y,-PI/2); }); [4,8].forEach(function(y){ place(r,shelves(R,3.6,2,0.5,true),x0+0.25,y,PI/2); }); [26,29].forEach(function(y){ place(r,shelves(R,2.8,2,0.5,true),x0+0.25,y,PI/2); place(r,shelves(R,2.8,2,0.5,true),x1-0.25,y,-PI/2); });
    // little tables and chairs
    [[7.2,18],[7.2,23.5]].forEach(function(t){ var p=geo(); cyl(p,[0,0,0],0.06,0.06,0.5,[0.9,0.9,0.9],0,6); cyl(p,[0,0.5,0],0.75,0.75,0.05,BRIGHT[(t[1]|0)%BRIGHT.length],0,16); place(r,p,t[0],t[1],0);
      for(var k=0;k<3;k++){ var an=k*2.1+0.4, cp=geo(); box(cp,[0,0.3,0],[0.17,0.025,0.16],BRIGHT[(k+2)%BRIGHT.length],0); box(cp,[0,0.5,-0.15],[0.17,0.2,0.02],BRIGHT[(k+2)%BRIGHT.length],0); [[-0.14,-0.13],[0.14,-0.13],[-0.14,0.13],[0.14,0.13]].forEach(function(l){ box(cp,[l[0],0.15,l[1]],[0.02,0.15,0.02],[0.9,0.9,0.9],0); }); place(r,cp,t[0]+Math.cos(an)*1.05,t[1]+Math.sin(an)*1.05,Math.atan2(-Math.cos(an),Math.sin(an))); } });
    wallSign("lib:CHILDREN'S ROOM",2.8,0.61,'E',1.6,2.3,[0.85,0.30,0.25]); }
  // the whole room into the game, where the path puts it
  var st=o.pos.length/3; for(var i=0;i<r.pos.length;i+=3){ o.pos.push(r.pos[i]-path.ox,r.pos[i+1]+Street.FLOOR,r.pos[i+2]-path.oz); } o.nor=r.nor; o.col=r.col; o.gl=r.gl; o.idx=r.idx.map(function(k){ return k+st; });
  return o; };
function Route(){ return CJS?require('./route.js'):root.Route; }
/* the glass doors that slide open when she comes near: one panel, w/2 wide, round its own middle */
var baseProps=Street.props; Street.props=function(){ var P=baseProps(), p=geo(), AL=[0.55,0.57,0.60]; box(p,[0,1.5,0],[0.8,1.45,0.02],GLASS,2); [-1,1].forEach(function(sd){ box(p,[sd*0.83,1.5,0],[0.04,1.5,0.05],AL,0); box(p,[0,1.5+sd*1.47,0],[0.87,0.04,0.05],AL,0); }); box(p,[-0.6,1.3,0.07],[0.02,0.3,0.02],[0.75,0.76,0.78],0); P.gdoor=p; return P; };
Library.place=place;
if(CJS) module.exports=Library; else root.DashLibrary=Library;
})(this);
