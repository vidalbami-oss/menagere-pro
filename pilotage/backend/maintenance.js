/* Maintenance : remplace les minuteries du serveur Node (une fonction Vercel ne tourne pas entre deux requêtes).
   - chaque minute au plus (au fil des requêtes, en arrière-plan) : webhooks sortants en attente ;
   - toutes les 10 minutes : sessions expirées, compteurs du bouclier, présence, décisions déjà diffusées, codes OTP expirés ;
   - toutes les heures : pièces orphelines (files.purgeOrphans).
   Coordination entre instances : la date du dernier passage est réservée en base (hq_meta), une seule instance l'exécute.
   Filet de sécurité : tâche planifiée Vercel quotidienne (GET /api/cron/maintenance, en-tête Bearer CRON_SECRET). */
const { run } = require('./db');
const sec = require('./security');
const shield = require('./shield');
const rt = require('./realtime');
const files = require('./files');
const webhooks = require('./webhooks');
const otp = require('./otp');

/** true si cette instance obtient la tâche « cle » (dernier passage il y a plus de everyMs). */
async function claim(cle, everyMs, now = Date.now()) {
  const r = await run(`INSERT INTO hq_meta (cle, valeur) VALUES (?, ?) ON CONFLICT (cle) DO UPDATE SET valeur = excluded.valeur
      WHERE hq_meta.valeur::bigint < ?::bigint RETURNING cle`, cle, String(now), now - everyMs);
  return r.rows.length > 0;
}

let lastLocal = 0;
async function run_(force = false) {
  const now = Date.now(), done = [];
  if (force || await claim('maintenance:webhooks', 60e3, now)) { await webhooks.deliver(); done.push('webhooks'); }
  if (force || await claim('maintenance:purge', 10 * 60e3, now)) {
    await sec.purgeSessions(); await shield.purge(now); await rt.purgePresence(now); await rt.purgeAppDecisions(now); await otp.purge(now); await require('./appauth').purge(now);
    done.push('sessions, compteurs, présence, codes OTP');
  }
  if (force || await claim('maintenance:fichiers', 3600e3, now)) { const r = await files.purgeOrphans(now); done.push(`pièces orphelines : ${r.removed}`); }
  return done;
}
/** Au fil des requêtes : au plus une vérification par minute et par instance. */
function tick() {
  const now = Date.now();
  if (now - lastLocal < 60e3) return null;
  lastLocal = now;
  return run_(false);
}
module.exports = { tick, run: run_, claim };
