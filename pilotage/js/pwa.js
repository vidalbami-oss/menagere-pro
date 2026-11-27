/* Ménagère Pro HQ · capacités PWA : service worker, bouton « Installer », statut en ligne / hors ligne,
   proposition de mise à jour, compteur d'événements non vus dans le titre de l'onglet. */
(function () {
  const PL = window.PL;
  const pwa = (PL.pwa = { canInstall: false, installed: matchMedia('(display-mode: standalone)').matches, update: null });
  let deferred = null;

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('sw.js');
        const offer = (w) => { pwa.update = () => { w.postMessage('skip-waiting'); }; PL.emit('pwa', pwa); };
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
        });
        let reloading = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
        setInterval(() => reg.update().catch(() => {}), 30 * 60000);
      } catch (_) { /* navigation privée ou http non sécurisé : pas de cache hors ligne */ }
    });
  }

  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; pwa.canInstall = true; PL.emit('pwa', pwa); });
  addEventListener('appinstalled', () => { deferred = null; pwa.canInstall = false; pwa.installed = true; PL.emit('pwa', pwa); });
  pwa.install = async () => {
    if (!deferred) return false;
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null; pwa.canInstall = false; PL.emit('pwa', pwa);
    return outcome === 'accepted';
  };

  // titre de l'onglet : « (3) Ménagère Pro HQ » quand des événements arrivent onglet masqué
  const TITLE = document.title; let unseen = 0;
  PL.on('event', () => { if (document.hidden) { unseen++; document.title = `(${unseen}) ${TITLE}`; } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { unseen = 0; document.title = TITLE; } });

  pwa.online = navigator.onLine;
  addEventListener('online', () => { pwa.online = true; PL.emit('pwa', pwa); });
  addEventListener('offline', () => { pwa.online = false; PL.emit('pwa', pwa); });
})();
