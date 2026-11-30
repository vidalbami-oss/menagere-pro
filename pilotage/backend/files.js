/* Pièces téléversées par l'application (photos, PDF, vidéo de la moto).
   POST /api/uploads?ref=<référence dossier>&label=<libellé>   corps = fichier brut, Content-Type = type du fichier
   GET  /api/files/<id>?exp=<ms>&sig=<hmac>                    lien signé (HQ), lecture partielle (Range) pour la vidéo */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cfg = require('./config');
const { get, all, run } = require('./db');

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic', 'application/pdf': '.pdf', 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' };

const MB = 1048576;
// taille maximale par type : la vidéo de la moto garde MAX_UPLOAD_MB, photos et PDF beaucoup moins
const maxFor = (mime) => (mime.startsWith('video/') ? cfg.MAX_UPLOAD_MB : mime === 'application/pdf' ? Math.min(cfg.UPLOAD_MAX_PDF_MB, cfg.MAX_UPLOAD_MB) : Math.min(cfg.UPLOAD_MAX_IMAGE_MB, cfg.MAX_UPLOAD_MB)) * MB;
const usedBytes = () => get('SELECT COALESCE(SUM(taille), 0) AS n FROM fichiers').n;
// volume téléversé par IP sur 24 h glissantes (en mémoire)
const perIp = new Map();
function ipBytes(ip, add = 0) {
  const now = Date.now(), a = (perIp.get(ip) || []).filter((x) => now - x.at < 86400e3);
  if (add) a.push({ at: now, n: add });
  if (a.length) perIp.set(ip, a); else perIp.delete(ip);
  return a.reduce((s, x) => s + x.n, 0);
}

/** upload(req, res, url, send, ip, onQuota) — onQuota(motif) signale un dépassement de quota au bouclier */
function upload(req, res, url, send, ip = '', onQuota = () => {}) {
  const mime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED[mime]) return send(res, 415, { ok: false, error: 'type de fichier refusé' });
  const max = maxFor(mime), announced = +req.headers['content-length'] || 0;
  if (announced > max) return send(res, 413, { ok: false, error: 'fichier trop lourd' });
  if (usedBytes() + announced > cfg.UPLOAD_QUOTA_MB * MB) { onQuota('quota disque des pièces atteint'); return send(res, 507, { ok: false, error: 'stockage plein, réessaie plus tard' }); }
  if (ipBytes(ip) + announced > cfg.UPLOAD_IP_DAILY_MB * MB) { onQuota(`plus de ${cfg.UPLOAD_IP_DAILY_MB} Mo téléversés en 24 h`); return send(res, 429, { ok: false, error: 'trop de fichiers envoyés aujourd’hui' }); }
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
    ipBytes(ip, size);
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

/* Purge : une pièce jamais rattachée (pas de dossier, ni boutique, article, livreur ou dossier KYC qui la cite)
   est supprimée après UPLOAD_ORPHAN_H heures, ainsi que les fichiers du disque absents de la base
   (téléversement interrompu). Lancée au démarrage puis toutes les heures. */
function purgeOrphans(now = Date.now()) {
  const limit = now - cfg.UPLOAD_ORPHAN_H * 3600e3;
  const orphans = all(`SELECT id, chemin FROM fichiers f WHERE f.created_at < ?
      AND (f.dossier_ref IS NULL OR NOT EXISTS (SELECT 1 FROM dossiers d WHERE d.id = f.dossier_ref))
      AND NOT EXISTS (SELECT 1 FROM boutiques WHERE photo_file_id = f.id)
      AND NOT EXISTS (SELECT 1 FROM articles WHERE photo_file_id = f.id)
      AND NOT EXISTS (SELECT 1 FROM livreurs WHERE video_file_id = f.id)
      AND NOT EXISTS (SELECT 1 FROM kyc k, json_each(CASE WHEN json_valid(k.fichiers) THEN k.fichiers ELSE '{}' END) j WHERE j.value = f.id)`, limit);
  let removed = 0, bytes = 0;
  for (const f of orphans) {
    const file = path.join(cfg.UPLOAD_DIR, path.basename(f.chemin));
    try { bytes += fs.statSync(file).size; fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') { console.error('[fichiers] suppression impossible', f.id, e.message); continue; } }
    run('DELETE FROM fichiers WHERE id = ?', f.id); removed++;
  }
  const known = new Set(all('SELECT chemin FROM fichiers').map((f) => path.basename(f.chemin)));
  for (const name of fs.readdirSync(cfg.UPLOAD_DIR)) {
    if (known.has(name)) continue;
    const file = path.join(cfg.UPLOAD_DIR, name);
    try { const st = fs.statSync(file); if (st.isFile() && st.mtimeMs < limit) { bytes += st.size; fs.unlinkSync(file); removed++; } } catch (e) { console.error('[fichiers] nettoyage impossible', name, e.message); }
  }
  if (removed) console.log(`[fichiers] purge : ${removed} pièce(s) orpheline(s) supprimée(s), ${(bytes / MB).toFixed(1)} Mo libérés`);
  return { removed, bytes };
}
setInterval(() => { try { purgeOrphans(); } catch (e) { console.error('[fichiers] purge en échec :', e.message); } }, 3600e3).unref();

module.exports = { upload, serve, purgeOrphans, usedBytes, ALLOWED };
