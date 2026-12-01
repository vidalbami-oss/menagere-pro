/* Tests du service OTP WhatsApp (backend/otp.js) : node tools/otp-test.js
   Base PGlite en mémoire ; l'API Meta est remplacée par un faux « fetch » : aucun message réel n'est envoyé. */
const fs = require('fs');
const os = require('os');
const path = require('path');

// avant tout chargement : configuration de test (prioritaire sur un éventuel pilotage/.env)
Object.assign(process.env, {
  NODE_ENV: 'test', DB_MEMORY: '1', DATABASE_URL: '', POSTGRES_URL: '', DB_SCHEMA: '', BLOB_READ_WRITE_TOKEN: '',
  DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'hq-otp-')), SERVER_SECRET: require('crypto').randomBytes(32).toString('hex'),
  OTP_PROVIDER: 'meta', ORANGE_CLIENT_ID: '', ORANGE_CLIENT_SECRET: '', ORANGE_SMS_SENDER: '2250000', ORANGE_SMS_SENDER_NAME: '', TWILIO_ACCOUNT_SID: '', TWILIO_AUTH_TOKEN: '',
  WHATSAPP_ACCESS_TOKEN: 'jeton-de-test', WHATSAPP_PHONE_NUMBER_ID: '123456789012345', WHATSAPP_BUSINESS_ACCOUNT_ID: '987654321',
  WHATSAPP_OTP_TEMPLATE_NAME: 'menagere_pro_otp', WHATSAPP_API_VERSION: 'v21.0', OTP_TTL_MIN: '5', OTP_MAX_TRIES: '5', OTP_SENDS_PER_HOUR: '5',
});

/* Faux Meta et faux Twilio : gardent chaque requête, répondent comme les vraies API (ou par une erreur si fail est défini). */
const meta = { calls: [], fail: null };
const twilio = { calls: [], fail: null };
const json = (o, status) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const orange = { tokens: 0, sms: [], expireNext: false, fail: null };
global.fetch = async (url, opts) => {
  if (url === 'https://api.orange.com/oauth/v3/token') {
    orange.tokens++; orange.tokenAuth = opts.headers.Authorization; orange.tokenBody = opts.body;
    return json({ token_type: 'Bearer', access_token: 'jeton-orange-' + orange.tokens, expires_in: '3600' }, 200);
  }
  if (url.startsWith('https://api.orange.com/smsmessaging/')) {
    orange.sms.push({ url, headers: opts.headers, body: JSON.parse(opts.body) });
    if (orange.expireNext) { orange.expireNext = false; return json({ code: 42, message: 'Expired credentials', description: 'The requested service needs credentials, and the ones provided were out-of-date.' }, 401); }
    if (orange.fail) return json(orange.fail, 403);
    return new Response(JSON.stringify(opts.body ? JSON.parse(opts.body) : {}), { status: 201, headers: { 'Content-Type': 'application/json', Location: 'https://api.orange.com/smsmessaging/v1/outbound/tel:+2250000/requests/1f2e3d4c' } });
  }
  if (url.startsWith('https://api.twilio.com/')) {
    const form = Object.fromEntries(new URLSearchParams(opts.body));
    twilio.calls.push({ url, headers: opts.headers, form });
    if (twilio.fail) return json(Object.assign({ status: 400, more_info: 'https://www.twilio.com/docs/errors/' + twilio.fail.code }, twilio.fail), 400);
    return json({ sid: 'SMtest' + twilio.calls.length, status: 'queued', to: form.To, from: form.From }, 201);
  }
  const body = JSON.parse(opts.body);
  meta.calls.push({ url, headers: opts.headers, body });
  if (meta.fail) return new Response(JSON.stringify({ error: meta.fail }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  return new Response(JSON.stringify({ messaging_product: 'whatsapp', contacts: [{ input: body.to, wa_id: body.to }], messages: [{ id: 'wamid.TEST' + meta.calls.length }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
const lastCode = () => meta.calls[meta.calls.length - 1].body.template.components[0].parameters[0].text;

const cfg = require('../backend/config');
const db = require('../backend/db');
const otp = require('../backend/otp');

let ok = 0, ko = 0;
const check = (cond, label, extra) => { if (cond) { ok++; console.log('  OK  ' + label); } else { ko++; console.log('  ÉCHEC ' + label + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 300) : '')); } };
// recule l'envoi précédent de 31 s (délai minimal entre deux envois)
const ageSend = () => db.run('UPDATE otp_codes SET envoye_at = envoye_at - 31000');

(async () => {
  console.log('Service OTP WhatsApp (base en mémoire, API Meta simulée)\n');

  /* 1. Numéros et langues */
  check(otp.normalize('07 12 34 56 78') === '2250712345678', 'numéro local 07 12 34 56 78 → 2250712345678');
  check(otp.normalize('+225 05-12-34-56-78') === '2250512345678', 'numéro +225 avec tirets');
  check(otp.normalize('002250112345678') === '2250112345678', 'numéro 00225…');
  check(otp.normalize('0812345678') === null && otp.normalize('123') === null && otp.normalize('+33612345678') === null, 'numéros invalides refusés (préfixe, longueur, pays)');
  check(otp.lang('en-US') === 'en' && otp.lang('fr') === 'fr' && otp.lang(undefined) === 'fr', 'langue : en si demandé, sinon fr');
  const codes = new Set(Array.from({ length: 200 }, otp.generate));
  check([...codes].every((c) => /^\d{6}$/.test(c)) && codes.size > 190, 'codes à 6 chiffres, aléatoires');

  /* 2. Envoi */
  const tel = '07 12 34 56 78';
  let r = await otp.send(tel, 'fr');
  check(r.code === 200 && r.body.ok && r.body.expiresIn === 300, 'envoi : 200, valable 5 min', r);
  const c1 = meta.calls[0];
  check(c1.url === 'https://graph.facebook.com/v21.0/123456789012345/messages', 'envoi : URL Graph v21.0 du Phone Number ID', c1.url);
  check(c1.headers.Authorization === 'Bearer jeton-de-test', 'envoi : jeton en en-tête Authorization');
  const t = c1.body.template;
  check(c1.body.messaging_product === 'whatsapp' && c1.body.type === 'template' && c1.body.to === '2250712345678', 'envoi : message de modèle au bon numéro');
  check(t.name === 'menagere_pro_otp' && t.language.code === 'fr', 'envoi : modèle menagere_pro_otp en français');
  const btn = t.components[1];
  check(t.components[0].type === 'body' && btn.type === 'button' && btn.sub_type === 'url' && btn.index === '0' && btn.parameters[0].text === lastCode(), 'envoi : code dans le corps et dans le bouton « Copier le code »');
  const code1 = lastCode();
  const row = await db.get('SELECT * FROM otp_codes');
  check(row && !JSON.stringify(row).includes(code1) && !JSON.stringify(row).includes('0712345678'), 'stockage : ni code ni numéro en clair', row);
  check(row.expire_at - row.envoye_at === 5 * 60e3, 'stockage : expiration à 5 minutes');

  r = await otp.send(tel, 'fr');
  check(r.code === 429 && meta.calls.length === 1, 'nouvel envoi avant 30 s : 429, rien envoyé', r);

  /* 3. Vérification */
  const wrong = code1 === '000000' ? '111111' : '000000';
  r = await otp.verify(tel, wrong);
  check(r.code === 401 && r.body.restants === 4, 'code faux : 401, 4 essais restants', r);
  check((await otp.verify(tel, 'abc')).code === 422, 'code mal formé : 422');
  r = await otp.verify('+225 07 12 34 56 78', code1);
  check(r.code === 200 && r.body.ok, 'bon code (même numéro, autre écriture) : 200', r);
  r = await otp.verify(tel, code1);
  check(r.code === 410, 'code déjà utilisé : 410 (usage unique)', r);

  /* 4. Essais épuisés */
  await ageSend();
  await otp.send(tel, 'en');
  check(meta.calls[1].body.template.language.code === 'en', 'envoi en anglais : langue en');
  const code2 = lastCode(), bad2 = code2 === '999999' ? '888888' : '999999';
  for (let i = 0; i < 5; i++) r = await otp.verify(tel, bad2);
  check(r.code === 401 && r.body.restants === 0, '5e code faux : 0 essai restant', r);
  r = await otp.verify(tel, code2);
  check(r.code === 410, 'après 5 essais, même le bon code est refusé : 410', r);

  /* 5. Expiration */
  await ageSend().catch(() => {});
  await db.run('DELETE FROM security_hits');
  await otp.send(tel, 'fr');
  const code3 = lastCode();
  await db.run('UPDATE otp_codes SET expire_at = ?', Date.now() - 1);
  check((await otp.verify(tel, code3)).code === 410, 'code expiré : 410');
  await otp.purge();
  check(!(await db.get('SELECT 1 AS x FROM otp_codes')), 'maintenance : codes expirés supprimés');

  /* 6. Plafond d'envois par numéro et par heure */
  await db.run('DELETE FROM security_hits');
  const tel2 = '0512345678';
  for (let i = 0; i < 5; i++) { r = await otp.send(tel2, 'fr'); await ageSend(); }
  check(r.code === 200, '5 envois en une heure : acceptés', r);
  r = await otp.send(tel2, 'fr');
  check(r.code === 429 && /heure/.test(r.body.error), '6e envoi dans l’heure : 429', r);

  /* 7. Erreurs : refus de Meta, configuration absente, numéro invalide */
  meta.fail = { message: '(#132001) Template name does not exist in the translation', type: 'OAuthException', code: 132001 };
  const n = meta.calls.length, rows = (await db.get('SELECT COUNT(*) AS n FROM otp_codes')).n;
  const errLog = console.error; let logged = ''; console.error = (m) => { logged += m; };
  r = await otp.send('0112345678', 'fr');
  console.error = errLog;
  check(r.code === 502 && meta.calls.length === n + 1, 'Meta refuse : 502', r);
  check(/132001/.test(logged) && !/jeton-de-test/.test(logged), 'Meta refuse : erreur journalisée avec son code, sans le jeton', logged);
  check((await db.get('SELECT COUNT(*) AS n FROM otp_codes')).n === rows && (await otp.verify('0112345678', lastCode())).code === 410, 'Meta refuse : le code non envoyé est effacé');
  meta.fail = null;

  cfg.WHATSAPP.ACCESS_TOKEN = '';
  console.error = (m) => { logged = m; };
  r = await otp.send('0712345679', 'fr');
  console.error = errLog;
  check(r.code === 503 && /WHATSAPP_ACCESS_TOKEN/.test(logged), 'sans jeton : 503 et variable manquante nommée dans le journal', r);
  cfg.WHATSAPP.ACCESS_TOKEN = 'jeton-de-test';
  check((await otp.send('12', 'fr')).code === 422, 'numéro invalide : 422, rien envoyé');

  /* 8. Fournisseur Twilio */
  await db.run('DELETE FROM security_hits'); await db.run('DELETE FROM otp_codes');
  cfg.OTP_PROVIDER = 'twilio';
  Object.assign(cfg.TWILIO, { ACCOUNT_SID: 'ACtest0001', AUTH_TOKEN: 'jeton-twilio', WHATSAPP_FROM: '+2250566544343', CONTENT_SID: { fr: 'HXfr0001', en: '' } });
  console.error = (m) => { logged = m; };
  r = await otp.send('0712345678', 'fr');
  console.error = errLog;
  check(r.code === 503 && /TWILIO_OTP_CONTENT_SID_EN/.test(logged) && twilio.calls.length === 0, 'Twilio sans modèle anglais : 503, variable nommée, rien envoyé', r);
  cfg.TWILIO.CONTENT_SID.en = 'HXen0001';
  const metaAvant = meta.calls.length;
  r = await otp.send('07 12 34 56 78', 'fr');
  const tc = twilio.calls[0];
  check(r.code === 200 && meta.calls.length === metaAvant, 'Twilio : 200, rien envoyé à Meta', r);
  check(tc.url === 'https://api.twilio.com/2010-04-01/Accounts/ACtest0001/Messages.json', 'Twilio : URL Messages du compte', tc.url);
  check(tc.headers.Authorization === 'Basic ' + Buffer.from('ACtest0001:jeton-twilio').toString('base64'), 'Twilio : authentification Basic SID:jeton');
  check(tc.form.To === 'whatsapp:+2250712345678' && tc.form.From === 'whatsapp:+2250566544343', 'Twilio : To et From au format whatsapp:+225…', tc.form);
  const tcode = JSON.parse(tc.form.ContentVariables)['1'];
  check(tc.form.ContentSid === 'HXfr0001' && /^\d{6}$/.test(tcode), 'Twilio : modèle français, code dans la variable {{1}}', tc.form);
  check((await otp.verify('0712345678', tcode)).code === 200, 'Twilio : le code envoyé est vérifié (200)');
  await ageSend();
  await otp.send('0712345678', 'en');
  check(twilio.calls[1].form.ContentSid === 'HXen0001', 'Twilio : modèle anglais pour lang=en');
  await ageSend();
  twilio.fail = { code: 63016, message: 'Failed to send freeform message because you are outside the allowed window' };
  console.error = (m) => { logged = m; };
  r = await otp.send('0712345678', 'fr');
  console.error = errLog;
  check(r.code === 502 && /63016/.test(logged) && !/jeton-twilio/.test(logged), 'Twilio refuse : 502, code d’erreur journalisé, sans le jeton', logged);
  twilio.fail = null;
  cfg.OTP_PROVIDER = 'sms';
  console.error = (m) => { logged = m; };
  r = await otp.send('0712345678', 'fr');
  console.error = errLog;
  check(r.code === 503 && /OTP_PROVIDER/.test(logged), 'fournisseur inconnu : 503, aucun repli', logged);

  /* 9. Fournisseur Orange (SMS) */
  await db.run('DELETE FROM security_hits'); await db.run('DELETE FROM otp_codes');
  cfg.OTP_PROVIDER = 'orange';
  console.error = (m) => { logged = m; };
  r = await otp.send('0712345678', 'fr');
  console.error = errLog;
  check(r.code === 503 && /ORANGE_CLIENT_ID/.test(logged) && /ORANGE_CLIENT_SECRET/.test(logged) && orange.tokens === 0, 'Orange sans identifiants : 503, variables nommées, rien envoyé', logged);
  Object.assign(cfg.ORANGE, { CLIENT_ID: 'client-orange', CLIENT_SECRET: 'secret-orange' });
  const avant = { meta: meta.calls.length, twilio: twilio.calls.length };
  r = await otp.send('07 12 34 56 78', 'fr');
  const os = orange.sms[0];
  check(r.code === 200 && r.body.canal === 'sms' && meta.calls.length === avant.meta && twilio.calls.length === avant.twilio, 'Orange : 200, canal sms, rien envoyé à Meta ni à Twilio', r);
  check(orange.tokens === 1 && orange.tokenAuth === 'Basic ' + Buffer.from('client-orange:secret-orange').toString('base64') && orange.tokenBody === 'grant_type=client_credentials', 'Orange : jeton OAuth client_credentials, Basic ID:secret');
  check(os.url === 'https://api.orange.com/smsmessaging/v1/outbound/tel%3A%2B2250000/requests' && os.headers.Authorization === 'Bearer jeton-orange-1', 'Orange : URL de l’expéditeur CIV (tel%3A%2B2250000), jeton Bearer', os.url);
  const ob = os.body.outboundSMSMessageRequest;
  check(ob.address === 'tel:+2250712345678' && ob.senderAddress === 'tel:+2250000' && !('senderName' in ob), 'Orange : destinataire et expéditeur tel:+…, pas de senderName sans nom approuvé', ob);
  const ocode = (/\b(\d{6})\b/.exec(ob.outboundSMSTextMessage.message) || [])[1];
  check(/^Ménagère Pro : ton code est \d{6}\. Il expire dans 5 minutes\./.test(ob.outboundSMSTextMessage.message), 'Orange : SMS en français avec le code et l’expiration', ob.outboundSMSTextMessage.message);
  check((await otp.verify('0712345678', ocode)).code === 200, 'Orange : le code reçu par SMS est vérifié (200)');
  await ageSend();
  cfg.ORANGE.SENDER_NAME = 'MenagerePro';
  await otp.send('0712345678', 'en');
  const ob2 = orange.sms[1].body.outboundSMSMessageRequest;
  check(orange.tokens === 1 && ob2.senderName === 'MenagerePro' && /^Ménagère Pro: your code is \d{6}/.test(ob2.outboundSMSTextMessage.message), 'Orange : jeton réutilisé, SMS anglais, nom d’expéditeur approuvé', ob2);
  await ageSend();
  orange.expireNext = true;
  r = await otp.send('0712345678', 'fr');
  check(r.code === 200 && orange.tokens === 2 && orange.sms[orange.sms.length - 1].headers.Authorization === 'Bearer jeton-orange-2', 'Orange : jeton expiré (401) → nouveau jeton, SMS envoyé', r);
  await ageSend();
  orange.fail = { code: 50, message: 'Access denied', description: 'Contract expired or balance empty' };
  console.error = (m) => { logged = m; };
  r = await otp.send('0712345678', 'fr');
  console.error = errLog;
  check(r.code === 502 && /code 50/.test(logged) && !/secret-orange|jeton-orange/.test(logged), 'Orange refuse (forfait épuisé) : 502, erreur journalisée sans secret', logged);
  orange.fail = null;

  console.log(`\n${ok} réussis, ${ko} échoués`);
  await db.end();
  process.exit(ko ? 1 : 0);
})().catch(async (e) => { console.error(e); process.exit(1); });
