/* Ménagère Pro HQ · connexion au back-end (server.js) et repli en mode démo.
   Démarrage :
     1. GET /api/health → back-end joignable ? sinon (ou ?demo=1) : MODE DÉMO, données simulées, bandeau clair ;
     2. jeton opérateur (sessionStorage) → GET /api/me ; absent ou expiré → écran de connexion ;
     3. GET /api/state → remplace PL.db (données réelles, filtrées par le périmètre de l'opérateur) ;
     4. flux temps réel : ticket signé (60 s, usage unique) puis SSE /api/stream?ticket=…&after=<seq>
        ou WebSocket /api/ws (PILOTAGE_CONFIG.transport = 'ws') ou sondage REST /api/events?after= ('poll', défaut :
        seul transport possible sur Vercel ; il rapporte aussi l'audit, les décisions des autres opérateurs, les alertes AML
        et la présence, lus en base, à partir des curseurs fournis par /api/state).
   Chaque événement de l'app : ligne de fil immédiate (libellé fourni par le serveur) + rechargement de l'état
   regroupé (350 ms) → tableaux et indicateurs exacts sans recharger la page.
   Coupure : reconnexion avec délai croissant ; au retour, l'état est rechargé puis le flux reprend après le dernier seq.
   Décisions : POST /api/decisions ; refus (403, 409, 422) renvoyés tels quels ; réseau coupé → file locale (pl.outbox). */
(function () {
  const PL = window.PL;
  const cfg = Object.assign({ transport: 'poll', pollMs: 3000 }, window.PILOTAGE_CONFIG || {});
  const base = cfg.relay == null ? null : String(cfg.relay).replace(/\/$/, '');
  const state = (PL.link = { status: 'connecting', app: 0, transport: cfg.transport, outbox: 0, last: 0 });
  const set = (s) => { state.status = s; PL.emit('link', state); };
  const TOKEN = 'pl.token';
  let token = sessionStorage.getItem(TOKEN), seq = 0, retry = 0, closer = null;
  const cur = { audit: null, decision: null, aml: null }; // curseurs du sondage (null : pas encore connus)
  PL.mode = 'init'; PL.me = null;

  /* ---------- Appels API ---------- */
  async function api(path, opts = {}) {
    const r = await fetch(base + path, Object.assign({}, opts, { headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}, opts.headers || {}), cache: 'no-store' }));
    let body = null; try { body = await r.json(); } catch (_) {}
    if (r.status === 401 && path !== '/api/auth/login') { logoutLocal(); PL.emit('need-login', { expired: true }); }
    return { status: r.status, ok: r.ok, body: body || {} };
  }
  PL.api = api;
  const can = (perm, profil) => { const P = (PL.me && PL.me.permissions) || []; return PL.mode === 'demo' || P.includes('*') || P.includes(perm) || (profil && P.includes(`${perm}:${profil}`)); };
  PL.can = can;
  PL.inScope = (profil) => PL.mode === 'demo' || !PL.me || PL.me.espaces.includes('*') || !profil || PL.me.espaces.includes(profil);

  /* ---------- Démarrage ---------- */
  async function boot() {
    if (cfg.allowDemo === false) {
      // version publiée : aucune donnée fictive, jamais
      if (base == null) return PL.emit('offline', { why: 'Aucun serveur HQ n’est configuré pour cette interface (HQ_API_URL).' });
    } else if (base == null || /[?&]demo=1/.test(location.search)) return demo('Mode démo demandé');
    try { const h = await fetch(base + '/api/health', { cache: 'no-store' }); if (!h.ok) throw new Error(h.status); }
    catch (_) { return cfg.allowDemo === false ? PL.emit('offline', { why: 'Le serveur HQ ne répond pas. Vérifie ta connexion ; si le problème continue, le serveur est peut-être en cours de redémarrage.' }) : demo('Back-end injoignable'); }
    PL.mode = 'backend'; PL.simulate(false);
    PL.loadState({}); // aucune donnée simulée en mode connecté

    if (!token) return PL.emit('need-login', {});
    const me = await api('/api/me');
    if (!me.ok) return; // need-login déjà émis sur 401
    PL.me = me.body.me; PL.emit('me', PL.me);
    PL.emit('loading');
    await refresh(); connect();
  }
  PL.boot = boot;
  function demo(why) {
    PL.mode = 'demo'; state.transport = 'démo'; set('off');
    PL.emit('mode', { mode: 'demo', why });
    PL.simulate(!!cfg.simulation);
  }
  PL.login = async (email, password) => {
    const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (!r.ok) return r.body.error || 'Connexion impossible';
    token = r.body.token; sessionStorage.setItem(TOKEN, token);
    PL.me = r.body.me; PL.emit('loading'); PL.emit('me', PL.me);
    await refresh(); connect();
    return null;
  };
  function logoutLocal() { token = null; sessionStorage.removeItem(TOKEN); if (closer) { closer(); closer = null; } }
  PL.logout = async () => { try { await api('/api/auth/logout', { method: 'POST' }); } catch (_) {} logoutLocal(); PL.me = null; PL.emit('need-login', {}); };

  /* ---------- État complet (source de vérité) ---------- */
  let refreshT = 0, refreshing = null;
  async function refresh() {
    if (refreshing) return refreshing;
    refreshing = (async () => {
      const r = await api('/api/state');
      if (r.ok) {
        seq = Math.max(seq, r.body.seq || 0);
        const c = r.body.cursors || {};
        ['audit', 'decision', 'aml'].forEach((k) => { if (c[k] != null) cur[k] = Math.max(cur[k] || 0, c[k]); });
        PL.loadState(r.body); state.app = (r.body.presence || {}).app || 0; PL.loaded = true; PL.loadError = null; PL.emit('link', state); }
      else if (r.status !== 401) { PL.loadError = (r.body && r.body.error) || `erreur ${r.status}`; PL.emit('load-error', PL.loadError); }
    })().finally(() => { refreshing = null; });
    return refreshing;
  }
  const soon = () => { clearTimeout(refreshT); refreshT = setTimeout(refresh, 350); };
  PL.refresh = refresh;

  /* ---------- Messages temps réel ---------- */
  function onMessage(type, data, s) {
    state.last = Date.now();
    if (type === 'app-event') { if (data.seq) seq = Math.max(seq, data.seq); PL.feedServer(data); soon(); }
    else if (type === 'decision') { if (data.operator !== (PL.me && PL.me.nom)) PL.emit('remote-decision', data); soon(); }
    else if (type === 'audit') PL.pushAudit(data);
    else if (type === 'aml') { PL.emit('aml', data); soon(); }
    else if (type === 'presence') { state.app = data.app; PL.emit('link', state); }
    else if (type === 'hello') { retry = 0; set('live'); flushOutbox(); }
  }
  async function ticket() { const r = await api('/api/auth/stream-ticket', { method: 'POST' }); return r.ok ? r.body.ticket : null; }

  const TRANSPORTS = {
    async sse() {
      const t = await ticket(); if (!t) throw new Error('ticket');
      const es = new EventSource(`${base}/api/stream?ticket=${encodeURIComponent(t)}&after=${seq}`);
      ['hello', 'app-event', 'decision', 'audit', 'presence', 'aml'].forEach((ty) => es.addEventListener(ty, (e) => { try { onMessage(ty, JSON.parse(e.data)); } catch (_) {} }));
      // le ticket est à usage unique : en cas d'erreur, on ferme et on reconnecte avec un nouveau ticket
      es.onerror = () => { es.close(); lost(); };
      return () => es.close();
    },
    async ws() {
      const t = await ticket(); if (!t) throw new Error('ticket');
      const ws = new WebSocket(`${base.replace(/^http/, 'ws') || location.origin.replace(/^http/, 'ws')}/api/ws?ticket=${encodeURIComponent(t)}&after=${seq}`);
      ws.onmessage = (m) => { try { const x = JSON.parse(m.data); onMessage(x.type, x.data); } catch (_) {} };
      ws.onclose = () => lost();
      return () => { ws.onclose = null; ws.close(); };
    },
    async poll() {
      let stop = false;
      onMessage('hello', {});
      (async function loop() {
        while (!stop) {
          const q = ['audit', 'decision', 'aml'].filter((k) => cur[k] != null).map((k) => `&${k}=${cur[k]}`).join('');
          const r = await api(`/api/events?after=${seq}${q}`).catch(() => null);
          if (stop) return;
          if (!r || !r.ok) { lost(); return; }
          const b = r.body, c = b.cursors || {};
          (b.events || []).forEach((ev) => { ev.feed = ev.feed || { title: ev.type, text: '', role: ev.role }; onMessage('app-event', ev); });
          (b.audit || []).forEach((a) => { cur.audit = Math.max(cur.audit || 0, a.seq); onMessage('audit', a); });
          if (!b.audit && c.audit != null && cur.audit != null && c.audit > cur.audit) { cur.audit = c.audit; soon(); }
          (b.decisions || []).forEach((d) => onMessage('decision', d));
          if (c.decision != null) cur.decision = Math.max(cur.decision || 0, c.decision);
          if (b.aml && b.aml.length) onMessage('aml', { kind: 'alerte', ids: b.aml, at: Date.now() });
          if (c.aml != null) cur.aml = Math.max(cur.aml || 0, c.aml);
          if (b.presence) { state.app = b.presence.app; PL.emit('link', state); }
          await new Promise((res) => setTimeout(res, cfg.pollMs));
        }
      })();
      return () => { stop = true; };
    },
  };
  function lost() {
    if (closer) { try { closer(); } catch (_) {} closer = null; }
    if (PL.mode !== 'backend' || !token) return;
    if (!navigator.onLine) return set('offline');
    set('down');
    setTimeout(async () => { await refresh().catch(() => {}); connect(); }, Math.min(20000, 1500 * 2 ** Math.min(retry++, 4)));
  }
  async function connect() {
    if (PL.mode !== 'backend' || !token) return;
    if (!navigator.onLine) return set('offline');
    set('connecting');
    try { closer = await (TRANSPORTS[cfg.transport] || TRANSPORTS.sse)(); } catch (_) { lost(); }
  }
  addEventListener('online', async () => { if (PL.mode === 'backend' && token) { await refresh().catch(() => {}); connect(); } });
  addEventListener('offline', () => { if (closer) { closer(); closer = null; } if (PL.mode === 'backend') set('offline'); });

  /* ---------- Décisions ---------- */
  const OUT = 'pl.outbox';
  const outbox = () => { try { return JSON.parse(localStorage.getItem(OUT)) || []; } catch (_) { return []; } };
  const saveOut = (l) => { try { localStorage.setItem(OUT, JSON.stringify(l)); } catch (_) {} state.outbox = l.length; PL.emit('link', state); };
  async function flushOutbox() {
    const l = outbox(); if (!l.length || state.status !== 'live') return;
    const rest = [];
    for (const d of l) { try { const r = await api('/api/decisions', { method: 'POST', body: JSON.stringify(d) }); if (r.status >= 500) rest.push(d); else if (!r.ok) PL.emit('outbox-refused', { d, error: r.body.error }); } catch (_) { rest.push(d); } }
    saveOut(rest);
    if (l.length > rest.length) { PL.emit('outbox-sent', l.length - rest.length); soon(); }
  }
  PL.decide = async function (d) {
    if (PL.mode !== 'backend') return { ok: true, local: true };
    if (!navigator.onLine || state.status === 'offline') { saveOut([...outbox(), d]); return { ok: true, queued: true }; }
    try {
      const r = await api('/api/decisions', { method: 'POST', body: JSON.stringify(d) });
      if (r.ok) soon();
      return Object.assign({ ok: r.ok, code: r.status }, r.body);
    } catch (_) { saveOut([...outbox(), d]); return { ok: true, queued: true }; }
  };
  state.outbox = outbox().length;
  PL.connect = boot;
})();
