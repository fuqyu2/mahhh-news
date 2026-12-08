/* The preview at /dash-next/ became the walk at /dash/. A phone that still runs the preview's worker picks this one up,
   which clears the preview's cache, steps aside and sends the page on to /dash/. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mitzy-dash-next-')).map((k) => caches.delete(k))))
  .then(() => self.registration.unregister()).then(() => self.clients.matchAll({ type: 'window' })).then((cs) => cs.forEach((c) => c.navigate(new URL('../dash/', self.registration.scope).href)))));
