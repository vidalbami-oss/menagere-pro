/* Accès à la base SQLite (module node:sqlite, intégré à Node ≥ 22.5, sans dépendance). */
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const cfg = require('./config');

const db = new DatabaseSync(cfg.DB_PATH);
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

/* Migration : rôle « conformite » (KYC / AML) ajouté à la contrainte des opérateurs.
   SQLite ne modifie pas une contrainte CHECK : la table est recopiée telle quelle (mêmes lignes, mêmes identifiants). */
const opSql = (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'operateurs'").get() || {}).sql || '';
if (opSql && !opSql.includes("'conformite'")) {
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(opSql.replace(/CREATE TABLE ("?)operateurs\1/, 'CREATE TABLE operateurs_v2').replace("'logistique', 'lecture'", "'logistique', 'conformite', 'lecture'"));
    db.exec('INSERT INTO operateurs_v2 (id, nom, email, role, espaces, zones, actif, password_hash, created_at) SELECT id, nom, email, role, espaces, zones, actif, password_hash, created_at FROM operateurs');
    db.exec('DROP TABLE operateurs');
    db.exec('ALTER TABLE operateurs_v2 RENAME TO operateurs');
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; } finally { db.exec('PRAGMA foreign_keys = ON'); }
}

const cache = new Map();
const stmt = (sql) => { let s = cache.get(sql); if (!s) { s = db.prepare(sql); cache.set(sql, s); } return s; };
const all = (sql, ...p) => stmt(sql).all(...p);
const get = (sql, ...p) => stmt(sql).get(...p);
const run = (sql, ...p) => stmt(sql).run(...p);
function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}
const json = (s, d) => { try { return s == null ? d : JSON.parse(s); } catch (_) { return d; } };

module.exports = { db, all, get, run, tx, json };
