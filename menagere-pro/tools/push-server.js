/* Serveur d'envoi Push Web de Ménagère Pro (Node ≥ 18, aucune dépendance).
   node tools/push-server.js            → http://localhost:5190
   node tools/push-server.js --self-test → vérifie le chiffrement (aller-retour)
   Routes :
     GET  /push/vapid              → { publicKey }                 (clé publique VAPID, base64url)
     POST /push/subscribe          ← { role, subscription }         (abonnement du navigateur, par rôle)
     POST /push/send               ← { role | endpoint, title, body, commande, url, tag }
                                     → envoie à tous les abonnés du rôle (ou à un seul abonnement)
     GET  /push/health
   Sécurité : PUSH_ADMIN_KEY (en-tête X-Push-Key) exigé sur /push/send hors localhost.
   Abonnement (audit M7) : session de l'application exigée (Authorization: Bearer <jeton>), vérifiée auprès du HQ
   (PUSH_HQ_URL + /api/app/me, avec PUSH_APP_KEY) ; hors localhost, sans PUSH_HQ_URL l'abonnement est refusé.
   CORS : PUSH_CORS (adresse de l'application), jamais « * » hors développement.
   Normes : VAPID (RFC 8292, JWT ES256) et chiffrement aes128gcm (RFC 8291 / RFC 8188).
   En production : appeler /push/send depuis le back-end quand une commande est attribuée à un rôle
   (ou intégrer ces fonctions au back-end), et stocker les abonnements en base. */
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = +process.env.PUSH_PORT || 5190;
const DIR = path.join(__dirname, '.push');
fs.mkdirSync(DIR, { recursive: true });
const SUBJECT = process.env.VAPID_SUBJECT || 'mailto:support@menagerepro.ci';
const ADMIN = process.env.PUSH_ADMIN_KEY || '';
const b64u = (b) => Buffer.from(b).toString('base64url');

/* ---------- Clés VAPID (créées au premier démarrage, ou VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY) ---------- */
function vapidKeys() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  const f = path.join(DIR, 'vapid.json');
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) {
    const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
    const k = { publicKey: b64u(ecdh.getPublicKey()), privateKey: b64u(ecdh.getPrivateKey()) };
    fs.writeFileSync(f, JSON.stringify(k, null, 2), { mode: 0o600 });
    return k;
  }
}
const VAPID = vapidKeys();
function vapidPrivateKeyObject() {
  const pub = Buffer.from(VAPID.publicKey, 'base64url');
  return crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: VAPID.privateKey, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) } });
}
const VAPID_KEY = vapidPrivateKeyObject();
function vapidHeader(endpoint) {
  const aud = new URL(endpoint).origin;
  const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const body = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT }));
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: VAPID_KEY, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${VAPID.publicKey}`;
}

/* ---------- Chiffrement aes128gcm (RFC 8291) ---------- */
function encrypt(sub, payload) {
  const uaPublic = Buffer.from(sub.keys.p256dh, 'base64url'), auth = Buffer.from(sub.keys.auth, 'base64url');
  const as = crypto.createECDH('prime256v1'); as.generateKeys();
  const asPublic = as.getPublicKey(), secret = as.computeSecret(uaPublic);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', secret, auth, keyInfo, 32));
  const salt = crypto.randomBytes(16);
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const ct = Buffer.concat([c.update(Buffer.concat([Buffer.from(payload), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, ct]);
}
// déchiffrement (côté navigateur) : sert uniquement à l'auto-test
function decrypt(uaECDH, auth, body) {
  const salt = body.subarray(0, 16), idlen = body[20], asPublic = body.subarray(21, 21 + idlen), ct = body.subarray(21 + idlen);
  const uaPublic = uaECDH.getPublicKey(), secret = uaECDH.computeSecret(asPublic);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', secret, auth, Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]), 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(ct.subarray(ct.length - 16));
  const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  return pt.subarray(0, pt.lastIndexOf(2)).toString();
}

/* ---------- Abonnements ---------- */
const SUBS_FILE = path.join(DIR, 'subscriptions.json');
let subs = []; try { subs = JSON.parse(fs.readFileSync(SUBS_FILE, 'utf8')); } catch (_) {}
const persist = () => fs.writeFileSync(SUBS_FILE, JSON.stringify(subs, null, 2));

async function sendOne(sub, data) {
  const body = encrypt(sub, JSON.stringify(data));
  const r = await fetch(sub.endpoint, { method: 'POST', headers: { TTL: '600', Urgency: 'high', Topic: 'commande', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: vapidHeader(sub.endpoint) }, body });
  if (r.status === 404 || r.status === 410) { subs = subs.filter((s) => s.endpoint !== sub.endpoint); persist(); } // abonnement expiré
  return { status: r.status, ok: r.ok };
}

/* ---------- HTTP ---------- */
const readJson = (req) => new Promise((res, rej) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > 64e3) req.destroy(); }); req.on('end', () => { try { res(JSON.parse(b || '{}')); } catch (e) { rej(e); } }); });
const send = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
const isLocal = (req) => /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress);

if (process.argv.includes('--self-test')) {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16);
  const msg = JSON.stringify({ title: 'Nouvelle commande reçue !', body: 'Colis 045', role: 'livreur' });
  const out = decrypt(ua, auth, encrypt({ keys: { p256dh: b64u(ua.getPublicKey()), auth: b64u(auth) } }, msg));
  const [h, p, s] = vapidHeader('https://fcm.googleapis.com/fcm/send/x').slice(8).split(',')[0].split('.');
  const okSig = crypto.verify('sha256', Buffer.from(`${h}.${p}`), { key: crypto.createPublicKey(VAPID_KEY), dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'));
  console.log(out === msg && okSig ? 'auto-test OK : chiffrement aller-retour et signature VAPID valides' : 'auto-test ÉCHEC');
  process.exit(out === msg && okSig ? 0 : 1);
}

/* Session de l'application, vérifiée par le HQ (GET /api/app/me). En local sans PUSH_HQ_URL : acceptée (développement). */
async function sessionOk(req) {
  const auth = String(req.headers.authorization || '');
  if (!process.env.PUSH_HQ_URL) return isLocal(req);
  if (!/^Bearer [\w-]{20,100}$/.test(auth)) return false;
  try {
    const r = await fetch(process.env.PUSH_HQ_URL.replace(/\/$/, '') + '/api/app/me', { headers: { Authorization: auth, 'X-App-Key': process.env.PUSH_APP_KEY || '' }, signal: AbortSignal.timeout(8000) });
    return r.ok;
  } catch (_) { return false; }
}

http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (process.env.PUSH_CORS ? process.env.PUSH_CORS.split(',').includes(origin) : /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Push-Key, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/push/vapid') return send(res, 200, { publicKey: VAPID.publicKey });
    if (url.pathname === '/push/health') return send(res, 200, isLocal(req) ? { ok: true, abonnements: subs.length, parRole: subs.reduce((o, s) => (o[s.role] = (o[s.role] || 0) + 1, o), {}) } : { ok: true });
    if (url.pathname === '/push/subscribe' && req.method === 'POST') {
      if (!(await sessionOk(req))) return send(res, 401, { ok: false, error: 'session requise' });
      const { role, subscription: s } = await readJson(req);
      if (!['grossiste', 'boutique', 'preparateur', 'livreur'].includes(role) || !s || !/^https:\/\//.test(s.endpoint) || !s.keys || !s.keys.p256dh || !s.keys.auth) return send(res, 400, { ok: false, error: 'abonnement invalide' });
      subs = subs.filter((x) => x.endpoint !== s.endpoint); subs.push({ role, endpoint: s.endpoint, keys: s.keys, at: Date.now() }); persist();
      return send(res, 201, { ok: true });
    }
    if (url.pathname === '/push/send' && req.method === 'POST') {
      if (!isLocal(req) && (!ADMIN || req.headers['x-push-key'] !== ADMIN)) return send(res, 401, { ok: false });
      const d = await readJson(req);
      const targets = subs.filter((s) => (d.endpoint ? s.endpoint.startsWith(d.endpoint) : s.role === d.role));
      const data = { title: String(d.title || 'Nouvelle commande reçue !').slice(0, 120), body: String(d.body || '').slice(0, 240), role: d.role, commande: d.commande || '', url: d.url, tag: d.tag || 'mp-commande', at: Date.now() };
      const results = await Promise.all(targets.map((s) => sendOne(s, Object.assign({}, data, { role: s.role })).catch((e) => ({ ok: false, error: e.message }))));
      return send(res, 200, { ok: true, envoyes: results.filter((r) => r.ok).length, cibles: targets.length, results });
    }
    send(res, 404, { ok: false });
  } catch (e) { send(res, 400, { ok: false, error: 'requête invalide' }); }
}).listen(PORT, () => console.log(`Push Ménagère Pro : http://localhost:${PORT} · clé VAPID ${VAPID.publicKey.slice(0, 16)}… · ${subs.length} abonnement(s)`));
