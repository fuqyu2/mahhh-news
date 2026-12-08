/* The map she opens to: the real way home, drawn like a page from a road atlas. Her paw prints show how far she has come,
   and Mitzy sleeps where she was left. Streets are from OpenStreetMap. */
(function(root){
var Route=root.Route;
function poly(g,P,T,close){ g.beginPath(); P.forEach(function(p,i){ var q=T(p); g[i?'lineTo':'moveTo'](q[0],q[1]); }); if(close) g.closePath(); }
function pawAt(g,x,y,a,r){ g.save(); g.translate(x,y); g.rotate(a); g.beginPath(); g.ellipse(0,r*0.25,r*0.62,r*0.5,0,0,7); g.fill(); [[-0.72,-0.35],[-0.26,-0.78],[0.26,-0.78],[0.72,-0.35]].forEach(function(t){ g.beginPath(); g.ellipse(t[0]*r,t[1]*r,r*0.24,r*0.3,0,0,7); g.fill(); }); g.restore(); }
function cat(g,x,y,r){ g.save(); g.translate(x,y); g.fillStyle='#1b1a1d'; g.beginPath(); g.arc(0,0,r,0,7); g.fill(); [[-1,1],[1,1]].forEach(function(s){ g.beginPath(); g.moveTo(s[0]*r*0.95,-r*0.25); g.lineTo(s[0]*r*0.78,-r*1.25); g.lineTo(s[0]*r*0.2,-r*0.85); g.closePath(); g.fill(); });
  g.fillStyle='#e9b93f'; g.beginPath(); g.moveTo(-r*0.5,-r*0.82); g.lineTo(-r*0.5,-r*1.5); g.lineTo(-r*0.25,-r*1.15); g.lineTo(0,-r*1.6); g.lineTo(r*0.25,-r*1.15); g.lineTo(r*0.5,-r*1.5); g.lineTo(r*0.5,-r*0.82); g.closePath(); g.fill();
  g.strokeStyle='#d9c56a'; g.lineWidth=Math.max(1.5,r*0.14); g.lineCap='round'; [-1,1].forEach(function(s){ g.beginPath(); g.arc(s*r*0.42,r*0.02,r*0.22,0.15*Math.PI,0.85*Math.PI); g.stroke(); }); g.restore(); }
/* progress: {leg: the leg she is on (0 is the first), frac: how much of it her prints cover, at: where she is on it now (0..1), done} */
function draw(cv,progress){ var dpr=Math.min(window.devicePixelRatio||1,2), W=cv.clientWidth, H=cv.clientHeight; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); var g=cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#f5f0e4'; g.fillRect(0,0,W,H);
  var x0=-1100, x1=2300, y0=-420, y1=7900, pad=14, sc=Math.min((W-2*pad)/(x1-x0),(H-2*pad)/(y1-y0)), ox=(W-(x1-x0)*sc)/2, oy=(H-(y1-y0)*sc)/2, T=function(p){ return [ox+(p[0]-x0)*sc,H-oy-(p[1]-y0)*sc]; }, u=Math.max(0.8,Math.min(1.5,H/760));
  g.lineJoin='round'; g.lineCap='round';
  poly(g,Route.POND,T,true); g.fillStyle='#bcd8ea'; g.fill(); g.strokeStyle='#8db4d0'; g.lineWidth=1.5; g.stroke();
  var leg=Route.LEGS[0], line=leg.line, way=Route.WAY, last=way[way.length-1].line, end=last[last.length-1], home=[end[0]+40,end[1]+260];
  g.setLineDash([2*u,7*u]); g.strokeStyle='#a39a8b'; g.lineWidth=4*u; way.slice(1).forEach(function(w,i){ var P=w.line.slice(); if(i+2<way.length) P.push(way[i+2].line[0]); poly(g,P,T); g.stroke(); }); poly(g,[line[line.length-1],way[1].line[0]],T); g.stroke(); poly(g,[end,home],T); g.stroke(); g.setLineDash([]);
  var LG=Route.LEGS; LG.forEach(function(lg){ poly(g,lg.line,T); g.strokeStyle='#fff'; g.lineWidth=9*u; g.stroke(); }); LG.forEach(function(lg){ poly(g,lg.line,T); g.strokeStyle='#c9432e'; g.lineWidth=5*u; g.stroke(); });
  // names
  g.textBaseline='middle'; g.fillStyle='#5d564b'; g.font='600 '+Math.round(13*u)+'px Georgia, serif';
  var LBL={'Abbot St':[60,700,'R'],'Phillips St':[700,1290,'L'],'Central St':[380,1880,'R'],'North Main St':[600,2640,'L'],'Haverhill St':[640,4560,'L'],'Waverley Rd':[1300,5800,'L']};
  var done={}; way.forEach(function(w){ var lb=LBL[w.name]; if(!lb||done[w.name]) return; done[w.name]=1; var q=T([lb[0],lb[1]]); g.textAlign=lb[2]==='R'?'right':'left'; g.fillStyle=w.n<=LG.length?'#8f2c1d':'#6f685c'; g.fillText(w.name,q[0],q[1]); });
  g.fillStyle='#3f6f93'; g.textAlign='center'; g.font='italic 600 '+Math.round(13*u)+'px Georgia, serif'; var pq=T([-330,-10]); g.textAlign='right'; g.fillText('Pomps Pond',pq[0]-26*u,pq[1]-6*u);
  Route.PLACES.slice(1).forEach(function(pl){ var q=T([pl.x,pl.y]); if(pl.key){ g.fillStyle='#c9432e'; g.beginPath(); for(var k=0;k<10;k++){ var r=(k%2?4:9)*u, an=-Math.PI/2+k*Math.PI/5; g[k?'lineTo':'moveTo'](q[0]+Math.cos(an)*r,q[1]+Math.sin(an)*r); } g.closePath(); g.fill(); g.fillStyle='#8f2c1d'; g.textAlign='right'; g.font='700 '+Math.round(14*u)+'px Georgia, serif'; g.fillText(pl.name,q[0]-13*u,q[1]+1*u); return; } g.fillStyle='#fff'; g.strokeStyle='#6f685c'; g.lineWidth=2; g.beginPath(); g.arc(q[0],q[1],4.5*u,0,7); g.fill(); g.stroke(); g.fillStyle='#6f685c'; g.textAlign='left'; g.font='italic '+Math.round(12*u)+'px Georgia, serif'; g.textAlign=pl.name==="McDonald's"?'right':'left'; g.fillText(pl.name,q[0]+(pl.name==="McDonald's"?-10:10)*u,q[1]+(pl.name==="McDonald's"?0:13*u)); });
  var hq=T(home); g.fillStyle='#c9432e'; g.beginPath(); g.moveTo(hq[0]-11*u,hq[1]); g.lineTo(hq[0],hq[1]-11*u); g.lineTo(hq[0]+11*u,hq[1]); g.closePath(); g.fill(); g.fillRect(hq[0]-8*u,hq[1],16*u,11*u); g.fillStyle='#8f2c1d'; g.textAlign='left'; g.font='700 '+Math.round(15*u)+'px Georgia, serif'; g.fillText('Home',hq[0]+16*u,hq[1]+2*u);
  // how far along a leg a point is
  function along(line){ var cum=[0]; for(var i=1;i<line.length;i++) cum.push(cum[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])); var tot=cum[cum.length-1];
    return {tot:tot,at:function(f){ var m=Math.max(0,Math.min(1,f))*tot, k=1; while(k<line.length-1&&cum[k]<m) k++; var t=(m-cum[k-1])/((cum[k]-cum[k-1])||1), a=line[k-1], b=line[k]; return {p:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],a:Math.atan2(b[0]-a[0],b[1]-a[1])}; }}; }
  var cur=Math.max(0,Math.min(LG.length-1,progress.leg||0)), me=null; g.fillStyle='#2b2622';
  for(var li=0;li<=cur;li++){ var A=along(LG[li].line), fr=li<cur?1:(progress.frac||0), n=Math.floor(fr*A.tot/95); for(var i=1;i<=n;i++){ var e=A.at(i*95/A.tot), q=T(e.p), sd=(i%2?1:-1)*4.2*u; pawAt(g,q[0]+Math.cos(e.a)*sd,q[1]+Math.sin(e.a)*sd,e.a,3.1*u); } if(li===cur) me=A.at(progress.at||0); }
  g.fillStyle='#fff'; g.strokeStyle='#c9432e'; g.lineWidth=3; [LG[0].line[0]].concat(LG.map(function(lg){ return lg.line[lg.line.length-1]; })).forEach(function(pt){ var q=T(pt); g.beginPath(); g.arc(q[0],q[1],5*u,0,7); g.fill(); g.stroke(); });
  var mq=T(me.p); cat(g,mq[0]+19*u,mq[1]-2*u,10*u); if(!progress.done){ g.fillStyle='#6f685c'; g.font='italic 700 '+Math.round(12*u)+'px Georgia, serif'; g.textAlign='left'; g.fillText('z z z',mq[0]+33*u,mq[1]-14*u); } }
root.DashMap={draw:draw};
})(this);
