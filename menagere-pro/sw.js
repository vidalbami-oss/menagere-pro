/* Service worker : réseau d'abord, cache en secours (appli utilisable hors ligne)
   + notifications Push Web des nouvelles commandes (grossiste, boutique, préparateur, livreur).
   Push : le serveur (tools/push-server.js ou votre back-end) envoie { title, body, role, url, tag, commande }.
   La notification reste affichée jusqu'à une action (requireInteraction), vibre, et propose
   « Accepter / Voir » et « Couper ». Le son de la notification est celui du téléphone : un service worker
   ne peut pas jouer la sonnerie Web Audio ; dès que l'appli est ouverte, la sonnerie complète prend le relais. */
const CACHE = 'menagere-pro-v23';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(req).then((res) => {
      // en cache : seulement les réponses réussies de l'appli, jamais les erreurs ni les téléchargements (APK, ZIP)
      if (res.ok && res.type === 'basic' && !/\.(apk|zip|aab)(\?|$)/i.test(req.url)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});

/* ---------- Push : nouvelle commande ---------- */
const TARGET = { grossiste: '#/grossiste/orders', boutique: '#/boutique/baskets', preparateur: '#/preparateur/03-slot', livreur: '#/livreur/13-offer' };
function show(d) {
  const role = d.role || '';
  return self.registration.showNotification(d.title || 'Nouvelle commande reçue !', {
    body: d.body || 'Touchez pour voir la commande.',
    tag: d.tag || 'mp-commande',
    renotify: true,                       // re-sonne / re-vibre même si une notification du même groupe est affichée
    requireInteraction: true,             // reste à l'écran jusqu'à une action
    vibrate: [400, 180, 400, 180, 600],
    icon: 'assets/logo.svg', badge: 'assets/logo.svg',
    timestamp: d.at || Date.now(),
    data: { role, url: d.url || TARGET[role] || '#/', commande: d.commande || '', at: d.at || Date.now() },
    actions: [{ action: 'accept', title: 'Accepter / Voir' }, { action: 'cut', title: 'Couper' }],
  });
}
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // appli visible : la page sonne elle-même (bannière + sonnerie) ; sinon notification système
    const visible = wins.some((w) => w.visibilityState === 'visible');
    wins.forEach((w) => w.postMessage({ type: 'mp-push', data: d }));
    if (!visible) await show(d);
  })());
});
// la page peut aussi demander une notification système (onglet en arrière-plan, sans serveur Push)
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'mp-notify') e.waitUntil(show(e.data.data || {})); });

// adresse d'ouverture d'une notification : uniquement un écran de l'appli (même origine, « #/… »),
// jamais un site externe, quel que soit le contenu du push
function safeUrl(raw) {
  const home = new URL('./#/', self.registration.scope).href;
  try {
    const u = new URL(String(raw || '#/'), self.registration.scope);
    if (u.origin !== self.location.origin || !u.hash.startsWith('#/')) return home;
    return new URL('./' + u.hash, self.registration.scope).href;
  } catch (_) { return home; }
}
self.addEventListener('notificationclick', (e) => {
  const n = e.notification, d = n.data || {}, action = e.action || 'accept';
  n.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const msg = { type: 'mp-push-action', action, data: d };
    if (action === 'cut') { wins.forEach((w) => w.postMessage(msg)); return; }
    const w = wins[0];
    if (w) { w.postMessage(msg); await w.focus(); if ('navigate' in w && d.url) w.navigate(safeUrl(d.url)).catch(() => {}); return; }
    await self.clients.openWindow(safeUrl(d.url));
  })());
});
