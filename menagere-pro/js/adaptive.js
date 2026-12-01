/* Interface adaptable (css/adaptive.css) : l'application remplit toujours l'écran (html.mp-fluid),
   html.mp-wide (≥ 600 px, tablette) et html.mp-large (≥ 1024 px, ordinateur ou tablette en paysage) ;
   mise à jour à la rotation et au redimensionnement. */
(function () {
  const root = document.documentElement;
  function apply() {
    const w = innerWidth;
    root.classList.add('mp-fluid');
    root.classList.toggle('mp-wide', w >= 600);
    root.classList.toggle('mp-large', w >= 1024);
  }
  apply();
  addEventListener('resize', apply);
  addEventListener('orientationchange', apply);
  try { localStorage.removeItem('mp.cadre'); } catch (_) {}
  if (window.MP) window.MP.adaptive = { apply };
})();
