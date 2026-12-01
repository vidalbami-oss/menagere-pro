/* Sessions de l'application (audit C1, C3, H7).
   La clé d'application (X-App-Key) est publique : elle ne fait qu'identifier le canal. Ce qui protège, c'est la session :
   - délivrée par le HQ seulement après un code vérifié (téléphone ou e-mail) ou une connexion Google vérifiée ;
   - jeton aléatoire de 32 octets, stocké haché (SHA-256), valable APP_SESSION_DAYS jours ;
   - liée à un numéro (tel, 10 chiffres) : vérifié si le code est arrivé sur ce numéro, déclaré sinon (e-mail, Google) ;
   - envoyée par l'app dans l'en-tête Authorization: Bearer <jeton> ;
   - le flux temps réel (EventSource, sans en-tête possible) utilise un ticket signé de 60 s à usage unique.
   Contrôle des événements : chaque numéro présent dans un événement doit être celui de la session ;
   identité (KYC) et dossiers professionnels exigent un numéro vérifié. */
const crypto = require('crypto');
const cfg = require('./config');
const { get, run } = require('./db');

const TTL = () => (+cfg.APP_SESSION_DAYS || 90) * 86400e3;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const hmac = (s) => crypto.createHmac('sha256', cfg.SERVER_SECRET).update(s).digest('hex');
const digits = (t) => { const d = String(t == null ? '' : t).replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };

/** Nouvelle session. tel : numéro (n'importe quel format) ; telVerifie : le code a été reçu sur ce numéro. */
async function issue({ tel, telVerifie, email }) {
  const token = crypto.randomBytes(32).toString('base64url'), now = Date.now();
  await run('INSERT INTO app_sessions (token_hash, tel, tel_verifie, email, created_at, expires_at, vu_at) VALUES (?,?,?,?,?,?,?)',
    sha(token), digits(tel) || null, telVerifie && digits(tel) ? 1 : 0, email ? String(email).toLowerCase().slice(0, 254) : null, now, now + TTL(), now);
  return token;
}

/** Session de la requête (en-tête Authorization: Bearer …), ou null. */
async function fromReq(req) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(String(req.headers.authorization || ''));
  if (!m) return null;
  const s = await get('SELECT * FROM app_sessions WHERE token_hash = ? AND expires_at > ?', sha(m[1]), Date.now());
  if (s && (!s.vu_at || Date.now() - s.vu_at > 3600e3)) await run('UPDATE app_sessions SET vu_at = ? WHERE token_hash = ?', Date.now(), s.token_hash).catch(() => {});
  return s || null;
}
const end = (s) => (s ? run('DELETE FROM app_sessions WHERE token_hash = ?', s.token_hash) : null);

/* ---------- Ticket du flux temps réel (60 s, usage unique) ---------- */
function ticket(s) {
  const payload = `${s.token_hash.slice(0, 24)}.${Date.now() + 60000}.${crypto.randomBytes(8).toString('hex')}`;
  return `${payload}.${hmac('app-ticket:' + payload)}`;
}
async function fromTicket(t) {
  const parts = String(t || '').split('.'); if (parts.length !== 4) return null;
  const [h, exp, nonce, sig] = parts, payload = `${h}.${exp}.${nonce}`;
  const good = sig.length === 64 && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(hmac('app-ticket:' + payload)));
  if (!good || +exp < Date.now()) return null;
  const used = await get('WITH ins AS (INSERT INTO security_hits (cle, at) VALUES (?, ?)) SELECT COUNT(*) AS n FROM security_hits WHERE cle = ?', 'appticket:' + nonce, Date.now(), 'appticket:' + nonce);
  if (used.n > 0) return null;
  return get("SELECT * FROM app_sessions WHERE token_hash LIKE ? AND expires_at > ?", h + '%', Date.now());
}

/* ---------- Contrôle d'un événement de l'application ---------- */
// numéros présents dans chaque type d'événement
const PHONES = {
  inscription: (d) => [d.data && d.data.tel],
  kyc: (d) => [d.tel],
  profil_menage: (d) => [d.tel],
  commande: (d) => [d.phone, d.tel],
  liste_magique: (d) => [d.tel],
};
/** Renvoie null si l'événement est permis pour cette session, sinon le motif du refus. */
function check(s, e) {
  if (!s) return 'session requise : vérifie ton numéro ou ton e-mail';
  const d = (e && e.data) || {};
  const nums = (PHONES[e.type] ? PHONES[e.type](d) : []).filter((x) => x != null && x !== '').map(digits);
  if (nums.some((n) => !n || n !== s.tel)) return 'numéro différent de celui de ta session';
  if (e.type === 'kyc' && !s.tel_verifie) return 'numéro non vérifié : confirme ton numéro par SMS avant la vérification d’identité';
  if (e.type === 'inscription' && d.profil && d.profil !== 'menage' && !s.tel_verifie) return 'numéro non vérifié';
  return null;
}

const purge = (now = Date.now()) => run('DELETE FROM app_sessions WHERE expires_at < ?', now);

module.exports = { issue, fromReq, end, ticket, fromTicket, check, digits, purge };
