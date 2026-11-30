/* Construit l'interface HQ publiée sur Vercel : node tools/build-front.js (commande de construction du projet).
   Copie dans public-hq/ uniquement la coquille de l'application (HTML, JS, CSS, images, manifeste, service worker).
   Jamais copiés : server.js, backend/, api/, data/, .env, documentation interne.
   L'API est servie par le même projet (fonction api/index.js sous /api/*) : l'interface l'appelle sur sa propre
   origine (relay: ''), par sondage (transport 'poll'), sans données fictives (allowDemo et simulation à false). */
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

const cfgFile = path.join(OUT, 'js', 'config.js');
const before = fs.readFileSync(cfgFile, 'utf8');
const cfg = before
  .replace(/relay: [^\n]*,/, "relay: '', // même origine : API du projet Vercel (tools/build-front.js)")
  .replace(/transport: '[a-z]+',/, "transport: 'poll',")
  // version publiée : jamais de données fictives (pas de simulation, pas de mode démo de repli)
  .replace(/simulation: true,/, 'simulation: false,')
  .replace(/allowDemo: true,/, 'allowDemo: false,');
for (const must of ["relay: '',", "transport: 'poll',", 'simulation: false,', 'allowDemo: false,']) {
  if (!cfg.includes(must)) { console.error(`js/config.js : « ${must} » introuvable après transformation`); process.exit(1); }
}
fs.writeFileSync(cfgFile, cfg);

let n = 0; (function count(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? count(path.join(d, e.name)) : n++; })(OUT);
console.log(`public-hq/ : ${n} fichiers · API sur la même origine (/api/*), sondage, aucune donnée fictive`);
