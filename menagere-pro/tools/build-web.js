/* Construit la version web à héberger et les fichiers à télécharger.
   node tools/build-web.js
   Produit, à côté du dossier menagere-pro :
   - Menagere-Pro-Web/            le site prêt à mettre en ligne (Vercel, ou tout hébergement HTTPS statique)
       telecharger/Menagere-Pro.apk                 l'APK Android (menagere-pro-android/release/, rafraîchi depuis ../Menagere-Pro.apk)
       telecharger/Menagere-Pro-Ordinateur.zip      la version hors ligne pour ordinateur
   - Menagere-Pro-Web.zip         le même site, compressé (copie ou hébergement manuel)
   En ligne : Vercel lance ce script à chaque envoi sur main (../vercel.json) et publie Menagere-Pro-Web/.
   Jamais copiés : tools/ (dont la clé privée VAPID tools/.push), notes internes, fichiers de dev. */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SRC = path.join(__dirname, '..');
const OUT_ROOT = path.join(SRC, '..');
const WEB = path.join(OUT_ROOT, 'Menagere-Pro-Web');
const TMP = path.join(OUT_ROOT, '.build-web-tmp');
const APP_SKIP = new Set(['tools', 'README.md', 'LISEZMOI.txt', 'SONNERIE-PUSH.md', 'MOTION.md', 'Lancer Menagere Pro.bat']);

function copyDir(a, b, skip = new Set()) {
  fs.mkdirSync(b, { recursive: true });
  for (const e of fs.readdirSync(a, { withFileTypes: true })) {
    if (skip.has(e.name) || e.name.startsWith('.')) continue;
    const s = path.join(a, e.name), d = path.join(b, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}
// ZIP écrit en Node (deflate), chemins « / », sans dépendre d'un outil du système (Windows, macOS, Linux/Vercel)
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function zip(dir, out, flat = false) {
  fs.rmSync(out, { force: true });
  const files = [];
  (function walk(d, rel) {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const r = rel ? rel + '/' + e.name : e.name;
      e.isDirectory() ? walk(path.join(d, e.name), r) : files.push([path.join(d, e.name), r]);
    }
  })(dir, flat ? '' : path.basename(dir));
  const parts = [], central = []; let off = 0;
  const t = new Date(), dt = ((t.getFullYear() - 1980) << 25 | (t.getMonth() + 1) << 21 | t.getDate() << 16 | t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1) >>> 0;
  for (const [abs, rel] of files) {
    const raw = fs.readFileSync(abs), def = zlib.deflateRawSync(raw, { level: 9 });
    const store = def.length >= raw.length, data = store ? raw : def, name = Buffer.from(rel, 'utf8'), crc = crc32(raw);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(store ? 0 : 8, 8);
    h.writeUInt32LE(dt, 10); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(store ? 0 : 8, 10);
    c.writeUInt32LE(dt, 12); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, name, data); central.push(c, name); off += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  fs.writeFileSync(out, Buffer.concat([...parts, cd, end]));
}
const size = (f) => (fs.statSync(f).size / 1048576).toFixed(1) + ' Mo';

fs.rmSync(WEB, { recursive: true, force: true });
fs.rmSync(TMP, { recursive: true, force: true });

// 1. le site
copyDir(SRC, WEB, APP_SKIP);

// 2. version hors ligne pour ordinateur : l'appli + le petit serveur local + le lanceur Windows
const OFF = path.join(TMP, 'Menagere-Pro');
copyDir(SRC, OFF, APP_SKIP);
fs.mkdirSync(path.join(OFF, 'tools'), { recursive: true });
fs.copyFileSync(path.join(SRC, 'tools', 'serve.js'), path.join(OFF, 'tools', 'serve.js'));
for (const f of ['Lancer Menagere Pro.bat', 'LISEZMOI.txt']) if (fs.existsSync(path.join(SRC, f))) fs.copyFileSync(path.join(SRC, f), path.join(OFF, f));
const DL = path.join(WEB, 'telecharger');
fs.mkdirSync(DL, { recursive: true });
zip(OFF, path.join(DL, 'Menagere-Pro-Ordinateur.zip'));

// 3. APK Android, s'il a été construit (menagere-pro-android : npm run apk, copié en ../Menagere-Pro.apk)
//    L'APK publié vient de menagere-pro-android/release/ (suivi par Git, donc présent lors de la construction sur Vercel).
//    En local, un APK plus récent dans ../Menagere-Pro.apk y est d'abord recopié : commiter ensuite release/.
const APK_BUILT = path.join(OUT_ROOT, 'Menagere-Pro.apk');
const APK = path.join(OUT_ROOT, 'menagere-pro-android', 'release', 'Menagere-Pro.apk');
if (fs.existsSync(APK_BUILT) && (!fs.existsSync(APK) || fs.statSync(APK_BUILT).mtimeMs > fs.statSync(APK).mtimeMs + 1000)) {
  fs.mkdirSync(path.dirname(APK), { recursive: true });
  fs.copyFileSync(APK_BUILT, APK);
  console.log('APK rafraîchi dans menagere-pro-android/release/ (à commiter)');
}
if (fs.existsSync(APK)) fs.copyFileSync(APK, path.join(DL, 'Menagere-Pro.apk'));
else console.warn('! APK absent : la page de téléchargement masquera le bouton APK.');

// 4. réglages d'hébergement
// politique de sécurité : aucun script en ligne ni externe, pas d'intégration dans un cadre (mêmes valeurs que ../vercel.json)
const CSP = "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; frame-src https://accounts.google.com/gsi/; img-src 'self' data: blob: https://*.googleusercontent.com; media-src 'self' data: blob:; font-src 'self'; connect-src 'self' https: data: blob:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const SEC = [
  {
    "key": "Content-Security-Policy",
    "value": "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; frame-src https://accounts.google.com/gsi/; img-src 'self' data: blob: https://*.googleusercontent.com; media-src 'self' data: blob:; font-src 'self'; connect-src 'self' https: data: blob:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
  },
  {
    "key": "X-Frame-Options",
    "value": "DENY"
  },
  {
    "key": "X-Content-Type-Options",
    "value": "nosniff"
  },
  {
    "key": "Referrer-Policy",
    "value": "strict-origin-when-cross-origin"
  },
  {
    "key": "Permissions-Policy",
    "value": "camera=(self), microphone=(self), geolocation=(self), payment=()"
  }
];
const HEADERS = `/sw.js
  Cache-Control: no-cache
/manifest.webmanifest
  Content-Type: application/manifest+json
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/telecharger/*.apk
  Content-Type: application/vnd.android.package-archive
  Content-Disposition: attachment
/telecharger/*.zip
  Content-Disposition: attachment
/*
${SEC.map((h) => '  ' + h.key + ': ' + h.value).join('\n')}
`;
fs.writeFileSync(path.join(WEB, '_headers'), HEADERS); // Netlify, Cloudflare Pages
fs.writeFileSync(path.join(WEB, '.nojekyll'), '');      // GitHub Pages
fs.writeFileSync(path.join(WEB, 'vercel.json'), JSON.stringify({
  headers: [
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    { source: '/manifest.webmanifest', headers: [{ key: 'Content-Type', value: 'application/manifest+json' }] },
    { source: '/telecharger/(.*)\\.apk', headers: [{ key: 'Content-Type', value: 'application/vnd.android.package-archive' }, { key: 'Content-Disposition', value: 'attachment' }] },
    { source: '/telecharger/(.*)\\.zip', headers: [{ key: 'Content-Disposition', value: 'attachment' }] },
    { source: '/(.*)', headers: SEC },
  ],
}, null, 2));
fs.writeFileSync(path.join(WEB, 'LISEZMOI-HEBERGEMENT.txt'), `MÉNAGÈRE PRO — VERSION WEB À METTRE EN LIGNE
==============================================

Ce dossier est le site complet. Il doit être servi en HTTPS pour que l'application
s'installe sur les téléphones (PWA) et fonctionne hors connexion.

En ligne : https://menagere-pro.vercel.app (Vercel, mis à jour à chaque envoi sur main)

Mise en ligne rapide (gratuite) :
- Netlify : https://app.netlify.com/drop  → glisser le dossier Menagere-Pro-Web (ou le ZIP).
- Vercel  : « vercel deploy » dans ce dossier.
- GitHub Pages : publier ce dossier (le fichier .nojekyll est déjà présent).
- Votre serveur : copier le dossier ; servir sw.js et index.html sans cache.

Pages :
- /                    l'application (« Qui es-tu ? » à l'ouverture)
- /telecharger.html    page de téléchargement : installer (Android, iPhone, ordinateur),
                       APK Android, version hors ligne pour ordinateur, lien à partager
- /telecharger/        fichiers : Menagere-Pro.apk, Menagere-Pro-Ordinateur.zip

Avant la production : renseigner js/config.js (DiddiSend via proxy serveur, SMS, centre de
pilotage, serveur Push). Laissées vides, ces options restent en mode démonstration.
`);

fs.rmSync(TMP, { recursive: true, force: true });

// 5. le site compressé (glisser-déposer sur Netlify Drop)
const WEBZIP = path.join(OUT_ROOT, 'Menagere-Pro-Web.zip');
if (!process.env.NETLIFY && !process.env.VERCEL && !process.env.CI) zip(WEB, WEBZIP, true); // inutile sur Netlify : le dossier est publié directement // fichiers à la racine : index.html servi directement par l'hébergeur

let n = 0; (function count(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? count(path.join(d, e.name)) : n++; })(WEB);
console.log(`Menagere-Pro-Web/ : ${n} fichiers`);
for (const f of fs.readdirSync(DL)) console.log(`  telecharger/${f} · ${size(path.join(DL, f))}`);
if (fs.existsSync(WEBZIP) && !process.env.NETLIFY && !process.env.VERCEL && !process.env.CI) console.log(`Menagere-Pro-Web.zip · ${size(WEBZIP)}`);
