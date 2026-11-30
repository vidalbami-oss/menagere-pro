/* Installation de l'application web (PWA).
   - Android / ordinateur (Chrome, Edge) : capte « beforeinstallprompt » et propose un bouton « Installer ».
   - iPhone / iPad (Safari) : pas d'invite système, on montre le geste Partager → « Sur l'écran d'accueil ».
   - Masqué dans l'APK (Capacitor), quand l'appli est déjà installée, et 14 jours après « Plus tard ».
   La page telecharger.html regroupe toutes les options (web, APK Android, iPhone, ordinateur). */
(function () {
  const KEY = 'mp.install.later';
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const inApk = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const later = () => { const t = +localStorage.getItem(KEY) || 0; return Date.now() - t < 14 * 864e5; };
  let deferred = null, bar = null;
  // seulement sur l'accueil « Qui es-tu ? » : jamais par-dessus un parcours ou ses boutons
  const onHome = () => ['', '#', '#/', '#/espaces'].includes(location.hash);

  function hide() { if (bar) { bar.classList.remove('on'); setTimeout(() => bar && bar.remove(), 250); bar = null; } }

  function show() {
    if (bar || !onHome() || window.MP_INSTALL_NO_BAR || inApk || standalone() || later() || !location.protocol.startsWith('http')) return;
    bar = document.createElement('div');
    bar.className = 'mp-install';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Installer Ménagère Pro');
    bar.innerHTML = `
      <img src="assets/icons/app-192.png" alt="" width="40" height="40">
      <div class="mp-install-txt">
        <b>Installe l’appli</b>
        <span>${deferred ? 'Une icône sur ton écran, même hors connexion.' : 'Touche Partager, puis « Sur l’écran d’accueil ».'}</span>
      </div>
      ${deferred ? '<button type="button" class="mp-install-go">Installer</button>' : '<a class="mp-install-go" href="telecharger.html">Voir</a>'}
      <button type="button" class="mp-install-x" aria-label="Plus tard">×</button>`;
    document.body.appendChild(bar);
    setTimeout(() => bar && bar.classList.add('on'), 30);
    bar.querySelector('.mp-install-x').addEventListener('click', () => { localStorage.setItem(KEY, Date.now()); hide(); });
    const go = bar.querySelector('button.mp-install-go');
    if (go) go.addEventListener('click', install);
  }

  async function install() {
    if (!deferred) { location.href = 'telecharger.html'; return false; }
    deferred.prompt();
    const r = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }));
    deferred = null; hide();
    if (window.MP && MP.toast) MP.toast(r.outcome === 'accepted' ? 'Ménagère Pro est installée' : 'Installation annulée');
    document.dispatchEvent(new CustomEvent('mp:install', { detail: r.outcome }));
    return r.outcome === 'accepted';
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferred = e;
    document.dispatchEvent(new CustomEvent('mp:installable'));
    setTimeout(show, 2500); // laisser l'écran se poser avant de proposer
  });
  window.addEventListener('hashchange', () => { if (onHome()) { if (deferred || ios) setTimeout(show, 600); } else hide(); });
  window.addEventListener('appinstalled', () => { deferred = null; hide(); });
  if (ios) setTimeout(show, 4000);

  window.MP_INSTALL = { install, canPrompt: () => !!deferred, standalone, ios, inApk };
})();
