/* API du HQ, commune au serveur Node (server.js) et à la fonction Vercel (api/index.js).
   handle(req, res) traite toute requête /api/… : bouclier, canal application, opérateurs, décisions, audit, pièces.
   Aucun état partagé en mémoire : base PostgreSQL (sessions, compteurs du bouclier, présence, décisions à diffuser)
   et stockage privé des pièces. */
const cfg = require('./config');
const db = require('./db');
const { all, get, run } = db;
const sec = require('./security');
const audit = require('./audit');
const events = require('./events');
const rt = require('./realtime');
const webhooks = require('./webhooks');
const files = require('./files');
const { decide } = require('./decisions');
const aml = require('./aml');
const shield = require('./shield');
const alerts = require('./alerts');
const maintenance = require('./maintenance');
const { later } = require('./bg');
const otp = require('./otp');
const google = require('./google');
const appauth = require('./appauth');

/* ---------- Configuration refusée en production (C1, M5) ---------- */
function configErrors() {
  const errs = [];
  if (!cfg.PROD) return errs;
  if (!cfg.APP_KEY || cfg.APP_KEY === 'dev-app-key' || /^change-moi/.test(cfg.APP_KEY)) errs.push('APP_KEY absente ou par défaut (en local : node server.js --dev)');
  if (cfg.APP_WEBHOOK_URL && !webhooks.secretOk()) errs.push('APP_WEBHOOK_URL sans APP_WEBHOOK_SECRET dédié (32 caractères minimum, différent de SERVER_SECRET)');
  if (cfg.VERCEL) {
    if (String(cfg.SERVER_SECRET).length < 32) errs.push('SERVER_SECRET absent ou trop court (32 caractères minimum) : il signe les liens de pièces et doit être le même sur toutes les instances');
    if (!cfg.DATABASE_URL) errs.push('DATABASE_URL (ou POSTGRES_URL) absente : base PostgreSQL obligatoire sur Vercel');
    if (!cfg.BLOB_TOKEN) errs.push('BLOB_READ_WRITE_TOKEN absent : stockage Vercel Blob privé obligatoire pour les pièces');
  }
  return errs;
}

/* Premier appel : schéma de la base, premier opérateur. Une fois par instance. */
let initP = null, initErr = null;
function init() {
  if (!initP) initP = (async () => {
    const errs = configErrors();
    if (errs.length) { initErr = 'Démarrage refusé en production : ' + errs.join(' ; ') + '. Voir .env.example.'; console.error(initErr); return; }
    await db.ready();
    const created = await sec.bootstrapOperators();
    if (created && cfg.PROD) console.log(`Premier démarrage : superviseur ${cfg.ADMIN_EMAIL} créé avec ADMIN_PASSWORD.`);
    else if (created) { console.log('\nPremier démarrage : comptes opérateurs créés (affichés une seule fois, à changer) :'); created.forEach((c) => console.log(`  ${c.role.padEnd(12)} ${c.email.padEnd(28)} ${c.password}`)); console.log(''); }
    else if (cfg.PROD && !(await get('SELECT COUNT(*) AS n FROM operateurs')).n) console.warn('Aucun opérateur : définis ADMIN_PASSWORD (12 caractères minimum) ou lance « node backend/admin.js super <email> » sur la base de production.');
  })().catch((e) => { initP = null; throw e; });
  return initP;
}

/* ---------- Utilitaires HTTP ---------- */
function cors(req, res) {
  const o = req.headers.origin;
  if (cfg.CORS_ORIGINS.includes('*')) res.setHeader('Access-Control-Allow-Origin', '*');
  else if (o && cfg.CORS_ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-App-Key, X-MP-Signature, Last-Event-ID');
}
const HSTS = cfg.PROD ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {};
function send(res, code, body) { if (res.headersSent) return; res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' }, HSTS)); res.end(JSON.stringify(body)); }
function readRaw(req, max = 1048576) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(Object.assign(new Error('trop gros'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
async function readJson(req, max) { const raw = await readRaw(req, max); try { return raw ? JSON.parse(raw) : {}; } catch (_) { throw Object.assign(new Error('JSON invalide'), { code: 400 }); } }
const appKeyOk = (k) => !!k && sec.safeEq(k, cfg.APP_KEY);
/* Clé application : LOGIN_MAX_FAILS clés fausses en LOCK_MINUTES → l'IP est verrouillée pour ce canal (et un point d'alerte). */
async function appGate(ctx, key) {
  if (await shield.locked('appkey:' + ctx.ip)) return { code: 429, error: 'trop d’essais, réessaie plus tard' };
  if (appKeyOk(key)) return null;
  await shield.fail('appkey:' + ctx.ip, ctx, 'cle_application_invalide');
  return { code: 401, error: 'clé application manquante ou invalide' };
}
/* Corps JSON d'un opérateur ou de la connexion : une injection est bloquée et compte pour le bannissement. */
async function readJsonSafe(req, ctx, max) {
  const b = await readJson(req, max), hit = shield.detectJson(b);
  if (hit) { await shield.strike(ctx, hit.type, hit.value, '400 (corps suspect bloqué)'); throw Object.assign(new Error('requête refusée'), { code: 400 }); }
  return b;
}

/* ---------- Réception d'événements (app ou webhook) ---------- */
async function ingest(list, source, ctx = {}, session) {
  const out = { received: 0, duplicates: 0, rejected: [] };
  for (const e of (Array.isArray(list) ? list : [list]).slice(0, 200)) {
    // contenu piégé (script, injection) : l'événement est refusé et signalé, le reste du lot passe.
    // Pas de point de bannissement ici : des milliers de téléphones partagent parfois la même IP d'opérateur mobile.
    const hit = shield.detectJson(e);
    if (hit) { await alerts.report({ severite: 'critique', type: hit.type, ip: ctx.ip, route: ctx.route, payload: hit.value, action: 'événement ' + (e && e.id ? String(e.id).slice(0, 60) : '') + ' refusé' }); out.rejected.push({ id: e && e.id, error: 'contenu refusé' }); continue; }
    // canal application : l'événement doit correspondre à la session de l'appareil (audit C1)
    if (source === 'app') { const why = appauth.check(session, e); if (why) { out.rejected.push({ id: e && e.id, error: why }); continue; } }
    let r; try { r = await events.receive(e, source); } catch (err) { r = { ok: false, error: 'erreur de traitement' }; console.error('[events]', err.message); }
    if (!r.ok) { out.rejected.push({ id: e && e.id, error: r.error }); continue; }
    if (r.duplicate) { out.duplicates++; continue; }
    out.received++;
    // serveur Node local : diffusion immédiate aux flux SSE / WebSocket ouverts (sur Vercel, l'interface sonde la base)
    if (rt.clients.size) {
      const ev = r.event, [title, text, feedRole] = events.describe(ev);
      const pub = { seq: ev.seq, id: ev.id, type: ev.type, role: ev.role, source: ev.source, at: ev.at, data: events.redact(ev).data, dossier: ev.dossier, feed: { title, text, role: feedRole } };
      rt.broadcast('hq', 'app-event', pub, { seq: ev.seq, filter: (c) => events.visible(c.op, ev) });
      if (ev.amlAlertes && ev.amlAlertes.length) rt.broadcast('hq', 'aml', { kind: 'alerte', ids: ev.amlAlertes, at: Date.now() }, { filter: (c) => sec.can(c.op, 'aml.lire') });
      else if (ev.kyc) rt.broadcast('hq', 'aml', { kind: 'kyc', id: ev.kyc.sujet, at: Date.now() }, { filter: (c) => sec.can(c.op, 'kyc.lire') || sec.can(c.op, 'aml.lire') });
    }
  }
  return out;
}

/* ---------- Curseurs du sondage (interface HQ, transport « poll ») ---------- */
async function cursors() {
  const r = await get('SELECT (SELECT COALESCE(MAX(seq), 0) FROM events) AS events, (SELECT COALESCE(MAX(seq), 0) FROM audit) AS audit, (SELECT COALESCE(MAX(seq), 0) FROM app_decisions) AS decision, (SELECT COALESCE(MAX(created_at), 0) FROM aml_alertes) AS aml');
  return { events: r.events, audit: r.audit, decision: r.decision, aml: r.aml };
}
const feedOf = (ev) => { const [title, text, role] = events.describe(ev); return Object.assign(ev, { feed: { title, text, role } }); };

/* ---------- Routes ---------- */
async function api(req, res, url, ctx) {
  const p = url.pathname, m = req.method, ip = ctx.ip;
  // santé : simple « ok » pour tout le monde (sondes d'hébergement) ; compteurs internes réservés aux opérateurs connectés
  if (p === '/api/health') {
    if (!(await sec.sessionFrom(req))) return send(res, 200, { ok: true });
    return send(res, 200, { ok: true, uptime: Math.round(process.uptime()), base: db.kind(), pieces: files.store(), events: (await get('SELECT COUNT(*) AS n FROM events')).n, presence: await rt.presence(), webhooksEnAttente: (await webhooks.pending()).length });
  }
  // tâche planifiée Vercel (filet de sécurité de la maintenance)
  if (p === '/api/cron/maintenance') {
    if (!cfg.CRON_SECRET || !sec.safeEq(req.headers.authorization || '', 'Bearer ' + cfg.CRON_SECRET)) { await shield.fail('cron:' + ip, ctx, 'cron_non_autorise'); return send(res, 401, { ok: false }); }
    return send(res, 200, { ok: true, done: await maintenance.run(true) });
  }

  /* --- canal application --- */
  if (p === '/api/events' && m === 'POST') {
    const g = await appGate(ctx, req.headers['x-app-key']); if (g) return send(res, g.code, { ok: false, error: g.error });
    if (await shield.limited('ev:' + ip, 240, 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop de requêtes' });
    const session = await appauth.fromReq(req);
    if (!session) return send(res, 401, { ok: false, error: 'session requise : vérifie ton numéro ou ton e-mail' });
    return send(res, 202, Object.assign({ ok: true }, await ingest(await readJson(req, 4 * 1048576), 'app', ctx, session)));
  }
  const um = /^\/api\/uploads(?:\/(F-[a-f0-9]{20}))?$/.exec(p);
  if (um && m === 'POST') {
    const g = await appGate(ctx, req.headers['x-app-key']); if (g) return send(res, g.code, { ok: false, error: g.error });
    if (await shield.limited('up:' + ip, 60, 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop de requêtes' });
    if (!(await appauth.fromReq(req))) { req.resume(); return send(res, 401, { ok: false, error: 'session requise' }); }
    const r = await files.upload(req, url, ip, (motif) => alerts.report({ severite: 'avertissement', type: 'quota_televersement', ip, route: ctx.route, payload: motif, action: 'téléversement refusé' }), um[1] || null);
    if (r.code >= 400) req.resume();
    return send(res, r.code, r.body);
  }
  // codes de vérification (inscription et connexion) : POST { phone | email, lang } puis POST { phone | email, code }
  if ((p === '/api/otp/send' || p === '/api/otp/verify') && m === 'POST') {
    const g = await appGate(ctx, req.headers['x-app-key']); if (g) return send(res, g.code, { ok: false, error: g.error });
    const envoi = p === '/api/otp/send';
    // par IP, large : beaucoup de téléphones partagent l'adresse d'un opérateur mobile ; la limite fine est par numéro (otp.js)
    if (await shield.limited((envoi ? 'otps:' : 'otpv:') + ip, envoi ? 30 : 90, 10 * 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop de requêtes, réessaie plus tard' });
    const b = await readJsonSafe(req, ctx, 4096);
    const who = b.email != null ? { email: b.email } : { phone: b.phone };
    const r = envoi ? await otp.send(who, b.lang) : await otp.verify(who, b.code);
    // code bon : session de l'appareil (numéro vérifié si le code est arrivé par SMS ou WhatsApp, déclaré sinon)
    if (!envoi && r.code === 200) r.body.token = b.email != null ? await appauth.issue({ tel: b.tel, telVerifie: false, email: otp.normalizeEmail(b.email) }) : await appauth.issue({ tel: b.phone, telVerifie: true });
    return send(res, r.code, r.body);
  }
  // connexion avec Google : POST { credential } (jeton d'identité Google Identity Services) → e-mail vérifié, nom, prénom
  if (p === '/api/auth/google' && m === 'POST') {
    const g = await appGate(ctx, req.headers['x-app-key']); if (g) return send(res, g.code, { ok: false, error: g.error });
    if (await shield.limited('google:' + ip, 30, 10 * 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop de requêtes, réessaie plus tard' });
    const b = await readJsonSafe(req, ctx, 8192);
    const r = await google.verify(b.credential);
    if (r.code === 200) r.body.token = await appauth.issue({ tel: b.tel, telVerifie: false, email: r.body.email });
    return send(res, r.code, r.body);
  }
  if (p === '/api/webhooks/app' && m === 'POST') {
    const raw = await readRaw(req, 4 * 1048576);
    const v = webhooks.verifyIncoming(raw, req.headers['x-mp-signature']);
    if (!v.ok) { if (cfg.WEBHOOK_SECRET) await shield.strike(ctx, 'signature_webhook', String(req.headers['x-mp-signature'] || '(absente)'), '401 (signature HMAC invalide)'); return send(res, 401, { ok: false, error: v.error }); }
    let body; try { body = JSON.parse(raw); } catch (_) { return send(res, 400, { ok: false, error: 'JSON invalide' }); }
    return send(res, 202, Object.assign({ ok: true }, await ingest(body.events || body, 'webhook', ctx)));
  }
  if (p === '/api/stream' && url.searchParams.get('client') === 'app') {
    const s = await appauth.fromTicket(url.searchParams.get('ticket'));
    if (!s) { await shield.fail('appticket:' + ip, ctx, 'ticket_application_invalide'); return send(res, 401, { ok: false, error: 'ticket invalide' }); }
    return rt.appStream(req, res, { ip, tel: s.tel });
  }
  // session de l'application : ticket du flux (60 s), état, déconnexion
  if (p.startsWith('/api/app/')) {
    const g = await appGate(ctx, req.headers['x-app-key']); if (g) return send(res, g.code, { ok: false, error: g.error });
    const s = await appauth.fromReq(req);
    if (!s) return send(res, 401, { ok: false, error: 'session requise' });
    if (p === '/api/app/ticket' && m === 'POST') return send(res, 200, { ok: true, ticket: appauth.ticket(s) });
    if (p === '/api/app/me' && m === 'GET') return send(res, 200, { ok: true, telVerifie: !!s.tel_verifie, email: !!s.email, expiresAt: s.expires_at });
    if (p === '/api/app/logout' && m === 'POST') { await appauth.end(s); return send(res, 200, { ok: true }); }
    return send(res, 404, { ok: false, error: 'route inconnue' });
  }
  const fm = /^\/api\/files\/(F-[a-f0-9]{20})$/.exec(p);
  if (fm && m === 'GET') {
    if (await shield.locked('filesig:' + ip)) return send(res, 429, { ok: false, error: 'trop d’essais' });
    if (!sec.checkFileSig(fm[1], url.searchParams.get('exp'), url.searchParams.get('sig'))) { await shield.fail('filesig:' + ip, ctx, 'lien_fichier_falsifie'); return send(res, 403, { ok: false, error: 'lien expiré' }); }
    return files.serve(req, res, fm[1]);
  }

  /* --- opérateurs : connexion --- */
  if (p === '/api/auth/login' && m === 'POST') {
    if (await shield.limited('login:' + ip, 10, 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop d’essais, réessaie plus tard' });
    const b = await readJsonSafe(req, ctx);
    const email = String(b.email || '').trim().slice(0, 120), acct = shield.acct(email);
    const lctx = Object.assign({}, ctx, { userId: acct });
    // blocage par IP et par compte, avec la même réponse que le compte existe ou non
    if (await shield.locked('login:' + ip) || await shield.locked(acct)) return send(res, 429, { ok: false, error: 'trop d’essais, réessaie plus tard' });
    const op = await get('SELECT * FROM operateurs WHERE lower(email) = lower(?)', email);
    const pwOk = sec.checkPassword(b.password, op && op.password_hash); // e-mail inconnu : scrypt factice, même durée
    if (!op || !op.actif || !pwOk) {
      await audit.write(null, 'Connexion refusée', { type: 'operateur', label: email }, '', ip);
      await shield.fail('login:' + ip, lctx, 'force_brute_connexion');
      await shield.fail(acct, lctx, 'force_brute_compte');
      return send(res, 401, { ok: false, error: 'e-mail ou mot de passe incorrect' });
    }
    await shield.succeed('login:' + ip); await shield.succeed(acct);
    const s = await sec.createSession(op, req);
    const me = sec.publicOp(op);
    await audit.write(me, 'Connexion', { type: 'operateur', id: op.id, label: op.nom }, '', ip);
    return send(res, 200, { ok: true, token: s.token, expiresAt: s.expiresAt, me });
  }
  const op = await sec.sessionFrom(req);
  if (req.mpRevoked) await alerts.report({ severite: 'critique', type: 'session_detournee', ip, userId: req.mpRevoked.operateur, route: ctx.route, payload: `session ouverte depuis ${req.mpRevoked.ip} / ${req.mpRevoked.ua}`, action: 'session révoquée (IP et navigateur changés)' });
  if (p === '/api/stream' || p === '/api/ws') {
    // flux des opérateurs : serveur Node seulement (diffusion en mémoire) ; sur Vercel l'interface utilise le sondage
    if (cfg.VERCEL) return send(res, 410, { ok: false, error: 'flux indisponible ici : transport « poll »' });
    if (await shield.locked('ticket:' + ip)) return send(res, 429, { ok: false, error: 'trop d’essais' });
    const viaTicket = await sec.checkTicket(url.searchParams.get('ticket'));
    if (!viaTicket) { await shield.fail('ticket:' + ip, ctx, 'ticket_flux_invalide'); return send(res, 401, { ok: false, error: 'ticket invalide' }); }
    const after = +(req.headers['last-event-id'] || url.searchParams.get('after') || 0);
    const replay = after ? (await events.since(after)).filter((ev) => events.visible(viaTicket, ev)) : [];
    return rt.sse(req, res, { group: 'hq', op: viaTicket, replay });
  }
  if (!op) {
    // jetons inventés en série : plus de 30 en 10 min → 429 (et point d'alerte si cela continue)
    if ((req.headers.authorization || '').startsWith('Bearer ') && await shield.limited('badtoken:' + ip, 30, 10 * 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop d’essais' });
    return send(res, 401, { ok: false, error: 'connexion requise' });
  }
  if (await shield.banned('op:' + op.id)) { await sec.revokeAll(op.id); return send(res, 403, { ok: false, error: 'compte suspendu par la sécurité, contacte la supervision' }); }
  req.mpOp = op; ctx.userId = op.id;

  if (p === '/api/auth/logout' && m === 'POST') { await sec.endSession(req); await rt.leave('hq:' + op.id); await audit.write(op, 'Déconnexion', { type: 'operateur', id: op.id, label: op.nom }, '', ip); return send(res, 200, { ok: true }); }
  if (p === '/api/me') return send(res, 200, { ok: true, me: op });
  if (p === '/api/auth/stream-ticket' && m === 'POST') return send(res, 200, { ok: true, ticket: sec.streamTicket(op) });

  if (p === '/api/state') {
    if (!sec.can(op, 'etat.lire')) return send(res, 403, { ok: false, error: 'accès refusé' });
    await rt.touch('hq:' + op.id, 'hq');
    const [st, ops, aud, presence, conformite, cur] = await Promise.all([
      events.state(op), all('SELECT * FROM operateurs ORDER BY created_at'), sec.can(op, 'audit.lire') ? audit.list({ limit: 500 }) : [], rt.presence(), aml.state(op), cursors()]);
    st.operateurs = ops.map((o) => { const x = sec.publicOp(o); return { id: x.id, nom: x.nom, email: sec.can(op, 'operateurs.gerer') ? x.email : undefined, role: x.roleLabel, roleCode: x.role, espaces: x.espaces, zones: x.zones, actif: x.actif }; });
    st.audit = auditFor(op, aud).map(auditRow);
    st.presence = presence;
    st.conformite = conformite;
    st.cursors = cur;
    return send(res, 200, st);
  }
  /* Sondage (toutes les ~3 s) : tout ce qui est arrivé depuis les curseurs, lu en base, filtré par périmètre. */
  if (p === '/api/events' && m === 'GET') {
    const after = +url.searchParams.get('after') || 0;
    const aAfter = url.searchParams.get('audit'), dAfter = url.searchParams.get('decision'), mAfter = url.searchParams.get('aml');
    await rt.touch('hq:' + op.id, 'hq');
    const [evs, presence, cur] = await Promise.all([events.since(after, 200), rt.presence(), cursors()]);
    const out = { events: evs.filter((ev) => events.visible(op, ev)).map(feedOf), presence, cursors: cur };
    if (aAfter != null && sec.can(op, 'audit.lire')) out.audit = auditFor(op, await all('SELECT seq, at, operateur, action, cible_type, cible_id, cible, detail, hash FROM audit WHERE seq > ? ORDER BY seq LIMIT 200', +aAfter || 0)).map(auditRow);
    if (dAfter != null) out.decisions = (await all('SELECT seq, payload FROM app_decisions WHERE seq > ? ORDER BY seq LIMIT 100', +dAfter || 0)).map((d) => db.json(d.payload, {})).filter((d) => sec.inScope(op, events.ROLE_PROFIL[d.role] || d.role, null));
    if (mAfter != null && sec.can(op, 'aml.lire')) out.aml = (await all('SELECT id FROM aml_alertes WHERE created_at > ? ORDER BY created_at LIMIT 100', +mAfter || 0)).map((a) => a.id);
    return send(res, 200, out);
  }
  if (p === '/api/decisions' && m === 'POST') {
    const b = await readJsonSafe(req, ctx);
    const r = await (aml.ACTIONS.includes(b.action) ? aml.decide : decide)(op, b, ip);
    return send(res, r.ok ? 200 : r.code, r);
  }
  if (p === '/api/audit') {
    if (!sec.can(op, 'audit.lire')) return send(res, 403, { ok: false, error: 'accès refusé' });
    return send(res, 200, { audit: auditFor(op, await audit.list({ operateur: url.searchParams.get('operateur'), action: url.searchParams.get('action'), since: url.searchParams.get('since'), limit: url.searchParams.get('limit') })).map(auditRow) });
  }
  if (p === '/api/audit/verify') {
    if (!sec.can(op, 'audit.lire')) return send(res, 403, { ok: false, error: 'accès refusé' });
    return send(res, 200, await audit.verify());
  }

  /* --- gestion des opérateurs (superviseur) --- */
  if (p === '/api/operateurs' && m === 'POST') {
    if (!sec.can(op, 'operateurs.gerer')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    const b = await readJsonSafe(req, ctx);
    if (!b.nom || !b.email || !sec.ROLES[b.role] || String(b.password || '').length < 10) return send(res, 422, { ok: false, error: 'nom, e-mail, rôle et mot de passe (10 caractères minimum) requis' });
    const id = 'OP-' + Date.now().toString(36).toUpperCase() + require('crypto').randomBytes(2).toString('hex').toUpperCase();
    try { await run('INSERT INTO operateurs (id, nom, email, role, espaces, zones, actif, password_hash, created_at) VALUES (?,?,?,?,?,?,?,?,?)', id, String(b.nom).slice(0, 80), String(b.email).slice(0, 120), b.role, JSON.stringify(list(b.espaces)), JSON.stringify(list(b.zones)), 1, sec.hashPassword(b.password), Date.now()); }
    catch (_) { return send(res, 409, { ok: false, error: 'e-mail déjà utilisé' }); }
    const a = await audit.write(op, 'Opérateur créé', { type: 'operateur', id, label: b.nom }, `${b.role} · espaces : ${list(b.espaces).join(', ')} · zones : ${list(b.zones).join(', ')}`, ip);
    rt.broadcast('hq', 'audit', auditRow(a), { filter: (c) => sec.can(c.op, 'audit.lire') });
    return send(res, 201, { ok: true, id });
  }
  const om = /^\/api\/operateurs\/(OP-[\w-]+)$/.exec(p);
  if (om && m === 'PATCH') {
    if (!sec.can(op, 'operateurs.gerer')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    const t = await get('SELECT * FROM operateurs WHERE id = ?', om[1]); if (!t) return send(res, 404, { ok: false });
    const b = await readJsonSafe(req, ctx), changes = [];
    if (b.role && sec.ROLES[b.role]) { await run('UPDATE operateurs SET role = ? WHERE id = ?', b.role, t.id); changes.push('rôle : ' + b.role); }
    if (b.espaces) { await run('UPDATE operateurs SET espaces = ? WHERE id = ?', JSON.stringify(list(b.espaces)), t.id); changes.push('espaces : ' + list(b.espaces).join(', ')); }
    if (b.zones) { await run('UPDATE operateurs SET zones = ? WHERE id = ?', JSON.stringify(list(b.zones)), t.id); changes.push('zones : ' + list(b.zones).join(', ')); }
    if (typeof b.actif === 'boolean') { if (t.id === op.id && !b.actif) return send(res, 422, { ok: false, error: 'tu ne peux pas te désactiver toi-même' }); await run('UPDATE operateurs SET actif = ? WHERE id = ?', b.actif ? 1 : 0, t.id); if (!b.actif) await run('DELETE FROM sessions WHERE operateur_id = ?', t.id); changes.push(b.actif ? 'activé' : 'désactivé'); }
    if (b.password) { if (String(b.password).length < 10) return send(res, 422, { ok: false, error: 'mot de passe trop court' }); await run('UPDATE operateurs SET password_hash = ? WHERE id = ?', sec.hashPassword(b.password), t.id); await run('DELETE FROM sessions WHERE operateur_id = ?', t.id); changes.push('mot de passe changé'); }
    const a = await audit.write(op, 'Opérateur modifié', { type: 'operateur', id: t.id, label: t.nom }, changes.join(' · '), ip);
    rt.broadcast('hq', 'audit', auditRow(a), { filter: (c) => sec.can(c.op, 'audit.lire') });
    return send(res, 200, { ok: true });
  }
  /* --- sécurité (superviseur) : incidents, bannissements --- */
  if (p === '/api/security' && m === 'GET') {
    if (!sec.can(op, 'securite.lire')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    return send(res, 200, { ok: true, bans: await shield.listBans(), logs: await alerts.list({ limit: url.searchParams.get('limit'), ip: url.searchParams.get('ip') }) });
  }
  if (p === '/api/security/unban' && m === 'POST') {
    if (!sec.can(op, 'securite.gerer')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    const b = await readJsonSafe(req, ctx), cle = String(b.cle || '');
    if (!/^(ip|op):[\w.:-]{1,80}$/.test(cle)) return send(res, 422, { ok: false, error: 'clé « ip:… » ou « op:… » attendue' });
    await shield.unban(cle); if (cle.startsWith('ip:')) await shield.clear('strike:' + cle.slice(3));
    const a = await audit.write(op, 'Bannissement levé', { type: 'securite', id: cle, label: cle }, String(b.motif || '').slice(0, 200), ip);
    rt.broadcast('hq', 'audit', auditRow(a), { filter: (c) => sec.can(c.op, 'audit.lire') });
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { ok: false, error: 'route inconnue' });
}
const list = (v) => { const a = (Array.isArray(v) ? v : [v]).filter(Boolean).map((x) => String(x).slice(0, 40)); return a.length ? a : ['*']; };
// journal : les lignes de conformité (KYC, AML, déclarations de soupçon) ne sont visibles qu'avec « aml.lire » (audit M3)
const amlRow = (a) => a.cible_type === 'aml' || a.cible_type === 'kyc' || /soupçon|AML|Identité (vérifiée|refusée)|Criblage|Compte (suspendu|réactivé)/.test(a.action || '');
const auditFor = (op, rows) => (sec.can(op, 'aml.lire') ? rows : rows.filter((a) => !amlRow(a)));
const auditRow = (a) => ({ seq: a.seq, at: a.at, operateur: a.operateur, action: a.action, cible: a.cible || '', detail: a.detail || '', hash: a.hash });

// une adresse mal formée ne doit jamais arrêter le serveur
const parseUrl = (raw) => { try { return new URL(raw, 'http://x'); } catch (_) { return null; } };

/** Point d'entrée d'une requête /api/… (serveur Node ou fonction Vercel). */
async function handle(req, res) {
  try {
    cors(req, res);
    const url = parseUrl(req.url);
    if (!url) return send(res, 400, { ok: false, error: 'requête invalide' });
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    await init();
    if (initErr) return send(res, 503, { ok: false, error: 'serveur mal configuré (voir les journaux)' });
    // bouclier : liste noire, scan, injection, débit global — avant toute logique métier
    const ctx = { ip: sec.ip(req), route: `${req.method} ${url.pathname}`.slice(0, 200) };
    const blocked = await shield.gate(req, url, ctx);
    if (blocked) { req.resume(); return send(res, blocked.code, { ok: false, error: blocked.error }); }
    await api(req, res, url, ctx);
    // accès refusés en série par un opérateur connecté (IDOR, élévation de droits) : sessions révoquées, compte suspendu
    if (res.statusCode === 403 && req.mpOp) {
      const o = req.mpOp;
      await (async () => { if (await shield.forbidden(o, ctx)) { await sec.revokeAll(o.id); await shield.ban('op:' + o.id, '5 accès refusés en 10 min (tentative d’accès hors droits)', cfg.LOCK_MINUTES, ctx); await shield.strike(ctx, 'acces_hors_droits', ctx.route, 'sessions de ' + o.id + ' révoquées'); } })().catch((e) => console.error('[bouclier]', e.message));
    }
    const t = maintenance.tick(); if (t) later(t, 'maintenance');
  } catch (e) {
    if (res.headersSent) { console.error('[api]', e); return res.end(); }
    if (e.code === 413 || e.code === 400) return send(res, e.code, { ok: false, error: e.message });
    console.error('[api]', e); send(res, 500, { ok: false, error: 'erreur serveur' });
  }
}

module.exports = { handle, init, configErrors, appGate, parseUrl, send, HSTS };
