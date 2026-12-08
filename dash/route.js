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
  stops:[{m:0,name:'Pomps Pond'},{m:251,name:'Abbot Street'},{m:516,name:'Spring Grove Cemetery'},{m:898,name:'The brook'},{m:1020,name:'Prides Lane'},{m:1330,name:'Eastman Road'},{m:1797,name:'Phillips Street'}] };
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
function Path(leg){ var P=leg.line.map(function(p){ return [p[0]*K,-p[1]*K]; }), i, j;
  function resample(P,step){ var out=[P[0].slice()], need=step; for(var i=1;i<P.length;i++){ var a=P[i-1], b=P[i], l=Math.hypot(b[0]-a[0],b[1]-a[1]), u=0; while(l-u>=need){ u+=need; out.push([a[0]+(b[0]-a[0])*u/l,a[1]+(b[1]-a[1])*u/l]); need=step; } need-=l-u; } out.push(P[P.length-1].slice()); return out; }
  var a=P[0], b=P[1], l=Math.hypot(b[0]-a[0],b[1]-a[1]); P.unshift([a[0]-(b[0]-a[0])/l*EXT0,a[1]-(b[1]-a[1])/l*EXT0]);          // a little road before the start and past the end
  a=P[P.length-2]; b=P[P.length-1]; l=Math.hypot(b[0]-a[0],b[1]-a[1]); P.push([b[0]+(b[0]-a[0])/l*EXT1,b[1]+(b[1]-a[1])/l*EXT1]);
  P=resample(P,1); var m=P.length, soft=new Uint8Array(m), Q;
  function relax(all){ Q=P.map(function(p){ return p.slice(); }); for(i=1;i<m-1;i++) if(all||soft[i]){ Q[i][0]=(P[i-1][0]+2*P[i][0]+P[i+1][0])/4; Q[i][1]=(P[i-1][1]+2*P[i][1]+P[i+1][1])/4; } P=Q; }
  for(var it=0;it<24;it++) relax(true);
  for(it=0;it<1500;it++){ var tight=false; soft.fill(0);                                           // a bend tighter than the road is wide gets eased open, and only that bend
    for(i=1;i<m-1;i++){ var ux=P[i][0]-P[i-1][0], uz=P[i][1]-P[i-1][1], vx=P[i+1][0]-P[i][0], vz=P[i+1][1]-P[i][1], lu=Math.hypot(ux,uz), lv=Math.hypot(vx,vz), kk=Math.abs(ux*vz-uz*vx)/(lu*lv)/((lu+lv)/2);
      if(kk>1/MINR){ tight=true; for(j=Math.max(1,i-8);j<=Math.min(m-2,i+8);j++) soft[j]=1; } }
    if(!tight) break; for(j=0;j<8;j++) relax(false); }
  P=resample(P,1); var n=P.length-1; P.length=n;                                               // the last piece is shorter than a unit: drop it
  var ox=P[EXT0][0], oz=P[EXT0][1]; this.n=n; this.s0=-EXT0; this.L=n-1-EXT0-EXT1; this.x=new Float32Array(n); this.z=new Float32Array(n); this.tx=new Float32Array(n); this.tz=new Float32Array(n); this.k=new Float32Array(n);
  for(i=0;i<n;i++){ this.x[i]=P[i][0]-ox; this.z[i]=P[i][1]-oz; }
  for(i=0;i<n;i++){ a=Math.max(0,i-1); b=Math.min(n-1,i+1); var dx=this.x[b]-this.x[a], dz=this.z[b]-this.z[a]; l=Math.hypot(dx,dz)||1; this.tx[i]=dx/l; this.tz[i]=dz/l; }
  for(i=0;i<n;i++){ a=Math.max(0,i-1); b=Math.min(n-1,i+1); this.k[i]=-(this.tx[a]*this.tz[b]-this.tz[a]*this.tx[b])/Math.max(1,b-a); }   // + bends left
  this.leg=leg; this.perM=this.L/leg.metres; this.ox=ox; this.oz=oz; }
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
var Route={K:K,HALF:HALF,EXT0:EXT0,EXT1:EXT1,LEGS:[LEG1],POND:POND,WAY:WAY,PLACES:PLACES,Path:Path};
if(CJS) module.exports=Route; else root.Route=Route;
})(this);
