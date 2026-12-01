/* Audit d'adaptation : à coller dans la console du navigateur (ou via un outil d'automatisation) sur l'appli.
   Parcourt tous les écrans de tous les espaces et relève ce qui dépasse en largeur à la taille actuelle de la fenêtre.
   Un élément est signalé s'il dépasse le bord droit de sa zone d'affichage, sauf à l'intérieur d'un défilement horizontal voulu.
   Résultat : window.__audit = [{ ecran, n, exemples }]. Usage : await MPAudit.run() */
(function () {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const scrollsX = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth + 1) return true; } return false; };
  const label = (el) => (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (el.getAttribute('style') ? ` [${el.getAttribute('style').slice(0, 50)}]` : ''));
  function check() {
    const box = document.querySelector('.device') || document.querySelector('.stage') || document.body;
    const R = Math.min(innerWidth, box.getBoundingClientRect().right) + 1;
    const bad = [];
    for (const el of box.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (!r.width || r.right <= R || getComputedStyle(el).position === 'fixed') continue;
      if (scrollsX(el)) continue;
      // on ne garde que l'élément le plus haut qui dépasse
      if (el.parentElement && el.parentElement.getBoundingClientRect().right > R && !scrollsX(el.parentElement)) continue;
      bad.push(label(el) + ` → ${Math.round(r.right - R)}px`);
    }
    const pageX = document.documentElement.scrollWidth > innerWidth + 1;
    return { n: bad.length + (pageX ? 1 : 0), exemples: (pageX ? ['page entière défile en largeur'] : []).concat(bad.slice(0, 4)) };
  }
  async function run(spaces) {
    const out = [];
    for (const s of spaces || Object.keys(MP.screens)) {
      // chaque espace n'est visible que de son profil (plus de mode démo)
      MP.store.setRole(s); MP.store.setRegistered(s);
      for (const id of Object.keys(MP.screens[s])) {
        location.hash = `#/${s}/${id}`;
        await wait(120);
        const c = check();
        if (c.n) out.push(Object.assign({ ecran: `${s}/${id}` }, c));
      }
    }
    window.__audit = out;
    return out;
  }
  window.MPAudit = { run, check };
})();
