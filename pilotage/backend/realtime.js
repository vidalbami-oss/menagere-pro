/* Temps réel.
   Sur Vercel, chaque requête peut tomber sur une instance différente : rien de ce qui doit être partagé n'est en mémoire.
   - Interface HQ : sondage REST GET /api/events?after=<seq>&audit=<seq>&aml=<ms> (PILOTAGE_CONFIG.transport = 'poll'),
     lu en base : événements de l'app, lignes d'audit (décisions des autres opérateurs), alertes AML, présence.
   - Application : flux SSE /api/stream?client=app, lu en base (table app_decisions) toutes les 3 s ; la connexion
     se ferme d'elle-même avant la durée maximale d'une fonction, et EventSource se reconnecte avec Last-Event-ID.
   - Présence : table presence (« hq:<opérateur> » à chaque requête d'un opérateur, « app:<appareil> » sur le flux).
   Serveur Node local (server.js) : SSE et WebSocket des opérateurs restent disponibles (diffusion en mémoire, une
   seule instance) ; les messages { type: 'app-event' | 'decision' | 'audit' | 'aml' | 'presence' | 'hello', data, seq? }. */
const crypto = require('crypto');
const cfg = require('./config');
const { all, get, run } = require('./db');
const { later } = require('./bg');

const HQ_TTL = 45e3, APP_TTL = 120e3;

/* ---------- Présence (en base) ---------- */
const touch = (cle, groupe) => run('INSERT INTO presence (cle, groupe, vu_at) VALUES (?,?,?) ON CONFLICT (cle) DO UPDATE SET vu_at = excluded.vu_at', cle, groupe, Date.now());
const leave = (cle) => run('DELETE FROM presence WHERE cle = ?', cle);
async function presence() {
  const now = Date.now();
  const r = await get("SELECT COUNT(*) FILTER (WHERE groupe = 'app' AND vu_at > ?) AS app, COUNT(*) FILTER (WHERE groupe = 'hq' AND vu_at > ?) AS hq FROM presence", now - APP_TTL, now - HQ_TTL);
  return { app: r.app, hq: r.hq };
}
const purgePresence = (now = Date.now()) => run('DELETE FROM presence WHERE vu_at < ?', now - 24 * 3600e3);
const device = (ip, ua) => 'app:' + crypto.createHash('sha256').update(`${ip}|${ua || ''}`).digest('hex').slice(0, 16);

/* ---------- Décisions vers l'application (en base, lues par chaque flux) ---------- */
// dest : numéro (10 chiffres) de la personne concernée ; null = message sans donnée personnelle (audit C3)
const toApp = (msg, dest = null) => run('INSERT INTO app_decisions (at, payload, dest) VALUES (?, ?, ?)', Date.now(), JSON.stringify(msg), dest ? String(dest).replace(/\D/g, '').slice(-10) : null);
const purgeAppDecisions = (now = Date.now()) => run('DELETE FROM app_decisions WHERE at < ?', now - 7 * 86400e3);

/* Flux SSE de l'application. maxMs : durée avant fermeture volontaire (Vercel : sous la durée maximale de la fonction). */
async function appStream(req, res, { ip, tel, maxMs = cfg.VERCEL ? 50e3 : 0, everyMs = 3000 }) {
  const key = device(ip, req.headers['user-agent']);
  let after = +(req.headers['last-event-id'] || 0);
  if (!after) after = (await get('SELECT COALESCE(MAX(seq), 0) AS m FROM app_decisions')).m;
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write(`retry: 3000\n\nevent: hello\ndata: ${JSON.stringify({ at: Date.now() })}\n\n`);
  let open = true; const t0 = Date.now();
  req.on('close', () => { open = false; });
  await touch(key, 'app').catch(() => {});
  while (open && (!maxMs || Date.now() - t0 < maxMs)) {
    await new Promise((r) => setTimeout(r, everyMs));
    if (!open) break;
    try {
      // seulement les décisions de cet appareil (son numéro) et les messages sans donnée personnelle
      for (const d of await all('SELECT seq, payload FROM app_decisions WHERE seq > ? AND (dest IS NULL OR dest = ?) ORDER BY seq LIMIT 100', after, tel || '-')) { after = d.seq; res.write(`id: ${d.seq}\nevent: decision\ndata: ${d.payload}\n\n`); }
      res.write(': ping\n\n');
      await touch(key, 'app');
    } catch (e) { console.error('[flux app]', e.message); break; }
  }
  try { res.end(); } catch (_) {}
}

/* ---------- Serveur local : SSE et WebSocket des opérateurs (diffusion en mémoire) ---------- */
const clients = new Set(); // { group, op, send(type, data, seq), close() }
function broadcast(group, type, data, { seq, filter } = {}) {
  for (const c of clients) {
    if (c.group !== group) continue;
    if (filter && !filter(c)) continue;
    try { c.send(type, data, seq); } catch (_) { c.close(); }
  }
}
const announce = () => { if (clients.size) later(presence().then((p) => broadcast('hq', 'presence', p)), 'présence'); };

function sse(req, res, { group, op, replay = [] }) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 3000\n\n');
  const c = {
    group, op,
    send(type, data, seq) { res.write(`${seq ? `id: ${seq}\n` : ''}event: ${type}\ndata: ${JSON.stringify(data)}\n\n`); },
    close() { clients.delete(c); clearInterval(ping); try { res.end(); } catch (_) {} },
  };
  const ping = setInterval(() => { res.write(': ping\n\n'); if (op) later(touch('hq:' + op.id, 'hq'), 'présence'); }, 20000);
  replay.forEach((ev) => c.send('app-event', ev, ev.seq));
  c.send('hello', { at: Date.now() });
  clients.add(c);
  req.on('close', () => { c.close(); announce(); });
  announce();
  return c;
}

function frame(text) {
  const p = Buffer.from(text), n = p.length;
  const head = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x81, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; })()]);
  return Buffer.concat([head, p]);
}
function ws(req, socket, { group, op, replay = [], onMessage }) {
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') { socket.destroy(); return null; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  let buf = Buffer.alloc(0), alive = true;
  const c = {
    group, op,
    send(type, data, seq) { if (!socket.destroyed) socket.write(frame(JSON.stringify({ type, data, seq }))); },
    close() { clients.delete(c); clearInterval(ping); if (!socket.destroyed) { try { socket.write(Buffer.from([0x88, 0])); } catch (_) {} socket.end(); } },
  };
  const ping = setInterval(() => { if (!alive) return c.close(); alive = false; if (!socket.destroyed) socket.write(Buffer.from([0x89, 0])); if (op) later(touch('hq:' + op.id, 'hq'), 'présence'); }, 25000);
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const opc = buf[0] & 0x0f, masked = buf[1] & 0x80; let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (len > 1e6) return c.close();
      const mask = masked ? buf.slice(off, off + 4) : null; off += masked ? 4 : 0;
      if (buf.length < off + len) return;
      const payload = buf.slice(off, off + len); buf = buf.slice(off + len);
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      if (opc === 0x8) return c.close();                                  // fermeture
      if (opc === 0x9) { socket.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); continue; } // ping → pong
      if (opc === 0xa) { alive = true; continue; }                         // pong
      if (opc === 0x1 && onMessage) { try { onMessage(JSON.parse(payload.toString('utf8')), c); } catch (_) {} }
    }
  });
  socket.on('close', () => { c.close(); announce(); });
  socket.on('error', () => c.close());
  replay.forEach((ev) => c.send('app-event', ev, ev.seq));
  c.send('hello', { at: Date.now() });
  clients.add(c);
  announce();
  return c;
}

module.exports = { sse, ws, broadcast, presence, touch, leave, toApp, appStream, device, purgePresence, purgeAppDecisions, clients };
