/* Ménagère Pro HQ · interface : navigation, 7 espaces de pilotage, modales d'inspection et de décision.
   Lecture seule de PL.db ; chaque événement (app, simulation, décision) déclenche PL.emit('change')
   et la vue courante se redessine sans rechargement (regroupé toutes les 250 ms). */
(function () {
  const PL = window.PL, db = () => PL.db;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const F = (n) => Number(n || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' F';
  const hm = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
  const RL = PL.ROLE_LABEL;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fresh = new Set(), BOOT = Date.now();

  const VIEWS = [
    { id: 'overview', label: 'Vue d’ensemble', icon: '◎' },
    { id: 'grossistes', label: 'Grossistes', icon: '▦', profil: 'grossiste' },
    { id: 'boutiques', label: 'Boutiques', icon: '⌂', profil: 'boutiquier' },
    { id: 'menages', label: 'Ménages', icon: '♥', profil: 'menage' },
    { id: 'preparateurs', label: 'Préparateurs', icon: '✋', profil: 'preparateur' },
    { id: 'livreurs', label: 'Livreurs', icon: '➜', profil: 'livreur' },
    { id: 'conformite', label: 'Conformité KYC · AML', icon: '⚖' },
    { id: 'operateurs', label: 'Opérateurs', icon: '☰' },
  ];
  const TYPES = [['*', 'Tout'], ['inscription', 'Inscriptions'], ['commande', 'Commandes'], ['rupture', 'Ruptures'], ['dispo', 'Disponibilités'], ['chat', 'Chat'], ['liste_magique', 'Listes'], ['sonnerie', 'Accusés'], ['decision', 'Décisions']];
  let view = (location.hash.slice(2) || 'overview').split('/')[0], tab = {}, query = '', paused = false, roleFilter = '*', typeFilter = '*', modeFilter = '*', missed = 0;
  const operator = () => (PL.mode === 'backend' && PL.me ? PL.me.nom : localStorage.getItem('pl.operator') || (db().operateurs[0] || {}).nom || 'Opérateur');
  const backend = () => PL.mode === 'backend';
  const can = (perm, profil) => PL.can(perm, profil);
  // espaces visibles : périmètre de l'opérateur (le serveur filtre aussi les données)
  const viewAllowed = (v) => !backend() || (v.profil ? PL.inScope(v.profil) : v.id === 'conformite' ? can('aml.lire') || can('kyc.lire') : v.id !== 'operateurs' || can('audit.lire') || can('operateurs.gerer'));
  const ESPACES = { '*': 'Tous', grossiste: 'Grossistes', boutiquier: 'Boutiques', menage: 'Ménages', preparateur: 'Préparateurs', livreur: 'Livreurs' };
  const ROLE_CODES = [['superviseur', 'Superviseure'], ['validation', 'Validation des dossiers'], ['support', 'Support et chat'], ['logistique', 'Logistique et livraisons'], ['conformite', 'Conformité (KYC · AML)'], ['lecture', 'Lecture seule']];

  /* ---------- Coquille ---------- */
  function shell() {
    document.body.innerHTML = `
      <a class="pl-skip" href="#pl-view">Aller au contenu</a>
      <div class="pl-net" hidden role="status"></div>
      <div class="pl">
        <aside class="pl-side">
          <div class="pl-brand"><img src="assets/logo.svg" alt="Ménagère Pro"><span>HQ · Pilotage interne</span></div>
          <nav class="pl-nav" aria-label="Espaces de pilotage">${VIEWS.filter(viewAllowed).map((v) => `<a href="#/${v.id}" data-view="${v.id}"><span class="pl-ni" aria-hidden="true">${v.icon}</span><span>${v.label}</span><b class="pl-count" hidden></b></a>`).join('')}</nav>
          <div class="pl-side-foot"><button class="pl-install" data-install hidden>⬇ Installer l’application</button><p>Usage interne · données sensibles</p><p>Toutes les décisions sont tracées.</p></div>
        </aside>
        <div class="pl-main">
          <header class="pl-top">
            <div class="pl-search"><input type="search" placeholder="Rechercher (touche /) : nom, commande, commune…" aria-label="Rechercher" autocomplete="off"></div>
            <div class="pl-link" data-link role="status"><i></i><span>Connexion…</span></div>
            <label class="pl-sim" ${PL.mode === 'backend' ? 'hidden' : ''}><input type="checkbox" ${(window.PILOTAGE_CONFIG || {}).simulation ? 'checked' : ''}><span>Simulation</span></label>
            ${PL.mode === 'backend' && PL.me ? `<div class="pl-user"><span class="pl-user-av" aria-hidden="true">${esc(PL.me.nom.split(/\s+/).map((x) => x[0]).join('').slice(0, 2))}</span><span><b>${esc(PL.me.nom)}</b><small>${esc(PL.me.roleLabel || PL.me.role)}</small></span><button class="pl-mini" data-logout>Se déconnecter</button></div>`
              : `<label class="pl-op">Opérateur <select>${db().operateurs.filter((o) => o.actif).map((o) => `<option${o.nom === operator() ? ' selected' : ''}>${esc(o.nom)}</option>`).join('')}</select></label>`}
          </header>
          ${PL.mode === 'demo' ? `<div class="pl-demo" role="status"><b>Mode démo</b> · ${esc(PL.demoWhy || 'données simulées')} : rien n’est enregistré ni envoyé à l’application. <a href="./">Réessayer la connexion</a></div>` : ''}
          <div class="pl-update" hidden><span>Une nouvelle version de HQ est prête.</span><button class="pl-btn sm" data-update>Mettre à jour</button></div>
          <main class="pl-view" id="pl-view" tabindex="-1"></main>
        </div>
      </div>
      <div class="pl-modal-wrap" hidden><div class="pl-veil" data-close></div><div class="pl-modal" role="dialog" aria-modal="true" tabindex="-1"></div></div>
      <div class="pl-toasts" aria-live="polite"></div>`;
  }

  /* ---------- Petits composants ---------- */
  const chip = (s) => `<span class="pl-chip s-${s}">${{ en_attente: 'En attente', valide: 'Validé', refuse: 'Refusé', pieces: 'Pièce demandée' }[s] || PL.STATUT[s] || s}</span>`;
  const src = (s) => s === 'app' ? '<span class="pl-src app">App</span>' : s === 'pilotage' ? '<span class="pl-src op">HQ</span>' : '<span class="pl-src sim">Simulation</span>';
  const kpi = (label, value, sub, tone = '', go = '') => `<${go ? `a href="${go}"` : 'div'} class="pl-kpi ${tone}"><span>${label}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ''}</${go ? 'a' : 'div'}>`;
  const tabs = (id, list) => `<div class="pl-tabs" role="tablist">${list.map(([k, l, n]) => `<button role="tab" aria-selected="${(tab[id] || list[0][0]) === k}" class="${(tab[id] || list[0][0]) === k ? 'on' : ''}" data-tab="${id}:${k}">${l}${n != null ? ` <b>${n}</b>` : ''}</button>`).join('')}</div>`;
  const cur = (id, def) => tab[id] || def;
  const match = (...xs) => !query || xs.join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(query);
  const MODE_ICON = { write: '✎', photo: '◉', scan: '⌗', voice: '◖' };
  const modeChip = (m) => m ? `<span class="pl-mode m-${m}">${MODE_ICON[m] || ''} ${PL.MODE[m] || m}</span>` : '<span class="pl-muted">—</span>';
  /* ---------- États : chargement, erreur ---------- */
  const skeletonHtml = () => `<div class="pl-head"><h1>Chargement…</h1><p>Lecture des données du serveur HQ.</p></div>
    <div class="pl-kpis" aria-busy="true">${'<div class="pl-kpi pl-skel"><span></span><b></b><small></small></div>'.repeat(6)}</div>
    <section class="pl-card pl-skel-card" aria-hidden="true"><span></span><span></span><span></span><span></span></section>`;
  const errorHtml = (msg, inline) => `<div class="pl-error${inline ? ' inline' : ''}" role="alert"><b>${inline ? 'Données peut-être incomplètes' : 'Données indisponibles'}</b><span>${esc(msg)}</span><button class="pl-btn sm" data-retry>Réessayer</button></div>`;
  /* ---------- Export CSV de chaque tableau (données affichées, filtres compris) ---------- */
  function addCsvButtons(root) {
    root.querySelectorAll('.pl-card').forEach((card) => {
      if (!card.querySelector('.pl-table') || card.querySelector('[data-csv]')) return;
      const head = card.querySelector('.pl-card-head') || card;
      head.insertAdjacentHTML('beforeend', '<button class="pl-mini" data-csv aria-label="Exporter ce tableau en CSV">⤓ CSV</button>');
    });
  }
  function exportCsv(card) {
    const t = card.querySelector('.pl-table'); if (!t) return;
    const cell = (c) => '"' + c.textContent.replace(/\s+/g, ' ').trim().replace(/"/g, '""') + '"';
    const rows = [...t.querySelectorAll('tr')].map((tr) => [...tr.children].filter((c) => !c.querySelector('button')).map(cell).join(';'));
    const name = ((card.querySelector('h2') || {}).textContent || 'export').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `menagere-pro-${name}-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`${rows.length - 1} ligne${rows.length > 2 ? 's' : ''} exportée${rows.length > 2 ? 's' : ''}`, 'ok');
  }
  PL.exportCsv = exportCsv;
  /* ---------- Graphique : commandes et volume des 7 derniers jours (données du serveur) ---------- */
  const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  function weekChart(list) {
    const d0 = dayStart(Date.now()), days = [...Array(7)].map((_, i) => d0 - (6 - i) * 86400000);
    const data = days.map((d) => { const o = list.filter((x) => x.at >= d && x.at < d + 86400000); return { d, n: o.length, v: o.reduce((s, x) => s + (x.montant || 0), 0) }; });
    const max = Math.max(1, ...data.map((x) => x.v)), total = data.reduce((s, x) => s + x.n, 0);
    if (!total) return '<p class="pl-empty">Aucune commande sur les 7 derniers jours.</p>';
    const W = 560, H = 140, bw = 52, gap = (W - 7 * bw) / 6;
    return `<svg class="pl-chart" viewBox="0 0 ${W} ${H + 34}" role="img" aria-label="Volume des commandes par jour sur 7 jours">${data.map((x, i) => {
      const h = Math.round((x.v / max) * H), xx = Math.round(i * (bw + gap));
      const lab = new Date(x.d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
      return `<g><title>${lab} : ${x.n} commande${x.n > 1 ? 's' : ''}, ${F(x.v)}</title><rect x="${xx}" y="${H - h}" width="${bw}" height="${Math.max(h, x.v ? 2 : 0)}" rx="6" class="${i === 6 ? 'today' : ''}"></rect><text x="${xx + bw / 2}" y="${H + 14}" text-anchor="middle">${lab}</text><text x="${xx + bw / 2}" y="${H + 29}" text-anchor="middle" class="n">${x.n}</text></g>`;
    }).join('')}</svg>`;
  }

  function table(cols, rows, empty = 'Rien à afficher.') {
    if (!rows.length) return `<p class="pl-empty">${query ? `Aucun résultat pour « ${esc(query)} ».` : empty}</p>`;
    return `<div class="pl-table-wrap"><table class="pl-table"><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  }
  const pending = (p) => db().dossiers.filter((d) => (!p || d.profil === p) && (d.statut === 'en_attente' || d.statut === 'pieces'));

  /* Registre du commerce (facultatif) : badge explicite */
  function rcBadge(d) {
    if (d.rccm && d.rccmVerifie) return '<span class="pl-rc ok">✓ RC Vérifié</span>';
    if (d.rccm) return '<span class="pl-rc todo">RC à vérifier</span>';
    return '<span class="pl-rc none">Sans RC · contrôle localisation</span>';
  }

  function feedHtml(limit = 40, filter) {
    const items = db().feed.filter((e) => (!filter || filter(e)) && (roleFilter === '*' || (RL[e.role] || '') === roleFilter) && (typeFilter === '*' || e.type === typeFilter) && match(e.title, e.text)).slice(0, limit);
    if (!items.length) return '<p class="pl-empty">Aucun événement pour ces filtres.</p>';
    return `<ol class="pl-feed">${items.map((e) => `<li class="t-${e.type}${fresh.has(e.id) ? ' fresh' : ''}"><time datetime="${new Date(e.at).toISOString()}">${hm(e.at)}</time><span class="pl-dot" aria-hidden="true"></span><div><b>${esc(e.title)}</b><p>${esc(e.text)}</p></div><span class="pl-who">${esc(RL[e.role] || '—')}</span>${src(e.source)}${e.ref && db().dossiers.some((d) => d.id === e.ref) ? `<button class="pl-mini" data-open="${e.ref}">Examiner</button>` : ''}</li>`).join('')}</ol>`;
  }

  /* ---------- Vues ---------- */
  const V = {};
  V.overview = () => {
    const c = db().commandes, act = c.filter((o) => o.statut !== 'livree');
    const pend = pending().sort((a, b) => a.at - b.at);
    const today = dayStart(Date.now()), cToday = c.filter((o) => o.at >= today);
    return `<div class="pl-head"><h1>Tour de contrôle</h1><p>Tout ce qui se passe dans l’application, en direct.</p></div>
      <div class="pl-kpis">
        ${kpi('Commandes actives', act.length, `${cToday.filter((o) => o.statut === 'livree').length} livrées aujourd’hui`)}
        ${kpi('Dossiers à valider', pend.length, `${pend.filter((d) => Date.now() - d.at > 3600000).length} depuis plus d’1 h`, pend.length ? 'warn' : '')}
        ${kpi('Articles finis', db().ruptures.filter((r) => r.at > today).length, `${db().ruptures.reduce((s, r) => s + r.acceptes, 0)} remplacements acceptés`, 'alert', '#/grossistes')}
        ${kpi('Livreurs en course', new Set(c.filter((o) => ['en_route', 'arrive'].includes(o.statut)).map((o) => o.livreur)).size, `${c.filter((o) => o.statut === 'prete').length} colis prêts au retrait`, '', '#/livreurs')}
        ${kpi('Volume du jour', F(cToday.reduce((s, o) => s + (o.montant || 0), 0)), `${cToday.length} commande${cToday.length > 1 ? 's' : ''} aujourd’hui`)}
        ${kpi('Appareils connectés', PL.link.status === 'live' ? PL.link.app : '—', PL.link.status === 'live' ? `temps réel · ${PL.link.transport.toUpperCase()}` : 'relais non connecté')}
      </div>
      <div class="pl-grid2">
        <section class="pl-card"><div class="pl-card-head"><h2>Flux en direct</h2>
          <div class="pl-feed-tools"><select data-rolefilter aria-label="Filtrer par rôle"><option value="*">Tous les rôles</option>${['Ménage', 'Boutique', 'Grossiste', 'Préparateur', 'Livreur'].map((r) => `<option${roleFilter === r ? ' selected' : ''}>${r}</option>`).join('')}</select>
          <button class="pl-mini${paused ? ' on' : ''}" data-pause aria-pressed="${paused}">${paused ? `▶ Reprendre${missed ? ` · ${missed} nouveau${missed > 1 ? 'x' : ''}` : ''}` : '❚❚ Pause'}</button></div></div>
          <div class="pl-filters" role="toolbar" aria-label="Type d’événement">${TYPES.map(([k, l]) => `<button class="pl-filter${typeFilter === k ? ' on' : ''}" data-type="${k}" aria-pressed="${typeFilter === k}">${l}</button>`).join('')}</div>
          <div data-live>${feedHtml(40)}</div></section>
        <section class="pl-card"><div class="pl-card-head"><h2>File des validations</h2><span class="pl-muted">${pend.length} en attente</span></div>
          ${pend.length ? `<ul class="pl-queue">${pend.slice(0, 8).map((d) => `<li><span class="pl-badge p-${d.profil}">${RL[d.profil]}</span><div><b>${esc(d.nom)}</b><small>${esc(d.commune || '')} · ${ago(d.at)}${d.statut === 'pieces' ? ' · pièce demandée' : ''}</small></div>${d.profil === 'grossiste' ? rcBadge(d) : ''}<button class="pl-btn sm" data-open="${d.id}">Examiner</button></li>`).join('')}</ul>` : '<p class="pl-empty">Aucun dossier en attente. 🎉</p>'}</section>
      </div>
      <section class="pl-card"><div class="pl-card-head"><h2>Commandes · 7 derniers jours</h2><span class="pl-muted">${F(c.filter((o) => o.at >= today - 6 * 86400000).reduce((s, o) => s + (o.montant || 0), 0))}</span></div>${weekChart(c)}</section>
      ${accusesHtml()}
      <section class="pl-card"><div class="pl-card-head"><h2>Commandes actives</h2></div>${ordersTable(act)}</section>`;
  };
  /* Accusés de réception : la commande a-t-elle bien été vue par la boutique, le grossiste, le préparateur, le livreur ? */
  function accusesHtml() {
    const A = (db().accuses || []).filter((a) => match(a.commande, RL[a.role]));
    const sans = A.filter((a) => a.statut === 'sans_reponse').length, ok = A.filter((a) => a.statut === 'acceptee');
    const moy = ok.length ? Math.round(ok.reduce((s, a) => s + (a.delaiS || 0), 0) / ok.length) : null;
    return `<section class="pl-card pl-acc"><div class="pl-card-head"><h2>Accusés de réception</h2><span class="pl-muted">${ok.length} acceptées${moy != null ? ` · ${moy} s en moyenne` : ''}${sans ? ` · <b class="pl-bad">${sans} sans réponse</b>` : ''}</span></div>
      ${A.length ? `<ul class="pl-acc-list">${A.slice(0, 10).map((a) => `<li class="a-${a.statut}"><span class="pl-badge p-${a.role === 'boutique' ? 'boutiquier' : a.role}">${RL[a.role]}</span><b>Commande ${esc(a.commande)}</b><span class="pl-acc-st">${PL.ACCUSE[a.statut]}${a.delaiS != null && a.statut !== 'sonne' ? ` · ${Math.round(a.delaiS)} s` : ''}</span><time>${ago(a.at)}</time></li>`).join('')}</ul>` : '<p class="pl-empty">Aucune sonnerie de commande pour le moment.</p>'}</section>`;
  }
  function ordersTable(list) {
    return table(['Commande', 'Client', 'Quartier', 'Montant', 'Statut', 'Préparateur', 'Livreur', 'Depuis'],
      list.filter((o) => match(o.id, o.client, o.quartier, o.livreur, o.preparateur)).map((o) => `<tr><td class="mono">${esc(o.id)}</td><td>${esc(o.client)}</td><td>${esc(o.quartier)}</td><td>${F(o.montant)}</td><td>${chip(o.statut)}</td><td>${esc(o.preparateur)}</td><td>${esc(o.livreur)}</td><td>${ago(o.at)}</td></tr>`), 'Aucune commande active.');
  }
  function dossierTable(profil, cols, row) {
    const list = db().dossiers.filter((d) => d.profil === profil && match(d.nom, d.commune, d.tel, d.responsable, d.email, d.ville));
    return table([...cols, 'Statut', 'Reçu', ''], list.map((d) => `<tr class="${d.statut === 'en_attente' ? 'is-pending' : ''}">${row(d)}<td>${chip(d.statut)}</td><td>${ago(d.at)} ${src(d.source)}</td><td><button class="pl-btn sm${d.statut === 'en_attente' ? '' : ' ghost'}" data-open="${d.id}">${d.statut === 'en_attente' ? 'Examiner' : 'Voir'}</button></td></tr>`), 'Aucun dossier.');
  }
  function ruptTable(from) {
    return table(['Heure', 'Signalé par', 'Article fini', 'Remplacement', 'Suivi des clients', ''], db().ruptures.filter((r) => (!from || r.from === from) && match(r.item, r.auteur, r.repl)).map((r) => {
      const wait = Math.max(0, r.touches - r.acceptes - r.retires), tot = Math.max(1, r.touches);
      const st = !r.repl ? '<span class="pl-chip s-refuse">Sans remplacement</span>' : wait ? '<span class="pl-chip s-en_attente">Réponses en cours</span>' : '<span class="pl-chip s-valide">Suivi terminé</span>';
      return `<tr><td>${hm(r.at)}</td><td>${esc(r.auteur)}</td><td><b>${esc(r.item)}</b></td><td>${r.repl ? esc(r.repl) : '—'}<br>${st}</td>
        <td><div class="pl-split" role="img" aria-label="${r.acceptes} acceptés, ${r.retires} retirés, ${wait} sans réponse"><i class="a" style="--w:${(r.acceptes / tot) * 100}%"></i><i class="r" style="--w:${(r.retires / tot) * 100}%"></i></div><small>${r.acceptes} acceptés · ${r.retires} retirés · ${wait} en attente · ${r.touches} prévenus</small></td>
        <td><button class="pl-mini" data-alert="${r.id}">Relancer</button></td></tr>`;
    }), 'Aucune fin de stock signalée.');
  }

  V.grossistes = () => {
    const t = cur('g', 'inscr');
    const G = db().dossiers.filter((d) => d.profil === 'grossiste');
    return `<div class="pl-head"><h1>Grossistes</h1><p>Inscriptions, localisation, registre du commerce (facultatif), lots et fins de stock.</p></div>
      ${tabs('g', [['inscr', 'Inscriptions', pending('grossiste').length], ['lots', 'Lots et catalogues', db().lots.length], ['rupt', 'Fins de stock et remplacements', db().ruptures.filter((r) => r.from === 'grossiste').length]])}
      ${t === 'inscr' ? `<div class="pl-kpis">${kpi('RC vérifiés', G.filter((d) => d.rccm && d.rccmVerifie).length, 'registre contrôlé')}${kpi('RC à vérifier', G.filter((d) => d.rccm && !d.rccmVerifie).length, 'renseigné, pas encore contrôlé', G.some((d) => d.rccm && !d.rccmVerifie) ? 'warn' : '')}${kpi('Sans RC', G.filter((d) => !d.rccm).length, 'localisation à contrôler')}</div>` : ''}
      <section class="pl-card">${t === 'inscr' ? dossierTable('grossiste', ['Entreprise', 'Responsable', 'Localisation', 'Registre du commerce'], (d) => `<td><b>${esc(d.nom)}</b></td><td>${esc(d.responsable)}</td><td>${esc(d.commune)}${d.geo ? ' <span class="pl-tag">GPS</span>' : ''}</td><td>${rcBadge(d)}</td>`)
        : t === 'lots' ? table(['Lot', 'Grossiste', 'Prix de gros', 'Stock', 'Mis à jour'], db().lots.filter((l) => match(l.nom, l.grossiste)).map((l) => `<tr><td>${esc(l.nom)}</td><td>${esc(l.grossiste)}</td><td>${F(l.prix)}</td><td>${l.stock === 0 ? '<span class="pl-chip s-refuse">Épuisé</span>' : l.stock < 10 ? `<span class="pl-chip s-pieces">${l.stock} restants</span>` : l.stock}</td><td>${ago(l.maj)}</td></tr>`))
        : ruptTable('grossiste')}</section>`;
  };
  V.boutiques = () => {
    const t = cur('b', 'dos');
    const D = db().dispo.filter((x) => match(x.boutique, x.article));
    return `<div class="pl-head"><h1>Boutiques</h1><p>Photos de la boutique et des articles, prix, disponibilités en temps réel.</p></div>
      ${tabs('b', [['dos', 'Dossiers', pending('boutiquier').length], ['dispo', 'Disponibilités', db().dispo.filter((x) => x.statut !== 'rayon').length], ['cat', 'Prix modifiés', db().majCatalogue.length], ['rupt', 'Articles épuisés', db().ruptures.filter((r) => r.from === 'boutique').length]])}
      <section class="pl-card">${t === 'dos' ? dossierTable('boutiquier', ['Boutique', 'Gérant', 'Commune', 'Photos et prix'], (d) => { const flags = (d.articles || []).filter((a) => a.ref && Math.abs(a.prix - a.ref) / a.ref > 0.3).length; const ph = (d.articles || []).filter((a) => a.photo).length; return `<td>${d.fichiers['Photo de la boutique'] ? `<img class="pl-thumb" src="${d.fichiers['Photo de la boutique']}" alt="">` : '<span class="pl-thumb none" aria-hidden="true">?</span>'}<b>${esc(d.nom)}</b></td><td>${esc(d.responsable)}</td><td>${esc(d.commune)}</td><td>${(d.articles || []).length} articles · ${ph} photos${flags ? ` · <span class="pl-warn">${flags} prix à contrôler</span>` : ''}</td>`; })
        : t === 'dispo' ? `<div class="pl-dispo">${D.map((x) => `<div class="pl-dispo-item d-${x.statut}${Date.now() - x.maj < 8000 ? ' fresh' : ''}"><span class="pl-dispo-dot" aria-hidden="true"></span><div><b>${esc(x.article)}</b><small>${esc(x.boutique)} · ${ago(x.maj)}</small></div><span class="pl-chip s-${x.statut === 'rayon' ? 'valide' : x.statut === 'faible' ? 'en_attente' : 'refuse'}">${PL.DISPO[x.statut]}</span></div>`).join('') || '<p class="pl-empty">Aucune disponibilité suivie.</p>'}</div>`
        : t === 'cat' ? table(['Heure', 'Boutique', 'Article', 'Ancien prix', 'Nouveau prix', 'Écart'], db().majCatalogue.filter((m) => match(m.boutique, m.nom)).map((m) => { const e = Math.round(((m.apres - m.avant) / m.avant) * 100); return `<tr><td>${hm(m.at)}</td><td>${esc(m.boutique)}</td><td>${esc(m.nom)}</td><td>${F(m.avant)}</td><td>${F(m.apres)}</td><td class="${Math.abs(e) > 30 ? 'pl-warn' : ''}">${e > 0 ? '+' : ''}${e} %</td></tr>`; }), 'Les changements de prix apparaissent ici en direct.')
        : ruptTable('boutique')}</section>`;
  };
  function chatHtml(filter) {
    const threads = Object.entries(db().chats).filter(([k, msgs]) => (!filter || filter(k)) && (!query || match(k, ...msgs.map((m) => m.text))));
    if (!threads.length) return '<p class="pl-empty">Aucune conversation.</p>';
    return `<div class="pl-chats">${threads.map(([k, msgs]) => { const [order, pair] = k.split('.'); const masked = msgs.filter((m) => m.masque).length; return `<article class="pl-chat"><header><b>Commande ${esc(order)}</b><span>${pair.split('-').map((r) => RL[r]).join(' ↔ ')}</span>${masked ? `<span class="pl-tag">${masked} n° masqué${masked > 1 ? 's' : ''}</span>` : ''}<button class="pl-mini" data-intervene="${esc(k)}">Intervenir</button></header>
      <div class="pl-msgs">${msgs.slice(-8).map((m) => `<p class="${m.from === 'operateur' ? 'op' : ''}"><span>${esc(m.from === 'operateur' ? 'Équipe' : RL[m.from])}${m.demo ? ' · auto' : ''} · ${hm(m.at)}</span>${esc(m.text)}${m.masque ? ' <em class="pl-ok">numéro masqué</em>' : ''}</p>`).join('')}</div></article>`; }).join('')}</div>`;
  }
  function listesHtml(filter) {
    const all = db().listes.filter((l) => !filter || filter(l));
    const counts = all.reduce((o, l) => (o[l.mode] = (o[l.mode] || 0) + 1, o), {});
    const L = all.filter((l) => (modeFilter === '*' || l.mode === modeFilter) && match(l.client, l.text));
    return `<div class="pl-filters" role="toolbar" aria-label="Mode de la Liste Magique">${[['*', 'Tous les modes', all.length], ...['write', 'photo', 'scan', 'voice'].map((m) => [m, `${MODE_ICON[m]} ${PL.MODE[m]}`, counts[m] || 0])].map(([k, l, n]) => `<button class="pl-filter${modeFilter === k ? ' on' : ''}" data-mode-f="${k}" aria-pressed="${modeFilter === k}">${l} <b>${n}</b></button>`).join('')}</div>
      ${L.length ? `<div class="pl-lists">${L.map((l) => `<article class="pl-list">${modeChip(l.mode)}${l.photo ? `<img src="${l.photo}" alt="Photo de la liste" data-zoom>` : ''}<div><b>${esc(l.client)}</b><p>${esc(l.text || '(photo seule)')}</p><small>${ago(l.at)} ${src(l.source)}</small></div></article>`).join('')}</div>` : '<p class="pl-empty">Aucune liste pour ce mode.</p>'}`;
  }
  /* Ménage : vérification facultative (photo + zone de localisation) */
  const menVerif = (d) => { const n = (d.photo ? 1 : 0) + (d.zone && d.zone.commune ? 1 : 0); return n === 2 ? { label: 'Profil vérifié', cls: 'valide' } : n === 1 ? { label: 'Partielle · 1/2', cls: 'pieces' } : { label: 'Non commencée', cls: 'neutre' }; };
  const lastMode = (d) => d.dernierMode || ((db().listes.find((l) => d.prenom && l.client && l.client.startsWith(d.prenom)) || {}).mode);
  function menStats() {
    const M = db().dossiers.filter((d) => d.profil === 'menage'), n = M.length || 1;
    const otp = M.filter((d) => d.otp).length;
    return `<div class="pl-kpis">${kpi('Comptes ménages', M.length, 'inscription sans mot de passe')}${kpi('OTP téléphone validé', Math.round((otp / n) * 100) + ' %', `${otp} sur ${M.length}`)}${kpi('Photo ajoutée', M.filter((d) => d.photo).length, 'facultatif')}${kpi('Zone renseignée', M.filter((d) => d.zone && d.zone.commune).length, 'facultatif')}${kpi('Profils vérifiés', M.filter((d) => menVerif(d).cls === 'valide').length, 'photo + zone')}</div>`;
  }
  function menVerifHtml(d) {
    const z = d.zone || {}, v = menVerif(d), geo = z.geo && z.geo.match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    const initials = esc(((d.prenom || '')[0] || '') + ((d.nomFamille || '')[0] || ''));
    const photo = d.photo && String(d.photo).startsWith('data:') ? `<img src="${d.photo}" alt="Photo du ménage" data-zoom>` : initials;
    const lm = lastMode(d);
    return `<h3>Vérification facultative <span class="pl-chip s-${v.cls}">${v.label}</span></h3>
      <div class="pl-verif">
        <div class="pl-verif-item${d.photo ? ' ok' : ''}"><span class="pl-avatar">${photo}</span><div><b>Photo</b><small>${d.photo ? (d.photo === 'trop_lourde' ? 'Ajoutée (trop lourde pour l’aperçu)' : 'Ajoutée') : 'Pas encore ajoutée'}</small></div></div>
        <div class="pl-verif-item${z.commune ? ' ok' : ''}"><span class="pl-avatar pin">⌖</span><div><b>Zone de localisation</b><small>${z.commune ? esc([z.quartier, z.commune].filter(Boolean).join(', ')) + (z.repere ? ' · ' + esc(z.repere) : '') + (z.geo ? ' · position GPS' : '') : 'Pas encore renseignée'}</small>
          ${geo ? `<a class="pl-mini" href="https://www.openstreetmap.org/?mlat=${geo[1]}&mlon=${geo[2]}#map=17/${geo[1]}/${geo[2]}" target="_blank" rel="noopener">Voir sur la carte</a>` : ''}</div></div>
        ${d.moment || d.consigne ? `<div class="pl-verif-item ok"><span class="pl-avatar pin">+</span><div><b>Compléments</b><small>${esc([d.moment, d.consigne].filter(Boolean).join(' · '))}</small></div></div>` : ''}
      </div>
      <h3>Liste Magique</h3><p>${lm ? `Dernier mode utilisé : ${modeChip(lm)}${d.modes ? ` <span class="pl-muted">· ${Object.entries(d.modes).map(([m, n]) => `${PL.MODE[m]} ${n}`).join(' · ')}</span>` : ''}` : '<span class="pl-muted">Pas encore de liste.</span>'}</p>`;
  }
  V.menages = () => {
    const t = cur('m', 'inscr');
    return `<div class="pl-head"><h1>Ménages</h1><p>Inscription par code SMS (sans mot de passe), vérification facultative, Liste Magique, notifications et chat anonyme.</p></div>
      ${tabs('m', [['inscr', 'Inscriptions', db().dossiers.filter((d) => d.profil === 'menage').length], ['listes', 'Listes magiques', db().listes.length], ['notifs', 'Notifications reçues', db().notifs.filter((n) => n.to === 'menagere').length], ['chat', 'Chat anonyme']])}
      ${t === 'inscr' ? menStats() : ''}
      <section class="pl-card">${t === 'inscr' ? dossierTable('menage', ['Nom', 'Prénom', 'E-mail', 'Ville', 'Téléphone', 'OTP téléphone', 'Photo', 'Zone', 'Liste Magique', 'Vérification'], (d) => { const v = menVerif(d); return `<td><b>${esc(d.nomFamille || d.nom)}</b></td><td>${esc(d.prenom || '')}</td><td>${d.email ? esc(d.email) : '<span class="pl-muted">—</span>'}</td><td>${esc(d.ville || '—')}</td><td class="mono">${esc(d.tel)}</td><td>${d.otp ? '<span class="pl-ok">Validé ✓</span>' : '<span class="pl-warn">Non validé</span>'}</td><td>${d.photo ? '<span class="pl-ok">Oui</span>' : '<span class="pl-muted">Non</span>'}</td><td>${d.zone && d.zone.commune ? esc([d.zone.quartier, d.zone.commune].filter(Boolean).join(', ')) : '<span class="pl-muted">Non</span>'}</td><td>${modeChip(lastMode(d))}</td><td><span class="pl-chip s-${v.cls}">${v.label}</span></td>`; })
        : t === 'listes' ? listesHtml()
        : t === 'notifs' ? table(['Heure', 'Notification', 'Détail'], db().notifs.filter((n) => n.to === 'menagere' && match(n.title, n.text)).map((n) => `<tr><td>${hm(n.at)}</td><td><b>${esc(n.title)}</b></td><td>${esc(n.text)}</td></tr>`))
        : chatHtml((k) => k.includes('menagere'))}</section>`;
  };
  V.preparateurs = () => {
    const t = cur('p', 'dos');
    return `<div class="pl-head"><h1>Préparateurs</h1><p>Dossiers à étudier, commandes validées, lecture des listes et supervision du chat avec les clients.</p></div>
      ${tabs('p', [['dos', 'Dossiers', pending('preparateur').length], ['cmd', 'Commandes validées'], ['listes', 'Listes lues (photo, scan, texte)'], ['chat', 'Chat préparateur ↔ client']])}
      <section class="pl-card">${t === 'dos' ? dossierTable('preparateur', ['Nom', 'Marché', 'Expérience', 'Pièces'], (d) => `<td><b>${esc(d.nom)}</b></td><td>${esc(d.marche || '—')}</td><td>${esc(d.experience || '—')}</td><td>${Object.keys(d.fichiers || {}).length}</td>`)
        : t === 'cmd' ? ordersTable(db().commandes.filter((o) => o.statut !== 'verification'))
        : t === 'listes' ? listesHtml((l) => l.mode !== 'voice')
        : chatHtml((k) => k.includes('preparateur') && k.includes('menagere'))}</section>`;
  };
  V.livreurs = () => {
    const t = cur('l', 'dos');
    return `<div class="pl-head"><h1>Livreurs</h1><p>Vidéo de la moto et papiers avant activation, courses en cours, notifications de livraison.</p></div>
      ${tabs('l', [['dos', 'Dossiers', pending('livreur').length], ['courses', 'Courses en cours', db().commandes.filter((o) => ['prete', 'en_route', 'arrive'].includes(o.statut)).length], ['notifs', 'Notifications de livraison']])}
      <section class="pl-card">${t === 'dos' ? dossierTable('livreur', ['Nom', 'Commune', 'Véhicule', 'Vidéo de la moto'], (d) => `<td><b>${esc(d.nom)}</b></td><td>${esc(d.commune)}</td><td>${esc([d.vehicule, d.immat].filter(Boolean).join(' · '))}</td><td>${d.videoDuree ? (d.videoDuree < 5 ? `<span class="pl-warn">▶ ${d.videoDuree} s · trop courte</span>` : `▶ ${d.videoDuree} s`) : d.fichiersNoms ? 'Sur le téléphone' : '—'}</td>`)
        : t === 'courses' ? ordersTable(db().commandes.filter((o) => ['prete', 'en_route', 'arrive'].includes(o.statut)))
        : feedHtml(60, (e) => ['commande', 'notification'].includes(e.type) && (e.role === 'livreur' || /livr|en route|arriv|retrait/i.test(e.title + ' ' + e.text)))}</section>`;
  };
  const SPACES = ['Grossistes', 'Boutiques', 'Ménages', 'Préparateurs', 'Livreurs', 'Opérateurs'];
  V.operateurs = () => {
    const t = cur('o', 'team');
    const opF = tab.oOp || '*';
    const A = db().audit.slice().sort((a, b) => b.at - a.at).filter((a) => (opF === '*' || a.operateur === opF) && match(a.operateur, a.action, a.cible, a.detail));
    return `<div class="pl-head"><h1>Opérateurs</h1><p>Équipe de pilotage, périmètres (espaces et zones) et journal d’audit.</p></div>
      ${tabs('o', [['team', 'Équipe', db().operateurs.length], ['audit', 'Journal d’audit', db().audit.length]])}
      <section class="pl-card">${t === 'team' ? `${table(['Nom', 'Rôle', 'Espaces', 'Zones', 'Actif', ''], db().operateurs.map((o) => `<tr><td><b>${esc(o.nom)}</b>${o.nom === operator() ? ' <span class="pl-tag">vous</span>' : ''}</td><td>${esc(o.role)}</td><td>${(o.espaces || ['Tous']).map((z) => `<span class="pl-tag">${esc(ESPACES[z] || z)}</span>`).join(' ')}</td><td>${(o.zones || []).map((z) => `<span class="pl-tag">${esc(z === '*' ? 'Toutes' : z)}</span>`).join(' ')}</td><td><button class="pl-switch${o.actif ? ' on' : ''}" data-toggle-op="${o.id}" aria-pressed="${o.actif}">${o.actif ? 'Actif' : 'Inactif'}</button></td><td><button class="pl-mini" data-edit-op="${o.id}">Modifier</button></td></tr>`))}
          ${can('operateurs.gerer') ? '<button class="pl-btn" data-add-op>+ Ajouter un opérateur</button>' : ''}`
        : `<div class="pl-card-head"><select data-audit-op aria-label="Filtrer par opérateur"><option value="*">Tous les opérateurs</option>${db().operateurs.map((o) => `<option${opF === o.nom ? ' selected' : ''}>${esc(o.nom)}</option>`).join('')}</select><button class="pl-mini" data-export>Exporter (CSV)</button></div>
          ${table(['Date', 'Opérateur', 'Action', 'Cible', 'Détail'], A.map((a) => `<tr><td>${new Date(a.at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(a.operateur)}</td><td><b>${esc(a.action)}</b></td><td>${esc(a.cible)}</td><td>${esc(a.detail)}</td></tr>`))}`}</section>`;
  };

  /* ---------- Conformité : identités (KYC), alertes anti-blanchiment (AML), déclarations de soupçon ---------- */
  const conf = () => db().conformite || { kyc: [], alertes: [], declarations: [], regles: [] };
  const KYC_ST = { non_commence: 'À faire', en_verification: 'À vérifier', verifie: 'Vérifiée', refuse: 'Refusée', suspendu: 'Suspendu' };
  const AML_ST = { ouverte: 'Ouverte', en_examen: 'En examen', classee: 'Classée', declaree: 'Déclarée' };
  const GRAV = { elevee: 'Élevée', moyenne: 'Moyenne', faible: 'Faible' };
  const RISK = { eleve: 'Élevé', moyen: 'Moyen', faible: 'Faible' };
  const grav = (g) => `<span class="pl-grav g-${g}">${GRAV[g] || g}</span>`;
  const risk = (r, n) => `<span class="pl-risk r-${r}">${RISK[r] || r}${n != null ? ` · ${n}` : ''}</span>`;
  const kst = (s) => `<span class="pl-kst k-${s}">${KYC_ST[s] || s}</span>`;
  const dt = (t) => (t ? new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
  const dJ = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');
  const confCount = () => conf().alertes.filter((a) => a.statut === 'ouverte' || a.statut === 'en_examen').length + conf().kyc.filter((k) => k.statut === 'en_verification').length;
  V.conformite = () => {
    const C = conf();
    if (!backend()) return `<div class="pl-head"><h1>Conformité · KYC et AML</h1><p>Identités, surveillance anti-blanchiment et déclarations de soupçon.</p></div><section class="pl-card"><p class="pl-empty">Disponible en mode connecté : les règles tournent sur le serveur HQ, à chaque événement de l’application.</p></section>`;
    const openA = C.alertes.filter((a) => a.statut === 'ouverte' || a.statut === 'en_examen'), toCheck = C.kyc.filter((k) => k.statut === 'en_verification');
    const t = cur('c', can('aml.lire') ? 'alertes' : 'kyc');
    const tabsList = [...(can('aml.lire') ? [['alertes', 'Alertes AML', openA.length]] : []), ['kyc', 'Identités (KYC)', toCheck.length], ...(can('aml.lire') ? [['decl', 'Déclarations de soupçon', C.declarations.length]] : []), ['regles', 'Règles et plafonds']];
    const body = t === 'alertes' ? table(['Date', 'Gravité', 'Règle', 'Sujet', 'Montant', 'Statut', ''], C.alertes.filter((a) => match(a.nom, a.sujet, a.regleLabel, a.detail)).map((a) => `<tr><td>${dt(a.at)}</td><td>${grav(a.gravite)}</td><td><b>${esc(a.regle)}</b> · ${esc(a.regleLabel)}</td><td>${esc(a.nom || '—')}<small class="pl-muted"> ${esc(RL[a.profil] || '')}</small></td><td>${a.montant ? F(a.montant) : '—'}</td><td><span class="pl-ast a-${a.statut}">${AML_ST[a.statut]}</span></td><td><button class="pl-mini" data-aml="${esc(a.id)}">Examiner</button></td></tr>`), 'Aucune alerte : les règles tournent à chaque commande et à chaque vérification d’identité.')
      : t === 'kyc' ? table(['Sujet', 'Profil', 'Niveau', 'Statut', 'Pièce', 'Validité', 'PPE', 'Criblage', 'Risque', ''], C.kyc.filter((k) => match(k.nom, k.tel, k.pieceType, k.statut)).map((k) => `<tr><td><b>${esc(k.nom || '—')}</b><small class="pl-muted"> ${esc(k.tel)}</small></td><td>${esc(RL[k.profil] || k.profil)}</td><td>N${k.niveau}</td><td>${kst(k.statut)}</td><td>${esc(k.pieceType || '—')}${k.pieceNum ? `<small class="pl-muted"> ${esc(k.pieceNum)}</small>` : ''}</td><td>${k.expiration ? `<span class="${k.expiree ? 'pl-warn' : ''}">${dJ(k.expiration)}</span>` : '—'}</td><td>${k.ppe && k.ppe !== 'Non' ? `<span class="pl-warn">${esc(k.ppe)}</span>` : esc(k.ppe || '—')}</td><td>${k.criblage.length ? (k.fauxPositif ? '<span class="pl-muted">Levé</span>' : '<span class="pl-warn">⚠ Correspondance</span>') : '<span class="pl-ok">RAS</span>'}</td><td>${risk(k.risqueNiveau, k.risque)}</td><td><button class="pl-mini" data-kycx="${esc(k.sujet)}">Examiner</button></td></tr>`), 'Aucune identité reçue pour l’instant.')
      : t === 'decl' ? table(['Référence', 'Date', 'Sujet', 'Montant', 'Préparée par', ''], C.declarations.map((x) => `<tr><td><b>${esc(x.id)}</b></td><td>${dt(x.at)}</td><td>${esc(x.nom || x.sujet || '—')}</td><td>${x.montant ? F(x.montant) : '—'}</td><td>${esc(x.par)}</td><td>${x.contenu ? `<button class="pl-mini" data-decl="${esc(x.id)}">Télécharger</button>` : ''}</td></tr>`), 'Aucune déclaration de soupçon.')
      : `<div class="pl-rules">${C.regles.map((r) => `<div class="pl-rule"><b>${esc(r.id)} · ${esc(r.label)}</b>${grav(r.gravite)}<p>${esc(r.detail)}</p></div>`).join('')}</div>
        <p class="pl-muted pl-small">Seuils réglables sur le serveur (variables AML_… et KYC_… du fichier .env). Listes de sanctions : backend/sanctions.json, à remplacer par les listes officielles. Conservation des dossiers : 10 ans.</p>`;
    return `<div class="pl-head"><h1>Conformité · KYC et AML</h1><p>Identités des utilisateurs, surveillance anti-blanchiment et déclarations de soupçon, en direct.</p></div>
      <div class="pl-kpis">
        ${can('aml.lire') ? kpi('Alertes à traiter', openA.length, `${openA.filter((a) => a.gravite === 'elevee').length} de gravité élevée`, openA.length ? 'alert' : '') : ''}
        ${kpi('Identités à vérifier', toCheck.length, `${C.kyc.filter((k) => k.statut === 'verifie').length} vérifiées`, toCheck.length ? 'warn' : '')}
        ${kpi('Risque élevé', C.kyc.filter((k) => k.risqueNiveau === 'eleve').length, `${C.kyc.filter((k) => k.statut === 'suspendu').length} compte(s) suspendu(s)`)}
        ${can('aml.lire') ? kpi('Déclarations', C.declarations.length, 'préparées pour la CENTIF') : ''}
      </div>
      <p class="pl-secret">🔒 Interdiction d’informer : ne jamais dire à la personne qu’une alerte ou une déclaration la concerne. Une suspension lui envoie seulement « vérification de sécurité ».</p>
      ${tabs('c', tabsList)}<section class="pl-card">${body}</section>`;
  };
  function kycBlock(k) {
    if (!k) return '<p class="pl-muted">Aucune vérification d’identité reçue pour ce sujet.</p>';
    const f = Object.entries(k.fichiers || {});
    return `<dl class="pl-info"><dt>Nom</dt><dd>${esc(k.nom || '—')}</dd><dt>Téléphone</dt><dd>${esc(k.tel)}</dd><dt>Profil</dt><dd>${esc(RL[k.profil] || k.profil)}</dd><dt>Niveau</dt><dd>N${k.niveau} · ${kst(k.statut)}</dd>
      <dt>Naissance</dt><dd>${dJ(k.naissance)}</dd><dt>Nationalité</dt><dd>${esc(k.nationalite || '—')}</dd><dt>Pièce</dt><dd>${esc(k.pieceType || '—')} ${esc(k.pieceNum || '')}</dd>
      <dt>Validité</dt><dd>${k.expiration ? `<span class="${k.expiree ? 'pl-warn' : ''}">${dJ(k.expiration)}${k.expiree ? ' · expirée' : ''}</span>` : '—'}</dd>
      <dt>PPE</dt><dd>${esc(k.ppe || '—')}${k.ppeFonction ? ' · ' + esc(k.ppeFonction) : ''}</dd>${k.fonds ? `<dt>Origine des fonds</dt><dd>${esc(k.fonds)}</dd>` : ''}
      <dt>Consigne selfie</dt><dd>${esc(k.geste || '—')}</dd><dt>Risque</dt><dd>${risk(k.risqueNiveau, k.risque)}</dd><dt>Reçu</dt><dd>${dt(k.soumisAt)}</dd>
      ${k.verifieAt ? `<dt>Décision</dt><dd>${dt(k.verifieAt)} · ${esc(k.verifiePar)}${k.motif ? ' · ' + esc(k.motif) : ''}</dd>` : ''}</dl>
      ${f.length ? `<div class="pl-files">${f.map(([n, u]) => `<figure class="pl-file"><img src="${u}" alt="${esc(n)}" data-zoom><figcaption>${n === 'selfie' ? 'Selfie (consigne ci-dessus)' : 'Pièce d’identité'}</figcaption></figure>`).join('')}</div>` : '<p class="pl-muted">Photos non transmises (relais injoignable au moment de l’envoi).</p>'}
      ${k.criblage.length ? `<div class="pl-screen${k.fauxPositif ? ' ok' : ''}"><b>${k.fauxPositif ? 'Correspondance levée (faux positif)' : '⚠ Correspondance sur une liste de sanctions'}</b>${k.criblage.map((h) => `<span>${esc(h.nom)} · ${esc(h.source)}${h.reference ? ' · ' + esc(h.reference) : ''}</span>`).join('')}</div>` : '<div class="pl-screen ok"><b>Criblage : aucune correspondance</b><span>Listes de sanctions consultées automatiquement.</span></div>'}`;
  }
  async function confDecide(body, ok) {
    const r = await PL.decide(Object.assign({ operator: operator() }, body));
    if (!r.ok) { toast(`Refusé : ${r.error || 'erreur'}`, 'warn'); return false; }
    toast(ok, r.queued ? 'warn' : 'ok'); PL.refresh(); return r;
  }
  function openKycHq(sujet) {
    const k = conf().kyc.find((x) => x.sujet === sujet); if (!k) return;
    const canV = can('kyc.verifier', k.profil), canA = can('aml.traiter'), open = ['en_verification', 'refuse', 'non_commence'].includes(k.statut);
    const alerts = conf().alertes.filter((a) => a.sujet === k.sujet);
    modal(`<header class="pl-m-head"><span class="pl-badge p-${k.profil}">${RL[k.profil]}</span><h2>${esc(k.nom || k.tel)}</h2>${kst(k.statut)}<button class="pl-x" data-close aria-label="Fermer">×</button></header>
      <div class="pl-m-body">${kycBlock(k)}
        ${alerts.length ? `<h3>Alertes liées</h3><ul class="pl-alist">${alerts.map((a) => `<li>${grav(a.gravite)} <b>${esc(a.regle)}</b> ${esc(a.regleLabel)} · ${esc(a.detail || '')} <span class="pl-ast a-${a.statut}">${AML_ST[a.statut]}</span></li>`).join('')}</ul>` : ''}
        ${open && canV ? `<h3>Contrôles</h3><div class="pl-checks">${[['piece', 'Pièce lisible, authentique et au même nom'], ['selfie', 'Selfie : même personne que la pièce, consigne respectée'], ['criblage', 'Criblage consulté (sanctions, PPE)']].map(([c, l]) => `<label><input type="checkbox" data-kc="${c}"><span>${l}</span></label>`).join('')}</div>
          ${['grossiste', 'boutiquier'].includes(k.profil) ? '<label class="pl-inline"><input type="checkbox" data-n3><span>Entreprise vérifiée aussi (registre du commerce contrôlé) : niveau 3</span></label>' : ''}` : ''}
        ${(open && canV) || canA ? '<label class="pl-reason"><span>Motif (refus : envoyé à la personne · suspension ou levée de doute : interne)</span><textarea rows="2"></textarea></label>' : ''}
      </div>
      <footer class="pl-m-foot">
        ${canA && k.criblage.length && !k.fauxPositif ? '<button class="pl-btn ghost" data-k="kyc_faux_positif">Lever la correspondance</button>' : ''}
        ${canA ? (k.statut === 'suspendu' ? '<button class="pl-btn ghost" data-k="reactiver">Réactiver le compte</button>' : '<button class="pl-btn danger" data-k="suspendre">Suspendre le compte</button>') : ''}
        ${open && canV ? '<button class="pl-btn ghost" data-k="kyc_refuser">Refuser</button><button class="pl-btn" data-k="kyc_valider">Valider l’identité</button>' : ''}
        ${!canV && !canA ? '<span class="pl-muted">🔒 Consultation seulement avec ton rôle.</span>' : ''}</footer>`, (m) => {
      m.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-k]'); if (!b) return;
        const action = b.dataset.k, reason = (m.querySelector('.pl-reason textarea') || {}).value || '';
        const checks = Object.fromEntries([...m.querySelectorAll('[data-kc]')].map((x) => [x.dataset.kc, x.checked]));
        const n3 = m.querySelector('[data-n3]');
        b.disabled = true;
        const ok = await confDecide({ target: k.sujet, role: k.profil, action, reason, checks, niveau: n3 && n3.checked ? 3 : 2 }, { kyc_valider: 'Identité validée : la personne est prévenue.', kyc_refuser: 'Refus envoyé avec le motif.', suspendre: 'Compte suspendu (message neutre envoyé).', reactiver: 'Compte réactivé.', kyc_faux_positif: 'Correspondance levée et tracée.' }[action]);
        b.disabled = false; if (ok) closeModal();
      });
    });
  }
  function openAlerte(id) {
    const a = conf().alertes.find((x) => x.id === id); if (!a) return;
    const k = conf().kyc.find((x) => x.sujet === a.sujet), done = a.statut === 'classee' || a.statut === 'declaree';
    const linked = a.refs.length ? db().commandes.filter((c) => a.refs.includes(c.id)) : [];
    modal(`<header class="pl-m-head">${grav(a.gravite)}<h2>${esc(a.regle)} · ${esc(a.regleLabel)}</h2><span class="pl-ast a-${a.statut}">${AML_ST[a.statut]}</span><button class="pl-x" data-close aria-label="Fermer">×</button></header>
      <div class="pl-m-body">
        <p class="pl-secret">🔒 Confidentiel : ne pas informer la personne concernée.</p>
        <dl class="pl-info"><dt>Détectée</dt><dd>${dt(a.at)}</dd><dt>Sujet</dt><dd>${esc(a.nom || '—')} ${esc(a.sujet || '')}</dd><dt>Montant</dt><dd>${a.montant ? F(a.montant) : '—'}</dd><dt>Détail</dt><dd>${esc(a.detail || '')}</dd>${a.refs.length ? `<dt>Références</dt><dd>${a.refs.map(esc).join(', ')}</dd>` : ''}${a.traitePar ? `<dt>Traitée par</dt><dd>${esc(a.traitePar)}${a.motif ? ' · ' + esc(a.motif) : ''}</dd>` : ''}</dl>
        ${linked.length ? `<h3>Commandes liées</h3>${ordersTable(linked)}` : ''}
        <h3>Identité du sujet</h3>${kycBlock(k)}
        ${done ? '' : '<label class="pl-reason"><span>Analyse (obligatoire pour classer ou déclarer)</span><textarea rows="3" placeholder="Ex. : client connu, achats groupés pour une cérémonie, justificatif reçu par téléphone."></textarea></label>'}
      </div>
      <footer class="pl-m-foot">${done ? '<span class="pl-muted">Alerte traitée. Voir le journal d’audit.</span>' : `
        ${k && can('aml.traiter') && k.statut !== 'suspendu' ? '<button class="pl-btn danger" data-a="suspendre">Suspendre le compte</button>' : ''}
        ${a.statut === 'ouverte' && can('aml.traiter') ? '<button class="pl-btn ghost" data-a="aml_examiner">Mettre en examen</button>' : ''}
        ${can('aml.traiter') ? '<button class="pl-btn ghost" data-a="aml_classer">Classer sans suite</button>' : ''}
        ${can('aml.declarer') ? '<button class="pl-btn dark" data-a="aml_declarer">Préparer une déclaration de soupçon</button>' : ''}`}</footer>`, (m) => {
      m.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const action = b.dataset.a, reason = (m.querySelector('.pl-reason textarea') || {}).value || '';
        if (action === 'aml_declarer' && !confirm('Préparer la déclaration de soupçon ? Elle sera enregistrée définitivement et l’alerte sera close.')) return;
        b.disabled = true;
        const r = await confDecide(action === 'suspendre' ? { target: a.sujet, role: a.profil, action, reason: reason || `Alerte ${a.id} (${a.regle})` } : { target: a.id, action, reason }, { aml_examiner: 'Alerte mise en examen.', aml_classer: 'Alerte classée, analyse tracée.', aml_declarer: 'Déclaration de soupçon préparée : à télécharger dans l’onglet Déclarations.', suspendre: 'Compte suspendu (message neutre envoyé).' }[action]);
        b.disabled = false; if (r) closeModal();
      });
    });
  }
  function downloadDecl(id) {
    const x = conf().declarations.find((d) => d.id === id); if (!x || !x.contenu) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(x.contenu, null, 2)], { type: 'application/json' }));
    a.download = `${x.id}.json`; a.click();
  }

  /* ---------- Modale d'inspection d'un dossier ---------- */
  const CHECKS = {
    grossiste: (d) => [d.rccm ? ['rccm', 'Registre du commerce contrôlé (numéro et copie)'] : ['loc', 'Localisation vérifiée (adresse et position)'], ['id', 'Pièce d’identité du responsable conforme']],
    boutiquier: () => [['photo', 'Photo de la boutique nette et réelle'], ['prix', 'Photos et prix des articles contrôlés']],
    preparateur: () => [['id', 'Pièce d’identité conforme'], ['photo', 'Photo correspond à la pièce'], ['entretien', 'Entretien réalisé (téléphone)']],
    livreur: () => [['plaque', 'Plaque lisible sur la vidéo'], ['etat', 'Pneus, phares et freins en bon état'], ['papiers', 'Permis, carte grise et pièce conformes']],
    menage: () => [],
  };
  function fileTiles(d) {
    const files = Object.entries(d.fichiers || {});
    if (!files.length) return '';
    return `<div class="pl-files">${files.map(([label, url]) => {
      const mime = (d.fichiersMime || {})[label] || '';
      const isVid = /vidéo/i.test(label) || mime.startsWith('video/');
      const media = !url ? `<span class="pl-nofile">${d.source === 'app' && !backend() ? 'Fichier gardé sur le téléphone (démo)' : 'Pièce non transmise'}</span>`
        : mime.startsWith('video/') ? `<video src="${url}" controls preload="metadata" playsinline aria-label="${esc(label)}"></video>`
        : mime === 'application/pdf' ? `<a class="pl-nofile" href="${url}" target="_blank" rel="noopener">📄 Ouvrir le PDF</a>`
        : `<img src="${url}" alt="${esc(label)}" data-zoom>${isVid ? `<span class="pl-play">▶ ${d.videoDuree || '?'} s</span>` : ''}`;
      return `<figure class="pl-file${isVid ? ' vid' : ''}">${media}<figcaption>${esc(label)}${isVid && d.videoDuree && d.videoDuree < 5 ? ' · <span class="pl-warn">trop courte : demander un tour complet</span>' : ''}</figcaption></figure>`;
    }).join('')}</div>`;
  }
  // ligne « Identité (KYC) » dans la fiche d'un dossier
  function kycLine(d) {
    const tel = String(d.tel || '').replace(/\D/g, ''), k = conf().kyc.find((x) => x.profil === d.profil && x.tel.replace(/\D/g, '') === tel);
    return k ? `<div class="pl-kycline"><b>Identité (KYC)</b><span>N${k.niveau} · ${kst(k.statut)} · risque ${risk(k.risqueNiveau)}${k.criblage.length && !k.fauxPositif ? ' · <span class="pl-warn">⚠ criblage</span>' : ''}</span><button class="pl-mini" data-kycx="${esc(k.sujet)}">Ouvrir</button></div>` : '';
  }
  function openDossier(id) {
    const d = db().dossiers.find((x) => x.id === id); if (!d) return;
    const queue = pending(d.profil).sort((a, b) => a.at - b.at), pos = queue.indexOf(d), next = queue[pos + 1] || queue.find((x) => x !== d);
    const checks = (CHECKS[d.profil] || (() => []))(d);
    const info = d.profil === 'menage' ? [['Nom', d.nomFamille], ['Prénom', d.prenom], ['E-mail', d.email || '—'], ['Ville', d.ville], ['Téléphone', d.tel]].filter(([, v]) => v)
      : [['Téléphone', d.tel], ['Responsable', d.responsable], ['Commune', d.commune], ['Adresse', d.adresse], ['Position', d.geo], ['Marché', d.marche], ['Expérience', d.experience], ['Véhicule', [d.vehicule, d.immat].filter(Boolean).join(' · ')], ['Permis', d.permis]].filter(([, v]) => v);
    const arts = d.articles && d.articles.length ? `<h3>Articles, photos et prix</h3><div class="pl-arts">${d.articles.map((a, i) => { const e = a.ref ? Math.round(((a.prix - a.ref) / a.ref) * 100) : null; return `<div class="pl-art${a.ok === false ? ' off' : ''}">${a.photo ? `<img src="${a.photo}" alt="" data-zoom>` : '<span class="pl-nofile sm">Sans photo</span>'}<div><b>${esc(a.nom)}</b><span>${F(a.prix)}${e != null ? ` <em class="${Math.abs(e) > 30 ? 'pl-warn' : 'pl-muted'}">${e > 0 ? '+' : ''}${e} % vs référence</em>` : ''}</span></div><button class="pl-mini" data-art="${i}">${a.ok === false ? 'Réactiver' : 'Refuser'}</button></div>`; }).join('')}</div>` : '';
    const rccm = d.profil === 'grossiste' ? `<div class="pl-rccm ${d.rccm ? (d.rccmVerifie ? 'ok' : 'todo') : 'none'}">${rcBadge(d)}${d.rccm ? `<b>N° ${esc(d.rccm)}</b><span>${d.rccmVerifie ? 'Registre contrôlé.' : 'Renseigné : à vérifier avant validation.'}</span>${d.rccmVerifie ? '' : '<button class="pl-btn sm" data-rccm>Marquer « RC Vérifié »</button>'}` : '<span>Facultatif : vérifier la localisation et le dossier avant de décider.</span>'}</div>` : '';
    const map = d.geo ? (() => { const m = d.geo.match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/); return m ? `<a class="pl-map" href="https://www.openstreetmap.org/?mlat=${m[1]}&mlon=${m[2]}#map=17/${m[1]}/${m[2]}" target="_blank" rel="noopener"><span class="pl-pin"></span><span>${esc(d.geo)} · ouvrir la carte</span></a>` : ''; })() : '';
    const decided = d.statut === 'valide' || d.statut === 'refuse';
    modal(`<header class="pl-m-head"><span class="pl-badge p-${d.profil}">${RL[d.profil]}</span><h2>${esc(d.nom)}</h2>${chip(d.statut)}${!decided && queue.length > 1 ? `<span class="pl-muted">${pos + 1} / ${queue.length}</span><button class="pl-mini" data-next="${next.id}" aria-label="Dossier suivant">Suivant ›</button>` : ''}<button class="pl-x" data-close aria-label="Fermer">×</button></header>
      <div class="pl-m-body">
        <dl class="pl-info">${info.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}<dt>Reçu</dt><dd>${new Date(d.at).toLocaleString('fr-FR')} ${src(d.source)}</dd>${d.profil === 'menage' ? `<dt>OTP téléphone</dt><dd>${d.otp ? '<span class="pl-ok">Validé ✓ · connexion par code SMS, sans mot de passe</span>' : '<span class="pl-warn">Non validé</span>'}</dd>` : ''}</dl>
        ${d.profil === 'menage' ? menVerifHtml(d) : ''}
        ${kycLine(d)}
        ${map}${rccm}${fileTiles(d)}${arts}
        ${checks.length ? `<h3>Contrôles</h3><div class="pl-checks">${checks.map(([k, l]) => `<label><input type="checkbox" data-check="${k}" ${d.checks[k] || (k === 'rccm' && d.rccmVerifie) ? 'checked' : ''} ${decided ? 'disabled' : ''}><span>${l}</span></label>`).join('')}</div>` : ''}
        ${decided ? '' : `<label class="pl-reason"><span>Motif ou message (refus, pièce demandée)</span><textarea rows="2" placeholder="Ex. : la photo de la devanture est floue, merci d’en envoyer une nouvelle."></textarea></label>`}
      </div>
      ${!decided && !can('dossier.decider', d.profil) ? `<footer class="pl-m-foot"><span class="pl-muted">🔒 Ton rôle (${esc((PL.me && PL.me.roleLabel) || '')}) permet de consulter ce dossier, pas de le décider.</span></footer>` : decided ? `<footer class="pl-m-foot"><span class="pl-muted">${d.profil === 'menage' ? 'Compte actif dès la validation du code SMS. La vérification du profil reste facultative.' : 'Décision prise. Voir le journal d’audit.'}</span></footer>` : `<footer class="pl-m-foot">
        <button class="pl-btn danger" data-decide="refuser">Refuser</button>
        <button class="pl-btn ghost" data-decide="demander">Demander une pièce</button>
        <button class="pl-btn" data-decide="valider">Valider</button>
        ${next ? `<button class="pl-btn dark" data-decide="valider" data-then="${next.id}">Valider et suivant ›</button>` : ''}</footer>`}`, (m) => {
      m.addEventListener('change', (e) => { const c = e.target.closest('[data-check]'); if (c) { d.checks[c.dataset.check] = c.checked; if (c.dataset.check === 'rccm' && c.checked) d.rccmVerifie = true; } });
      m.addEventListener('click', async (e) => {
        const nx = e.target.closest('[data-next]'); if (nx) { openDossier(nx.dataset.next); return; }
        if (e.target.closest('[data-rccm]')) {
          if (backend()) { const r = await PL.decide({ target: d.id, role: d.profil, action: 'rccm' }); if (!r.ok) return toast(`Refusé : ${r.error}`, 'warn'); }
          else audit('Registre du commerce vérifié', d, d.rccm);
          d.rccmVerifie = true; d.checks.rccm = true; PL.emit('change'); openDossier(id); return;
        }
        const art = e.target.closest('[data-art]');
        if (art) {
          const a = d.articles[+art.dataset.art], refuse = a.ok !== false;
          if (backend()) { const r = await PL.decide({ target: d.id, role: d.profil, action: 'article', articleId: a.id, ok: !refuse }); if (!r.ok) return toast(`Refusé : ${r.error}`, 'warn'); }
          a.ok = refuse ? false : null; openDossier(id); return;
        }
        const b = e.target.closest('[data-decide]'); if (!b) return;
        const action = b.dataset.decide, reason = (m.querySelector('.pl-reason textarea') || {}).value || '';
        if (action === 'valider') {
          const missing = checks.filter(([k]) => !(d.checks[k] || (k === 'rccm' && d.rccmVerifie)));
          if (missing.length) { toast(`Contrôle manquant : ${missing[0][1]}`, 'warn'); const c = m.querySelector('.pl-checks'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); return; }
        }
        if (action !== 'valider' && !reason.trim()) { toast('Indique le motif : il sera envoyé à la personne.', 'warn'); m.querySelector('.pl-reason textarea').focus(); return; }
        m.querySelectorAll('[data-decide]').forEach((x) => (x.disabled = true));
        const label = { valider: 'Dossier validé', refuser: 'Dossier refusé', demander: 'Pièce demandée' }[action];
        // le serveur décide : contrôles cochés envoyés, état local changé seulement après sa réponse
        const r = await PL.decide({ target: d.id, role: d.profil, action, reason, checks: d.checks, operator: operator() });
        if (!r.ok) { m.querySelectorAll('[data-decide]').forEach((x) => (x.disabled = false)); toast(`Refusé par le serveur : ${r.error || 'erreur'}`, 'warn'); return; }
        d.statut = { valider: 'valide', refuser: 'refuse', demander: 'pieces' }[action];
        if (!backend()) {
          const refused = (d.articles || []).filter((a) => a.ok === false).map((a) => a.nom);
          audit(label, d, [reason, d.profil === 'grossiste' ? (d.rccm ? (d.rccmVerifie ? 'RC vérifié' : 'RC non vérifié') : 'Sans RC · localisation vérifiée') : '', refused.length ? `Articles refusés : ${refused.join(', ')}` : ''].filter(Boolean).join(' · '));
          PL.feed('decision', d.profil, label, `${d.nom} · par ${operator()}`, 'pilotage', d.id);
        }
        PL.emit('change', 'decision');
        toast(r.local ? 'Mode démo : décision enregistrée dans cet onglet seulement.' : r.queued ? 'Hors ligne : décision en file, envoi automatique au retour du réseau.' : 'Décision enregistrée et envoyée en direct à l’application.', r.queued ? 'warn' : 'ok');
        const then = b.dataset.then;
        if (then && db().dossiers.find((x) => x.id === then && (x.statut === 'en_attente' || x.statut === 'pieces'))) { m.classList.add('swap'); setTimeout(() => { m.classList.remove('swap'); openDossier(then); }, reduce() ? 0 : 160); }
        else closeModal();
      });
    });
  }
  // en mode connecté, l'audit est écrit par le serveur et reçu par le flux : rien en local
  const localAudit = (row) => { if (!backend()) db().audit.push(row); };
  function audit(action, d, detail) { localAudit({ at: Date.now(), operateur: operator(), action, cible: `${d.nom} (${RL[d.profil].toLowerCase()})`, detail: detail || '' }); }

  function openIntervene(key) {
    modal(`<header class="pl-m-head"><h2>Intervenir dans le chat</h2><button class="pl-x" data-close aria-label="Fermer">×</button></header>
      <div class="pl-m-body"><p class="pl-muted">Le message apparaît comme « Équipe Ménagère Pro ». Les participants restent anonymes.</p>
        <div class="pl-quick">${['Bonjour, l’équipe suit votre commande.', 'Merci de rester courtois.', 'Ne partagez pas vos numéros : le chat suffit.', 'Nous appelons le livreur pour vous.'].map((q) => `<button class="pl-mini" data-q>${q}</button>`).join('')}</div>
        <label class="pl-reason"><span>Message</span><textarea rows="3"></textarea></label></div>
      <footer class="pl-m-foot"><button class="pl-btn" data-send>Envoyer</button></footer>`, (m) => {
      m.addEventListener('click', async (e) => {
        const q = e.target.closest('[data-q]'); if (q) { m.querySelector('textarea').value = q.textContent; return; }
        if (!e.target.closest('[data-send]')) return;
        const text = m.querySelector('textarea').value.trim(); if (!text) return;
        // un seul envoi : le serveur enregistre le message et prévient chaque participant
        const r = await PL.decide({ target: key, role: key.split('.')[1], action: 'alerte', reason: text, operator: operator() });
        if (!r.ok) return toast(`Refusé : ${r.error}`, 'warn');
        if (!backend()) { db().chats[key].push({ from: 'operateur', text, at: Date.now() }); localAudit({ at: Date.now(), operateur: operator(), action: 'Intervention dans le chat', cible: `Commande ${key.split('.')[0]}`, detail: text }); }
        toast('Message envoyé aux participants.', 'ok'); closeModal(); PL.emit('change');
      });
    });
  }
  function openOperator(id) {
    const o = db().operateurs.find((x) => x.id === id) || { id: 'OP-' + (db().operateurs.length + 1), nom: '', role: 'Validation des dossiers', roleCode: 'validation', zones: [], espaces: [], actif: true, isNew: true };
    const Z = ['Toutes', 'Cocody', 'Yopougon', 'Abobo', 'Adjamé', 'Marcory', 'Treichville', 'Koumassi', 'Plateau', 'Port-Bouët', 'Bingerville'];
    const B = backend();
    // en mode connecté : codes du serveur (rôles, espaces = profils, « * » = tous)
    const espOpts = B ? Object.entries(ESPACES) : SPACES.map((z) => [z, z]), zoneOpts = B ? [['*', 'Toutes'], ...Z.slice(1).map((z) => [z, z])] : Z.map((z) => [z, z]);
    modal(`<header class="pl-m-head"><h2>${o.isNew ? 'Nouvel opérateur' : 'Modifier l’opérateur'}</h2><button class="pl-x" data-close aria-label="Fermer">×</button></header>
      <div class="pl-m-body pl-form">
        <label><span>Nom</span><input data-f="nom" value="${esc(o.nom)}" ${B && !o.isNew ? 'disabled' : ''}></label>
        ${B && o.isNew ? `<label><span>E-mail de connexion</span><input data-f="email" type="email" autocomplete="off"></label><label><span>Mot de passe provisoire (10 caractères minimum)</span><input data-f="password" type="text" autocomplete="new-password"></label>` : ''}
        <label><span>Rôle</span><select data-f="role">${(B ? ROLE_CODES : ROLE_CODES.slice(0, 4).map(([, l]) => [l, l])).map(([v, l]) => `<option value="${v}"${v === (B ? o.roleCode : o.role) ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <fieldset data-set="espaces"><legend>Espaces autorisés</legend>${espOpts.map(([v, l]) => `<label class="pl-inline"><input type="checkbox" value="${v}" ${(o.espaces || []).includes(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
        <fieldset data-set="zones"><legend>Zones</legend>${zoneOpts.map(([v, l]) => `<label class="pl-inline"><input type="checkbox" value="${v}" ${(o.zones || []).includes(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
      </div><footer class="pl-m-foot"><button class="pl-btn" data-save>Enregistrer</button></footer>`, (m) => {
      m.querySelector('[data-save]').addEventListener('click', async () => {
        const nom = m.querySelector('[data-f=nom]').value.trim(); if (!nom) return toast('Indique un nom.', 'warn');
        const pickSet = (k) => [...m.querySelectorAll(`[data-set="${k}"] input:checked`)].map((x) => x.value);
        if (B) {
          const body = { role: m.querySelector('[data-f=role]').value, espaces: pickSet('espaces'), zones: pickSet('zones') };
          const r = o.isNew
            ? await PL.api('/api/operateurs', { method: 'POST', body: JSON.stringify(Object.assign(body, { nom, email: m.querySelector('[data-f=email]').value.trim(), password: m.querySelector('[data-f=password]').value })) })
            : await PL.api(`/api/operateurs/${o.id}`, { method: 'PATCH', body: JSON.stringify(body) });
          if (!r.ok) return toast(`Refusé : ${r.body.error || r.status}`, 'warn');
          closeModal(); PL.refresh(); toast('Opérateur enregistré.', 'ok'); return;
        }
        Object.assign(o, { nom, role: m.querySelector('[data-f=role]').value, zones: pickSet('zones'), espaces: pickSet('espaces') });
        if (o.isNew) { delete o.isNew; db().operateurs.push(o); }
        localAudit({ at: Date.now(), operateur: operator(), action: 'Opérateur enregistré', cible: o.nom, detail: `${o.role} · espaces : ${o.espaces.join(', ') || 'tous'} · zones : ${o.zones.join(', ') || 'aucune'}` });
        closeModal(); PL.emit('change'); toast('Opérateur enregistré.', 'ok');
      });
    });
  }

  /* ---------- Modale, toasts ---------- */
  let lastFocus = null;
  function modal(html, bind) {
    const w = $('.pl-modal-wrap'), old = $('.pl-modal');
    const m = old.cloneNode(false); old.replaceWith(m); // nouvel élément : aucun écouteur résiduel
    if (w.hidden) lastFocus = document.activeElement;
    m.innerHTML = html; w.hidden = false; requestAnimationFrame(() => w.classList.add('in'));
    if (bind) bind(m);
    m.focus();
  }
  function closeModal() { const w = $('.pl-modal-wrap'); if (!w) return; w.classList.remove('in'); setTimeout(() => { w.hidden = true; }, reduce() ? 0 : 180); if (lastFocus && lastFocus.isConnected) lastFocus.focus(); }
  function toast(msg, tone = '') { const t = document.createElement('div'); t.className = 'pl-toast ' + tone; t.textContent = msg; $('.pl-toasts').appendChild(t); requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, 4200); }

  /* ---------- Rendu ---------- */
  function counts() {
    document.querySelectorAll('.pl-nav a').forEach((a) => {
      const v = VIEWS.find((x) => x.id === a.dataset.view), b = a.querySelector('.pl-count');
      const n = v.profil ? pending(v.profil).length : v.id === 'overview' ? pending().length : v.id === 'conformite' && backend() ? confCount() : 0;
      const was = b.textContent; b.hidden = !n || v.profil === 'menage'; b.textContent = n;
      if (n && was && was !== String(n)) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
      a.classList.toggle('on', v.id === view); a.setAttribute('aria-current', v.id === view ? 'page' : 'false');
    });
  }
  function render(enter) {
    const main = $('.pl-view'); if (!main) return; // écran de connexion affiché
    const y = main.scrollTop;
    const focusSel = document.activeElement && document.activeElement.closest('.pl-view') && document.activeElement.matches('[data-type],[data-mode-f],[data-tab],select') ? document.activeElement.outerHTML.match(/data-(type|mode-f|tab|rolefilter|audit-op)="?([^"\s>]*)/) : null;
    main.innerHTML = backend() && !PL.loaded
      ? (PL.loadError ? errorHtml('Impossible de charger les données : ' + PL.loadError) : skeletonHtml())
      : (PL.loadError ? errorHtml('Dernière mise à jour impossible : ' + PL.loadError, true) : '') + (V[view] || V.overview)();
    addCsvButtons(main);
    if (enter && !reduce()) { main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter'); }
    else main.scrollTop = y;
    if (focusSel) { const el = main.querySelector(`[data-${focusSel[1]}${focusSel[2] ? `="${focusSel[2]}"` : ''}]`); if (el) el.focus({ preventScroll: true }); }
    counts();
  }
  let rT = 0;
  const soon = () => { clearTimeout(rT); rT = setTimeout(() => { if (paused && view === 'overview') { counts(); const p = $('[data-pause]'); if (p) p.textContent = `▶ Reprendre${missed ? ` · ${missed} nouveau${missed > 1 ? 'x' : ''}` : ''}`; } else render(); }, 250); };
  function paintLink(s) {
    const el = $('[data-link]'); if (!el) return;
    el.className = 'pl-link ' + s.status;
    const q = s.outbox ? ` · ${s.outbox} en file` : '';
    el.querySelector('span').textContent = ({ live: `En direct · ${s.app} appareil${s.app > 1 ? 's' : ''} · ${s.transport.toUpperCase()}`, connecting: 'Connexion au relais…', down: 'Relais injoignable · nouvel essai', offline: 'Hors ligne', off: 'Simulation seule' }[s.status] || s.status) + q;
    el.title = s.last ? `Dernier événement reçu : ${hm(s.last)}` : '';
  }
  function paintPwa(p) {
    const ins = $('[data-install]'); if (ins) ins.hidden = !p.canInstall;
    const up = $('.pl-update'); if (up) up.hidden = !p.update;
    const net = $('.pl-net');
    if (net) { net.hidden = p.online; net.textContent = 'Hors ligne : HQ affiche les dernières données. Les décisions partiront au retour du réseau.'; }
  }

  /* ---------- Événements ---------- */
  function bind() {
    document.addEventListener('click', (e) => {
      const t = e.target;
      const tb = t.closest('[data-tab]'); if (tb) { const [g, k] = tb.dataset.tab.split(':'); tab[g] = k; render(); return; }
      const ty = t.closest('[data-type]'); if (ty) { typeFilter = ty.dataset.type; render(); return; }
      const mf = t.closest('[data-mode-f]'); if (mf) { modeFilter = mf.dataset.modeF; render(); return; }
      const o = t.closest('[data-open]'); if (o) { openDossier(o.dataset.open); return; }
      const am = t.closest('[data-aml]'); if (am) { openAlerte(am.dataset.aml); return; }
      const kx = t.closest('[data-kycx]'); if (kx) { openKycHq(kx.dataset.kycx); return; }
      const dc = t.closest('[data-decl]'); if (dc) { downloadDecl(dc.dataset.decl); return; }
      if (t.closest('[data-close]')) { closeModal(); return; }
      if (t.closest('[data-pause]')) { paused = !paused; missed = 0; render(); return; }
      if (t.closest('[data-install]')) { PL.pwa.install().then((ok) => ok && toast('HQ est installé sur cet appareil.', 'ok')); return; }
      if (t.closest('[data-update]')) { PL.pwa.update && PL.pwa.update(); return; }
      const iv = t.closest('[data-intervene]'); if (iv) { openIntervene(iv.dataset.intervene); return; }
      const al = t.closest('[data-alert]'); if (al) { const r = db().ruptures.find((x) => x.id === al.dataset.alert); PL.decide({ target: r.id, role: 'preparateur', action: 'alerte', reason: `Rappel : ${r.item} est fini${r.repl ? ', remplacement : ' + r.repl : ''}.`, operator: operator() }).then((res) => { if (!res.ok) return toast(`Refusé : ${res.error}`, 'warn'); localAudit({ at: Date.now(), operateur: operator(), action: 'Relance fin de stock', cible: r.item, detail: r.auteur }); toast('Relance envoyée aux préparateurs.', 'ok'); }); return; }
      const to = t.closest('[data-toggle-op]'); if (to && backend()) { const op = db().operateurs.find((x) => x.id === to.dataset.toggleOp); PL.api(`/api/operateurs/${op.id}`, { method: 'PATCH', body: JSON.stringify({ actif: !op.actif }) }).then((r) => { if (!r.ok) toast(`Refusé : ${r.body.error || r.status}`, 'warn'); else PL.refresh(); }); return; }
      if (to) { const op = db().operateurs.find((x) => x.id === to.dataset.toggleOp); op.actif = !op.actif; localAudit({ at: Date.now(), operateur: operator(), action: op.actif ? 'Opérateur activé' : 'Opérateur désactivé', cible: op.nom, detail: '' }); render(); return; }
      const ed = t.closest('[data-edit-op]'); if (ed) { openOperator(ed.dataset.editOp); return; }
      if (t.closest('[data-add-op]')) { openOperator(null); return; }
      if (t.closest('[data-export]')) { const rows = [['date', 'operateur', 'action', 'cible', 'detail'], ...db().audit.map((a) => [new Date(a.at).toISOString(), a.operateur, a.action, a.cible, a.detail])]; const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'journal-audit.csv'; a.click(); return; }
      const z = t.closest('[data-zoom]'); if (z && !t.closest('.pl-modal')) { modal(`<header class="pl-m-head"><h2>Aperçu</h2><button class="pl-x" data-close aria-label="Fermer">×</button></header><div class="pl-m-body"><img class="pl-zoom" src="${z.src}" alt=""></div>`); }
    });
    document.addEventListener('change', (e) => {
      if (e.target.matches('[data-rolefilter]')) { roleFilter = e.target.value; render(); }
      if (e.target.matches('[data-audit-op]')) { tab.oOp = e.target.value; render(); }
      if (e.target.matches('.pl-sim input')) { PL.simulate(e.target.checked); toast(e.target.checked ? 'Simulation activée.' : 'Simulation arrêtée : seul le flux réel s’affiche.'); }
      if (e.target.matches('.pl-op select')) { localStorage.setItem('pl.operator', e.target.value); toast(`Opérateur : ${e.target.value}`); render(); }
    });
    document.addEventListener('input', (e) => { if (e.target.matches('.pl-search input')) { query = e.target.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); render(); } });
    document.addEventListener('keydown', (e) => {
      const w = $('.pl-modal-wrap'), s = $('.pl-search input');
      if (e.key === 'Escape') { if (w && !w.hidden) { closeModal(); return; } if (s && document.activeElement === s && s.value) { s.value = ''; query = ''; render(); } }
      if (e.key === '/' && s && !e.target.closest('input, textarea, select')) { e.preventDefault(); s.focus(); }
    });
    addEventListener('hashchange', () => { view = (location.hash.slice(2) || 'overview').split('/')[0]; render(true); $('.pl-view').focus({ preventScroll: true }); $('.pl-view').scrollTop = 0; });
    PL.on('event', (ev) => {
      fresh.add(ev.id); setTimeout(() => fresh.delete(ev.id), 2500);
      if (paused) missed++;
      // pas de rafale de notifications pour l'historique rejoué au démarrage
      if (ev.source === 'app' && Date.now() - BOOT > 3000 && ['inscription', 'rupture'].includes(ev.type)) toast(`${ev.title} · ${ev.text}`, 'live');
    });
    PL.on('change', soon);
    PL.on('aml', (x) => { if (x.kind === 'alerte' && can('aml.lire')) toast(`Conformité : ${x.ids.length} nouvelle${x.ids.length > 1 ? 's' : ''} alerte${x.ids.length > 1 ? 's' : ''} AML`, 'live'); });
    PL.on('link', (s) => { paintLink(s); soon(); });
    PL.on('pwa', paintPwa);
    PL.on('outbox-sent', (n) => toast(`${n} décision${n > 1 ? 's' : ''} en attente envoyée${n > 1 ? 's' : ''} à l’application.`, 'ok'));
    PL.on('outbox-refused', ({ error }) => toast(`Une décision en attente a été refusée par le serveur : ${error}`, 'warn'));
    PL.on('remote-decision', (d) => { if (d.action === 'valider' || d.action === 'refuser' || d.action === 'demander') toast(`${d.operator} : ${{ valider: 'dossier validé', refuser: 'dossier refusé', demander: 'pièce demandée' }[d.action]}`, 'live'); });
    document.addEventListener('click', (e) => { if (e.target.closest('[data-logout]')) PL.logout(); });
  }

  /* ---------- Connexion des opérateurs ---------- */
  function loginScreen(info = {}) {
    closeModal();
    document.body.innerHTML = `<main class="pl-login">
      <form class="pl-login-card" novalidate>
        <img src="assets/logo.svg" alt="Ménagère Pro" class="pl-login-logo">
        <p class="pl-login-tag">HQ · Pilotage interne</p>
        <h1>Connexion opérateur</h1>
        ${info.expired ? '<p class="pl-login-warn">Ta session a expiré : reconnecte-toi.</p>' : ''}
        <label><span>E-mail</span><input name="email" type="email" autocomplete="username" required autofocus></label>
        <label><span>Mot de passe</span><input name="password" type="password" autocomplete="current-password" required></label>
        <p class="pl-login-err" role="alert"></p>
        <button class="pl-btn" type="submit">Se connecter</button>
        <p class="pl-login-foot">Accès réservé à l’équipe. Chaque connexion et chaque décision sont tracées.${(window.PILOTAGE_CONFIG || {}).allowDemo === false ? '' : '<br><a href="?demo=1">Ouvrir le mode démo (données simulées)</a>'}</p>
      </form></main>`;
    const f = document.querySelector('.pl-login-card');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = f.querySelector('button'), err = f.querySelector('.pl-login-err');
      b.disabled = true; b.textContent = 'Connexion…'; err.textContent = '';
      const msg = await PL.login(f.email.value.trim(), f.password.value).catch(() => 'Serveur injoignable');
      if (msg) { err.textContent = msg; b.disabled = false; b.textContent = 'Se connecter'; f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
    });
  }
  function start() {
    shell(); render(true); paintLink(PL.link); if (PL.pwa) paintPwa(PL.pwa);
    if (!VIEWS.filter(viewAllowed).some((v) => v.id === view)) { location.hash = '#/overview'; }
  }

  // démarrage : on attend de savoir si HQ est connecté (opérateur) ou en mode démo
  document.body.innerHTML = '<main class="pl-login"><p class="pl-muted">Connexion à Ménagère Pro HQ…</p></main>';
  bind();
  PL.on('need-login', loginScreen);
  PL.on('me', () => setTimeout(start));
  PL.on('mode', (m) => { PL.demoWhy = m.why; start(); });
  PL.on('offline', ({ why }) => { document.body.innerHTML = `<main class="pl-login"><div class="pl-login-card"><img src="assets/logo.svg" alt="Ménagère Pro" class="pl-login-logo"><p class="pl-login-tag">HQ · Pilotage interne</p><h1>Serveur indisponible</h1><p class="pl-login-warn" role="alert">${esc(why)}</p><button class="pl-btn" data-retry>Réessayer</button><p class="pl-login-foot">Aucune donnée n’est affichée tant que le serveur ne répond pas.</p></div></main>`; });
  PL.on('load-error', () => render());
  // Réessayer (erreur de chargement ou serveur injoignable) ; export CSV
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-retry]')) { if (PL.mode === 'backend' && PL.me) PL.refresh(); else location.reload(); }
    const x = e.target.closest('[data-csv]'); if (x) exportCsv(x.closest('.pl-card'));
  });
  PL.connect();
})();
