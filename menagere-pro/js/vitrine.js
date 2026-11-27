/* Ménagère Pro — vitrine d'accueil animée (Ménagère « home », Boutique « dashboard »).
   Hiérarchie, de haut en bas :
     1. Header : logo + onglets de raccourcis (indicateur actif animé)
        + bouton Grossiste « trois barres » (BOUTIQUE UNIQUEMENT — la ménagère ne voit jamais les grossistes)
     2. Bannière animée (diaporama, indicateurs à remplissage, glisser au doigt, pause à l'interaction)
     3. Articles qui défilent comme la bannière (même rythme, synchronisés avec la diapo active)
     4. Flux principal : le contenu d'origine de l'écran, défilement vertical natif + apparition douce
   Tout est en transform / opacity (GPU) et respecte prefers-reduced-motion. */
(function () {
  const MP = window.MP;
  const reduce = () => !!(MP.motion && MP.motion.reduce);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fcfa = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' F';
  // Bannières de la bibliothèque Figma (BAN-04, 05 et 08 restent des aplats, comme dans Figma)
  const B = (id) => `assets/img/visuels/${id}.jpg`;
  const SLIDE_MS = 5200; // durée d'une diapo (bannière et articles partagent ce rythme)

  /* ---------------- Contenus ---------------- */
  const CONF = {
    'menagere:home': {
      mode: 'detail',
      tabs: [['all', 'Pour toi'], ['vivrier', 'Marché'], ['riz', 'Épicerie'], ['bebe', 'Bébé'], ['hygiene', 'Maison']],
      slides: [
        { img: B('BAN-01'), eyebrow: 'Livraison demain', title: 'Le marché de Cocody, livré chez toi', cta: 'Voir les boutiques', go: 'shops', rayon: 'vivrier' },
        { img: B('BAN-02'), eyebrow: 'Frais du jour', title: 'Tomates, piment, aubergines au juste prix', cta: 'Faire mon marché', go: 'catalog', rayon: 'legumes' },
        { img: B('BAN-03'), eyebrow: 'Épicerie', title: 'Riz, huile, lait : l’essentiel de la semaine', cta: 'Voir le rayon', go: 'catalog', rayon: 'riz' },
        { tone: 'mangue', eyebrow: 'Liste magique', title: 'Écris ou dis ta liste, on s’occupe du reste', cta: 'Essayer', go: 'magic', rayon: 'bebe' },
      ],
      articles: 'Produits du moment',
      go: 'catalog',
    },
    'boutique:dashboard': {
      mode: 'gros',
      grossiste: true,
      tabs: [['all', 'Aujourd’hui'], ['riz', 'Épicerie'], ['legumes', 'Frais'], ['boissons', 'Boissons'], ['hygiene', 'Hygiène']],
      slides: [
        { tone: 'deep', eyebrow: '3 paniers à préparer', title: 'Prochain retrait aujourd’hui à 8 h', cta: 'Préparer', go: 'baskets', rayon: 'legumes' },
        { img: B('BAN-06'), eyebrow: 'Dépôt du Vivrier', title: 'Riz local : 5 500 F le sac dès 5 sacs', cta: 'Commander', go: 'wholesalecatalog', rayon: 'riz', pro: true },
        { img: B('BAN-07'), eyebrow: 'Rupture', title: 'Tomates en rupture : réapprovisionnez', cta: 'Commander du stock', go: 'wholesalers', rayon: 'legumes', pro: true },
        { tone: 'mangue', eyebrow: 'Votre argent', title: 'Solde 85 500 F · versement vendredi', cta: 'Voir', go: 'money', rayon: 'boissons' },
      ],
      articles: 'Prix de gros du moment',
      go: 'wholesalecatalog',
    },
  };
  const pick = (mode, rayon, n) => {
    const all = (MP.catalogue && MP.catalogue.ALL) || [];
    const base = rayon && rayon !== 'all' ? all.filter((a) => a.rayon === rayon) : all.filter((_, i) => i % 9 === 0);
    // Les articles qui ont une vraie photo passent devant (ordre stable pour les autres)
    const has = (a) => !!(MP.catalogue.photo && MP.catalogue.photo(a, mode !== 'detail', true));
    const list = [...base.filter(has), ...base.filter((a) => !has(a))];
    return list.slice(0, n).map((a) => ({ ...a, shown: mode === 'detail' ? `${a.unit} · ${fcfa(a.price)}` : `${a.pack} · ${fcfa(a.packPrice)}` }));
  };
  const TONE = { riz: '#f3e9d2', vivrier: '#e6f2eb', legumes: '#e3f1df', fruits: '#fdecd2', poisson: '#e2eef5', viande: '#f8e1dc', huiles: '#fbf1cf', dejeuner: '#efe6dc', boissons: '#e4eef8', bebe: '#f6e6ef', hygiene: '#e8eaf6', entretien: '#e2f2f0', conserves: '#f4e4d4' };
  const initials = (t) => t.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  /* ---------------- Gabarits ---------------- */
  function tabsHtml(c) {
    return `<div class="vt-tabs" role="tablist" aria-label="Raccourcis">${c.tabs.map(([id, label], i) =>
      `<button class="vt-tab${i ? '' : ' on'}" role="tab" aria-selected="${!i}" data-vt-tab="${id}">${esc(label)}</button>`).join('')}<i class="vt-ink" aria-hidden="true"></i></div>`;
  }
  function slideHtml(s, i) {
    const bg = s.img ? `<img src="${s.img}" alt="" loading="${i ? 'lazy' : 'eager'}">` : '';
    return `<article class="vt-slide ${s.img ? 'has-img' : 'tone-' + (s.tone || 'deep')}" role="group" aria-roledescription="diapositive" aria-label="${i + 1} sur ${'{N}'}">
      ${bg}<div class="vt-slide-txt"><p class="vt-eyebrow">${esc(s.eyebrow)}</p><h3>${esc(s.title)}</h3>
      <a class="vt-cta" data-go="${s.go}">${esc(s.cta)}<span aria-hidden="true">→</span></a></div></article>`;
  }
  function articleHtml(a, go, mode) {
    const src = MP.catalogue.photo && MP.catalogue.photo(a, mode !== 'detail', true);
    return `<a class="vt-article" data-go="${go}" style="--tone:${TONE[a.rayon] || '#eef2ef'}">
      <span class="vt-art-tile${src ? ' has-photo' : ''}" aria-hidden="true">${src ? `<img src="${src}" alt="" loading="lazy">` : esc(initials(a.name))}</span>
      <span class="vt-art-name">${esc(a.name)}</span><span class="vt-art-price">${esc(a.shown)}</span></a>`;
  }
  function vitrineHtml(c, key) {
    const slides = c.slides.filter((s) => !s.pro || MP.store.isRegistered('boutique') || MP.store.role === 'demo');
    return `<section class="vt" data-vt="${key}" aria-label="À la une">
      <div class="vt-banner" aria-roledescription="carrousel" aria-label="À la une">
        <div class="vt-track">${slides.map(slideHtml).join('').replace(/\{N\}/g, slides.length)}</div>
        <div class="vt-dots">${slides.map((_, i) => `<button class="vt-dot" aria-label="Diapositive ${i + 1}" data-vt-dot="${i}"><i></i></button>`).join('')}</div>
      </div>
      <div class="vt-head"><h2 class="h2">${esc(c.articles)}</h2><a class="vt-more" data-go="${c.go}">Tout voir</a></div>
      <div class="vt-strip" tabindex="0" aria-label="${esc(c.articles)}">${pick(c.mode, slides[0].rayon, 8).map((a) => articleHtml(a, c.go, c.mode)).join('')}</div>
    </section>`;
  }

  /* ---------------- Montage sur l'écran ---------------- */
  function mount(key, root) {
    const c = CONF[key];
    const app = root.querySelector('.l-app');
    const host = root.querySelector('.parcours');
    if (!app || !host) return;
    const header = app.querySelector(':scope > header');
    header.classList.add('vt-header');
    if (c.grossiste) {
      header.insertAdjacentHTML('beforeend', `<button class="vt-burger" type="button" aria-label="Ouvrir l’espace grossiste" aria-expanded="false" aria-controls="vt-drawer" data-vt-open>
        <span></span><span></span><span></span></button>`);
    }
    header.insertAdjacentHTML('afterend', tabsHtml(c));
    const title = host.querySelector('.h1');
    const intro = title && title.nextElementSibling && title.nextElementSibling.matches('p') ? title.nextElementSibling : title;
    (intro || host.firstChild).insertAdjacentHTML(intro ? 'afterend' : 'beforebegin', vitrineHtml(c, key));
    host.classList.add('vt-flow');
    const vt = host.querySelector('.vt');
    const ctl = carousel(vt, c);
    tabs(app.querySelector('.vt-tabs'), (id) => ctl.filter(id));
    scrollFx(app);
    if (c.grossiste) drawer(root, app);
  }

  /* ---------------- Onglets : indicateur qui glisse ---------------- */
  function tabs(bar, onPick) {
    const ink = bar.querySelector('.vt-ink');
    const place = (t, instant) => {
      if (instant) ink.style.transition = 'none';
      ink.style.width = t.offsetWidth + 'px';
      ink.style.transform = `translateX(${t.offsetLeft}px)`;
      if (instant) { void ink.offsetWidth; ink.style.transition = ''; }
    };
    requestAnimationFrame(() => place(bar.querySelector('.vt-tab.on'), true));
    bar.addEventListener('click', (e) => {
      const t = e.target.closest('.vt-tab'); if (!t || t.classList.contains('on')) return;
      bar.querySelectorAll('.vt-tab').forEach((b) => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', b === t); });
      place(t);
      t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce() ? 'auto' : 'smooth' });
      onPick(t.dataset.vtTab);
    });
  }

  /* ---------------- Bannière + articles synchronisés ---------------- */
  function carousel(vt, c) {
    const track = vt.querySelector('.vt-track');
    const slides = [...track.children];
    const dots = [...vt.querySelectorAll('.vt-dot')];
    const strip = vt.querySelector('.vt-strip');
    const conf = c.slides.filter((s) => !s.pro || MP.store.isRegistered('boutique') || MP.store.role === 'demo');
    let index = 0, timer = null, paused = false, started = 0, remain = SLIDE_MS, filter = null;

    const setDots = () => dots.forEach((d, i) => {
      d.classList.toggle('on', i === index); d.classList.toggle('done', i < index);
      d.style.setProperty('--dur', (reduce() ? 0 : SLIDE_MS) + 'ms');
    });
    // Articles : remplace le contenu avec une sortie / entrée décalée
    function fillStrip(rayon) {
      const items = pick(c.mode, rayon, 8);
      strip.classList.add('swap');
      setTimeout(() => {
        strip.innerHTML = items.map((a) => articleHtml(a, c.go, c.mode)).join('');
        strip.scrollTo({ left: 0, behavior: 'auto' });
        [...strip.children].forEach((el, i) => el.style.setProperty('--i', i));
        strip.classList.remove('swap');
      }, reduce() ? 0 : 220);
    }
    function go(i, fromUser) {
      index = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[index].offsetLeft, behavior: reduce() ? 'auto' : 'smooth' });
      slides.forEach((s, k) => s.classList.toggle('on', k === index));
      setDots();
      if (!filter) fillStrip(conf[index].rayon);
      restart(fromUser);
    }
    function restart() { clearTimeout(timer); remain = SLIDE_MS; started = performance.now(); if (!paused && !reduce()) timer = setTimeout(() => go(index + 1), remain); }
    function pause() { if (paused) return; paused = true; clearTimeout(timer); remain -= performance.now() - started; vt.classList.add('paused'); }
    function resume() { if (!paused) return; paused = false; vt.classList.remove('paused'); started = performance.now(); if (!reduce()) timer = setTimeout(() => go(index + 1), Math.max(600, remain)); }

    // Glisser au doigt : on suit le scroll natif (scroll-snap), puis on recale l'index.
    let settle;
    track.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        const i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== index && slides[i]) { index = i; slides.forEach((s, k) => s.classList.toggle('on', k === index)); setDots(); if (!filter) fillStrip(conf[index].rayon); restart(); }
      }, 120);
    }, { passive: true });
    // Parallaxe douce de l'image pendant le glissement
    track.addEventListener('scroll', () => {
      if (reduce()) return;
      const w = track.clientWidth;
      slides.forEach((s) => { const img = s.querySelector('img'); if (img) img.style.transform = `translateX(${(track.scrollLeft - s.offsetLeft) * 0.25}px) scale(1.08)`; });
      void w;
    }, { passive: true });
    dots.forEach((d) => d.addEventListener('click', (e) => { e.stopPropagation(); go(+d.dataset.vtDot, true); }));
    // Pause : survol, toucher, onglet masqué, bannière hors écran
    [vt.querySelector('.vt-banner'), strip].forEach((el) => {
      el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pause());
      el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && resume());
      el.addEventListener('touchstart', pause, { passive: true });
      el.addEventListener('touchend', () => setTimeout(resume, 1800), { passive: true });
    });
    vt.addEventListener('focusin', pause); vt.addEventListener('focusout', resume);
    const onVis = () => (document.hidden ? pause() : resume());
    document.addEventListener('visibilitychange', onVis);
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => (en.isIntersecting ? resume() : pause()), { threshold: 0.3 }).observe(vt.querySelector('.vt-banner'));
    // Défilement continu des articles au même rythme que la bannière
    let drift;
    const driftStrip = () => {
      clearInterval(drift);
      if (reduce()) return;
      drift = setInterval(() => {
        if (paused || !strip.isConnected) return;
        const max = strip.scrollWidth - strip.clientWidth;
        if (max <= 4) return;
        const card = strip.firstElementChild; const step = card ? card.offsetWidth + 10 : 140;
        strip.scrollTo({ left: strip.scrollLeft + step > max + 2 ? 0 : strip.scrollLeft + step, behavior: 'smooth' });
      }, SLIDE_MS / 2);
    };
    driftStrip();
    // Nettoyage quand l'écran change
    const obs = new MutationObserver(() => { if (!vt.isConnected) { clearTimeout(timer); clearInterval(drift); document.removeEventListener('visibilitychange', onVis); obs.disconnect(); } });
    obs.observe(document.getElementById('root'), { childList: true });

    slides[0].classList.add('on'); setDots(); restart();
    [...strip.children].forEach((el, i) => el.style.setProperty('--i', i));
    return {
      filter(id) {
        filter = id === 'all' ? null : id;
        fillStrip(filter || conf[index].rayon);
        const k = conf.findIndex((s) => s.rayon === id);
        if (k >= 0 && k !== index) go(k, true);
      },
    };
  }

  /* ---------------- Header réactif au défilement + flux à apparition douce ---------------- */
  function scrollFx(app) {
    const sc = app.querySelector('.scroll');
    sc.addEventListener('scroll', () => app.classList.toggle('vt-scrolled', sc.scrollTop > 6), { passive: true });
    if (reduce() || !('IntersectionObserver' in window)) return;
    const below = [...app.querySelectorAll('.vt-flow > *:not(.vt)')].filter((el) => el.getBoundingClientRect().top > sc.getBoundingClientRect().bottom);
    const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('vt-seen'); io.unobserve(en.target); } }), { root: sc, rootMargin: '0px 0px -8% 0px' });
    below.forEach((el) => { el.classList.add('vt-reveal'); io.observe(el); });
  }

  /* ---------------- Tiroir Grossiste (boutique) ---------------- */
  function drawer(root, app) {
    const device = root.querySelector('.device') || document.body;
    const ok = MP.store.isRegistered('boutique') || MP.store.role === 'demo';
    const R = (MP.catalogue && MP.catalogue.RAYONS) || [];
    const best = (id) => { const r = R.find((x) => x.id === id); return r ? r.items.slice(0, 3) : []; };
    const ws = [
      { img: 'GRS-01', name: 'Dépôt du Vivrier', txt: 'Riz et céréales · Mar / Ven', min: 'Minimum 15 000 F', rayon: 'riz' },
      { img: 'GRS-02', name: 'Coopérative du Frais', txt: 'Légumes · Lun / Mer / Ven', min: 'Minimum 5 000 F', rayon: 'legumes' },
    ];
    const body = ok ? `
      <p class="vt-d-kicker">Accès professionnel · Compte validé</p>
      <div class="vt-d-block vt-d-actions">
        <a class="vt-d-act" data-go="wholesalecatalog"><b>Catalogue</b><span>Prix de gros</span></a>
        <a class="vt-d-act" data-go="supplycart"><b>Panier pro</b><span>26 000 F</span></a>
        <a class="vt-d-act" data-go="supplytracking"><b>Suivi</b><span>En route</span></a>
      </div>
      <p class="vt-d-label vt-d-block">Vos grossistes</p>
      ${ws.map((w) => `<a class="vt-d-block vt-d-ws" data-go="wholesalecatalog"><span class="vt-d-av has-photo"><img src="assets/img/visuels/${w.img}.jpg" alt="" loading="lazy"></span>
        <span class="grow"><b>${w.name}</b><span>${w.txt}</span><span class="t-green">${w.min}</span></span><span aria-hidden="true">›</span></a>`).join('')}
      <p class="vt-d-label vt-d-block">Rayons & tarifs de gros</p>
      ${['riz', 'huiles', 'boissons', 'hygiene'].map((id) => { const r = R.find((x) => x.id === id); if (!r) return '';
        return `<div class="vt-d-block vt-d-rayon"><b>${esc(r.name)}</b>${best(id).map(([n, , , pack, pp]) => `<div class="kv"><span>${esc(n)} · ${esc(pack)}</span><span>${fcfa(pp)}</span></div>`).join('')}</div>`; }).join('')}
      <a class="btn vt-d-block" data-go="wholesalers">Tous les grossistes</a>` : `
      <div class="vt-d-block vt-d-rayon"><b>Accès réservé</b><p class="small">Les grossistes et leurs prix sont visibles uniquement par les boutiques du quartier enregistrées et validées.</p></div>
      <a class="btn vt-d-block" data-go="blocked">Faire valider ma boutique</a>`;
    device.insertAdjacentHTML('beforeend', `<div class="vt-scrim" data-vt-close hidden></div>
      <aside class="vt-drawer" id="vt-drawer" role="dialog" aria-modal="true" aria-labelledby="vt-d-title" hidden>
        <div class="vt-d-top"><h2 id="vt-d-title" class="h2 vt-d-block">Espace grossiste</h2>
          <button class="vt-d-close" type="button" aria-label="Fermer" data-vt-close><span></span><span></span></button></div>
        <div class="vt-d-body">${body}</div>
      </aside>`);
    const d = device.querySelector('.vt-drawer'), scrim = device.querySelector('.vt-scrim');
    const btn = app.querySelector('.vt-burger');
    let closing;
    const open = () => {
      clearTimeout(closing);
      d.hidden = false; scrim.hidden = false;
      [...d.querySelectorAll('.vt-d-block')].forEach((el, i) => el.style.setProperty('--i', i));
      requestAnimationFrame(() => requestAnimationFrame(() => { d.classList.add('open'); scrim.classList.add('open'); btn.classList.add('open'); }));
      btn.setAttribute('aria-expanded', 'true');
      setTimeout(() => d.querySelector('.vt-d-close').focus({ preventScroll: true }), 50);
    };
    const close = () => {
      d.classList.remove('open'); scrim.classList.remove('open'); btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      closing = setTimeout(() => { d.hidden = true; scrim.hidden = true; }, reduce() ? 0 : 420);
      btn.focus({ preventScroll: true });
    };
    btn.addEventListener('click', () => (d.classList.contains('open') ? close() : open()));
    device.querySelectorAll('[data-vt-close]').forEach((el) => el.addEventListener('click', close));
    d.addEventListener('click', (e) => { if (e.target.closest('[data-go]')) close(); });
    const onKey = (e) => {
      if (!d.isConnected) { document.removeEventListener('keydown', onKey); return; }
      if (e.key === 'Escape' && d.classList.contains('open')) close();
      if (e.key === 'Tab' && d.classList.contains('open')) { // piège de focus
        const f = [...d.querySelectorAll('a, button')]; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    // Glisser vers la droite pour fermer
    let x0 = null;
    d.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    d.addEventListener('touchmove', (e) => { if (x0 == null) return; const dx = Math.max(0, e.touches[0].clientX - x0); d.style.transform = `translateX(${dx}px)`; d.style.transition = 'none'; }, { passive: true });
    d.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; d.style.transform = ''; d.style.transition = ''; x0 = null; if (dx > 70) close(); });
  }

  /* ---------------- Branchement ---------------- */
  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    const key = space + ':' + screen;
    if (CONF[key]) mount(key, root);
  };
})();
