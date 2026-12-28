// Offline shell for the Kitchen app. Bump V when files change.
const V = 'kitchen-v6';
const CORE = ['./', 'index.html', 'config.js', 'supabase.js', 'us.jpg', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const put = (req, res) => { const c = res.clone(); caches.open(V).then(x => x.put(req, c)); return res; };
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    // Page and config: network first so updates show up, cache when offline.
    if (req.mode === 'navigate' || u.pathname.endsWith('.html') || u.pathname.endsWith('config.js') || u.pathname.endsWith('/')) {
      e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => put(req, r)).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
      return;
    }
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => put(req, res))));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => put(req, res))));
  }
  // Everything else (Supabase data, photos, AI) always goes to the network.
});
