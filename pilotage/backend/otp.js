/* Codes de vérification (OTP) : inscription et connexion de l'application.
   Fournisseur au choix (OTP_PROVIDER) : « orange » (SMS, API SMS Orange), « twilio » (WhatsApp par Twilio)
   ou « meta » (WhatsApp Cloud API).
   - code à 6 chiffres tiré par crypto.randomInt, valable OTP_TTL_MIN minutes, OTP_MAX_TRIES essais, à usage unique ;
   - stocké haché (HMAC-SHA256 avec SERVER_SECRET), le numéro aussi : la base ne garde ni code ni numéro en clair ;
   - un nouvel envoi au même numéro au plus toutes les 30 s, OTP_SENDS_PER_HOUR envois par numéro et par heure ;
   - orange : jeton OAuth (POST https://api.orange.com/oauth/v3/token, client_credentials, gardé jusqu'à expiration),
     puis POST https://api.orange.com/smsmessaging/v1/outbound/tel%3A%2B2250000/requests (SMS texte, fr ou en) ;
   - meta : POST https://graph.facebook.com/{version}/{PHONE_NUMBER_ID}/messages, modèle de catégorie « Authentication »
     (corps {{1}} = code, bouton « Copier le code » = code), en français (fr) ou en anglais (en) ;
   - twilio : POST https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages.json, From/To « whatsapp:+225… »,
     modèle Content « whatsapp/authentication » (ContentSid HX…, un par langue), ContentVariables {"1": code}.
   Par e-mail (send({ email }), verify({ email })) : API Resend (RESEND_API_KEY, MAIL_FROM), mêmes règles
   (code haché, usage unique, essais et envois limités), clé dérivée de l'adresse.
   Aucun repli d'un fournisseur sur l'autre : sans configuration, l'envoi répond 503 ; si le fournisseur refuse, 502
   et le code est effacé. */
const crypto = require('crypto');
const cfg = require('./config');
const { get, run } = require('./db');
const shield = require('./shield');

const RESEND_MS = 30e3;
const LANGS = { fr: 'fr', en: 'en' };

const W = () => cfg.WHATSAPP;
const T = () => cfg.TWILIO;
const O = () => cfg.ORANGE;
/** Variables manquantes pour le fournisseur choisi (pour le message d'erreur et les journaux). */
function missing() {
  const p = cfg.OTP_PROVIDER;
  const need = p === 'orange' ? [['ORANGE_CLIENT_ID', O().CLIENT_ID], ['ORANGE_CLIENT_SECRET', O().CLIENT_SECRET], ['ORANGE_SMS_SENDER', O().SENDER]]
    : p === 'meta' ? [['WHATSAPP_ACCESS_TOKEN', W().ACCESS_TOKEN], ['WHATSAPP_PHONE_NUMBER_ID', W().PHONE_NUMBER_ID], ['WHATSAPP_OTP_TEMPLATE_NAME', W().OTP_TEMPLATE_NAME]]
    : p === 'twilio' ? [['TWILIO_ACCOUNT_SID', T().ACCOUNT_SID], ['TWILIO_AUTH_TOKEN', T().AUTH_TOKEN], ['TWILIO_WHATSAPP_FROM', T().WHATSAPP_FROM], ['TWILIO_OTP_CONTENT_SID_FR', T().CONTENT_SID.fr], ['TWILIO_OTP_CONTENT_SID_EN', T().CONTENT_SID.en]]
    : [['OTP_PROVIDER (orange, twilio ou meta, reçu « ' + p + ' »)', '']];
  return need.filter(([, v]) => !v).map(([k]) => k);
}
const configured = () => missing().length === 0;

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

/** Envoi par l'API Cloud de Meta. Renvoie l'identifiant du message ; lève une erreur lisible si Meta refuse. */
async function sendMeta(to, code, language) {
  const url = `${String(W().API_BASE || 'https://graph.facebook.com').replace(/\/$/, '')}/${W().API_VERSION}/${encodeURIComponent(W().PHONE_NUMBER_ID)}/messages`;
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

/** Corps de la requête Twilio (formulaire) : modèle Content d'authentification, le code en variable {{1}}. */
function twilioForm(to, code, language) {
  return new URLSearchParams({ To: 'whatsapp:+' + to, From: 'whatsapp:' + T().WHATSAPP_FROM, ContentSid: T().CONTENT_SID[language], ContentVariables: JSON.stringify({ 1: code }) });
}

/** Envoi par l'API Messages de Twilio. Renvoie le SID du message ; lève une erreur lisible si Twilio refuse. */
async function sendTwilio(to, code, language) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(T().ACCOUNT_SID)}/Messages.json`;
  const auth = 'Basic ' + Buffer.from(T().ACCOUNT_SID + ':' + T().AUTH_TOKEN).toString('base64');
  let r;
  try {
    r = await fetch(url, { method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/x-www-form-urlencoded' }, body: twilioForm(to, code, language).toString(), signal: AbortSignal.timeout(10000) });
  } catch (e) { throw new Error('Twilio injoignable : ' + e.message); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`Twilio a refusé l'envoi (HTTP ${r.status}${j && j.code ? `, code ${j.code} : ${j.message}` : ''})`);
  if (!j || !j.sid) throw new Error('Twilio : réponse sans identifiant de message');
  return j.sid;
}

/* ---------- Orange : SMS ---------- */
const SMS_TEXT = {
  fr: (code) => `Ménagère Pro : ton code est ${code}. Il expire dans ${cfg.OTP_TTL_MIN} minutes. Ne le donne à personne.`,
  en: (code) => `Ménagère Pro: your code is ${code}. It expires in ${cfg.OTP_TTL_MIN} minutes. Do not share it.`,
};
let orangeToken = null; // { value, until } : jeton OAuth de l'instance, valable 1 h
async function orangeAuth(force) {
  if (!force && orangeToken && orangeToken.until > Date.now()) return orangeToken.value;
  let r;
  try {
    r = await fetch('https://api.orange.com/oauth/v3/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(O().CLIENT_ID + ':' + O().CLIENT_SECRET).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: 'grant_type=client_credentials', signal: AbortSignal.timeout(10000) });
  } catch (e) { throw new Error('Orange (jeton) injoignable : ' + e.message); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.access_token) throw new Error(`Orange a refusé le jeton (HTTP ${r.status}${j && j.code ? `, code ${j.code} : ${j.message}${j.description ? ' – ' + j.description : ''}` : ''})`);
  orangeToken = { value: j.access_token, until: Date.now() + (Math.max(120, +j.expires_in || 3600) - 60) * 1000 };
  return orangeToken.value;
}
function orangeBody(to, code, language) {
  const req = { address: 'tel:+' + to, senderAddress: 'tel:+' + O().SENDER, outboundSMSTextMessage: { message: SMS_TEXT[language](code) } };
  if (O().SENDER_NAME) req.senderName = O().SENDER_NAME;
  return { outboundSMSMessageRequest: req };
}
/** Envoi d'un SMS par l'API Orange. Jeton refusé (401, expiré) : un nouveau jeton, une seule fois. */
async function sendOrange(to, code, language, retried) {
  const token = await orangeAuth(false);
  const url = `https://api.orange.com/smsmessaging/v1/outbound/${encodeURIComponent('tel:+' + O().SENDER)}/requests`;
  let r;
  try {
    r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(orangeBody(to, code, language)), signal: AbortSignal.timeout(10000) });
  } catch (e) { throw new Error('Orange injoignable : ' + e.message); }
  const j = await r.json().catch(() => null);
  if (r.status === 401 && !retried) { orangeToken = null; return sendOrange(to, code, language, true); }
  if (!r.ok) {
    const ex = j && j.requestError && (j.requestError.serviceException || j.requestError.policyException);
    const detail = j && j.code ? `, code ${j.code} : ${j.message}${j.description ? ' – ' + j.description : ''}` : ex ? `, ${ex.messageId} : ${ex.text}${ex.variables ? ' (' + [].concat(ex.variables).join(', ') + ')' : ''}` : '';
    throw new Error(`Orange a refusé l'envoi du SMS (HTTP ${r.status}${detail})`);
  }
  return (r.headers.get('location') || (j && j.outboundSMSMessageRequest && j.outboundSMSMessageRequest.resourceURL) || 'orange').split('/').pop();
}

const SENDERS = { orange: sendOrange, twilio: sendTwilio, meta: sendMeta };
const CANAL = { orange: 'sms', twilio: 'whatsapp', meta: 'whatsapp' };
const sendWhatsApp = (to, code, language) => SENDERS[cfg.OTP_PROVIDER](to, code, language);

/* ---------- E-mail : API Resend ---------- */
const E = () => cfg.EMAIL;
const mailConfigured = () => !!(E().RESEND_API_KEY && E().FROM);
/** Adresse e-mail normalisée (minuscules, sans espaces) ou null si elle est invalide. */
function normalizeEmail(email) {
  const e = String(email == null ? '' : email).trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null;
}
const MAIL = {
  fr: (code) => ({ subject: `Ton code Ménagère Pro : ${code}`, text: `Bonjour,

Ton code de vérification Ménagère Pro est ${code}.
Il expire dans ${cfg.OTP_TTL_MIN} minutes. Ne le donne à personne, même à l'équipe.

Si tu n'as rien demandé, ignore ce message.` }),
  en: (code) => ({ subject: `Your Ménagère Pro code: ${code}`, text: `Hello,

Your Ménagère Pro verification code is ${code}.
It expires in ${cfg.OTP_TTL_MIN} minutes. Never share it, even with our team.

If you did not ask for it, ignore this message.` }),
};
// version HTML : le code en grand, le reste du texte en paragraphes
const mailHtml = (code, text) => '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#10251a"><h2 style="color:#173826">Ménagère Pro</h2>'
  + text.split('\n').filter(Boolean).map((l) => l.includes(code)
    ? '<p style="font-size:32px;font-weight:700;letter-spacing:6px;color:#2e8558;margin:18px 0">' + code + '</p>'
    : '<p>' + l.replace(/[<>&]/g, '') + '</p>').join('') + '</div>';
async function sendEmail(to, code, language) {
  const m = MAIL[language](code);
  let r;
  try {
    r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + E().RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: E().FROM, to: [to], subject: m.subject, text: m.text, html: mailHtml(code, m.text) }), signal: AbortSignal.timeout(10000) });
  } catch (e) { throw new Error('Resend injoignable : ' + e.message); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`Resend a refusé l'envoi (HTTP ${r.status}${j && j.message ? ' : ' + j.message : ''})`);
  return (j && j.id) || 'resend';
}

/** Cible d'un code : { phone } (SMS ou WhatsApp) ou { email }. Accepte aussi un numéro seul (ancien appel). */
function target(t) {
  if (t && typeof t === 'object' && t.email != null) {
    const email = normalizeEmail(t.email);
    return email ? { key: hmac('otp-mail:' + email), to: email, canal: 'email', ready: mailConfigured(), deliver: sendEmail, miss: ['RESEND_API_KEY', 'MAIL_FROM'].filter((k, i) => !(i ? E().FROM : E().RESEND_API_KEY)) } : { error: 'adresse e-mail invalide' };
  }
  const tel = normalize(t && typeof t === 'object' ? t.phone : t);
  return tel ? { key: keyOf(tel), to: tel, canal: CANAL[cfg.OTP_PROVIDER], ready: configured(), deliver: sendWhatsApp, miss: missing() } : { error: 'numéro de téléphone invalide' };
}

/** Envoie un nouveau code. Renvoie { code: statut HTTP, body }. */
async function send(who, language) {
  const t = target(who);
  if (t.error) return { code: 422, body: { ok: false, error: t.error } };
  if (!t.ready) {
    console.error(`[otp] envoi des codes (${t.canal || 'sms'}) non configuré, variables manquantes : ` + t.miss.join(', '));
    return { code: 503, body: { ok: false, error: 'envoi des codes indisponible (service non configuré)' } };
  }
  const key = t.key, now = Date.now();
  if (await shield.count('otpsend:' + key, 3600e3, false) >= cfg.OTP_SENDS_PER_HOUR) return { code: 429, body: { ok: false, error: t.canal === 'email' ? 'trop de codes demandés pour cette adresse, réessaie dans une heure' : 'trop de codes demandés pour ce numéro, réessaie dans une heure' } };
  const code = generate();
  // un seul code actif par numéro ; remplacé seulement si le précédent a plus de 30 s (insertion atomique)
  const ins = await run(`INSERT INTO otp_codes (cle, code_hash, expire_at, essais, envoye_at) VALUES (?, ?, ?, 0, ?)
      ON CONFLICT (cle) DO UPDATE SET code_hash = excluded.code_hash, expire_at = excluded.expire_at, essais = 0, envoye_at = excluded.envoye_at
      WHERE otp_codes.envoye_at <= ? RETURNING cle`, key, hashOf(key, code), now + cfg.OTP_TTL_MIN * 60e3, now, now - RESEND_MS);
  if (!ins.rows.length) return { code: 429, body: { ok: false, error: 'un code vient d’être envoyé, patiente 30 secondes' } };
  await shield.count('otpsend:' + key, 3600e3);
  try {
    await t.deliver(t.to, code, lang(language));
  } catch (e) {
    await run('DELETE FROM otp_codes WHERE cle = ? AND code_hash = ?', key, hashOf(key, code));
    console.error('[otp] ' + e.message);
    return { code: 502, body: { ok: false, error: 'envoi du code impossible, réessaie' } };
  }
  return { code: 200, body: { ok: true, canal: t.canal, expiresIn: cfg.OTP_TTL_MIN * 60 } };
}

/** Vérifie un code saisi. 200 si bon (le code est alors consommé), 401 si faux (essais restants), 410 si expiré ou épuisé. */
async function verify(who, code) {
  const t = target(who);
  if (t.error) return { code: 422, body: { ok: false, error: t.error } };
  if (!/^\d{6}$/.test(String(code == null ? '' : code))) return { code: 422, body: { ok: false, error: 'code à 6 chiffres attendu' } };
  const key = t.key, now = Date.now();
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

module.exports = { send, verify, purge, normalize, normalizeEmail, mailConfigured, configured, payload, twilioForm, orangeBody, generate, lang };
