// Database layer with one async API and two backends:
//  - Turso (hosted SQLite, over HTTP) when TURSO_DATABASE_URL is set: use this on Vercel so data is kept
//  - a local SQLite file (Node's built-in node:sqlite) otherwise: data/website.db, or /tmp on Vercel (temporary)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ON_VERCEL = !!process.env.VERCEL;
const TMP = '/tmp/jesa';
export const DATA_DIR = ON_VERCEL ? TMP : path.join(ROOT, 'data');
export const UPLOAD_DIR = ON_VERCEL ? path.join(TMP, 'uploads') : path.join(ROOT, 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v);
const args = (p) => p.map(norm);

let backend;
if (process.env.TURSO_DATABASE_URL) {
  const { createClient } = await import('@libsql/client/web');
  const client = createClient({ url: process.env.TURSO_DATABASE_URL.replace(/^libsql:/, 'https:'), authToken: process.env.TURSO_AUTH_TOKEN });
  const objects = (rs) => rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, typeof r[i] === 'bigint' ? Number(r[i]) : r[i]])));
  backend = {
    kind: 'turso',
    all: async (sql, p) => objects(await client.execute({ sql, args: args(p) })),
    run: async (sql, p) => { const rs = await client.execute({ sql, args: args(p) }); return { lastInsertRowid: Number(rs.lastInsertRowid ?? 0), changes: rs.rowsAffected }; },
    exec: (sql) => client.executeMultiple(sql),
    batch: (stmts) => client.batch(stmts.map((s) => ({ sql: s.sql, args: args(s.args || []) })), 'write'),
  };
} else {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(path.join(DATA_DIR, 'website.db'));
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
  backend = {
    kind: 'sqlite',
    all: async (sql, p) => db.prepare(sql).all(...args(p)),
    run: async (sql, p) => db.prepare(sql).run(...args(p)),
    exec: async (sql) => db.exec(sql),
    batch: async (stmts) => {
      db.exec('BEGIN');
      try { for (const s of stmts) db.prepare(s.sql).run(...args(s.args || [])); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}
export const DB_KIND = backend.kind;

export const all = (sql, ...p) => backend.all(sql, p);
export const get = async (sql, ...p) => (await backend.all(sql, p))[0];
export const val = async (sql, ...p) => { const r = await get(sql, ...p); return r ? Object.values(r)[0] : null; };
export const run = (sql, ...p) => backend.run(sql, p);
export const exec = (sql) => backend.exec(sql);
export const batch = (stmts) => backend.batch(stmts);
// build statements (used directly, or collected into a batch)
export function insertStmt(table, obj) {
  const keys = Object.keys(obj);
  return { sql: `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, args: keys.map((k) => obj[k]) };
}
export async function insert(table, obj) {
  const s = insertStmt(table, obj);
  return Number((await run(s.sql, ...s.args)).lastInsertRowid);
}
export async function update(table, id, obj) {
  const keys = Object.keys(obj);
  if (!keys.length) return;
  await run(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`, ...keys.map((k) => obj[k]), id);
}

export const SCHEMA = `
  CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY, ref TEXT UNIQUE, title TEXT, tagline TEXT, listing_type TEXT, category TEXT,
    town TEXT, locality TEXT, price REAL, bedrooms INTEGER, bathrooms INTEGER, built_area INTEGER,
    land_area REAL, land_unit TEXT, furnishing TEXT, facing TEXT, year_built INTEGER, parking INTEGER,
    distance_note TEXT, description TEXT, highlights TEXT, images TEXT, lat REAL, lng REAL,
    posted_by TEXT DEFAULT 'Agent', poster_name TEXT, poster_phone TEXT, poster_email TEXT, possession TEXT, possession_date TEXT,
    transaction_type TEXT, floor_no INTEGER, total_floors INTEGER, balconies INTEGER, carpet_area INTEGER, deposit REAL,
    amenities TEXT, verified INTEGER DEFAULT 0, project TEXT,
    status TEXT DEFAULT 'Available', featured INTEGER DEFAULT 0, views INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT
  );
  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY, ref TEXT UNIQUE, listing_id INTEGER, kind TEXT, name TEXT, phone TEXT, email TEXT,
    message TEXT, preferred_date TEXT, preferred_time TEXT, interest TEXT, budget TEXT, details TEXT,
    status TEXT DEFAULT 'New', notes TEXT, created_at TEXT, updated_at TEXT
  );
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
  CREATE INDEX IF NOT EXISTS ix_listing_status ON listings(status, listing_type);
  CREATE INDEX IF NOT EXISTS ix_listing_town ON listings(town, locality);
  CREATE INDEX IF NOT EXISTS ix_enquiry_listing ON enquiries(listing_id);
`;
export const createSchema = () => exec(SCHEMA);

export const getSetting = async (key, fallback = null) => { const r = await get('SELECT value FROM settings WHERE key=?', key); return r ? JSON.parse(r.value) : fallback; };
export const setSettingStmt = (key, value) => ({ sql: 'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', args: [key, JSON.stringify(value)] });
export const setSetting = (key, value) => { const s = setSettingStmt(key, value); return run(s.sql, ...s.args); };
