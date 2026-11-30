/* SecurityAlertService : chaque incident de sécurité est
   1. inscrit dans security_logs (ajout seul : déclencheurs SQL, aucune modification ni suppression avant 180 jours) ;
   2. écrit dans la console sur une ligne « [SECURITY_ALERT] {json} » (supervision du serveur) ;
   3. envoyé tout de suite à SECURITY_ALERT_WEBHOOK_URL (Slack « text », Discord « content », ou webhook
      personnalisé qui lit « alert »), signé X-MP-Signature si SECURITY_ALERT_WEBHOOK_SECRET est défini ;
   4. poussé en temps réel aux opérateurs qui ont la permission « securite.lire » (abonnement onAlert).
   Anti-inondation : une même alerte (type + IP) part au plus une fois par minute vers le webhook ; les
   répétitions sont comptées et jointes au message suivant. Rien n'est perdu : tout reste dans security_logs. */
const cfg = require('./config');
const { all, run } = require('./db');
const { signBody } = require('./security');
const { later } = require('./bg');

const LEVEL = { info: 0, avertissement: 1, critique: 2 };
const MIN = LEVEL[cfg.SECURITY_ALERT_MIN] != null ? LEVEL[cfg.SECURITY_ALERT_MIN] : 1;
const SECRET_KEYS = /pass|pwd|secret|token|key|sig|ticket|authorization|cookie/i;

// extrait lisible du contenu bloqué : tronqué, sans mot de passe ni jeton
function redact(v) {
  if (v == null) return null;
  let o = v;
  if (typeof v === 'object') o = JSON.stringify(v, (k, x) => (k && SECRET_KEYS.test(k) ? '***' : x));
  return String(o).replace(/([?&](?:key|sig|ticket|token)=)[^&\s]+/gi, '$1***').slice(0, 500);
}

const listeners = [];
const onAlert = (fn) => listeners.push(fn);

const recent = new Map(); // « type|ip » → { at, repeats }
setInterval(() => { const now = Date.now(); for (const [k, r] of recent) if (now - r.at > 120e3) recent.delete(k); }, 60e3).unref();

/** report({ severite, type, ip, userId, route, payload, action }) → la ligne enregistrée */
async function report(a) {
  const row = {
    at: Date.now(), severite: LEVEL[a.severite] != null ? a.severite : 'avertissement', type: String(a.type || 'inconnu').slice(0, 60),
    ip: a.ip ? String(a.ip).slice(0, 64) : null, userId: a.userId ? String(a.userId).slice(0, 120) : null,
    route: a.route ? redact(a.route).slice(0, 200) : null, payload: redact(a.payload), action: String(a.action || 'journalisé').slice(0, 200),
  };
  const info = await run('INSERT INTO security_logs (at, severite, type, ip, user_id, route, payload, action) VALUES (?,?,?,?,?,?,?,?) RETURNING id', row.at, row.severite, row.type, row.ip, row.userId, row.route, row.payload, row.action);
  row.id = Number(info.rows[0].id);
  console.warn('[SECURITY_ALERT] ' + JSON.stringify(row));
  for (const fn of listeners) { try { fn(row); } catch (e) { console.error('[SECURITY_ALERT] diffusion temps réel impossible :', e.message); } }
  if (LEVEL[row.severite] >= MIN) notify(row);
  return row;
}

function notify(row) {
  if (!cfg.SECURITY_ALERT_WEBHOOK_URL) return;
  const k = row.type + '|' + row.ip, r = recent.get(k);
  if (r && row.at - r.at < 60e3 && row.severite !== 'critique') { r.repeats++; return; }
  const repeats = r ? r.repeats : 0;
  recent.set(k, { at: row.at, repeats: 0 });
  const icon = row.severite === 'critique' ? '🚨' : '⚠️';
  const text = `${icon} [SECURITY_ALERT] HQ Ménagère Pro · ${row.severite.toUpperCase()} · ${row.type}\n` +
    `IP : ${row.ip || '?'}${row.userId ? ' · compte : ' + row.userId : ''}${row.route ? ' · route : ' + row.route : ''}\n` +
    `Action : ${row.action}${repeats ? ` · ${repeats} répétition(s) regroupée(s) depuis la dernière alerte` : ''}` +
    (row.payload ? `\nExtrait : ${row.payload.slice(0, 200)}` : '');
  const body = JSON.stringify({ text, content: text.slice(0, 1900), alert: Object.assign({ repeats, service: 'menagere-pro-hq', env: cfg.NODE_ENV }, row) });
  const headers = { 'Content-Type': 'application/json', 'User-Agent': 'menagere-pro-hq-security' };
  if (cfg.SECURITY_ALERT_WEBHOOK_SECRET) headers['X-MP-Signature'] = signBody(cfg.SECURITY_ALERT_WEBHOOK_SECRET, body);
  later(fetch(cfg.SECURITY_ALERT_WEBHOOK_URL, { method: 'POST', headers, body, signal: AbortSignal.timeout(8000) })
    .then((res) => { if (!res.ok) console.error(`[SECURITY_ALERT] webhook d'alerte refusé : HTTP ${res.status} (alerte ${row.id} conservée dans security_logs)`); })
    .catch((e) => console.error(`[SECURITY_ALERT] webhook d'alerte injoignable : ${e.message} (alerte ${row.id} conservée dans security_logs)`)), 'SECURITY_ALERT');
}

const list = ({ limit = 200, ip } = {}) => (ip
  ? all('SELECT * FROM security_logs WHERE ip = ? ORDER BY id DESC LIMIT ?', String(ip), Math.min(+limit || 200, 2000))
  : all('SELECT * FROM security_logs ORDER BY id DESC LIMIT ?', Math.min(+limit || 200, 2000)));

module.exports = { report, onAlert, list, redact };
