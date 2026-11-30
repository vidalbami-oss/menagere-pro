/* Journal d'audit : ajout seul (déclencheurs SQL), chaîné par empreinte SHA-256.
   Toute modification ou suppression d'une ligne passée casse la chaîne : verify() la détecte. */
const crypto = require('crypto');
const { get, all, run, tx, lock } = require('./db');

const GENESIS = '0'.repeat(64);
const digest = (prev, r) => crypto.createHash('sha256').update([prev, r.at, r.operateur_id || '', r.operateur, r.action, r.cible_type || '', r.cible_id || '', r.cible || '', r.detail || ''].join('|')).digest('hex');

/* Verrou « audit » dans la transaction : lecture du dernier maillon et insertion sont atomiques, même entre instances. */
const write = (op, action, cible = {}, detail = '', ip = '') => tx(async () => {
  await lock('audit');
  const last = await get('SELECT hash FROM audit ORDER BY seq DESC LIMIT 1');
  const r = { at: Date.now(), operateur_id: op ? op.id : null, operateur: op ? op.nom : 'système', action, cible_type: cible.type || null, cible_id: cible.id || null, cible: cible.label || null, detail: String(detail || '').slice(0, 1000) };
  const prev = last ? last.hash : GENESIS, hash = digest(prev, r);
  const info = await run('INSERT INTO audit (at, operateur_id, operateur, action, cible_type, cible_id, cible, detail, ip, prev_hash, hash) VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING seq', r.at, r.operateur_id, r.operateur, r.action, r.cible_type, r.cible_id, r.cible, r.detail, ip, prev, hash);
  return Object.assign({ seq: Number(info.rows[0].seq), prev_hash: prev, hash }, r);
});
async function verify() {
  let prev = GENESIS, n = 0;
  for (const r of await all('SELECT * FROM audit ORDER BY seq')) {
    if (r.prev_hash !== prev || digest(prev, r) !== r.hash) return { ok: false, brokenAt: r.seq, checked: n };
    prev = r.hash; n++;
  }
  return { ok: true, checked: n, head: prev };
}
function list({ operateur, action, since, limit = 500 } = {}) {
  const w = [], p = [];
  if (operateur) { w.push('operateur = ?'); p.push(operateur); }
  if (action) { w.push('action = ?'); p.push(action); }
  if (since) { w.push('at >= ?'); p.push(+since); }
  return all(`SELECT seq, at, operateur, action, cible_type, cible_id, cible, detail, hash FROM audit ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY seq DESC LIMIT ?`, ...p, Math.min(+limit || 500, 5000));
}
module.exports = { write, verify, list };
