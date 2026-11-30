/* Bouclier du HQ : détection d'intrusion et blocage automatique, avant la logique métier.
   - liste noire dynamique (IP ou opérateur), gardée en base (security_bans) et en mémoire : 403 sur toute requête ;
   - points d'alerte : BAN_STRIKES alertes critiques en 10 min → bannissement BAN_MINUTES (scan, injection, signature
     de webhook falsifiée, blocage pour force brute…) ;
   - verrouillage après LOGIN_MAX_FAILS échecs (connexion, clé application, ticket de flux, lien de fichier signé),
     par IP et, pour la connexion, par compte : LOCK_MINUTES ;
   - inspection des chemins, paramètres, en-têtes et corps JSON : injection SQL, XSS, remontée de dossiers, commandes ;
   - accès refusés en série par un opérateur connecté (IDOR / élévation) : sessions révoquées + alerte.
   Tout incident passe par alerts.report() (journal immuable, console [SECURITY_ALERT], webhook). */
const crypto = require('crypto');
const cfg = require('./config');
const { all, run } = require('./db');
const alerts = require('./alerts');

const MIN = 60e3, WINDOW = 10 * MIN;

/* ---------- Liste noire ---------- */
const bans = new Map(all('SELECT cle, jusqua, raison FROM security_bans WHERE jusqua > ?', Date.now()).map((b) => [b.cle, b]));
const allowed = (ip) => cfg.SECURITY_ALLOWLIST.includes(ip);
function banned(key) {
  const b = bans.get(key); if (!b) return null;
  if (b.jusqua <= Date.now()) { bans.delete(key); run('DELETE FROM security_bans WHERE cle = ?', key); return null; }
  return b;
}
function ban(key, raison, minutes, ctx = {}) {
  if (key.startsWith('ip:') && allowed(key.slice(3))) return null;
  const jusqua = Date.now() + minutes * MIN, b = { cle: key, jusqua, raison };
  bans.set(key, b);
  run('INSERT INTO security_bans (cle, raison, jusqua, created_at) VALUES (?,?,?,?) ON CONFLICT(cle) DO UPDATE SET raison = excluded.raison, jusqua = excluded.jusqua, created_at = excluded.created_at, par = \'automatique\'', key, raison, jusqua, Date.now());
  alerts.report({ severite: 'critique', type: 'bannissement', ip: ctx.ip, userId: ctx.userId, route: ctx.route, payload: raison, action: `${key} banni ${minutes} min (403 sur toutes les requêtes)` });
  return b;
}
function unban(key) { bans.delete(key); run('DELETE FROM security_bans WHERE cle = ?', key); }
const listBans = () => all('SELECT * FROM security_bans WHERE jusqua > ? ORDER BY created_at DESC', Date.now());

/* ---------- Compteurs à fenêtre glissante ---------- */
const hits = new Map(); // clé → [horodatages]
function count(key, windowMs, add = true) {
  const now = Date.now(), a = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (add) a.push(now);
  if (a.length) hits.set(key, a); else hits.delete(key);
  return a.length;
}
const clear = (key) => hits.delete(key);
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (!a.some((t) => now - t < 3600e3)) hits.delete(k); }, 5 * MIN).unref();

/** Incident critique : journalisé, alerté, et compté pour le bannissement automatique. */
function strike(ctx, type, payload, action) {
  alerts.report({ severite: 'critique', type, ip: ctx.ip, userId: ctx.userId, route: ctx.route, payload, action: action || 'requête bloquée' });
  if (!ctx.ip || allowed(ctx.ip)) return false;
  if (count('strike:' + ctx.ip, WINDOW) >= cfg.BAN_STRIKES) { clear('strike:' + ctx.ip); ban('ip:' + ctx.ip, `${cfg.BAN_STRIKES} alertes critiques en 10 min (dernière : ${type})`, cfg.BAN_MINUTES, ctx); return true; }
  return false;
}

/* ---------- Verrouillage après échecs répétés ---------- */
const lockWindow = () => cfg.LOCK_MINUTES * MIN;
const locked = (key) => count('fail:' + key, lockWindow(), false) >= cfg.LOGIN_MAX_FAILS;
/** Échec d'authentification ; renvoie true si la clé vient d'être verrouillée. */
function fail(key, ctx, type) {
  const n = count('fail:' + key, lockWindow());
  if (n === cfg.LOGIN_MAX_FAILS) { strike(ctx, type, `${n} échecs en ${cfg.LOCK_MINUTES} min (${key.split(':')[0]})`, `${key.startsWith('acct:') ? 'compte' : 'IP'} verrouillé ${cfg.LOCK_MINUTES} min`); return true; }
  if (n < cfg.LOGIN_MAX_FAILS) alerts.report({ severite: n >= cfg.LOGIN_MAX_FAILS - 2 ? 'avertissement' : 'info', type, ip: ctx.ip, userId: ctx.userId, route: ctx.route, action: `échec ${n}/${cfg.LOGIN_MAX_FAILS}` });
  return n >= cfg.LOGIN_MAX_FAILS;
}
const succeed = (key) => clear('fail:' + key);
// le compte est désigné par une empreinte de l'e-mail : le journal ne garde pas d'e-mails inventés par un attaquant
const acct = (email) => 'acct:' + crypto.createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex').slice(0, 16);

/* ---------- Limitation de débit ---------- */
function limited(key, max, perMs, ctx) {
  const n = count('rate:' + key, perMs);
  if (n <= max) return false;
  if (n === max + 1) alerts.report({ severite: 'avertissement', type: 'limite_de_debit', ip: ctx.ip, userId: ctx.userId, route: ctx.route, action: `plus de ${max} requêtes en ${Math.round(perMs / 1000)} s : 429` });
  // un client qui continue à marteler bien au-delà de la limite est traité comme une attaque
  if (n === max * 3) strike(ctx, 'inondation', `${n} requêtes en ${Math.round(perMs / 1000)} s`, '429 maintenu');
  return true;
}

/* ---------- Détection de requêtes suspectes ---------- */
const SCAN = /(^|\/)(\.env|\.git|\.svn|\.htaccess|\.ds_store|wp-admin|wp-login|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|adminer|cgi-bin|vendor\/phpunit|actuator|server-status|config\.(php|json|ya?ml)|web\.config|id_rsa|backup|dump\.sql|.*\.(php|asp|aspx|jsp|bak|sql|sqlite)$)/i;
const RULES = [
  ['injection_sql', /\bunion\b[\s\S]{0,40}\bselect\b|\b(or|and)\b\s*['"]?\s*\d+\s*['"]?\s*=\s*['"]?\s*\d+|['"]\s*(or|and)\s+['"]?\w*['"]?\s*=\s*['"]?\w*|;\s*(drop|truncate|alter|delete|insert|update)\s+\w+|\b(sleep|benchmark|pg_sleep)\s*\(|\bwaitfor\s+delay\b|information_schema|sqlite_master|\/\*!\d*|'\s*--|\bxp_cmdshell\b/i],
  ['xss', /<\s*(script|iframe|object|embed|svg|img|body|meta|link|style)\b[^>]*?(>|\bon\w+\s*=|src\s*=)|javascript\s*:|vbscript\s*:|\bon(error|load|mouseover|focus|click)\s*=|data\s*:\s*text\/html|<\s*script/i],
  ['remontee_de_dossier', /(\.\.[\/\\])|(%2e%2e(%2f|%5c|\/|\\))|(\.\.%2f)|(%252e%252e)|\/etc\/passwd|c:\\windows|\0/i],
  ['injection_commande', /(;|\|\|?|&&|`|\$\()\s*(cat|ls|id|whoami|uname|wget|curl|nc|bash|sh|powershell|cmd|rm|chmod|python|perl|nslookup|ping)\b|\$\{jndi:/i],
];
function detect(text) {
  const s = String(text || ''); if (!s) return null;
  let d = s; try { d = decodeURIComponent(s.replace(/\+/g, ' ')); } catch (_) { /* garde la forme brute */ }
  for (const [type, re] of RULES) if (re.test(s) || re.test(d)) return type;
  return null;
}
/* Corps JSON : chaque valeur texte est inspectée (pas les noms de champs des mots de passe, jamais journalisés). */
function detectJson(obj, depth = 0) {
  if (obj == null || depth > 8) return null;
  if (typeof obj === 'string') return detect(obj) ? { type: detect(obj), value: obj } : null;
  if (typeof obj !== 'object') return null;
  for (const [k, v] of Object.entries(obj)) {
    if (/pass|pwd/i.test(k)) continue;
    const r = detectJson(v, depth + 1) || (detect(k) ? { type: detect(k), value: k } : null);
    if (r) return r;
  }
  return null;
}

/** Contrôle de périmètre, appelé en tout premier sur chaque requête. Renvoie null (passer) ou { code, error }. */
function gate(req, url, ctx) {
  if (allowed(ctx.ip)) return null;
  const b = banned('ip:' + ctx.ip);
  if (b) { if (count('banhit:' + ctx.ip, MIN) === 1) alerts.report({ severite: 'info', type: 'requete_bannie', ip: ctx.ip, route: ctx.route, action: '403 (IP sur liste noire)' }); return { code: 403, error: 'accès refusé' }; }
  const p = url.pathname, raw = String(req.url || '');
  if (SCAN.test(p) || SCAN.test(raw.split('?')[0])) { strike(ctx, 'scan', p, '404 + point d’alerte'); return { code: 404, error: 'introuvable' }; }
  const t = detect(raw) || detect(req.headers['user-agent']) || detect(req.headers.referer);
  if (t) { strike(ctx, t, raw + ' · UA ' + (req.headers['user-agent'] || ''), '400 (requête suspecte bloquée)'); return { code: 400, error: 'requête refusée' }; }
  if (p.startsWith('/api/') && limited('api:' + ctx.ip, cfg.API_RATE_PER_MIN, MIN, ctx)) return { code: 429, error: 'trop de requêtes' };
  return null;
}

/* Accès refusés en série par un opérateur connecté : 5 en 10 min → sessions révoquées, opérateur bloqué. */
function forbidden(op, ctx) {
  const n = count('403:' + op.id, WINDOW);
  if (n === 5) return true;
  if (n < 5) alerts.report({ severite: n >= 3 ? 'avertissement' : 'info', type: 'acces_refuse', ip: ctx.ip, userId: op.id, route: ctx.route, action: `403 (${n}/5)` });
  return false;
}

module.exports = { gate, strike, fail, succeed, locked, acct, limited, detect, detectJson, ban, banned, unban, listBans, forbidden, clear };
