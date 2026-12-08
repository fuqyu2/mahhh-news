/* The motion check. Plays the leg with a scripted finger at two frame rates and measures every joint.
   A real jump in a pose grows about fourfold when the frame rate doubles; smooth motion does not.
   It also adds up any time she was held up with the finger down. Run: node dash-src/tools/audit.cjs */
var path=require('path'), fs=require('fs'), D=path.join(__dirname,'..','rules');
var Rig=require(path.join(D,'../../fur/rig.js')), Dash=require(path.join(D,'game.js')), meta=JSON.parse(fs.readFileSync(path.join(D,'../../fur/mitzy.json'),'utf8'));
function run(fps,opt){ opt=opt||{}; var rig=new Rig(meta.rig), G=new Dash(rig,opt.save,opt.leg||0), dt=1/fps, C=G.cat, prev=null, prev2=null, worst=0, worstAt='', t=0, held=0, heldMax=0, lastS=C.s, lastT=0, boxTaps=0, states={}, maxSpeed=0, off=0, first=true, flicked=false, badCam=false, fp={}, fworst=0, fworstAt='', fbehind=0;
  while(t<opt.limit){ var s=C.s, wob=opt.wobble?2.2*Math.sin(t*0.45):0, to=G.path.xz(s+(opt.far?12:3.2),wob), inp={finger:[to[0],to[1]],down:first}; first=false;
    if(opt.tricks){ var k=Math.floor(t/4.3), was=Math.floor((t-dt)/4.3); if(k!==was){ var tr=['tap','up','left','tap','right'][k%5]; if(tr==='tap') inp.tapCat=true; else inp.flick=tr; } }
    if(opt.pause&&Math.floor(t/11)%4===3) inp.finger=null;                                                // now and then the finger lifts and she sits
    if((G.state==='box'||G.state==='sun')&&G.box.phase==='in'&&G.box.t>2.0){ inp.down=true; boxTaps++; }
    if(G.state==='arrive') inp.finger=null;
    if(opt.ride&&G.car&&G.car.phase==='wait'){ var tg=G.tailgate(G.car); inp.finger=[tg[0],tg[2]]; if(G.car.t>0.8&&!flicked&&Math.hypot(tg[0]-C.pos[0],tg[2]-C.pos[2])<3){ inp.flick='up'; flicked=true; } }   // she goes to the tailgate and flicks up
    G.step(dt,inp); G.camera(dt,0.75); t+=dt; states[G.state]=(states[G.state]||0)+dt; if(!isFinite(G.cam.eye[0]+G.cam.eye[1]+G.cam.eye[2])) badCam=true;
    var gp=rig.gp.map(function(p){ return p.slice(); });
    if(prev&&prev2) for(var i=0;i<gp.length;i++){ var a=Math.hypot(gp[i][0]-2*prev[i][0]+prev2[i][0],gp[i][1]-2*prev[i][1]+prev2[i][1],gp[i][2]-2*prev[i][2]+prev2[i][2])/(dt*dt); if(a>worst){ worst=a; worstAt=rig.names[i]+' t='+t.toFixed(2)+' s='+C.s.toFixed(1)+' '+G.state+(C.air?' air':''); } }
    prev2=prev; prev=gp;
    G.friends.forEach(function(f){ if(!f.cat||f.far||!f.cat.headM) return; var R=f.cat.rows, n=R.length/12, bp=[], RP=meta.rig.pos; for(var b=0;b<n;b++){ var o=b*12, q0=RP[b]; bp.push([R[o]*q0[0]+R[o+1]*q0[1]+R[o+2]*q0[2]+R[o+3],R[o+4]*q0[0]+R[o+5]*q0[1]+R[o+6]*q0[2]+R[o+7],R[o+8]*q0[0]+R[o+9]*q0[1]+R[o+10]*q0[2]+R[o+11]]); } var q=fp[f.who];   // the friends: the same check on every bone of theirs
      if(q&&q.p2&&q.at===t-dt) for(var b2=0;b2<n;b2++){ var a2=Math.hypot(bp[b2][0]-2*q.p[b2][0]+q.p2[b2][0],bp[b2][1]-2*q.p[b2][1]+q.p2[b2][1],bp[b2][2]-2*q.p[b2][2]+q.p2[b2][2])/(dt*dt); if(a2>fworst){ fworst=a2; fworstAt=f.who+' '+rig.names[b2]+' t='+t.toFixed(2)+' '+f.phase+' '+G.state+(f.cat.air?' air':''); } }
      fp[f.who]={p:bp,p2:q?q.p:null,at:t}; if(f.phase==='follow'&&!f.ride&&G.state==='play'&&Math.hypot(f.x-C.pos[0],f.z-C.pos[2])>16) fbehind+=dt; });
    if(prev2){ var sp=Math.hypot(gp[0][0]-prev2[0][0],gp[0][2]-prev2[0][2])/dt; maxSpeed=Math.max(maxSpeed,sp); }
    if(Math.abs(C.d)>3.45) off+=(G.state==="play"?dt:0); C.maxV=Math.max(C.maxV||0,C.v);
    if(inp.finger&&G.state==='play'){ if(C.s>lastS+0.3){ lastS=C.s; lastT=t; held=0; } else { held=t-lastT; heldMax=Math.max(heldMax,held); } } else { lastT=t; lastS=C.s; }
    if(G.state==='arrive'&&G.sat&&G.arriveT>3) break;
    if(G.atStairs){ G.stairsT=(G.stairsT||0)+dt; if(G.stairsT>0.8){ G.done=true; break; } } }   // through a stair door: on to the next room
  return {fworst:fworst,fworstAt:fworstAt,fbehind:fbehind,party:G.partyList().join('+')||'nobody',badCam:badCam,hits:G.hits,rides:G.rides||0,flips:G.flips,poses:G.poses.filter(function(p){ return p.done; }).length+'/'+G.poses.length,maxV:C.maxV||0,leg:(opt.leg||0)+1,watched:!!(G.train&&G.train.seen),pigeons:G.pigeons?G.pigeons.hops:0,fps:fps,time:t,reached:C.s,L:G.L,worst:worst,worstAt:worstAt,heldMax:heldMax,maxSpeed:maxSpeed,off:off,box:G.box.done,done:G.done,plow:G.plowSeen,states:states}; }
var out=[];
var Route=require(path.join(D,'route.js')), only=process.argv[2]?[+process.argv[2]-1]:Route.TRIP.map(function(l,i){ return i; });   // the trip: legs 1, 2, the library's three rooms (3 to 5), leg 3 (6)
only.forEach(function(leg){ var LG=Route.TRIP[leg], half=new Route.Path(LG).L*0.45, nm=LG.inside?LG.room:'leg '+LG.id;
 [[nm+' straight up the road',{limit:600,leg:leg}],[nm+' wandering side to side, lifting the finger',{limit:900,wobble:true,pause:true,leg:leg}],[nm+' coming back half way',{limit:600,leg:leg,save:{s:half,d:-1,best:half}}],[nm+' running, with flips and flicks',{limit:600,leg:leg,far:true,tricks:true,wobble:true}],[nm+' taking the ride',{limit:600,leg:leg,ride:true,far:true}],[nm+' with three friends, taking the ride',{limit:600,leg:leg,ride:true,far:true,save:{friends:['tux','spidey','floofy']}}]].forEach(function(c){
  [30,60,120].forEach(function(fps){ var r=run(fps,c[1]); r.wantRide=!!(c[1].ride&&LG.ob.ride); out.push(r); console.log(c[0]+' @'+fps+'fps: '+(r.done?'home':'NOT FINISHED')+' in '+r.time.toFixed(0)+'s, reached s='+r.reached.toFixed(1)+'/'+r.L+', worst joint '+r.worst.toFixed(0)+' ('+r.worstAt+'), longest hold-up '+r.heldMax.toFixed(2)+'s, off the road '+r.off.toFixed(2)+'s, box '+r.box+', vehicle '+r.plow+', pigeon hops '+r.pigeons+', train watched '+r.watched+', top speed '+r.maxV.toFixed(1)+', flips '+r.flips+', poses '+r.poses+', hits '+r.hits+', rides '+r.rides+', friends '+r.party+' (worst friend joint '+r.fworst.toFixed(0)+' '+r.fworstAt+', far behind '+r.fbehind.toFixed(1)+'s)'+', states '+Object.keys(r.states).filter(function(k){ return k!=='play'; }).map(function(k){ return k+' '+r.states[k].toFixed(1)+'s'; }).join(' ')); }); }); });
// Turning back. The finger stays put on the screen while the camera swings round, the way a hand would: she must keep going back, not spin.
function turnBack(fps,leg){ var rig=new Rig(meta.rig), half=new Route.Path(Route.TRIP[leg]).L*0.55, G=new Dash(rig,{v:2,leg:Route.TRIP[leg].id,s:half,d:0,best:half,box:true},leg), C=G.cat, dt=1/fps, t=0, touch=null, flips=0, lastDir=1, marks=[], prev=null, prev2=null, worst=0;
  function finger(u){ var hx=G.hx||0, hz=G.hz===undefined?1:G.hz, to=[C.pos[0]+hx*u,C.pos[2]+hz*u], y=500-u*40; if(!touch) touch={x:400,y:y}; touch.x=400; touch.y=y; return G.steer(touch,to,768); }
  var plan=[[0,-6],[14,8],[24,null],[25,-6],[38,null]]; G.step(dt,{finger:finger(-6),down:true});
  while(t<38){ var ph=0; for(var i=0;i<plan.length;i++) if(t>=plan[i][0]) ph=i; var u=plan[ph][1]; if(u===null) touch=null; var f=u===null?null:finger(u);
    G.step(dt,{finger:f,down:false}); G.camera(dt,0.75); t+=dt; if(G.dir!==lastDir){ flips++; lastDir=G.dir; }
    [14,24,38].forEach(function(m){ if(Math.abs(t-m)<dt/2+1e-9) marks.push(C.s); });
    var gp=rig.gp.map(function(p){ return p.slice(); }); if(prev&&prev2) for(var j=0;j<gp.length;j++){ var a=Math.hypot(gp[j][0]-2*prev[j][0]+prev2[j][0],gp[j][1]-2*prev[j][1]+prev2[j][1],gp[j][2]-2*prev[j][2]+prev2[j][2])/(dt*dt); if(a>worst) worst=a; } prev2=prev; prev=gp; }
  var ok=marks.length===3&&marks[0]<half-15&&marks[1]<marks[0]-10&&marks[2]>marks[1]+10&&flips===2;
  console.log('leg '+Route.TRIP[leg].id+' turning back toward the camera @'+fps+'fps: start s='+half.toFixed(1)+', after the hold s='+(marks[0]||0).toFixed(1)+', after moving the finger up s='+(marks[1]||0).toFixed(1)+', after turning home again s='+(marks[2]||0).toFixed(1)+', camera swings '+flips+', worst joint '+worst.toFixed(0)+(ok?'':'  <-- WRONG'));
  return ok; }
only.forEach(function(leg){ if(Route.TRIP[leg].inside) return; [30,60,120].forEach(function(fps){ if(!turnBack(fps,leg)) out.push({done:false}); }); });   // a room is too short to turn back in
var bad=out.filter(function(r){ return !r.done||r.heldMax>3||r.off>0||r.badCam||(r.wantRide&&!r.rides)||r.fbehind>4; }); console.log(bad.length?'FAILED: '+bad.length+' runs':'all runs finished, no hold-up over 3s, never off the road'); process.exit(bad.length?1:0);
