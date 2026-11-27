/* Ménagère Pro HQ · service worker.
   - Coquille de l'application en cache : le pilotage s'ouvre même sans réseau (données de la dernière session
     + simulation ; les décisions attendent dans la file locale).
   - Fichiers de l'application : réseau d'abord (les mises à jour arrivent tout de suite), cache en secours.
   - Images : cache d'abord.
   - /api/* (flux temps réel, décisions) : jamais mis en cache.
   Changer VERSION à chaque déploiement : l'onglet propose alors « Mettre à jour ». */
const VERSION = 'mphq-v4';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './css/pilotage.css', './js/config.js', './js/data.js', './js/source.js', './js/pwa.js', './js/app.js',
  './assets/logo.svg', './assets/icon-192.png', './assets/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'skip-waiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (/\.(png|jpe?g|svg|webp)$/i.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })));
    return;
  }
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
