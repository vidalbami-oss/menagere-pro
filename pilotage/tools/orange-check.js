/* Diagnostic de l'API SMS Orange : node tools/orange-check.js
   Lit ORANGE_CLIENT_ID et ORANGE_CLIENT_SECRET (pilotage/.env ou variables d'environnement), demande un jeton OAuth
   puis le solde des forfaits SMS de la Côte d'Ivoire (GET /sms/admin/v1/contracts?country=CIV).
   N'envoie aucun SMS et n'affiche jamais le secret ni le jeton. */
const cfg = require('../backend/config');

(async () => {
  const { CLIENT_ID, CLIENT_SECRET } = cfg.ORANGE;
  if (!CLIENT_ID || !CLIENT_SECRET) { console.error('ORANGE_CLIENT_ID ou ORANGE_CLIENT_SECRET absent (pilotage/.env).'); process.exit(1); }
  const t = await fetch('https://api.orange.com/oauth/v3/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(CLIENT_ID + ':' + CLIENT_SECRET).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: 'grant_type=client_credentials',
  });
  const tj = await t.json().catch(() => ({}));
  if (!t.ok || !tj.access_token) { console.log(`Jeton refusé : HTTP ${t.status}`, JSON.stringify(tj)); process.exit(1); }
  console.log(`Jeton OK (valable ${tj.expires_in} s, portée : ${tj.scope || '?'})`);
  const c = await fetch('https://api.orange.com/sms/admin/v1/contracts?country=CIV', { headers: { Authorization: 'Bearer ' + tj.access_token, Accept: 'application/json' } });
  const cj = await c.json().catch(() => ({}));
  console.log(`Forfaits CIV : HTTP ${c.status}`);
  console.log(JSON.stringify(cj, null, 2));
  process.exit(c.ok ? 0 : 1);
})().catch((e) => { console.error(e.message); process.exit(1); });
