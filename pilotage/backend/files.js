/* Pièces téléversées par l'application (photos, PDF, vidéo de la moto).
   Stockage privé : Vercel Blob en accès « private » (BLOB_READ_WRITE_TOKEN), sinon disque local (DATA_DIR/uploads).
   Le chemin d'une pièce dans le stockage est aléatoire et n'est jamais envoyé au navigateur : la seule façon de la lire
   est le lien signé du HQ (GET /api/files/<id>?exp=&sig=), qui relit le contenu côté serveur.

   Envoi (clé application X-App-Key) :
     POST /api/uploads?ref=<dossier>&label=<libellé>[&size=<taille totale>]   corps = fichier entier ou 1er morceau
     POST /api/uploads/<id>?part=<n>                                          corps = morceau n (1, 2, …)
   Une requête vers une fonction Vercel est limitée à 4,5 Mo : l'application découpe les fichiers plus lourds
   (vidéo de la moto) en morceaux de CHUNK_MB. La pièce n'est lisible qu'une fois tous les octets reçus.
   Quotas : taille par type, espace total (UPLOAD_QUOTA_MB), volume par IP sur 24 h (UPLOAD_IP_DAILY_MB). */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cfg = require('./config');
const { get, all, run, tx } = require('./db');

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic', 'application/pdf': '.pdf', 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' };
const MB = 1048576;
const CHUNK_MAX = cfg.VERCEL ? 4.4 * MB : Infinity; // corps maximal d'une requête (morceau)
const BLOB = !!cfg.BLOB_TOKEN;

// taille maximale par type : la vidéo de la moto garde MAX_UPLOAD_MB, photos et PDF beaucoup moins
const maxFor = (mime) => (mime.startsWith('video/') ? cfg.MAX_UPLOAD_MB : mime === 'application/pdf' ? Math.min(cfg.UPLOAD_MAX_PDF_MB, cfg.MAX_UPLOAD_MB) : Math.min(cfg.UPLOAD_MAX_IMAGE_MB, cfg.MAX_UPLOAD_MB)) * MB;
const usedBytes = async () => (await get('SELECT COALESCE(SUM(taille), 0) AS n FROM fichiers')).n;
// volume téléversé par IP sur 24 h glissantes (compteur du bouclier, en base)
const ipBytes = async (ip) => (await get('SELECT COALESCE(SUM(n), 0) AS n FROM security_hits WHERE cle = ? AND at > ?', 'upbytes:' + ip, Date.now() - 86400e3)).n;
const addIpBytes = (ip, n) => run('INSERT INTO security_hits (cle, at, n) VALUES (?,?,?)', 'upbytes:' + ip, Date.now(), n);

/* ---------- Stockage ---------- */
const store = BLOB ? (() => {
  const blob = require('@vercel/blob');
  const opt = { token: cfg.BLOB_TOKEN };
  return {
    kind: 'blob',
    async put(key, buf, mime) { await blob.put(key, buf, Object.assign({ access: 'private', contentType: mime, addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 60 }, opt)); },
    async read(key) {
      const r = await blob.get(key, Object.assign({ access: 'private', useCache: false }, opt));
      if (!r || r.statusCode !== 200 || !r.stream) throw Object.assign(new Error('pièce absente du stockage'), { code: 'ENOENT' });
      return Buffer.from(await new Response(r.stream).arrayBuffer());
    },
    async del(keys) { if (keys.length) await blob.del(keys, opt); },
  };
})() : {
  kind: 'disque',
  async put(key, buf) { await fs.promises.writeFile(path.join(cfg.UPLOAD_DIR, path.basename(key)), buf, { flag: 'wx', mode: 0o600 }); },
  read: (key) => fs.promises.readFile(path.join(cfg.UPLOAD_DIR, path.basename(key))),
  async del(keys) { for (const k of keys) await fs.promises.unlink(path.join(cfg.UPLOAD_DIR, path.basename(k))).catch((e) => { if (e.code !== 'ENOENT') throw e; }); },
};
// chemin privé et imprévisible : jamais déduit de l'identifiant public
const keyFor = (id, n) => store.kind === 'blob' ? `${cfg.BLOB_PREFIX}pieces/${id}/${n}-${crypto.randomBytes(16).toString('hex')}` : `${id}.${n}.${crypto.randomBytes(8).toString('hex')}.part`;

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(Object.assign(new Error('fichier trop lourd'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
const out = (code, body) => ({ code, body });

/** upload(req, url, ip, onQuota, id?) → { code, body } — onQuota(motif) signale un dépassement de quota au bouclier */
async function upload(req, url, ip = '', onQuota = async () => {}, partId = null) {
  const mime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED[mime]) return out(415, { ok: false, error: 'type de fichier refusé' });
  const max = maxFor(mime), announced = +req.headers['content-length'] || 0;
  if (announced > CHUNK_MAX) return out(413, { ok: false, error: `morceau trop lourd (${Math.floor(CHUNK_MAX / MB * 10) / 10} Mo au plus par envoi)` });

  /* --- morceau suivant d'une pièce déjà commencée --- */
  if (partId) {
    const n = Math.floor(+url.searchParams.get('part'));
    const f = await get('SELECT * FROM fichiers WHERE id = ?', partId);
    if (!f || f.complet || f.mime !== mime) return out(404, { ok: false, error: 'pièce introuvable ou déjà complète' });
    if (Date.now() - f.created_at > 6 * 3600e3) return out(410, { ok: false, error: 'envoi expiré, recommence' });
    const got = await get('SELECT COUNT(*) AS n, COALESCE(SUM(taille), 0) AS octets FROM fichier_parts WHERE fichier_id = ?', f.id);
    if (n !== got.n) return out(409, { ok: false, error: `morceau ${got.n} attendu`, next: got.n, received: got.octets });
    if (got.octets + announced > f.taille) return out(413, { ok: false, error: 'plus d’octets que la taille annoncée' });
    if (await ipBytes(ip) + announced > cfg.UPLOAD_IP_DAILY_MB * MB) { await onQuota(`plus de ${cfg.UPLOAD_IP_DAILY_MB} Mo téléversés en 24 h`); return out(429, { ok: false, error: 'trop de fichiers envoyés aujourd’hui' }); }
    const buf = await readBody(req, Math.min(CHUNK_MAX, f.taille - got.octets));
    if (!buf.length) return out(400, { ok: false, error: 'morceau vide' });
    return savePart(f, n, buf, ip, got.octets);
  }

  /* --- nouvelle pièce : fichier entier, ou premier morceau si size > corps --- */
  const total = +url.searchParams.get('size') || announced;
  if (total > max) return out(413, { ok: false, error: 'fichier trop lourd' });
  if (await usedBytes() + total > cfg.UPLOAD_QUOTA_MB * MB) { await onQuota('quota de stockage des pièces atteint'); return out(507, { ok: false, error: 'stockage plein, réessaie plus tard' }); }
  if (await ipBytes(ip) + Math.min(total, announced || total) > cfg.UPLOAD_IP_DAILY_MB * MB) { await onQuota(`plus de ${cfg.UPLOAD_IP_DAILY_MB} Mo téléversés en 24 h`); return out(429, { ok: false, error: 'trop de fichiers envoyés aujourd’hui' }); }
  const buf = await readBody(req, Math.min(CHUNK_MAX, total || max));
  if (!buf.length) return out(400, { ok: false, error: 'fichier vide' });
  const size = total && total >= buf.length ? total : buf.length;
  const id = 'F-' + crypto.randomBytes(10).toString('hex');
  const label = String(url.searchParams.get('label') || 'Pièce').slice(0, 80), ref = String(url.searchParams.get('ref') || '').slice(0, 80) || null;
  await run('INSERT INTO fichiers (id, dossier_ref, label, mime, taille, sha256, chemin, complet, ip, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)', id, ref, label, mime, size, '', store.kind, 0, String(ip).slice(0, 64), Date.now());
  return savePart({ id, mime, taille: size }, 0, buf, ip, 0);
}

async function savePart(f, n, buf, ip, before) {
  const key = keyFor(f.id, n), sha = crypto.createHash('sha256').update(buf).digest('hex');
  try { await store.put(key, buf, f.mime); } catch (e) { console.error('[fichiers] écriture impossible', f.id, e.message); return out(500, { ok: false, error: 'écriture impossible' }); }
  await addIpBytes(ip, buf.length);
  try { await run('INSERT INTO fichier_parts (fichier_id, n, taille, sha256, cle) VALUES (?,?,?,?,?)', f.id, n, buf.length, sha, key); }
  catch (_) { await store.del([key]).catch(() => {}); return out(409, { ok: false, error: 'morceau déjà reçu' }); }
  const received = before + buf.length, complete = received >= f.taille;
  if (complete) {
    // une seule pièce : SHA-256 du contenu ; plusieurs morceaux : SHA-256 des empreintes des morceaux, dans l'ordre
    const parts = await all('SELECT sha256 FROM fichier_parts WHERE fichier_id = ? ORDER BY n', f.id);
    const digest = parts.length === 1 ? parts[0].sha256 : crypto.createHash('sha256').update(parts.map((p) => p.sha256).join('')).digest('hex');
    await run('UPDATE fichiers SET complet = 1, taille = ?, sha256 = ? WHERE id = ?', received, digest, f.id);
  }
  return out(complete && n === 0 ? 201 : 200, { ok: true, id: f.id, size: f.taille, mime: f.mime, received, complete, next: complete ? null : n + 1 });
}

/* Lecture d'une pièce (lien signé déjà vérifié), avec lecture partielle (Range) pour la vidéo. */
async function serve(req, res, id) {
  const f = await get('SELECT * FROM fichiers WHERE id = ? AND complet = 1', id);
  if (!f) { res.writeHead(404); return res.end(); }
  const parts = await all('SELECT n, taille, cle FROM fichier_parts WHERE fichier_id = ? ORDER BY n', id);
  const size = parts.reduce((s, p) => s + p.taille, 0);
  const headers = { 'Content-Type': f.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': `inline; filename="${f.id}${ALLOWED[f.mime] || ''}"` };
  let start = 0, end = size - 1, code = 200;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) {
    start = m[1] ? +m[1] : size - +m[2]; end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (start > end || start < 0) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
    code = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = end - start + 1;
  let pos = 0, began = false;
  try {
    for (const p of parts) {
      const a = pos, b = pos + p.taille - 1; pos += p.taille;
      if (b < start || a > end) continue;
      const buf = await store.read(p.cle);
      if (!began) { res.writeHead(code, headers); began = true; }
      res.write(buf.subarray(Math.max(0, start - a), Math.min(p.taille, end - a + 1)));
    }
    if (!began) res.writeHead(code, headers);
    res.end();
  } catch (e) {
    console.error('[fichiers] lecture impossible', id, e.message);
    if (!began) { res.writeHead(e.code === 'ENOENT' ? 404 : 502); } return res.end();
  }
}

/* Purge : une pièce jamais rattachée (pas de dossier, ni boutique, article, livreur ou dossier KYC qui la cite),
   ou jamais terminée, est supprimée après UPLOAD_ORPHAN_H heures, avec ses morceaux dans le stockage.
   Disque local : les fichiers absents de la base (envoi interrompu) sont aussi supprimés. Lancée par la maintenance. */
async function purgeOrphans(now = Date.now()) {
  const limit = now - cfg.UPLOAD_ORPHAN_H * 3600e3;
  const orphans = await all(`SELECT id FROM fichiers f WHERE f.created_at < ? AND (f.complet = 0 OR (
        (f.dossier_ref IS NULL OR NOT EXISTS (SELECT 1 FROM dossiers d WHERE d.id = f.dossier_ref))
        AND NOT EXISTS (SELECT 1 FROM boutiques WHERE photo_file_id = f.id)
        AND NOT EXISTS (SELECT 1 FROM articles WHERE photo_file_id = f.id)
        AND NOT EXISTS (SELECT 1 FROM livreurs WHERE video_file_id = f.id)
        AND NOT EXISTS (SELECT 1 FROM kyc k WHERE k.fichiers LIKE '%"' || f.id || '"%')))`, limit);
  let removed = 0, bytes = 0;
  for (const f of orphans) {
    const parts = await all('SELECT cle, taille FROM fichier_parts WHERE fichier_id = ?', f.id);
    try { await store.del(parts.map((p) => p.cle)); } catch (e) { console.error('[fichiers] suppression impossible', f.id, e.message); continue; }
    await tx(async () => { await run('DELETE FROM fichier_parts WHERE fichier_id = ?', f.id); await run('DELETE FROM fichiers WHERE id = ?', f.id); });
    bytes += parts.reduce((s, p) => s + p.taille, 0); removed++;
  }
  if (store.kind === 'disque' && fs.existsSync(cfg.UPLOAD_DIR)) {
    const known = new Set((await all('SELECT cle FROM fichier_parts')).map((p) => path.basename(p.cle)));
    for (const name of fs.readdirSync(cfg.UPLOAD_DIR)) {
      if (known.has(name)) continue;
      const file = path.join(cfg.UPLOAD_DIR, name);
      try { const st = fs.statSync(file); if (st.isFile() && st.mtimeMs < limit) { bytes += st.size; fs.unlinkSync(file); removed++; } } catch (e) { console.error('[fichiers] nettoyage impossible', name, e.message); }
    }
  }
  if (removed) console.log(`[fichiers] purge : ${removed} pièce(s) orpheline(s) supprimée(s), ${(bytes / MB).toFixed(1)} Mo libérés`);
  return { removed, bytes };
}

module.exports = { upload, serve, purgeOrphans, usedBytes, ALLOWED, store: () => store.kind, CHUNK_MAX };
