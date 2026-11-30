/* Accès à la base PostgreSQL, en asynchrone.
   - Production (Vercel, Docker…) : DATABASE_URL ou POSTGRES_URL (Neon via le Marketplace Vercel), pilote « pg ».
   - Développement et tests (aucune URL) : PGlite, PostgreSQL compilé en WebAssembly, stocké dans DATA_DIR/pglite
     (ou en mémoire si DB_MEMORY=1). Même dialecte SQL partout : ce qui passe en local passe en production.
   Interface : all(sql, ...p) → lignes · get(sql, ...p) → 1re ligne · run(sql, ...p) → { changes, rows } · tx(async fn).
   Les paramètres s'écrivent « ? » (convertis en $1, $2… hors des chaînes SQL).
   Dans tx(), toutes les requêtes passent par la même connexion (AsyncLocalStorage) ; tx() imbriqué = même transaction.
   DB_SCHEMA (facultatif) : schéma PostgreSQL dédié, par exemple pour des tests isolés sur la base de production. */
const fs = require('fs');
const path = require('path');
const { AsyncLocalStorage } = require('async_hooks');
const cfg = require('./config');

const SCHEMA_VERSION = '2026-11-30.1';
const URL = cfg.DATABASE_URL;
const SCHEMA = cfg.DB_SCHEMA;
if (SCHEMA && !/^[a-z_][a-z0-9_]{0,40}$/.test(SCHEMA)) throw new Error('DB_SCHEMA invalide (lettres minuscules, chiffres, _)');

/* « ? » → $n, sauf dans les chaînes '…' et les identifiants "…" */
const cache = new Map();
function pg(sql) {
  let out = cache.get(sql); if (out) return out;
  let n = 0, q = null; out = '';
  for (const ch of sql) {
    if (q) { if (ch === q) q = null; out += ch; continue; }
    if (ch === "'" || ch === '"') { q = ch; out += ch; continue; }
    out += ch === '?' ? '$' + ++n : ch;
  }
  cache.set(sql, out); return out;
}

/* ---------- Pilote ---------- */
let driver; // { query(sql, params) → { rows, rowCount }, transaction(fn(client)) }
if (URL) {
  const { Pool, types } = require('pg');
  types.setTypeParser(20, (v) => (v == null ? null : Number(v)));   // int8 (horodatages en ms, compteurs)
  types.setTypeParser(1700, (v) => (v == null ? null : Number(v))); // numeric (SUM)
  const pool = new Pool({ connectionString: URL, max: +process.env.DB_POOL_MAX || 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 });
  // schéma dédié : fixé à l'ouverture de chaque connexion (exige une connexion directe, voir config.DATABASE_URL)
  if (SCHEMA) pool.on('connect', (c) => { c.query(`SET search_path TO ${SCHEMA}`).catch((e) => console.error('[db] search_path :', e.message)); });
  pool.on('error', (e) => console.error('[db] connexion perdue :', e.message));
  // Vercel (fluid compute) : les connexions inactives sont fermées avant la suspension de l'instance
  try { if (process.env.VERCEL) require('@vercel/functions').attachDatabasePool(pool); } catch (e) { console.error('[db] attachDatabasePool :', e.message); }
  driver = {
    query: (sql, p) => pool.query(sql, p),
    async transaction(fn) {
      const c = await pool.connect();
      try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
      catch (e) { try { await c.query('ROLLBACK'); } catch (_) {} throw e; }
      finally { c.release(); }
    },
    end: () => pool.end(),
    kind: 'postgres',
  };
} else {
  const { PGlite } = require('@electric-sql/pglite');
  const mem = process.env.DB_MEMORY === '1';
  const dir = path.join(cfg.DATA, 'pglite');
  if (!mem) fs.mkdirSync(dir, { recursive: true });
  const lite = new PGlite(mem ? undefined : dir);
  const opts = { parsers: { 1700: (v) => (v == null ? null : Number(v)) } }; // numeric (SUM) → nombre, comme avec pg
  driver = {
    query: (sql, p) => lite.query(sql, p, opts).then((r) => ({ rows: r.rows, rowCount: r.affectedRows || 0 })),
    transaction: (fn) => lite.transaction((t) => fn({ query: (sql, p) => t.query(sql, p, opts).then((r) => ({ rows: r.rows, rowCount: r.affectedRows || 0 })), exec: (sql) => t.exec(sql) })),
    end: () => lite.close(),
    kind: mem ? 'pglite (mémoire)' : 'pglite ' + path.relative(cfg.ROOT, dir),
  };
}

const als = new AsyncLocalStorage();
const conn = () => als.getStore() || driver;
async function q(sql, params) {
  await ready();
  return conn().query(pg(sql), params.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v)));
}
const all = async (sql, ...p) => (await q(sql, p)).rows;
const get = async (sql, ...p) => (await q(sql, p)).rows[0];
const run = async (sql, ...p) => { const r = await q(sql, p); return { changes: r.rowCount, rows: r.rows }; };
async function tx(fn) {
  await ready();
  if (als.getStore()) return fn();
  return driver.transaction((c) => als.run(c, fn));
}
/** Verrou exclusif jusqu'à la fin de la transaction en cours (ordre du journal d'événements, chaîne d'audit). */
const lock = (name) => q('SELECT pg_advisory_xact_lock(hashtext(?))', [name]);
const json = (s, d) => { try { return s == null ? d : typeof s === 'object' ? s : JSON.parse(s); } catch (_) { return d; } };

/* ---------- Schéma : appliqué une fois par version (verrou : plusieurs instances peuvent démarrer ensemble) ---------- */
let readyP = null;
function ready() {
  if (!readyP) readyP = (async () => {
    if (SCHEMA) { await driver.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`, []); if (!URL) await driver.query(`SET search_path TO ${SCHEMA}`, []); }
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await driver.transaction(async (c) => {
      if (SCHEMA) await c.query(`SET LOCAL search_path TO ${SCHEMA}`, []);
      await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['hq-schema']);
      await c.query('CREATE TABLE IF NOT EXISTS hq_meta (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL)', []);
      const v = (await c.query("SELECT valeur FROM hq_meta WHERE cle = 'schema'", [])).rows[0];
      if (v && v.valeur === SCHEMA_VERSION) return;
      // plusieurs instructions : protocole simple (sans paramètres)
      if (c.exec) await c.exec(sql); else await c.query(sql);
      await c.query("INSERT INTO hq_meta (cle, valeur) VALUES ('schema', $1) ON CONFLICT (cle) DO UPDATE SET valeur = excluded.valeur", [SCHEMA_VERSION]);
    });
  })().catch((e) => { readyP = null; throw e; });
  return readyP;
}

module.exports = { all, get, run, tx, lock, json, ready, end: () => driver.end(), kind: () => driver.kind, SCHEMA_VERSION };
