/* Copies the web app (../menagere-pro) into www/ for Capacitor, without the dev tools. */
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', '..', 'menagere-pro');
const dst = path.join(__dirname, '..', 'www');
// tools/ contient aussi la clé privée VAPID (tools/.push) : jamais dans l'APK
const skip = new Set(['tools', 'README.md', 'LISEZMOI.txt', 'SONNERIE-PUSH.md', 'Lancer Menagere Pro.bat']);
fs.rmSync(dst, { recursive: true, force: true });
(function copy(a, b) {
  fs.mkdirSync(b, { recursive: true });
  for (const e of fs.readdirSync(a, { withFileTypes: true })) {
    if (a === src && skip.has(e.name)) continue;
    const s = path.join(a, e.name), d = path.join(b, e.name);
    e.isDirectory() ? copy(s, d) : fs.copyFileSync(s, d);
  }
})(src, dst);
console.log('www/ prêt depuis', src);
