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
// Vercel : système de fichiers en lecture seule, rien n'est écrit sur le disque (base Postgres, pièces dans Vercel Blob)
const VERCEL = !!process.env.VERCEL;
// DB_SCHEMA (tests isolés) : connexion directe, car le regroupeur de connexions de Neon ne garde pas search_path
const DATABASE_URL = (env('DB_SCHEMA', '') && env('DATABASE_URL_UNPOOLED', '')) || env('DATABASE_URL', env('POSTGRES_URL', ''));
const BLOB_TOKEN = env('BLOB_READ_WRITE_TOKEN', '');
if (!VERCEL && (!DATABASE_URL || !BLOB_TOKEN)) fs.mkdirSync(path.join(DATA, 'uploads'), { recursive: true });

// Secret serveur (signature des liens de fichiers, des tickets de flux) : stable entre redémarrages
function serverSecret() {
  if (env('SERVER_SECRET')) return env('SERVER_SECRET');
  if (VERCEL) return ''; // obligatoire sur Vercel (plusieurs instances) : démarrage refusé, voir http.js
  const f = path.join(DATA, '.server-secret');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch (_) { const s = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(f, s, { mode: 0o600 }); return s; }
}

// Production par défaut : un serveur lancé sans configuration est traité comme un serveur de production
// (il refuse alors de démarrer sans vraie APP_KEY). Développement seulement si demandé : NODE_ENV=development|test
// ou « node server.js --dev ».
const NODE_ENV = env('NODE_ENV', process.argv.includes('--dev') ? 'development' : 'production');
const PROD = !['development', 'test'].includes(NODE_ENV);
const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);
// CORS : « * » seulement en développement ; en production, liste explicite d'origines (vide = même origine seulement)
const corsOrigins = list(env('CORS_ORIGINS', PROD ? '' : '*'));
if (PROD && corsOrigins.includes('*')) { console.error('[config] CORS_ORIGINS=* refusé en production : indique les origines exactes (ex. https://menagere-pro.vercel.app).'); process.exit(1); }

module.exports = {
  ROOT, DATA, PROD, VERCEL,
  // base PostgreSQL (Neon) ; vide = PGlite local dans DATA_DIR/pglite. DB_SCHEMA : schéma dédié (tests isolés)
  DATABASE_URL,
  DB_SCHEMA: env('DB_SCHEMA', ''),
  // pièces : Vercel Blob privé si le jeton est présent, sinon disque local (DATA_DIR/uploads)
  BLOB_TOKEN,
  BLOB_PREFIX: env('BLOB_PREFIX', env('DB_SCHEMA', '') ? env('DB_SCHEMA', '') + '/' : ''),
  // tâche planifiée Vercel (maintenance quotidienne) : en-tête Authorization: Bearer <CRON_SECRET>
  CRON_SECRET: env('CRON_SECRET', ''),
  PORT: +env('PORT', 5180),
  // adresse publique du serveur (ex. https://hq-api.exemple.ci) quand l'interface HQ est servie ailleurs (Vercel) :
  // les liens signés des pièces deviennent absolus. Vide = même origine.
  PUBLIC_URL: env('PUBLIC_URL', '').replace(/\/+$/, ''),
  HOST: env('HOST', '0.0.0.0'),
  UPLOAD_DIR: path.join(DATA, 'uploads'),
  MAX_UPLOAD_MB: +env('MAX_UPLOAD_MB', 60),
  SERVER_SECRET: serverSecret(),
  // canal application
  APP_KEY: env('APP_KEY', PROD ? '' : 'dev-app-key'),     // clé envoyée par l'app (X-App-Key) : obligatoire en production, « dev-app-key » en développement seulement
  WEBHOOK_SECRET: env('WEBHOOK_SECRET', ''),              // HMAC des webhooks entrants (back-end de l'app → HQ)
  APP_WEBHOOK_URL: env('APP_WEBHOOK_URL', ''),            // webhook sortant : décisions HQ → back-end de l'app
  APP_WEBHOOK_SECRET: env('APP_WEBHOOK_SECRET', ''),      // HMAC du webhook sortant
  CORS_ORIGINS: corsOrigins,
  // pièces téléversées : quotas (Mo) et purge des fichiers jamais rattachés à un dossier
  UPLOAD_MAX_IMAGE_MB: +env('UPLOAD_MAX_IMAGE_MB', 15),
  UPLOAD_MAX_PDF_MB: +env('UPLOAD_MAX_PDF_MB', 15),
  UPLOAD_QUOTA_MB: +env('UPLOAD_QUOTA_MB', 5000),           // espace total occupé par les pièces
  UPLOAD_IP_DAILY_MB: +env('UPLOAD_IP_DAILY_MB', 500),      // volume par adresse IP et par 24 h
  UPLOAD_ORPHAN_H: +env('UPLOAD_ORPHAN_H', 24),             // pièce non rattachée supprimée après n heures
  // bouclier : adresse IP réelle, blocages, bannissements, alertes
  TRUST_PROXY: Math.max(0, +env('TRUST_PROXY', 0) || 0),    // nombre de proxys de confiance devant le HQ (0 = X-Forwarded-For ignoré)
  LOGIN_MAX_FAILS: +env('LOGIN_MAX_FAILS', 5),              // échecs avant blocage (par IP et par compte)
  LOCK_MINUTES: +env('LOCK_MINUTES', 15),                   // durée du blocage après trop d'échecs
  BAN_STRIKES: +env('BAN_STRIKES', 3),                      // alertes critiques en 10 min avant bannissement
  BAN_MINUTES: +env('BAN_MINUTES', 60),
  API_RATE_PER_MIN: +env('API_RATE_PER_MIN', 600),          // plafond global par IP sur /api/
  SECURITY_ALLOWLIST: list(env('SECURITY_ALLOWLIST', '')),  // IP jamais bannies (réseau de l'équipe)
  SECURITY_ALERT_WEBHOOK_URL: env('SECURITY_ALERT_WEBHOOK_URL', ''),       // Slack, Discord ou webhook personnalisé
  SECURITY_ALERT_WEBHOOK_SECRET: env('SECURITY_ALERT_WEBHOOK_SECRET', ''), // facultatif : signe l'alerte (X-MP-Signature)
  SECURITY_ALERT_MIN: env('SECURITY_ALERT_MIN', 'avertissement'),         // gravité minimale envoyée au webhook
  // codes de vérification (OTP) : voir backend/otp.js et OTP-WHATSAPP.md
  // fournisseur d'envoi, obligatoire : orange (SMS, API Orange), twilio (WhatsApp par Twilio) ou meta (WhatsApp Cloud API)
  OTP_PROVIDER: env('OTP_PROVIDER', ''),
  // fournisseur Orange (OTP_PROVIDER=orange) : API SMS Orange (developer.orange.com), application « MyApps »
  ORANGE: {
    CLIENT_ID: env('ORANGE_CLIENT_ID', ''),
    CLIENT_SECRET: env('ORANGE_CLIENT_SECRET', ''),          // secret
    SENDER: env('ORANGE_SMS_SENDER', '2250000'),             // expéditeur du pays (Côte d'Ivoire : tel:+2250000)
    SENDER_NAME: env('ORANGE_SMS_SENDER_NAME', ''),          // nom affiché approuvé par Orange (11 caractères), vide = nom par défaut
  },
  // fournisseur Meta (OTP_PROVIDER=meta)
  WHATSAPP: {
    ACCESS_TOKEN: env('WHATSAPP_ACCESS_TOKEN', ''),              // jeton permanent d'un utilisateur système (Meta Business)
    PHONE_NUMBER_ID: env('WHATSAPP_PHONE_NUMBER_ID', ''),        // identifiant du numéro expéditeur (pas le numéro lui-même)
    BUSINESS_ACCOUNT_ID: env('WHATSAPP_BUSINESS_ACCOUNT_ID', ''), // compte WhatsApp Business (WABA) : référence, modèles
    OTP_TEMPLATE_NAME: env('WHATSAPP_OTP_TEMPLATE_NAME', ''),    // modèle de catégorie « Authentication » (fr et en)
    API_VERSION: env('WHATSAPP_API_VERSION', 'v21.0'),
    API_BASE: env('WHATSAPP_API_BASE', 'https://graph.facebook.com'), // adresse de l'API (proxy ou tests)
  },
  // fournisseur Twilio (OTP_PROVIDER=twilio) : compte, expéditeur WhatsApp et modèles Content (un par langue)
  TWILIO: {
    ACCOUNT_SID: env('TWILIO_ACCOUNT_SID', ''),             // AC… (console Twilio)
    AUTH_TOKEN: env('TWILIO_AUTH_TOKEN', ''),               // secret
    WHATSAPP_FROM: env('TWILIO_WHATSAPP_FROM', ''),         // numéro expéditeur WhatsApp enregistré, ex. +2250566544343
    CONTENT_SID: { fr: env('TWILIO_OTP_CONTENT_SID_FR', ''), en: env('TWILIO_OTP_CONTENT_SID_EN', '') }, // HX… (whatsapp/authentication)
  },
  // codes par e-mail (inscription, connexion) : API Resend (resend.com), domaine expéditeur vérifié
  EMAIL: {
    RESEND_API_KEY: env('RESEND_API_KEY', ''),              // secret (re_…)
    FROM: env('MAIL_FROM', ''),                             // ex. « Ménagère Pro <codes@menagerepro.ci> »
  },
  // connexion avec Google (Google Identity Services) : identifiant client OAuth « Application Web »
  GOOGLE_CLIENT_ID: env('GOOGLE_CLIENT_ID', ''),
  APP_SESSION_DAYS: +env('APP_SESSION_DAYS', 90),          // durée d'une session de l'application (jours)
  OTP_TTL_MIN: +env('OTP_TTL_MIN', 5),                     // validité d'un code (minutes)
  OTP_MAX_TRIES: +env('OTP_MAX_TRIES', 5),                 // essais par code
  OTP_SENDS_PER_HOUR: +env('OTP_SENDS_PER_HOUR', 5),       // codes envoyés au même numéro par heure
  // opérateurs
  TOKEN_TTL_H: +env('TOKEN_TTL_H', 12),
  ADMIN_EMAIL: env('ADMIN_EMAIL', 'admin@menagerepro.ci'),
  ADMIN_PASSWORD: env('ADMIN_PASSWORD', ''),             // vide : généré et affiché au premier démarrage en développement seulement ; en production, aucun compte créé (backend/admin.js)
  NODE_ENV,
  // conformité : seuils de surveillance anti-blanchiment (francs CFA) et plafonds par niveau KYC
  AML: {
    SEUIL_COMMANDE: +env('AML_SEUIL_COMMANDE', 2000000),      // R1 : une opération au-dessus du seuil
    FRACTION_N: +env('AML_FRACTION_N', 3),                     // R2 : n opérations sous le seuil en 24 h…
    FRACTION_PART: +env('AML_FRACTION_PART', 0.5),             // … chacune ≥ 50 % du seuil, total ≥ seuil
    VELOCITE_N: +env('AML_VELOCITE_N', 10),                    // R3 : plus de n opérations en 24 h
    PLAFONDS: {                                                // R4 : plafonds par niveau (commande / mois)
      menage: { 1: { commande: +env('KYC_N1_COMMANDE', 500000), mois: +env('KYC_N1_MOIS', 1000000) }, 2: { commande: +env('KYC_N2_COMMANDE', 2000000), mois: +env('KYC_N2_MOIS', 6000000) }, 3: { commande: 5000000, mois: 15000000 } },
    },
    SANCTIONS_FILE: env('SANCTIONS_FILE', path.join(__dirname, 'sanctions.json')),
  },
};
