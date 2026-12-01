/* Liste magique · « Scanner ma liste » (photo ou import → lecture → champ libre).
   Flux : bouton → viseur caméra (ou import galerie) → contrôle de qualité → analyse (balayage laser)
          → mots détectés en fondu → cartes « Confirmer les articles détectés » → insertion dans le champ.
   Lecture du texte (dans cet ordre) :
     1. MP_CONFIG.ocr.endpoint : POST multipart « image » → JSON { lines: [...] } ou { text: "..." }
        (service serveur d'écriture manuscrite ; la clé reste côté serveur) ;
     2. TextDetector du navigateur, quand il existe (Chrome, API expérimentale) ;
     3. sinon : aucune lecture inventée, la personne écrit sa liste (la photo reste jointe).
   Le champ reste libre : le texte lu est AJOUTÉ à la fin, par insertText (Ctrl+Z annule), jamais imposé.
   Replis : caméra refusée ou absente → import / photo d'exemple / écrire ; photo sombre ou floue → reprendre
   ou analyser quand même ; rien lu → reprendre ou écrire. */
(function () {
  const MP = window.MP;
  const reduce = () => !!(MP.motion && MP.motion.reduce);
  const SAMPLE = 'assets/img/visuels/SCAN-exemple.jpg';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const ICON = {
    cam: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.3l1.2-1.8A1.5 1.5 0 0 1 10.2 3.5h3.6a1.5 1.5 0 0 1 1.2.7L16.2 6h1.3A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12.3" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    scan: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M4 12h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    img: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="1.7" fill="currentColor"/><path d="m5 18 5-5 3 3 2.5-2.5L20 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="m5 12.5 4.2 4L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* ---------- Lecture de l'image ---------- */
  function cleanLines(lines) {
    return lines
      .flatMap((l) => String(l).split(/\n|,|;/))
      .map((l) => l.replace(/^[\s\-–•*·.]+/, '').replace(/\.{2,}|…/g, '').replace(/(\d)([a-zA-Zé])/g, '$1 $2').replace(/\s+/g, ' ').trim())
      .filter((l) => (l.match(/[a-zA-Zàâçéèêëîïôûùüœ]/g) || []).length >= 2)
      .slice(0, 30);
  }

  async function recognize(canvas) {
    const cfg = (window.MP_CONFIG && window.MP_CONFIG.ocr) || {};
    if (cfg.endpoint) {
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
      const fd = new FormData(); fd.append('image', blob, 'liste.jpg');
      const res = await fetch(cfg.endpoint, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('ocr ' + res.status);
      const j = await res.json();
      return { lines: cleanLines(j.lines || String(j.text || '').split('\n')), source: 'service' };
    }
    if ('TextDetector' in window) {
      try {
        const found = await new window.TextDetector().detect(canvas);
        if (found.length) {
          found.sort((a, b) => a.boundingBox.y - b.boundingBox.y || a.boundingBox.x - b.boundingBox.x);
          return { lines: cleanLines(found.map((f) => f.rawValue)), source: 'appareil' };
        }
      } catch (_) { /* API présente mais indisponible */ }
    }
    // aucun service de lecture : rien n'est inventé, la personne écrit sa liste
    return { lines: [], source: 'aucun' };
  }

  // Contrôle rapide sur une miniature : luminosité, contraste, netteté (laplacien)
  function quality(canvas) {
    const w = 160, h = Math.max(1, Math.round((canvas.height / canvas.width) * 160));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    let sum = 0;
    for (let i = 0; i < w * h; i++) { g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; sum += g[i]; }
    const mean = sum / (w * h);
    let v = 0, lap = 0;
    for (let i = 0; i < w * h; i++) v += (g[i] - mean) ** 2;
    for (let y = 1; y < h - 1; y++) for (let k = 1; k < w - 1; k++) {
      const i = y * w + k; lap += Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]);
    }
    const contrast = Math.sqrt(v / (w * h)), sharp = lap / ((w - 2) * (h - 2));
    if (mean < 55) return { ok: false, why: 'La photo est trop sombre.', tip: 'Place-toi près d’une fenêtre ou allume la lumière.' };
    if (contrast < 14) return { ok: false, why: 'On ne distingue pas bien l’écriture.', tip: 'Cadre la feuille de plus près, sur un fond uni.' };
    if (sharp < 3.2) return { ok: false, why: 'La photo semble floue.', tip: 'Tiens le téléphone immobile une seconde avant de photographier.' };
    return { ok: true };
  }

  /* ---------- Insertion dans le champ libre ---------- */
  async function injectInto(ta, lines) {
    if (!ta || !lines.length) return;
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(ta.value.length, ta.value.length);
    const v = ta.value;
    let sep = !v.trim() ? '' : /[,;\n]\s*$/.test(v) ? (/\s$/.test(v) ? '' : ' ') : ', ';
    ta.classList.add('sc-filling');
    for (let i = 0; i < lines.length; i++) {
      const chunk = (i ? ', ' : sep) + lines[i];
      if (!document.execCommand || !document.execCommand('insertText', false, chunk)) {
        ta.setRangeText(chunk, ta.selectionStart, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (!reduce()) await wait(160);
    }
    ta.classList.remove('sc-filling'); void ta.offsetWidth; ta.classList.add('sc-filled');
    setTimeout(() => ta.classList.remove('sc-filled'), 1400);
  }

  /* ---------- Interface ---------- */
  let ui = null;
  function open(opts = {}) {
    if (ui) return;
    const target = opts.target || document.querySelector('#m-magic-list');
    const el = document.createElement('div');
    el.className = 'sc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Scanner ma liste');
    el.innerHTML = `
      <div class="sc-top">
        <button type="button" class="sc-icon" data-sc="close" aria-label="Fermer">${ICON.close}</button>
        <p class="sc-title">${esc(opts.title || 'Scanner ma liste')}</p>
        <span class="sc-icon sc-ghost" aria-hidden="true"></span>
      </div>
      <div class="sc-stage">
        <video class="sc-video" playsinline muted autoplay aria-hidden="true"></video>
        <canvas class="sc-shot" aria-hidden="true"></canvas>
        <div class="sc-frame" aria-hidden="true"><i></i><i></i><i></i><i></i><span class="sc-laser"></span></div>
        <div class="sc-words" aria-hidden="true"></div>
        <p class="sc-hint">Cadre ta liste écrite sur papier</p>
        <div class="sc-panel" hidden></div>
      </div>
      <div class="sc-bar">
        <button type="button" class="sc-side" data-sc="import">${ICON.img}<span>Galerie</span></button>
        <button type="button" class="sc-shutter" data-sc="shoot" aria-label="Photographier ma liste"><span></span></button>
        <button type="button" class="sc-side" data-sc="sample">${ICON.scan}<span>Exemple</span></button>
      </div>
      <p class="sc-live sr-only" aria-live="polite"></p>
      <input class="sc-file" type="file" accept="image/*" hidden>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('sc-lock');
    const $ = (s) => el.querySelector(s);
    const video = $('.sc-video'), shot = $('.sc-shot'), panel = $('.sc-panel'), words = $('.sc-words'), live = $('.sc-live'), hint = $('.sc-hint');
    let stream = null, busy = false;
    ui = { el, close };

    const say = (t) => { live.textContent = t; };
    const setState = (s) => { el.dataset.state = s; };
    const stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; };

    function showPanel(html) { panel.innerHTML = html; panel.hidden = false; panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); }
    function hidePanel() { panel.hidden = true; panel.innerHTML = ''; }

    async function startCamera() {
      hidePanel(); words.innerHTML = ''; shot.classList.remove('on');
      setState('camera'); hint.textContent = 'Cadre ta liste écrite sur papier';
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return noCamera('none');
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (!ui) return stop();
        video.srcObject = stream; await video.play().catch(() => {});
        setState('live'); say('Caméra prête. Cadre ta liste puis appuie sur le déclencheur.');
      } catch (e) {
        noCamera(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'none');
      }
    }

    function noCamera(kind) {
      stop(); setState('nocam');
      const t = kind === 'denied'
        ? ['L’appareil photo n’est pas autorisé', 'Autorise la caméra dans les réglages du téléphone (Applications › Ménagère Pro › Autorisations), ou importe une photo de ta liste.']
        : ['Aucun appareil photo disponible', 'Importe une photo de ta liste depuis la galerie, ou essaie avec notre photo d’exemple.'];
      showPanel(`<div class="sc-card">
        <span class="sc-badge">${ICON.cam}</span>
        <p class="sc-h">${t[0]}</p><p class="sc-p">${t[1]}</p>
        <div class="sc-actions">
          <button type="button" class="btn" data-sc="import">Importer une photo</button>
          <button type="button" class="btn secondary" data-sc="sample">Essayer avec l’exemple</button>
          ${kind === 'denied' ? '<button type="button" class="sc-link" data-sc="retry">Réessayer la caméra</button>' : ''}
          <button type="button" class="sc-link" data-sc="write">Écrire ma liste à la main</button>
        </div></div>`);
      say(t[0]);
    }

    function drawToShot(src, w, h) {
      const max = 1600, k = Math.min(1, max / Math.max(w, h));
      shot.width = Math.round(w * k); shot.height = Math.round(h * k);
      shot.getContext('2d').drawImage(src, 0, 0, shot.width, shot.height);
      shot.classList.add('on');
    }

    async function shoot() {
      if (busy || !stream || !video.videoWidth) return;
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
      drawToShot(video, video.videoWidth, video.videoHeight);
      stop();
      check(false);
    }

    function loadImage(src) {
      return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
    }
    async function fromFile(file) {
      if (!file) return;
      if (!/^image\//.test(file.type)) { poor({ why: 'Ce fichier n’est pas une image.', tip: 'Choisis une photo (JPEG ou PNG) de ta liste.' }); return; }
      const url = URL.createObjectURL(file);
      try { const im = await loadImage(url); stop(); drawToShot(im, im.naturalWidth, im.naturalHeight); check(false); }
      catch (_) { poor({ why: 'Impossible d’ouvrir cette image.', tip: 'Essaie une autre photo de ta liste.' }); }
      finally { URL.revokeObjectURL(url); }
    }
    async function fromSample() {
      try { const im = await loadImage(SAMPLE); stop(); drawToShot(im, im.naturalWidth, im.naturalHeight); check(true); }
      catch (_) { poor({ why: 'Photo d’exemple indisponible.', tip: '' }); }
    }

    function check(force) {
      const q = force ? { ok: true } : quality(shot);
      if (!q.ok) return poor(q, true);
      analyse();
    }

    function poor(q, canForce) {
      setState('poor'); busy = false;
      showPanel(`<div class="sc-card">
        <span class="sc-badge warn">!</span>
        <p class="sc-h">${esc(q.why)}</p>${q.tip ? `<p class="sc-p">${esc(q.tip)}</p>` : ''}
        <div class="sc-actions">
          <button type="button" class="btn" data-sc="retry">Reprendre la photo</button>
          ${canForce ? '<button type="button" class="btn secondary" data-sc="force">Analyser quand même</button>' : '<button type="button" class="btn secondary" data-sc="import">Importer une autre photo</button>'}
          <button type="button" class="sc-link" data-sc="write">Écrire ma liste à la main</button>
        </div></div>`);
      say(q.why);
    }

    async function analyse() {
      busy = true; hidePanel(); setState('analyse');
      hint.textContent = 'Analyse et lecture en cours de ta liste…';
      say('Analyse et lecture en cours de ta liste.');
      const steps = ['Détection du papier…', 'Lecture de l’écriture…', 'Reconnaissance des articles…'];
      showPanel(`<div class="sc-card sc-loading"><p class="sc-step">${steps[0]}</p>
        <div class="sc-skel"><i></i><i style="width:72%"></i><i style="width:54%"></i></div></div>`);
      let si = 0; const tick = setInterval(() => { const p = panel.querySelector('.sc-step'); if (p && si < steps.length - 1) { p.textContent = steps[++si]; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); } }, 650);
      let result;
      try { [result] = await Promise.all([recognize(shot), wait(reduce() ? 0 : 1900)]); }
      catch (_) { result = { lines: [], source: 'erreur' }; }
      clearInterval(tick);
      if (!ui) return;
      if (!result.lines.length) {
        busy = false;
        return poor({ why: result.source === 'erreur' ? 'La lecture n’a pas pu aboutir.' : 'Aucun article n’a été lu sur la photo.', tip: 'Écris lisiblement, en lignes séparées, et photographie la feuille bien à plat.' }, false);
      }
      await revealWords(result.lines);
      review(result);
    }

    // mots détectés : apparition en fondu + légère montée, posés sur la feuille
    async function revealWords(lines) {
      setState('words'); hidePanel();
      words.innerHTML = lines.map((l, i) => `<span style="--i:${i};--y:${Math.round(((i + 1) / (lines.length + 1)) * 100)}%">${esc(l)}</span>`).join('');
      hint.textContent = `${lines.length} ligne${lines.length > 1 ? 's' : ''} lue${lines.length > 1 ? 's' : ''}`;
      await wait(reduce() ? 0 : 450 + lines.length * 140);
    }

    function review(result) {
      setState('review'); busy = false;
      const rows = result.lines.map((l, i) => {
        const p = MP.magic && MP.magic.parseList ? MP.magic.parseList(l)[0] : null;
        const item = p && p.item;
        return `<label class="sc-row" style="--i:${i}">
          <input type="checkbox" checked data-i="${i}" aria-label="Garder ${esc(l)}">
          <span class="sc-tick">${ICON.check}</span>
          <span class="sc-row-main"><input class="sc-edit" value="${esc(l)}" aria-label="Texte lu, modifiable" data-i="${i}">
            <span class="sc-row-meta${item ? '' : ' warn'}">${item ? esc(item.name) + ' · ' + esc(item.rayonName) : 'À vérifier'}</span></span>
        </label>`;
      }).join('');
      showPanel(`<div class="sc-card sc-review">
        <p class="sc-h">Confirmer les articles détectés</p>
        <p class="sc-p">Décoche ce qui est faux, corrige le texte si besoin. Tu pourras encore tout modifier dans ta liste.</p>
        <div class="sc-rows">${rows}</div>
        ${result.source === 'aucun' ? '<p class="sc-demo">La lecture automatique n’est pas disponible sur cet appareil. Écris ta liste : la photo reste jointe pour le préparateur.</p>' : ''}
        <div class="sc-actions">
          <button type="button" class="btn" data-sc="add">Ajouter à ma liste</button>
          <button type="button" class="btn secondary" data-sc="retry">Reprendre la photo</button>
        </div></div>`);
      const btn = panel.querySelector('[data-sc="add"]');
      const count = () => { const n = panel.querySelectorAll('.sc-row input[type=checkbox]:checked').length; btn.textContent = n ? `Ajouter ${n} article${n > 1 ? 's' : ''} à ma liste` : 'Aucun article sélectionné'; btn.disabled = !n; };
      panel.addEventListener('change', count); count();
      say(`${result.lines.length} articles détectés. Vérifie puis ajoute-les à ta liste.`);
      setTimeout(() => btn.focus({ preventScroll: true }), 50);
    }

    async function add() {
      const lines = [...panel.querySelectorAll('.sc-row')].filter((r) => r.querySelector('input[type=checkbox]').checked)
        .map((r) => r.querySelector('.sc-edit').value.trim()).filter(Boolean);
      // mode « Photographier » : on garde une copie réduite de la photo pour le préparateur
      let image = null;
      if (opts.keepImage) {
        const k = Math.min(1, 1000 / Math.max(shot.width, shot.height));
        const c = document.createElement('canvas'); c.width = Math.round(shot.width * k); c.height = Math.round(shot.height * k);
        c.getContext('2d').drawImage(shot, 0, 0, c.width, c.height);
        image = c.toDataURL('image/jpeg', 0.72);
      }
      close();
      if (opts.onDone) opts.onDone({ lines, image });
      await wait(reduce() ? 0 : 260);
      await injectInto(target, lines);
      if (MP.toast) MP.toast(`${lines.length} article${lines.length > 1 ? 's' : ''} ajouté${lines.length > 1 ? 's' : ''} : tu peux tout modifier`);
    }

    function close() {
      stop();
      document.documentElement.classList.remove('sc-lock');
      el.removeEventListener('keydown', onKey);
      if (reduce()) el.remove(); else { el.classList.add('out'); setTimeout(() => el.remove(), 260); }
      ui = null;
      if (opts.from && opts.from.isConnected) opts.from.focus({ preventScroll: true });
    }

    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sc]'); if (!b) return;
      const a = b.dataset.sc;
      if (a === 'close') close();
      else if (a === 'shoot') shoot();
      else if (a === 'import') $('.sc-file').click();
      else if (a === 'sample') fromSample();
      else if (a === 'retry') startCamera();
      else if (a === 'force') analyse();
      else if (a === 'add') add();
      else if (a === 'write') { close(); if (target) target.focus(); }
    });
    $('.sc-file').addEventListener('change', (e) => { fromFile(e.target.files[0]); e.target.value = ''; });
    // Entrée dans une ligne corrigée = valider, pas soumettre
    panel.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.sc-edit')) { e.preventDefault(); e.target.blur(); } });
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } }
    el.addEventListener('keydown', onKey);

    requestAnimationFrame(() => el.classList.add('in'));
    $('[data-sc="close"]').focus({ preventScroll: true });
    if (opts.startWith === 'import') {
      // import direct : ouvre la galerie tout de suite (même geste utilisateur), sans allumer la caméra
      setState('nocam');
      showPanel(`<div class="sc-card"><span class="sc-badge">${ICON.img}</span>
        <p class="sc-h">Choisis une photo de ta liste</p><p class="sc-p">Une photo nette, feuille à plat, prise avec assez de lumière.</p>
        <div class="sc-actions"><button type="button" class="btn" data-sc="import">Ouvrir la galerie</button>
          <button type="button" class="btn secondary" data-sc="retry">Prendre une photo</button>
          <button type="button" class="sc-link" data-sc="sample">Essayer avec l’exemple</button></div></div>`);
      $('.sc-file').click();
    } else startCamera();
  }

  /* ---------- Branchement sur l'écran « Liste magique » ---------- */
  function mount(root) {
    const box = root.querySelector('.mg-box');
    if (!box || root.querySelector('.sc-trigger')) return;
    const bar = document.createElement('div');
    bar.className = 'sc-trigger-row';
    bar.innerHTML = `<button type="button" class="sc-trigger">${ICON.cam}<span>Scanner ma liste</span></button>
      <span class="small">Photo d’une liste papier ou image de la galerie</span>`;
    box.after(bar);
    bar.querySelector('.sc-trigger').addEventListener('click', (e) => open({ from: e.currentTarget, target: root.querySelector('#m-magic-list') }));
    // la carte « Photographier ma liste » ouvre le scanner au lieu de l'écran de démonstration
    root.querySelectorAll('[data-go="photo"]').forEach((c) => {
      c.removeAttribute('data-go'); c.setAttribute('role', 'button');
      c.addEventListener('click', (e) => { e.preventDefault(); open({ from: c, target: root.querySelector('#m-magic-list') }); });
    });
  }

  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    if ((space === 'menagere' || space === 'boutique') && screen === 'magic' && root) mount(root);
  };
  window.addEventListener('hashchange', () => { if (ui) ui.close(); });

  MP.scan = { open, recognize, quality, cleanLines };
})();
