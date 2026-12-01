/* DiddiSend — connecteur de livraison (API utilisée en coulisse).
   IMPORTANT : le nom « DiddiSend » ne doit JAMAIS apparaître dans l'interface ni dans les messages
   affichés ; les erreurs techniques restent dans la console.
   Tant qu'aucune URL d'API n'est configurée (js/config.js → MP_CONFIG.diddisend.baseUrl),
   le connecteur fonctionne en SIMULATION : mêmes appels, réponses générées localement.

   Contrat attendu (à ajuster dès réception de la documentation DiddiSend) :
     POST   {baseUrl}/deliveries            → crée une course   { id, status, trackingUrl }
     GET    {baseUrl}/deliveries/{id}       → suivi             { id, status, courier, eta }
     POST   {baseUrl}/deliveries/{id}/status → statut terrain   { status }
   Statuts : created → assigned → picked_up → delivered | failed

   Sécurité : la clé d'API ne doit pas rester dans le navigateur en production —
   passer par un petit serveur (proxy) qui ajoute la clé côté serveur. */
(function () {
  const MP = window.MP;
  // jamais de clé d'API dans l'application (audit M8) : baseUrl = proxy serveur qui ajoute la clé ; la session de l'appareil l'authentifie
  const cfg = Object.assign({ baseUrl: '', timeoutMs: 10000 }, (window.MP_CONFIG || {}).diddisend);
  delete cfg.apiKey;
  const simulate = !cfg.baseUrl;
  const LABELS = {
    created: 'Course créée', assigned: 'Livreur assigné', picked_up: 'Colis récupéré',
    delivered: 'Livrée', failed: 'Échec de livraison',
  };

  async function call(method, path, body) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), cfg.timeoutMs);
    try {
      const res = await fetch(cfg.baseUrl.replace(/\/$/, '') + path, {
        method, signal: ctrl.signal,
        headers: Object.assign({ 'Content-Type': 'application/json' }, MP.sync && MP.sync.authHeader ? MP.sync.authHeader() : {}),
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) throw new Error('DiddiSend ' + res.status);
      return await res.json();
    } finally { clearTimeout(t); }
  }

  /* Simulation: deliveries are kept in the local store. */
  function simCreate(order) {
    const id = 'LIV-' +Math.random().toString(36).slice(2, 7).toUpperCase();
    const d = { id, orderId: order.id, status: 'created', courier: null, createdAt: Date.now(),
      pickup: order.pickup || 'Marché de Gbossimé', dropoff: order.address || 'Cocody · Portail bleu après la pharmacie' };
    MP.store.saveDelivery(d);
    return d;
  }

  MP.diddisend = {
    simulate, LABELS,
    label: (s) => LABELS[s] || s,
    async createDelivery(order) {
      if (simulate) return simCreate(order);
      const d = await call('POST', '/deliveries', {
        reference: order.id, pickup: order.pickup, dropoff: order.address,
        recipient: { name: order.client, phone: order.phone }, amount: order.total,
      });
      MP.store.saveDelivery(Object.assign({ orderId: order.id }, d));
      return d;
    },
    async getDelivery(id) {
      if (simulate) return MP.store.delivery(id);
      const d = await call('GET', '/deliveries/' + encodeURIComponent(id));
      MP.store.saveDelivery(Object.assign(MP.store.delivery(id) || {}, d));
      return d;
    },
    async updateStatus(id, status, extra) {
      if (!simulate) await call('POST', '/deliveries/' + encodeURIComponent(id) + '/status', Object.assign({ status }, extra));
      const d = Object.assign(MP.store.delivery(id) || { id }, { status }, extra || {});
      MP.store.saveDelivery(d);
      return d;
    },
  };
})();
