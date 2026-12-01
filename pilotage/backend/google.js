/* Connexion avec Google (Google Identity Services) pour l'application.
   L'application reçoit de Google un jeton d'identité (JWT signé RS256) et l'envoie à POST /api/auth/google.
   Ici, sans dépendance :
     - clés publiques de Google (https://www.googleapis.com/oauth2/v3/certs), gardées selon leur Cache-Control ;
     - signature RS256 vérifiée avec la clé « kid » du jeton ;
     - émetteur accounts.google.com, audience = GOOGLE_CLIENT_ID, jeton non expiré (marge 60 s), e-mail vérifié par Google.
   Renvoie seulement ce dont l'inscription a besoin : e-mail, prénom, nom, photo. Rien n'est stocké. */
const crypto = require('crypto');
const cfg = require('./config');

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];
let keys = null, keysUntil = 0;

async function googleKeys(force) {
  if (!force && keys && keysUntil > Date.now()) return keys;
  const r = await fetch(CERTS, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('clés Google indisponibles (HTTP ' + r.status + ')');
  const j = await r.json();
  const age = +((/max-age=(\d+)/.exec(r.headers.get('cache-control') || '') || [])[1] || 3600);
  keys = Object.fromEntries((j.keys || []).map((k) => [k.kid, crypto.createPublicKey({ key: k, format: 'jwk' })]));
  keysUntil = Date.now() + Math.min(age, 86400) * 1000;
  return keys;
}
const b64 = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');

/** Vérifie le jeton. Renvoie { code, body } comme otp.js. */
async function verify(credential) {
  if (!cfg.GOOGLE_CLIENT_ID) return { code: 503, body: { ok: false, error: 'connexion Google non configurée' } };
  const parts = String(credential || '').split('.');
  if (parts.length !== 3) return { code: 422, body: { ok: false, error: 'jeton Google invalide' } };
  let head, claims;
  try { head = JSON.parse(b64(parts[0])); claims = JSON.parse(b64(parts[1])); } catch (_) { return { code: 422, body: { ok: false, error: 'jeton Google illisible' } }; }
  if (head.alg !== 'RS256' || !head.kid) return { code: 401, body: { ok: false, error: 'jeton Google refusé' } };
  let ks;
  try { ks = await googleKeys(false); if (!ks[head.kid]) ks = await googleKeys(true); }
  catch (e) { console.error('[google] ' + e.message); return { code: 502, body: { ok: false, error: 'Google injoignable, réessaie' } }; }
  const key = ks[head.kid];
  const good = key && crypto.verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), key, b64(parts[2]));
  const now = Date.now() / 1000;
  if (!good || !ISSUERS.includes(claims.iss) || claims.aud !== cfg.GOOGLE_CLIENT_ID || !(claims.exp > now - 60) || (claims.iat && claims.iat > now + 300)) {
    return { code: 401, body: { ok: false, error: 'jeton Google refusé' } };
  }
  if (!claims.email || claims.email_verified !== true) return { code: 401, body: { ok: false, error: 'adresse e-mail Google non vérifiée' } };
  return { code: 200, body: { ok: true, email: String(claims.email).toLowerCase(), prenom: claims.given_name || '', nom: claims.family_name || '', photo: claims.picture || '' } };
}

module.exports = { verify };
