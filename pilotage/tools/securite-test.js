/* Tests des correctifs de l'audit de sécurité : node tools/securite-test.js
   Base PGlite en mémoire, API du HQ dans ce processus ; WhatsApp (Meta), Resend et Google sont simulés :
   aucun message réel n'est envoyé.
   Couvre : C1 (session par appareil, événements liés au numéro), C3 (décisions au seul téléphone concerné),
   H3 (pièces d'identité réservées), H7 (code vérifié par le serveur, jamais local), M3 (journal AML réservé),
   e-mail et Google (session au numéro déclaré, identité KYC refusée sans numéro vérifié). */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const APP_KEY = 'cle-test-' + crypto.randomBytes(8).toString('hex');
Object.assign(process.env, {
  NODE_ENV: 'test', DB_MEMORY: '1', DATABASE_URL: '', POSTGRES_URL: '', DB_SCHEMA: '', BLOB_READ_WRITE_TOKEN: '',
  DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'hq-secu-')), SERVER_SECRET: crypto.randomBytes(32).toString('hex'),
  APP_KEY, CORS_ORIGINS: 'http://localhost:5173', ADMIN_EMAIL: 'test-secu@exemple.test', ADMIN_PASSWORD: 'mdp-test-' + crypto.randomBytes(8).toString('hex'),
  OTP_PROVIDER: 'meta', WHATSAPP_ACCESS_TOKEN: 'jeton-de-test', WHATSAPP_PHONE_NUMBER_ID: '123456789012345', WHATSAPP_OTP_TEMPLATE_NAME: 'menagere_pro_otp',
  RESEND_API_KEY: 're_test', MAIL_FROM: 'Ménagère Pro <codes@exemple.test>', GOOGLE_CLIENT_ID: '',
});

/* faux fournisseurs ; le reste (appels au serveur de test) passe par le vrai fetch */
const realFetch = global.fetch;
const sent = { wa: [], mail: [] };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
global.fetch = async (url, opts) => {
  if (String(url).startsWith('https://graph.facebook.com/')) { const b = JSON.parse(opts.body); sent.wa.push(b); return json({ messages: [{ id: 'wamid.T' + sent.wa.length }] }); }
  if (String(url) === 'https://api.resend.com/emails') { const b = JSON.parse(opts.body); sent.mail.push(b); return json({ id: 'mail-' + sent.mail.length }); }
  return realFetch(url, opts);
};
const lastWa = () => sent.wa[sent.wa.length - 1].template.components[0].parameters[0].text;
const lastMail = () => /(\d{6})/.exec(sent.mail[sent.mail.length - 1].text)[1];

const { handle } = require('../backend/http');
const db = require('../backend/db');

let ok = 0, ko = 0;
const check = (cond, label, extra) => { if (cond) { ok++; console.log('  OK  ' + label); } else { ko++; console.log('  ÉCHEC ' + label + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 300) : '')); } };

(async () => {
  const server = http.createServer((req, res) => handle(req, res)).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, p, { body, token, key = APP_KEY, headers = {} } = {}) => {
    const h = Object.assign({ 'Content-Type': 'application/json' }, key ? { 'X-App-Key': key } : {}, token ? { Authorization: 'Bearer ' + token } : {}, headers);
    const r = await realFetch(BASE + p, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
    let j = null; try { j = await r.json(); } catch (_) {}
    return { status: r.status, body: j || {} };
  };
  const ev = (type, data) => ({ id: 'ev-' + crypto.randomBytes(6).toString('hex'), type, role: 'menagere', at: Date.now(), data });
  console.log('Correctifs de l’audit de sécurité (base en mémoire, fournisseurs simulés)\n');

  /* C1 : sans session, rien n'entre */
  let r = await call('POST', '/api/events', { body: [ev('commande', { id: 'CMD-1', phone: '0712345678', total: '5 000 F' })] });
  check(r.status === 401, 'C1 : événements sans session → 401', r);
  r = await call('POST', '/api/uploads?ref=x&label=Photo&size=3', { body: 'abc', headers: { 'Content-Type': 'image/png' } });
  check(r.status === 401, 'C1 : téléversement sans session → 401', r);

  /* H7 : session délivrée par le serveur après un code reçu sur le numéro */
  r = await call('POST', '/api/otp/send', { body: { phone: '07 12 34 56 78' } });
  check(r.status === 200, 'H7 : code envoyé par WhatsApp (simulé)', r);
  r = await call('POST', '/api/otp/verify', { body: { phone: '07 12 34 56 78', code: lastWa() === '000000' ? '111111' : '000000' } });
  check(r.status === 401 && !r.body.token, 'H7 : code faux → pas de session', r);
  r = await call('POST', '/api/otp/verify', { body: { phone: '07 12 34 56 78', code: lastWa() } });
  const A = r.body.token;
  check(r.status === 200 && typeof A === 'string' && A.length >= 40, 'H7 : code bon → session (jeton)', r);
  const row = await db.get('SELECT * FROM app_sessions');
  check(row && !JSON.stringify(row).includes(A) && row.tel === '0712345678' && row.tel_verifie === 1, 'session stockée hachée, numéro vérifié', row);

  /* C1 : événements liés au numéro de la session */
  r = await call('POST', '/api/events', { token: A, body: [ev('commande', { id: 'CMD-A', phone: '+225 07 12 34 56 78', client: 'Awa', total: '5 000 F' }), ev('commande', { id: 'CMD-X', phone: '0799999999', client: 'Autre', total: '5 000 F' })] });
  check(r.status === 202 && r.body.received === 1 && r.body.rejected.length === 1 && /numéro différent/.test(r.body.rejected[0].error), 'C1 : commande à son numéro acceptée, au numéro d’un autre refusée', r.body);
  r = await call('POST', '/api/events', { token: A, body: [ev('kyc', { profil: 'menage', tel: '0712345678', nom: 'Awa Traoré', pieceType: 'CNI', pieceNum: 'CI0012345', expiration: '2031-01-01', ppe: 'Non' })] });
  check(r.body.received === 1, 'C1 : identité (KYC) pour son propre numéro vérifié acceptée', r.body);
  r = await call('POST', '/api/events', { token: A, body: [ev('kyc', { profil: 'menage', tel: '0799999999', nom: 'Usurpation', pieceType: 'CNI', pieceNum: 'CI999', expiration: '2031-01-01' })] });
  check(r.body.received === 0 && r.body.rejected.length === 1, 'C1 : identité (KYC) au numéro d’un autre refusée', r.body);
  r = await call('POST', '/api/events', { token: 'faux' + crypto.randomBytes(20).toString('hex'), body: [ev('commande', { id: 'CMD-F', phone: '0712345678' })] });
  check(r.status === 401, 'C1 : jeton inventé → 401', r);

  /* e-mail : session au numéro déclaré, non vérifié → pas d'identité KYC */
  r = await call('POST', '/api/otp/send', { body: { email: 'Fatou@Exemple.test' } });
  check(r.status === 200 && r.body.canal === 'email' && sent.mail.length === 1 && sent.mail[0].to[0] === 'fatou@exemple.test', 'e-mail : code envoyé à l’adresse normalisée (simulé)', r);
  r = await call('POST', '/api/otp/verify', { body: { email: 'fatou@exemple.test', code: lastMail(), tel: '0511223344' } });
  const B = r.body.token;
  check(r.status === 200 && B, 'e-mail : code bon → session', r);
  r = await call('POST', '/api/events', { token: B, body: [ev('profil_menage', { tel: '0511223344', nom: 'Bamba', prenom: 'Fatou', otp: true }), ev('kyc', { profil: 'menage', tel: '0511223344', nom: 'Fatou Bamba', pieceType: 'CNI', pieceNum: 'CI777', expiration: '2031-01-01' })] });
  check(r.body.received === 1 && /non vérifié/.test((r.body.rejected[0] || {}).error || ''), 'e-mail : profil accepté, identité KYC refusée sans numéro vérifié', r.body);

  /* C3 : décisions au seul téléphone concerné */
  const op = await db.get("SELECT id FROM operateurs WHERE email = 'test-secu@exemple.test'");
  const rt = require('../backend/realtime');
  // le flux ne renvoie que les décisions arrivées après son ouverture : elles sont créées pendant l'écoute
  setTimeout(async () => {
    await rt.toApp({ action: 'valider', role: 'boutiquier', reason: '' }, '0799999999');
    await rt.toApp({ action: 'kyc', role: 'menage', niveau: 2 }, '0712345678');
    await rt.toApp({ action: 'alerte', role: 'preparateur', reason: 'Message général' }, null);
  }, 800);
  r = await call('POST', '/api/app/ticket', { token: A });
  check(r.status === 200 && r.body.ticket, 'C3 : ticket du flux délivré à la session', r);
  const stream = async (ticket) => new Promise((resolve) => {
    const out = [];
    const q = http.get(`${BASE}/api/stream?client=app&ticket=${encodeURIComponent(ticket)}`, { headers: { 'Last-Event-ID': '0' } }, (res) => {
      res.setEncoding('utf8');
      res.on('data', (c) => out.push(c));
      setTimeout(() => { q.destroy(); resolve({ status: res.statusCode, text: out.join('') }); }, 4200);
    });
    q.on('error', () => resolve({ status: 0, text: out.join('') }));
  });
  const sA = await stream(r.body.ticket);
  const got = sA.text.split('\n').filter((l) => l.startsWith('data:') && l.includes('action')).map((l) => JSON.parse(l.slice(5)).action);
  check(sA.status === 200 && got.includes('kyc') && got.includes('alerte') && !got.includes('valider'), 'C3 : le téléphone reçoit sa décision et le message général, pas la décision d’un autre', got);
  const reuse = await stream(r.body.ticket);
  check(reuse.status === 401, 'C3 : ticket à usage unique (réutilisation → 401)', reuse.status);
  const noKey = await call('GET', '/api/stream?client=app&key=' + APP_KEY, { key: '' });
  check(noKey.status === 401, 'C3 : l’ancienne clé dans l’adresse n’ouvre plus le flux', noKey.status);

  /* déconnexion */
  r = await call('POST', '/api/app/logout', { token: B });
  r = await call('GET', '/api/app/me', { token: B });
  check(r.status === 401, 'déconnexion : la session est fermée côté serveur', r);

  /* H3 et M3 : rôles sans droit sur l'identité */
  const events = require('../backend/events');
  await db.run("INSERT INTO dossiers (id, profil, statut, nom, tel, commune, checks, created_at, updated_at) VALUES ('DOS-T', 'livreur', 'en_attente', 'Kader', '0712345678', 'Cocody', '{}', 1, 1)");
  for (const [id, label] of [['F-' + 'a'.repeat(20), 'Pièce d’identité'], ['F-' + 'b'.repeat(20), 'Vidéo moto'], ['F-' + 'c'.repeat(20), 'Selfie (KYC)']]) {
    await db.run('INSERT INTO fichiers (id, dossier_ref, label, mime, taille, sha256, chemin, created_at, complet) VALUES (?,?,?,?,?,?,?,?,1)', id, 'DOS-T', label, 'image/png', 3, 'x', 'x', 1);
  }
  const roleOp = (role) => ({ id: 'OP-' + role, nom: role, role, espaces: ['*'], zones: ['*'] });
  const pieces = async (role) => ((await events.state(roleOp(role))).dossiers.find((d) => d.id === 'DOS-T') || {}).fichiers || {};
  const sup = await pieces('support'), val = await pieces('validation');
  check(!Object.values(sup).some(Boolean) || (sup['Vidéo moto'] && !sup['Pièce d’identité'] && !sup['Selfie (KYC)']), 'H3 : le support ne reçoit pas les pièces d’identité', sup);
  check(val['Pièce d’identité'] && val['Selfie (KYC)'], 'H3 : la validation (kyc.lire) les reçoit', Object.keys(val));
  const audit = require('../backend/audit');
  await audit.write({ id: op.id, nom: 'Test' }, 'Déclaration de soupçon préparée', { type: 'aml', id: 'AML-1', label: 'R1' }, 'analyse confidentielle', '');
  const login = await call('POST', '/api/auth/login', { key: '', body: { email: 'test-secu@exemple.test', password: process.env.ADMIN_PASSWORD } });
  check(login.status === 200, 'connexion opérateur (superviseure)', login.status);
  // un opérateur « validation » : ne voit pas la ligne de déclaration
  const sec = require('../backend/security');
  await db.run("INSERT INTO operateurs (id, nom, email, role, espaces, zones, actif, password_hash, created_at) VALUES ('OP-VAL', 'Val', 'val@exemple.test', 'validation', '[\"*\"]', '[\"*\"]', 1, ?, 1)", sec.hashPassword('mdp-validation-123'));
  const lv = await call('POST', '/api/auth/login', { key: '', body: { email: 'val@exemple.test', password: 'mdp-validation-123' } });
  const stV = await call('GET', '/api/state', { key: '', headers: { Authorization: 'Bearer ' + lv.body.token } });
  const stS = await call('GET', '/api/state', { key: '', headers: { Authorization: 'Bearer ' + login.body.token } });
  check(!(stV.body.audit || []).some((a) => /soupçon/.test(a.action)), 'M3 : la validation ne voit pas les déclarations de soupçon dans le journal', (stV.body.audit || []).map((a) => a.action));
  check((stS.body.audit || []).some((a) => /soupçon/.test(a.action)), 'M3 : la supervision (aml.lire) les voit');

  server.close();
  console.log(`\n${ok} réussis, ${ko} échoués`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
