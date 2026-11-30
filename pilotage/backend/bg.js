/* Travail en arrière-plan après la réponse (alertes, webhooks, maintenance).
   Sur Vercel, une instance peut être suspendue dès la réponse envoyée : waitUntil() la garde active
   jusqu'à la fin de la promesse. Ailleurs (serveur Node), la promesse continue d'elle-même. */
let waitUntil = null;
if (process.env.VERCEL) { try { ({ waitUntil } = require('@vercel/functions')); } catch (e) { console.error('[bg] @vercel/functions introuvable :', e.message); } }

function later(p, label = 'tâche') {
  const q = Promise.resolve(p).catch((e) => console.error(`[${label}] échec :`, e && e.message ? e.message : e));
  if (waitUntil) waitUntil(q);
  return q;
}
module.exports = { later };
