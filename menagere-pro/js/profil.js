/* Ménage · « Vérifier mon profil » (facultatif, après l'inscription par code SMS).
   Le ménage ajoute, quand il veut et dans l'ordre qu'il veut :
     1. sa photo (appareil photo avant ou galerie), réduite à 360 px sur l'appareil ;
     2. sa zone de localisation : commune, quartier, repère précis, position GPS (facultative) ;
     3. un complément léger : moment de livraison préféré et consigne pour le livreur.
   Chaque bloc s'enregistre seul (aucun bloc obligatoire). Profil « vérifié » = photo + zone renseignées.
   Accès : bouton à la fin de l'inscription, carte sur l'accueil (masquable), Paramètres › Mon profil.
   Stockage : localStorage mp.profil.menage (relayé au pilotage par js/sync.js). */
(function () {
  const MP = window.MP;
  const KEY = 'mp.profil.menage';
  const reduce = () => !!(MP.motion && MP.motion.reduce) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COMMUNES = ['Abobo', 'Adjamé', 'Attécoubé', 'Bingerville', 'Cocody', 'Koumassi', 'Marcory', 'Plateau', 'Port-Bouët', 'Songon', 'Treichville', 'Yopougon', 'Hors Abidjan'];
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (_) { MP.toast && MP.toast('Mémoire du téléphone pleine : photo non enregistrée'); } return p; };
  const hasZone = (p) => !!(p.zone && p.zone.commune && (p.zone.quartier || p.zone.geo));
  const progress = (p = get()) => { const items = [!!p.otp, !!p.photo, hasZone(p)]; return { done: items.filter(Boolean).length, total: items.length, verified: !!p.photo && hasZone(p) }; };

  const ICON = {
    check: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m5 12.5 4.2 4L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cam: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.3l1.2-1.8A1.5 1.5 0 0 1 10.2 3.5h3.6a1.5 1.5 0 0 1 1.2.7L16.2 6h1.3A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12.3" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.5" fill="currentColor"/></svg>',
    user: '<svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  };

  /* ---------- Photo : réduction sur l'appareil ---------- */
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const s = 360, k = Math.max(s / im.naturalWidth, s / im.naturalHeight);
        const c = document.createElement('canvas'); c.width = s; c.height = s;
        const w = im.naturalWidth * k, h = im.naturalHeight * k;
        c.getContext('2d').drawImage(im, (s - w) / 2, (s - h) / 2, w, h); // recadrage carré centré
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8));
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
      im.src = url;
    });
  }

  /* ---------- Feuille ---------- */
  function ring(p) {
    const g = progress(p), r = 26, c = 2 * Math.PI * r, off = c * (1 - g.done / g.total);
    return `<div class="pv-ring${g.verified ? ' ok' : ''}" role="img" aria-label="${g.done} sur ${g.total} étapes faites">
      <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" class="bg"/><circle cx="32" cy="32" r="${r}" class="fg" style="stroke-dasharray:${c};stroke-dashoffset:${off}"/></svg>
      <b>${g.done}/${g.total}</b></div>`;
  }
  function html(p) {
    const z = p.zone || {}, g = progress(p);
    const step = (ok, n, title, sub) => `<span class="pv-num${ok ? ' ok' : ''}" aria-hidden="true">${ok ? ICON.check : n}</span><span class="pv-t"><b>${title}</b><small>${sub}</small></span>`;
    return `
      <div class="pv-top">${ring(p)}<div><p class="pv-h">${g.verified ? 'Ton profil est vérifié' : 'Rends ton profil plus sûr'}</p>
        <p class="pv-p">${g.verified ? 'Merci ! Les livreurs te trouvent plus facilement.' : 'C’est facultatif. Ajoute ce que tu veux, quand tu veux.'}</p></div></div>

      <section class="pv-block done"><div class="pv-row">${step(!!p.otp, 1, 'Téléphone vérifié', p.tel ? `+225 ${esc(String(p.tel).replace(/(\d{2})(?=\d)/g, '$1 '))} · code SMS validé` : 'Code SMS validé')}</div></section>

      <section class="pv-block${p.photo ? ' done' : ''}" data-block="photo">
        <div class="pv-row">${step(!!p.photo, 2, 'Ta photo', p.photo ? 'Ajoutée. Tu peux la changer.' : 'Pour que le livreur te reconnaisse.')}</div>
        <div class="pv-photo">
          <span class="pv-avatar">${p.photo ? `<img src="${p.photo}" alt="Ta photo de profil">` : ICON.user}</span>
          <div class="pv-col">
            <label class="btn pv-btn">${ICON.cam}<span>${p.photo ? 'Reprendre une photo' : 'Prendre une photo'}</span><input type="file" accept="image/*" capture="user" hidden data-photo></label>
            <label class="btn secondary pv-btn"><span>Choisir dans la galerie</span><input type="file" accept="image/*" hidden data-photo></label>
            ${p.photo ? '<button type="button" class="pv-link" data-rm-photo>Retirer ma photo</button>' : ''}
          </div>
        </div>
        <p class="pv-err" aria-live="polite"></p>
      </section>

      <section class="pv-block${hasZone(p) ? ' done' : ''}" data-block="zone">
        <div class="pv-row">${step(hasZone(p), 3, 'Ta zone de livraison', hasZone(p) ? esc([z.quartier, z.commune].filter(Boolean).join(', ')) : 'Ton quartier et un repère précis.')}</div>
        <label class="pv-field"><span>Commune</span><select class="input" data-z="commune"><option value="">Choisir…</option>${COMMUNES.map((c) => `<option${z.commune === c ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="pv-field"><span>Quartier</span><input class="input" data-z="quartier" value="${esc(z.quartier)}" placeholder="Riviera 2, Angré…"></label>
        <label class="pv-field"><span>Repère précis <em>facultatif</em></span><input class="input" data-z="repere" value="${esc(z.repere)}" placeholder="Portail bleu après la pharmacie"></label>
        <div class="pv-geo"><button type="button" class="btn secondary pv-btn" data-geo>${ICON.pin}<span>Utiliser ma position</span></button><span class="pv-geo-out">${esc(z.geo || '')}</span></div>
        <button type="button" class="btn pv-btn" data-save-zone>Enregistrer ma zone</button>
        <p class="pv-err" aria-live="polite"></p>
      </section>

      <section class="pv-block extra" data-block="extra">
        <div class="pv-row"><span class="pv-num" aria-hidden="true">+</span><span class="pv-t"><b>Petits compléments</b><small>Facultatif</small></span></div>
        <p class="pv-label">Quand préfères-tu être livrée ?</p>
        <div class="pv-chips" role="radiogroup" aria-label="Moment préféré">${['Le matin', 'À midi', 'Le soir', 'Peu importe'].map((x) => `<button type="button" role="radio" aria-checked="${p.moment === x}" class="pv-chip${p.moment === x ? ' on' : ''}" data-moment="${x}">${x}</button>`).join('')}</div>
        <label class="pv-field"><span>Consigne pour le livreur <em>facultatif</em></span><input class="input" data-consigne value="${esc(p.consigne)}" placeholder="Sonner deux fois, laisser au gardien…"></label>
      </section>`;
  }

  function open() {
    if (!MP.store || MP.store.role !== 'menagere' && MP.store.role !== 'demo') return;
    document.querySelectorAll('.nt-sheet-wrap').forEach((x) => x.remove());
    const host = document.querySelector('.device') || document.body;
    const wrap = document.createElement('div');
    wrap.className = 'nt-sheet-wrap pv' + (host === document.body ? ' is-fixed' : '');
    wrap.innerHTML = `<div class="nt-veil" data-pv-close></div>
      <section class="nt-sheet" role="dialog" aria-modal="true" aria-labelledby="pv-h" tabindex="-1">
        <header class="nt-sheet-head"><h2 id="pv-h">Vérifier mon profil</h2><button type="button" class="nt-round" data-pv-close aria-label="Fermer">×</button></header>
        <div class="nt-sheet-body"></div>
        <footer class="nt-sheet-foot"><button type="button" class="nt-btn big" data-pv-close>C’est bon pour le moment</button></footer>
      </section>`;
    host.appendChild(wrap);
    const body = wrap.querySelector('.nt-sheet-body');
    const paint = (flash) => {
      const y = body.scrollTop; body.innerHTML = html(get()); body.scrollTop = y;
      if (flash) { const b = body.querySelector(`[data-block="${flash}"]`); if (b) { b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 700); } }
      paintCard();
    };
    paint();
    requestAnimationFrame(() => { wrap.classList.add('in'); wrap.querySelector('.nt-sheet').focus({ preventScroll: true }); });
    const close = () => { if (reduce()) wrap.remove(); else { wrap.classList.remove('in'); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220); } };

    wrap.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-pv-close]')) { close(); return; }
      if (t.closest('[data-rm-photo]')) { const p = get(); delete p.photo; save(p); paint('photo'); return; }
      const m = t.closest('[data-moment]'); if (m) { const p = get(); p.moment = m.dataset.moment; save(p); paint('extra'); return; }
      if (t.closest('[data-geo]')) {
        const out = body.querySelector('.pv-geo-out'), btn = t.closest('[data-geo]');
        if (!navigator.geolocation) { out.textContent = 'Position indisponible : indique ton quartier.'; return; }
        btn.disabled = true; out.textContent = 'Recherche de ta position…';
        navigator.geolocation.getCurrentPosition((pos) => {
          btn.disabled = false;
          const geo = `GPS ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (± ${Math.round(pos.coords.accuracy)} m)`;
          const p = get(); p.zone = Object.assign({}, p.zone, readZone(), { geo }); save(p); paint('zone');
        }, (err) => { btn.disabled = false; out.textContent = err.code === 1 ? 'Localisation refusée : indique ton quartier et un repère.' : 'Position introuvable : indique ton quartier.'; }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
        return;
      }
      if (t.closest('[data-save-zone]')) {
        const z = readZone(), err = body.querySelector('[data-block="zone"] .pv-err');
        if (!z.commune) { err.textContent = 'Choisis ta commune.'; shake(body.querySelector('[data-z="commune"]')); return; }
        if (!z.quartier && !(get().zone || {}).geo) { err.textContent = 'Indique ton quartier ou utilise ta position.'; shake(body.querySelector('[data-z="quartier"]')); return; }
        const p = get(); p.zone = Object.assign({}, p.zone, z); save(p); paint('zone');
        MP.toast && MP.toast(progress().verified ? 'Profil vérifié, merci !' : 'Zone enregistrée');
      }
    });
    wrap.addEventListener('change', async (e) => {
      const f = e.target.closest('[data-photo]'); if (!f || !f.files[0]) return;
      const err = body.querySelector('[data-block="photo"] .pv-err');
      if (!/^image\//.test(f.files[0].type)) { err.textContent = 'Choisis une photo.'; return; }
      try { const data = await shrink(f.files[0]); const p = get(); p.photo = data; p.photoLe = Date.now(); save(p); paint('photo'); MP.toast && MP.toast(progress().verified ? 'Profil vérifié, merci !' : 'Photo ajoutée'); }
      catch (_) { err.textContent = 'Impossible de lire cette photo. Essaie une autre.'; }
    });
    wrap.addEventListener('input', (e) => { if (e.target.matches('[data-consigne]')) { const p = get(); p.consigne = e.target.value.slice(0, 140); save(p); } });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
    function readZone() { const v = (k) => (body.querySelector(`[data-z="${k}"]`) || {}).value || ''; return { commune: v('commune'), quartier: v('quartier').trim(), repere: v('repere').trim() }; }
  }
  const shake = (el) => { if (!el) return; el.classList.remove('pv-shake'); void el.offsetWidth; el.classList.add('pv-shake'); el.focus(); };

  /* ---------- Carte sur l'accueil du ménage (masquable pour la session) ---------- */
  function paintCard() {
    const c = document.querySelector('.pv-card'); if (!c) return;
    const g = progress();
    if (g.verified) { c.remove(); return; }
    c.querySelector('.pv-card-bar i').style.transform = `scaleX(${g.done / g.total})`;
    c.querySelector('.pv-card-count').textContent = `${g.done}/${g.total}`;
  }
  function card(root) {
    const p = get();
    if (!p.otp || progress(p).verified || sessionStorage.getItem('mp.pv.later')) return;
    const anchor = root.querySelector('.parcours .h1'); if (!anchor || root.querySelector('.pv-card')) return;
    const g = progress(p);
    const el = document.createElement('div');
    el.className = 'pv-card';
    el.innerHTML = `<button type="button" class="pv-card-main" data-pv-open><span class="pv-card-ic">${ICON.user}</span>
        <span class="pv-card-t"><b>Vérifier mon profil</b><small>Facultatif · photo et quartier</small><span class="pv-card-bar"><i style="transform:scaleX(${g.done / g.total})"></i></span></span>
        <span class="pv-card-count">${g.done}/${g.total}</span></button>
      <button type="button" class="pv-later" data-pv-later>Plus tard</button>`;
    anchor.after(el);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-pv-open]')) { e.preventDefault(); open(); }
    if (e.target.closest('[data-pv-later]')) { sessionStorage.setItem('mp.pv.later', '1'); const c = e.target.closest('.pv-card'); c.classList.add('out'); setTimeout(() => c.remove(), 220); }
  });

  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    if (space === 'menagere' && screen === 'home' && root) card(root);
  };

  MP.profil = { get, save, open, progress };
})();
