/* Supprime les données d'un test de bout en bout isolé : schéma PostgreSQL DB_SCHEMA et pièces Blob sous « <schéma>/ ».
   node tools/nettoyer-test.js
   Garde-fous : ne fait rien si DB_SCHEMA ne commence pas par « e2e_ », ni sur un déploiement Vercel de production
   (VERCEL_ENV=production). Le schéma de production (public) n'est jamais touché.
   Les variables de base de Neon étant « sensibles » (illisibles hors de Vercel), ce script peut tourner pendant la
   construction d'un déploiement de prévisualisation : commande de construction « node tools/nettoyer-test.js && … ». */
const SCHEMA = process.env.DB_SCHEMA || '';
const URL = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

(async () => {
  if (!/^e2e_[a-z0-9_]{1,40}$/.test(SCHEMA)) { console.log(`[nettoyage] DB_SCHEMA « ${SCHEMA} » : pas un schéma de test, rien à faire.`); return; }
  if (process.env.VERCEL_ENV === 'production') { console.log('[nettoyage] déploiement de production : rien à faire.'); return; }
  if (URL) {
    const { Client } = require('pg');
    const c = new Client({ connectionString: URL });
    await c.connect();
    const before = (await c.query('SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = $1', [SCHEMA])).rows[0].n;
    await c.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`);
    await c.end();
    console.log(`[nettoyage] schéma ${SCHEMA} supprimé (${before} tables).`);
  } else console.log('[nettoyage] aucune base configurée.');
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { list, del } = require('@vercel/blob');
    let cursor, n = 0;
    do {
      const r = await list({ prefix: SCHEMA + '/', cursor, limit: 1000, token: process.env.BLOB_READ_WRITE_TOKEN });
      if (r.blobs.length) { await del(r.blobs.map((b) => b.url), { token: process.env.BLOB_READ_WRITE_TOKEN }); n += r.blobs.length; }
      cursor = r.hasMore ? r.cursor : null;
    } while (cursor);
    console.log(`[nettoyage] ${n} pièce(s) supprimée(s) du stockage Blob (préfixe ${SCHEMA}/).`);
  }
})().catch((e) => { console.error('[nettoyage] échec :', e.message); process.exit(1); });
