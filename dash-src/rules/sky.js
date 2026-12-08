/* The sky over Andover on a December day: where the sun is for the hour of the trip, and the weather, which comes and goes.
   Everything here is a pure function of the leg, how far along it she is, and the time she has been out, so the motion
   check and the screen agree. view.js turns it into light; game.js only reads the wind and the snow. */
(function(root){
var D2R=Math.PI/180, LAT=42.65*D2R, DEC=-22.6*D2R;                     // Andover, early December
function clamp(x,a,b){ return x<a?a:x>b?b:x; }
function lerp(a,b,t){ return a+(b-a)*t; }
function sstep(a,b,x){ var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function mix(a,b,t){ return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]; }
/* the hour on the clock: morning at the pond, midday downtown, early afternoon at McDonald's, sunset on Balmoral Street, dark by Saunders Street */
var HOURS=[[9.0,10.4],[10.6,12.0],[12.2,13.6],[15.3,16.25],[16.35,16.65],[16.7,17.05],[17.1,17.45]];   /* Balmoral St at sunset, then home in the dark */
function hour(leg,f){ var h=HOURS[Math.min(leg,HOURS.length-1)]; return lerp(h[0],h[1],clamp(f,0,1)); }
/* the sun for an hour: a direction in the game's space (x east, y up, z south) and its height in degrees */
function sun(h){ var H=(h-11.75)*15*D2R, se=Math.sin(LAT)*Math.sin(DEC)+Math.cos(LAT)*Math.cos(DEC)*Math.cos(H), el=Math.asin(se);
  var ca=(Math.sin(DEC)-Math.sin(el)*Math.sin(LAT))/(Math.cos(el)*Math.cos(LAT)), az=Math.acos(clamp(ca,-1,1)); if(H>0) az=2*Math.PI-az;   // from north, clockwise
  var e=Math.max(el,2*D2R); return {dir:[Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e)],el:el/D2R}; }
/* the weather: a loop of spells, each easing into the next */
var SPELLS=[['sun',42],['cloud',20],['flurry',30],['cloud',14],['sun',38],['squall',13],['flurry',22],['sun',34],['cloud',18],['flurry',26]];
var KIND={sun:{cloud:0.08,snow:0,squall:0},cloud:{cloud:0.85,snow:0.04,squall:0},flurry:{cloud:0.72,snow:0.5,squall:0},squall:{cloud:1,snow:1,squall:1}};
var LOOP=SPELLS.reduce(function(a,s){ return a+s[1]; },0);
function weather(t){ t=((t%LOOP)+LOOP)%LOOP; var at=0, i=0; while(at+SPELLS[i][1]<=t){ at+=SPELLS[i][1]; i++; }
  var cur=KIND[SPELLS[i][0]], nxt=KIND[SPELLS[(i+1)%SPELLS.length][0]], into=t-at, len=SPELLS[i][1], k=sstep(len-7,len,into);   // the last 7 seconds of a spell turn into the next
  return {kind:SPELLS[i][0],cloud:lerp(cur.cloud,nxt.cloud,k),snow:lerp(cur.snow,nxt.snow,k),squall:lerp(cur.squall,nxt.squall,k)}; }
/* everything the light needs. leg: 0 is the first; f: how far along the leg (0..1); t: seconds she has been out */
function at(leg,f,t,off){ var h=hour(leg,f), S=sun(h), W=weather(t+(off||0)), el=S.el, low=1-sstep(4,22,el), dusk=1-sstep(-4,6,el);
  var sunC=mix([0.95,0.86,0.68],[1.05,0.72,0.45],low); sunC=mix(sunC,[0.28,0.18,0.14],dusk); var sunK=(1-0.82*W.cloud)*(1-0.6*dusk);
  var sky=mix([0.58,0.66,0.80],[0.66,0.70,0.82],W.cloud), gnd=mix([0.50,0.53,0.62],[0.55,0.57,0.63],W.cloud);
  var dim=lerp(1,0.55,dusk)*lerp(1,0.86,(1-W.cloud)*(1-dusk)); sky=mix(sky,[0.40,0.42,0.58],dusk); gnd=mix(gnd,[0.34,0.33,0.42],dusk);
  var fog=mix([0.80,0.86,0.93],[0.83,0.85,0.88],W.cloud); fog=mix(fog,[0.90,0.91,0.93],W.squall); fog=mix(fog,[0.55,0.52,0.62],dusk*0.8);
  var zen=mix([0.44,0.62,0.88],[0.70,0.74,0.80],W.cloud); zen=mix(zen,[0.82,0.84,0.88],W.squall); zen=mix(zen,[0.25,0.28,0.48],dusk);
  var glow=mix([1.0,0.92,0.75],[1.0,0.70,0.45],low);
  return {hour:h,sun:S.dir,el:el,sunC:[sunC[0]*sunK,sunC[1]*sunK,sunC[2]*sunK],sky:[sky[0]*dim,sky[1]*dim,sky[2]*dim],gnd:gnd,fog:fog,zen:zen,glow:glow,
    fogR:[lerp(lerp(48,30,W.cloud*0.4),10,W.squall),lerp(lerp(125,90,W.cloud*0.5),34,W.squall)],cloud:W.cloud,snow:W.snow,squall:W.squall,kind:W.kind,
    wind:[lerp(0.6,4.5,W.squall)+0.8*Math.sin(t*0.13),0,lerp(0.3,1.6,W.squall)],sunny:(1-W.cloud)*(1-dusk),furK:lerp(1,0.62,W.cloud)*lerp(1,0.7,dusk)}; }
/* inside the library (part D): no weather, warm lamplight, daylight coming in at the windows, and the dark beyond the walls */
var IN={hall:{sun:[0.62,0.66,-0.42],sunC:[0.50,0.44,0.34],sky:[0.66,0.60,0.51],gnd:[0.40,0.33,0.27]},level1:{sun:[0.70,0.60,-0.38],sunC:[0.46,0.42,0.34],sky:[0.64,0.60,0.54],gnd:[0.38,0.33,0.29]},kids:{sun:[0.25,0.80,-0.55],sunC:[0.44,0.42,0.36],sky:[0.72,0.68,0.58],gnd:[0.44,0.38,0.30]}};
function inside(room){ var R=IN[room]||IN.hall, l=Math.hypot(R.sun[0],R.sun[1],R.sun[2]);
  return {inside:true,hour:12,sun:[R.sun[0]/l,R.sun[1]/l,R.sun[2]/l],el:40,sunC:R.sunC,sky:R.sky,gnd:R.gnd,fog:[0.13,0.10,0.08],zen:[0.07,0.055,0.045],glow:[1.0,0.86,0.66],
    fogR:[24,70],cloud:0,snow:0,squall:0,kind:'inside',wind:[0,0,0],sunny:0,furK:0.9}; }
var Sky={at:at,inside:inside,hour:hour,sun:sun,weather:weather,LOOP:LOOP};
if(typeof module!=='undefined'&&module.exports) module.exports=Sky; else root.Sky=Sky;
})(this);
