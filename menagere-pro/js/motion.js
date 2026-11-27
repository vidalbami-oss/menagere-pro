/* Ménagère Pro — motion design.
   - Intro animée à l'ouverture (logo dessiné, slogan tapé, bienvenue)
   - Transitions d'écran (avant / retour), enfants décalés
   - Réactions au toucher : pression, ripple, vibration légère
   - Compteurs animés (KPI), barres de graphiques
   Respecte prefers-reduced-motion. */
(function () {
  const MP = window.MP;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = (MP.motion = { reduce, dir: 'fade' });

  /* ---------------- Direction de navigation ---------------- */
  const stack = [location.hash];
  window.addEventListener('hashchange', () => {
    const h = location.hash;
    const sp = (x) => (x || '').replace(/^#\/?/, '').split('/')[0];
    if (stack[stack.length - 2] === h) { stack.pop(); motion.dir = 'back'; }
    else { motion.dir = sp(h) === sp(stack[stack.length - 1]) ? 'fwd' : 'fade'; stack.push(h); }
    if (stack.length > 60) stack.shift();
  });

  /* ---------------- Entrée d'un écran ---------------- */
  motion.enter = function (root) {
    if (reduce) return;
    const dir = motion.dir; motion.dir = 'fwd';
    root.querySelectorAll('.parcours, .corps, .dbody, .hub').forEach((box) => {
      box.dataset.dir = dir;
      [...box.children].forEach((el, i) => { el.style.setProperty('--i', Math.min(i, 12)); el.classList.add('mp-in'); });
    });
    root.querySelectorAll('.l-field .fback, .l-field .ftitle').forEach((el, i) => { el.style.setProperty('--i', i); el.classList.add('mp-in'); });
    root.querySelectorAll('.bars > *, .bar-col').forEach((c) => c.style.setProperty('--b', [...c.parentElement.children].indexOf(c)));
    root.querySelectorAll('.kpi-value, [data-count]').forEach(countUp);
  };
  motion.replay = function () {
    const r = document.getElementById('root');
    r.querySelectorAll('.mp-in').forEach((el) => { el.classList.remove('mp-in'); void el.offsetWidth; el.classList.add('mp-in'); });
  };
  motion.pop = function (el) {
    if (!el || reduce) return;
    el.classList.remove('mp-pop'); void el.offsetWidth; el.classList.add('mp-pop');
  };

  /* Compteur : « 1 250 000 F » monte de 0 à la valeur */
  function countUp(el) {
    const m = /^(\D*?)(\d{1,3}(?:[\s  ]\d{3})+|\d+)(\D.*|)$/.exec(el.textContent.trim());
    if (!m) return;
    const sep = (/[\s  ]/.exec(m[2]) || [' '])[0];
    const target = parseInt(m[2].replace(/\D/g, ''), 10);
    if (!(target > 9)) return;
    const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    const t0 = performance.now(), dur = 900;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = m[1] + fmt(Math.round(target * e)) + m[3];
      if (p < 1 && el.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------- Pression + ripple + vibration ---------------- */
  const PRESS = '.btn, button, [data-go], [data-role], [data-toast], .chip, .option, .switch, .cat-add, .tb-btn, a[href], .mp-tap';
  let pressed = null;
  const release = () => {
    if (pressed) { pressed.classList.remove('is-pressed'); pressed = null; }
    document.querySelectorAll('.mp-ripple:not(.out)').forEach((r) => { r.classList.add('out'); setTimeout(() => r.remove(), 400); });
  };
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const el = e.target.closest(PRESS);
    if (!el || el.matches('select, input, textarea, [disabled], .disabled')) return;
    pressed = el; el.classList.add('is-pressed');
    if (!reduce) ripple(el, e);
    if (e.pointerType === 'touch' && navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }
  }, { passive: true });
  ['pointerup', 'pointercancel', 'dragstart'].forEach((t) => document.addEventListener(t, release, { passive: true }));
  document.addEventListener('scroll', release, { passive: true, capture: true });

  function ripple(el, e) {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    const cs = getComputedStyle(el);
    const z = el.offsetWidth ? r.width / el.offsetWidth : 1; // zoom de l'aperçu
    const host = document.createElement('span');
    host.className = 'mp-ripple';
    host.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${cs.borderRadius.replace(/([\d.]+)px/g, (_, v) => v * z + 'px')}`;
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const size = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    const dot = document.createElement('i');
    dot.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    host.style.setProperty('--rc', isDark(cs.backgroundColor) ? 'rgba(255,255,255,.28)' : 'rgba(46,133,88,.16)');
    host.appendChild(dot);
    document.body.appendChild(host);
    setTimeout(() => { if (host.isConnected && !host.classList.contains('out')) { host.classList.add('out'); setTimeout(() => host.remove(), 400); } }, 900);
  }
  function isDark(c) {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c);
    if (!m || (m[4] !== undefined && +m[4] < .3)) return false;
    return (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) < 150;
  }

  /* ---------------- Intro ---------------- */
  const SLOGAN = 'Le quartier, au cœur de chaque livraison.';
  const KEY = /cœur|livraison/;
  const ROLE_NAMES = { menagere: 'Ménagère', boutique: 'Boutique du quartier', grossiste: 'Grossiste', preparateur: 'Préparateur au marché', livreur: 'Livreur', operations: 'Centre opérations' };

  function intro() {
    const force = /[?&]intro\b/.test(location.search + location.hash);
    let seen = false; try { seen = !!sessionStorage.getItem('mp-intro'); sessionStorage.setItem('mp-intro', '1'); } catch (_) {}
    if ((seen && !force) || (reduce && !force) || !window.MP_LOGO_SVG) return;
    const role = MP.store && MP.store.role;
    const back = role && ROLE_NAMES[role];
    const title = back ? 'Bon retour sur Ménagère Pro' : 'Bienvenue sur Ménagère Pro';
    const sub = back ? `Espace ${ROLE_NAMES[role]} · Abidjan` : 'Le marché et les boutiques du quartier, livrés chez vous.';

    const el = document.createElement('div');
    el.className = 'mp-intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Ménagère Pro — ' + SLOGAN);
    // Découpe du slogan en mots (évite la coupure au milieu d'un mot) puis en lettres
    const words = SLOGAN.split(' ').map((w) => `<span style="white-space:nowrap">${[...w].map((c) => `<span class="ch${KEY.test(w) ? ' k' : ''}">${c}</span>`).join('')}</span>`).join(' ');
    el.innerHTML = `<div class="mp-intro-halo"></div><div class="mp-intro-orb a"></div><div class="mp-intro-orb b"></div>
      <div class="mp-intro-center">
        <div class="mp-intro-logo">${window.MP_LOGO_SVG}</div>
        <p class="mp-slogan" aria-hidden="true">${words}<span class="mp-caret"></span></p>
        <span class="mp-rule"></span>
      </div>
      <div class="mp-intro-foot"><p class="mp-welcome-title">${title}</p><p class="mp-welcome-sub">${sub}</p><div class="mp-intro-bar"><i></i></div></div>
      <button class="mp-intro-skip" type="button">Passer</button>`;
    el.querySelectorAll('.mp-mark path[stroke]').forEach((p) => p.setAttribute('pathLength', '100'));
    document.body.appendChild(el);

    const ts = [];
    const at = (ms, fn) => ts.push(setTimeout(fn, ms));
    const chars = [...el.querySelectorAll('.mp-slogan .ch')];
    const caret = el.querySelector('.mp-caret');
    const T_TYPE = 1900, STEP = 34, T_DONE = T_TYPE + chars.length * STEP, HOLD = 1300;
    at(T_TYPE - 150, () => caret.classList.add('on'));
    chars.forEach((c, i) => at(T_TYPE + i * STEP, () => { c.classList.add('on'); c.after(caret); }));
    at(T_DONE + 250, () => { caret.classList.add('done'); el.querySelector('.mp-rule').classList.add('on'); });
    at(T_DONE - 300, () => { const f = el.querySelector('.mp-intro-foot'); f.style.setProperty('--hold', (HOLD + 300) / 1000 + 's'); f.classList.add('on'); });
    at(T_DONE + HOLD, close);

    let closed = false;
    function close() {
      if (closed) return; closed = true;
      ts.forEach(clearTimeout);
      el.classList.add('out');
      motion.replay();
      setTimeout(() => el.remove(), 750);
    }
    el.addEventListener('click', close);
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape' || e.key === 'Enter') { close(); document.removeEventListener('keydown', k); } });
    motion.closeIntro = close;
  }
  intro();
})();
