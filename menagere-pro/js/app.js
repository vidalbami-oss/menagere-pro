/* Ménagère Pro — router, layouts and interactions. */
(function () {
  const MP = window.MP;
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.getElementById('root');
  let timers = [];
  let current = { space: null, screen: null };

  /* ---------------- Routing ----------------
     #/                         -> hub
     #/<space>/<screen>         -> screen
     #/inscription/<profil>     -> inscription du profil (js/inscription.js)
     #/<space>/<screen>?mobile  -> desk space rendered in a 360×800 frame */
  function parse() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, query = ''] = h.split('?');
    const [space, screen] = path.split('/').map(decodeURIComponent);
    return { space: space || null, screen: screen || null, mobile: /(^|&)mobile/.test(query) };
  }

  function resolve(target, fromSpace) {
    if (!target) return null;
    if (target === 'hub') return '#/';
    let space = fromSpace, screen = target;
    if (target.includes(':')) [space, screen] = target.split(':');
    const mobile = parse().mobile && MP.spaces[space] && MP.spaces[space].layout === 'desk';
    return `#/${space}/${screen}${mobile ? '?mobile' : ''}`;
  }
  MP.go = function (target) {
    if (target === 'back') { history.back(); return; }
    const { space } = parse();
    let s = space, sc = target;
    if (target && target.includes(':')) [s, sc] = target.split(':');
    if (target !== 'hub' && !(MP.screens[s] && MP.screens[s][sc])) {
      toast('Écran non disponible dans la maquette');
      console.warn('[MP] missing screen', s, sc);
      return;
    }
    location.hash = resolve(target, space);
  };

  /* ---------------- Helpers ---------------- */
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const logo = (cls = 'logo') => `<img class="${cls}" src="assets/logo.svg" alt="Ménagère Pro">`;
  const val = (v, ctx) => (typeof v === 'function' ? v(ctx) : v) || '';

  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400);
  }
  MP.toast = toast;

  /* ---------------- Layouts ---------------- */
  function navApp(space, active) {
    return `<nav class="bnav">${space.nav.map((n) => `
      <button class="tab${n.id === active ? ' on' : ''}${n.special ? ' special' : ''}" data-go="${n.go}"${n.w ? ` style="flex:${n.w} 1 0"` : ''}>
        <img class="icon" src="${n.icon}" alt=""><span>${esc(n.label)}</span></button>`).join('')}</nav>`;
  }

  function layoutApp(space, sc) {
    const nav = sc.nav === false || sc.nav == null ? '' : navApp(space, sc.nav);
    return `<div class="l-app">
      <header>${logo()}</header>
      <div class="scroll"><div class="parcours">${val(sc.html, sc)}</div></div>
      <div class="action">${val(sc.actions, sc)}</div>
      ${nav}
    </div>`;
  }

  function layoutField(space, sc) {
    const back = sc.back ? `<a class="fback" data-go="${sc.back.go}"><img class="icon" src="${space.backIcon}" alt="">${esc(sc.back.label || 'Retour')}</a>` : '';
    const navItems = space.nav.map((n) => `<button class="tab${n.id === sc.nav ? ' on' : ''}" data-go="${n.go}"><img class="icon" src="${n.icon}" alt=""><span>${esc(n.label)}</span></button>`).join('');
    const hasNav = sc.nav !== false && sc.nav != null;
    return `<div class="l-field">
      <div class="top">
        <p class="statusbar">${'9:41                         Android'}</p>
        ${logo()}
        ${back}
        <h1 class="ftitle">${esc(sc.title)}</h1>
      </div>
      <div class="body"><div class="corps">${val(sc.html, sc)}</div></div>
      <div class="factions">${val(sc.actions, sc)}</div>
      <nav class="fnav${hasNav ? '' : ' hidden'}">${hasNav ? navItems : ''}</nav>
    </div>`;
  }

  /* Menu à trois barres (espace Grossiste) : les rubriques sont regroupées dans un déroulé
     au lieu d'une barre latérale. Rubrique active : écran explicitement listé (match), sinon sc.nav. */
  function menuActive(space, sc, screenId) {
    const m = space.menu;
    return m.find((x) => (x.match || []).includes(screenId))
      || (sc.nav && m.find((x) => x.nav && x.nav === sc.nav))
      || m.find((x) => screenId.startsWith(x.go.replace(/s$/, '')))   // order → Commande, catalog-… → Catalogue
      || m[0];
  }
  function layoutDeskMenu(space, sc, screenId) {
    const act = menuActive(space, sc, screenId);
    const items = space.menu.map((n, i) => `<a class="gm-item${n === act ? ' on' : ''}" href="#/${space.id}/${n.go}" data-gm-go="${n.go}" role="menuitem" style="--i:${i}"${n === act ? ' aria-current="page"' : ''}>
        <img class="icon" src="${n.icon}" alt=""><span>${esc(n.label)}</span><i class="gm-check" aria-hidden="true"></i></a>`).join('');
    const head = sc.headerHtml ? val(sc.headerHtml, sc) : `<span class="gm-org">${esc(sc.header || space.header)}</span>`;
    const title = sc.title && sc.pageTitle !== false
      ? `<div class="page-title"><h1>${esc(sc.title)}</h1>${sc.subtitle ? `<p>${esc(sc.subtitle)}</p>` : ''}</div>` : '';
    return `<div class="desk"><div class="l-desk gm" style="grid-template-columns:1fr">
      <div class="main">
        <div class="dhead gm-head">
          <div class="gm-left">
            <button type="button" class="gm-burger" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="gm-menu" aria-haspopup="menu"><span></span><span></span><span></span></button>
            ${logo('logo gm-logo')}
            <span class="gm-current"><small>${esc(space.sideLabel)}</small><b>${esc(act.label)}</b></span>
          </div>
          <div class="gm-right">${head}</div>
          <div class="gm-menu" id="gm-menu" role="menu" aria-label="Rubriques grossiste" hidden>
            <nav class="gm-list">${items}</nav>
            <div class="gm-foot"><span>${esc(space.foot[0])}</span><span class="t-green">${esc(space.foot[1])}</span></div>
          </div>
        </div>
        <div class="gm-veil" hidden></div>
        <div class="dbody">${title}${val(sc.html, sc)}</div>
      </div>
    </div>${sc.modal ? `<div class="overlay"><div class="modal">${val(sc.modal, sc)}</div></div>` : ''}</div>`;
  }

  function layoutDesk(space, sc, screenId) {
    if (space.menu) return layoutDeskMenu(space, sc, screenId);
    const active = sc.nav === undefined ? null : sc.nav;
    const items = space.nav.map((n) => `<a class="item${n.id === active ? ' on' : ''}" data-go="${n.go}"><img class="icon" src="${n.icon}" alt=""><span>${esc(n.label)}</span></a>`).join('');
    const title = sc.title && sc.pageTitle !== false
      ? `<div class="page-title"><h1>${esc(sc.title)}</h1>${sc.subtitle ? `<p>${esc(sc.subtitle)}</p>` : ''}</div>` : '';
    const noSide = sc.side === false;
    return `<div class="desk"><div class="l-desk"${noSide ? ' style="grid-template-columns:1fr"' : ''}>
      ${noSide ? '' : `<aside class="side">${logo()}<p class="space-label">${esc(space.sideLabel)}</p><nav>${items}</nav>
        <div class="foot"><p>${esc(space.foot[0])}</p><p class="t-green">${esc(space.foot[1])}</p></div></aside>`}
      <div class="main">
        <div class="dhead">${sc.headerHtml ? val(sc.headerHtml, sc) : `<span>${esc(sc.header || space.header)}</span>`}</div>
        <div class="dbody">${title}${val(sc.html, sc)}</div>
      </div>
    </div>${sc.modal ? `<div class="overlay"><div class="modal">${val(sc.modal, sc)}</div></div>` : ''}</div>`;
  }

  /* ---------------- Toolbar + Hub ---------------- */
  function toolbar(spaceId, screenId) {
    const space = MP.spaces[spaceId];
    if (MP.store.role && MP.store.role !== 'demo') {
      return `<div class="toolbar">
        <a class="tb-home" href="#/" data-switch-role>‹ Changer de profil</a>
        <span class="tb-space">${esc(space.name)}</span><span class="tb-spacer"></span>
      </div>`;
    }
    const list = MP.screens[spaceId] || {};
    const opts = Object.keys(list).map((id) => `<option value="${esc(id)}"${id === screenId ? ' selected' : ''}>${esc(id)} — ${esc(list[id].label || list[id].title || '')}</option>`).join('');
    const ids = Object.keys(list); const i = ids.indexOf(screenId);
    const prev = ids[i - 1], next = ids[i + 1];
    const isDesk = space.layout === 'desk';
    const mobile = parse().mobile;
    return `<div class="toolbar">
      <a class="tb-home" href="#/espaces">← Espaces</a>
      <span class="tb-space">${esc(space.name)}</span>
      <select aria-label="Aller à l’écran" data-picker>${opts}</select>
      <button class="tb-btn tb-hide-sm" title="Écran précédent" ${prev ? `data-go="${prev}"` : 'disabled'}>‹</button>
      <button class="tb-btn tb-hide-sm" title="Écran suivant" ${next ? `data-go="${next}"` : 'disabled'}>›</button>
      <span class="tb-spacer"></span>
      ${isDesk ? '' : `<button class="tb-btn tb-hide-sm" data-frame-toggle aria-pressed="${!!(MP.adaptive && MP.adaptive.framed())}">${MP.adaptive && MP.adaptive.framed() ? 'Plein écran' : 'Cadre téléphone'}</button>`}
      ${isDesk ? `<a class="tb-btn tb-hide-sm" href="#/${spaceId}/${screenId}${mobile ? '' : '?mobile'}">${mobile ? 'Vue web' : 'Vue mobile'}</a>` : ''}
    </div>`;
  }

  function hub() {
    const cards = Object.values(MP.spaces).map((s) => {
      const second = s.id === 'operations' ? 'Alertes' : 'Inscription';
      const extra = s.id === 'grossiste' ? `<a class="btn secondary" href="#/grossiste/${s.start}?mobile">Mobile</a>` : '';
      return `<div class="space-card">
        <p class="eyebrow">${esc(s.eyebrow)}</p><h2>${esc(s.name)}</h2>
        <p class="txt">${HUB_TXT[s.id]}</p>
        <div class="btns"><a class="btn secondary" href="#/${s.id}/${s.start}">Ouvrir</a><a class="btn secondary" href="#/${s.id}/${s.signup}">${second}</a>${extra}</div>
      </div>`;
    }).join('');
    const count = Object.values(MP.screens).reduce((n, o) => n + Object.keys(o).length, 0);
    return `<div class="hub">
      <div class="hub-head">${logo()}<p>PROTOTYPE DE SERVICE · ABIDJAN</p></div>
      <div class="hub-hero">
        <div class="hub-intro">
          <p class="eyebrow">MÉNAGÈRE PRO</p>
          <h1>Le quartier, au cœur<br>de chaque livraison.</h1>
          <p class="txt">Boutiques, marché et livraisons groupées à Abidjan.<br>Choisis un espace pour découvrir ses parcours.</p>
          <p class="meta">ANDROID 360 × 800     WEB 1440     FRANÇAIS     ${count} ÉCRANS</p>
        </div>
        <img class="hub-photo" src="assets/img/visuels/BAN-01.jpg" alt="Panier du marché">
      </div>
      <div class="hub-spaces">${cards}</div>
      <div class="hub-start">
        <a class="btn" href="#/menagere/welcome">Commencer côté ménagère</a>
        <p>Des accès séparés : les grossistes sont réservés aux boutiques validées.<br>Données de démonstration : paiements, SMS, appels et imports sont simulés.</p>
      </div>
    </div>`;
  }
  const HUB_TXT = {
    menagere: 'Boutiques et marché du quartier.<br>Commande, paie et suis ton panier.',
    boutique: 'Préparez les paniers et commandez<br>chez vos grossistes.',
    grossiste: 'Commandes, catalogue et relevés.<br>Uniquement vos boutiques clientes.',
    preparateur: 'Achats regroupés, budget et paniers.<br>Du marché à la remise au livreur.',
    livreur: 'Une tournée, des arrêts ordonnés.<br>Collecte, remise par PIN et gains.',
    operations: 'Tournées, alertes et comptes.<br>Pilotez l’activité à Abidjan.',
  };

  /* ---------------- Accueil « Qui es-tu ? » (entrée de l'application) ---------------- */
  const ROLES = [
    { id: 'menagere', name: 'Ménagère', txt: 'Je commande au marché et dans les boutiques de mon quartier.' },
    { id: 'boutique', name: 'Boutique du quartier', txt: 'Je prépare les paniers et je m’approvisionne chez les grossistes.' },
    { id: 'grossiste', name: 'Grossiste', txt: 'Je fournis les boutiques du quartier.' },
    { id: 'preparateur', name: 'Préparateur au marché', txt: 'Je reçois les commandes, j’achète au marché et je compose les paniers.' },
    { id: 'livreur', name: 'Livreur', txt: 'Je collecte et je livre les commandes du quartier.' },
  ];
  const entry = (r) => (MP.store.isRegistered(r) ? MP.spaces[r].start : MP.spaces[r].signup);
  const WHOLESALE =/^(states-)?(wholesal|supply|adjusted|receive|discrepancy|received)/;
  const isMobileDevice = () => innerWidth < 900 || matchMedia('(display-mode: standalone)').matches;

  function rolePicker() {
    const cards = ROLES.map((r) => `<button class="card" data-role="${r.id}"><p class="card-title">${esc(r.name)}</p><p class="card-text">${esc(r.txt)}</p></button>`).join('');
    const web = isMobileDevice()
      ? `<p class="small center w100">Centre opérations : accessible uniquement sur le web.</p>`
      : `<a class="btn secondary" data-role="operations">Centre opérations (web)</a>`;
    return `<div class="l-app">
      <header>${logo()}</header>
      <div class="scroll"><div class="parcours">
        <h1 class="h1">Bienvenue sur Ménagère Pro</h1>
        <p class="p">Le quartier, au cœur de chaque livraison. Qui es-tu&nbsp;?</p>
        <img class="photo" style="height:134px" src="assets/img/visuels/BAN-01.jpg" alt="Panier de légumes du marché">
        ${cards}
        ${web}
        <a class="small t-green w100 center" href="#/espaces">Voir tous les espaces (démo)</a>
      </div></div>
    </div>`;
  }

  function webOnly() {
    return `<div class="l-app"><header>${logo()}</header><div class="scroll"><div class="parcours">
      <h1 class="h1">Accès web uniquement</h1>
      <p class="p">Le centre opérations s’utilise sur un ordinateur, depuis le navigateur. Ouvre cette adresse sur un écran large.</p>
      <a class="btn" href="#/" data-switch-role>Choisir un autre profil</a>
    </div></div></div>`;
  }

  /* ---------------- Render ---------------- */
  function render() {
    timers.forEach(clearTimeout); timers = [];
    const { space: spaceId, screen, mobile } = parse();
    const space = MP.spaces[spaceId];
    const role = MP.store.role;
    if (spaceId === 'espaces') { MP.store.setRole('demo'); document.title = 'Ménagère Pro · Tous les espaces'; root.innerHTML = hub(); window.scrollTo(0, 0); if (MP.motion) MP.motion.enter(root); return; }
    if (spaceId === 'inscription' && MP.inscription) { MP.inscription.mount(root, screen); return; }
    if (!space) {
      if (role && role !== 'demo' && MP.spaces[role]) { location.replace(`#/${role}/${entry(role)}`); return; }
      document.title = 'Ménagère Pro';
      // Page de bienvenue « Vos univers » (js/univers.js) ; repli sur l'ancien choix de profil
      if (MP.univers) { MP.univers.mount(root); window.scrollTo(0, 0); return; }
      root.innerHTML = `<div class="stage" style="padding-top:16px"><div class="device">${rolePicker()}</div></div>`; fit(); if (MP.motion) MP.motion.enter(root); return;
    }
    // Accès par profil : chacun ne voit que son espace (la démo voit tout).
    if (role !== 'demo') {
      if (!role) { location.replace('#/'); return; }
      if (role !== spaceId) { toast(`Espace réservé au profil ${space.name}`); location.replace(`#/${role}/${entry(role)}`); return; }
      // Grossistes : visibles uniquement par une boutique du quartier enregistrée et validée.
      if (spaceId === 'boutique' && WHOLESALE.test(screen || '') && !MP.store.isRegistered('boutique')) {
        location.replace('#/boutique/blocked'); return;
      }
      if (spaceId === 'operations' && isMobileDevice()) { root.innerHTML = `<div class="stage" style="padding-top:16px"><div class="device">${webOnly()}</div></div>`; fit(); return; }
    }
    const list = MP.screens[spaceId] || {};
    const screenId = list[screen] ? screen : (list[space.start] ? space.start : Object.keys(list)[0]);
    const sc = list[screenId];
    if (!sc) { root.innerHTML = toolbar(spaceId, '') + `<div class="stage"><p>Aucun écran.</p></div>`; return; }
    current = { space: spaceId, screen: screenId };
    document.title = `${sc.title || screenId} · ${space.name} · Ménagère Pro`;

    const layout = sc.layout || space.layout;
    const body = layout === 'desk' ? layoutDesk(space, sc, screenId) : layout === 'field' ? layoutField(space, sc) : layoutApp(space, sc);
    const framed = layout !== 'desk' || mobile;
    root.innerHTML = toolbar(spaceId, screenId) +
      (framed ? `<div class="stage"><div class="device">${body}</div></div>` : `<div class="stage is-desk">${body}</div>`);
    fit();
    window.scrollTo(0, 0);
    root.querySelectorAll('[data-auto-go]').forEach((el) => {
      timers.push(setTimeout(() => MP.go(el.dataset.autoGo), +(el.dataset.delay || 2500)));
    });
    if ((screenId === space.start || (spaceId === 'boutique' && screenId === 'validated')) && role === spaceId) MP.store.setRegistered(spaceId);
    if (typeof sc.init === 'function') sc.init(root.querySelector('.device, .stage'));
    if (MP.flow) MP.flow.enter(spaceId, screenId, root);
    if (MP.motion) MP.motion.enter(root);
  }
  // Laisse ~120 ms à l'effet de toucher avant de changer d'écran.
  let navPending = false;
  function later(fn) {
    if (!MP.motion || MP.motion.reduce) { fn(); return; }
    if (navPending) return;
    navPending = true;
    setTimeout(() => { navPending = false; fn(); }, 120);
  }

  function fit() {
    const d = $('.device'); if (!d || innerWidth <= 520 || document.documentElement.classList.contains('mp-wide')) return;
    const avail = innerHeight - parseInt(getComputedStyle(document.documentElement).getPropertyValue('--toolbar-h')) - 32;
    d.style.setProperty('--fit', Math.min(1, avail / 800).toFixed(3));
  }

  /* ---------------- Menu à trois barres (Grossiste) ----------------
     Ouverture : voile 200 ms, panneau fondu + translateY(-8px → 0) 260 ms, rubriques échelonnées de 35 ms.
     Fermeture : 180 ms, puis hidden. Sélection : état actif immédiat, fermeture, puis changement d'écran. */
  const GM = {
    el: () => $('.gm-menu'),
    isOpen: () => { const m = GM.el(); return !!m && !m.hidden && !m.classList.contains('closing'); },
    open() {
      const m = GM.el(); if (!m || GM.isOpen()) return;
      const veil = $('.gm-veil'), btn = $('.gm-burger');
      m.hidden = false; veil.hidden = false; m.classList.remove('closing');
      requestAnimationFrame(() => { m.classList.add('open'); veil.classList.add('open'); });
      btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', 'Fermer le menu'); btn.classList.add('is-open');
      const act = m.querySelector('.gm-item.on') || m.querySelector('.gm-item');
      setTimeout(() => act && act.focus({ preventScroll: true }), MP.motion && MP.motion.reduce ? 0 : 60);
    },
    close(focusBtn = true) {
      const m = GM.el(); if (!m || m.hidden) return;
      const veil = $('.gm-veil'), btn = $('.gm-burger');
      m.classList.remove('open'); veil.classList.remove('open'); m.classList.add('closing');
      btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Ouvrir le menu'); btn.classList.remove('is-open');
      const done = () => { if (!m.classList.contains('closing')) return; m.hidden = true; veil.hidden = true; m.classList.remove('closing'); };
      if (MP.motion && MP.motion.reduce) done(); else setTimeout(done, 180);
      if (focusBtn) btn.focus({ preventScroll: true });
    },
  };
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('.gm-burger')) { e.preventDefault(); GM.isOpen() ? GM.close() : GM.open(); return; }
    if (t.closest('.gm-veil')) { GM.close(); return; }
    const it = t.closest('.gm-item');
    if (it) {
      e.preventDefault(); e.stopImmediatePropagation();
      const m = GM.el();
      m.querySelectorAll('.gm-item').forEach((x) => { x.classList.toggle('on', x === it); x.toggleAttribute('aria-current', x === it); });
      const cur = $('.gm-current b'); if (cur) cur.textContent = it.querySelector('span').textContent;
      GM.close(false);
      const go = it.dataset.gmGo;
      setTimeout(() => { if (current.screen === go) { toast('Vous y êtes déjà'); return; } MP.go(go); }, MP.motion && MP.motion.reduce ? 0 : 170);
    }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!GM.isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); GM.close(); return; }
    const items = [...GM.el().querySelectorAll('.gm-item')], i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); items[e.key === 'Home' ? 0 : items.length - 1].focus(); }
    else if (e.key === 'Tab') { // le focus reste entre le bouton et les rubriques
      const btn = $('.gm-burger'), f = [btn, ...items], j = f.indexOf(document.activeElement);
      e.preventDefault(); f[(j + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  /* ---------------- Interactions ---------------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    const pick = t.closest('[data-role]');
    if (pick) {
      e.preventDefault();
      const r = pick.dataset.role; const sp = MP.spaces[r];
      later(() => { MP.store.setRole(r); location.hash = `#/${r}/${entry(r)}`; });
      return;
    }
    if (t.closest('[data-switch-role]')) { MP.store.setRole(null); return; }
    const stepBtn = t.closest('.stepper button');
    if (stepBtn) {
      const v = stepBtn.parentElement.querySelector('.val');
      const step = +(stepBtn.dataset.step || (stepBtn.textContent.trim() === '+' ? 1 : -1));
      const min = +(stepBtn.parentElement.dataset.min || 0);
      const n = Math.max(min, (parseFloat(v.textContent) || 0) + step);
      v.textContent = n + (v.dataset.unit ? ' ' + v.dataset.unit : '');
      if (MP.motion) MP.motion.pop(v);
      e.preventDefault(); return;
    }
    const chip = t.closest('.chip, .option');
    if (chip && !chip.hasAttribute('data-go')) {
      const group = chip.closest('[data-single], [data-choice]');
      if (group) group.querySelectorAll('.chip.on, .option.on').forEach((c) => c !== chip && c.classList.remove('on'));
      chip.classList.toggle('on', group ? true : !chip.classList.contains('on'));
      if (!chip.dataset.go) return;
    }
    const sw = t.closest('.switch, [data-toggle]');
    if (sw) { sw.classList.toggle('on'); if (sw.dataset.toast) toast(sw.dataset.toast); return; }
    const tst = t.closest('[data-toast]');
    if (tst && !tst.dataset.go) { e.preventDefault(); toast(tst.dataset.toast); return; }
    const go = t.closest('[data-go]');
    if (go) {
      e.preventDefault();
      if (go.dataset.toast) toast(go.dataset.toast);
      const target = go.dataset.go;
      later(() => MP.go(target));
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.matches('[data-picker]')) MP.go(e.target.value);
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.closest('.otp') && el.value.length >= 1) {
      el.value = el.value.slice(-1);
      const next = el.nextElementSibling; if (next && next.tagName === 'INPUT') next.focus();
    }
  });
  document.addEventListener('keydown', (e) => {
    const el = e.target;
    if (el.closest && el.closest('.otp') && e.key === 'Backspace' && !el.value) {
      const prev = el.previousElementSibling; if (prev) prev.focus();
    }
    if ((e.key === 'Enter' || e.key === ' ') && el.matches && el.matches('[data-go]:not(a):not(button)')) { e.preventDefault(); el.click(); }
  });

  window.addEventListener('hashchange', render);
  window.addEventListener('resize', fit);
  render();
})();
