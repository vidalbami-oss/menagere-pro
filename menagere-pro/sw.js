/* Service worker : rÃ©seau d'abord, cache en secours (appli utilisable hors ligne)
   + notifications Push Web des nouvelles commandes (grossiste, boutique, prÃ©parateur, livreur).
   Push : le serveur (tools/push-server.js ou votre back-end) envoie { title, body, role, url, tag, commande }.
   La notification reste affichÃ©e jusqu'Ã  une action (requireInteraction), vibre, et propose
   Â« Accepter / Voir Â» et Â« Couper Â». Le son de la notification est celui du tÃ©lÃ©phone : un service worker
   ne peut pas jouer la sonnerie Web Audio ; dÃ¨s que l'appli est ouverte, la sonnerie complÃ¨te prend le relais. */
const CACHE = 'menagere-pro-v21';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});

/* ---------- Push : nouvelle commande ---------- */
const TARGET = { grossiste: '#/grossiste/orders', boutique: '#/boutique/baskets', preparateur: '#/preparateur/03-slot', livreur: '#/livreur/13-offer' };
function show(d) {
  const role = d.role || '';
  return self.registration.showNotification(d.title || 'Nouvelle commande reÃ§ue !', {
    body: d.body || 'Touchez pour voir la commande.',
    tag: d.tag || 'mp-commande',
    renotify: true,                       // re-sonne / re-vibre mÃªme si une notification du mÃªme groupe est affichÃ©e
    requireInteraction: true,             // reste Ã  l'Ã©cran jusqu'Ã  une action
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
    // appli visible : la page sonne elle-mÃªme (banniÃ¨re + sonnerie) ; sinon notification systÃ¨me
    const visible = wins.some((w) => w.visibilityState === 'visible');
    wins.forEach((w) => w.postMessage({ type: 'mp-push', data: d }));
    if (!visible) await show(d);
  })());
});
// la page peut aussi demander une notification systÃ¨me (onglet en arriÃ¨re-plan, sans serveur Push)
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'mp-notify') e.waitUntil(show(e.data.data || {})); });

// adresse d'ouverture d'une notification : uniquement un Ã©cran de l'appli (mÃªme origine, Â« #/â€¦ Â»),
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
