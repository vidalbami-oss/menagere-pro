/* Notifications Push Web (Grossiste, Boutique, Préparateur, Livreur) : alerte « Nouvelle commande reçue ! »
   même quand l'appli est en arrière-plan ou fermée (navigateur ou PWA installée).
   1. Autorisation claire : on explique d'abord, puis on demande (seulement sur un geste de l'utilisateur).
   2. Abonnement Push (clé VAPID) envoyé au serveur avec le rôle : MP_CONFIG.push.server (vide = automatique
      en local : http://localhost:5190, tools/push-server.js).
   3. Le service worker (sw.js) affiche la notification (reste à l'écran, vibre, boutons « Accepter / Voir »
      et « Couper ») ; si l'appli est visible, c'est la sonnerie complète qui se déclenche.
   Sans serveur Push joignable : alertes locales (notification système tant que l'appli tourne en arrière-plan).
   Application Android (Capacitor) : le Push Web n'existe pas dans la vue web ; il faut le module natif
   @capacitor/push-notifications + Firebase Cloud Messaging (même charge utile, même serveur). */
(function () {
  const MP = window.MP;
  const ROLES = ['grossiste', 'boutique', 'preparateur', 'livreur'];
  const cfg = (window.MP_CONFIG && window.MP_CONFIG.push) || {};
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !window.Capacitor && location.port !== '';
  const SERVER = (cfg.server || (local ? `http://${location.hostname}:5190` : '')).replace(/\/$/, '');
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !window.Capacitor;
  const canNotify = 'Notification' in window && !window.Capacitor;
  const KEY = 'mp.push';
  const st = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(st(), o))); } catch (_) {} };
  function me() {
    const sp = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0], r = MP.store && MP.store.role;
    if (r && r !== 'demo') return ROLES.includes(r) ? r : null;
    return ROLES.includes(sp) ? sp : null;
  }
  const b64u = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

  /* ---------- État lisible ---------- */
  function status() {
    if (window.Capacitor) return { k: 'natif', t: 'Sur l’application Android, les alertes en arrière-plan passent par le module natif (Firebase). À activer à la mise en production.' };
    if (!canNotify) return { k: 'absent', t: 'Ce navigateur ne sait pas afficher d’alertes. Garde l’appli ouverte : la sonnerie fonctionne.' };
    if (Notification.permission === 'denied') return { k: 'refuse', t: 'Alertes refusées. Pour les rétablir : réglages du navigateur › Site › Notifications › Autoriser.' };
    if (Notification.permission === 'default') return { k: 'a_demander', t: 'Pas encore autorisées.' };
    const s = st();
    if (s.mode === 'push' && s.role === me()) return { k: 'push', t: 'Activées : tu reçois les commandes même appli fermée.' };
    return { k: 'local', t: supported ? 'Autorisées. Alertes tant que l’appli est ouverte en arrière-plan (serveur d’alertes non joignable).' : 'Autorisées tant que l’appli est ouverte en arrière-plan.' };
  }

  /* ---------- Autorisation + abonnement ---------- */
  async function enable() {
    if (!canNotify) return status();
    if (Notification.permission === 'default') {
      const r = await Notification.requestPermission(); // la fenêtre du navigateur s'ouvre ici
      if (r !== 'granted') { repaint(); return status(); }
    }
    if (Notification.permission !== 'granted') { repaint(); return status(); }
    if (supported && SERVER) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const key = cfg.vapidPublicKey || (await (await fetch(SERVER + '/push/vapid')).json()).publicKey;
        let sub = await reg.pushManager.getSubscription();
        if (sub && st().key && st().key !== key) { await sub.unsubscribe(); sub = null; } // clé changée : nouvel abonnement
        sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
        const r = await fetch(SERVER + '/push/subscribe', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, MP.sync && MP.sync.authHeader ? MP.sync.authHeader() : {}), body: JSON.stringify({ role: me(), subscription: sub.toJSON() }) });
        if (!r.ok) throw new Error(r.status);
        save({ mode: 'push', role: me(), key, endpoint: sub.endpoint.slice(0, 60) });
      } catch (e) { console.warn('[push] abonnement impossible, alertes locales', e); save({ mode: 'local', role: me() }); }
    } else save({ mode: 'local', role: me() });
    repaint();
    return status();
  }
  // le rôle change (autre profil sur le même téléphone) : on réabonne avec le bon rôle
  async function refreshRole() { if (canNotify && Notification.permission === 'granted' && st().role && st().role !== me() && me()) enable(); }

  /* notification système depuis la page (onglet masqué), avec les boutons du service worker */
  async function notifyLocal(d) {
    if (!canNotify || Notification.permission !== 'granted') return false;
    try { const reg = await navigator.serviceWorker.ready; (reg.active || navigator.serviceWorker.controller).postMessage({ type: 'mp-notify', data: d }); return true; }
    catch (_) { try { new Notification(d.title, { body: d.body, tag: 'mp-commande', requireInteraction: true }); return true; } catch (__) { return false; } }
  }
  async function test() {
    const r = me(); if (!r) return;
    if (Notification.permission !== 'granted') { const s = await enable(); if (s.k === 'refuse' || s.k === 'a_demander') return MP.toast && MP.toast('Autorise d’abord les alertes'); }
    MP.toast && MP.toast('Alerte d’essai dans 5 s : mets l’appli en arrière-plan');
    setTimeout(async () => {
      const d = { role: r, title: 'Nouvelle commande reçue !', body: 'Alerte d’essai · touchez « Accepter / Voir »', commande: 'TEST', tag: 'mp-test', at: Date.now() };
      if (st().mode === 'push' && SERVER) {
        try { const res = await fetch(SERVER + '/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ endpoint: st().endpoint }, d)) }); if (res.ok) return; } catch (_) {}
      }
      if (document.hidden) notifyLocal(d); else MP.sonnerie && MP.sonnerie.ring({ title: 'Alerte d’essai', text: 'Commande TEST', order: 'TEST' }, { simule: true });
    }, 5000);
  }

  /* ---------- Messages du service worker ---------- */
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => {
    const m = e.data || {};
    if (m.type === 'mp-push' && document.visibilityState === 'visible' && MP.sonnerie) {
      const d = m.data || {}; MP.sonnerie.ring({ title: d.title || 'Nouvelle commande', text: d.body || '', order: d.commande || '' });
    }
    if (m.type === 'mp-push-action' && MP.sonnerie) { if (m.action === 'cut') MP.sonnerie.cut(); else MP.sonnerie.accept(); }
  });

  /* ---------- Interface : bloc dans les réglages de la sonnerie + carte d'invitation ---------- */
  function settingsHtml() {
    const s = status();
    const btn = s.k === 'a_demander' ? '<button type="button" class="nt-btn" data-push-enable>Autoriser les alertes</button>'
      : s.k === 'local' || s.k === 'push' ? '<button type="button" class="nt-btn soft" data-push-test>Envoyer une alerte d’essai</button>' : '';
    return `<div class="push-box s-${s.k}" data-push-box>
      <p class="push-h">🔔 Alertes même appli fermée</p>
      <p class="push-t">${s.t}</p>
      ${s.k === 'a_demander' ? '<p class="push-help">Ton téléphone va afficher une question : choisis <b>« Autoriser »</b>. Tu ne recevras que les nouvelles commandes.</p>' : ''}
      ${btn}</div>`;
  }
  function repaint() { document.querySelectorAll('[data-push-box]').forEach((b) => { b.outerHTML = settingsHtml(); }); document.querySelectorAll('.push-card').forEach((c) => { if (status().k !== 'a_demander') c.remove(); }); }
  function card(root) {
    if (!me() || status().k !== 'a_demander' || sessionStorage.getItem('mp.push.later')) return;
    const host = root.querySelector('.parcours, .corps, .dbody'); if (!host || host.querySelector('.push-card')) return;
    const c = document.createElement('div');
    c.className = 'push-card';
    c.innerHTML = `<span class="push-ic" aria-hidden="true">🔔</span><div><b>Ne rate aucune commande</b><p>Reçois une alerte avec sonnerie et vibration, même quand l’appli est fermée.</p>
      <div class="push-acts"><button type="button" class="nt-btn" data-push-enable>Autoriser les alertes</button><button type="button" class="push-later" data-push-later>Plus tard</button></div></div>`;
    host.prepend(c);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-push-enable]')) { e.preventDefault(); enable().then((s) => MP.toast && MP.toast(s.k === 'push' ? 'Alertes activées, même appli fermée' : s.k === 'local' ? 'Alertes activées' : 'Alertes non autorisées')); }
    if (e.target.closest('[data-push-test]')) { e.preventDefault(); test(); }
    if (e.target.closest('[data-push-later]')) { sessionStorage.setItem('mp.push.later', '1'); e.target.closest('.push-card').remove(); }
  });

  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    if (ROLES.includes(space) && root) { card(root); refreshRole(); }
  };
  MP.push = { enable, status, test, notifyLocal, settingsHtml, server: SERVER, supported };
})();
