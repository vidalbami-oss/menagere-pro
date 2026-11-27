/* Transforme les champs texte d'une ligne dont la valeur est longue (≥ 36 caractères)
   en zones de texte de 2 lignes, pour que le contenu ne soit plus coupé. */
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'data');
let total = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const p = path.join(dir, f);
  const src = fs.readFileSync(p, 'utf8');
  let n = 0;
  const out = src.replace(/<input((?:(?!\btype=)[^>])*?)\svalue="([^"]{36,})"([^>]*)>/g, (m, a, v, b) => {
    if (/type="(tel|search|email|number|date|time|password)"/.test(m)) return m;
    n++;
    return `<textarea${a.replace(/\sstyle="[^"]*"/, '')}${b.replace(/\sstyle="[^"]*"/, '')} rows="2" style="min-height:0;height:auto;resize:none">${v}</textarea>`;
  });
  if (n) { fs.writeFileSync(p, out); console.log(f, n); total += n; }
}
console.log('total', total);
