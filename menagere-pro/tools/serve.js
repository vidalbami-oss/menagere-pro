/* Tiny static server: node tools/serve.js [port] [dossier]  →  http://localhost:5173
   dossier : par défaut l'appli ; ex. ../Menagere-Pro-Web pour tester la version web construite. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = process.argv[3] ? path.resolve(process.argv[3]) : path.join(__dirname, '..');
const port = +process.argv[2] || 5173;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.apk': 'application/vnd.android.package-archive', '.zip': 'application/zip', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Length': data.length });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => console.log(`Ménagère Pro → http://localhost:${port}`)); // cet ordinateur seulement, pas le réseau local
