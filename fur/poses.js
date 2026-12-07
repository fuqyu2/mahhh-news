/* Mitzy's poses, described in her own space (y up, z the way she faces, x her left; feet on y=0).
   Each returns a spec for Rig.solve. Angles in degrees: pitch = nose up, yaw = turn to her left, roll = tip to her right.
   Tail entries are [bend back, bend to her right] for each of the eight tail bones in turn. */
(function(root){
var S=Math.sin, C=Math.cos;
var FRONT_IN=0.105, HIND_IN=0.150;
function wrapLeft(n0,a){ var t=[]; for(var k=0;k<n0;k++) t.push([0,0]); return t; }
var P={
  /* standing still, a touch more alert than the rest pose */
  stand:function(){ return {hips:{r:[0,0,0]},spine:{r:[0,0,0]},neck:{r:[0,0,0]},head:{r:[0,0,0]},
    legs:{FL:{down:[-0.004,0,0.0]},FR:{down:[0.004,0,0.0]},BL:{down:[0,0,-0.17]},BR:{down:[0,0,-0.17]}},
    tail:[[-8,0],[-4,0],[0,0],[4,0],[6,0],[8,0],[12,0],[16,0]]}; },
  /* sitting up, tail wrapped round her left side to her front paws */
  sit:function(o){ o=o||{}; var lean=o.lean||0;
    return {hips:{p:[0,-0.395,0.05],r:[34+lean,0,0]},spine:{r:[8,0,0]},neck:{r:[16-lean+(o.neck||0),0,0]},head:{r:[o.chin||0,o.turn||0,o.tilt||0],level:true},
      legs:{FL:{down:[-0.01,0,0.03],hint:[0,0,-1],slide:[0,-0.075,-0.01]},FR:{down:[0.01,0,0.03],hint:[0,0,-1],slide:[0,-0.075,-0.01]},
            BL:{ik:[HIND_IN+0.03,0.012,-0.30],hint:[0,0.45,1]},BR:{ik:[-HIND_IN-0.03,0.012,-0.30],hint:[0,0.45,1]}},
      tail:[[46,-34],[-8,-30],[-10,-28],[-6,-27],[-4,-26],[-2,-24],[-2,-20],[-2,-14]]}; },
  /* lying down with her paws tucked in: a loaf */
  loaf:function(o){ o=o||{};
    return {hips:{p:[0,-0.395,0.03],r:[-2,0,0]},spine:{r:[1,0,0]},neck:{r:[o.neck===undefined?18:o.neck,0,0]},head:{r:[o.chin||0,o.turn||0,o.tilt||0],level:!o.sleep},
      legs:{FL:{ik:[0.10,0.03,0.22],hint:[0,1,-0.6],foot:[0,180,0]},FR:{ik:[-0.10,0.03,0.22],hint:[0,1,-0.6],foot:[0,180,0]},
            BL:{ik:[0.17,0.02,-0.30],hint:[0,1,0.5]},BR:{ik:[-0.17,0.02,-0.30],hint:[0,1,0.5]}},
      tail:[[62,-30],[-4,-28],[-8,-26],[-4,-26],[-2,-24],[0,-22],[0,-18],[0,-12]],shift:o.back?[0,0,-o.back]:null}; },
  /* curled up asleep: a loaf with her chin down on her paws */
  sleep:function(o){ var s=P.loaf({sleep:true,back:o&&o.back}); s.neck.r=[-12,16,0]; s.head.r=[-20,20,10]; s.head.level=false; s.tail=[[62,-36],[-4,-34],[-8,-32],[-4,-30],[-2,-28],[0,-26],[0,-24],[0,-20]]; return s; },
  /* the big stretch: front paws far forward, chest down, bottom up */
  stretch:function(o){ o=o||{}; var k=o.k===undefined?1:o.k;
    return {hips:{p:[0,0.0,0.07*k],r:[-24*k,0,0]},spine:{r:[-8*k,0,0]},neck:{r:[34*k,0,0]},head:{r:[6*k,0,0],level:true},
      legs:{FL:{ik:[0.10,0.012,0.31+0.33*k],hint:[0,1,0.2]},FR:{ik:[-0.10,0.012,0.31+0.33*k],hint:[0,1,0.2]},BL:{down:[0,0,-0.17]},BR:{down:[0,0,-0.17]}},
      tail:[[-20*k,0],[-10*k,0],[-6,0],[0,0],[6,0],[10,0],[14,0],[18,0]]}; },
  /* crouched, ready to spring */
  crouch:function(o){ o=o||{}; var d=o.d===undefined?1:o.d;
    return {hips:{p:[0,-0.15*d,-0.02*d],r:[-3*d,0,0]},spine:{r:[-3*d,0,0]},neck:{r:[8*d,0,0]},head:{r:[o.chin||0,0,0],level:true},
      legs:{FL:{ik:[FRONT_IN,0.012,0.33],hint:[0,0.3,-1]},FR:{ik:[-FRONT_IN,0.012,0.33],hint:[0,0.3,-1]},BL:{ik:[HIND_IN,0.012,-0.52],hint:[0,0.4,1]},BR:{ik:[-HIND_IN,0.012,-0.52],hint:[0,0.4,1]}},
      tail:[[40*d,0],[10,0],[-6,0],[-8,0],[-6,0],[0,0],[8,0],[12,0]]}; },
  /* in the air, stretched out long (k: 0 tucked .. 1 stretched; reach: front paws reaching down to land) */
  air:function(o){ o=o||{}; var k=o.k||0, r=o.reach||0, p=o.pitch||0;
    return {hips:{p:[0,0.02,0],r:[p,0,0]},spine:{r:[-4*k+6*r,0,0]},neck:{r:[-6*k-14*r,0,0]},head:{r:[-p*0.5-6*r,0,0],level:true},
      legs:{FL:{fk:[[60*k-35*(1-k)*(1-r)+25*r,0,0],[20*k+60*(1-k)*(1-r),0,0],[30*k,0,0]]},FR:{fk:[[60*k-35*(1-k)*(1-r)+25*r,0,0],[20*k+60*(1-k)*(1-r),0,0],[30*k,0,0]]},
            BL:{fk:[[-55*k+40*(1-k),0,0],[-25*k-70*(1-k),0,0],[-40*k+20*(1-k),0,0]]},BR:{fk:[[-55*k+40*(1-k),0,0],[-25*k-70*(1-k),0,0],[-40*k+20*(1-k),0,0]]}},
      tail:[[45-25*k,0],[10,0],[0,0],[-4,0],[-6,0],[-6,0],[-6,0],[-6,0]]}; },
  /* up on her hind legs; sway: -1..1, paws: 0 down .. 1 up high, wave: per paw phase */
  stand2:function(o){ o=o||{}; var sw=o.sway||0, up=o.paws===undefined?1:o.paws, b=o.bounce||0, wa=o.wave||[0,0];
    var pawL=[0.16+0.07*S(wa[0]),0.96+0.20*up+0.08*C(wa[0]),0.38+0.06*up], pawR=[-0.16+0.07*S(wa[1]),0.96+0.20*up+0.08*C(wa[1]),0.38+0.06*up];
    return {hips:{p:[0,-0.07+b,0.10],r:[72,0,-6*sw]},spine:{r:[10,0,10*sw]},neck:{r:[-64,0,-4*sw]},head:{r:[0,o.turn||0,6*sw],level:true},
      legs:{BL:{ik:[0.145,0.012,-0.15],hint:[0,0.1,1]},BR:{ik:[-0.145,0.012,-0.15],hint:[0,0.1,1]},
            FL:{ik:pawL,hint:[0.5,-1,0.3],foot:[60,0,0]},FR:{ik:pawR,hint:[-0.5,-1,0.3],foot:[60,0,0]}},
      tail:[[42,0],[28,0],[0,0],[-6,10*sw],[-6,10*sw],[-6,8*sw],[-4,6*sw],[-2,4*sw]]}; },
  /* rearing up against something in front of her: paws on a wall at height h and distance d */
  rear:function(o){ o=o||{}; var h=o.h||0.95, d=o.d||0.50, a=o.alt||0, pl=o.paws||[0,0];
    return {hips:{p:[0,-0.08,0.07],r:[66,0,0]},spine:{r:[12,0,0]},neck:{r:[-40,0,0]},head:{r:[18,0,0],level:true},
      legs:{BL:{ik:[0.15,0.012,-0.20],hint:[0,0.2,1]},BR:{ik:[-0.15,0.012,-0.20],hint:[0,0.2,1]},
            FL:{ik:[0.12,h+0.10*pl[0],d],hint:[0.3,-1,-0.4],foot:[70,0,0]},FR:{ik:[-0.12,h+0.10*pl[1],d],hint:[-0.3,-1,-0.4],foot:[70,0,0]}},
      tail:[[40,0],[20,0],[0,0],[-6,0],[-6,0],[-4,0],[-2,0],[0,0]]}; },
  /* climbing a wall in front of her, body upright, the four paws on the wall */
  climb:function(o){ o=o||{}; var ph=o.phase||0, d=o.d||0.30;
    var fl=0.12*Math.max(0,S(ph)), fr=0.12*Math.max(0,S(ph+Math.PI)), bl=0.10*Math.max(0,S(ph+Math.PI)), br=0.10*Math.max(0,S(ph));
    return {hips:{p:[0,0.12,0.12],r:[84,0,4*S(ph)]},spine:{r:[4,0,-4*S(ph)]},neck:{r:[-50,0,0]},head:{r:[22,0,0],level:true},
      legs:{FL:{ik:[0.12,1.02+fl,d],hint:[0.3,-1,-0.4],foot:[80,0,0]},FR:{ik:[-0.12,1.02+fr,d],hint:[-0.3,-1,-0.4],foot:[80,0,0]},
            BL:{ik:[0.16,0.34+bl,d-0.02],hint:[0,0,1],foot:[60,0,0]},BR:{ik:[-0.16,0.34+br,d-0.02],hint:[0,0,1],foot:[60,0,0]}},
      tail:[[20,0],[10,0],[6,0],[4,0],[0,0],[-4,0],[-6,0],[-8,0]]}; }
  ,
  /* up on her hind legs, paws curled at her chest, looking about (turn: degrees) */
  meerkat:function(o){ o=o||{}; var s=P.stand2({paws:0,turn:o.turn||0,sway:o.sway||0});
    s.legs.FL={ik:[0.085,0.99,0.30],hint:[0.3,-1,0.3],foot:[75,0,0]}; s.legs.FR={ik:[-0.085,0.99,0.30],hint:[-0.3,-1,0.3],foot:[75,0,0]};
    s.head.r=[o.chin||6,o.turn||0,o.tilt||0]; s.hips.r[0]=76; return s; },
  /* a royal bow: rump up, chest down, one paw out in front (k: 0..1) */
  bow:function(o){ o=o||{}; var k=o.k===undefined?1:o.k;
    return {hips:{p:[0,-0.02*k,0.02*k],r:[-15*k,0,0]},spine:{r:[-6*k,0,0]},neck:{r:[4*k,0,0]},head:{r:[-30*k,0,5*k]},
      legs:{FL:{down:[0,0,-0.03*k]},FR:{ik:[-0.10,0.012,0.31+0.30*k],hint:[0,1,0.3],foot:[0,0,0]},BL:{down:[0,0,-0.17]},BR:{down:[0,0,-0.17]}},
      tail:[[-26,0],[-16,0],[0,0],[14,0],[24,0],[28,0],[24,0],[16,0]]}; },
  /* Halloween: stiff legs, back arched up high, tail straight up (k: 0..1, hop: feet off the ground) */
  arch:function(o){ o=o||{}; var k=o.k===undefined?1:o.k, h=o.hop||0;
    return {hips:{p:[0,0.07*k+h,0.0],r:[16*k,0,0]},spine:{r:[-34*k,0,0]},neck:{r:[12*k,0,0]},head:{r:[-4*k,o.turn||0,0],level:true},
      legs:{FL:{down:[0.03*k,h,0.03],hint:[0,0,-1]},FR:{down:[-0.03*k,h,0.03],hint:[0,0,-1]},BL:{down:[0.04*k,h,-0.10],hint:[0,0,1]},BR:{down:[-0.04*k,h,-0.10],hint:[0,0,1]}},
      tail:[[-22*k,0],[-6*k,0],[-2,0],[0,0],[0,0],[2,0],[4,0],[6,0]]}; },
  /* lying on her side: roll 90 (or on her back: 180). side 1 = onto her right side */
  side:function(o){ o=o||{}; var sd=o.side||1, rl=o.roll===undefined?90:o.roll, b=Math.max(0,Math.min(1,(rl-90)/90)), w=o.w||0, pa=o.paw||0;
    var hy=-0.22-0.16*b;
    return {hips:{p:[0,hy,0.0],r:[0,0,(rl+w)*sd]},spine:{r:[0,0,-w*0.4*sd]},neck:{r:[8-44*b,0,0]},head:{r:[-22*b,10*sd*(1-b),-14*sd*(1-b)]},
      legs:{FL:{fk:[[22+12*b+16*pa,0,8*b*sd],[34+22*b-14*pa,0,0],[22+48*b,0,0]]},FR:{fk:[[14+18*b-16*pa,0,-8*b*sd],[42+14*b+14*pa,0,0],[22+48*b,0,0]]},
            BL:{fk:[[18+16*b,0,10*b*sd],[-42-22*b,0,0],[10+10*b,0,0]]},BR:{fk:[[28+8*b,0,-10*b*sd],[-52-12*b,0,0],[10+10*b,0,0]]}},
      tail:[[72,0],[6,0],[0,0],[-2,0],[-2,0],[-2,0],[0,0],[0,0]],shift:o.back?[0,0,-o.back]:null}; },
  /* galloping: ph is the phase of the stride (0..1) */
  gallop:function(o){ var T=2*Math.PI, ph=o.ph, c=Math.cos(T*ph), s=Math.sin(T*ph);
    function wv(d){ return 0.5+0.5*Math.cos(T*(ph-d)); }
    function F(w){ return [[62*w-38*(1-w),0,0],[18*w+74*(1-w),0,0],[28*w-14*(1-w),0,0]]; }
    function H(w){ return [[44*(1-w)-58*w,0,0],[-74*(1-w)-22*w,0,0],[24*(1-w)-44*w,0,0]]; }
    return {hips:{p:[0,-0.12+0.05*Math.abs(s),0],r:[-8*c,0,o.lean||0]},spine:{r:[14*c,0,0]},neck:{r:[-12-8*c,0,0]},head:{r:[0,o.turn||0,0],level:true},
      legs:{FL:{fk:F(wv(0))},FR:{fk:F(wv(0.08))},BL:{fk:H(wv(0.06))},BR:{fk:H(wv(0.13))}},
      tail:[[54,0],[10,0],[0,0],[-2,0],[-2,0],[0,0],[2,0],[2,0]]}; },
  /* skidding to a stop, front paws braced out ahead */
  skid:function(o){ o=o||{}; var k=o.k===undefined?1:o.k;
    return {hips:{p:[0,-0.13*k,-0.03*k],r:[13*k,0,0]},spine:{r:[5*k,0,0]},neck:{r:[-12*k,0,0]},head:{r:[0,0,0],level:true},
      legs:{FL:{ik:[0.11,0.012,0.33+0.20*k],hint:[0,0,-1]},FR:{ik:[-0.11,0.012,0.33+0.18*k],hint:[0,0,-1]},BL:{ik:[0.16,0.012,-0.40-0.08*k],hint:[0,0.4,1]},BR:{ik:[-0.16,0.012,-0.42-0.08*k],hint:[0,0.4,1]}},
      tail:[[30,0],[10,0],[0,0],[0,0],[0,0],[0,0],[6,0],[10,0]]}; }
};
var Poses={P:P};
if(typeof module!=='undefined'&&module.exports) module.exports=Poses; else root.Poses=Poses;
})(this);
