/* Codes de vérification (OTP) envoyés par WhatsApp Cloud API (Meta) : inscription et connexion de l'application.
   - code à 6 chiffres tiré par crypto.randomInt, valable OTP_TTL_MIN minutes, OTP_MAX_TRIES essais, à usage unique ;
   - stocké haché (HMAC-SHA256 avec SERVER_SECRET), le numéro aussi : la base ne garde ni code ni numéro en clair ;
   - un nouvel envoi au même numéro au plus toutes les 30 s, OTP_SENDS_PER_HOUR envois par numéro et par heure ;
   - envoi : POST https://graph.facebook.com/{version}/{PHONE_NUMBER_ID}/messages, modèle de catégorie « Authentication »
     (corps {{1}} = code, bouton « Copier le code » = code), en français (fr) ou en anglais (en).
   Aucun repli : sans configuration WhatsApp, l'envoi répond 503 ; si Meta refuse, 502 et le code est effacé. */
const crypto = require('crypto');
const cfg = require('./config');
const { get, run } = require('./db');
const shield = require('./shield');

const RESEND_MS = 30e3;
const LANGS = { fr: 'fr', en: 'en' };

const W = () => cfg.WHATSAPP;
const configured = () => !!(W().ACCESS_TOKEN && W().PHONE_NUMBER_ID && W().OTP_TEMPLATE_NAME);
/** Variables WhatsApp manquantes (pour le message d'erreur et les journaux). */
const missing = () => [['WHATSAPP_ACCESS_TOKEN', W().ACCESS_TOKEN], ['WHATSAPP_PHONE_NUMBER_ID', W().PHONE_NUMBER_ID], ['WHATSAPP_OTP_TEMPLATE_NAME', W().OTP_TEMPLATE_NAME]].filter(([, v]) => !v).map(([k]) => k);

/** Numéro ivoirien → « 225XXXXXXXXXX » (format attendu par Meta, sans « + »), ou null s'il est invalide.
    Accepte 07 12 34 56 78, +225 07…, 00225 07…, 2250712345678. Préfixes mobiles et fixes : 01, 05, 07, 21, 25, 27. */
function normalize(phone) {
  const d = String(phone == null ? '' : phone).replace(/[\s.\-()]/g, '');
  const m = /^(?:(?:\+|00)?225)?(\d{10})$/.exec(d);
  if (!m || !/^(01|05|07|21|25|27)\d{8}$/.test(m[1])) return null;
  return '225' + m[1];
}
const lang = (l) => (String(l || '').toLowerCase().startsWith('en') ? LANGS.en : LANGS.fr);
const hmac = (s) => crypto.createHmac('sha256', cfg.SERVER_SECRET).update(s).digest('hex');
const keyOf = (tel) => hmac('otp-tel:' + tel);
const hashOf = (key, code) => hmac('otp-code:' + key + ':' + code);
const generate = () => String(crypto.randomInt(0, 1e6)).padStart(6, '0');

/** Message du modèle d'authentification (le code va dans le corps et dans le bouton « Copier le code »). */
function payload(to, code, language) {
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: W().OTP_TEMPLATE_NAME,
      language: { code: language },
      components: [
        { type: 'body', parameters: [{ type: 'text', text: code }] },
        { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] },
      ],
    },
  };
}

/** Envoi par l'API Cloud. Renvoie l'identifiant du message ; lève une erreur lisible si Meta refuse. */
async function sendWhatsApp(to, code, language) {
  const url = `https://graph.facebook.com/${W().API_VERSION}/${encodeURIComponent(W().PHONE_NUMBER_ID)}/messages`;
  let r;
  try {
    r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + W().ACCESS_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(payload(to, code, language)), signal: AbortSignal.timeout(10000) });
  } catch (e) { throw new Error('WhatsApp injoignable : ' + e.message); }
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    const e = j && j.error;
    throw new Error(`WhatsApp a refusé l'envoi (HTTP ${r.status}${e ? `, code ${e.code}${e.error_subcode ? '/' + e.error_subcode : ''} : ${e.message}` : ''})`);
  }
  const id = j && j.messages && j.messages[0] && j.messages[0].id;
  if (!id) throw new Error('WhatsApp : réponse sans identifiant de message');
  return id;
}

/** Envoie un nouveau code. Renvoie { code: statut HTTP, body }. */
async function send(phone, language) {
  const tel = normalize(phone);
  if (!tel) return { code: 422, body: { ok: false, error: 'numéro de téléphone invalide' } };
  if (!configured()) {
    console.error('[otp] envoi WhatsApp non configuré, variables manquantes : ' + missing().join(', '));
    return { code: 503, body: { ok: false, error: 'envoi des codes indisponible (service non configuré)' } };
  }
  const key = keyOf(tel), now = Date.now();
  if (await shield.count('otpsend:' + key, 3600e3, false) >= cfg.OTP_SENDS_PER_HOUR) return { code: 429, body: { ok: false, error: 'trop de codes demandés pour ce numéro, réessaie dans une heure' } };
  const code = generate();
  // un seul code actif par numéro ; remplacé seulement si le précédent a plus de 30 s (insertion atomique)
  const ins = await run(`INSERT INTO otp_codes (cle, code_hash, expire_at, essais, envoye_at) VALUES (?, ?, ?, 0, ?)
      ON CONFLICT (cle) DO UPDATE SET code_hash = excluded.code_hash, expire_at = excluded.expire_at, essais = 0, envoye_at = excluded.envoye_at
      WHERE otp_codes.envoye_at <= ? RETURNING cle`, key, hashOf(key, code), now + cfg.OTP_TTL_MIN * 60e3, now, now - RESEND_MS);
  if (!ins.rows.length) return { code: 429, body: { ok: false, error: 'un code vient d’être envoyé, patiente 30 secondes' } };
  await shield.count('otpsend:' + key, 3600e3);
  try {
    await sendWhatsApp(tel, code, lang(language));
  } catch (e) {
    await run('DELETE FROM otp_codes WHERE cle = ? AND code_hash = ?', key, hashOf(key, code));
    console.error('[otp] ' + e.message);
    return { code: 502, body: { ok: false, error: 'envoi du code par WhatsApp impossible, réessaie' } };
  }
  return { code: 200, body: { ok: true, canal: 'whatsapp', expiresIn: cfg.OTP_TTL_MIN * 60 } };
}

/** Vérifie un code saisi. 200 si bon (le code est alors consommé), 401 si faux (essais restants), 410 si expiré ou épuisé. */
async function verify(phone, code) {
  const tel = normalize(phone);
  if (!tel) return { code: 422, body: { ok: false, error: 'numéro de téléphone invalide' } };
  if (!/^\d{6}$/.test(String(code == null ? '' : code))) return { code: 422, body: { ok: false, error: 'code à 6 chiffres attendu' } };
  const key = keyOf(tel), now = Date.now();
  // l'essai est compté avant la comparaison (atomique) : des requêtes simultanées ne dépassent pas OTP_MAX_TRIES
  const row = (await run('UPDATE otp_codes SET essais = essais + 1 WHERE cle = ? AND expire_at > ? AND essais < ? RETURNING code_hash, essais', key, now, cfg.OTP_MAX_TRIES)).rows[0];
  if (!row) return { code: 410, body: { ok: false, error: 'code expiré ou trop d’essais, demande un nouveau code' } };
  const good = crypto.timingSafeEqual(Buffer.from(row.code_hash, 'hex'), Buffer.from(hashOf(key, String(code)), 'hex'));
  if (good) {
    // usage unique : seule la requête qui supprime la ligne valide le code
    const del = await run('DELETE FROM otp_codes WHERE cle = ? AND code_hash = ? RETURNING cle', key, row.code_hash);
    if (del.rows.length) return { code: 200, body: { ok: true } };
    return { code: 410, body: { ok: false, error: 'code déjà utilisé, demande un nouveau code' } };
  }
  const restants = Math.max(0, cfg.OTP_MAX_TRIES - row.essais);
  if (!restants) await run('DELETE FROM otp_codes WHERE cle = ?', key);
  return { code: 401, body: { ok: false, error: 'code incorrect', restants } };
}

/** Maintenance : codes expirés. */
const purge = (now = Date.now()) => run('DELETE FROM otp_codes WHERE expire_at < ?', now);

module.exports = { send, verify, purge, normalize, configured, payload, generate, lang };
