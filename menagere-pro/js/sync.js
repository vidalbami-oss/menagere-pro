/* Synchronisation avec le centre de pilotage interne (application web séparée, dossier ../pilotage).
   Invisible pour les utilisateurs : aucune interface, aucune mention à l'écran.
   Publie : inscriptions (dossiers), vérifications d'identité (KYC, envoyées par js/kyc.js), commandes, notifications (dont articles finis), messages du chat anonyme,
            listes magiques (texte, mode utilisé, photo jointe), changements de profil.
   Reçoit : décisions des opérateurs (dossier validé, refusé, pièces demandées ; identité vérifiée ou à refaire) → notification ;
            une boutique validée accède alors à ses grossistes.
   Adresse du relais : MP_CONFIG.pilotage.endpoint (HQ en production : https://menagere-pro-hq.vercel.app).
   En développement local (page servie sur localhost avec un port, hors APK) : http://localhost:5180 et la clé
   « dev-app-key » du serveur lancé avec « node server.js --dev », jamais le HQ de production.
   Sans relais joignable, rien n'est bloqué : les envois échouent en silence.
   Authentification : en-tête X-App-Key (MP_CONFIG.pilotage.appKey, publique par nature : elle est dans l'app).
   Pièces : MP.sync.upload(blob, { ref, label }) ; au-delà de 3,5 Mo, envoi en morceaux (une requête vers une fonction
   Vercel est limitée à 4,5 Mo) : POST /api/uploads?…&size=<total>, puis POST /api/uploads/<id>?part=1, 2, …
   Principe : on observe les écritures de stockage local de l'app (aucun autre module n'est modifié). */
(function () {
  const MP = window.MP;
  const cfg = (window.MP_CONFIG && window.MP_CONFIG.pilotage) || {};
  // l'APK (Capacitor) est aussi servi sur « localhost » : pas de relais automatique sur le téléphone
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !window.Capacitor && location.port !== '';
  const BASE = (local ? `http://${location.hostname === '[::1]' ? 'localhost' : location.hostname}:5180` : (cfg.endpoint || '')).replace(/\/$/, '');
  // clé du canal application (X-App-Key) : en production, préférer le webhook signé depuis le back-end de l'app
  const KEY = local ? 'dev-app-key' : (cfg.appKey || '');
  if (!BASE || !KEY || !window.fetch) { MP.sync = { enabled: false, emit() {}, upload: async () => null }; return; }

  const queue = []; let timer = 0, failures = 0;
  const role = () => (MP.store && MP.store.role) || null;
  function emit(type, data) {
    queue.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, role: role(), at: Date.now(), data });
    clearTimeout(timer); timer = setTimeout(flush, 400);
  }
  async function flush() {
    if (!queue.length) return;
    const batch = queue.splice(0, 30);
    try {
      const r = await fetch(BASE + '/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Key': KEY }, body: JSON.stringify(batch), keepalive: true });
      if (!r.ok) throw new Error(r.status);
      failures = 0;
      if (queue.length) flush();
    } catch (_) {
      failures++;
      if (failures < 4) { queue.unshift(...batch); setTimeout(flush, 2000 * failures); }
      else queue.length = 0; // relais absent : on abandonne sans gêner l'app
    }
  }

  /* ---------- Observation du stockage ---------- */
  const parse = (v) => { try { return JSON.parse(v); } catch (_) { return null; } };
  let magicT = 0;
  function watch(storage, key, oldV, newV) {
    if (key === 'mp.dossiers') {
      const a = parse(oldV) || [], b = parse(newV) || [];
      b.slice(a.length).filter((d) => d && !d.relaye).forEach((d) => emit('inscription', d));
    } else if (key === 'mp.notifs') {
      const old = new Set((parse(oldV) || []).map((n) => n.id));
      (parse(newV) || []).filter((n) => !old.has(n.id)).reverse()
        .forEach((n) => emit(n.kind === 'rupture' || n.kind === 'info_stock' ? 'rupture' : 'notification', { to: n.to, kind: n.kind, title: n.title, text: n.text, order: n.order, item: n.item, repl: n.repl }));
    } else if (key.startsWith('mp.chat.')) {
      const a = parse(oldV) || [], b = parse(newV) || [];
      b.slice(a.length).forEach((m) => emit('chat', { thread: key.slice(8), from: m.from, text: m.text, demo: !!m.demo }));
    } else if (key === 'menagere-pro.v1') {
      const a = parse(oldV) || {}, b = parse(newV) || {};
      (b.orders || []).slice((a.orders || []).length).forEach((o) => emit('commande', o));
      (b.orders || []).forEach((o) => { const p = (a.orders || []).find((x) => x.id === o.id); if (p && p.status !== o.status) emit('commande_statut', { id: o.id, status: o.status }); });
      if (a.role !== b.role && b.role) emit('session', { role: b.role });
    } else if (key === 'mp.profil.menage') {
      // profil du ménage : OTP, informations de base, vérification facultative (photo, zone)
      clearTimeout(watch._pv);
      watch._pv = setTimeout(() => { const p = parse(newV) || {}; emit('profil_menage', { nom: p.nom, prenom: p.prenom, email: p.email, ville: p.ville, tel: p.tel, otp: !!p.otp, photo: p.photo && p.photo.length < 300000 ? p.photo : (p.photo ? 'trop_lourde' : null), zone: p.zone || null, moment: p.moment, consigne: p.consigne }); }, 800);
    } else if (storage === sessionStorage && key === 'mp.magic') {
      clearTimeout(magicT);
      magicT = setTimeout(() => {
        const m = parse(newV) || {}, pv = parse(localStorage.getItem('mp.profil.menage')) || {};
        emit('liste_magique', { text: m.text, budget: m.budget, mode: sessionStorage.getItem('mp.magic.mode') || 'write', client: pv.prenom ? `${pv.prenom} ${(pv.nom || '')[0] || ''}.` : '', tel: pv.tel || '' });
      }, 1500);
    } else if (storage === sessionStorage && key === 'mp.magic.photo' && newV) {
      emit('liste_photo', { image: newV.length < 600000 ? newV : null });
    }
  }
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    let old = null;
    try { old = this.getItem(key); } catch (_) {}
    orig.call(this, key, value);
    try { if (old !== value) watch(this, String(key), old, String(value)); } catch (_) {}
  };

  /* ---------- Décisions du pilotage ---------- */
  const ROLE_OF = { menage: 'menagere', boutiquier: 'boutique', grossiste: 'grossiste', preparateur: 'preparateur', livreur: 'livreur' };
  function apply(d) {
    const r = ROLE_OF[d.role] || d.role;
    if (!MP.notif || !r) return;
    // identité (KYC) : niveau validé, à refaire, suspension (message neutre), réactivation
    if (['kyc', 'kyc_refus', 'suspendre', 'reactiver'].includes(d.action)) { if (MP.kyc) MP.kyc.apply(r, d); return; }
    if (d.action === 'valider') {
      if (r === 'boutique' || r === 'grossiste' || r === 'livreur' || r === 'preparateur') MP.store.setRegistered(r); // la boutique validée voit ses grossistes
      MP.notif.notify(r, 'validee', 'Ton dossier est validé', 'Bienvenue ! Ton compte est maintenant actif.');
    } else if (d.action === 'refuser') MP.notif.notify(r, 'rupture', 'Ton dossier n’est pas accepté', d.reason || 'Contacte l’assistance pour en savoir plus.');
    else if (d.action === 'demander') MP.notif.notify(r, 'rupture', 'Il manque une pièce à ton dossier', d.reason || 'Ajoute la pièce demandée depuis ton compte.');
    else if (d.action === 'alerte') MP.notif.notify(r, 'info_stock', 'Message de l’équipe', d.reason || '');
  }
  let es = null, retry = 0;
  function listen() {
    if (!window.EventSource) return;
    es = new EventSource(`${BASE}/api/stream?client=app&key=${encodeURIComponent(KEY)}`);
    es.addEventListener('hello', () => { retry = 0; });
    es.addEventListener('decision', (e) => { const d = parse(e.data); if (d) apply(d); });
    es.onerror = () => { es.close(); if (++retry < 6) setTimeout(listen, 3000 * retry); };
  }
  listen();
  emit('session', { role: role(), ua: navigator.userAgent.slice(0, 80) });
  /* Téléversement d'une pièce (photo, PDF, vidéo de la moto) → identifiant de fichier côté HQ, ou null.
     Morceaux de 3,5 Mo au plus, chacun réessayé 3 fois ; la pièce n'existe côté HQ qu'une fois complète. */
  const CHUNK = 3.5 * 1048576;
  async function post(url, body, type) {
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': type, 'X-App-Key': KEY }, body });
        if (r.ok) return r.json();
        if (r.status < 500 && r.status !== 429) return null; // refus définitif (type, taille, quota)
      } catch (_) { /* réseau : nouvel essai */ }
      await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
    }
    return null;
  }
  async function upload(blob, { ref = '', label = 'Pièce' } = {}) {
    const type = blob.type || 'application/octet-stream';
    const first = await post(`${BASE}/api/uploads?ref=${encodeURIComponent(ref)}&label=${encodeURIComponent(label)}&size=${blob.size}`, blob.slice(0, CHUNK, type), type);
    if (!first || !first.id) return null;
    let r = first;
    for (let n = 1, off = CHUNK; !r.complete && off < blob.size; n++, off += CHUNK) {
      r = await post(`${BASE}/api/uploads/${first.id}?part=${n}`, blob.slice(off, off + CHUNK, type), type);
      if (!r || !r.ok) return null;
    }
    return r.complete ? first.id : null;
  }
  MP.sync = { enabled: true, base: BASE, key: KEY, emit, upload };
})();
