/* Tests du service OTP WhatsApp (backend/otp.js) : node tools/otp-test.js
   Base PGlite en mémoire ; l'API Meta est remplacée par un faux « fetch » : aucun message réel n'est envoyé. */
const fs = require('fs');
const os = require('os');
const path = require('path');

// avant tout chargement : configuration de test (prioritaire sur un éventuel pilotage/.env)
Object.assign(process.env, {
  NODE_ENV: 'test', DB_MEMORY: '1', DATABASE_URL: '', POSTGRES_URL: '', DB_SCHEMA: '', BLOB_READ_WRITE_TOKEN: '',
  DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'hq-otp-')), SERVER_SECRET: require('crypto').randomBytes(32).toString('hex'),
  WHATSAPP_ACCESS_TOKEN: 'jeton-de-test', WHATSAPP_PHONE_NUMBER_ID: '123456789012345', WHATSAPP_BUSINESS_ACCOUNT_ID: '987654321',
  WHATSAPP_OTP_TEMPLATE_NAME: 'menagere_pro_otp', WHATSAPP_API_VERSION: 'v21.0', OTP_TTL_MIN: '5', OTP_MAX_TRIES: '5', OTP_SENDS_PER_HOUR: '5',
});

/* Faux Meta : garde chaque requête, répond comme l'API Cloud (ou par une erreur si meta.fail est défini). */
const meta = { calls: [], fail: null };
global.fetch = async (url, opts) => {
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

  console.log(`\n${ok} réussis, ${ko} échoués`);
  await db.end();
  process.exit(ko ? 1 : 0);
})().catch(async (e) => { console.error(e); process.exit(1); });
