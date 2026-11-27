/* Sonnerie de réception de commande · Grossiste, Boutique, Préparateur, Livreur.
   Déclenchement : une notification de nouvelle commande arrive pour le rôle courant (js/notif.js → MP.sonnerie.ring),
   ou le bouton « Simuler réception commande ». La sonnerie se répète (avec vibration) tant que la personne n'a pas
   touché « Accepter / Voir la commande » ou « Couper la sonnerie ». Bannière visible + clignotement doux (ou bordure
   fixe si l'appareil demande moins d'animations), notification système si l'appli est en arrière-plan.
   Son : Web Audio API, deux identités (« carillon » chaleureux pour Boutique et Grossiste, « rythmée » pour
   Préparateur et Livreur), ou un fichier .mp3/.wav personnel (MP_CONFIG.sonnerie.fichiers[rôle]).
   Accusés de réception vers HQ (MP.sync.emit 'sonnerie') : sonne, acceptee, coupee, sans_reponse (délai réglable).
   Réglages par rôle : localStorage mp.sonnerie.<rôle> = { on, volume, delai }. */
(function () {
  const MP = window.MP;
  const ROLES = ['grossiste', 'boutique', 'preparateur', 'livreur'];
  const NAME = { grossiste: 'Grossiste', boutique: 'Boutique', preparateur: 'Préparateur', livreur: 'Livreur' };
  const KINDS = { grossiste: ['gros'], boutique: ['nouvelle'], preparateur: ['verifier', 'nouvelle'], livreur: ['retrait'] };
  const STYLE = { grossiste: 'carillon', boutique: 'carillon', preparateur: 'rythme', livreur: 'rythme' };
  const TARGET = { grossiste: 'grossiste:orders', boutique: 'boutique:baskets', preparateur: 'preparateur:03-slot', livreur: 'livreur:13-offer' };
  const DEMO = {
    grossiste: ['Commande de gros à confirmer', 'Boutique Awa Traoré · 3 sacs de riz 25 kg · 2 cartons d’huile'],
    boutique: ['Nouvelle commande', 'Commande 043 · 5 articles · Cocody Riviera 2'],
    preparateur: ['Nouvelle Liste Magique à préparer', 'Commande 044 · 6 articles · budget 9 000 F'],
    livreur: ['Course prête à récupérer', 'Colis 045 · Marché de Cocody → Angré 8e tranche'],
  };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Rôle et réglages ---------- */
  function me() {
    const sp = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0], r = MP.store && MP.store.role;
    if (r && r !== 'demo') return ROLES.includes(r) ? r : null;
    return ROLES.includes(sp) ? sp : null;
  }
  const DEF = { on: true, volume: 0.8, delai: 60 };
  const conf = (r = me()) => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem('mp.sonnerie.' + r)) || {}); } catch (_) { return Object.assign({}, DEF); } };
  const setConf = (k, v, r = me()) => { const c = conf(r); c[k] = v; try { localStorage.setItem('mp.sonnerie.' + r, JSON.stringify(c)); } catch (_) {} if (master) master.gain.value = c.volume; paintDock(); };

  /* ---------- Audio : déblocage à la première interaction ---------- */
  let ctx = null, master = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = conf().volume; master.connect(ctx.destination);
    }
    return ctx;
  }
  const unlock = () => {
    const c = audio(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    // son silencieux : déverrouille iOS / Android
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
    paintBlocked();
  };
  ['pointerdown', 'keydown', 'touchend'].forEach((t) => addEventListener(t, unlock, { capture: true, passive: true }));
  const audible = () => !!ctx && ctx.state === 'running';
  // vibration : seulement après un premier toucher réel (sinon le navigateur la bloque)
  const vib = (p) => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(p); } catch (_) {} };

  /* ---------- Identités sonores ---------- */
  function bell(t, f, dur, vol) { // cloche : fondamentale + partiels, attaque nette, longue décroissance
    [[1, 1], [2.01, 0.42], [3.02, 0.2], [4.17, 0.1]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.3);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur);
    });
  }
  function blip(t, f, dur, vol) { // impulsion rythmée : triangle + légère quinte, enveloppe courte
    [[1, 1], [1.5, 0.25]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + 0.008); g.gain.setValueAtTime(vol * a, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
    });
  }
  const PATTERNS = {
    // carillon chaleureux : mi aigu puis do, deux fois → « ding-dong, ding-dong » ; cycle 3,2 s
    carillon: { every: 3200, play(t) { bell(t, 659.25, 1.6, 0.5); bell(t + 0.45, 523.25, 1.9, 0.5); bell(t + 1.2, 659.25, 1.6, 0.42); bell(t + 1.65, 523.25, 2.1, 0.42); } },
    // rythmée : trois impulsions montantes, deux fois → bien audible sur la route ou au marché ; cycle 2,4 s
    rythme: { every: 2400, play(t) { [0, 0.16, 0.32, 0.75, 0.91, 1.07].forEach((d, i) => blip(t + d, [784, 880, 1047][i % 3], 0.12, 0.55)); } },
  };
  const buffers = {};
  async function customBuffer(role) {
    const url = (((window.MP_CONFIG || {}).sonnerie || {}).fichiers || {})[role];
    if (!url) return null;
    if (buffers[url] !== undefined) return buffers[url];
    try { const r = await fetch(url); buffers[url] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch (_) { buffers[url] = null; } // fichier absent ou illisible : identité générée
    return buffers[url];
  }
  async function cycle(role) {
    const c = audio(); if (!c || !conf(role).on) return;
    if (c.state === 'suspended') { try { await c.resume(); } catch (_) {} }
    paintBlocked();
    if (c.state !== 'running') return;
    const buf = await customBuffer(role);
    if (buf) { const s = c.createBufferSource(); s.buffer = buf; s.connect(master); s.start(); return; }
    PATTERNS[STYLE[role]].play(c.currentTime + 0.03);
  }

  /* ---------- File des commandes qui sonnent ---------- */
  const queue = []; let loop = 0, tick = 0, cur = null;
  function handles(n) { const r = me(); return !!r && n && n.to === r && (KINDS[r] || []).includes(n.kind) && (!n.at || Date.now() - n.at < 20000); }
  function ring(n, opts = {}) {
    const role = me(); if (!role) return;
    const item = { id: n.id || 'SIM-' + Date.now().toString(36), role, title: n.title, text: n.text, order: n.order || (n.text.match(/\b0\d{2}\b/) || [])[0] || '', at: Date.now(), simule: !!opts.simule, cut: false, late: false };
    queue.push(item);
    ack(item, 'sonne');
    if (!cur) start(queue[0]); else paintBanner();
    // appli en arrière-plan : notification système (boutons « Accepter / Voir » et « Couper », js/push.js + sw.js)
    if (document.hidden && MP.push) MP.push.notifyLocal({ role, title: 'Nouvelle commande reçue !', body: `${item.title} · ${item.text}`, commande: item.order, at: item.at });
  }
  function start(item) {
    cur = item; stopLoop();
    paintBanner();
    const c = conf(item.role);
    const run = () => {
      if (!cur || cur.cut) return;
      if (c.on) cycle(item.role);
      vib([400, 180, 400]);
    };
    run();
    loop = setInterval(run, PATTERNS[STYLE[item.role]].every);
    tick = setInterval(() => {
      if (!cur) return;
      const s = Math.round((Date.now() - cur.at) / 1000), el = document.querySelector('.sn-since');
      if (el) el.textContent = s < 60 ? `Sonne depuis ${s} s` : `Sonne depuis ${Math.floor(s / 60)} min ${s % 60} s`;
      if (!cur.late && s >= conf(cur.role).delai) { cur.late = true; ack(cur, 'sans_reponse'); document.querySelector('.sn')?.classList.add('late'); }
    }, 1000);
  }
  function stopLoop() { clearInterval(loop); clearInterval(tick); vib(0); }
  function accept() {
    if (!cur) return;
    const item = cur; stopLoop(); ack(item, 'acceptee');
    queue.shift(); cur = null;
    hideBanner(() => {
      if (queue.length) start(queue[0]);
      // ouvre l'écran des commandes du rôle
      const [sp, sc] = TARGET[item.role].split(':'); if (MP.screens[sp] && MP.screens[sp][sc]) location.hash = `#/${sp}/${sc}`;
    });
    MP.toast && MP.toast('Commande prise en charge');
  }
  function cut() {
    if (!cur || cur.cut) return;
    cur.cut = true; stopLoop(); ack(cur, 'coupee');
    paintBanner();
    MP.toast && MP.toast('Sonnerie coupée. La commande reste à traiter.');
  }
  function dismiss() { stopLoop(); queue.shift(); cur = null; hideBanner(() => { if (queue.length) start(queue[0]); }); }

  /* accusé de réception → HQ (temps réel) ; copie locale pour la démo */
  function ack(item, statut) {
    const delaiS = Math.round((Date.now() - item.at) / 1000);
    const data = { role: item.role, commande: item.order, titre: item.title, statut, delaiS, simule: item.simule };
    if (MP.sync && MP.sync.enabled && MP.sync.emit) MP.sync.emit('sonnerie', data);
    try { const log = JSON.parse(localStorage.getItem('mp.sonnerie.log') || '[]'); log.unshift(Object.assign({ at: Date.now() }, data)); localStorage.setItem('mp.sonnerie.log', JSON.stringify(log.slice(0, 50))); } catch (_) {}
  }

  /* ---------- Bannière ---------- */
  const host = () => document.querySelector('.device') || document.body;
  const ICON = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  function paintBanner() {
    if (!cur) return;
    let b = document.querySelector('.sn');
    if (!b) {
      b = document.createElement('section'); b.className = 'sn' + (host() === document.body ? ' is-fixed' : '');
      b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-live', 'assertive'); b.setAttribute('aria-labelledby', 'sn-h');
      host().appendChild(b);
      requestAnimationFrame(() => b.classList.add('in'));
    }
    const more = queue.length - 1;
    b.dataset.role = cur.role;
    b.classList.toggle('cut', cur.cut); b.classList.toggle('late', cur.late);
    b.innerHTML = `<div class="sn-card">
      <div class="sn-top"><span class="sn-bell">${ICON}</span>
        <div class="sn-txt"><p class="sn-eyebrow">${esc(NAME[cur.role])}${cur.simule ? ' · simulation' : ''}</p><h2 id="sn-h">Nouvelle commande reçue !</h2>
          <p class="sn-what"><b>${esc(cur.title)}</b><br>${esc(cur.text)}</p>
          <p class="sn-meta"><span class="sn-since">${cur.cut ? 'Sonnerie coupée' : 'Sonne depuis 0 s'}</span>${more > 0 ? ` · <b>+${more} autre${more > 1 ? 's' : ''} en attente</b>` : ''}</p>
          <p class="sn-blocked" hidden>Son bloqué par le téléphone : touche l’écran pour l’activer. La commande clignote en attendant.</p>
        </div></div>
      <div class="sn-acts">
        <button type="button" class="sn-btn ok" data-sn-accept>Accepter / Voir la commande</button>
        ${cur.cut ? '<button type="button" class="sn-btn ghost" data-sn-dismiss>Plus tard</button>' : '<button type="button" class="sn-btn mute" data-sn-cut>Couper la sonnerie</button>'}
      </div></div>`;
    paintBlocked();
    if (!cur.cut) setTimeout(() => b.querySelector('[data-sn-accept]')?.focus({ preventScroll: true }), 60);
  }
  function hideBanner(then) {
    const b = document.querySelector('.sn');
    if (!b) { then && then(); return; }
    if (reduce()) { b.remove(); then && then(); return; }
    b.classList.remove('in'); b.classList.add('out'); setTimeout(() => { b.remove(); then && then(); }, 240);
  }
  function paintBlocked() {
    const p = document.querySelector('.sn-blocked'); if (!p || !cur) return;
    p.hidden = !conf(cur.role).on || audible() || cur.cut;
  }

  /* ---------- Réglages (Paramètres et panneau rapide) ---------- */
  function settingsHtml(role) {
    if (!ROLES.includes(role)) return '';
    const c = conf(role);
    return `<section class="nt-group sn-set" data-sn-role="${role}"><h3>Sonnerie des commandes</h3>
      <div class="nt-set"><span><b>Sonnerie : ${c.on ? 'Activée' : 'Désactivée'}</b><small>${STYLE[role] === 'carillon' ? 'Double carillon' : 'Sonnerie rythmée'}, répétée jusqu’à la prise en charge</small></span>
        <button type="button" class="nt-switch${c.on ? ' on' : ''}" role="switch" aria-checked="${c.on}" data-sn-toggle><span>${c.on ? 'Oui' : 'Non'}</span></button></div>
      <label class="nt-range"><span>Volume</span><input type="range" min="0.1" max="1" step="0.1" value="${c.volume}" data-sn-volume aria-label="Volume de la sonnerie"></label>
      <label class="nt-range"><span>Prévenir l’équipe après</span><select class="input sn-delai" data-sn-delai aria-label="Délai sans réponse">${[30, 60, 120, 300].map((s) => `<option value="${s}"${c.delai === s ? ' selected' : ''}>${s < 60 ? s + ' s' : s / 60 + ' min'}</option>`).join('')}</select></label>
      <div class="sn-row"><button type="button" class="nt-btn soft" data-sn-test>▶ Tester la sonnerie</button><button type="button" class="nt-btn" data-sn-sim>Simuler réception commande</button></div>
      ${MP.push ? MP.push.settingsHtml() : ''}
    </section>`;
  }
  let testing = 0;
  function test() {
    const r = me(); if (!r) return;
    unlock(); clearTimeout(testing);
    cycle(r);
    vib([300, 150, 300]);
    if (!conf(r).on) MP.toast && MP.toast('Sonnerie désactivée : active-la pour l’entendre');
  }
  function simulate() {
    const r = me(); if (!r) return;
    unlock();
    document.querySelectorAll('.nt-sheet-wrap, .sn-pop').forEach((x) => x.remove());
    const [title, text] = DEMO[r];
    setTimeout(() => ring({ title, text, order: (text.match(/\b0\d{2}\b/) || [])[0] }, { simule: true }), 250);
  }

  /* bouton dans l'en-tête (à côté des notifications) : état visible d'un coup d'œil + panneau rapide */
  const SVG_ON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 10a5 5 0 1 1 10 0c0 5 2 6 2 6H5s2-1 2-6zM10.5 19a1.5 1.5 0 0 0 3 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M2.5 8.5c.5-2 1.5-3.5 3-4.5M21.5 8.5c-.5-2-1.5-3.5-3-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  const SVG_OFF = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 10a5 5 0 1 1 10 0c0 5 2 6 2 6H5s2-1 2-6zM10.5 19a1.5 1.5 0 0 0 3 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  function dockButton(root) {
    const r = me(); if (!r) return;
    const dock = root.querySelector('.nt-dock'); if (!dock || dock.querySelector('[data-sn-pop]')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'nt-icon sn-dock'; b.dataset.snPop = '';
    dock.insertBefore(b, dock.querySelector('[data-nt-open]'));
    paintDock();
  }
  function paintDock() {
    const r = me(), c = conf(r);
    document.querySelectorAll('.sn-dock').forEach((b) => { b.innerHTML = c.on ? SVG_ON : SVG_OFF; b.classList.toggle('off', !c.on); b.setAttribute('aria-label', `Sonnerie des commandes : ${c.on ? 'activée' : 'désactivée'}`); });
    document.querySelectorAll('.sn-set').forEach((sec) => { const role = sec.dataset.snRole; sec.outerHTML = settingsHtml(role); });
  }
  function openPop() {
    const r = me(); if (!r) return;
    document.querySelectorAll('.sn-pop').forEach((x) => x.remove());
    const p = document.createElement('div');
    p.className = 'sn-pop' + (host() === document.body ? ' is-fixed' : '');
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Sonnerie des commandes');
    p.innerHTML = `<div class="sn-pop-card">${settingsHtml(r)}<button type="button" class="nt-btn soft big" data-sn-close>Fermer</button></div>`;
    host().appendChild(p);
    requestAnimationFrame(() => p.classList.add('in'));
    p.querySelector('[data-sn-toggle]').focus({ preventScroll: true });
  }

  /* ---------- Événements ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-sn-accept]')) return accept();
    if (t.closest('[data-sn-cut]')) return cut();
    if (t.closest('[data-sn-dismiss]')) return dismiss();
    if (t.closest('[data-sn-pop]')) { e.preventDefault(); return openPop(); }
    if (t.closest('[data-sn-close]') || (t.classList && t.classList.contains('sn-pop'))) { const p = document.querySelector('.sn-pop'); if (p) { p.classList.remove('in'); setTimeout(() => p.remove(), 200); } return; }
    if (t.closest('[data-sn-toggle]')) { const on = !conf().on; setConf('on', on); if (!on && cur && !cur.cut) cut(); return; }
    if (t.closest('[data-sn-test]')) return test();
    if (t.closest('[data-sn-sim]')) return simulate();
  });
  document.addEventListener('change', (e) => {
    if (e.target.matches('[data-sn-volume]')) { setConf('volume', +e.target.value); test(); }
    if (e.target.matches('[data-sn-delai]')) setConf('delai', +e.target.value);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.sn-pop')) document.querySelector('[data-sn-close]').click(); });
  // une commande arrivée dans un autre onglet (synchronisation des notifications) : notif.js appelle déjà ring()
  addEventListener('visibilitychange', () => { if (!document.hidden && cur && !cur.cut) paintBanner(); });

  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    if (root) dockButton(root);
    // la bannière reste visible d'un écran à l'autre tant que la commande n'est pas prise en charge
    if (cur) { document.querySelector('.sn')?.remove(); paintBanner(); }
  };
  addEventListener('hashchange', () => { if (cur && !me()) { stopLoop(); queue.length = 0; cur = null; document.querySelector('.sn')?.remove(); } });

  MP.sonnerie = { handles, ring, accept, cut, test, simulate, settingsHtml, conf, PATTERNS, STYLE };
})();
