/* Sécurité : mots de passe des opérateurs (scrypt), jetons de session, tickets de flux, RBAC, signatures HMAC. */
const crypto = require('crypto');
const cfg = require('./config');
const { get, run, all, json } = require('./db');

/* ---------- Mots de passe ---------- */
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
// empreinte factice : un e-mail inconnu coûte le même calcul scrypt qu'un vrai compte (le temps de réponse ne révèle rien)
let DUMMY_HASH = null; // calculée une fois au chargement du module (ci-dessous)
function checkPassword(pw, stored) {
  if (!stored) { checkPassword(pw, DUMMY_HASH); return false; }
  const [alg, s, k] = String(stored || '').split('$');
  if (alg !== 'scrypt') return false;
  const key = crypto.scryptSync(String(pw), Buffer.from(s, 'base64'), 64, { N: 16384, r: 8, p: 1 });
  const ref = Buffer.from(k, 'base64');
  return ref.length === key.length && crypto.timingSafeEqual(ref, key);
}

DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString('hex'));

/* ---------- Sessions (jeton porteur) ---------- */
const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
async function createSession(op, req) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now(), exp = now + cfg.TOKEN_TTL_H * 3600e3;
  await run('INSERT INTO sessions (token_hash, operateur_id, created_at, expires_at, ip, ua) VALUES (?,?,?,?,?,?)', sha(token), op.id, now, exp, ip(req), String(req.headers['user-agent'] || '').slice(0, 160));
  return { token, expiresAt: exp };
}
async function sessionFrom(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return null;
  const s = await get('SELECT s.*, o.* FROM sessions s JOIN operateurs o ON o.id = s.operateur_id WHERE s.token_hash = ?', sha(token));
  if (!s || s.expires_at < Date.now() || !s.actif) return null;
  // empreinte changée d'un coup (autre adresse IP ET autre navigateur) : jeton probablement volé, session révoquée
  const ua = String(req.headers['user-agent'] || '').slice(0, 160);
  if (s.ip && s.ua && s.ip !== ip(req) && s.ua !== ua) {
    await run('DELETE FROM sessions WHERE token_hash = ?', sha(token));
    req.mpRevoked = { operateur: s.operateur_id, ip: s.ip, ua: s.ua };
    return null;
  }
  return publicOp(s);
}
const revokeAll = (opId) => run('DELETE FROM sessions WHERE operateur_id = ?', opId);
async function endSession(req) { const h = req.headers.authorization || ''; if (h.startsWith('Bearer ')) await run('DELETE FROM sessions WHERE token_hash = ?', sha(h.slice(7))); }
const purgeSessions = () => run('DELETE FROM sessions WHERE expires_at < ?', Date.now()); // maintenance (backend/maintenance.js)

/* Ticket de flux : EventSource / WebSocket ne peuvent pas envoyer d'en-tête Authorization.
   L'opérateur obtient un ticket signé valable 60 s, utilisé une fois dans l'URL du flux.
   Usage unique vérifié en base (security_hits) : valable quelle que soit l'instance qui reçoit le flux. */
function streamTicket(op) {
  const payload = `${op.id}.${Date.now() + 60000}.${crypto.randomBytes(8).toString('hex')}`;
  return `${payload}.${hmac(cfg.SERVER_SECRET, payload)}`;
}
async function checkTicket(t) {
  const parts = String(t || '').split('.'); if (parts.length !== 4) return null;
  const [id, exp, nonce, sig] = parts, payload = `${id}.${exp}.${nonce}`;
  if (!safeEq(sig, hmac(cfg.SERVER_SECRET, payload)) || +exp < Date.now()) return null;
  const used = await get('WITH ins AS (INSERT INTO security_hits (cle, at) VALUES (?, ?)) SELECT COUNT(*) AS n FROM security_hits WHERE cle = ?', 'ticket:' + nonce, Date.now(), 'ticket:' + nonce);
  if (used.n > 0) return null;
  const op = await get('SELECT * FROM operateurs WHERE id = ? AND actif = 1', id);
  return op ? publicOp(op) : null;
}

/* ---------- RBAC ----------
   Permission = « action » ou « action:profil ». Rôle → liste de permissions.
   Périmètre = espaces (profils) × zones (communes), appliqué en plus des permissions. */
const ROLES = {
  superviseur: ['*'],
  validation: ['etat.lire', 'dossier.decider', 'rccm.verifier', 'article.controler', 'audit.lire', 'chat.lire', 'kyc.lire', 'kyc.verifier'],
  // conformité : identités (KYC), alertes anti-blanchiment, déclarations de soupçon, suspension de compte
  conformite: ['etat.lire', 'kyc.lire', 'kyc.verifier', 'aml.lire', 'aml.traiter', 'aml.declarer', 'audit.lire'],
  support: ['etat.lire', 'chat.lire', 'chat.intervenir', 'rupture.relancer', 'audit.lire'],
  logistique: ['etat.lire', 'dossier.decider:livreur', 'dossier.decider:preparateur', 'rupture.relancer', 'chat.lire'],
  lecture: ['etat.lire'],
};
const ROLE_LABEL = { superviseur: 'Superviseure', validation: 'Validation des dossiers', support: 'Support et chat', logistique: 'Logistique et livraisons', conformite: 'Conformité (KYC · AML)', lecture: 'Lecture seule' };
function can(op, perm, profil) {
  if (!op) return false;
  const P = ROLES[op.role] || [];
  return P.includes('*') || P.includes(perm) || (profil && P.includes(`${perm}:${profil}`));
}
function inScope(op, profil, commune) {
  const E = op.espaces, Z = op.zones;
  const okE = E.includes('*') || !profil || E.includes(profil);
  const okZ = Z.includes('*') || !commune || Z.includes(commune);
  return okE && okZ;
}
function publicOp(o) {
  return { id: o.id || o.operateur_id, nom: o.nom, email: o.email, role: o.role, roleLabel: ROLE_LABEL[o.role], espaces: json(o.espaces, ['*']), zones: json(o.zones, ['*']), actif: !!o.actif, permissions: ROLES[o.role] || [] };
}

/* ---------- HMAC ---------- */
const hmac = (secret, body) => crypto.createHmac('sha256', secret).update(body).digest('hex');
const safeEq = (a, b) => { const A = Buffer.from(String(a)), B = Buffer.from(String(b)); return A.length === B.length && crypto.timingSafeEqual(A, B); };
/* En-tête « X-MP-Signature: t=<horodatage>,v1=<hmac(secret, t + '.' + corps)> » ; tolérance 5 min (rejeu) */
function signBody(secret, body, t = Date.now()) { return `t=${t},v1=${hmac(secret, `${t}.${body}`)}`; }
function verifyBody(secret, body, header) {
  const m = /t=(\d+),v1=([a-f0-9]+)/.exec(String(header || '')); if (!m) return false;
  if (Math.abs(Date.now() - +m[1]) > 5 * 60e3) return false;
  return safeEq(m[2], hmac(secret, `${m[1]}.${body}`));
}
// liens de fichiers signés (images et vidéos affichées dans HQ sans en-tête Authorization)
function signedFileUrl(id, ttlMs = 6 * 3600e3) { const exp = Date.now() + ttlMs; return `${cfg.PUBLIC_URL || ''}/api/files/${id}?exp=${exp}&sig=${hmac(cfg.SERVER_SECRET, `${id}.${exp}`)}`; }
function checkFileSig(id, exp, sig) { return +exp > Date.now() && safeEq(sig, hmac(cfg.SERVER_SECRET, `${id}.${exp}`)); }

/* Adresse IP du client. X-Forwarded-For est ignoré sauf derrière TRUST_PROXY proxys de confiance : on lit alors
   l'adresse ajoutée par le proxy le plus proche (en partant de la droite), jamais celle choisie par le client.
   Sur Vercel, le réseau de Vercel remplace X-Forwarded-For / X-Real-IP par l'adresse réelle du client. */
const norm = (a) => String(a || '').trim().replace(/^::ffff:/, '');
function ip(req) {
  if (cfg.VERCEL) return norm(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0]) || norm(req.socket && req.socket.remoteAddress);
  const remote = norm(req.socket && req.socket.remoteAddress);
  if (!cfg.TRUST_PROXY) return remote;
  const chain = String(req.headers['x-forwarded-for'] || '').split(',').map(norm).filter(Boolean).concat(remote);
  return chain[Math.max(0, chain.length - 1 - cfg.TRUST_PROXY)] || remote;
}

/* ---------- Premier démarrage : opérateurs ----------
   Base vide :
   - développement : superviseur (ADMIN_PASSWORD ou mot de passe généré, affiché une fois) + comptes de démonstration ;
   - production : superviseur seulement si ADMIN_PASSWORD (12 caractères minimum) est défini ; aucun mot de passe
     n'est jamais généré ni écrit dans les journaux. Sinon : node backend/admin.js super <email> (saisie masquée). */
async function bootstrapOperators() {
  if ((await get('SELECT COUNT(*) AS n FROM operateurs')).n) return null;
  if (cfg.PROD && cfg.ADMIN_PASSWORD.length < 12) return null;
  const now = Date.now();
  const pw = cfg.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
  // ON CONFLICT : deux instances qui démarrent en même temps ne créent qu'un compte
  await run('INSERT INTO operateurs (id, nom, email, role, espaces, zones, actif, password_hash, created_at) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', 'OP-1', 'Sarah N’Guessan', cfg.ADMIN_EMAIL, 'superviseur', '["*"]', '["*"]', 1, hashPassword(pw), now);
  const created = [{ email: cfg.ADMIN_EMAIL, role: 'superviseur', password: cfg.ADMIN_PASSWORD ? '(ADMIN_PASSWORD)' : pw }];
  if (cfg.DEMO_OPERATORS) {
    for (const [id, nom, email, role, e, z] of [['OP-2', 'Didier Kouamé', 'didier@menagerepro.ci', 'validation', '["*"]', '["Cocody","Plateau","Marcory"]'],
     ['OP-3', 'Grâce Konan', 'grace@menagerepro.ci', 'support', '["menage","preparateur"]', '["*"]'],
     ['OP-4', 'Hamed Touré', 'hamed@menagerepro.ci', 'logistique', '["livreur","preparateur"]', '["*"]'],
     ['OP-5', 'Invité', 'lecture@menagerepro.ci', 'lecture', '["*"]', '["*"]']]) {
      const p = crypto.randomBytes(9).toString('base64url');
      await run('INSERT INTO operateurs (id, nom, email, role, espaces, zones, actif, password_hash, created_at) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', id, nom, email, role, e, z, 1, hashPassword(p), now);
      created.push({ email, role, password: p });
    }
  }
  return created;
}

module.exports = { hashPassword, checkPassword, createSession, sessionFrom, endSession, revokeAll, streamTicket, checkTicket, ROLES, ROLE_LABEL, can, inScope, publicOp, hmac, safeEq, signBody, verifyBody, signedFileUrl, checkFileSig, ip, bootstrapOperators, purgeSessions };
