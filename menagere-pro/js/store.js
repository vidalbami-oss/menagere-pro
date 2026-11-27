/* Local state shared by the spaces (profile, orders, deliveries).
   Stored in localStorage: in this front-end-only version, the flow between profiles
   works on the same device/browser. A shared back end is needed for real multi-user use. */
(function () {
  const MP = window.MP;
  const KEY = 'menagere-pro.v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  let s = Object.assign({ role: null, registered: {}, orders: [], deliveries: {} }, load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } };

  MP.store = {
    get role() { return s.role; },
    setRole(r) { s.role = r; save(); },
    isRegistered: (r) => !!s.registered[r],
    setRegistered(r) { s.registered[r] = true; save(); },
    orders: () => s.orders.slice(),
    order: (id) => s.orders.find((o) => o.id === id),
    lastOrder: () => s.orders[s.orders.length - 1],
    byStatus: (st) => s.orders.filter((o) => o.status === st),
    addOrder(o) {
      const order = Object.assign({ id: 'CMD-' + (1040 + s.orders.length + 1), createdAt: Date.now(), status: 'payee' }, o);
      s.orders.push(order); save(); return order;
    },
    updateOrder(id, patch) { const o = s.orders.find((x) => x.id === id); if (o) { Object.assign(o, patch); save(); } return o; },
    delivery: (id) => s.deliveries[id],
    deliveries: () => Object.values(s.deliveries),
    saveDelivery(d) { s.deliveries[d.id] = d; save(); },
    reset() { s = { role: null, registered: {}, orders: [], deliveries: {} }; save(); },
  };
})();
