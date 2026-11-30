/* Construit l'interface HQ seule, pour un hébergement statique (Vercel) : node tools/build-front.js
   Copie dans public-hq/ uniquement la coquille de l'application (HTML, JS, CSS, images, manifeste, service worker).
   Jamais copiés : server.js, backend/, data/, .env, documentation interne.
   HQ_API_URL (variable d'environnement du projet Vercel) = adresse du serveur HQ, ex. https://menagere-pro-hq.onrender.com
   Vide : l'interface s'ouvre en mode démonstration (données simulées, rien n'est enregistré). */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..');
const OUT = path.join(SRC, 'public-hq');
const KEEP = ['index.html', 'manifest.webmanifest', 'sw.js', 'js', 'css', 'assets'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const k of KEEP) {
  const s = path.join(SRC, k); if (!fs.existsSync(s)) continue;
  fs.cpSync(s, path.join(OUT, k), { recursive: true });
}

// adresse du serveur : https obligatoire (sauf localhost), sans barre finale
const api = String(process.env.HQ_API_URL || '').trim().replace(/\/+$/, '');
if (api && !/^https:\/\//.test(api) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(api)) {
  console.error(`HQ_API_URL doit commencer par https:// (reçu : ${api})`); process.exit(1);
}
const cfgFile = path.join(OUT, 'js', 'config.js');
let cfg = fs.readFileSync(cfgFile, 'utf8');
const before = cfg;
cfg = cfg.replace(/relay: [^\n]*,/, `relay: ${api ? JSON.stringify(api) : 'null'}, // fixé par tools/build-front.js (HQ_API_URL)`);
if (cfg === before) { console.error('js/config.js : ligne « relay » introuvable'); process.exit(1); }
// version publiée : jamais de données fictives (pas de simulation, pas de mode démo de repli)
cfg = cfg.replace(/simulation: true,/, 'simulation: false,').replace(/allowDemo: true,/, 'allowDemo: false,');
if (!/allowDemo: false,/.test(cfg)) { console.error('js/config.js : allowDemo introuvable'); process.exit(1); }
fs.writeFileSync(cfgFile, cfg);

let n = 0; (function count(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? count(path.join(d, e.name)) : n++; })(OUT);
console.log(`public-hq/ : ${n} fichiers · serveur : ${api || 'aucun (écran « serveur indisponible », aucune donnée fictive)'}`);
