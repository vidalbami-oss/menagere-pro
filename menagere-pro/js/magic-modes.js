/* Liste magique · les 4 façons de remplir la liste : Écrire, Scanner, Dicter, Photographier.
   Organisation de l'écran « magic » (ouvert directement par l'onglet « Liste Magique ») :
     sélecteur de mode (4 segments, indicateur qui glisse)
     panneau du mode actif (fondu + translation au changement)
     LA LISTE, toujours visible : champ libre (js/magic.js) + aperçu « Ton panier se compose »
     photo jointe (mode Photographier) · budget · bouton « Estimer mon panier »
   Tous les modes écrivent dans le même champ, par ajout en fin de texte (insertText : Ctrl+Z annule).
   Chaque ajout déclenche un retour visuel : pastille « +N article(s) » et lueur sur le champ.
   Replis :
     Dicter : Web Speech API (fr-FR) si présente ; sinon (ou micro refusé) dictée simulée, signalée.
     Scanner / Photographier : js/scan.js (caméra → import → exemple ; contrôle de qualité ; lecture). */
(function () {
  const MP = window.MP;
  const reduce = () => !!(MP.motion && MP.motion.reduce);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (_) {} } };
  const PHOTO_KEY = () => (location.hash.startsWith('#/boutique/') ? 'mp.magic.boutique.photo' : 'mp.magic.photo'); // une photo par espace
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const DEMO_SPEECH = 'deux kilos de tomates et un sac de cinq kilos de riz et une bouteille d’huile';
  const DEMO_SPEECH_PRO = 'cinq sacs de riz et deux cartons d’huile et cinquante kilos de tomates';

  const IC = {
    write: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
    scan: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M4 12h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    photo: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.3l1.2-1.8A1.5 1.5 0 0 1 10.2 3.5h3.6a1.5 1.5 0 0 1 1.2.7L16.2 6h1.3A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12.3" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  };
  const MODES = [
    { id: 'write', label: 'Écrire' }, { id: 'scan', label: 'Scanner' },
    { id: 'voice', label: 'Dicter' }, { id: 'photo', label: 'Photographier' },
  ];

  /* ---------- Écriture dans la liste ---------- */
  function append(ta, text) {
    if (!ta || !text) return;
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(ta.value.length, ta.value.length);
    const v = ta.value;
    const sep = !v.trim() ? '' : /[,;\n]\s*$/.test(v) ? (/\s$/.test(v) ? '' : ' ') : ', ';
    const chunk = sep + text;
    if (!document.execCommand || !document.execCommand('insertText', false, chunk)) {
      ta.setRangeText(chunk, ta.selectionStart, ta.selectionEnd, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  // la dictée : « virgule » / « point » deviennent des séparateurs, majuscule de début retirée
  const fromSpeech = (t) => t.replace(/\s*\b(virgule|point|à la ligne)\b\s*/gi, ', ').replace(/^\s*,\s*|\s*,\s*$/g, '').trim();

  /* ---------- Panneaux ---------- */
  function panelHtml(id) {
    if (id === 'write') return `
      <p class="mm-p">Écris librement, une virgule ou une ligne par article. Les suggestions et le panier apparaissent au fil de la frappe.</p>
      <button type="button" class="btn secondary mm-go" data-mm="focus">${IC.write}<span>Écrire dans ma liste</span></button>`;
    if (id === 'scan') return `
      <div class="mm-scan-demo" aria-hidden="true"><i></i><i></i><i></i><i></i><span></span><b></b><b></b><b></b></div>
      <p class="mm-p">Vise ta liste avec la caméra : elle est balayée, lue, puis tu confirmes les articles avant de les ajouter.</p>
      <button type="button" class="btn mm-go" data-mm="scan">${IC.scan}<span>Ouvrir le scanner</span></button>`;
    if (id === 'voice') return `
      <div class="mm-voice" data-st="idle">
        <button type="button" class="mm-mic" data-mm="mic" aria-pressed="false" aria-label="Commencer la dictée">${IC.mic}<span class="mm-ring"></span><span class="mm-ring r2"></span></button>
        <div class="mm-bars" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
        <p class="mm-status" aria-live="polite">Appuie sur le micro et dis ta liste.</p>
        <p class="mm-live" aria-live="polite"></p>
        <p class="mm-note" hidden></p>
      </div>`;
    if (id === 'photo') return `
      <p class="mm-p">Photographie ta liste papier ou importe une image : on la lit, et la photo est jointe à ta commande pour le préparateur.</p>
      <div class="mm-row">
        <button type="button" class="btn mm-go" data-mm="shoot">${IC.photo}<span>Prendre une photo</span></button>
        <button type="button" class="btn secondary mm-go" data-mm="import"><span>Importer une image</span></button>
      </div>`;
    return '';
  }

  /* ---------- Dictée ---------- */
  function Dictation(panel, ta, onAdded) {
    const box = panel.querySelector('.mm-voice'), btn = box.querySelector('.mm-mic'), status = box.querySelector('.mm-status'),
      live = box.querySelector('.mm-live'), note = box.querySelector('.mm-note'), bars = [...box.querySelectorAll('.mm-bars i')];
    let rec = null, stream = null, ctx = null, raf = 0, on = false, sim = false, simTimer = 0;
    const setSt = (s, msg) => { box.dataset.st = s; if (msg) status.textContent = msg; btn.setAttribute('aria-pressed', s === 'listen'); btn.setAttribute('aria-label', s === 'listen' ? 'Arrêter la dictée' : 'Commencer la dictée'); };
    const level = (fn) => { const tick = () => { const v = fn(); bars.forEach((b, i) => { const k = Math.max(.12, Math.min(1, v * (0.55 + 0.45 * Math.sin(i * 1.7 + performance.now() / 140)))); b.style.transform = `scaleY(${k})`; }); raf = requestAnimationFrame(tick); }; tick(); };
    async function meter() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        level(() => { an.getByteTimeDomainData(buf); let m = 0; for (const x of buf) m = Math.max(m, Math.abs(x - 128)); return Math.min(1, m / 50); });
        return true;
      } catch (e) { return e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : false; }
    }
    function stopAll() {
      cancelAnimationFrame(raf); clearTimeout(simTimer);
      if (rec) { try { rec.onend = null; rec.stop(); } catch (_) {} rec = null; }
      if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null;
      if (ctx) ctx.close().catch(() => {}); ctx = null;
      bars.forEach((b) => (b.style.transform = ''));
    }
    function commit(text) {
      const t = fromSpeech(text); if (!t) return;
      append(ta, t); onAdded();
    }
    function simulate(why) {
      sim = true; note.hidden = false;
      note.textContent = why || 'Démo : dictée simulée (reconnaissance vocale indisponible ici).';
      setSt('listen', 'Je t’écoute… (simulation)');
      level(() => 0.35 + 0.45 * Math.abs(Math.sin(performance.now() / 260)));
      const words = (location.hash.startsWith('#/boutique/') ? DEMO_SPEECH_PRO : DEMO_SPEECH).split(' '); let i = 0;
      const step = () => {
        if (!on) return;
        live.textContent = words.slice(0, ++i).join(' ');
        if (i < words.length) simTimer = setTimeout(step, reduce() ? 0 : 190);
        else simTimer = setTimeout(() => { commit(live.textContent); live.textContent = ''; stop('C’est ajouté à ta liste. Appuie à nouveau pour continuer.'); }, 450);
      };
      simTimer = setTimeout(step, 350);
    }
    async function start() {
      on = true; live.textContent = ''; note.hidden = true;
      setSt('ask', 'Autorisation du micro…');
      if (!SR) { simulate(); return; }
      const m = navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? await meter() : false;
      if (!on) return stopAll();
      if (m === 'denied') { on = false; stopAll(); setSt('denied', 'Le micro n’est pas autorisé.'); note.hidden = false; note.innerHTML = 'Autorise le micro dans les réglages du téléphone, ou <button type="button" class="mm-link" data-mm="simulate">essaie la dictée simulée</button>.'; return; }
      if (!m) level(() => 0.3 + 0.3 * Math.abs(Math.sin(performance.now() / 300)));
      rec = new SR(); rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = true;
      rec.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) commit(r[0].transcript); else interim += r[0].transcript;
        }
        live.textContent = interim;
      };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { on = false; stopAll(); setSt('denied', 'Le micro n’est pas autorisé.'); note.hidden = false; note.innerHTML = 'Autorise le micro, ou <button type="button" class="mm-link" data-mm="simulate">essaie la dictée simulée</button>.'; }
        else if (e.error === 'network' || e.error === 'audio-capture') { stopAll(); simulate('Reconnaissance vocale indisponible : dictée simulée.'); }
      };
      rec.onend = () => { if (on && !sim) { try { rec.start(); } catch (_) { stop(); } } };
      try { rec.start(); setSt('listen', 'Je t’écoute… dis tes articles.'); }
      catch (_) { stopAll(); simulate(); }
    }
    function stop(msg) {
      const pending = live.textContent; on = false; sim = false; stopAll();
      if (pending && rec === null && !msg) { /* texte intermédiaire non validé : on le garde */ commit(pending); live.textContent = ''; }
      setSt('idle', msg || 'Dictée arrêtée. Appuie sur le micro pour continuer.');
    }
    return { toggle: () => (on ? stop() : start()), simulate: () => { on = true; simulate(); }, destroy: () => { on = false; stopAll(); } };
  }

  /* ---------- Photo jointe ---------- */
  function photoCard(root, data) {
    let card = root.querySelector('.mm-photo');
    if (!data) { if (card) card.remove(); return; }
    if (!card) {
      card = document.createElement('div'); card.className = 'mm-photo';
      const anchor = root.querySelector('.mg-preview') || root.querySelector('.mg-box');
      anchor.after(card);
    }
    card.innerHTML = `<img src="${data}" alt="Photo de ta liste papier">
      <div class="mm-photo-txt"><b>Photo de ta liste</b><span>Jointe à ta commande pour le préparateur</span></div>
      <div class="mm-photo-btns"><button type="button" class="mm-chip" data-mm="share">Partager</button><button type="button" class="mm-chip" data-mm="unphoto" aria-label="Retirer la photo">Retirer</button></div>`;
    card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
  }
  async function share(data) {
    try {
      const blob = await (await fetch(data)).blob();
      const file = new File([blob], 'liste-de-courses.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Ma liste de courses' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = data; a.download = 'liste-de-courses.jpg'; document.body.appendChild(a); a.click(); a.remove();
    MP.toast && MP.toast('Photo enregistrée sur l’appareil');
  }

  /* ---------- Montage ---------- */
  function mount(root) {
    const ta = root.querySelector('#m-magic-list');
    if (!ta || root.querySelector('.mm')) return;
    const field = ta.closest('.field');
    // anciens raccourcis remplacés par le sélecteur de modes
    root.querySelectorAll('.sc-trigger-row').forEach((x) => x.remove());
    root.querySelectorAll('a.card, button.card, .card[role="button"]').forEach((c) => { if (/Dicter ma liste|Photographier ma liste/.test(c.textContent)) c.remove(); });

    const wrap = document.createElement('section');
    wrap.className = 'mm';
    wrap.innerHTML = `
      <div class="mm-tabs" role="tablist" aria-label="Remplir ma liste">
        <span class="mm-ind" aria-hidden="true"></span>
        ${MODES.map((m) => `<button type="button" role="tab" class="mm-tab" id="mm-t-${m.id}" data-mode="${m.id}" aria-controls="mm-panel" aria-selected="false">${IC[m.id === 'voice' ? 'mic' : m.id]}<span>${m.label}</span></button>`).join('')}
      </div>
      <div class="mm-panel" id="mm-panel" role="tabpanel"></div>`;
    field.before(wrap);
    const label = field.querySelector('label');
    if (label) label.innerHTML = 'Ta liste <span class="mm-added" aria-live="polite"></span>';
    const panel = wrap.querySelector('.mm-panel'), ind = wrap.querySelector('.mm-ind'), badge = field.querySelector('.mm-added');

    let mode = null, dict = null, count = MP.magic ? MP.magic.parseList(ta.value).length : 0, badgeT = 0;
    // retour visuel quand des articles s'ajoutent (quel que soit le mode)
    ta.addEventListener('input', () => {
      const n = MP.magic ? MP.magic.parseList(ta.value).filter((r) => r.frag.length > 1).length : 0;
      if (n > count && badge) {
        badge.textContent = `+${n - count} article${n - count > 1 ? 's' : ''}`;
        badge.classList.remove('on'); void badge.offsetWidth; badge.classList.add('on');
        clearTimeout(badgeT); badgeT = setTimeout(() => badge.classList.remove('on'), 1800);
      }
      count = n;
    });
    const glow = () => { ta.classList.remove('sc-filled'); void ta.offsetWidth; ta.classList.add('sc-filled'); setTimeout(() => ta.classList.remove('sc-filled'), 1400); };

    function setMode(id, user) {
      if (id === mode) { if (user && id === 'write') ta.focus(); return; }
      const prevIdx = MODES.findIndex((m) => m.id === mode), idx = MODES.findIndex((m) => m.id === id);
      if (dict) { dict.destroy(); dict = null; }
      mode = id; store.set('mp.magic.mode', id);
      wrap.querySelectorAll('.mm-tab').forEach((t) => { const on = t.dataset.mode === id; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
      ind.style.transform = `translateX(${idx * 100}%)`;
      panel.setAttribute('aria-labelledby', 'mm-t-' + id);
      panel.style.setProperty('--dx', prevIdx < 0 ? '0px' : idx > prevIdx ? '18px' : '-18px');
      panel.innerHTML = panelHtml(id);
      panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in');
      if (id === 'voice') dict = Dictation(panel, ta, glow);
      if (user && id === 'write') ta.focus();
    }

    wrap.addEventListener('click', (e) => {
      const tab = e.target.closest('.mm-tab'); if (tab) { setMode(tab.dataset.mode, true); return; }
      const b = e.target.closest('[data-mm]'); if (!b) return;
      const a = b.dataset.mm;
      if (a === 'focus') ta.focus();
      else if (a === 'scan') MP.scan && MP.scan.open({ from: b, target: ta, title: 'Scanner ma liste' });
      else if (a === 'shoot' || a === 'import') MP.scan && MP.scan.open({ from: b, target: ta, title: 'Photographier ma liste', keepImage: true, startWith: a === 'import' ? 'import' : null,
        onDone: ({ image }) => { if (image) { store.set(PHOTO_KEY(), image); photoCard(root, image); } } });
      else if (a === 'mic') dict && dict.toggle();
      else if (a === 'simulate') dict && dict.simulate();
    });
    // flèches gauche / droite entre les onglets
    wrap.querySelector('.mm-tabs').addEventListener('keydown', (e) => {
      if (!/^Arrow(Left|Right)$/.test(e.key)) return;
      const i = MODES.findIndex((m) => m.id === mode), n = (i + (e.key === 'ArrowRight' ? 1 : -1) + MODES.length) % MODES.length;
      setMode(MODES[n].id, false); wrap.querySelector(`#mm-t-${MODES[n].id}`).focus(); e.preventDefault();
    });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('.mm-photo [data-mm]'); if (!b) return;
      if (b.dataset.mm === 'share') share(store.get(PHOTO_KEY()));
      if (b.dataset.mm === 'unphoto') { store.set(PHOTO_KEY(), null); photoCard(root, null); }
    });

    const saved = store.get(PHOTO_KEY()); if (saved) photoCard(root, saved);
    setMode(store.get('mp.magic.mode') || 'write', false);
    const stopOnLeave = () => { if (dict) dict.destroy(); removeEventListener('hashchange', stopOnLeave); };
    addEventListener('hashchange', stopOnLeave);
  }

  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    if ((space === 'menagere' || space === 'boutique') && screen === 'magic' && root) mount(root);
  };
  MP.magicModes = { fromSpeech };
})();
