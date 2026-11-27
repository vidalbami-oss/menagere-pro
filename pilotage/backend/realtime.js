/* Diffusion en temps réel : Server-Sent Events et WebSocket (RFC 6455 minimal, sans dépendance).
   Deux groupes :
     hq  : opérateurs connectés ; chaque message passe par un filtre de périmètre (op) ;
     app : appareils de l'application (décisions qui les concernent).
   Messages : { type: 'app-event' | 'decision' | 'audit' | 'presence' | 'hello', data, seq? }.
   Reprise : SSE envoie « id: <seq> » ; le navigateur renvoie Last-Event-ID à la reconnexion
   (ou ?after=<seq>) et les événements manqués sont rejoués avant le direct. */
const crypto = require('crypto');

const clients = new Set(); // { group, op, send(type, data, seq), close() }

function presence() { return { app: [...clients].filter((c) => c.group === 'app').length, hq: [...clients].filter((c) => c.group === 'hq').length }; }
function broadcast(group, type, data, { seq, filter } = {}) {
  for (const c of clients) {
    if (c.group !== group) continue;
    if (filter && !filter(c)) continue;
    try { c.send(type, data, seq); } catch (_) { c.close(); }
  }
}
const announce = () => broadcast('hq', 'presence', presence());

/* ---------- SSE ---------- */
function sse(req, res, { group, op, replay = [] }) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 3000\n\n');
  const c = {
    group, op,
    send(type, data, seq) { res.write(`${seq ? `id: ${seq}\n` : ''}event: ${type}\ndata: ${JSON.stringify(data)}\n\n`); },
    close() { clients.delete(c); clearInterval(ping); try { res.end(); } catch (_) {} },
  };
  const ping = setInterval(() => res.write(': ping\n\n'), 20000);
  replay.forEach((ev) => c.send('app-event', ev, ev.seq));
  c.send('hello', { at: Date.now(), presence: presence() });
  clients.add(c);
  req.on('close', () => { c.close(); announce(); });
  announce();
  return c;
}

/* ---------- WebSocket ---------- */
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
  const ping = setInterval(() => { if (!alive) return c.close(); alive = false; if (!socket.destroyed) socket.write(Buffer.from([0x89, 0])); }, 25000);
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const op = buf[0] & 0x0f, masked = buf[1] & 0x80; let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (len > 1e6) return c.close();
      const mask = masked ? buf.slice(off, off + 4) : null; off += masked ? 4 : 0;
      if (buf.length < off + len) return;
      const payload = buf.slice(off, off + len); buf = buf.slice(off + len);
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      if (op === 0x8) return c.close();                                  // fermeture
      if (op === 0x9) { socket.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); continue; } // ping → pong
      if (op === 0xa) { alive = true; continue; }                         // pong
      if (op === 0x1 && onMessage) { try { onMessage(JSON.parse(payload.toString('utf8')), c); } catch (_) {} }
    }
  });
  socket.on('close', () => { c.close(); announce(); });
  socket.on('error', () => c.close());
  replay.forEach((ev) => c.send('app-event', ev, ev.seq));
  c.send('hello', { at: Date.now(), presence: presence() });
  clients.add(c);
  announce();
  return c;
}

module.exports = { sse, ws, broadcast, presence, clients };
