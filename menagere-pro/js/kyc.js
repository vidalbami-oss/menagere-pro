/* Vérification d'identité (KYC) et plafonds (lutte contre le blanchiment), pour les 5 profils.
   Niveaux :
     1  Téléphone vérifié   code SMS (inscription)
     2  Identité vérifiée   pièce d'identité + selfie avec consigne, validés par l'équipe
     3  Entreprise vérifiée grossiste ou boutique : registre du commerce contrôlé en plus
   Ménage : l'inscription reste sans pièce ; la vérification d'identité est demandée seulement pour dépasser
            les plafonds du niveau 1 (par commande, par mois). Au-dessus du plafond, la commande attend.
   Professionnels : l'étape « Identité » est dans l'inscription (js/inscription.js) ; les versements restent
            bloqués tant que l'identité n'est pas vérifiée.
   Envoi : événement « kyc » vers HQ (js/sync.js), pièces téléversées à part (MP.sync.upload) ;
            rien de lourd n'est gardé sur le téléphone (seulement le statut et les informations saisies).
   Décisions reçues de HQ : kyc (niveau validé), kyc_refus (motif), suspendre / reactiver (message neutre).
   Accès : Paramètres › Vérification d'identité, et automatiquement quand un plafond est atteint.
   Plafonds : MP_CONFIG.kyc.plafonds (mêmes valeurs que HQ, variables KYC_N1_… / KYC_N2_…). */
(function () {
  const MP = window.MP;
  const KEY = 'mp.kyc';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const F = (n) => Number(n || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' F';
  const reduce = () => !!(MP.motion && MP.motion.reduce) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = (window.MP_CONFIG && window.MP_CONFIG.kyc) || {};
  const PLAFONDS = Object.assign({ 1: { commande: 500000, mois: 1000000 }, 2: { commande: 2000000, mois: 6000000 }, 3: { commande: 5000000, mois: 15000000 } }, cfg.plafonds);
  const VERSEMENTS = Object.assign({ 1: 0, 2: 5000000, 3: 25000000 }, cfg.versements);
  const PROFIL = { menagere: 'menage', boutique: 'boutiquier', grossiste: 'grossiste', preparateur: 'preparateur', livreur: 'livreur' };
  const NIVEAU = { 1: 'Téléphone vérifié', 2: 'Identité vérifiée', 3: 'Entreprise vérifiée' };
  const STATUT = { non_commence: 'À faire', en_verification: 'En vérification', verifie: 'Vérifiée', refuse: 'À refaire', suspendu: 'Vérification de sécurité' };
  const PIECES = ['CNI', 'Passeport', 'Carte consulaire', 'Carte de résident', 'Attestation d’identité'];
  const NATIONALITES = ['Ivoirienne', 'Burkinabè', 'Malienne', 'Guinéenne', 'Sénégalaise', 'Nigérienne', 'Togolaise', 'Béninoise', 'Ghanéenne', 'Nigériane', 'Libérienne', 'Française', 'Libanaise', 'Autre'];
  const FONDS = ['Revenus de mon commerce', 'Salaire', 'Épargne personnelle', 'Prêt ou microcrédit', 'Tontine', 'Autre'];
  const GESTES = ['tiens ta pièce d’identité à côté de ton visage', 'lève la main droite à côté de ton visage', 'fais le signe « V » avec ta main'];
  const PRO = ['grossiste', 'boutique', 'preparateur', 'livreur'];

  /* ---------- État local ---------- */
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  // numéro de pièce, naissance, nationalité, PPE, origine des fonds : en mémoire pendant la saisie, jamais dans le stockage du téléphone
  const SENSIBLE = ['pieceNum', 'naissance', 'nationalite', 'expiration', 'ppe', 'ppeFonction', 'fonds'];
  const mem = {};
  const strip = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => !SENSIBLE.includes(k)));
  const saisie = (r) => Object.assign({}, get(r).saisie, mem[r]);
  // nettoyage des téléphones qui ont utilisé une version précédente (données d'identité déjà stockées)
  try {
    const a = all(); let dirty = false;
    Object.keys(a).forEach((r) => { if (a[r] && a[r].saisie && SENSIBLE.some((k) => k in a[r].saisie)) { a[r].saisie = strip(a[r].saisie); dirty = true; } });
    if (dirty) localStorage.setItem(KEY, JSON.stringify(a));
    const ds = JSON.parse(localStorage.getItem('mp.dossiers') || '[]');
    if (ds.some((x) => x && x.data && SENSIBLE.some((k) => k in x.data))) localStorage.setItem('mp.dossiers', JSON.stringify(ds.map((x) => Object.assign({}, x, { data: strip(x.data), relaye: true }))));
    Object.keys(sessionStorage).filter((k) => k.startsWith('mp.ins.')).forEach((k) => { const v = JSON.parse(sessionStorage.getItem(k) || '{}'); if (SENSIBLE.some((f) => f in v)) sessionStorage.setItem(k, JSON.stringify(strip(v))); });
  } catch (_) {}
  const role = () => (MP.store && MP.store.role) || 'menagere';
  function get(r = role()) {
    const k = all()[r] || {};
    const phoneOk = r === 'menagere' ? !!(MP.profil && MP.profil.get().otp) : !!(MP.store && MP.store.isRegistered(r)) || !!k.statut;
    return Object.assign({ niveau: phoneOk ? 1 : 0, statut: 'non_commence' }, k);
  }
  function set(r, patch) { const a = all(); a[r] = Object.assign(get(r), patch, { maj: Date.now() }); try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (_) {} return a[r]; }
  const limits = (r = role()) => { const k = get(r), n = k.statut === 'verifie' ? Math.max(1, k.niveau) : 1; return { niveau: n, ...PLAFONDS[n], versements: VERSEMENTS[n] }; };
  // qui suis-je (téléphone, nom) : profil du ménage ou dernier dossier envoyé par ce professionnel
  function who(r = role()) {
    if (r === 'menagere') { const p = (MP.profil && MP.profil.get()) || {}; return { tel: p.tel || '', nom: [p.prenom, p.nom].filter(Boolean).join(' ') }; }
    let d = {}; try { d = (JSON.parse(localStorage.getItem('mp.dossiers') || '[]').filter((x) => x.profil === PROFIL[r]).pop() || {}).data || {}; } catch (_) {}
    return { tel: String(d.tel || '').replace(/\D/g, ''), nom: d.responsable || d.gerant || [d.prenom, d.nom].filter(Boolean).join(' ') };
  }
  const montant = (v) => +String(v == null ? '' : v).replace(/[^\d]/g, '') || 0;
  function usedThisMonth() {
    const m = new Date().toISOString().slice(0, 7);
    return (MP.store ? MP.store.orders() : []).filter((o) => o.status !== 'attente_verification' && new Date(o.createdAt).toISOString().slice(0, 7) === m).reduce((s, o) => s + montant(o.total), 0);
  }

  /* ---------- Plafonds : contrôle avant une commande (ménage) ---------- */
  function check(amount, r = role()) {
    const k = get(r);
    if (k.statut === 'suspendu') return { ok: false, why: 'suspendu' };
    if (r !== 'menagere') return { ok: true };
    const L = limits(r), used = usedThisMonth();
    if (amount > L.commande) return { ok: false, why: 'commande', L, used };
    if (used + amount > L.mois) return { ok: false, why: 'mois', L, used };
    return { ok: true, L, used };
  }
  if (MP.store) {
    const add = MP.store.addOrder.bind(MP.store);
    MP.store.addOrder = function (o) {
      const c = check(montant(o && o.total));
      if (c.ok) return add(o);
      // au-dessus du plafond ou compte en vérification : la commande attend, rien n'est envoyé au marché
      const held = add(Object.assign({}, o, { status: 'attente_verification' }));
      setTimeout(() => open({ reason: c }), 300);
      return held;
    };
  }

  /* ---------- Feuille « Vérification d'identité » ---------- */
  let files = {}, err = {};
  const field = (k, label, inner, hint) => `<div class="ky-field${err[k] ? ' bad' : ''}" data-k="${k}"><span class="ky-label">${label}</span>${inner}${hint ? `<small class="ky-hint">${hint}</small>` : ''}<p class="ky-err" aria-live="polite">${esc(err[k] || '')}</p></div>`;
  const chipset = (k, opts, cur) => `<div class="ky-chips" role="radiogroup">${opts.map((x) => `<button type="button" role="radio" aria-checked="${cur === x}" class="ky-chip${cur === x ? ' on' : ''}" data-chip="${k}" data-val="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  const pick = (k, label, capture, hint) => field(k, label, files[k] ? `<div class="ky-file"><img src="${files[k].url}" alt=""><span><b>Ajoutée</b><small>${esc(files[k].name)}</small></span><button type="button" class="ky-link" data-rm="${k}">Changer</button></div>`
    : `<div class="ky-pick"><label class="nt-btn ky-cap">📷 Prendre la photo<input type="file" accept="image/*" capture="${capture}" data-file="${k}" hidden></label><label class="nt-btn soft">Galerie<input type="file" accept="image/*" data-file="${k}" hidden></label></div>`, hint);

  function ring(k) {
    const n = k.statut === 'verifie' ? k.niveau : Math.max(0, Math.min(1, k.niveau)), max = role() === 'grossiste' || role() === 'boutique' ? 3 : 2;
    return `<div class="ky-levels" aria-label="Niveau ${n} sur ${max}">${[1, 2, 3].slice(0, max).map((i) => `<div class="ky-lv${i <= n ? ' ok' : ''}${i === n + 1 && k.statut === 'en_verification' ? ' wait' : ''}"><i>${i <= n ? '✓' : i}</i><span>${NIVEAU[i]}</span></div>`).join('')}</div>`;
  }
  function limitsHtml(r) {
    const L = limits(r);
    if (r === 'menagere') { const used = usedThisMonth(); return `<div class="ky-limits"><div><span>Par commande</span><b>${F(L.commande)}</b></div><div><span>Ce mois-ci</span><b>${F(used)} / ${F(L.mois)}</b><i class="ky-bar"><em style="transform:scaleX(${Math.min(1, used / L.mois)})"></em></i></div></div>`; }
    return `<div class="ky-limits"><div><span>Versements de tes gains</span><b>${L.versements ? `jusqu’à ${F(L.versements)} par mois` : 'bloqués jusqu’à la vérification'}</b></div></div>`;
  }
  function html(opts = {}) {
    const r = role(), k = get(r), d = saisie(r);
    const reason = opts.reason;
    const top = reason ? `<div class="ky-alert">${reason.why === 'suspendu' ? '<b>Commande en attente</b><span>Ton compte fait l’objet d’une vérification de sécurité. L’équipe te contacte très vite.</span>'
      : `<b>Commande en attente : plafond atteint</b><span>${reason.why === 'commande' ? `Au niveau actuel, une commande ne peut pas dépasser ${F(reason.L.commande)}.` : `Au niveau actuel, tu peux commander jusqu’à ${F(reason.L.mois)} par mois (déjà ${F(reason.used)}).`} Vérifie ton identité pour aller plus loin.</span>`}</div>` : '';
    const head = `${top}<div class="ky-head"><div><p class="ky-eyebrow">Ton niveau</p><h3>${esc(NIVEAU[k.statut === 'verifie' ? k.niveau : 1])}</h3></div><span class="ky-st s-${k.statut}">${STATUT[k.statut]}</span></div>${ring(k)}${limitsHtml(r)}`;
    if (k.statut === 'suspendu') return head + '<p class="ky-p">Ton compte fait l’objet d’une vérification de sécurité. Les commandes et les versements reprennent dès qu’elle est terminée. L’équipe te contacte.</p>';
    if (k.statut === 'en_verification') return head + `<div class="ky-done"><b>Dossier envoyé ${k.soumisLe ? 'le ' + new Date(k.soumisLe).toLocaleDateString('fr-FR') : ''}</b><span>L’équipe vérifie ta pièce et ton selfie. Tu reçois une notification dès que c’est fait.</span></div>`;
    if (k.statut === 'verifie') return head + `<p class="ky-p">Merci ! Ton identité est vérifiée${k.niveau >= 3 ? ' et ton entreprise aussi' : ''}.</p>`;
    const geste = d.geste || (d.geste = GESTES[Math.floor(Math.random() * GESTES.length)]);
    set(r, { saisie: strip(d) });
    return head + (k.statut === 'refuse' ? `<div class="ky-alert"><b>À refaire</b><span>${esc(k.motif || 'Une information n’a pas pu être vérifiée.')}</span></div>` : '') + `
      <p class="ky-p">${r === 'menagere' ? 'Facultatif tant que tu restes sous les plafonds. Deux minutes suffisent.' : 'Obligatoire pour recevoir tes gains.'} Tes informations sont vues seulement par l’équipe de vérification.</p>
      <form class="ky-form" novalidate>
        <div class="ky-two">${field('naissance', 'Date de naissance', `<input class="input" type="date" name="naissance" value="${esc(d.naissance)}" max="${new Date().toISOString().slice(0, 10)}">`)}
          ${field('nationalite', 'Nationalité', `<select class="input" name="nationalite"><option value="">Choisir…</option>${NATIONALITES.map((x) => `<option${d.nationalite === x ? ' selected' : ''}>${x}</option>`).join('')}</select>`)}</div>
        ${field('pieceType', 'Pièce d’identité', chipset('pieceType', PIECES, d.pieceType))}
        <div class="ky-two">${field('pieceNum', 'Numéro de la pièce', `<input class="input" name="pieceNum" value="${esc(d.pieceNum)}" autocomplete="off" placeholder="CI 0012 3456 78">`)}
          ${field('expiration', 'Valable jusqu’au', `<input class="input" type="date" name="expiration" value="${esc(d.expiration)}">`)}</div>
        ${pick('piece', 'Photo de la pièce (recto)', 'environment', 'Posée à plat, les 4 coins visibles, sans reflet.')}
        ${pick('selfie', 'Selfie de vérification', 'user', `Consigne : <b>${esc(geste)}</b>. Visage bien éclairé, sans lunettes de soleil.`)}
        ${field('ppe', 'Toi ou un proche, exercez-vous une fonction publique importante ?', chipset('ppe', ['Non', 'Oui, moi', 'Oui, un proche'], d.ppe), 'Ministre, député, maire, magistrat, dirigeant d’une entreprise publique, officier supérieur…')}
        ${d.ppe && d.ppe !== 'Non' ? field('ppeFonction', 'Quelle fonction ?', `<input class="input" name="ppeFonction" value="${esc(d.ppeFonction)}">`) : ''}
        ${PRO.includes(r) && r !== 'livreur' && r !== 'preparateur' ? field('fonds', 'Origine principale de ton argent', `<select class="input" name="fonds"><option value="">Choisir…</option>${FONDS.map((x) => `<option${d.fonds === x ? ' selected' : ''}>${x}</option>`).join('')}</select>`) : ''}
        ${field('consent', '', `<label class="ky-check"><input type="checkbox" name="consent" ${d.consent ? 'checked' : ''}><span>J’accepte que Ménagère Pro vérifie mon identité et conserve ces informations le temps exigé par la réglementation contre le blanchiment d’argent.</span></label>`)}
      </form>`;
  }
  function validate(d) {
    const e = {}, today = new Date().toISOString().slice(0, 10);
    if (!d.naissance) e.naissance = 'Indique ta date de naissance';
    else { const a = (Date.now() - new Date(d.naissance)) / 31557600000; if (a < 18) e.naissance = 'Il faut avoir 18 ans ou plus'; else if (a > 110) e.naissance = 'Date à vérifier'; }
    if (!d.nationalite) e.nationalite = 'Choisis ta nationalité';
    if (!d.pieceType) e.pieceType = 'Choisis ta pièce';
    if (String(d.pieceNum || '').replace(/[^A-Za-z0-9]/g, '').length < 5) e.pieceNum = 'Numéro trop court';
    if (!d.expiration) e.expiration = 'Indique la date de validité'; else if (d.expiration < today) e.expiration = 'Pièce expirée : utilise une pièce valide';
    if (!files.piece) e.piece = 'Ajoute la photo de ta pièce';
    if (!files.selfie) e.selfie = 'Ajoute ton selfie';
    if (!d.ppe) e.ppe = 'Choisis une réponse'; else if (d.ppe !== 'Non' && !String(d.ppeFonction || '').trim()) e.ppeFonction = 'Indique la fonction';
    if (['grossiste', 'boutique'].includes(role()) && !d.fonds) e.fonds = 'Choisis une réponse';
    if (!d.consent) e.consent = 'Coche la case pour envoyer';
    return e;
  }
  async function submit(wrap, btn) {
    const r = role(), d = saisie(r);
    // le HQ refuse une vérification d'identité sans numéro vérifié par SMS (session de l'appareil)
    if (MP.sync && MP.sync.enabled && MP.sync.telVerified && !MP.sync.telVerified()) { MP.toast && MP.toast('Pour vérifier ton identité, confirme d’abord ton numéro par SMS (inscription avec un code SMS).'); return; }
    err = validate(d);
    if (Object.keys(err).length) { paint(wrap); const b = wrap.querySelector('.ky-field.bad'); if (b) { b.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' }); b.classList.add('shake'); } return; }
    btn.disabled = true; btn.textContent = 'Envoi en cours…';
    const me = who(r), ids = {};
    if (MP.sync && MP.sync.enabled && MP.sync.upload) {
      const ref = 'kyc-' + PROFIL[r] + '-' + Date.now().toString(36);
      for (const [k, f] of Object.entries(files)) { try { const id = await MP.sync.upload(f.blob, { ref, label: k === 'piece' ? 'Pièce d’identité (KYC)' : 'Selfie (KYC)' }); if (id) ids[k] = id; } catch (_) {} }
    }
    if (MP.sync && MP.sync.emit) MP.sync.emit('kyc', { profil: PROFIL[r], tel: me.tel, nom: me.nom, naissance: d.naissance, nationalite: d.nationalite, pieceType: d.pieceType, pieceNum: d.pieceNum, expiration: d.expiration, ppe: d.ppe, ppeFonction: d.ppe !== 'Non' ? d.ppeFonction : '', fonds: d.fonds || '', geste: d.geste, consentement: true, fichiersIds: ids });
    Object.values(files).forEach((f) => URL.revokeObjectURL(f.url)); files = {};
    // on ne garde pas le numéro de pièce sur le téléphone une fois envoyé
    delete mem[r];
    set(r, { statut: 'en_verification', soumisLe: Date.now(), saisie: { pieceType: d.pieceType }, motif: '' });
    paint(wrap); MP.toast && MP.toast('Dossier d’identité envoyé');
  }
  function paint(wrap, opts) {
    const body = wrap.querySelector('.nt-sheet-body'), y = body.scrollTop;
    body.innerHTML = html(opts || wrap._opts);
    body.scrollTop = y;
    const k = get(), foot = wrap.querySelector('.nt-sheet-foot');
    const can = ['non_commence', 'refuse'].includes(k.statut);
    foot.innerHTML = can ? '<button type="button" class="nt-btn big" data-ky-send>Envoyer pour vérification</button>' : '<button type="button" class="nt-btn big soft" data-ky-close>Fermer</button>';
  }
  function open(opts = {}) {
    document.querySelectorAll('.nt-sheet-wrap').forEach((x) => x.remove());
    err = {};
    const host = document.querySelector('.device') || document.body;
    const wrap = document.createElement('div');
    wrap.className = 'nt-sheet-wrap ky' + (host === document.body ? ' is-fixed' : '');
    wrap._opts = opts;
    wrap.innerHTML = `<div class="nt-veil" data-ky-close></div>
      <section class="nt-sheet" role="dialog" aria-modal="true" aria-labelledby="ky-h" tabindex="-1">
        <header class="nt-sheet-head"><h2 id="ky-h">Vérification d’identité</h2><button type="button" class="nt-round" data-ky-close aria-label="Fermer">×</button></header>
        <div class="nt-sheet-body"></div><footer class="nt-sheet-foot"></footer></section>`;
    host.appendChild(wrap);
    paint(wrap, opts);
    requestAnimationFrame(() => { wrap.classList.add('in'); wrap.querySelector('.nt-sheet').focus({ preventScroll: true }); });
    const close = () => { Object.values(files).forEach((f) => URL.revokeObjectURL(f.url)); files = {}; if (reduce()) wrap.remove(); else { wrap.classList.remove('in'); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220); } };
    const saveField = (name, val) => {
      const r = role();
      if (SENSIBLE.includes(name)) mem[r] = Object.assign({}, mem[r], { [name]: val });
      else set(r, { saisie: Object.assign({}, strip(get(r).saisie), { [name]: val }) });
      if (err[name]) { delete err[name]; }
    };
    wrap.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-ky-close]')) { close(); return; }
      if (t.closest('[data-ky-send]')) { submit(wrap, t.closest('[data-ky-send]')); return; }
      const c = t.closest('[data-chip]'); if (c) { saveField(c.dataset.chip, c.dataset.val); paint(wrap); return; }
      const rm = t.closest('[data-rm]'); if (rm) { URL.revokeObjectURL(files[rm.dataset.rm].url); delete files[rm.dataset.rm]; paint(wrap); }
    });
    wrap.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.file) { const f = t.files[0]; if (!f) return; if (!/^image\//.test(f.type)) { err[t.dataset.file] = 'Choisis une photo'; paint(wrap); return; } if (f.size > 15 * 1048576) { err[t.dataset.file] = 'Photo trop lourde (15 Mo maximum)'; paint(wrap); return; } files[t.dataset.file] = { blob: f, name: f.name || 'photo', url: URL.createObjectURL(f) }; delete err[t.dataset.file]; paint(wrap); return; }
      if (t.name) { saveField(t.name, t.type === 'checkbox' ? t.checked : t.value); if (t.tagName === 'SELECT' || t.type === 'checkbox' || t.type === 'date') paint(wrap); }
    });
    wrap.addEventListener('input', (e) => { const t = e.target; if (t.name && t.type !== 'checkbox' && t.type !== 'date') saveField(t.name, t.value); });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
  }

  /* ---------- Paramètres ---------- */
  function settingsHtml(r = role()) {
    if (!PROFIL[r]) return '';
    const k = get(r), n = k.statut === 'verifie' ? k.niveau : 1;
    return `<section class="nt-group"><h3>Vérification d’identité</h3>
      <p class="nt-hint">Niveau ${n} · ${NIVEAU[n]} · <b>${STATUT[k.statut]}</b></p>
      <button type="button" class="nt-btn big${k.statut === 'verifie' ? ' soft' : ''}" data-kyc-open>${k.statut === 'verifie' ? 'Voir mon niveau et mes plafonds' : k.statut === 'en_verification' ? 'Suivre ma vérification' : 'Vérifier mon identité'}</button></section>`;
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-kyc-open]')) { e.preventDefault(); open(); } });

  /* ---------- Décisions reçues de HQ (js/sync.js) ---------- */
  function apply(r, d) {
    const n = MP.notif && MP.notif.notify;
    if (d.action === 'kyc') { set(r, { statut: 'verifie', niveau: +d.niveau || 2, motif: '' }); n && n(r, 'validee', 'Identité vérifiée', +d.niveau >= 3 ? 'Ton entreprise est vérifiée : plafonds étendus.' : 'Merci ! Tes plafonds sont relevés.'); }
    else if (d.action === 'kyc_refus') { set(r, { statut: 'refuse', motif: d.reason || '' }); n && n(r, 'rupture', 'Vérification d’identité à refaire', d.reason || 'Une information n’a pas pu être vérifiée.'); }
    else if (d.action === 'suspendre') { set(r, { statut: 'suspendu' }); n && n(r, 'rupture', 'Vérification de sécurité', d.reason || 'L’équipe te contacte très vite.'); }
    else if (d.action === 'reactiver') { set(r, { statut: d.statut || 'en_verification', niveau: +d.niveau || get(r).niveau }); n && n(r, 'validee', 'Compte réactivé', 'Tu peux de nouveau utiliser l’application normalement.'); }
  }
  // à l'inscription d'un professionnel : l'étape « Identité » vaut envoi du dossier d'identité
  function fromInscription(r, data) { if (data && data.pieceNum) set(r, { statut: 'en_verification', niveau: 1, soumisLe: Date.now(), saisie: { pieceType: data.pieceType } }); }

  MP.kyc = { get, limits, check, open, settingsHtml, apply, fromInscription, NIVEAU, PIECES, NATIONALITES, FONDS, GESTES };
})();
