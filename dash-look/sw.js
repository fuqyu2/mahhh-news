// Keeps the whole piece on the device, so the second visit opens almost at once, even on a poor connection.
//   - Files whose names carry their version (built bundles, ?v= assets) never change: serve from the cache, fetch once.
//   - The page itself (4 KB): ask the network first so a new build shows on the very next visit, but wait only 1.2 s before using the kept copy.
//   - The detail models: serve the kept copy at once, and fetch a fresh one behind it for next time.
// One cache for the walk at /dash/. Every older one this site made for the walk (mitzy-dash-1 from the first renderer,
// mitzy-dash-next-* from the preview at /dash-next/) is cleared when this one takes over, so an old game can never stick.
// The backup at /dash-classic/ keeps its own cache (mitzy-classic-*), which is left alone.
const CACHE = 'mitzy-dash-v3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mitzy-dash-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => {                                        // the page hands over what it loaded before this worker was awake
  if (!e.data || !e.data.warm) return; const now = new Set(e.data.warm), built = /-[A-Za-z0-9_-]{8}\.(js|css|wasm)$/, stamped = /[?&]v=/;
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mitzy-dash-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => caches.open(CACHE)).then((c) => Promise.all(e.data.warm.map((u) => c.match(u).then((hit) => hit || fetch(u).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => null))))
    // what an older build left behind (its code, its stamped files) is let go, so the phone keeps one copy of the walk, not one per update
    .then(() => c.keys()).then((ks) => Promise.all(ks.filter((k) => !now.has(k.url) && (built.test(new URL(k.url).pathname) || (e.data.v && stamped.test(k.url) && new URL(k.url).searchParams.get('v') !== e.data.v))).map((k) => c.delete(k))))));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url); if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const fixed = /-[A-Za-z0-9_-]{8}\.(js|css|wasm)$/.test(url.pathname) || url.searchParams.has('v');
  if (req.mode === 'navigate') {                                                  // kept under the bare path, whatever follows the question mark
    const key = url.origin + url.pathname;
    return e.respondWith(caches.open(CACHE).then((c) => {
      const net = fetch(req).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
      const late = new Promise((ok) => setTimeout(ok, 1200)).then(() => c.match(key));
      return Promise.race([net.catch(() => null), late]).then((r) => r || net.catch(() => c.match(key)));
    }));
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((hit) => {
    const fresh = () => fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; });
    if (hit && fixed) return hit;
    if (hit) { e.waitUntil(fresh().catch(() => null)); return hit; }
    return fresh();
  })));
});
