/* Page d'accueil « Bienvenue » : bannière tournante (un mot par acteur + informations), accueil,
   petite image + zone d'informations synchronisées, puis les 5 profils en vignettes réduites, cliquables.
   Un toucher sur un profil → la photo « s'envole » (élément partagé) vers l'en-tête de la page d'inscription du profil
   (#/inscription/<profil>, js/inscription.js), qui reprend la même image.
   Photos : assets/img/univers/<slot>.jpg d'abord (photo réelle à déposer), visuel de la bibliothèque sinon. */
(function () {
  const MP = window.MP;
  const V = 'assets/img/visuels/';
  const SLOT = 'assets/img/univers/';

  const PROFILES = [
    { id: 'menage', role: 'menagere', name: 'Ménage', slot: 'menagere', fb: V + 'BAN-01.jpg', pos: 'center 55%', alt: 'Profil Ménage : faire ses courses' },
    { id: 'boutiquier', role: 'boutique', name: 'Boutiquier', slot: 'boutique', fb: V + 'DEVANTURE.jpg', pos: 'center 60%', alt: 'Profil Boutiquier : boutique du quartier' },
    { id: 'grossiste', role: 'grossiste', name: 'Grossiste', slot: 'grossiste', fb: V + 'BAN-06.jpg', pos: 'center 45%', alt: 'Profil Grossiste : entrepôt et marchandises en gros' },
    { id: 'preparateur', role: 'preparateur', name: 'Préparateur', slot: 'preparateur', fb: V + 'PHO-10.jpg', pos: 'center 55%', alt: 'Profil Préparateur : préparation des commandes' },
    { id: 'livreur', role: 'livreur', name: 'Livreur', slot: 'livreur', fb: V + 'MOTO.jpg', pos: 'center 60%', alt: 'Profil Livreur : livraison à moto' },
  ];
  // photos du dossier univers/ seulement si elles ont été déposées (UNIVERS_PHOTOS = true) : sinon visuels de la bibliothèque, sans erreur 404
  const UNIVERS_PHOTOS = false;
  const src = (p) => (UNIVERS_PHOTOS ? SLOT + p.slot + '.jpg' : p.fb);
  const reduce = () => !!(MP.motion && MP.motion.reduce);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function bindFallback(scope) {
    scope.querySelectorAll('img[data-fb]').forEach((img) => {
      const swap = () => { if (img.getAttribute('src') !== img.dataset.fb) img.src = img.dataset.fb; };
      img.addEventListener('error', swap, { once: true });
      if (img.complete && img.naturalWidth === 0) swap();
      const ok = () => img.classList.add('is-loaded');
      img.addEventListener('load', ok); if (img.complete && img.naturalWidth) ok();
    });
  }

  /* Bannière tournante : un mot pour chaque acteur + informations générales (pas de promotion).
     Chaque message pilote aussi la zone d'informations (petite image + texte). */
  const MSG = [
    { tag: 'Ménagère Pro', short: 'Une seule appli pour tout le quartier, du marché à ta porte.', title: 'Le marché et les boutiques du quartier, chez toi', text: 'Tu choisis, on prépare avec soin, on livre à ta porte.', img: V + 'BAN-01.jpg' },
    { pf: 'menage', tag: 'Ménage', short: 'Tes courses du quotidien, sans te déplacer.', title: 'Pour les ménages', text: 'Écris, dicte ou photographie ta liste : on compose ton panier dans ton budget.', img: V + 'PHO-02.jpg' },
    { pf: 'boutiquier', tag: 'Boutique', short: 'Ta boutique de quartier, ouverte à tout le quartier.', title: 'Pour les boutiques du quartier', text: 'Tes rayons trouvent de nouvelles clientes, juste à côté de chez toi.', img: V + 'DEVANTURE.jpg' },
    { pf: 'grossiste', tag: 'Grossiste', short: 'Tes cartons et tes sacs, droit vers les boutiques.', title: 'Pour les grossistes', text: 'Tu approvisionnes les boutiques validées, en lots et en gros.', img: V + 'BAN-06.jpg' },
    { pf: 'preparateur', tag: 'Préparateur', short: 'Chaque panier trié, pesé et scellé avec soin.', title: 'Pour les préparateurs', text: 'Tu achètes au marché, tu assembles les commandes, tu fais la différence.', img: V + 'PHO-10.jpg' },
    { pf: 'livreur', tag: 'Livreur', short: 'Une tournée claire, de la collecte à la porte.', title: 'Pour les livreurs', text: 'Des arrêts dans l’ordre, une remise simple par code, tes gains suivis.', img: V + 'MOTO.jpg' },
    { tag: 'Bon à savoir', short: 'Paiement par Mobile Money ou à la livraison.', title: 'Payer simplement', text: 'MTN, Orange, Moov, Wave, ou en espèces à la réception.', img: V + 'PHO-05.jpg' },
    { tag: 'Liste Magique', short: 'Écris, dicte ou photographie ta liste.', title: 'La Liste Magique', text: 'Même une liste écrite à la main sur papier : on la lit pour toi.', img: V + 'SCAN-exemple.jpg' },
  ];
  const EVERY = 4200;

  function render() {
    const web = innerWidth >= 900 && !matchMedia('(display-mode: standalone)').matches
      ? `<a data-role="operations">Centre opérations (web)</a>` : '';
    return `<div class="pf">
      <section class="pf-ban" aria-roledescription="carrousel" aria-label="Messages Ménagère Pro" style="--every:${EVERY}ms">
        <div class="pf-ban-track" aria-live="off">${MSG.map((m, i) => `<button type="button" class="pf-ban-slide${i ? '' : ' on'}" data-msg="${i}" ${i ? 'aria-hidden="true" tabindex="-1"' : ''} ${m.pf ? `data-pf-go="${m.pf}"` : ''}>
          <span class="pf-ban-tag">${esc(m.tag)}</span><span class="pf-ban-txt">${esc(m.short)}</span></button>`).join('')}</div>
        <div class="pf-ban-ctrl">
          <div class="pf-ban-dots" role="tablist" aria-label="Choisir un message">${MSG.map((m, i) => `<button type="button" role="tab" class="pf-dot${i ? '' : ' on'}" data-dot="${i}" aria-label="${esc(m.tag)}" aria-selected="${!i}"><i></i></button>`).join('')}</div>
          <button type="button" class="pf-ban-pause" data-pause aria-label="Mettre en pause les messages"><span></span><span></span></button>
        </div>
      </section>
      <header class="pf-head"><img class="pf-logo" src="assets/logo.svg" alt="Ménagère Pro"></header>
      <section class="pf-hello">
        <h1 class="pf-h1">Bienvenue sur Ménagère Pro</h1>
        <p class="pf-sub">Le quartier, au cœur de chaque livraison.</p>
      </section>
      <section class="pf-info" aria-live="polite">
        <span class="pf-thumb" aria-hidden="true"><img class="on" src="${MSG[0].img}" alt=""><img alt=""></span>
        <div class="pf-info-txt"><p class="pf-info-tag">${esc(MSG[0].tag)}</p><h2 class="pf-info-h">${esc(MSG[0].title)}</h2><p class="pf-info-p">${esc(MSG[0].text)}</p></div>
      </section>
      <p class="pf-ask">Qui es-tu&nbsp;? <span>Choisis ton profil pour t’inscrire.</span></p>
      <main class="pf-grid" aria-label="Choisis ton profil pour t’inscrire">
        ${PROFILES.map((p, i) => `<a class="pf-tile" href="#/inscription/${p.id}" data-pf="${p.id}" style="--i:${i}" aria-label="${esc(p.name)} : s’inscrire">
          <img class="pf-img" src="${src(p)}" data-fb="${p.fb}" alt="${esc(p.alt)}" style="object-position:${p.pos}" decoding="async">
          <span class="pf-name">${esc(p.name)}</span></a>`).join('')}
      </main>
      <footer class="pf-foot">${web}</footer>
    </div>`;
  }

  // élément partagé : un clone fixe de la photo, que la page d'inscription fait atterrir dans son en-tête
  function launch(tile) {
    const p = PROFILES.find((x) => x.id === tile.dataset.pf);
    const img = tile.querySelector('.pf-img');
    if (!reduce()) {
      const r = img.getBoundingClientRect();
      const ghost = document.createElement('div');
      ghost.className = 'pf-ghost';
      ghost.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(tile).borderRadius}`;
      ghost.innerHTML = `<img src="${img.currentSrc || img.src}" alt="" style="object-position:${p.pos}">`;
      document.body.appendChild(ghost);
      MP.univers.handoff = { ghost, rect: r, profile: p.id };
      tile.closest('.pf').classList.add('is-leaving');
      tile.classList.add('is-picked');
    }
    setTimeout(() => { location.hash = `#/inscription/${p.id}`; }, reduce() ? 0 : 90);
  }

  function mount(rootEl) {
    rootEl.innerHTML = render();
    const box = rootEl.querySelector('.pf');
    bindFallback(box);
    if (reduce()) box.classList.add('is-in'); else requestAnimationFrame(() => box.classList.add('is-in'));
    box.addEventListener('click', (e) => {
      const t = e.target.closest('.pf-tile'); if (!t) return;
      e.preventDefault(); launch(t);
    });
    rotator(box);
  }

  /* ---------- Rotation de la bannière et de la zone d'informations ----------
     Un message toutes les 4,2 s : l'ancien sort vers le haut, le nouveau entre par le bas (transform + opacity).
     La barre du point actif se remplit pendant l'affichage. Pause : bouton, survol, focus clavier, onglet masqué.
     prefers-reduced-motion : pas de défilement automatique, changement au clic sur les points. */
  function rotator(box) {
    const slides = [...box.querySelectorAll('.pf-ban-slide')], dots = [...box.querySelectorAll('.pf-dot')];
    const ban = box.querySelector('.pf-ban'), pauseBtn = box.querySelector('[data-pause]');
    const info = box.querySelector('.pf-info'), imgs = [...info.querySelectorAll('.pf-thumb img')];
    let i = 0, timer = 0, userPaused = reduce(), hover = false;
    MSG.forEach((m) => { const im = new Image(); im.src = m.img; }); // préchargement : pas de trou au changement
    const running = () => !userPaused && !hover && !document.hidden && box.isConnected;
    function show(n) {
      if (n === i) return;
      const prev = slides[i]; i = (n + MSG.length) % MSG.length; const next = slides[i], m = MSG[i];
      prev.classList.remove('on'); prev.classList.add('out'); prev.setAttribute('aria-hidden', 'true'); prev.tabIndex = -1;
      setTimeout(() => prev.classList.remove('out'), 520);
      next.classList.add('on'); next.removeAttribute('aria-hidden'); next.tabIndex = 0;
      dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-selected', k === i); d.classList.remove('run'); });
      // image : fondu enchaîné entre deux calques
      const [a, b] = imgs[0].classList.contains('on') ? imgs : [imgs[1], imgs[0]];
      b.src = m.img; b.classList.add('on'); a.classList.remove('on');
      // texte : sortie, mise à jour, entrée
      const txt = info.querySelector('.pf-info-txt');
      txt.classList.add('swap');
      setTimeout(() => {
        txt.querySelector('.pf-info-tag').textContent = m.tag;
        txt.querySelector('.pf-info-h').textContent = m.title;
        txt.querySelector('.pf-info-p').textContent = m.text;
        txt.classList.remove('swap');
      }, reduce() ? 0 : 220);
      arm();
    }
    function arm() {
      clearTimeout(timer);
      const d = dots[i]; d.classList.remove('run'); void d.offsetWidth;
      ban.classList.toggle('paused', !running());
      if (!running()) return;
      d.classList.add('run');
      timer = setTimeout(() => show(i + 1), EVERY);
    }
    const setPause = (p) => {
      userPaused = p;
      pauseBtn.classList.toggle('is-paused', p);
      pauseBtn.setAttribute('aria-label', p ? 'Reprendre les messages' : 'Mettre en pause les messages');
      arm();
    };
    pauseBtn.addEventListener('click', () => setPause(!userPaused));
    box.querySelector('.pf-ban-dots').addEventListener('click', (e) => { const d = e.target.closest('[data-dot]'); if (d) show(+d.dataset.dot); });
    box.querySelector('.pf-ban-track').addEventListener('click', (e) => {
      const s = e.target.closest('[data-pf-go]'); if (!s) return;
      const tile = box.querySelector(`.pf-tile[data-pf="${s.dataset.pfGo}"]`); if (tile) launch(tile);
    });
    ban.addEventListener('mouseenter', () => { hover = true; arm(); });
    ban.addEventListener('mouseleave', () => { hover = false; arm(); });
    ban.addEventListener('focusin', () => { hover = true; arm(); });
    ban.addEventListener('focusout', () => { hover = false; arm(); });
    const onVis = () => { if (!box.isConnected) return document.removeEventListener('visibilitychange', onVis); arm(); };
    document.addEventListener('visibilitychange', onVis);
    if (userPaused) setPause(true); else arm();
  }

  MP.univers = { PROFILES, render, mount, src, bindFallback, handoff: null };
})();
