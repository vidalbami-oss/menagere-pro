/* Webhooks.
   Entrant  : POST /api/webhooks/app — le back-end de l'application pousse ses événements, signés
              (X-MP-Signature: t=<ms>,v1=<HMAC-SHA256(WEBHOOK_SECRET, t + '.' + corps)>), tolérance 5 min.
   Sortant  : chaque décision HQ est livrée à APP_WEBHOOK_URL, signée avec APP_WEBHOOK_SECRET.
              Stockée d'abord (sortie_webhooks), puis nouvelles tentatives : 5 s, 10 s, 20 s… jusqu'à 1 h, 12 essais.
              Sur Vercel, les nouvelles tentatives partent avec la maintenance (backend/maintenance.js), lancée au fil des requêtes. */
const crypto = require('crypto');
const cfg = require('./config');
const { all, run } = require('./db');
const { signBody, verifyBody } = require('./security');
const { later } = require('./bg');

function verifyIncoming(raw, header) {
  if (!cfg.WEBHOOK_SECRET) return { ok: false, error: 'WEBHOOK_SECRET non configuré' };
  return verifyBody(cfg.WEBHOOK_SECRET, raw, header) ? { ok: true } : { ok: false, error: 'signature invalide ou expirée' };
}

async function enqueue(payload) {
  if (!cfg.APP_WEBHOOK_URL) return null;
  const id = 'WH-' + crypto.randomUUID();
  await run('INSERT INTO sortie_webhooks (id, payload, prochain_at) VALUES (?,?,?)', id, JSON.stringify(payload), Date.now());
  later(deliver(), 'webhooks');
  return id;
}
let running = false;
/* M5 : jamais de signature avec le secret du serveur. Sans APP_WEBHOOK_SECRET dédié (≥ 32 caractères, différent de
   SERVER_SECRET), rien n'est envoyé : les décisions restent en file et partiront une fois le secret configuré. */
const secretOk = () => cfg.APP_WEBHOOK_SECRET.length >= 32 && cfg.APP_WEBHOOK_SECRET !== cfg.SERVER_SECRET;
let warned = false;
async function deliver() {
  if (running || !cfg.APP_WEBHOOK_URL) return;
  if (!secretOk()) { if (!warned) { warned = true; console.error('[webhooks] APP_WEBHOOK_SECRET absent, trop court (< 32) ou égal à SERVER_SECRET : webhooks sortants suspendus (décisions conservées en file).'); } return; }
  running = true;
  try {
    // réservation atomique (prochain_at repoussé de 60 s) : deux instances n'envoient pas la même livraison
    const now = Date.now();
    for (const w of (await run(`UPDATE sortie_webhooks SET prochain_at = ? WHERE id IN (
        SELECT id FROM sortie_webhooks WHERE livre_at IS NULL AND tentatives < 12 AND prochain_at <= ? ORDER BY prochain_at LIMIT 20 FOR UPDATE SKIP LOCKED) RETURNING *`, now + 60e3, now)).rows) {
      const body = w.payload;
      try {
        const r = await fetch(cfg.APP_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MP-Signature': signBody(cfg.APP_WEBHOOK_SECRET, body), 'X-MP-Delivery': w.id }, body, signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        await run('UPDATE sortie_webhooks SET livre_at = ?, tentatives = tentatives + 1, derniere_erreur = NULL WHERE id = ?', Date.now(), w.id);
      } catch (e) {
        const n = w.tentatives + 1, wait = Math.min(3600e3, 5000 * 2 ** (n - 1));
        await run('UPDATE sortie_webhooks SET tentatives = ?, prochain_at = ?, derniere_erreur = ? WHERE id = ?', n, Date.now() + wait, String(e.message).slice(0, 200), w.id);
      }
    }
  } finally { running = false; }
}
if (!cfg.VERCEL) setInterval(() => later(deliver(), 'webhooks'), 5000).unref();
const pending = () => all('SELECT id, tentatives, prochain_at, derniere_erreur FROM sortie_webhooks WHERE livre_at IS NULL ORDER BY prochain_at LIMIT 100');

module.exports = { verifyIncoming, enqueue, deliver, pending, secretOk };
