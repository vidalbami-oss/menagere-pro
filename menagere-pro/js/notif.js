/* Notifications · chat anonyme · paramètres simples, pour les 5 profils
   (Ménage = espace « menagere », Boutique, Grossiste, Préparateur, Livreur).

   Circulation (commande de démonstration n° 042, client « Awa », Cocody) :
     Préparateur valide      → Client « commande validée »
     Boutique accepte        → Client « commande validée » + Préparateur
     Article fini (Boutique) → Client (remplacer / retirer) + Préparateur
     Article fini (Grossiste)→ Boutique + Préparateur + Client (le client ne voit jamais le grossiste : message neutre)
     Article fini (Préparateur) → Client (remplacer / retirer)
     Client répond           → Préparateur « remplacement accepté » / « article retiré »
     Préparateur « colis prêt » → Livreur « prêt à récupérer » + Client « préparation terminée »
     Livreur « en route / arrivé / livré » → Client
     Grossiste confirme / prépare une commande de gros → Boutique
   Chat anonyme par commande : Préparateur ↔ Client, Boutique ↔ Préparateur, Grossiste ↔ Préparateur, Livreur ↔ Client.
   Les participants n'apparaissent que par leur rôle ; numéros et e-mails tapés dans le chat sont masqués.

   Stockage local (démo sans serveur) : localStorage mp.notifs, mp.chat.<fil>, mp.settings.<rôle>.
   Plusieurs onglets ouverts sur des profils différents se synchronisent (événement « storage »). */
(function () {
  const MP = window.MP;
  const reduceSys = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ROLES = ['menagere', 'boutique', 'grossiste', 'preparateur', 'livreur'];
  const NAME = { menagere: 'Client', boutique: 'Boutique', grossiste: 'Grossiste', preparateur: 'Préparateur', livreur: 'Livreur' };
  const ORDER = { id: '042', client: 'Awa', quartier: 'Cocody', items: ['Tomate fraîche · 2 kg', 'Riz local · 5 kg', 'Huile végétale · 1 L', 'Oignon · 1 kg'] };
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
  };

  /* ---------- Rôle courant ---------- */
  function me() {
    const sp = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
    const r = MP.store.role;
    if (r && r !== 'demo' && ROLES.includes(r)) return r;
    return ROLES.includes(sp) ? sp : null;
  }

  /* ---------- Paramètres ---------- */
  const DEFAULTS = { ts: 'normal', contrast: false, voice: false, n_orders: true, n_stock: true, n_delivery: true, sound: true, vibrate: true, volume: 0.6 };
  const settings = (r = me()) => Object.assign({}, DEFAULTS, LS.get('mp.settings.' + r, {}));
  function setSetting(k, v) { const r = me(); const s = settings(r); s[k] = v; LS.set('mp.settings.' + r, s); applyLook(); }
  function applyLook() {
    const s = settings(), h = document.documentElement;
    if (!me()) { h.removeAttribute('data-ts'); h.removeAttribute('data-contrast'); return; }
    if (s.ts === 'normal') h.removeAttribute('data-ts'); else h.dataset.ts = s.ts;
    if (s.contrast) h.dataset.contrast = 'fort'; else h.removeAttribute('data-contrast');
  }

  /* ---------- Notifications ---------- */
  const CAT = { validee: 'n_orders', nouvelle: 'n_orders', verifier: 'n_orders', gros: 'n_orders', rupture: 'n_stock', info_stock: 'n_stock', prete: 'n_delivery', retrait: 'n_delivery', route: 'n_delivery', arrive: 'n_delivery', livree: 'n_delivery', reponse: 'n_orders' };
  const IMPORTANT = new Set(['rupture', 'arrive', 'retrait', 'verifier', 'nouvelle', 'gros']);
  const all = () => LS.get('mp.notifs', []);
  function notify(to, kind, title, text, actions = [], extra = {}) {
    const list = all();
    const n = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), to, kind, title, text, actions, at: Date.now(), read: false, order: ORDER.id }, extra);
    list.unshift(n); LS.set('mp.notifs', list.slice(0, 120));
    if (to === me()) arrive(n);
    paintBadge();
    return n;
  }
  const mine = () => all().filter((n) => n.to === me());
  function seed() {
    if (LS.get('mp.notifs.seeded', false)) return;
    LS.set('mp.notifs.seeded', true);
    const ago = (m) => ({ at: Date.now() - m * 60000 });
    notify('menagere', 'validee', 'Ta commande est validée', `Le préparateur a vérifié ta commande ${ORDER.id}. Elle est en préparation.`, [{ do: 'chat:preparateur', label: 'Écrire au préparateur' }], ago(12));
    notify('boutique', 'nouvelle', 'Nouvelle commande', `Commande ${ORDER.id} · 4 articles · ${ORDER.quartier}.`, [{ do: 'accept_order', label: 'Accepter la commande' }, { do: 'out', label: 'Un article est fini' }], ago(9));
    notify('grossiste', 'gros', 'Commande de gros à confirmer', 'Boutique Awa Traoré · 3 sacs de riz 25 kg · 2 cartons d’huile.', [{ do: 'confirm_bulk', label: 'Confirmer' }, { do: 'prepare_bulk', label: 'Mettre en préparation' }], ago(20));
    notify('preparateur', 'verifier', 'Commande à vérifier', `Commande ${ORDER.id} · 4 articles · budget 8 000 F.`, [{ do: 'validate', label: 'Valider la commande' }, { do: 'out', label: 'Un article est fini' }], ago(15));
    notify('livreur', 'retrait', 'Colis prêt à récupérer', `Colis ${ORDER.id} · Boutique du quartier, Riviera 2.`, [{ do: 'picked', label: 'Colis récupéré · En route' }], ago(3));
    LS.set('mp.notifs', all().map((n) => Object.assign(n, { read: false })));
  }

  /* actions des notifications et des boutons rapides */
  const QUICK = {
    menagere: [{ do: 'chat:preparateur', label: 'Écrire au préparateur' }, { do: 'chat:livreur', label: 'Écrire au livreur' }],
    boutique: [{ do: 'out', label: 'Signaler un article fini', strong: true }, { do: 'accept_order', label: 'Accepter la commande' }, { do: 'chat:preparateur', label: 'Écrire au préparateur' }],
    grossiste: [{ do: 'out', label: 'Fin de stock ou fin de lot', strong: true }, { do: 'chat:preparateur', label: 'Écrire au préparateur' }],
    preparateur: [{ do: 'validate', label: 'Valider la commande', strong: true }, { do: 'out', label: 'Signaler un article fini' }, { do: 'ready', label: 'Colis prêt pour le livreur' }, { do: 'chat:menagere', label: 'Écrire au client' }],
    livreur: [{ do: 'picked', label: 'Colis récupéré · En route', strong: true }, { do: 'arrived', label: 'Je suis arrivé' }, { do: 'delivered', label: 'Livraison terminée' }, { do: 'chat:menagere', label: 'Écrire au client' }],
  };
  function run(action, n) {
    const r = me();
    if (action.startsWith('chat:')) return openChat(action.slice(5));
    const done = (msg) => { if (n) markDone(n.id, msg); toast(msg); };
    switch (action) {
      case 'validate':
        notify('menagere', 'validee', 'Ta commande est validée', `Le préparateur a vérifié ta commande ${ORDER.id}. Elle est en préparation.`, [{ do: 'chat:preparateur', label: 'Écrire au préparateur' }]);
        return done('Commande validée · le client est prévenu');
      case 'accept_order':
        notify('menagere', 'validee', 'Ta commande est validée', `La boutique a accepté ta commande ${ORDER.id}.`);
        notify('preparateur', 'nouvelle', 'Commande acceptée par la boutique', `Commande ${ORDER.id} : la boutique a tout en rayon.`);
        return done('Commande acceptée · client et préparateur prévenus');
      case 'ready':
        notify('livreur', 'retrait', 'Colis prêt à récupérer', `Colis ${ORDER.id} · point de retrait : Marché de Cocody, stand du préparateur.`, [{ do: 'picked', label: 'Colis récupéré · En route' }]);
        notify('menagere', 'prete', 'Préparation terminée', `Ton panier ${ORDER.id} est prêt. Un livreur va le récupérer.`);
        return done('Colis prêt · le livreur et le client sont prévenus');
      case 'picked':
        notify('menagere', 'route', 'Ton livreur est en route', `Ton panier ${ORDER.id} a été récupéré. Il arrive bientôt.`, [{ do: 'chat:livreur', label: 'Écrire au livreur' }]);
        return done('Le client sait que tu es en route');
      case 'arrived':
        notify('menagere', 'arrive', 'Ton livreur est arrivé', 'Il t’attend devant chez toi. Prépare ton code de remise.', [{ do: 'chat:livreur', label: 'Écrire au livreur' }]);
        return done('Le client sait que tu es arrivé');
      case 'delivered':
        notify('menagere', 'livree', 'Livraison terminée', `Ta commande ${ORDER.id} est livrée. Merci et bon appétit !`);
        return done('Livraison terminée · le client est prévenu');
      case 'confirm_bulk':
        notify('boutique', 'gros', 'Commande de gros confirmée', 'Ton grossiste confirme ta commande. Livraison prévue demain matin.');
        return done('Commande confirmée · la boutique est prévenue');
      case 'prepare_bulk':
        notify('boutique', 'gros', 'Commande de gros en préparation', 'Ton grossiste prépare ta commande.');
        return done('En préparation · la boutique est prévenue');
      case 'accept_repl':
        notify('preparateur', 'reponse', 'Remplacement accepté', `Le client accepte : ${n && n.repl ? n.repl : 'le remplacement proposé'}.`);
        return done('Merci, le remplacement est accepté');
      case 'remove_item':
        notify('preparateur', 'reponse', 'Article retiré', `Le client retire : ${n && n.item ? n.item : 'l’article'}. Il ne sera pas facturé.`);
        return done('L’article est retiré de ta commande');
      case 'out': return openOut();
      default: return null;
    }
  }
  function markDone(id, msg) { LS.set('mp.notifs', all().map((x) => (x.id === id ? Object.assign(x, { doneMsg: msg, read: true }) : x))); paintPanel(); }

  /* « article fini » : qui prévenir selon qui signale */
  function sendOut(item, repl) {
    const r = me(), actions = repl ? [{ do: 'accept_repl', label: 'Oui, je remplace' }, { do: 'remove_item', label: 'Retirer l’article' }] : [{ do: 'remove_item', label: 'Retirer l’article' }];
    const forClient = (src) => notify('menagere', 'rupture', `${item.split(' · ')[0]} n’est plus disponible`, repl ? `${src} : ${repl}. Tu acceptes ?` : 'Cet article n’est plus disponible.', actions, { item, repl });
    if (r === 'boutique') { forClient('La boutique propose'); notify('preparateur', 'info_stock', 'Article fini en boutique', `${item}${repl ? ' · remplacement proposé : ' + repl : ''}.`); return 'Client et préparateur prévenus'; }
    if (r === 'grossiste') {
      forClient('On te propose');
      notify('boutique', 'info_stock', 'Fin de stock chez le grossiste', `${item}${repl ? ' · on remplace par : ' + repl : ''}.`);
      notify('preparateur', 'info_stock', 'Fin de stock chez le grossiste', `${item}${repl ? ' · on remplace par : ' + repl : ''}.`);
      return 'Boutiques, préparateurs et clients concernés prévenus';
    }
    forClient('Le préparateur propose'); return 'Le client est prévenu';
  }

  /* ---------- Arrivée d'une notification : bandeau, son, vibration, voix ---------- */
  let audio = null;
  function beep(vol) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.16].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = i ? 880 : 660; g.gain.value = 0.0001; o.connect(g).connect(audio.destination); const s = audio.currentTime + t; g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * 0.25), s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.14); o.start(s); o.stop(s + 0.16); });
    } catch (_) {}
  }
  function arrive(n) {
    const s = settings();
    if (CAT[n.kind] && !s[CAT[n.kind]]) return;
    // nouvelle commande pour grossiste, boutique, préparateur ou livreur : la sonnerie (js/sonnerie.js) prend le relais
    if (MP.sonnerie && MP.sonnerie.handles(n)) { MP.sonnerie.ring(n); return; }
    if (s.sound) beep(s.volume);
    if (s.vibrate && navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch (_) {}
    if (s.voice && IMPORTANT.has(n.kind) && window.speechSynthesis) { const u = new SpeechSynthesisUtterance(`${n.title}. ${n.text}`); u.lang = 'fr-FR'; u.rate = 0.92; speechSynthesis.cancel(); speechSynthesis.speak(u); }
    banner(n);
  }
  function host() { return document.querySelector('.device') || document.body; }
  function banner(n) {
    const h = host(); let b = h.querySelector('.nt-banner');
    if (!b) { b = document.createElement('div'); b.className = 'nt-banner'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'assertive'); h.appendChild(b); }
    b.innerHTML = `<button type="button" class="nt-banner-main" data-nt-open><span class="nt-ic k-${n.kind}" aria-hidden="true"></span><span><b>${esc(n.title)}</b><span>${esc(n.text)}</span></span></button>
      ${n.actions && n.actions[0] ? `<button type="button" class="nt-btn" data-nt-act="${esc(n.actions[0].do)}" data-nt-id="${n.id}">${esc(n.actions[0].label)}</button>` : ''}
      <button type="button" class="nt-x" data-nt-close-banner aria-label="Fermer">×</button>`;
    b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('in'), 7000);
  }
  function toast(msg) { if (MP.toast) MP.toast(msg); }

  /* ---------- Feuilles (notifications, chat, paramètres, aide) ---------- */
  function sheet(id, title, body, opts = {}) {
    closeSheet(true);
    const h = host();
    const el = document.createElement('div');
    el.className = 'nt-sheet-wrap' + (h === document.body ? ' is-fixed' : '');
    el.innerHTML = `<div class="nt-veil" data-nt-close></div>
      <section class="nt-sheet" role="dialog" aria-modal="true" aria-labelledby="nt-h-${id}" data-sheet="${id}" tabindex="-1">
        <header class="nt-sheet-head">${opts.back ? `<button type="button" class="nt-round" data-nt-back aria-label="Retour">‹</button>` : ''}<h2 id="nt-h-${id}">${title}</h2><button type="button" class="nt-round" data-nt-close aria-label="Fermer">×</button></header>
        <div class="nt-sheet-body">${body}</div>
        ${opts.foot ? `<footer class="nt-sheet-foot">${opts.foot}</footer>` : ''}
      </section>`;
    h.appendChild(el);
    el._back = opts.onBack;
    requestAnimationFrame(() => { el.classList.add('in'); el.querySelector('.nt-sheet').focus({ preventScroll: true }); });
    return el;
  }
  function closeSheet(instant) {
    const el = document.querySelector('.nt-sheet-wrap'); if (!el) return;
    if (el._cleanup) el._cleanup();
    if (instant || reduceSys()) { el.remove(); return; }
    el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 220);
  }
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : `il y a ${Math.round(m / 60)} h`; };

  function panelHtml() {
    const r = me(), list = mine();
    const quick = (QUICK[r] || []).map((q) => `<button type="button" class="nt-btn big${q.strong ? '' : ' soft'}" data-nt-act="${esc(q.do)}">${esc(q.label)}</button>`).join('');
    const items = list.length ? list.map((n, i) => `<article class="nt-item${n.read ? '' : ' unread'}${n.doneMsg ? ' done' : ''}" style="--i:${Math.min(i, 8)}">
        <span class="nt-ic k-${n.kind}" aria-hidden="true"></span>
        <div class="nt-item-txt"><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p><time>${ago(n.at)} · commande ${esc(n.order)}</time>
          ${n.doneMsg ? `<p class="nt-done">✓ ${esc(n.doneMsg)}</p>` : n.actions && n.actions.length ? `<div class="nt-acts">${n.actions.map((a) => `<button type="button" class="nt-btn" data-nt-act="${esc(a.do)}" data-nt-id="${n.id}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div>
      </article>`).join('') : '<p class="nt-empty">Aucune notification pour le moment.</p>';
    return `${quick ? `<div class="nt-quick"><p class="nt-label">Actions rapides</p>${quick}</div>` : ''}<p class="nt-label">Tes notifications</p><div class="nt-list">${items}</div>`;
  }
  function openPanel() {
    const el = sheet('notifs', 'Notifications', panelHtml());
    LS.set('mp.notifs', all().map((n) => (n.to === me() ? Object.assign(n, { read: true }) : n)));
    setTimeout(paintBadge, 600);
    return el;
  }
  function paintPanel() {
    const s = document.querySelector('.nt-sheet[data-sheet="notifs"] .nt-sheet-body'); if (!s) return;
    s.innerHTML = panelHtml(); s.querySelectorAll('.nt-item').forEach((x) => x.style.animation = 'none');
  }

  function openOut() {
    const r = me();
    const items = r === 'grossiste' && MP.catalogue ? MP.catalogue.ALL.slice(0, 165).map((a) => `${a.name} · ${a.pack}`) : ORDER.items;
    const opts = items.map((x) => `<option>${esc(x)}</option>`).join('');
    const title = r === 'grossiste' ? 'Fin de stock ou fin de lot' : 'Un article est fini';
    const who = r === 'grossiste' ? 'Les boutiques, préparateurs et clients concernés seront prévenus.' : r === 'boutique' ? 'Le client et le préparateur seront prévenus.' : 'Le client sera prévenu et pourra accepter ou retirer.';
    const el = sheet('out', title, `
      <label class="nt-field"><span>Quel article est fini ?</span><select class="input" data-out-item>${opts}</select></label>
      <label class="nt-field"><span>On le remplace par <em>(facultatif)</em></span><input class="input" data-out-repl placeholder="Ex. : Tomates en grappe · 2 kg"></label>
      <p class="nt-hint">${who}</p>`, { foot: `<button type="button" class="nt-btn big" data-out-send>Prévenir les personnes concernées</button>`, back: true });
    el.querySelector('[data-out-send]').addEventListener('click', () => {
      const msg = sendOut(el.querySelector('[data-out-item]').value, el.querySelector('[data-out-repl]').value.trim());
      closeSheet(); toast(msg);
    });
    el._back = openPanel;
  }

  /* ---------- Chat anonyme ---------- */
  const PAIRS = { menagere: ['preparateur', 'livreur'], boutique: ['preparateur'], grossiste: ['preparateur'], preparateur: ['menagere', 'boutique', 'grossiste'], livreur: ['menagere'] };
  const QR = {
    'menagere>preparateur': ['Oui, je valide le remplacement', 'Non, retire l’article', 'Merci beaucoup !'],
    'menagere>livreur': ['Je descends tout de suite', 'Je suis devant le portail', 'Laissez au gardien, merci'],
    'preparateur>menagere': ['Commande validée', 'Un article est fini, je propose un remplacement', 'Ton panier est prêt'],
    'preparateur>boutique': ['Avez-vous du riz 5 kg ?', 'Je passe récupérer dans 10 minutes', 'Merci, c’est noté'],
    'preparateur>grossiste': ['Le lot est-il disponible ?', 'Je confirme la commande', 'Merci, c’est noté'],
    'boutique>preparateur': ['Commande prête', 'Article en rupture', 'Oui, disponible en rayon'],
    'grossiste>preparateur': ['Lot disponible', 'Fin de lot, on remplace', 'Livraison demain matin'],
    'livreur>menagere': ['J’arrive dans 5 minutes', 'Je suis devant', 'Je ne trouve pas l’adresse'],
  };
  const AUTO = { menagere: 'Merci, c’est noté !', preparateur: 'D’accord, je m’en occupe.', boutique: 'Bien reçu.', grossiste: 'Bien reçu, merci.', livreur: 'Très bien, à tout de suite.' };
  const threadId = (a, b) => `mp.chat.${ORDER.id}.${[a, b].sort().join('-')}`;
  // aucun numéro de téléphone ni e-mail ne passe dans le chat
  const mask = (t) => t.replace(/(\+?\d[\d\s.-]{7,}\d)/g, '•• •• •• ••').replace(/\S+@\S+\.\S+/g, '•••@•••');
  function openChat(other) {
    const r = me();
    if (!r || !(PAIRS[r] || []).includes(other)) { toast('Ce chat n’est pas disponible pour ton profil'); return; }
    const key = threadId(r, other);
    const el = sheet('chat', `${esc(NAME[other])} · commande ${ORDER.id}`, `
      <p class="nt-privacy">🔒 Chat anonyme : ${esc(NAME[other].toLowerCase())} ne voit ni ton nom, ni ton numéro.</p>
      <div class="nt-msgs" aria-live="polite"></div>
      <div class="nt-typing" hidden><i></i><i></i><i></i></div>`, {
      back: true,
      foot: `<div class="nt-qr">${(QR[r + '>' + other] || []).map((q) => `<button type="button" class="nt-chip" data-qr>${esc(q)}</button>`).join('')}</div>
        <form class="nt-send"><label class="sr-only" for="nt-msg">Ton message</label><input id="nt-msg" class="input" autocomplete="off" placeholder="Écris ton message…"><button type="submit" class="nt-btn">Envoyer</button></form>`,
    });
    el._back = openPanel;
    const box = el.querySelector('.nt-msgs');
    const paint = () => {
      const msgs = LS.get(key, []);
      box.innerHTML = msgs.length ? msgs.map((m) => `<div class="nt-msg ${m.from === r ? 'me' : 'them'}"><span class="nt-who">${m.from === r ? 'Toi' : esc(NAME[m.from])}${m.demo ? ' · démo' : ''}</span><p>${esc(m.text)}</p><time>${new Date(m.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</time></div>`).join('')
        : `<p class="nt-empty">Pas encore de message. Choisis une réponse rapide ou écris.</p>`;
      box.scrollTop = box.scrollHeight;
    };
    const send = (text) => {
      text = mask(text.trim()); if (!text) return;
      const msgs = LS.get(key, []); msgs.push({ from: r, text, at: Date.now() }); LS.set(key, msgs); paint();
      notify(other, 'reponse', `Message de ${NAME[r].toLowerCase()}`, text, [{ do: 'chat:' + r, label: 'Répondre' }]);
      // réponse automatique de démonstration (l'autre rôle n'est pas forcément connecté)
      const typing = el.querySelector('.nt-typing'); typing.hidden = false;
      clearTimeout(el._auto); el._auto = setTimeout(() => { if (!el.isConnected) return; typing.hidden = true; const m = LS.get(key, []); m.push({ from: other, text: AUTO[other], at: Date.now(), demo: true }); LS.set(key, m); paint(); }, 1600);
    };
    el.querySelector('.nt-send').addEventListener('submit', (e) => { e.preventDefault(); const i = el.querySelector('#nt-msg'); send(i.value); i.value = ''; i.focus(); });
    el.querySelector('.nt-qr').addEventListener('click', (e) => { const b = e.target.closest('[data-qr]'); if (b) send(b.textContent); });
    const onStore = (e) => { if (e.key === key) paint(); };
    addEventListener('storage', onStore);
    el._cleanup = () => { removeEventListener('storage', onStore); clearTimeout(el._auto); };
    paint();
  }
  function openChats() {
    const r = me(), list = (PAIRS[r] || []).map((o) => {
      const msgs = LS.get(threadId(r, o), []), last = msgs[msgs.length - 1];
      return `<button type="button" class="nt-row" data-nt-act="chat:${o}"><span class="nt-avatar">${esc(NAME[o][0])}</span><span><b>${esc(NAME[o])}</b><small>${last ? esc(last.text) : 'Démarrer la conversation'}</small></span><span aria-hidden="true">›</span></button>`;
    }).join('');
    sheet('chats', `Messages · commande ${ORDER.id}`, `<p class="nt-privacy">🔒 Tes échanges sont anonymes : personne ne voit ton numéro.</p>${list}`);
  }

  /* ---------- Paramètres ---------- */
  const toggle = (k, label, hint) => { const on = settings()[k]; return `<div class="nt-set"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><button type="button" class="nt-switch${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-set="${k}"><span>${on ? 'Oui' : 'Non'}</span></button></div>`; };
  function settingsHtml() {
    const s = settings();
    const pv = me() === 'menagere' && MP.profil ? MP.profil.progress() : null;
    return `
      ${MP.sonnerie ? MP.sonnerie.settingsHtml(me()) : ''}
      ${MP.kyc ? MP.kyc.settingsHtml(me()) : ''}
      ${pv ? `<section class="nt-group"><h3>Mon profil</h3><p class="nt-hint">Connexion par code SMS : pas de mot de passe à retenir.</p><button type="button" class="nt-btn big${pv.verified ? ' soft' : ''}" data-pv-open>${pv.verified ? 'Profil vérifié ✓ · modifier' : `Vérifier mon profil · ${pv.done}/${pv.total}`}</button></section>` : ''}
      <section class="nt-group"><h3>Confort et lisibilité</h3>
        <p class="nt-label">Taille du texte</p>
        <div class="nt-seg" role="radiogroup" aria-label="Taille du texte">${[['normal', 'Normal'], ['grand', 'Grand'], ['tres-grand', 'Très grand']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${s.ts === v}" class="${s.ts === v ? 'on' : ''}" data-ts="${v}">${l}</button>`).join('')}</div>
        <p class="nt-sample">Exemple : « Ta commande est validée. »</p>
        ${toggle('contrast', 'Boutons larges et contrastés', 'Plus faciles à voir et à toucher')}
        ${toggle('voice', 'Lire à voix haute les alertes importantes', 'Article fini, livreur arrivé…')}
        <button type="button" class="nt-btn soft" data-test-voice>Écouter un exemple</button>
      </section>
      <section class="nt-group"><h3>Notifications</h3>
        ${toggle('n_orders', 'Commandes', 'Nouvelle commande, validation')}
        ${toggle('n_stock', 'Articles finis', 'Rupture, remplacement proposé')}
        ${toggle('n_delivery', 'Livraison', 'Préparation, livreur en route, arrivée')}
        ${toggle('sound', 'Son')}
        <label class="nt-range"><span>Volume</span><input type="range" min="0" max="1" step="0.1" value="${s.volume}" data-volume aria-label="Volume des alertes"></label>
        ${toggle('vibrate', 'Vibration')}
        <button type="button" class="nt-btn soft" data-test-notif>Recevoir une alerte d’essai</button>
      </section>
      <section class="nt-group"><h3>Confidentialité et sécurité</h3>
        <div class="nt-set locked"><span><b>Mon numéro reste caché</b><small>Dans le chat, on ne voit que ton rôle. Toujours actif.</small></span><span class="nt-lock">🔒</span></div>
        <p class="nt-label">Autorisations</p>
        <div class="nt-perms">${[['camera', 'Appareil photo'], ['microphone', 'Micro'], ['geolocation', 'Localisation'], ['notifications', 'Notifications']].map(([k, l]) => `<div class="nt-perm" data-perm="${k}"><span><b>${l}</b><small class="nt-perm-st">…</small></span><button type="button" class="nt-btn soft" data-ask="${k}">Autoriser</button></div>`).join('')}</div>
        ${me() === 'menagere' ? '' : '<button type="button" class="nt-btn soft big" data-pwd>Changer mon mot de passe</button>'}
        <button type="button" class="nt-btn danger big" data-logout>Me déconnecter</button>
      </section>`;
  }
  async function paintPerms(root) {
    for (const el of root.querySelectorAll('[data-perm]')) {
      const k = el.dataset.perm, st = el.querySelector('.nt-perm-st'), btn = el.querySelector('[data-ask]');
      let s = 'unknown';
      try { if (k === 'notifications' && 'Notification' in window) s = Notification.permission === 'default' ? 'prompt' : Notification.permission === 'granted' ? 'granted' : 'denied'; else if (navigator.permissions) s = (await navigator.permissions.query({ name: k })).state; } catch (_) {}
      st.textContent = { granted: 'Autorisé', denied: 'Refusé · à changer dans les réglages du téléphone', prompt: 'Pas encore demandé', unknown: 'Demandé au moment utile' }[s];
      st.className = 'nt-perm-st s-' + s;
      btn.hidden = s === 'granted' || s === 'denied';
    }
  }
  async function ask(k) {
    try {
      if (k === 'camera' || k === 'microphone') { const st = await navigator.mediaDevices.getUserMedia(k === 'camera' ? { video: true } : { audio: true }); st.getTracks().forEach((t) => t.stop()); }
      else if (k === 'geolocation') await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 }));
      else if (k === 'notifications' && 'Notification' in window) await Notification.requestPermission();
      toast('Autorisation enregistrée');
    } catch (_) { toast('Autorisation refusée ou indisponible ici'); }
  }
  function openSettings() {
    const el = sheet('settings', 'Paramètres', settingsHtml());
    paintPerms(el);
    el.addEventListener('click', (e) => {
      const t = e.target;
      const sw = t.closest('[data-set]');
      if (sw) { const k = sw.dataset.set, on = !settings()[k]; setSetting(k, on); sw.classList.toggle('on', on); sw.setAttribute('aria-checked', on); sw.querySelector('span').textContent = on ? 'Oui' : 'Non'; return; }
      const ts = t.closest('[data-ts]');
      if (ts && ts.closest('.nt-seg')) { setSetting('ts', ts.dataset.ts); ts.parentElement.querySelectorAll('button').forEach((b) => { const on = b === ts; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); return; }
      if (t.closest('[data-test-voice]')) { if (!window.speechSynthesis) return toast('Lecture vocale indisponible sur cet appareil'); const u = new SpeechSynthesisUtterance('Ton livreur est arrivé. Il t’attend devant chez toi.'); u.lang = 'fr-FR'; u.rate = 0.92; speechSynthesis.cancel(); speechSynthesis.speak(u); return; }
      if (t.closest('[data-test-notif]')) { closeSheet(); setTimeout(() => notify(me(), 'arrive', 'Alerte d’essai', 'Voici à quoi ressemble une alerte importante.'), 250); return; }
      const a = t.closest('[data-ask]'); if (a) { ask(a.dataset.ask).then(() => paintPerms(el)); return; }
      if (t.closest('[data-pwd]')) return openPwd();
      if (t.closest('[data-logout]')) return openLogout();
    });
    el.querySelector('[data-volume]').addEventListener('change', (e) => { setSetting('volume', +e.target.value); beep(+e.target.value); });
  }
  function openPwd() {
    const el = sheet('pwd', 'Changer mon mot de passe', `
      <label class="nt-field"><span>Mot de passe actuel</span><input class="input" type="password" autocomplete="current-password" data-p0></label>
      <label class="nt-field"><span>Nouveau mot de passe</span><input class="input" type="password" autocomplete="new-password" data-p1></label>
      <label class="nt-field"><span>Confirme le nouveau mot de passe</span><input class="input" type="password" autocomplete="new-password" data-p2></label>
      <p class="nt-hint">8 caractères minimum, avec des lettres et des chiffres.</p><p class="nt-err" aria-live="polite"></p>`, { back: true, foot: '<button type="button" class="nt-btn big" data-pwd-save>Enregistrer</button>' });
    el._back = openSettings;
    el.querySelector('[data-pwd-save]').addEventListener('click', () => {
      const [a, b, c] = ['p0', 'p1', 'p2'].map((k) => el.querySelector(`[data-${k}]`).value), err = el.querySelector('.nt-err');
      if (!a) err.textContent = 'Indique ton mot de passe actuel.';
      else if (b.length < 8 || !/\d/.test(b) || !/[a-z]/i.test(b)) err.textContent = 'Le nouveau mot de passe est trop faible.';
      else if (b !== c) err.textContent = 'Les deux mots de passe sont différents.';
      else { closeSheet(); toast('Mot de passe modifié'); }
    });
  }
  function openLogout() {
    const el = sheet('logout', 'Me déconnecter', `<p class="nt-big">Tu veux vraiment te déconnecter&nbsp;?</p><p class="nt-hint">Tu pourras te reconnecter avec ton numéro et un code SMS.</p>`,
      { back: true, foot: '<button type="button" class="nt-btn danger big" data-yes>Oui, me déconnecter</button><button type="button" class="nt-btn soft big" data-nt-back>Non, rester connecté</button>' });
    el._back = openSettings;
    el.querySelector('[data-yes]').addEventListener('click', () => { closeSheet(true); MP.store.setRole(null); location.hash = '#/'; });
  }
  function openHelp() {
    const r = me();
    const tips = {
      menagere: ['Pour ajouter des articles : onglet « Liste Magique ».', 'Un article est fini ? Tu reçois une alerte avec deux boutons : remplacer ou retirer.', 'Pour parler au livreur sans donner ton numéro : bouton « Messages ».'],
      boutique: ['Un article manque en rayon ? « Signaler un article fini » prévient le client et le préparateur.', 'Les commandes arrivent dans les notifications.'],
      grossiste: ['« Fin de stock ou fin de lot » prévient les boutiques, les préparateurs et les clients concernés.', 'Les commandes de gros à confirmer sont dans les notifications.'],
      preparateur: ['Valide la commande dès qu’elle est vérifiée : le client est prévenu.', '« Colis prêt » prévient le livreur.'],
      livreur: ['Trois boutons suffisent : « En route », « Je suis arrivé », « Livraison terminée ».', 'Le chat client cache ton numéro.'],
    }[r] || [];
    sheet('help', 'Aide', `<ul class="nt-tips">${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <button type="button" class="nt-btn big" data-call>Appeler l’assistance</button><p class="nt-hint">Du lundi au samedi, de 7 h à 20 h. Appel gratuit.</p>`);
  }

  /* ---------- Boutons d'en-tête : Aide · Messages · Notifications · Paramètres ---------- */
  const SVG = {
    bell: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  };
  function dock(root) {
    const r = me(); if (!r || root.querySelector('.nt-dock')) return;
    const h = root.querySelector('.l-app > header') || root.querySelector('.l-field .top') || root.querySelector('.gm-right') || root.querySelector('.l-desk .dhead');
    if (!h) return;
    const d = document.createElement('div');
    d.className = 'nt-dock';
    d.innerHTML = `<button type="button" class="nt-help" data-nt-help>Aide</button>
      <button type="button" class="nt-icon" data-nt-chats aria-label="Messages">${SVG.chat}</button>
      <button type="button" class="nt-icon" data-nt-open aria-label="Notifications">${SVG.bell}<span class="nt-badge" hidden></span></button>
      <button type="button" class="nt-icon" data-nt-settings aria-label="Paramètres">${SVG.gear}</button>`;
    h.appendChild(d);
    h.classList.add('has-nt-dock');
    paintBadge();
  }
  function paintBadge() {
    const n = mine().filter((x) => !x.read && (!CAT[x.kind] || settings()[CAT[x.kind]])).length;
    document.querySelectorAll('.nt-badge').forEach((b) => { const was = b.textContent; b.hidden = !n; b.textContent = n > 9 ? '9+' : n; if (n && was !== b.textContent) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } });
    document.querySelectorAll('[data-nt-open].nt-icon').forEach((b) => b.setAttribute('aria-label', n ? `Notifications, ${n} non lue${n > 1 ? 's' : ''}` : 'Notifications'));
  }

  /* ---------- Événements ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-nt-open]')) { e.preventDefault(); const b = document.querySelector('.nt-banner'); if (b) b.classList.remove('in'); openPanel(); return; }
    if (t.closest('[data-nt-chats]')) { e.preventDefault(); openChats(); return; }
    if (t.closest('[data-nt-settings]')) { e.preventDefault(); openSettings(); return; }
    if (t.closest('[data-nt-help]')) { e.preventDefault(); openHelp(); return; }
    if (t.closest('[data-call]')) { toast('Appel de l’assistance (démo)'); return; }
    if (t.closest('[data-nt-close-banner]')) { t.closest('.nt-banner').classList.remove('in'); return; }
    if (t.closest('[data-nt-close]')) { closeSheet(); return; }
    if (t.closest('[data-nt-back]')) { const w = document.querySelector('.nt-sheet-wrap'); const fn = w && w._back; closeSheet(true); if (fn) fn(); return; }
    const a = t.closest('[data-nt-act]');
    if (a) {
      e.preventDefault();
      const n = a.dataset.ntId ? all().find((x) => x.id === a.dataset.ntId) : null;
      const b = a.closest('.nt-banner'); if (b) b.classList.remove('in');
      a.classList.add('is-sent');
      run(a.dataset.ntAct, n);
      paintPanel();
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.nt-sheet-wrap')) { e.preventDefault(); closeSheet(); } });
  // synchronisation entre onglets : une notification écrite ailleurs pour mon rôle déclenche l'alerte ici
  addEventListener('storage', (e) => {
    if (e.key !== 'mp.notifs') return;
    const old = new Set((JSON.parse(e.oldValue || '[]')).map((n) => n.id));
    (JSON.parse(e.newValue || '[]')).filter((n) => !old.has(n.id) && n.to === me()).reverse().forEach(arrive);
    paintBadge(); paintPanel();
  });

  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    applyLook();
    if (ROLES.includes(space) && root) { seed(); dock(root); }
  };
  addEventListener('hashchange', () => { closeSheet(true); setTimeout(applyLook); });

  MP.notif = { notify, run, openPanel, openChat, openChats, openSettings, settings, ORDER, mask };
})();
