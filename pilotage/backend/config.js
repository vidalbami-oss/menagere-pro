/* Variables d'environnement du back-end HQ (toutes facultatives en développement).
   Un fichier .env à la racine de pilotage/ est lu s'il existe (format CLE=valeur). Voir .env.example. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
try {
  fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (_) { /* pas de .env */ }

const env = (k, d) => (process.env[k] == null || process.env[k] === '' ? d : process.env[k]);
const DATA = path.resolve(ROOT, env('DATA_DIR', 'data'));
fs.mkdirSync(path.join(DATA, 'uploads'), { recursive: true });

// Secret serveur (signature des liens de fichiers, des tickets de flux) : stable entre redémarrages
function serverSecret() {
  if (env('SERVER_SECRET')) return env('SERVER_SECRET');
  const f = path.join(DATA, '.server-secret');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch (_) { const s = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(f, s, { mode: 0o600 }); return s; }
}

module.exports = {
  ROOT, DATA,
  PORT: +env('PORT', 5180),
  HOST: env('HOST', '0.0.0.0'),
  DB_PATH: path.resolve(DATA, env('DB_FILE', 'hq.sqlite')),
  UPLOAD_DIR: path.join(DATA, 'uploads'),
  MAX_UPLOAD_MB: +env('MAX_UPLOAD_MB', 60),
  SERVER_SECRET: serverSecret(),
  // canal application
  APP_KEY: env('APP_KEY', 'dev-app-key'),                 // clé envoyée par l'app (X-App-Key) — à changer en production
  WEBHOOK_SECRET: env('WEBHOOK_SECRET', ''),              // HMAC des webhooks entrants (back-end de l'app → HQ)
  APP_WEBHOOK_URL: env('APP_WEBHOOK_URL', ''),            // webhook sortant : décisions HQ → back-end de l'app
  APP_WEBHOOK_SECRET: env('APP_WEBHOOK_SECRET', ''),      // HMAC du webhook sortant
  CORS_ORIGINS: env('CORS_ORIGINS', '*').split(',').map((s) => s.trim()),
  // opérateurs
  TOKEN_TTL_H: +env('TOKEN_TTL_H', 12),
  ADMIN_EMAIL: env('ADMIN_EMAIL', 'admin@menagerepro.ci'),
  ADMIN_PASSWORD: env('ADMIN_PASSWORD', ''),             // vide : un mot de passe est généré au premier démarrage
  DEMO_OPERATORS: env('DEMO_OPERATORS', '1') === '1',     // crée 4 opérateurs de démonstration au premier démarrage
  NODE_ENV: env('NODE_ENV', 'development'),
};
