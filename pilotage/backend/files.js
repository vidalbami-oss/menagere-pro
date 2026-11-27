/* Pièces téléversées par l'application (photos, PDF, vidéo de la moto).
   POST /api/uploads?ref=<référence dossier>&label=<libellé>   corps = fichier brut, Content-Type = type du fichier
   GET  /api/files/<id>?exp=<ms>&sig=<hmac>                    lien signé (HQ), lecture partielle (Range) pour la vidéo */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cfg = require('./config');
const { get, run } = require('./db');

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic', 'application/pdf': '.pdf', 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' };

function upload(req, res, url, send) {
  const mime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED[mime]) return send(res, 415, { ok: false, error: 'type de fichier refusé' });
  const max = cfg.MAX_UPLOAD_MB * 1048576;
  if (+req.headers['content-length'] > max) return send(res, 413, { ok: false, error: 'fichier trop lourd' });
  const id = 'F-' + crypto.randomBytes(10).toString('hex');
  const file = path.join(cfg.UPLOAD_DIR, id + ALLOWED[mime]);
  const out = fs.createWriteStream(file, { flags: 'wx', mode: 0o600 });
  const hash = crypto.createHash('sha256');
  let size = 0, failed = false;
  req.on('data', (c) => {
    size += c.length;
    if (size > max && !failed) { failed = true; req.unpipe(out); out.destroy(); fs.unlink(file, () => {}); send(res, 413, { ok: false, error: 'fichier trop lourd' }); req.resume(); return; }
    hash.update(c);
  });
  req.pipe(out);
  out.on('finish', () => {
    if (failed) return;
    if (!size) { fs.unlink(file, () => {}); return send(res, 400, { ok: false, error: 'fichier vide' }); }
    const label = String(url.searchParams.get('label') || 'Pièce').slice(0, 80), ref = String(url.searchParams.get('ref') || '').slice(0, 80) || null;
    run('INSERT INTO fichiers (id, dossier_ref, label, mime, taille, sha256, chemin, created_at) VALUES (?,?,?,?,?,?,?,?)', id, ref, label, mime, size, hash.digest('hex'), path.basename(file), Date.now());
    send(res, 201, { ok: true, id, size, mime });
  });
  out.on('error', () => { if (!failed) { failed = true; send(res, 500, { ok: false, error: 'écriture impossible' }); } });
}

function serve(req, res, id) {
  const f = get('SELECT * FROM fichiers WHERE id = ?', id);
  if (!f) { res.writeHead(404); return res.end(); }
  const file = path.join(cfg.UPLOAD_DIR, path.basename(f.chemin));
  let stat; try { stat = fs.statSync(file); } catch (_) { res.writeHead(404); return res.end(); }
  const headers = { 'Content-Type': f.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': `inline; filename="${f.id}${path.extname(file)}"` };
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) {
    const start = m[1] ? +m[1] : stat.size - +m[2], end = m[1] && m[2] ? Math.min(+m[2], stat.size - 1) : stat.size - 1;
    if (start > end || start < 0) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); return res.end(); }
    res.writeHead(206, Object.assign(headers, { 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 }));
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, Object.assign(headers, { 'Content-Length': stat.size }));
  fs.createReadStream(file).pipe(res);
}

module.exports = { upload, serve, ALLOWED };
