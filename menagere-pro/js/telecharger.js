/* Page telecharger.html : options d'installation (fichier séparé : pas de script en ligne) */
(function () {
  const I = window.MP_INSTALL, ua = navigator.userAgent;
  // mettre en avant la carte de l'appareil
  const here = I.ios ? 'iphone' : /android/i.test(ua) ? 'android' : 'ordinateur';
  document.getElementById(here).classList.add('here');

  // bouton « Installer » seulement quand le navigateur le permet
  const sync = () => {
    const can = I.canPrompt(), done = I.standalone();
    document.querySelectorAll('[data-install]').forEach((b) => { b.hidden = !can; });
    document.querySelectorAll('[data-noprompt]').forEach((p) => { p.hidden = can || done; });
  };
  document.addEventListener('mp:installable', sync);
  document.addEventListener('mp:install', sync);
  document.querySelectorAll('[data-install]').forEach((b) => b.addEventListener('click', () => I.install()));
  sync();

  // fichiers à télécharger : affichés seulement s'ils sont présents sur le serveur, avec leur taille
  const size = (n) => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.round(n / 1024) + ' Ko';
  [['apk', 'apk-note'], ['zip', 'zip-note']].forEach(([id, note]) => {
    const a = document.getElementById(id);
    fetch(a.getAttribute('href'), { method: 'HEAD', cache: 'no-store' }).then((r) => {
      if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) return;
      const n = +r.headers.get('content-length');
      a.hidden = false; document.getElementById(note).hidden = false;
      if (n) a.textContent += ' · ' + size(n);
    }).catch(() => {});
  });

  const url = location.href.replace(/telecharger\.html.*$/, '');
  document.getElementById('url').textContent = url;
  document.getElementById('copy').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(url); e.target.textContent = 'Copié ✓'; }
    catch (_) { const r = document.createRange(); r.selectNode(document.getElementById('url')); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = 'Sélectionné'; }
    setTimeout(() => { e.target.textContent = 'Copier'; }, 1600);
  });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
})();
