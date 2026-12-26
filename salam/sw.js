/* Mise en cache de la coquille : l'app s'ouvre même en réseau faible.
 * Ne touche jamais aux flux vidéo, aux playlists HLS ni aux requêtes externes (évite les coupures et le quota iOS). */
const CACHE = 'setane-1798256302';
const SHELL = ['./', 'index.html', 'app.css?v=3875', 'app.js?v=3875', 'hls.min.js', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'logo_setane.png','orbit/fl-sentv.webp','orbit/lg-bein.webp','orbit/lg-aljazeera.webp','orbit/lg-fifa.webp', 'installer.html', 'manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;
  if (u.pathname.startsWith('/setane/v1/') || u.pathname.startsWith('/setane/live/')) return;
  if (/\.(m3u8|ts|mp4|m4s|mpd|aac|webm)$/i.test(u.pathname)) return;
  if (/\.(html|js|css)$/.test(u.pathname) || u.pathname.endsWith('/')) {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, r.clone())).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then((h) => h || caches.match('index.html'))));
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, r.clone())).catch(() => {});
      return r;
    }).catch(() => caches.match('index.html')))
  );
});
