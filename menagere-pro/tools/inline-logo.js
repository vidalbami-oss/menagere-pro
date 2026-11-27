/* Generates js/logo-inline.js: the logo SVG as a string, with the mark and the
   wordmark split into groups so the intro (js/motion.js) can animate them. */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let s = fs.readFileSync(path.join(root, 'assets/logo.svg'), 'utf8');
s = s.replace(/\s(preserveAspectRatio|overflow|style)="[^"]*"/g, '').replace(/\sid="[^"]*"/g, '');
// Structure: <svg><g> <g>mark…</g> wordmark paths… </g></svg>
const markEnd = s.indexOf('</g>\n</g>') >= 0 ? s.indexOf('</g>\n</g>') + 9 : -1;
if (markEnd < 0) throw new Error('structure du logo inattendue');
const lastG = s.lastIndexOf('</g>');
const word = s.slice(markEnd, lastG);
let i = 0;
const letters = word.replace(/<path /g, () => `<path class="mp-l" style="--i:${i++}" `);
s = s.slice(0, markEnd).replace('<g>\n<g>', '<g>\n<g class="mp-mark">') + `<g class="mp-word">${letters}</g>` + s.slice(lastG);
s = s.replace('<svg ', '<svg class="mp-logo-svg" aria-label="Ménagère Pro" role="img" ');
fs.writeFileSync(path.join(root, 'js/logo-inline.js'),
  '/* Généré par tools/inline-logo.js — ne pas modifier à la main. */\nwindow.MP_LOGO_SVG = ' + JSON.stringify(s) + ';\n');
console.log('js/logo-inline.js :', i, 'lettres');
