/* Circuit d'une commande entre les profils :
   Ménagère paie → la commande arrive chez le Préparateur → panier prêt = course DiddiSend créée
   → le Livreur reçoit la course → livrée → la Ménagère voit le suivi.
   Hooks appelés par app.js après le rendu de chaque écran : MP.flow.enter(space, screen, rootEl). */
(function () {
  const MP = window.MP;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function banner(root, html, go) {
    const host = root.querySelector('.parcours, .corps, .dbody');
    if (!host) return;
    const el = document.createElement(go ? 'a' : 'div');
    el.className = 'flow-banner';
    if (go) el.dataset.go = go;
    el.innerHTML = html;
    host.prepend(el);
  }

  const hooks = {
    /* ---------- Ménagère ---------- */
    'menagere:paid'() {
      const last = MP.store.lastOrder();
      if (last && last.status === 'payee' && Date.now() - last.createdAt < 60000) return; // déjà créée
      const o = MP.store.addOrder({ client: 'Awa', phone: '+225 07 12 34 56 78', quartier: 'Cocody',
        address: 'Cocody · Portail bleu après la pharmacie', pickup: 'Marché de Gbossimé', total: '7 500 F', slot: 'Demain • 8 h – 10 h' });
      MP.toast(`Commande ${o.id} envoyée au préparateur du marché`);
    },
    'menagere:tracking'(root) { trackingBanner(root); },
    'menagere:tracking-replacement'(root) { trackingBanner(root); },
    'menagere:tracking-removed'(root) { trackingBanner(root); },
    'menagere:home'(root) {
      const o = MP.store.orders().filter((x) => x.status !== 'livree').pop();
      if (o) banner(root, `<b>Commande ${esc(o.id)} · ${esc(statusLabel(o))}</b><span>Toucher pour suivre ta livraison</span>`, 'tracking');
    },

    /* ---------- Préparateur ---------- */
    'preparateur:03-slot'(root) { prepBanner(root); },
    'preparateur:04-shops'(root) { prepBanner(root); },
    'preparateur:12-baskets'(root) { prepBanner(root); },
    'preparateur:15-ready'() { readyOrders(); },
    'preparateur:18-handed'() { readyOrders(); },

    /* ---------- Livreur ---------- */
    'livreur:11-home'(root) { courierBanner(root); },
    'livreur:12-online'(root) { courierBanner(root); },
    'livreur:14-tour'(root) { courierBanner(root); },
    'livreur:13-offer'() { setDeliveries('created', 'assigned', { courier: 'Kodjo' }); },
    'livreur:17-collected'() { setDeliveries('assigned', 'picked_up'); },
    'livreur:21-delivered'() {
      setDeliveries(['assigned', 'picked_up'], 'delivered').forEach((d) => MP.store.updateOrder(d.orderId, { status: 'livree' }));
    },
    'livreur:25-failed'() {
      setDeliveries(['assigned', 'picked_up'], 'failed').forEach((d) => MP.store.updateOrder(d.orderId, { status: 'echec' }));
    },
  };

  function statusLabel(o) {
    const d = MP.store.deliveries().find((x) => x.orderId === o.id);
    if (d) return MP.diddisend.label(d.status);
    return { payee: 'Reçue par le préparateur', prete: 'Panier prêt', livree: 'Livrée', echec: 'Échec de livraison' }[o.status] || o.status;
  }

  function trackingBanner(root) {
    const o = MP.store.lastOrder();
    if (!o) return;
    const d = MP.store.deliveries().find((x) => x.orderId === o.id);
    banner(root, `<b>${esc(o.id)} · ${esc(statusLabel(o))}</b><span>${d ? `Livraison ${esc(d.id)}` : 'Ta livraison est programmée dès que ton panier est prêt'}</span>`);
  }

  function prepBanner(root) {
    const list = MP.store.byStatus('payee');
    if (!list.length) return;
    const o = list[list.length - 1];
    banner(root, `<b>${list.length} nouvelle${list.length > 1 ? 's' : ''} commande${list.length > 1 ? 's' : ''} à préparer</b><span>${esc(o.id)} · ${esc(o.client)} · ${esc(o.quartier)} · ${esc(o.total)}</span>`, '12-baskets');
  }

  async function readyOrders() {
    for (const o of MP.store.byStatus('payee')) {
      MP.store.updateOrder(o.id, { status: 'prete' });
      try {
        const d = await MP.diddisend.createDelivery(o);
        MP.toast(`Livraison ${d.id} programmée pour ${o.id}`);
      } catch (e) {
        console.warn('[livraison]', e);
        MP.store.updateOrder(o.id, { status: 'payee' });
        MP.toast('Service de livraison indisponible : réessaie dans un instant');
      }
    }
  }

  function courierBanner(root) {
    const open = MP.store.deliveries().filter((d) => d.status === 'created');
    const mine = MP.store.deliveries().filter((d) => d.status === 'assigned' || d.status === 'picked_up');
    if (open.length) {
      const d = open[open.length - 1];
      banner(root, `<b>Nouvelle course · ${esc(d.id)}</b><span>${esc(d.pickup)} → ${esc(d.dropoff)}</span>`, '13-offer');
    } else if (mine.length) {
      const d = mine[mine.length - 1];
      banner(root, `<b>Course en cours · ${esc(d.id)}</b><span>${esc(MP.diddisend.label(d.status))} · ${esc(d.dropoff)}</span>`, '14-tour');
    }
  }

  function setDeliveries(from, to, extra) {
    const froms = [].concat(from);
    const list = MP.store.deliveries().filter((d) => froms.includes(d.status));
    list.forEach((d) => MP.diddisend.updateStatus(d.id, to, extra).catch((e) => { console.warn('[livraison]', e); MP.toast('Service de livraison indisponible'); }));
    return list;
  }

  MP.flow = {
    enter(space, screen, root) {
      const fn = hooks[space + ':' + screen];
      if (fn) try { fn(root); } catch (e) { console.warn('[flow]', e); }
    },
  };
})();
