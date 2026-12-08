/* Mitzy's Dash Home: keeps the game on the iPad, so the next visit starts at once (and works with no signal).
   - The page itself always comes fresh from the internet when there is a connection, so a new version shows up straight away;
     with no connection the last copy is used.
   - Everything with a version in its address (?v=...) never changes once made, so the copy kept here is used as it is,
     and older versions of the same file are cleared out.
   - Nothing else is touched. Open the page with ?nosw to skip this. */
var CACHE='mitzy-classic-1';
self.addEventListener('install',function(){ self.skipWaiting(); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k.indexOf('mitzy-classic-')===0&&k!==CACHE; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); })); });
function keep(req,res){ var u=new URL(req.url); return caches.open(CACHE).then(function(c){
  return c.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ var ku=new URL(k.url); return ku.pathname===u.pathname&&ku.search!==u.search&&/[?&]v=/.test(u.search); }).map(function(k){ return c.delete(k); })); })
    .then(function(){ return c.put(req,res); }); }).catch(function(){}); }
self.addEventListener('fetch',function(e){ var r=e.request; if(r.method!=='GET') return; var u=new URL(r.url); if(u.origin!==self.location.origin) return;
  if(r.mode==='navigate'){ e.respondWith(fetch(r).then(function(res){ if(res.ok) keep(new Request(u.origin+u.pathname),res.clone()); return res; }).catch(function(){ return caches.match(u.origin+u.pathname).then(function(hit){ return hit||Response.error(); }); })); return; }
  if(/[?&]v=/.test(u.search)) e.respondWith(caches.match(r).then(function(hit){ return hit||fetch(r).then(function(res){ if(res.ok&&res.type==='basic') keep(r,res.clone()); return res; }); })); });
