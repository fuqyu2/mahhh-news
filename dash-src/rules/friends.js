/* Mitzy's Dash Home, part C: friends who tag along.
   Like ducklings: whoever she meets falls in behind her, walking in her footprints. They ride along on the pickup and the bus,
   sit and watch when trouble finds her, nap when she naps, and talk in bubbles at quiet moments and when something happens.
   - A goose at Pomps Pond (leg 1). He only honks; Mitzy says what he means. No geese in the library: he flies home from its steps.
   - Tux, Matt's tuxedo cat, asleep on a book on Level 1 of the library (part D).
   - Spidey, Matt's grey tabby, on the railroad bridge watching for trains (leg 3). She copies Mitzy's backflips.
   - Floofy, Matt's white cat, outside McDonald's with a fry she is not sharing (leg 3).
   Three friends at most. Who has joined is kept with the save and walks on with her into the next leg.
   Nothing here draws; view.js does that. Installed onto Dash by game.js, so the motion check runs it too. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
function install(Dash,U){
var clamp=U.clamp, lerp=U.lerp, sstep=U.sstep, wrapA=U.wrapA, ease=U.ease, hash=U.hash, FLOOR=U.FLOOR, HALF=U.HALF, Cat=U.Cat, Mitzy=U.Mitzy, PI=Math.PI, TAU=2*PI;
var GAP=1.3, MAXF=3, RUNF=6.6, LIM=HALF-0.37;
/* who they are. coat: the painted coat (fur/coat_*.jpg); fluff: how long their fur is next to Mitzy's; pink: a pink nose */
var CAST={ goose:{kind:'goose',id:1},
  tux:{kind:'cat',coat:'tux',fluff:0.35,pink:0,id:22}, spidey:{kind:'cat',coat:'spidey',fluff:0.7,pink:1,id:3}, floofy:{kind:'cat',coat:'floofy',fluff:1.1,pink:1,id:3} };   // id: the leg or room where they wait
var ORDER=['goose','tux','spidey','floofy'];
/* what they say. Mitzy has a Boston accent; Matt's cats do not. */
var IDLE={ goose:[['goose','HONK.',1.6,'mitzy',"He says the pond's nicer."],['goose','HONK HONK.',1.6,'mitzy',"He says keep it movin'."],['goose','Hjonk.',1.4,'mitzy','He says he likes my crown.']],
  tux:[['tux','Is it much further?',2.2,'mitzy',"Not wicked far."],['tux','Stay out of the road, Mitzy.',2.4],['tux',"Your mom's gonna be so happy.",2.6,'mitzy',"Ma's gonna be wicked happy."],['tux','Does Matt know we\'re out?',2.4,'mitzy','What he doesn\'t know...']],
  spidey:[['spidey','Race you!',1.8,'mitzy',"You're on, kid."],['spidey',"What's THAT? Can I eat it?",2.4],['spidey','I wanna see another train!',2.4],['spidey','Faster! FASTER!',2.0]],
  floofy:[['floofy','Are we there yet?',2.2,'mitzy','Nope.'],['floofy','My paws are cold.',2.2],['floofy','Carry me.',1.8,'mitzy','Not a chance, Floofy.'],['floofy','I could go for a fry.',2.2]] };
var REACT={ tossed:{tux:'Mitzy! Are you okay?!',spidey:'Do it again!',floofy:'That looked cold.',goose:'HONK HONK!'},
  rolled:{spidey:'Wheee! My turn next!',tux:"That can't be safe.",floofy:"I'll wait here."},
  petted:{floofy:'Pet ME instead.',tux:"Don't let them grab me!",spidey:'Run, Mitzy!'},
  ride:{floofy:'Finally. A ride.',spidey:'I wanna drive!',tux:'Everybody hold on.',goose:'HONK!'},
  watch:{spidey:'TRAIN!! Did you see it?!',tux:'Stay back from the edge.',floofy:'So loud.'},
  box:{tux:'Really? A box? Now?',floofy:'Is there room for two?',spidey:'My turn in the box!'},
  sun:{floofy:'Ooh, sun. Wake me later.',tux:'Five minutes, Mitzy.'},
  squall:{floofy:'My fur is getting wet!',tux:'Stay close, everybody.',spidey:'Snow! Catch it!'},
  arrive:{tux:'Good walk, Mitzy.',spidey:'Again! Again!',floofy:'Are we there yet?'} };
var HELLO={ goose:[['goose','HONK.',1.6],['mitzy',"He says he's comin' with us. Fine.",2.6]],
  tux:[['tux','Mitzy? What are you doing in the library?',2.6],['mitzy',"Walkin' home to Ma. Come on, Tux.",2.6]],
  spidey:[['spidey',"Shh! I'm waiting for a TRAIN.",2.4],['mitzy',"Come on, Spidey. Moah trains up ahead.",2.8]],
  floofy:[['floofy',"Mmf. I'm not sharing my fries.",2.4],['mitzy',"Nobody asked, Floofy. Let's go.",2.4],['floofy','...Carry me?',1.8]] };
var BYE={ goose:[['goose','HONK HONK.',1.6],['mitzy',"He's gotta get back to the pond. Bye, guy!",2.8]], library:[['goose','HONK?',1.4],['mitzy',"No geese in the library, guy. Go on home to the pond.",3.0],['goose','HONK.',1.4]] };
/* where each one sits on a ride, after Mitzy's own spot: [left, up, forward] on the vehicle */
var SPOTS={ sled:[[0,0.2,0.12],[0,0.2,-0.6],[0,0.2,-1.3]], pickup:[[0.62,0.86,-1.5],[-0.62,0.86,-1.5],[-0.62,0.86,-0.65]], bus:[[0.66,2.96,-3.9],[-0.66,2.96,-3.9],[0,2.96,-3.0]] };

/* who is with her at the start of a leg: everyone she would have met by now, plus whoever the save says joined on this leg */
function partyAt(which,saved){ var out=[];
  ORDER.forEach(function(w){ if(U.tripOf(CAST[w].id)<which) out.push(w); });
  (saved||[]).forEach(function(w){ if(CAST[w]&&out.indexOf(w)<0) out.push(w); });
  if(which>1) out=out.filter(function(w){ return w!=='goose'; });   // the goose never goes in the library, nor on past it
  if(out.indexOf('tux')>=0) out=out.filter(function(w){ return w!=='goose'; });
  return out.slice(0,MAXF); }

Dash.prototype.setupFriends=function(save){ var self=this, path=this.path, C=this.cat, ob=this.leg.ob||{};
  this.friends=[]; this.talk=[]; this.lastTalk=-20; this.idleAt=this.t+24+hash(this.which*3.7)*10; this.trail=[]; this.fstate=this.state; this.fstateT=0; this.reacted={}; this.squalled=false; this.flipSeen=this.flips||0;
  var party=partyAt(this.which,save&&save.friends);
  // the trail she leaves, seeded behind her along the road so whoever is with her lines up behind
  for(var k=40;k>=1;k--){ var xz=path.xz(C.s-k*0.25,C.d); this.trail.push([xz[0],xz[1]]); }
  party.forEach(function(w,i){ var tp=self.trailAt(GAP*(i+1)), f=self.makeFriend(w,tp[0],tp[1],C.yaw); f.phase='follow'; f.nap=self.state==='nap'; if(f.cat){ f.cat.napW=f.nap?1:0; f.cat.napT=f.cat.napW; f.cat.sitW=1; } self.friends.push(f); });
  (ob.friends||[]).forEach(function(e){ if(party.indexOf(e.who)>=0) return; var es=path.sAt(e.m), sg=e.side==='R'?-1:1, d=sg*(HALF-0.75), xz=path.xz(es,d), a=path.at(es);
    var face=e.face==='out'?Math.atan2(sg*a.tz,-sg*a.tx):e.face==='road'?Math.atan2(-sg*a.tz,sg*a.tx):Math.atan2(-a.tx,-a.tz)+0.6*sg;
    var f=self.makeFriend(e.who,xz[0],xz[1],face); f.phase='wait'; f.home={s:es,d:d,face:face}; f.what=e.what||''; if(f.cat&&e.what==='nap'){ f.cat.napW=1; f.cat.napT=1; } if(e.what==='fry') f.fry=1; self.friends.push(f); });
  this.friends.forEach(function(f){ self.placeFriend(f); }); };
Dash.prototype.makeFriend=function(who,x,z,yaw){ var K=CAST[who], f={who:who,kind:K.kind,coat:K.coat||'',fluff:K.fluff||1,pink:K.pink||0,phase:'wait',t:0,x:x,z:z,yaw:yaw,y:0,walk:0,flap:0,s:0,d:0,fry:0,v:0,ride:null,lag:hash(ORDER.indexOf(who)*5.3)};
  if(K.kind==='cat'){ var c=new Mitzy(this.rig,{name:who,x:x,z:z,yaw:yaw,sit:true,s:0,d:0}); c.radius=0.28; f.cat=c; }
  var loc=this.path.locate(x,z); f.s=loc.s; f.d=loc.d; if(f.cat){ f.cat.s=loc.s; f.cat.d=loc.d; } return f; };
/* the party, in the order they walk behind her */
Dash.prototype.party=function(){ return this.friends.filter(function(f){ return f.phase!=='wait'&&f.phase!=='leave'; }); };
Dash.prototype.partyList=function(){ return this.party().map(function(f){ return f.who; }); };
/* the point d along her trail behind her: [x,z] */
Dash.prototype.trailAt=function(dist){ var T=this.trail, C=this.cat, px=C.pos[0], pz=C.pos[2], left=dist;
  for(var i=T.length-1;i>=0;i--){ var q=T[i], l=Math.hypot(q[0]-px,q[1]-pz); if(l>=left){ var u=left/l; return [px+(q[0]-px)*u,pz+(q[1]-pz)*u]; } left-=l; px=q[0]; pz=q[1]; }
  return [px,pz]; };
/* a conversation: lines of [who, text, seconds], said one after another. A new one waits for the last to finish unless it matters more. */
Dash.prototype.chat=function(lines,now){ if(this.talk.length&&!now) return false; if(now) this.talk=[]; var at=this.t+0.2, self=this;
  lines.forEach(function(l){ if(l[0]!=='mitzy'&&!self.friendBy(l[0])) return; self.talk.push({who:l[0],text:l[1],T:l[2]||2.4,at:at,keep:!!now}); at+=(l[2]||2.4)*0.85; }); this.lastTalk=at; return true; };
Dash.prototype.friendBy=function(who){ for(var i=0;i<this.friends.length;i++) if(this.friends[i].who===who) return this.friends[i]; return null; };
/* a friend's line about what just happened to her: the first of them who has something to say */
Dash.prototype.react=function(key,delay){ var R=REACT[key], self=this, pool=this.party().filter(function(f){ return R[f.who]&&f.phase==='follow'; }); if(!pool.length) return;
  if(this.talk.some(function(l){ return l.keep; })) return; // a hello or goodbye is still being said: let it finish
  var f=pool[Math.floor(hash(this.t*3.1+key.length)*pool.length)]; this.talk=this.talk.filter(function(l){ return l.who==='mitzy'; }); this.talk.push({who:f.who,text:R[f.who],T:2.4,at:this.t+(delay||1.2)}); this.lastTalk=this.t+(delay||1.2)+2.4; };

/* each step, after she has moved */
Dash.prototype.friendsStep=function(dt){ var C=this.cat, path=this.path, self=this, st=this.state, V=this.car;
  // what has been said comes out on time
  this.talk=this.talk.filter(function(l){ if(self.t>=l.at){ self.say(l.text,l.who,l.T); return false; } return true; });
  // her trail: where she has walked, on the ground
  var T=this.trail, last=T[T.length-1]; if(!C.air&&!C.leap&&!C.free&&st!=='ride'&&Math.hypot(C.pos[0]-last[0],C.pos[2]-last[1])>0.25){ T.push([C.pos[0],C.pos[2]]); if(T.length>90) T.shift(); }
  // what just happened to her, for the friends to talk about
  if(st!==this.fstate){ var was=this.fstate; this.fstate=st; this.fstateT=0;
    if(st==='tossed') this.react('tossed',1.5); else if(st==='rolled') this.react('rolled',1.3); else if(st==='petted') this.react('petted',1.0); else if(st==='watch') this.react('watch',0.8);
    else if(st==='box'&&!this.reacted.box){ this.reacted.box=1; this.react('box',1.6); } else if(st==='sun'&&!this.reacted.sun){ this.reacted.sun=1; this.react('sun',1.8); } else if(st==='arrive'){ var gz=this.friendBy('goose'); if(this.leg.id===2&&gz&&gz.phase!=='wait'&&gz.phase!=='leave'){ gz.phase='leave'; gz.t=0; gz.away=gz.d>0?1:-1; this.chat(BYE.library,true); } else this.react('arrive',2.2); } }   // at the library's steps the goose goes home
  this.fstateT+=dt;
  if(V&&V.on&&!V.told2){ V.told2=true; this.react('ride',2.8); }
  if(!this.squalled&&this.sky&&this.sky.snow>0.75&&st==='play'){ this.squalled=true; this.react('squall',0.6); }
  // quiet moments
  if(st==='play'&&this.t>this.idleAt&&!this.talk.length&&this.t-this.lastTalk>8&&!this.chasing){ var P=this.party().filter(function(f){ return f.phase==='follow'; });
    if(P.length){ var f=P[Math.floor(hash(this.t*1.7)*P.length)], pool=IDLE[f.who], n=f.said||0, L=pool[(n+Math.floor(f.lag*pool.length))%pool.length]; f.said=n+1; var lines=[[L[0],L[1],L[2]]]; if(L[3]) lines.push([L[3],L[4],2.4]); this.chat(lines); }
    this.idleAt=this.t+26+hash(this.t)*14; }
  // Spidey copies a backflip
  if(this.flips>this.flipSeen){ this.flipSeen=this.flips; var sp=this.friendBy('spidey'); if(sp&&sp.phase==='follow'&&sp.cat&&!sp.cat.air&&!sp.cat.leap) sp.copyAt=this.t+0.35; }
  // each friend
  var P2=this.party(); this.friends.forEach(function(f){ f.far=f.phase==='wait'&&Math.abs(f.s-C.s)>45; if(!f.far) self.stepFriend(f,dt,P2.indexOf(f)); });
  var gone=this.friends.filter(function(f){ return f.gone; }).map(function(f){ return f.who; }); if(gone.length){ this.friends=this.friends.filter(function(f){ return !f.gone; }); this.bubbles=this.bubbles.filter(function(b){ return gone.indexOf(b.who)<0; }); }
  this.separate(dt);
  this.friends.forEach(function(f){ if(!f.far) self.placeFriend(f); }); };

/* one friend, one step */
Dash.prototype.stepFriend=function(f,dt,i){ var C=this.cat, path=this.path, st=this.state, c=f.cat, w={to:null,sit:true,look:null}, self=this, V=this.car; f.t+=dt;
  var head=C.headP||C.pos, dC=Math.hypot(C.pos[0]-f.x,C.pos[2]-f.z);
  if(f.fry>0&&f.phase!=='wait'){ f.fryT=(f.fryT||0)+dt; if(f.fryT>2.6) f.fry=Math.max(0,f.fry-dt*2); }
  if(f.phase==='wait'){ var H=f.home;
    w={to:null,sit:true,face:H.face,look:null};
    if(f.what==='train'&&this.train&&this.train.on){ var ta=this.trainAt, tp=[ta.x+ta.tz*this.train.pos,FLOOR-1.6,ta.z-ta.tx*this.train.pos]; w.look=tp; }
    else if(dC<7) w.look=[head[0],head[1],head[2]];
    var room=this.party().length<MAXF||(f.who==='tux'&&this.friendBy('goose')&&this.friendBy('goose').phase!=='wait');
    if(dC<6&&room&&!C.air&&!C.leap&&(st==='play'||st==='arrive'||st==='watch'||st==='pose')) this.join(f); }
  else if(f.phase==='hello'){ if(c){ c.napT=0; } w={to:null,sit:true,face:Math.atan2(C.pos[0]-f.x,C.pos[2]-f.z),look:[head[0],head[1],head[2]]};
    if(f.t>(f.who==='tux'?2.2:1.3)) f.phase='follow'; }
  else if(f.phase==='leave'){ f.flap=1; if(f.kind==='goose'){ var up=Math.min(1,f.t/3); ease(f,'y',f.t>0.5?9:0.4,1.2,dt); var a=path.at(f.s), gx=a.tz*f.away*2.6+a.tx*1.6, gz=-a.tx*f.away*2.6+a.tz*1.6, gk=Math.min(1,f.t); f.x+=gx*dt*gk; f.z+=gz*dt*gk; f.yaw+=wrapA(Math.atan2(gx,gz)-f.yaw)*Math.min(1,dt*4); if(f.t>5) f.gone=true; } }
  else if(f.phase==='follow'||f.phase==='ride'){ w=this.followWant(f,i,dt); }
  if(f.kind==='cat'){
    if(f.copyAt&&this.t>f.copyAt&&!c.air&&!c.leap){ f.copyAt=0; if(c.jump(6.4,0)) c.flip={t:0,T:2*6.4/Cat.GRAV}; }
    if(f.ride&&f.ride.on&&V){ var sp=this.friendSpot(V,i); c.pos=sp; c.ground=sp[1]; c.air=false; c.v=0; c.vy=0; c.leap=null; }
    w=w||{to:null,sit:true,look:null};
    var nap=(f.phase==='follow'&&(st==='nap'||(st==='sun'&&this.box.phase==='in'&&f.who==='floofy')))||(f.phase==='wait'&&f.what==='nap'); if(st!=='nap'&&f.nap){ if(f.wakeAt==null) f.wakeAt=this.t+0.4+Math.max(0,i)*0.35; if(this.t>=f.wakeAt) f.nap=false; else nap=true; } if(nap) w={to:null,sit:true,look:null};
    if(f.phase!=='wait'||f.what!=='nap') c.napT=nap?1:0; else c.napT=1; ease(c,'napW',c.napT,c.napT?2.4:4.5,dt); c.napW=clamp(c.napW,0,1);
    if(c.napW>0.02){ w.to=null; w.sit=true; }
    if(f.ride&&f.ride.on){ c.step(dt,w,null); c.pos=this.friendSpot(V,i); }
    else { var vs=0, here=path.at(c.s); if(!c.air&&!c.leap&&c.napW<0.02){ vs=c.v*(Math.sin(c.yaw)*here.tx+Math.cos(c.yaw)*here.tz); this.ridges.forEach(function(rs){ var e=(rs-c.s)*(vs>0?1:-1); if(Math.abs(vs)>0.55&&e>0&&e<1.0+0.12*Math.abs(vs)) c.jump(4.3,3.2); }); }   // fast enough that her whole body clears the ridge
      c.step(dt,w,this.world); var stuck=w.to&&!c.air&&c.v>0.6&&c.vg<0.5*c.v&&this.ridges.some(function(rs){ return Math.abs(rs-c.s)<1.1; }); c.stuck=stuck?(c.stuck||0)+dt:0; if(c.stuck>0.3){ c.stuck=0; c.jump(4.3,3.2); } }
    if(c.flip){ c.flip.t+=dt; if(!c.air&&c.flip.t>0.1) c.flip=null; }
    if(f.aim!=null){ if(c.leap){ c.yaw+=wrapA(f.aim-c.yaw)*Math.min(1,dt*12); c.yawRate=0; } else f.aim=null; }
    f.x=c.pos[0]; f.z=c.pos[2]; f.yaw=c.yaw; var off=f.ride||Math.abs(c.s-C.s)>20, loc=path.locate(c.pos[0],c.pos[2],off?C.s:c.s,off?30:8); c.s=loc.s; c.d=loc.d; f.s=c.s; f.d=c.d; }
  else this.stepGoose(f,w,dt,i); };
/* what a following friend wants: her footsteps, a seat on the ride, or to sit and watch her */
Dash.prototype.followWant=function(f,i,dt){ var C=this.cat, st=this.state, path=this.path, V=this.car, c=f.cat, head=C.headP||C.pos, look=[head[0],head[1],head[2]];
  // the ride: everyone gets on behind her, and off when she does
  var aboard=V&&(V.phase==='board'||V.phase==='ride');
  if(aboard&&!f.ride&&V.phase==='board') f.ride={go:this.t+0.15*(i+1),on:false};
  if(f.ride&&!f.ride.off&&!aboard){ f.ride.off=true; f.offAt=this.t+0.2+0.18*i; }
  if(f.ride&&f.kind==='goose'){ var G=f.ride; if(!G.off&&!G.on&&!G.fly&&this.t>=G.go) G.fly={t:0,T:0.7,from:[f.x,f.y,f.z]}; return null; }
  if(f.ride){ var R=f.ride;
    if(!R.off){ var sp=this.friendSpot(V,i);
      if(R.on) return {to:null,sit:true,face:this.rideFace(V),look:this.cam.eye};
      if(R.leapt&&!c.leap){ R.on=true; return {to:null,sit:true,face:this.rideFace(V),look:this.cam.eye}; }
      if(c.leap){ c.leap.to=sp; return {to:null,sit:false,look:null}; }
      if(this.t>=R.go){ var tg=this.tailgate(V), near=Math.hypot(tg[0]-f.x,tg[2]-f.z);
        if(near<5.5||this.t>R.go+5){ var y=c.yaw; c.air=false; if(c.leapTo(sp,Math.min(0.9,0.45+near*0.06),0)){ f.aim=c.yaw; c.yaw=y; c.yawRate=0; c.free=true; R.leapt=true; } return {to:null,sit:false,look:null}; }
        return {to:[tg[0],tg[2]],speed:this.runF(),sit:false,look:null}; }
      return {to:null,sit:false,look:look}; }
    if(!R.jumped){ if(c.leap) return {to:null,sit:false,look:null}; if(this.t<f.offAt&&R.on) return {to:null,sit:true,face:V?this.rideFace(V):undefined,look:look};
      if(!R.on&&!R.leapt){ f.ride=null; c.free=false; }
      else { R.jumped=true; R.on=false; var lz=C.leap?C.leap.to:C.pos, ll=path.locate(lz[0],lz[2],C.s), to=path.xz(ll.s-GAP*(i+1)*0.8,clamp(ll.d+(i%2?0.6:-0.6),-LIM,LIM)); c.air=false; c.leap=null; var y2=c.yaw; if(c.leapTo([to[0],FLOOR,to[1]],0.55,0)){ f.aim=c.yaw; c.yaw=y2; c.yawRate=0; } return {to:null,sit:false,look:null}; } }
    else if(c.leap) return {to:null,sit:false,look:null};
    else { c.free=false; f.ride=null; this.resetTrail(); } }
  // trouble: sit and watch her
  if(st==='tossed'||st==='rolled'||st==='petted'||st==='dizzy'||st==='watch'||st==='box'||(st==='sun'&&this.box.phase!=='go')||st==='ride') return {to:null,sit:true,look:look};
  // the end of the leg: sit beside her
  if(st==='arrive'&&this.sat){ var sides=[1.05,-1.05,2.1,-2.1,3.1], dd=[], k; for(k=0;k<sides.length&&dd.length<3;k++){ var e=C.d+sides[k]; if(Math.abs(e)<LIM-0.1) dd.push(e); }
    var spot=path.xz(C.s-0.25-0.35*i,dd[i]||C.d), dist=Math.hypot(spot[0]-f.x,spot[1]-f.z); if(dist>0.35) return {to:spot,speed:1.6,sit:false,look:look}; return {to:null,sit:true,face:Math.atan2(-this.hx,-this.hz),look:this.cam.eye}; }
  // her footsteps
  var k=Math.min(i,2), tp=this.trailAt([1.0,1.1,2.05][k]+(f.lag-0.5)*0.2), tl=path.locate(tp[0],tp[1],f.s,12), side=[0.55,-0.55,0.0][k];   // a little gang: two just behind her shoulders, one behind them
  tp=path.xz(tl.s,clamp(tl.d+side,-LIM+0.15,LIM-0.15)); var dist=Math.hypot(tp[0]-f.x,tp[1]-f.z), still=C.v<0.3&&!C.air;
  if(dist>0.35||(!still&&dist>0.2)) return {to:tp,speed:lerp(1.2,this.runF(),sstep(0.3,3.0,dist)),sit:false,look:this.idle>2&&still?this.cam.eye:look,through:dist>1.2};
  return {to:null,sit:still&&this.idle>0.6,look:this.idle>2.5?this.cam.eye:look}; };
/* the goose walks (waddles) where a cat would, flies onto rides and off them */
Dash.prototype.stepGoose=function(f,w,dt,i){ var path=this.path, V=this.car, self=this;
  if(f.phase==='leave'||f.phase==='wait'||f.phase==='hello'){ if(w&&w.face!==undefined) f.yaw+=wrapA(w.face-f.yaw)*Math.min(1,dt*4); if(f.phase!=='leave'){ f.flap=Math.max(0,f.flap-dt*2); ease(f,'y',0,4,dt); } f.v=0; return; }
  var R=f.ride; if(R){ var lr=path.locate(f.x,f.z,this.cat.s,30); f.s=lr.s; f.d=lr.d; }
  if(R&&R.off){ if(!R.fall){ var lz=this.cat.leap?this.cat.leap.to:this.cat.pos, ll=path.locate(lz[0],lz[2],this.cat.s), to=path.xz(ll.s-GAP*(i+1)*0.8,clamp(ll.d+0.6,-LIM,LIM)); R.fall={t:0,T:0.8,from:[f.x,f.y,f.z],to:to}; }
    var Fa=R.fall; Fa.t+=dt; var ua=Math.min(1,Fa.t/Fa.T); f.x=lerp(Fa.from[0],Fa.to[0],ua); f.z=lerp(Fa.from[2],Fa.to[1],ua); f.y=lerp(Fa.from[1],0,ua)+Math.sin(PI*ua)*0.5; f.flap=1; if(ua>=1){ f.ride=null; f.y=0; } return; }
  if(R&&R.fly&&V){ var F=R.fly; F.t+=dt; var u=Math.min(1,F.t/F.T), sp=this.friendSpot(V,i); f.x=lerp(F.from[0],sp[0],u); f.z=lerp(F.from[2],sp[2],u); f.y=lerp(F.from[1],sp[1]-FLOOR,u)+Math.sin(PI*u)*1.2; f.flap=1; if(u>=1){ R.fly=null; R.on=true; } return; }
  if(R&&R.on&&V){ var sp2=this.friendSpot(V,i); f.x=sp2[0]; f.z=sp2[2]; f.y=sp2[1]-FLOOR; f.flap=Math.max(0,f.flap-dt*3); f.yaw+=wrapA(this.rideFace(V)-f.yaw)*Math.min(1,dt*4); return; }
  // walking: like a cat's want, turned into a waddle
  var want=w&&w.to, sp3=want?w.speed:0; if(want){ var dx=want[0]-f.x, dz=want[1]-f.z, l=Math.hypot(dx,dz); if(l>0.05){ var yw=Math.atan2(dx,dz); f.yaw+=wrapA(yw-f.yaw)*Math.min(1,dt*6); sp3=Math.min(sp3*Math.min(1,l/0.55+0.12),5.8); } else sp3=0; }
  else if(w&&w.face!==undefined) f.yaw+=wrapA(w.face-f.yaw)*Math.min(1,dt*3);
  ease(f,'v',sp3,5,dt); f.v=Math.max(0,f.v); var nx=f.x+Math.sin(f.yaw)*f.v*dt, nz=f.z+Math.cos(f.yaw)*f.v*dt, cc=this.world.collide(nx,nz,0.3,0.3,{name:'goose',yaw:f.yaw,s:f.s,v:f.v,dt:dt,free:false,pos:[f.x,FLOOR,f.z]});
  f.x=cc[0]; f.z=cc[1]; var loc=path.locate(f.x,f.z,f.s); f.s=loc.s; f.d=loc.d; f.walk+=f.v*dt*0.9;
  var rb=0; this.ridges.forEach(function(rs){ rb=Math.max(rb,0.24*Math.max(0,1-Math.abs(rs-f.s)/0.6)); }); ease(f,'y',rb+(f.v>4.2?0.35:0),8,dt); f.flap=f.v>4.2?1:Math.max(0,f.flap-dt*3); };
/* meeting her */
Dash.prototype.join=function(f){ var self=this; f.phase='hello'; f.t=0; f.nap=false;
  var g=this.friendBy('goose'); if(f.who==='tux'&&g&&g!==f&&g.phase!=='wait'){ g.phase='leave'; g.t=0; g.away=g.d>0?1:-1; this.chat(BYE.goose,true); var at=this.t+4.6; HELLO.tux.forEach(function(l){ self.talk.push({who:l[0],text:l[1],T:l[2],at:at,keep:true}); at+=l[2]*0.85; }); this.lastTalk=at; }
  else this.chat(HELLO[f.who],true);
  // she is the newest, so she walks at the back of the line
  this.friends=this.friends.filter(function(o){ return o!==f; }); var P=this.friends.filter(function(o){ return o.phase!=='wait'; }), W=this.friends.filter(function(o){ return o.phase==='wait'; }); this.friends=P.concat([f]).concat(W); };
/* a seat on the vehicle for the i-th friend */
Dash.prototype.runF=function(){ return Math.max(RUNF,(this.cap||0)+1.0); };   // a friend can always outrun her, so nobody is left behind when she sprints
Dash.prototype.friendSpot=function(V,i){ var q=(SPOTS[V.kind]||SPOTS.pickup)[Math.min(i,2)]; return this.carPt(V,q[0],q[1],q[2]); };
/* are they all aboard? the vehicle waits for them before it pulls away */
Dash.prototype.friendsReady=function(V){ var ok=true; this.party().forEach(function(f){ if(f.phase==='follow'&&f.ride&&!f.ride.on&&!f.ride.off) ok=false; }); return ok; };
/* after a ride: her trail starts again where she landed */
Dash.prototype.resetTrail=function(){ var C=this.cat, path=this.path, at=C.leap?C.leap.to:C.pos, ll=path.locate(at[0],at[2],C.s); this.trail=[]; for(var k=40;k>=1;k--){ var xz=path.xz(ll.s-k*0.25,ll.d); this.trail.push([xz[0],xz[1]]); } this.trail.push([at[0],at[2]]); };
/* nobody walks through anybody: each friend is eased out of Mitzy and out of the friends ahead of them in the line */
function segDist(a0,a1,b0,b1){ function cl(p,a,b){ var dx=b[0]-a[0], dz=b[1]-a[1], l2=dx*dx+dz*dz, u=l2>1e-9?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l2,0,1):0; return [a[0]+dx*u,a[1]+dz*u]; }
  var best=[1e9,null,null]; [[a0,cl(a0,b0,b1)],[a1,cl(a1,b0,b1)],[cl(b0,a0,a1),b0],[cl(b1,a0,a1),b1]].forEach(function(pq){ var d=Math.hypot(pq[0][0]-pq[1][0],pq[0][1]-pq[1][1]); if(d<best[0]) best=[d,pq[0],pq[1]]; }); return best; }
function body(x,z,yaw,kind){ var s=Math.sin(yaw), c=Math.cos(yaw); if(kind==='goose') return [[x-s*0.15,z-c*0.15],[x+s*0.2,z+c*0.2],0.2]; return [[x-s*0.38,z-c*0.38],[x+s*0.5,z+c*0.5],0.17]; }
Dash.prototype.separate=function(dt){ var C=this.cat, self=this, list=this.friends, mine=body(C.pos[0],C.pos[2],C.yaw,'cat');
  if(this.state==='ride'||C.free) mine=null;
  list.forEach(function(f,i){ if(f.phase==='wait'||f.far||f.phase==='leave'||(f.ride&&(f.ride.on||f.ride.fly||f.ride.fall))||(f.cat&&(f.cat.leap||f.cat.free))) return; var me=body(f.x,f.z,f.yaw,f.kind), px=0, pz=0;
    var others=list.slice(0,i).filter(function(o){ return o.phase!=='leave'&&!(o.ride&&o.ride.on); }).map(function(o){ return body(o.x,o.z,o.yaw,o.kind); }); if(mine) others.push(mine);
    others.forEach(function(b){ var r=segDist(me[0],me[1],b[0],b[1]), need=me[2]+b[2]+0.06; if(r[0]<need){ var dx=r[1][0]-r[2][0], dz=r[1][1]-r[2][1], l=Math.hypot(dx,dz); if(l<1e-4){ dx=Math.cos(f.yaw); dz=-Math.sin(f.yaw); l=1; } px+=dx/l*(need-r[0]); pz+=dz/l*(need-r[0]); } });
    var m=Math.hypot(px,pz), mx=3.0*dt; if(m>mx){ px*=mx/m; pz*=mx/m; } if(m<1e-6) return;
    var loc=self.path.locate(f.x+px,f.z+pz,f.s); if(Math.abs(loc.d)>LIM){ var a=self.path.at(loc.s), e=clamp(loc.d,-LIM,LIM)-loc.d; px+=a.tz*e; pz-=a.tx*e; }
    f.x+=px; f.z+=pz; if(f.cat){ f.cat.pos[0]+=px; f.cat.pos[2]+=pz; } }); };
/* the friends' bodies, for drawing. Mitzy's own place() comes after this, so the motion check still measures her. */
Dash.prototype.placeFriend=function(f){ if(f.cat){ f.cat.place(); f.lid=Math.max(f.cat.lid,sstep(0.25,0.8,f.cat.napW)); } };
/* someone waiting for her is in the way, like anything else */
Dash.prototype.friendsSolids=function(S){ this.friends.forEach(function(f){ if(f.phase==='wait') S.push({x:f.x,z:f.z,r:f.kind==='goose'?0.3:0.34,top:0.7,who:f.who}); }); };
/* where a friend's bubble goes */
var bubbleAt0=Dash.prototype.bubbleAt;
Dash.prototype.bubbleAt=function(b){ var f=b.who!=='mitzy'&&b.who!=='kids'?this.friendBy(b.who):null; if(!f) return bubbleAt0.call(this,b);
  if(f.cat){ var h=f.cat.headP||f.cat.pos; return [h[0],h[1]+0.55,h[2]]; } return [f.x,FLOOR+f.y+1.45,f.z]; };
Dash.CAST=CAST; Dash.partyAt=partyAt;
}
if(CJS) module.exports=install; else root.DashFriends=install;
})(this);
