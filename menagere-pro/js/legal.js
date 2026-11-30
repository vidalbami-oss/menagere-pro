/* Conformité (loi n° 2013-450 / ARTCI, loi n° 2013-546 sur les transactions électroniques)
   - Liens vers les documents légaux : accueil « Vos univers », Mon compte, Aide.
   - Consentement actif : tout bouton marqué data-needs-consent="<id de la case>" est bloqué tant que la case
     (non pré-cochée) n'est pas cochée. L'acceptation est enregistrée avec la version et l'heure (preuve),
     sur le téléphone (mp.consent) et envoyée au centre de pilotage (événement « consentement »). */
(function () {
  const MP = window.MP;
  const VERSION = '1.0'; // version des CGU et de la politique de confidentialité (legal/*.html)
  const LINKS = `<a href="legal/mentions-legales.html">Mentions légales</a><a href="legal/cgu.html">CGU / CGV</a><a href="legal/confidentialite.html">Confidentialité</a>`;
  const footer = () => { const n = document.createElement('nav'); n.className = 'legal-links'; n.setAttribute('aria-label', 'Documents légaux'); n.innerHTML = LINKS; return n; };

  function record(profil) {
    const proof = { version: VERSION, documents: ['cgu', 'confidentialite'], acceptedAt: new Date().toISOString(), profil: profil || (MP.store && MP.store.role) || null };
    try { localStorage.setItem('mp.consent', JSON.stringify(proof)); } catch (_) {}
    if (MP.sync && MP.sync.enabled) MP.sync.emit('consentement', proof);
    return proof;
  }
  const accepted = () => { try { const c = JSON.parse(localStorage.getItem('mp.consent') || 'null'); return c && c.version === VERSION ? c : null; } catch (_) { return null; } };

  // bouton bloqué tant que la case n'est pas cochée
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-needs-consent]'); if (!b) return;
    const box = document.getElementById(b.dataset.needsConsent);
    if (box && !box.checked) {
      e.preventDefault(); e.stopImmediatePropagation();
      const f = box.closest('.consent'); if (f) { f.classList.add('is-bad'); const er = f.querySelector('.consent-err'); if (er) er.textContent = 'Coche la case pour continuer.'; }
      box.focus();
      return;
    }
    if (box) record();
  }, true);
  document.addEventListener('change', (e) => {
    if (!e.target.matches('.consent input[type=checkbox]')) return;
    const f = e.target.closest('.consent'); if (e.target.checked && f) { f.classList.remove('is-bad'); const er = f.querySelector('.consent-err'); if (er) er.textContent = ''; }
  });

  // liens légaux sur l'accueil « Vos univers »
  if (MP.univers && MP.univers.mount) {
    const mount = MP.univers.mount;
    MP.univers.mount = function (root) { const r = mount.apply(this, arguments); if (root && !root.querySelector('.legal-links')) root.appendChild(footer()); return r; };
  }
  // … et dans Mon compte / Aide de chaque espace
  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    if (!root || !/^(account|help)$/.test(screen)) return;
    const host = root.querySelector('.parcours, .corps, .dbody') || root;
    if (!host.querySelector('.legal-links')) host.appendChild(footer());
  };

  MP.legal = { VERSION, record, accepted, LINKS };
})();
