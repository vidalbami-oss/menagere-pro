/* Ménagère Pro HQ · serveur (Node ≥ 22.5, aucune dépendance : node:sqlite, http, crypto).
   node server.js   → http://localhost:5180
   - sert l'application HQ (PWA) avec en-têtes de sécurité ;
   - API opérateurs (jeton porteur, RBAC, périmètres, audit chaîné) ;
   - canal application (clé X-App-Key) et webhooks signés ;
   - temps réel SSE et WebSocket avec reprise après coupure.
   Variables d'environnement : voir .env.example et LISEZMOI.md. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const cfg = require('./backend/config');
const { all, get, run, json } = require('./backend/db');
const sec = require('./backend/security');
const audit = require('./backend/audit');
const events = require('./backend/events');
const rt = require('./backend/realtime');
const webhooks = require('./backend/webhooks');
const files = require('./backend/files');
const { decide } = require('./backend/decisions');
const aml = require('./backend/aml');
const shield = require('./backend/shield');
const alerts = require('./backend/alerts');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown; charset=utf-8' };
const PRIVATE = /^(backend|data)([\\/]|$)|^server\.js$|^\.env|\.sqlite/i;
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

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
function appGate(ctx, key) {
  if (shield.locked('appkey:' + ctx.ip)) return { code: 429, error: 'trop d’essais, réessaie plus tard' };
  if (appKeyOk(key)) return null;
  shield.fail('appkey:' + ctx.ip, ctx, 'cle_application_invalide');
  return { code: 401, error: 'clé application manquante ou invalide' };
}
/* Corps JSON d'un opérateur ou de la connexion : une injection est bloquée et compte pour le bannissement. */
async function readJsonSafe(req, ctx, max) {
  const b = await readJson(req, max), hit = shield.detectJson(b);
  if (hit) { shield.strike(ctx, hit.type, hit.value, '400 (corps suspect bloqué)'); throw Object.assign(new Error('requête refusée'), { code: 400 }); }
  return b;
}

/* ---------- Réception d'événements (app ou webhook) ---------- */
function ingest(list, source, ctx = {}) {
  const out = { received: 0, duplicates: 0, rejected: [] };
  for (const e of (Array.isArray(list) ? list : [list]).slice(0, 200)) {
    // contenu piégé (script, injection) : l'événement est refusé et signalé, le reste du lot passe.
    // Pas de point de bannissement ici : des milliers de téléphones partagent parfois la même IP d'opérateur mobile.
    const hit = shield.detectJson(e);
    if (hit) { alerts.report({ severite: 'critique', type: hit.type, ip: ctx.ip, route: ctx.route, payload: hit.value, action: 'événement ' + (e && e.id ? String(e.id).slice(0, 60) : '') + ' refusé' }); out.rejected.push({ id: e && e.id, error: 'contenu refusé' }); continue; }
    let r; try { r = events.receive(e, source); } catch (err) { r = { ok: false, error: 'erreur de traitement' }; console.error('[events]', err.message); }
    if (!r.ok) { out.rejected.push({ id: e && e.id, error: r.error }); continue; }
    if (r.duplicate) { out.duplicates++; continue; }
    out.received++;
    const ev = r.event, [title, text, feedRole] = events.describe(ev);
    const pub = { seq: ev.seq, id: ev.id, type: ev.type, role: ev.role, source: ev.source, at: ev.at, data: events.redact(ev).data, dossier: ev.dossier, feed: { title, text, role: feedRole } };
    rt.broadcast('hq', 'app-event', pub, { seq: ev.seq, filter: (c) => events.visible(c.op, ev) });
    // nouvelles alertes anti-blanchiment : seulement aux opérateurs de la conformité
    if (ev.amlAlertes && ev.amlAlertes.length) rt.broadcast('hq', 'aml', { kind: 'alerte', ids: ev.amlAlertes, at: Date.now() }, { filter: (c) => sec.can(c.op, 'aml.lire') });
    else if (ev.kyc) rt.broadcast('hq', 'aml', { kind: 'kyc', id: ev.kyc.sujet, at: Date.now() }, { filter: (c) => sec.can(c.op, 'kyc.lire') || sec.can(c.op, 'aml.lire') });
  }
  return out;
}

/* ---------- Routes ---------- */
async function api(req, res, url, ctx) {
  const p = url.pathname, m = req.method, ip = ctx.ip;
  // santé : simple « ok » pour tout le monde (sondes d'hébergement) ; compteurs internes réservés aux opérateurs connectés
  if (p === '/api/health') {
    if (!sec.sessionFrom(req)) return send(res, 200, { ok: true });
    return send(res, 200, { ok: true, uptime: Math.round(process.uptime()), events: get('SELECT COUNT(*) AS n FROM events').n, presence: rt.presence(), webhooksEnAttente: webhooks.pending().length });
  }

  /* --- canal application --- */
  if (p === '/api/events' && m === 'POST') {
    const g = appGate(ctx, req.headers['x-app-key']); if (g) return send(res, g.code, { ok: false, error: g.error });
    if (shield.limited('ev:' + ip, 240, 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop de requêtes' });
    return send(res, 202, Object.assign({ ok: true }, ingest(await readJson(req, 4 * 1048576), 'app', ctx)));
  }
  if (p === '/api/uploads' && m === 'POST') {
    const g = appGate(ctx, req.headers['x-app-key']); if (g) return send(res, g.code, { ok: false, error: g.error });
    if (shield.limited('up:' + ip, 30, 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop de requêtes' });
    return files.upload(req, res, url, send, ip, (motif) => alerts.report({ severite: 'avertissement', type: 'quota_televersement', ip, route: ctx.route, payload: motif, action: 'téléversement refusé' }));
  }
  if (p === '/api/webhooks/app' && m === 'POST') {
    const raw = await readRaw(req, 4 * 1048576);
    const v = webhooks.verifyIncoming(raw, req.headers['x-mp-signature']);
    if (!v.ok) { if (cfg.WEBHOOK_SECRET) shield.strike(ctx, 'signature_webhook', String(req.headers['x-mp-signature'] || '(absente)'), '401 (signature HMAC invalide)'); return send(res, 401, { ok: false, error: v.error }); }
    let body; try { body = JSON.parse(raw); } catch (_) { return send(res, 400, { ok: false, error: 'JSON invalide' }); }
    return send(res, 202, Object.assign({ ok: true }, ingest(body.events || body, 'webhook', ctx)));
  }
  if (p === '/api/stream' && url.searchParams.get('client') === 'app') {
    const g = appGate(ctx, url.searchParams.get('key')); if (g) return send(res, g.code, { ok: false, error: g.error });
    return rt.sse(req, res, { group: 'app' });
  }
  const fm = /^\/api\/files\/(F-[a-f0-9]{20})$/.exec(p);
  if (fm && m === 'GET') {
    if (shield.locked('filesig:' + ip)) return send(res, 429, { ok: false, error: 'trop d’essais' });
    if (!sec.checkFileSig(fm[1], url.searchParams.get('exp'), url.searchParams.get('sig'))) { shield.fail('filesig:' + ip, ctx, 'lien_fichier_falsifie'); return send(res, 403, { ok: false, error: 'lien expiré' }); }
    return files.serve(req, res, fm[1]);
  }

  /* --- opérateurs : connexion --- */
  if (p === '/api/auth/login' && m === 'POST') {
    if (shield.limited('login:' + ip, 10, 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop d’essais, réessaie plus tard' });
    const b = await readJsonSafe(req, ctx);
    const email = String(b.email || '').trim().slice(0, 120), acct = shield.acct(email);
    const lctx = Object.assign({}, ctx, { userId: acct });
    // blocage par IP et par compte, avec la même réponse que le compte existe ou non
    if (shield.locked('login:' + ip) || shield.locked(acct)) return send(res, 429, { ok: false, error: 'trop d’essais, réessaie plus tard' });
    const op = get('SELECT * FROM operateurs WHERE email = ? COLLATE NOCASE', email);
    const pwOk = sec.checkPassword(b.password, op && op.password_hash); // e-mail inconnu : scrypt factice, même durée
    if (!op || !op.actif || !pwOk) {
      audit.write(null, 'Connexion refusée', { type: 'operateur', label: email }, '', ip);
      shield.fail('login:' + ip, lctx, 'force_brute_connexion');
      shield.fail(acct, lctx, 'force_brute_compte');
      return send(res, 401, { ok: false, error: 'e-mail ou mot de passe incorrect' });
    }
    shield.succeed('login:' + ip); shield.succeed(acct);
    const s = sec.createSession(op, req);
    const me = sec.publicOp(op);
    audit.write(me, 'Connexion', { type: 'operateur', id: op.id, label: op.nom }, '', ip);
    return send(res, 200, { ok: true, token: s.token, expiresAt: s.expiresAt, me });
  }
  const op = sec.sessionFrom(req);
  if (req.mpRevoked) alerts.report({ severite: 'critique', type: 'session_detournee', ip, userId: req.mpRevoked.operateur, route: ctx.route, payload: `session ouverte depuis ${req.mpRevoked.ip} / ${req.mpRevoked.ua}`, action: 'session révoquée (IP et navigateur changés)' });
  if (p === '/api/stream' || p === '/api/ws') {
    if (shield.locked('ticket:' + ip)) return send(res, 429, { ok: false, error: 'trop d’essais' });
    const viaTicket = sec.checkTicket(url.searchParams.get('ticket'));
    if (!viaTicket) { shield.fail('ticket:' + ip, ctx, 'ticket_flux_invalide'); return send(res, 401, { ok: false, error: 'ticket invalide' }); }
    const after = +(req.headers['last-event-id'] || url.searchParams.get('after') || 0);
    const replay = after ? events.since(after).filter((ev) => events.visible(viaTicket, ev)) : [];
    return rt.sse(req, res, { group: 'hq', op: viaTicket, replay });
  }
  if (!op) {
    // jetons inventés en série : plus de 30 en 10 min → 429 (et point d'alerte si cela continue)
    if ((req.headers.authorization || '').startsWith('Bearer ') && shield.limited('badtoken:' + ip, 30, 10 * 60e3, ctx)) return send(res, 429, { ok: false, error: 'trop d’essais' });
    return send(res, 401, { ok: false, error: 'connexion requise' });
  }
  if (shield.banned('op:' + op.id)) { sec.revokeAll(op.id); return send(res, 403, { ok: false, error: 'compte suspendu par la sécurité, contacte la supervision' }); }
  req.mpOp = op; ctx.userId = op.id;

  if (p === '/api/auth/logout' && m === 'POST') { sec.endSession(req); audit.write(op, 'Déconnexion', { type: 'operateur', id: op.id, label: op.nom }, '', ip); return send(res, 200, { ok: true }); }
  if (p === '/api/me') return send(res, 200, { ok: true, me: op });
  if (p === '/api/auth/stream-ticket' && m === 'POST') return send(res, 200, { ok: true, ticket: sec.streamTicket(op) });

  if (p === '/api/state') {
    if (!sec.can(op, 'etat.lire')) return send(res, 403, { ok: false, error: 'accès refusé' });
    const st = events.state(op);
    st.operateurs = all('SELECT * FROM operateurs ORDER BY created_at').map((o) => { const x = sec.publicOp(o); return { id: x.id, nom: x.nom, email: sec.can(op, 'operateurs.gerer') ? x.email : undefined, role: x.roleLabel, roleCode: x.role, espaces: x.espaces, zones: x.zones, actif: x.actif }; });
    st.audit = sec.can(op, 'audit.lire') ? audit.list({ limit: 500 }).map(auditRow) : [];
    st.presence = rt.presence();
    st.conformite = aml.state(op);
    return send(res, 200, st);
  }
  if (p === '/api/events' && m === 'GET') {
    const after = +url.searchParams.get('after') || 0;
    return send(res, 200, { events: events.since(after).filter((ev) => events.visible(op, ev)).map((ev) => { const [title, text, role] = events.describe(ev); return Object.assign(ev, { feed: { title, text, role } }); }), presence: rt.presence() });
  }
  if (p === '/api/decisions' && m === 'POST') {
    const b = await readJsonSafe(req, ctx);
    const r = (aml.ACTIONS.includes(b.action) ? aml.decide : decide)(op, b, ip);
    return send(res, r.ok ? 200 : r.code, r);
  }
  if (p === '/api/audit') {
    if (!sec.can(op, 'audit.lire')) return send(res, 403, { ok: false, error: 'accès refusé' });
    return send(res, 200, { audit: audit.list({ operateur: url.searchParams.get('operateur'), action: url.searchParams.get('action'), since: url.searchParams.get('since'), limit: url.searchParams.get('limit') }).map(auditRow) });
  }
  if (p === '/api/audit/verify') {
    if (!sec.can(op, 'audit.lire')) return send(res, 403, { ok: false, error: 'accès refusé' });
    return send(res, 200, audit.verify());
  }

  /* --- gestion des opérateurs (superviseur) --- */
  if (p === '/api/operateurs' && m === 'POST') {
    if (!sec.can(op, 'operateurs.gerer')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    const b = await readJsonSafe(req, ctx);
    if (!b.nom || !b.email || !sec.ROLES[b.role] || String(b.password || '').length < 10) return send(res, 422, { ok: false, error: 'nom, e-mail, rôle et mot de passe (10 caractères minimum) requis' });
    const id = 'OP-' + Date.now().toString(36).toUpperCase();
    try { run('INSERT INTO operateurs (id, nom, email, role, espaces, zones, actif, password_hash, created_at) VALUES (?,?,?,?,?,?,?,?,?)', id, String(b.nom).slice(0, 80), String(b.email).slice(0, 120), b.role, JSON.stringify(list(b.espaces)), JSON.stringify(list(b.zones)), 1, sec.hashPassword(b.password), Date.now()); }
    catch (_) { return send(res, 409, { ok: false, error: 'e-mail déjà utilisé' }); }
    const a = audit.write(op, 'Opérateur créé', { type: 'operateur', id, label: b.nom }, `${b.role} · espaces : ${list(b.espaces).join(', ')} · zones : ${list(b.zones).join(', ')}`, ip);
    rt.broadcast('hq', 'audit', auditRow(a), { filter: (c) => sec.can(c.op, 'audit.lire') });
    return send(res, 201, { ok: true, id });
  }
  const om = /^\/api\/operateurs\/(OP-[\w-]+)$/.exec(p);
  if (om && m === 'PATCH') {
    if (!sec.can(op, 'operateurs.gerer')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    const t = get('SELECT * FROM operateurs WHERE id = ?', om[1]); if (!t) return send(res, 404, { ok: false });
    const b = await readJsonSafe(req, ctx), changes = [];
    if (b.role && sec.ROLES[b.role]) { run('UPDATE operateurs SET role = ? WHERE id = ?', b.role, t.id); changes.push('rôle : ' + b.role); }
    if (b.espaces) { run('UPDATE operateurs SET espaces = ? WHERE id = ?', JSON.stringify(list(b.espaces)), t.id); changes.push('espaces : ' + list(b.espaces).join(', ')); }
    if (b.zones) { run('UPDATE operateurs SET zones = ? WHERE id = ?', JSON.stringify(list(b.zones)), t.id); changes.push('zones : ' + list(b.zones).join(', ')); }
    if (typeof b.actif === 'boolean') { if (t.id === op.id && !b.actif) return send(res, 422, { ok: false, error: 'tu ne peux pas te désactiver toi-même' }); run('UPDATE operateurs SET actif = ? WHERE id = ?', b.actif ? 1 : 0, t.id); if (!b.actif) run('DELETE FROM sessions WHERE operateur_id = ?', t.id); changes.push(b.actif ? 'activé' : 'désactivé'); }
    if (b.password) { if (String(b.password).length < 10) return send(res, 422, { ok: false, error: 'mot de passe trop court' }); run('UPDATE operateurs SET password_hash = ? WHERE id = ?', sec.hashPassword(b.password), t.id); run('DELETE FROM sessions WHERE operateur_id = ?', t.id); changes.push('mot de passe changé'); }
    const a = audit.write(op, 'Opérateur modifié', { type: 'operateur', id: t.id, label: t.nom }, changes.join(' · '), ip);
    rt.broadcast('hq', 'audit', auditRow(a), { filter: (c) => sec.can(c.op, 'audit.lire') });
    return send(res, 200, { ok: true });
  }
  /* --- sécurité (superviseur) : incidents, bannissements --- */
  if (p === '/api/security' && m === 'GET') {
    if (!sec.can(op, 'securite.lire')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    return send(res, 200, { ok: true, bans: shield.listBans(), logs: alerts.list({ limit: url.searchParams.get('limit'), ip: url.searchParams.get('ip') }) });
  }
  if (p === '/api/security/unban' && m === 'POST') {
    if (!sec.can(op, 'securite.gerer')) return send(res, 403, { ok: false, error: 'réservé à la supervision' });
    const b = await readJsonSafe(req, ctx), cle = String(b.cle || '');
    if (!/^(ip|op):[\w.:-]{1,80}$/.test(cle)) return send(res, 422, { ok: false, error: 'clé « ip:… » ou « op:… » attendue' });
    shield.unban(cle); if (cle.startsWith('ip:')) shield.clear('strike:' + cle.slice(3));
    const a = audit.write(op, 'Bannissement levé', { type: 'securite', id: cle, label: cle }, String(b.motif || '').slice(0, 200), ip);
    rt.broadcast('hq', 'audit', auditRow(a), { filter: (c) => sec.can(c.op, 'audit.lire') });
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { ok: false, error: 'route inconnue' });
}
const list = (v) => { const a = (Array.isArray(v) ? v : [v]).filter(Boolean).map((x) => String(x).slice(0, 40)); return a.length ? a : ['*']; };
const auditRow = (a) => ({ seq: a.seq, at: a.at, operateur: a.operateur, action: a.action, cible: a.cible || '', detail: a.detail || '', hash: a.hash });

/* ---------- Fichiers statiques (PWA HQ) ---------- */
function serveStatic(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '')); }
  catch (_) { res.writeHead(400); return res.end(); } // « %E0%A4%A » & co : requête invalide, pas un plantage
  const file = path.normalize(path.join(cfg.ROOT, rel));
  if (!file.startsWith(cfg.ROOT) || PRIVATE.test(path.relative(cfg.ROOT, file))) { res.writeHead(404); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Introuvable'); }
    res.writeHead(200, { ...HSTS, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' });
    res.end(buf);
  });
}

// une adresse mal formée ne doit jamais arrêter le serveur
const parseUrl = (raw) => { try { return new URL(raw, 'http://x'); } catch (_) { return null; } };
const server = http.createServer(async (req, res) => {
  try {
    cors(req, res);
    const url = parseUrl(req.url);
    if (!url) return send(res, 400, { ok: false, error: 'requête invalide' });
    // bouclier : liste noire, scan, injection, débit global — avant toute logique métier
    const ctx = { ip: sec.ip(req), route: `${req.method} ${url.pathname}`.slice(0, 200) };
    const blocked = shield.gate(req, url, ctx);
    if (blocked) { req.resume(); return send(res, blocked.code, { ok: false, error: blocked.error }); }
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    // accès refusés en série par un opérateur connecté (IDOR, élévation de droits) : sessions révoquées, compte suspendu
    res.on('finish', () => {
      if (res.statusCode !== 403 || !req.mpOp) return;
      if (shield.forbidden(req.mpOp, ctx)) { sec.revokeAll(req.mpOp.id); shield.ban('op:' + req.mpOp.id, '5 accès refusés en 10 min (tentative d’accès hors droits)', cfg.LOCK_MINUTES, ctx); shield.strike(ctx, 'acces_hors_droits', ctx.route, 'sessions de ' + req.mpOp.id + ' révoquées'); }
    });
    if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url);
    await api(req, res, url, ctx);
  } catch (e) {
    if (res.headersSent) { console.error('[api]', e); return res.end(); }
    if (e.code === 413 || e.code === 400) return send(res, e.code, { ok: false, error: e.message });
    console.error('[api]', e); send(res, 500, { ok: false, error: 'erreur serveur' });
  }
});
// WebSocket : /api/ws?ticket=… (opérateurs) ou /api/ws?client=app&key=… (application)
server.on('upgrade', (req, socket) => {
  socket.on('error', () => {});
  const url = parseUrl(req.url);
  if (!url) return socket.destroy();
  const ctx = { ip: sec.ip(req), route: 'WS ' + url.pathname };
  if (shield.gate(req, url, ctx) || url.pathname !== '/api/ws') return socket.destroy();
  if (url.searchParams.get('client') === 'app') { if (appGate(ctx, url.searchParams.get('key'))) return socket.destroy(); return rt.ws(req, socket, { group: 'app' }); }
  if (shield.locked('ticket:' + ctx.ip)) return socket.destroy();
  const op = sec.checkTicket(url.searchParams.get('ticket')); if (!op) { shield.fail('ticket:' + ctx.ip, ctx, 'ticket_flux_invalide'); return socket.destroy(); }
  const after = +url.searchParams.get('after') || 0;
  rt.ws(req, socket, { group: 'hq', op, replay: after ? events.since(after).filter((ev) => events.visible(op, ev)) : [] });
});

// dernier filet : journaliser au lieu de s'arrêter (Node ≥ 15 quitte sur une promesse rejetée non gérée)
process.on('unhandledRejection', (e) => console.error('[promesse non gérée]', e));

/* Démarrage en production : configuration dangereuse refusée (C1, M5). */
if (cfg.PROD) {
  const errs = [];
  if (!cfg.APP_KEY || cfg.APP_KEY === 'dev-app-key' || /^change-moi/.test(cfg.APP_KEY)) errs.push('APP_KEY absente ou par défaut (en local : node server.js --dev)');
  if (cfg.APP_WEBHOOK_URL && !webhooks.secretOk()) errs.push('APP_WEBHOOK_URL sans APP_WEBHOOK_SECRET dédié (32 caractères minimum, différent de SERVER_SECRET)');
  if (errs.length) { console.error('Démarrage refusé en production : ' + errs.join(' ; ') + '. Voir .env.example.'); process.exit(1); }
  if (!cfg.SECURITY_ALERT_WEBHOOK_URL) console.warn('⚠ SECURITY_ALERT_WEBHOOK_URL vide : les alertes de sécurité ne partent que dans la console et security_logs.');
  if (!cfg.TRUST_PROXY) console.warn('⚠ TRUST_PROXY=0 : derrière un proxy (Nginx, Render, Fly…), toutes les requêtes auront l’IP du proxy. Indique le nombre de proxys.');
}
// alertes de sécurité en temps réel dans HQ (opérateurs habilités)
alerts.onAlert((row) => rt.broadcast('hq', 'securite', row, { filter: (c) => sec.can(c.op, 'securite.lire') }));
try { files.purgeOrphans(); } catch (e) { console.error('[fichiers] purge en échec :', e.message); }

const created = sec.bootstrapOperators();
server.listen(cfg.PORT, cfg.HOST, () => {
  console.log(`Ménagère Pro HQ : http://localhost:${cfg.PORT}  (base : ${path.relative(cfg.ROOT, cfg.DB_PATH)})`);
  if (created) { console.log('\nPremier démarrage : comptes opérateurs créés (affichés une seule fois, à changer) :'); created.forEach((c) => console.log(`  ${c.role.padEnd(12)} ${c.email.padEnd(28)} ${c.password}`)); console.log(''); }
  if (cfg.SECURITY_ALERT_WEBHOOK_URL) console.log('Bouclier actif : alertes de sécurité envoyées au webhook configuré.');
});
module.exports = server;
