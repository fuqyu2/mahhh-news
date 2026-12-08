/* The motion check. Plays the leg with a scripted finger at two frame rates and measures every joint.
   A real jump in a pose grows about fourfold when the frame rate doubles; smooth motion does not.
   It also adds up any time she was held up with the finger down. Run: node dash/tools/audit.js */
var path=require('path'), fs=require('fs'), D=path.join(__dirname,'..');
var Rig=require(path.join(D,'../fur/rig.js')), Dash=require(path.join(D,'game.js')), meta=JSON.parse(fs.readFileSync(path.join(D,'../fur/mitzy.json'),'utf8'));
function run(fps,opt){ opt=opt||{}; var rig=new Rig(meta.rig), G=new Dash(rig,opt.save,opt.leg||0), dt=1/fps, C=G.cat, prev=null, prev2=null, worst=0, worstAt='', t=0, held=0, heldMax=0, lastS=C.s, lastT=0, boxTaps=0, states={}, maxSpeed=0, off=0, first=true;
  while(t<opt.limit){ var s=C.s, wob=opt.wobble?2.2*Math.sin(t*0.45):0, to=G.path.xz(s+(opt.far?12:3.2),wob), inp={finger:[to[0],to[1]],down:first}; first=false;
    if(opt.tricks){ var k=Math.floor(t/4.3), was=Math.floor((t-dt)/4.3); if(k!==was){ var tr=['tap','up','left','tap','right'][k%5]; if(tr==='tap') inp.tapCat=true; else inp.flick=tr; } }
    if(opt.pause&&Math.floor(t/11)%4===3) inp.finger=null;                                                // now and then the finger lifts and she sits
    if((G.state==='box'||G.state==='sun')&&G.box.phase==='in'&&G.box.t>2.0){ inp.down=true; boxTaps++; }
    if(G.state==='arrive') inp.finger=null;
    G.step(dt,inp); G.camera(dt,0.75); t+=dt; states[G.state]=(states[G.state]||0)+dt;
    var gp=rig.gp.map(function(p){ return p.slice(); });
    if(prev&&prev2) for(var i=0;i<gp.length;i++){ var a=Math.hypot(gp[i][0]-2*prev[i][0]+prev2[i][0],gp[i][1]-2*prev[i][1]+prev2[i][1],gp[i][2]-2*prev[i][2]+prev2[i][2])/(dt*dt); if(a>worst){ worst=a; worstAt=rig.names[i]+' t='+t.toFixed(2)+' s='+C.s.toFixed(1)+' '+G.state+(C.air?' air':''); } }
    prev2=prev; prev=gp;
    if(prev2){ var sp=Math.hypot(gp[0][0]-prev2[0][0],gp[0][2]-prev2[0][2])/dt; maxSpeed=Math.max(maxSpeed,sp); }
    if(Math.abs(C.d)>3.45) off+=dt; C.maxV=Math.max(C.maxV||0,C.v);
    if(inp.finger&&G.state==='play'){ if(C.s>lastS+0.3){ lastS=C.s; lastT=t; held=0; } else { held=t-lastT; heldMax=Math.max(heldMax,held); } } else { lastT=t; lastS=C.s; }
    if(G.state==='arrive'&&G.sat&&G.arriveT>3) break; }
  return {flips:G.flips,poses:G.poses.filter(function(p){ return p.done; }).length+'/'+G.poses.length,maxV:C.maxV||0,leg:(opt.leg||0)+1,watched:!!(G.train&&G.train.seen),pigeons:G.pigeons?G.pigeons.hops:0,fps:fps,time:t,reached:C.s,L:G.L,worst:worst,worstAt:worstAt,heldMax:heldMax,maxSpeed:maxSpeed,off:off,box:G.box.done,done:G.done,plow:G.plowSeen,states:states}; }
var out=[];
var Route=require(path.join(D,'route.js')), only=process.argv[2]?[+process.argv[2]-1]:Route.LEGS.map(function(l,i){ return i; });
only.forEach(function(leg){ var half=new Route.Path(Route.LEGS[leg]).L*0.45;
 [['leg '+(leg+1)+' straight up the road',{limit:600,leg:leg}],['leg '+(leg+1)+' wandering side to side, lifting the finger',{limit:900,wobble:true,pause:true,leg:leg}],['leg '+(leg+1)+' coming back half way',{limit:600,leg:leg,save:{s:half,d:-1,best:half}}],['leg '+(leg+1)+' running, with flips and flicks',{limit:600,leg:leg,far:true,tricks:true,wobble:true}]].forEach(function(c){
  [30,60,120].forEach(function(fps){ var r=run(fps,c[1]); out.push(r); console.log(c[0]+' @'+fps+'fps: '+(r.done?'home':'NOT FINISHED')+' in '+r.time.toFixed(0)+'s, reached s='+r.reached.toFixed(1)+'/'+r.L+', worst joint '+r.worst.toFixed(0)+' ('+r.worstAt+'), longest hold-up '+r.heldMax.toFixed(2)+'s, off the road '+r.off.toFixed(2)+'s, box '+r.box+', vehicle '+r.plow+', pigeon hops '+r.pigeons+', train watched '+r.watched+', top speed '+r.maxV.toFixed(1)+', flips '+r.flips+', poses '+r.poses); }); }); });
var bad=out.filter(function(r){ return !r.done||r.heldMax>3||r.off>0; }); console.log(bad.length?'FAILED: '+bad.length+' runs':'all runs finished, no hold-up over 3s, never off the road'); process.exit(bad.length?1:0);
