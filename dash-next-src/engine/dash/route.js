/* The way home, from the real map. Every street here is traced from OpenStreetMap (© OpenStreetMap contributors):
   east and north in metres from the road's end at Pomps Pond. The game squeezes the distance (K game units per metre)
   so a leg is a few minutes' walk for a cat, but keeps every bend, every side street and their order.
   Game space: x east, z south, y up. s is how far along the road she is, d how far to the left of its middle. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var K=0.2, EXT0=14, EXT1=16, HALF=3.5, MINR=7.5;
function dec(s,div){ var x=0,y=0; return s.split(' ').map(function(t){ var a=t.split(','); x+=+a[0]; y+=+a[1]; return [x/div,y/div]; }); }
/* leg 1: Recreation Park Road from the pond, then north up Abbot Street to Phillips Street. 1,797 m. */
var LEG1={ id:1, title:'Pomps Pond to Phillips Street', metres:1797,
  line:dec('-26,224 70,-31 143,-47 169,-173 170,-164 129,-88 271,-115 77,-25 94,-34 146,-152 87,-109 199,-372 86,-68 100,-33 75,-2 82,80 -207,405 -96,224 -62,261 -57,388 -40,220 -151,893 -20,153 -38,475 44,418 45,211 27,126 161,375 237,356 144,151 263,198 119,75 171,97 292,173 100,74 142,95 105,80 83,70 66,60 105,141 46,58 59,99 28,42 -1,97 4,40 12,103 12,110 38,354 11,145 25,393 37,345 40,277 16,113 60,521 3,26 34,241 24,130 31,138 28,116 38,129 59,157 95,262 17,50 18,57 30,119 11,109 91,524 70,477 98,686 49,334 49,329 42,273 5,35 35,253 9,63 62,449 60,430 50,319 7,23 14,40 33,92',10),
  /* what is really there, by metres along the road. side: L or R as she walks. */
  streets:[{m:0,name:'Recreation Park Road'},{m:251,name:'Abbot Street'}],
  cross:[{m:240,side:'R',name:'Recreation Park',kind:'park'},{m:516,side:'R',name:'Spring Grove Cemetery',kind:'gate'},{m:949,side:'R',name:'Spring Grove Rd'},{m:1020,side:'R',name:'Prides Ln'},{m:1330,side:'L',name:'Eastman Rd'}],
  land:{ L:[[0,700,'woods'],[700,1797,'houses']], R:[[0,251,'woods'],[251,932,'cemetery'],[932,1797,'houses']] },
  houses:{ L:[0,0,0,0,0,0,0,1,2,2,1,2,4,4,1,1,3,5,0], R:[0,0,0,0,0,0,1,1,0,2,1,2,1,4,3,1,0,0,0] },       // houses in each 100 m, counted off the map
  gate:232, brook:898, end:{name:'Phillips Street',next:'Phillips Street and Central Street'},
  stops:[{m:0,name:'Pomps Pond'},{m:251,name:'Abbot Street'},{m:516,name:'Spring Grove Cemetery'},{m:898,name:'The brook'},{m:1020,name:'Prides Lane'},{m:1330,name:'Eastman Road'},{m:1797,name:'Phillips Street'}],
  start:'pond', finish:'woods', blades:['Abbot St'],
  ob:{ ridges:[232,726,1202,1604], crossers:{m:112,kind:'geese'}, vehicle:{kind:'plow',from:306,to:1287}, distract:{kind:'box',m:1020,ds:-4.2,d:-2.75}, snow:[{m:780,side:'L'}], ride:{kind:'pickup',from:1360,to:1700},
    friends:[{who:'goose',m:32,side:'R',face:'road'}] } };
/* leg 2: Phillips Street, then Central Street into town, to Memorial Hall Library at Elm Square. 1,106 m. */
var LEG2={ id:2, title:'Phillips Street to Memorial Hall Library', metres:1106,
  line:dec('4859,13100 -105,68 -753,457 -60,42 -227,161 -118,105 -89,81 -28,43 -23,36 -23,52 -14,52 -5,46 -4,32 0,40 0,40 28,185 31,63 152,346 45,105 220,510 75,175 241,554 58,150 160,415 307,744 113,287 57,147 60,154 64,176 40,132 10,33 45,180 15,61 16,99 7,41 54,248 47,165 31,104 39,94 27,68 113,263 67,182 114,281 54,133 76,179 70,172 26,63 66,153 91,208 58,125 29,60 139,298 14,31 44,94 28,60 14,30 153,328 31,68 50,112 72,189 28,72 23,83',10),
  streets:[{m:0,name:'Phillips Street'},{m:219,name:'Central Street'}],
  cross:[{m:108,side:'L',name:'Torr St'},{m:219,side:'L',name:'Central St'},{m:582,side:'R',name:'Central Ln'},{m:597,side:'L',name:'Old South Ln'},{m:742,side:'R',name:'School St'},{m:753,side:'L',name:'School St',quiet:true},{m:853,side:'R',name:'Chestnut St'},{m:897,side:'L',name:'Brook St'},{m:1062,side:'L',name:'Essex St'}],
  land:{ L:[[0,1000,'houses'],[1000,1106,'town']], R:[[0,1000,'houses'],[1000,1106,'town']] },
  houses:{ L:[4,4,4,2,4,2,2,0,4,3,0,0], R:[2,2,4,4,5,1,4,1,0,2,0,0] },
  marks:[{m:665,side:'L',kind:'church',name:'SOUTH CHURCH'},{m:705,side:'R',kind:'memorial'},{m:812,side:'L',kind:'stonechurch',name:'CHRIST CHURCH'},{m:832,side:'R',kind:'school',name:'ST. AUGUSTINE SCHOOL'},{m:1032,side:'L',kind:'church',name:'ANDOVER BAPTIST CHURCH',small:true},{m:1100,side:'L',kind:'library',name:'MEMORIAL HALL LIBRARY'}],
  stops:[{m:0,name:'Phillips Street'},{m:219,name:'Central Street'},{m:665,name:'South Church'},{m:742,name:'School Street'},{m:812,name:'Christ Church'},{m:1000,name:'Downtown Andover'},{m:1106,name:'Memorial Hall Library'}],
  end:{name:'Memorial Hall Library',next:'inside the library'}, start:'tee', finish:'main', blades:['Phillips St','Central St'],
  ob:{ ridges:[160,470,930], crossers:{m:735,kind:'kids'}, distract:{kind:'sun',m:640,d:0.9}, pigeons:{m:1015}, ride:{kind:'bus',from:125,to:385}, chase:{m:440,side:'L'}, snow:[{m:588,side:'R'}] } };   // Tux waits inside the library now (LEVEL1)
/* leg 3: North Main Street, past the fire station and over the railroad, to the McDonald's. 795 m. */
var LEG3={ id:3, title:"North Main Street to McDonald's", metres:795,
  line:dec('6712,22775 -89,117 -127,165 -105,137 -49,66 -50,66 -103,131 -108,142 -104,158 -89,156 -62,106 -69,117 -123,227 -77,140 -53,99 -393,714 -127,237 -89,178 -95,206 -69,176 -324,859 -22,58 -74,200 -278,762 -55,150 -40,103 -169,432 -204,443 -52,112 -45,99 -73,157 -42,91 -14,30 -118,261',10),
  streets:[{m:0,name:'North Main Street'}],
  cross:[{m:104,side:'L',name:'Pearson St'},{m:220,side:'L',name:'Lewis St'},{m:400,side:'R',name:'Sweeney Ct'},{m:625,side:'L',name:'Railroad St'},{m:724,side:'R',name:'Harding St'},{m:724,side:'L',name:'Stevens St'}],
  land:{ L:[[0,300,'town'],[300,465,'houses'],[465,600,'none'],[600,795,'houses']], R:[[0,300,'town'],[300,465,'houses'],[465,600,'none'],[600,795,'houses']] },
  houses:{ L:[0,0,0,3,2,0,3,2], R:[0,0,0,5,4,0,6,3] },
  marks:[{m:6,side:'L',kind:'library',name:'MEMORIAL HALL LIBRARY',behind:true},{m:190,side:'L',kind:'fire',name:'ANDOVER FIRE RESCUE'},{m:650,side:'L',kind:'grocery'},{m:792,side:'R',kind:'mcd'}],
  bridge:[480,592],
  stops:[{m:0,name:'North Main Street'},{m:190,name:'Andover Fire Station'},{m:480,name:'Over the railroad'},{m:795,name:"McDonald's"}],
  end:{name:"McDonald's",next:'North Main Street to Balmoral Street'}, start:'main', finish:'mcd', blades:['N Main St'],
  ob:{ ridges:[95,340,690], vehicle:{kind:'fire',from:120,to:380}, train:true, snow:[{m:420,side:'R'}], chase:{m:610,side:'L'},
    friends:[{who:'spidey',m:528,side:'L',face:'out',what:'train'},{who:'floofy',m:760,side:'R',face:'road',what:'fry'}] } };
/* Part D: inside Memorial Hall Library, three rooms played between leg 2 and leg 3. From the library's own pages: the front doors on Main St
   open into the Hall on Level 2 (the marble tablets, the G.A.R. flag, the cases of Civil War things); Level 1 has the circulation desk;
   the Children's Room is on the Lower Level just inside the rear door. No floor plan is published, so the shapes of the rooms are made up.
   A room is laid out in its own units (K 1, about half a metre each): x to the right as she comes in, y ahead. line: the way she walks.
   box: the walls [x0,y0,x1,y1]; h: how tall they stand. stairs: the room ends at a stair door and the next room follows with no map. */
var HALL={ id:21, inside:true, room:'hall', K:1, minr:6, title:'Memorial Hall Library, Level 2', metres:36,
  line:[[0,-1],[0,27],[11.4,27]], box:[-12,-3.2,12,31], h:6.2, stairs:true,
  stops:[{m:0,name:'Memorial Hall'},{m:21,name:'The marble tablets'}], walk:[[15,30]],
  end:{name:'the stairs',next:'Level 1'}, ob:{} };
var LEVEL1={ id:22, inside:true, room:'level1', K:1, minr:6, title:'Memorial Hall Library, Level 1', metres:44,
  line:[[0,-1],[0,34],[-14.2,34]], box:[-15,-3.2,15,38], h:5.2, stairs:true,
  stops:[{m:0,name:'Level 1'},{m:6,name:'The circulation desk',quiet:true},{m:14,name:'The stacks'}], walk:[[3,9],[17,22]],
  end:{name:'the stairs',next:"the Children's Room"}, ob:{ distract:{kind:'sun',m:27,d:-1.0}, friends:[{who:'tux',m:19,side:'L',what:'nap',book:true}] } };
var KIDS={ id:23, inside:true, room:'kids', K:1, minr:6, title:'Memorial Hall Library, Lower Level', metres:30,
  line:[[0,-1],[0,29.5]], box:[-12,-3.2,12,31], h:4.6, exit:true,
  stops:[{m:0,name:"The Children's Room"}],
  end:{name:"the library's back door",next:'North Main Street'}, ob:{ chase:{m:9,side:'L'} } };
/* Pomps Pond's shore */
var POND=dec('-828,7 -379,456 -298,189 -432,164 -1443,-176 -191,-93 -157,-213 -174,-542 -156,-89 -56,-187 -20,-712 425,-299 202,-320 380,-72 539,-622 61,-330 -91,-358 -115,-751 -253,-73 -369,-221 -65,-256 -269,-152 -94,225 -426,402 -320,-71 -363,-205 -369,-509 32,-180 -113,-143 -415,-223 -629,-845 281,-210 -86,-435 351,-439 692,-483 384,630 310,311 131,325 -95,533 289,457 448,166 351,-219 105,-211 -219,-816 456,-237 509,35 216,160 98,393 -147,641 316,210 272,422 246,605 377,527 -35,571 702,412 299,360 87,272 44,597 -540,944 -57,322 -227,363',10);
/* the whole way, for the map (metres, same origin), from the router on OpenStreetMap. Legs 2 to 7 are not built yet. Balmoral St is a street on the way, not an address.
   The map stops at the end of Waverley Road: the last streets are not in this file. */
var WAY=[ {n:1,name:'Abbot St',line:dec('-2,22 68,-50 44,-17 52,-70 25,4 -36,89 -27,166 1,89 23,71 23,36 134,94 39,47 29,276 34,116 63,428 5,16',1)},
  {n:2,name:'Phillips St',line:dec('486,1310 177,-112 34,36 -34,-36 -46,28 -246,157 -28,32 1,39',1)}, {n:2,name:'Central St',line:dec('344,1454 152,365 33,124 142,334',1)},
  {n:3,name:'North Main St',line:dec('671,2277 -73,99 -118,218 -146,367 51,25 -12,25 -51,-24 29,-64',1)},
  {n:4,name:'North Main St',line:dec('366,2976 19,10 -12,25 -51,-24 -257,570 -208,409 279,83 40,-219 36,-45 56,-23 -43,219',1)},
  {n:5,name:'Haverhill St',line:dec('225,3981 -4,23 86,21 -11,64 108,29 116,64 60,23 228,9 179,-15 142,22',1)},
  {n:6,name:'Waverley Rd',line:dec('1154,4221 136,583 19,103 8,117 -17,171 -97,352 -24,133 -64,1108 7,109 24,117 165,525 24,29',1)} ];
var PLACES=[{x:-150,y:-60,name:'Pomps Pond'},{x:670,y:2279,name:'Memorial Hall Library'},{x:351,y:2923,name:"McDonald's"},{x:225,y:3981,name:'Balmoral St',key:true}];

/* turn a leg's real line into the road she walks: squeezed, bends rounded so the road never folds over itself, and
   sampled every unit. x,z: the middle of the road; tx,tz: the way it runs; k: how sharply it bends to the left. */
function Path(leg){ var KK=leg.K||K, MR=leg.minr||MINR, P=leg.line.map(function(p){ return [p[0]*KK,-p[1]*KK]; }), i, j;
  function resample(P,step){ var out=[P[0].slice()], need=step; for(var i=1;i<P.length;i++){ var a=P[i-1], b=P[i], l=Math.hypot(b[0]-a[0],b[1]-a[1]), u=0; while(l-u>=need){ u+=need; out.push([a[0]+(b[0]-a[0])*u/l,a[1]+(b[1]-a[1])*u/l]); need=step; } need-=l-u; } out.push(P[P.length-1].slice()); return out; }
  var a=P[0], b=P[1], l=Math.hypot(b[0]-a[0],b[1]-a[1]); P.unshift([a[0]-(b[0]-a[0])/l*EXT0,a[1]-(b[1]-a[1])/l*EXT0]);          // a little road before the start and past the end
  a=P[P.length-2]; b=P[P.length-1]; l=Math.hypot(b[0]-a[0],b[1]-a[1]); P.push([b[0]+(b[0]-a[0])/l*EXT1,b[1]+(b[1]-a[1])/l*EXT1]);
  P=resample(P,1); var m=P.length, soft=new Uint8Array(m), Q;
  function relax(all){ Q=P.map(function(p){ return p.slice(); }); for(i=1;i<m-1;i++) if(all||soft[i]){ Q[i][0]=(P[i-1][0]+2*P[i][0]+P[i+1][0])/4; Q[i][1]=(P[i-1][1]+2*P[i][1]+P[i+1][1])/4; } P=Q; }
  for(var it=0;it<24;it++) relax(true);
  for(it=0;it<1500;it++){ var tight=false; soft.fill(0);                                           // a bend tighter than the road is wide gets eased open, and only that bend
    for(i=1;i<m-1;i++){ var ux=P[i][0]-P[i-1][0], uz=P[i][1]-P[i-1][1], vx=P[i+1][0]-P[i][0], vz=P[i+1][1]-P[i][1], lu=Math.hypot(ux,uz), lv=Math.hypot(vx,vz), kk=Math.abs(ux*vz-uz*vx)/(lu*lv)/((lu+lv)/2);
      if(kk>1/MR){ tight=true; for(j=Math.max(1,i-8);j<=Math.min(m-2,i+8);j++) soft[j]=1; } }
    if(!tight) break; for(j=0;j<8;j++) relax(false); }
  P=resample(P,1); var n=P.length-1; P.length=n;                                               // the last piece is shorter than a unit: drop it
  var ox=P[EXT0][0], oz=P[EXT0][1]; this.n=n; this.s0=-EXT0; this.L=n-1-EXT0-EXT1; this.x=new Float32Array(n); this.z=new Float32Array(n); this.tx=new Float32Array(n); this.tz=new Float32Array(n); this.k=new Float32Array(n);
  for(i=0;i<n;i++){ this.x[i]=P[i][0]-ox; this.z[i]=P[i][1]-oz; }
  for(i=0;i<n;i++){ a=Math.max(0,i-1); b=Math.min(n-1,i+1); var dx=this.x[b]-this.x[a], dz=this.z[b]-this.z[a]; l=Math.hypot(dx,dz)||1; this.tx[i]=dx/l; this.tz[i]=dz/l; }
  for(i=0;i<n;i++){ a=Math.max(0,i-1); b=Math.min(n-1,i+1); this.k[i]=-(this.tx[a]*this.tz[b]-this.tz[a]*this.tx[b])/Math.max(1,b-a); }   // + bends left
  this.leg=leg; this.perM=this.L/leg.metres; this.ox=ox; this.oz=oz; this.kk=KK;
  if(leg.inside){ this.perM=1; leg.metres=this.L; var a0=this.w(leg.box[0],leg.box[1]), a1=this.w(leg.box[2],leg.box[3]); this.box={x0:Math.min(a0[0],a1[0]),x1:Math.max(a0[0],a1[0]),z0:Math.min(a0[1],a1[1]),z1:Math.max(a0[1],a1[1]),h:leg.h}; } }
/* a point given in the leg's own layout (a room's units, or metres east and north) -> [x,z] in the game */
Path.prototype.w=function(X,Y){ return [X*this.kk-this.ox,-Y*this.kk-this.oz]; };
/* metres along the real road -> s */
Path.prototype.sAt=function(m){ return m*this.perM; };
/* the road at s: {x,z,tx,tz,k}; the left of the road is (tz,-tx) */
Path.prototype.at=function(s){ var f=s-this.s0, i=Math.max(0,Math.min(this.n-2,Math.floor(f))), u=f-i, x=this.x, z=this.z; if(u<0||u>1){ return {x:x[i]+(u)*this.tx[i],z:z[i]+(u)*this.tz[i],tx:this.tx[i],tz:this.tz[i],k:0}; }
  var tx=this.tx[i]+(this.tx[i+1]-this.tx[i])*u, tz=this.tz[i]+(this.tz[i+1]-this.tz[i])*u, l=Math.hypot(tx,tz)||1; return {x:x[i]+(x[i+1]-x[i])*u,z:z[i]+(z[i+1]-z[i])*u,tx:tx/l,tz:tz/l,k:this.k[i]+(this.k[i+1]-this.k[i])*u}; };
/* a place beside the road: [x,z] */
Path.prototype.xz=function(s,d){ var p=this.at(s); return [p.x+p.tz*d,p.z-p.tx*d]; };
/* where a point is along the road: {s,d}. hint: an s to look near (her last one) */
Path.prototype.locate=function(x,z,hint,span){ span=span||8; var c=Math.round((hint===undefined?0:hint)-this.s0), lo=hint===undefined?0:Math.max(0,c-span), hi=hint===undefined?this.n-2:Math.min(this.n-2,c+span), best=1e9, bs=0, bd=0;
  for(var i=lo;i<=hi;i++){ var ax=this.x[i], az=this.z[i], dx=this.x[i+1]-ax, dz=this.z[i+1]-az, l2=dx*dx+dz*dz, u=((x-ax)*dx+(z-az)*dz)/l2; if(i>0&&u<0) u=0; if(i<this.n-2&&u>1) u=1; var px=ax+dx*u, pz=az+dz*u, e=(x-px)*(x-px)+(z-pz)*(z-pz);
    if(e<best){ best=e; bs=i+u+this.s0; var l=Math.sqrt(l2); bd=((x-ax)*dz-(z-az)*dx)/l; } }
  return {s:bs,d:bd}; };
/* the trip in the order she plays it: the streets, with the library's rooms between leg 2 and leg 3. LEGS are the streets alone (the map). */
var TRIP=[LEG1,LEG2,HALL,LEVEL1,KIDS,LEG3];
function tripOf(id){ for(var i=0;i<TRIP.length;i++) if(TRIP[i].id===id) return i; return -1; }
/* the street a place in the trip belongs to, for the map: the rooms are where leg 2 ends */
function roadOf(i){ var lg=TRIP[i]; return lg.inside?1:[LEG1,LEG2,LEG3].indexOf(lg); }
var Route={K:K,HALF:HALF,EXT0:EXT0,EXT1:EXT1,LEGS:[LEG1,LEG2,LEG3],TRIP:TRIP,tripOf:tripOf,roadOf:roadOf,POND:POND,WAY:WAY,PLACES:PLACES,Path:Path};
if(CJS) module.exports=Route; else root.Route=Route;
})(this);
