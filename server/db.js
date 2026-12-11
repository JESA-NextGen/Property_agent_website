// SQLite database (Node's built-in driver: no install, one file at data/website.db)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = path.join(ROOT, 'data');
export const UPLOAD_DIR = path.join(ROOT, 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'website.db'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');

const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v);
export const all = (sql, ...p) => db.prepare(sql).all(...p.map(norm));
export const get = (sql, ...p) => db.prepare(sql).get(...p.map(norm));
export const val = (sql, ...p) => { const r = get(sql, ...p); return r ? Object.values(r)[0] : null; };
export const run = (sql, ...p) => db.prepare(sql).run(...p.map(norm));
export function insert(table, obj) {
  const keys = Object.keys(obj);
  return Number(run(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, ...keys.map((k) => obj[k])).lastInsertRowid);
}
export function update(table, id, obj) {
  const keys = Object.keys(obj);
  if (!keys.length) return;
  run(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`, ...keys.map((k) => obj[k]), id);
}
export function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

export function createSchema() {
  db.exec(`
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
  `);
}
createSchema();

export const getSetting = (key, fallback = null) => { const r = get('SELECT value FROM settings WHERE key=?', key); return r ? JSON.parse(r.value) : fallback; };
export const setSetting = (key, value) => run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify(value));
