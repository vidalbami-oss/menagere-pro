/* Interface adaptable (css/adaptive.css) : pose html.mp-wide (≥ 600 px, tablette) et html.mp-large (≥ 1024 px,
   ordinateur ou tablette en paysage) ; se met à jour à la rotation et au redimensionnement.
   Démo : le bouton « Cadre téléphone » de la barre d'outils réaffiche l'aperçu 360 × 800 (localStorage mp.cadre). */
(function () {
  const KEY = 'mp.cadre';
  const root = document.documentElement;
  const framed = () => { try { return localStorage.getItem(KEY) === '1'; } catch (_) { return false; } };
  function apply() {
    const w = innerWidth, wide = w >= 600 && !framed();
    root.classList.toggle('mp-wide', wide);
    root.classList.toggle('mp-large', wide && w >= 1024);
  }
  apply();
  addEventListener('resize', apply);
  addEventListener('orientationchange', apply);
  function toggleFrame() {
    try { localStorage.setItem(KEY, framed() ? '0' : '1'); } catch (_) {}
    apply();
    dispatchEvent(new Event('resize'));
    return framed();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-frame-toggle]'); if (!b) return;
    const on = toggleFrame();
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? 'Plein écran' : 'Cadre téléphone';
    window.MP && MP.toast && MP.toast(on ? 'Aperçu téléphone' : 'Affichage adapté à l’écran');
  });
  if (window.MP) window.MP.adaptive = { apply, toggleFrame, framed };
})();
