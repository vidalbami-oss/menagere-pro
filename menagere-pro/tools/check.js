/* Validates screen data: syntax, duplicate ids, missing data-go targets, missing local assets.
   Usage: node tools/check.js [file-filter]   (run from the menagere-pro folder) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const base = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(data\/[^"]+)"/g)].map((m) => m[1]);
const filter = process.argv[2];

const ctx = { window: {}, console };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(base, 'js/core.js'), 'utf8'), ctx);
const MP = ctx.MP;
const origin = {};
let errors = 0;

for (const f of files) {
  const src = fs.readFileSync(path.join(base, f), 'utf8');
  const before = {};
  for (const s in MP.screens) before[s] = new Set(Object.keys(MP.screens[s]));
  const add = MP.add;
  MP.add = (space, defs) => {
    for (const id of Object.keys(defs)) {
      const key = space + ':' + id;
      if (origin[key]) { console.log(`DUPLICATE ${key} in ${f} (already in ${origin[key]})`); errors++; }
      origin[key] = f;
    }
    add(space, defs);
  };
  try { vm.runInContext(src, ctx, { filename: f }); } catch (e) { console.log(`SYNTAX/RUNTIME ERROR in ${f}: ${e.message}`); errors++; }
  MP.add = add;
}

let total = 0;
for (const space in MP.screens) {
  for (const id in MP.screens[space]) {
    total++;
    const sc = MP.screens[space][id];
    const f = origin[space + ':' + id];
    if (filter && !f.includes(filter)) continue;
    const parts = ['html', 'actions', 'modal', 'headerHtml'].map((k) => (typeof sc[k] === 'function' ? sc[k](sc) : sc[k] || '')).join('\n');
    const gos = [...parts.matchAll(/data-(?:go|auto-go)="([^"]+)"/g)].map((m) => m[1]);
    if (sc.back) gos.push(sc.back.go);
    for (const g of gos) {
      if (g === 'back' || g === 'hub') continue;
      let s = space, t = g;
      if (g.includes(':')) [s, t] = g.split(':');
      if (!MP.screens[s] || !MP.screens[s][t]) { console.log(`MISSING TARGET ${space}:${id} -> ${g}   (${f})`); errors++; }
    }
    for (const m of parts.matchAll(/src="([^"]+)"/g)) {
      const p = m[1];
      if (/^https?:/.test(p)) { console.log(`REMOTE ASSET ${space}:${id} -> ${p}`); errors++; continue; }
      if (!fs.existsSync(path.join(base, p))) { console.log(`MISSING ASSET ${space}:${id} -> ${p}`); errors++; }
    }
    if (parts.includes('figma.com/api')) { console.log(`FIGMA URL LEFT ${space}:${id}`); errors++; }
  }
}
const counts = Object.entries(MP.screens).map(([s, o]) => `${s}=${Object.keys(o).length}`).join(' ');
console.log(`\n${total} screens (${counts}) · ${errors} problem(s)`);
