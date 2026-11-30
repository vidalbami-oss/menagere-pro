/* Paiement Mobile Money : compte à rebours de validation (écran « Valide sur ton téléphone »).
   À l'expiration : message clair, rien n'est débité, le panier est gardé, bouton pour relancer. */
(function () {
  const MP = window.MP;
  let timer = 0;
  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    clearInterval(timer);
    const box = root && root.querySelector('[data-countdown]'); if (!box) return;
    const out = box.querySelector('.pay-left'), end = Date.now() + (+box.dataset.countdown || 300) * 1000;
    const tick = () => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      if (out) out.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (s > 0 || !box.isConnected) { if (!box.isConnected) clearInterval(timer); return; }
      clearInterval(timer);
      box.innerHTML = '<b>Délai dépassé.</b> La demande a expiré : rien n’a été débité et ton panier est gardé. <a data-go="payment">Relancer le paiement</a>';
      box.setAttribute('role', 'alert');
    };
    tick(); timer = setInterval(tick, 1000);
  };
})();
