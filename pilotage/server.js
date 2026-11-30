/* Ménagère Pro HQ · serveur Node (développement local, Docker ou VPS).
   node server.js --dev   → http://localhost:5180 (base PGlite locale dans data/pglite, clé « dev-app-key »)
   - sert l'interface HQ (PWA) avec en-têtes de sécurité ;
   - API : backend/http.js, la même que la fonction Vercel (api/index.js) ;
   - en plus du sondage, flux SSE et WebSocket des opérateurs (diffusion en mémoire : une seule instance).
   Production sur Vercel : voir vercel.json et LISEZMOI.md. Variables d'environnement : .env.example. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const cfg = require('./backend/config');
const db = require('./backend/db');
const sec = require('./backend/security');
const events = require('./backend/events');
const rt = require('./backend/realtime');
const shield = require('./backend/shield');
const files = require('./backend/files');
const { handle, init, configErrors, parseUrl, HSTS } = require('./backend/http');
const { later } = require('./backend/bg');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown; charset=utf-8' };
// seuls ces chemins sont servis (comme la version publiée, tools/build-front.js) : jamais le code serveur ni les données
const PUBLIC = /^(index\.html|manifest\.webmanifest|sw\.js|(js|css|assets)[\\/][^\\/]+)$/;
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

/* ---------- Fichiers statiques (PWA HQ) ---------- */
function serveStatic(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '')); }
  catch (_) { res.writeHead(400); return res.end(); } // « %E0%A4%A » & co : requête invalide, pas un plantage
  const file = path.normalize(path.join(cfg.ROOT, rel));
  if (!file.startsWith(cfg.ROOT) || !PUBLIC.test(path.relative(cfg.ROOT, file))) { res.writeHead(404); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Introuvable'); }
    res.writeHead(200, { ...HSTS, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = parseUrl(req.url);
  if (url && !url.pathname.startsWith('/api/')) {
    // le bouclier inspecte aussi les pages (scan .env, wp-admin…)
    try {
      await init();
      const ctx = { ip: sec.ip(req), route: `${req.method} ${url.pathname}`.slice(0, 200) };
      const blocked = await shield.gate(req, url, ctx);
      if (blocked) { res.writeHead(blocked.code, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ ok: false, error: blocked.error })); }
    } catch (e) { console.error('[statique]', e.message); res.writeHead(500); return res.end(); }
    return serveStatic(req, res, url);
  }
  return handle(req, res);
});

// WebSocket : /api/ws?ticket=… (opérateurs, serveur local seulement)
server.on('upgrade', (req, socket) => {
  socket.on('error', () => {});
  (async () => {
    const url = parseUrl(req.url);
    if (!url) return socket.destroy();
    const ctx = { ip: sec.ip(req), route: 'WS ' + url.pathname };
    if (await shield.gate(req, url, ctx) || url.pathname !== '/api/ws') return socket.destroy();
    if (url.searchParams.get('client') === 'app') return socket.destroy(); // l'application utilise le flux SSE /api/stream?client=app
    if (await shield.locked('ticket:' + ctx.ip)) return socket.destroy();
    const op = await sec.checkTicket(url.searchParams.get('ticket')); if (!op) { await shield.fail('ticket:' + ctx.ip, ctx, 'ticket_flux_invalide'); return socket.destroy(); }
    const after = +url.searchParams.get('after') || 0;
    rt.ws(req, socket, { group: 'hq', op, replay: after ? (await events.since(after)).filter((ev) => events.visible(op, ev)) : [] });
  })().catch((e) => { console.error('[ws]', e.message); socket.destroy(); });
});

// dernier filet : journaliser au lieu de s'arrêter (Node ≥ 15 quitte sur une promesse rejetée non gérée)
process.on('unhandledRejection', (e) => console.error('[promesse non gérée]', e));

if (require.main === module) {
  /* Démarrage en production : configuration dangereuse refusée (C1, M5). */
  const errs = configErrors();
  if (errs.length) { console.error('Démarrage refusé en production : ' + errs.join(' ; ') + '. Voir .env.example.'); process.exit(1); }
  if (cfg.PROD && !cfg.SECURITY_ALERT_WEBHOOK_URL) console.warn('⚠ SECURITY_ALERT_WEBHOOK_URL vide : les alertes de sécurité ne partent que dans la console et security_logs.');
  if (cfg.PROD && !cfg.TRUST_PROXY) console.warn('⚠ TRUST_PROXY=0 : derrière un proxy (Nginx, Fly…), toutes les requêtes auront l’IP du proxy. Indique le nombre de proxys.');
  init().then(() => {
    later(files.purgeOrphans(), 'fichiers');
    server.listen(cfg.PORT, cfg.HOST, () => {
      console.log(`Ménagère Pro HQ : http://localhost:${cfg.PORT}  (base : ${db.kind()} · pièces : ${files.store()})`);
      if (cfg.SECURITY_ALERT_WEBHOOK_URL) console.log('Bouclier actif : alertes de sécurité envoyées au webhook configuré.');
    });
  }).catch((e) => { console.error('Démarrage impossible :', e.message); process.exit(1); });
}
module.exports = server;
