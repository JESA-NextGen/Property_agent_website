// JESA Estates property portal API: public search, enquiries, Post Property, and a password-protected admin.
// Exported as an Express app: server/index.js runs it locally, api/index.js runs it on Vercel.
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { all, get, val, run, insert, update, getSetting, setSetting, createSchema, UPLOAD_DIR, ON_VERCEL } from './db.js';
import { seed, isSeeded, DEFAULT_CONTENT, TOWNS, AMENITIES } from './seed.js';

// create tables and load the demo data the first time (retried on the next request if it fails)
let readyP;
const ready = () => (readyP ||= (async () => {
  await createSchema();
  if (!(await isSeeded()) || !(await get("SELECT 1 FROM pragma_table_info('listings') WHERE name='posted_by'"))) { console.log('Loading demo listings…'); await seed(); }
})().catch((e) => { readyP = null; throw e; }));

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('jesa-estates:' + ADMIN_PASSWORD).digest('hex');
const TYPES = ['Sale', 'Rent', 'Lease'];
const GROUPS = {
  residential: ['Apartment', 'Independent House', 'Villa', 'Beach House', 'Heritage Home'],
  land: ['Plot', 'Farm Land'],
  commercial: ['Office Space', 'Shop / Showroom', 'Hotel / Resort'],
};
const CATEGORIES = Object.values(GROUPS).flat();
const STATUSES = ['Available', 'Under Offer', 'Sold', 'Rented', 'Pending', 'Draft'];
const POSTERS = ['Owner', 'Agent', 'Builder'];
const FURNISHING = ['Fully Furnished', 'Semi-Furnished', 'Unfurnished', 'Warm Shell', 'Bare Shell'];
const PUBLIC_STATUSES = "('Available','Under Offer','Sold','Rented')";
const LIVE = "status IN ('Available','Under Offer')";
const now = () => new Date().toISOString();
const content = async () => ({ ...DEFAULT_CONTENT, ...((await getSetting('content', {})) || {}) });
const json = (s) => { try { return JSON.parse(s || '[]'); } catch { return []; } };
// public rows never expose the owner's private phone/email
const parse = (r, priv = false) => {
  if (!r) return r;
  const o = { ...r, images: json(r.images), highlights: json(r.highlights), amenities: json(r.amenities) };
  if (!priv) { delete o.poster_phone; delete o.poster_email; }
  return o;
};
const ok = (v) => v !== undefined && v !== null && v !== '' && v !== 'All';
const list = (v) => (ok(v) ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : []);
// async route handler: errors go to the error middleware
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
const api = express.Router();
api.use(h(async (req, res, next) => { await ready(); next(); }));

// ---------------- public ----------------
api.get('/site', h(async (req, res) => {
  const rows = async (sql, ...p) => (await all(sql, ...p)).map((r) => parse(r));
  const [c, stats, categories, featured, owners, projects, rentals, towns, locations] = await Promise.all([
    content(),
    (async () => ({
      available: await val(`SELECT COUNT(*) FROM listings WHERE ${LIVE}`),
      owners: await val(`SELECT COUNT(*) FROM listings WHERE ${LIVE} AND posted_by='Owner'`),
      verified: await val(`SELECT COUNT(*) FROM listings WHERE ${LIVE} AND verified=1`),
      towns: await val(`SELECT COUNT(DISTINCT town) FROM listings WHERE ${LIVE}`),
      localities: await val(`SELECT COUNT(DISTINCT town || locality) FROM listings WHERE ${LIVE}`),
      closed: (await val("SELECT COUNT(*) FROM listings WHERE status IN ('Sold','Rented')")) + 240,
      years: new Date().getFullYear() - 2012,
    }))(),
    all(`SELECT category, listing_type, COUNT(*) count FROM listings WHERE ${LIVE} GROUP BY category, listing_type`),
    rows(`SELECT * FROM listings WHERE ${LIVE} AND featured=1 ORDER BY created_at DESC LIMIT 12`),
    rows(`SELECT * FROM listings WHERE ${LIVE} AND posted_by='Owner' ORDER BY created_at DESC LIMIT 12`),
    rows(`SELECT * FROM listings WHERE ${LIVE} AND posted_by='Builder' ORDER BY (possession='Under Construction') DESC, created_at DESC LIMIT 12`),
    rows(`SELECT * FROM listings WHERE ${LIVE} AND listing_type='Rent' ORDER BY created_at DESC LIMIT 12`),
    all(`SELECT town, COUNT(*) count,
        SUM(listing_type='Sale') sale, SUM(listing_type<>'Sale') rent,
        CAST(AVG(CASE WHEN listing_type='Sale' AND built_area>0 AND category NOT IN ('Plot','Farm Land') THEN price*1.0/built_area END) AS INTEGER) avg_sqft,
        (SELECT images FROM listings x WHERE x.town=l.town AND x.status IN ('Available','Under Offer') ORDER BY x.featured DESC, x.price DESC LIMIT 1) images
      FROM listings l WHERE ${LIVE} GROUP BY town ORDER BY count DESC`),
    all(`SELECT town, locality, COUNT(*) count FROM listings WHERE ${LIVE} GROUP BY town, locality ORDER BY count DESC`),
  ]);
  const counts = {};
  for (const t of TYPES) {
    const of = (cats) => categories.filter((r) => r.listing_type === t && (!cats || cats.includes(r.category))).reduce((s, r) => s + r.count, 0);
    counts[t] = { all: of(null) };
    for (const [g, cats] of Object.entries(GROUPS)) counts[t][g] = of(cats);
  }
  res.json({
    content: c, stats, counts, categories, featured, owners, projects, rentals,
    towns: towns.map((t) => ({ ...t, cover: json(t.images)[0], images: undefined })),
    locations, amenities: AMENITIES,
  });
}));

function where(q, skip = []) {
  const w = [], p = [];
  const sk = (k) => skip.includes(k);
  if (q.show === 'all') w.push(`status IN ${PUBLIC_STATUSES}`); else w.push(LIVE);
  if (!sk('type') && TYPES.includes(q.type)) { w.push('listing_type=?'); p.push(q.type); }
  if (!sk('town') && ok(q.town)) { w.push('town=?'); p.push(q.town); }
  const locs = list(q.locality);
  if (!sk('locality') && locs.length) { w.push(`locality IN (${locs.map(() => '?').join(',')})`); p.push(...locs); }
  let cats = list(q.category).filter((c) => CATEGORIES.includes(c));
  if (!cats.length && GROUPS[q.group]) cats = GROUPS[q.group];
  if (!sk('category') && cats.length) { w.push(`category IN (${cats.map(() => '?').join(',')})`); p.push(...cats); }
  const beds = list(q.beds).map(Number).filter((n) => n > 0);
  if (!sk('beds') && beds.length) w.push('(' + beds.map((b) => (b >= 4 ? 'bedrooms>=4' : `bedrooms=${b}`)).join(' OR ') + ')');
  const posters = list(q.posted_by).filter((x) => POSTERS.includes(x));
  if (!sk('posted_by') && posters.length) { w.push(`posted_by IN (${posters.map(() => '?').join(',')})`); p.push(...posters); }
  const furn = list(q.furnishing).filter((x) => FURNISHING.includes(x));
  if (!sk('furnishing') && furn.length) { w.push(`furnishing IN (${furn.map(() => '?').join(',')})`); p.push(...furn); }
  if (!sk('possession') && ['Ready to Move', 'Under Construction'].includes(q.possession)) { w.push('possession=?'); p.push(q.possession); }
  if (q.verified === '1') w.push('verified=1');
  if (ok(q.min)) { w.push('price>=?'); p.push(Number(q.min)); }
  if (ok(q.max)) { w.push('price<=?'); p.push(Number(q.max)); }
  if (ok(q.min_area)) { w.push('built_area>=?'); p.push(Number(q.min_area)); }
  if (ok(q.max_area)) { w.push('built_area<=?'); p.push(Number(q.max_area)); }
  const ids = list(q.ids).map(Number).filter(Boolean).slice(0, 60);
  if (q.ids !== undefined) { w.push(ids.length ? `id IN (${ids.join(',')})` : '0'); }
  if (ok(q.q)) { const s = `%${String(q.q).trim()}%`; w.push('(title LIKE ? OR town LIKE ? OR locality LIKE ? OR ref LIKE ? OR category LIKE ? OR project LIKE ?)'); p.push(s, s, s, s, s, s); }
  return { sql: 'WHERE ' + w.join(' AND '), p };
}
const SORTS = {
  relevance: 'featured DESC, verified DESC, created_at DESC', newest: 'created_at DESC', price_asc: 'price ASC', price_desc: 'price DESC',
  sqft_asc: 'CASE WHEN built_area>0 THEN price*1.0/built_area ELSE 1e12 END ASC',
};

api.get('/listings', h(async (req, res) => {
  const q = req.query;
  const { sql, p } = where(q);
  const limit = Math.min(Math.max(parseInt(q.limit || '10', 10), 1), 60);
  const page = Math.max(parseInt(q.page || '1', 10), 1);
  const facet = (col, skip) => { const f = where(q, [skip]); return all(`SELECT ${col} name, COUNT(*) count FROM listings ${f.sql} AND ${col} IS NOT NULL GROUP BY ${col} ORDER BY count DESC`, ...f.p); };
  const bedsF = where(q, ['beds']);
  const [total, rows, types, towns, categories, localities, posted_by, furnishing, possession, beds] = await Promise.all([
    val(`SELECT COUNT(*) FROM listings ${sql}`, ...p),
    all(`SELECT * FROM listings ${sql} ORDER BY ${SORTS[q.sort] || SORTS.relevance} LIMIT ? OFFSET ?`, ...p, limit, (page - 1) * limit),
    facet('listing_type', 'type'), facet('town', 'town'), facet('category', 'category'),
    ok(q.town) ? facet('locality', 'locality') : [], facet('posted_by', 'posted_by'), facet('furnishing', 'furnishing'), facet('possession', 'possession'),
    all(`SELECT MIN(bedrooms,4) name, COUNT(*) count FROM listings ${bedsF.sql} AND bedrooms>0 GROUP BY MIN(bedrooms,4) ORDER BY name`, ...bedsF.p),
  ]);
  res.json({
    rows: rows.map((r) => parse(r)), total, page, pages: Math.max(1, Math.ceil(total / limit)),
    facets: { types, towns, categories, localities, posted_by, furnishing, possession, beds },
  });
}));

api.get('/listings/:ref', h(async (req, res) => {
  const l = parse(await get(`SELECT * FROM listings WHERE (ref=? OR id=?) AND status IN ${PUBLIC_STATUSES}`, req.params.ref, Number(req.params.ref) || 0));
  if (!l) return res.status(404).json({ error: 'Property not found' });
  const [, similar, area, enquiries, localities] = await Promise.all([
    run('UPDATE listings SET views=views+1 WHERE id=?', l.id),
    all(`SELECT * FROM listings WHERE id<>? AND ${LIVE} AND listing_type=? ORDER BY (town=?) DESC, (category=?) DESC, ABS(price-?) LIMIT 8`, l.id, l.listing_type, l.town, l.category, l.price),
    get(`SELECT COUNT(*) count, CAST(AVG(CASE WHEN listing_type='Sale' AND built_area>0 AND category NOT IN ('Plot','Farm Land') THEN price*1.0/built_area END) AS INTEGER) avg_sqft,
      CAST(AVG(CASE WHEN listing_type='Rent' AND category IN ('Apartment','Independent House') THEN price END) AS INTEGER) avg_rent FROM listings WHERE town=? AND ${LIVE}`, l.town),
    val('SELECT COUNT(*) FROM enquiries WHERE listing_id=?', l.id),
    all(`SELECT locality, COUNT(*) count FROM listings WHERE town=? AND ${LIVE} GROUP BY locality ORDER BY count DESC LIMIT 10`, l.town),
  ]);
  res.json({ ...l, views: l.views + 1, enquiries, similar: similar.map((r) => parse(r)), area, localities });
}));

// rate limit public forms
const hits = new Map();
const limited = (req, bucket = 'f', max = 8) => { const t = Date.now(); const k = bucket + req.ip; const a = (hits.get(k) || []).filter((x) => t - x < 600e3); a.push(t); hits.set(k, a); return a.length > max; };
const cleanPhone = (s) => String(s || '').replace(/[^\d+]/g, '');
function checkContact(b) {
  if (String(b.name || '').trim().length < 2) return 'Please enter your name';
  const ph = cleanPhone(b.phone);
  if (ph.replace(/\D/g, '').length < 10 || ph.length > 16) return 'Please enter a valid mobile number';
  if (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.email).trim())) return 'Please enter a valid email';
  if (String(b.message || '').length > 2000) return 'Message is too long';
  return null;
}
const nextRef = async () => `EQ-${(Number(String((await val('SELECT ref FROM enquiries ORDER BY id DESC LIMIT 1')) || 'EQ-24000').slice(3)) || 24000) + 1}`;
const nextListingRef = async () => `JE-${(Number(String((await val('SELECT ref FROM listings ORDER BY id DESC LIMIT 1')) || 'JE-1000').slice(3)) || 1000) + 1}`;
const KINDS = ['Enquiry', 'Contact Owner', 'Get Phone', 'Site Visit', 'Private Viewing', 'Callback', 'Contact', 'Sell'];

api.post('/enquiries', h(async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true, ref: 'EQ-0' }); // honeypot
  if (limited(req)) return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
  const err = checkContact(b);
  if (err) return res.status(400).json({ error: err });
  const kind = KINDS.includes(b.kind) ? b.kind : 'Enquiry';
  const visit = kind === 'Site Visit' || kind === 'Private Viewing';
  if (visit && !(b.preferred_date >= new Date().toISOString().slice(0, 10))) return res.status(400).json({ error: 'Please choose a visit date from today onwards' });
  const listing = b.listing_id ? await get('SELECT id, ref, title, posted_by, poster_name, poster_phone FROM listings WHERE id=?', Number(b.listing_id)) : null;
  let details = null;
  if (kind === 'Sell') {
    const d = b.details || {};
    details = JSON.stringify({ listing_type: TYPES.includes(d.listing_type) ? d.listing_type : 'Sale', category: CATEGORIES.includes(d.category) ? d.category : 'Independent House', town: String(d.town || '').slice(0, 60), area: String(d.area || '').slice(0, 40), expected_price: String(d.expected_price || '').slice(0, 40) });
  }
  const ref = await nextRef();
  await insert('enquiries', {
    ref, listing_id: listing?.id || null, kind, name: String(b.name).trim().slice(0, 80), phone: cleanPhone(b.phone), email: String(b.email || '').trim() || null,
    message: String(b.message || '').trim() || null, preferred_date: visit ? b.preferred_date : null, preferred_time: visit ? String(b.preferred_time || '11:00').slice(0, 5) : null,
    interest: String(b.interest || '').slice(0, 80) || null, budget: String(b.budget || '').slice(0, 60) || null, details, status: 'New', created_at: now(), updated_at: now(),
  });
  // like a portal: once the buyer leaves their details, show who to call
  let contact = null;
  if (listing) {
    const c = await content();
    contact = listing.posted_by === 'Owner' && listing.poster_phone
      ? { name: listing.poster_name, role: 'Owner', phone: listing.poster_phone }
      : { name: listing.posted_by === 'Builder' ? `${listing.poster_name} (via JESA Estates)` : 'JESA Estates property advisor', role: listing.posted_by, phone: c.phone, whatsapp: c.whatsapp };
  }
  res.status(201).json({ ok: true, ref, listing: listing?.ref, contact });
}));

// photo uploads: Vercel Blob when BLOB_READ_WRITE_TOKEN is set, otherwise the local uploads/ folder
const imgUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(f.mimetype)),
});
async function saveUpload(file) {
  const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg';
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`uploads/${name}`, file.buffer, { access: 'public', contentType: file.mimetype });
    return blob.url;
  }
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return '/uploads/' + name;
}
const BLOB_URL = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[\w./-]+$/i;
const uploadDone = h(async (req, res) => (req.file ? res.json({ url: await saveUpload(req.file) }) : res.status(400).json({ error: 'Please upload a JPG, PNG or WebP image (max 8 MB)' })));
api.post('/public-upload', (req, res, next) => (limited(req, 'u', 30) ? res.status(429).json({ error: 'Too many uploads. Please try again shortly.' }) : next()), imgUpload.single('file'), uploadDone);

// Post Property (free): owners, agents and builders submit; the JESA team approves in the admin
const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));
api.post('/post-property', h(async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true, ref: 'JE-0' });
  if (limited(req, 'p', 5)) return res.status(429).json({ error: 'Too many submissions. Please try again later.' });
  const err = checkContact(b);
  if (err) return res.status(400).json({ error: err });
  if (!TYPES.includes(b.listing_type)) return res.status(400).json({ error: 'Choose Sell, Rent or Lease' });
  if (!CATEGORIES.includes(b.category)) return res.status(400).json({ error: 'Choose a property type' });
  if (!TOWNS[b.town]) return res.status(400).json({ error: 'Choose a town in Kanyakumari district' });
  if (!(num(b.price) > 0)) return res.status(400).json({ error: 'Enter the expected price or rent' });
  const land = GROUPS.land.includes(b.category);
  if (land ? !(num(b.land_area) > 0) : !(num(b.built_area) > 0)) return res.status(400).json({ error: land ? 'Enter the plot area' : 'Enter the built-up area' });
  const images = (Array.isArray(b.images) ? b.images : []).filter((u) => /^\/uploads\/[\w.-]+$/.test(u) || BLOB_URL.test(u)).slice(0, 12);
  const [lat, lng] = TOWNS[b.town];
  const ref = await nextListingRef();
  const t = now();
  await insert('listings', {
    ref, listing_type: b.listing_type, category: b.category, town: b.town, locality: String(b.locality || '').trim().slice(0, 60) || null,
    title: String(b.title || '').trim().slice(0, 90) || null, project: String(b.project || '').trim().slice(0, 60) || null,
    price: num(b.price), deposit: b.listing_type === 'Sale' ? null : num(b.deposit), bedrooms: land ? null : num(b.bedrooms), bathrooms: land ? null : num(b.bathrooms), balconies: land ? null : num(b.balconies),
    built_area: land ? null : num(b.built_area), carpet_area: land ? null : num(b.carpet_area), land_area: num(b.land_area), land_unit: b.land_unit === 'acres' ? 'acres' : 'cents',
    floor_no: num(b.floor_no), total_floors: num(b.total_floors), furnishing: FURNISHING.includes(b.furnishing) ? b.furnishing : null, facing: String(b.facing || '').slice(0, 20) || null,
    possession: b.possession === 'Under Construction' ? 'Under Construction' : 'Ready to Move', possession_date: String(b.possession_date || '').slice(0, 20) || null,
    transaction_type: b.listing_type === 'Sale' ? (b.transaction_type === 'New Property' ? 'New Property' : 'Resale') : null,
    year_built: num(b.year_built), parking: num(b.parking), amenities: JSON.stringify((Array.isArray(b.amenities) ? b.amenities : []).filter((a) => AMENITIES.includes(a))),
    description: String(b.description || '').trim().slice(0, 3000) || null, highlights: '[]', images: JSON.stringify(images),
    posted_by: POSTERS.includes(b.posted_by) ? b.posted_by : 'Owner', poster_name: String(b.name).trim().slice(0, 80), poster_phone: cleanPhone(b.phone), poster_email: String(b.email || '').trim() || null,
    verified: 0, lat, lng, status: 'Pending', featured: 0, views: 0, created_at: t, updated_at: t,
  });
  res.status(201).json({ ok: true, ref });
}));

// ---------------- admin ----------------
const sign = (exp) => crypto.createHmac('sha256', SECRET).update(String(exp)).digest('hex');
api.post('/admin/login', (req, res) => {
  const pw = String(req.body?.password || '');
  const good = pw.length === ADMIN_PASSWORD.length && crypto.timingSafeEqual(Buffer.from(pw), Buffer.from(ADMIN_PASSWORD));
  if (!good) return res.status(401).json({ error: 'Incorrect password' });
  const exp = Date.now() + 12 * 3600e3;
  res.json({ token: `${exp}.${sign(exp)}` });
});
api.use('/admin', (req, res, next) => {
  const [exp, sig] = String(req.headers.authorization || '').replace('Bearer ', '').split('.');
  if (!exp || !sig || Number(exp) < Date.now() || sig.length !== 64 || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(sign(exp)))) return res.status(401).json({ error: 'Please sign in again' });
  next();
});

api.get('/admin/overview', h(async (req, res) => {
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const [available, pending, newEnquiries, thisWeek, owners, views, top] = await Promise.all([
    val("SELECT COUNT(*) FROM listings WHERE status='Available'"), val("SELECT COUNT(*) FROM listings WHERE status='Pending'"),
    val("SELECT COUNT(*) FROM enquiries WHERE status='New'"), val('SELECT COUNT(*) FROM enquiries WHERE created_at>=?', week),
    val(`SELECT COUNT(*) FROM listings WHERE ${LIVE} AND posted_by='Owner'`), val('SELECT COALESCE(SUM(views),0) FROM listings'),
    all(`SELECT l.id, l.ref, l.title, l.views, (SELECT COUNT(*) FROM enquiries e WHERE e.listing_id=l.id) enquiries FROM listings l WHERE ${LIVE} ORDER BY enquiries DESC, views DESC LIMIT 6`),
  ]);
  res.json({ kpis: { available, pending, newEnquiries, thisWeek, owners, views }, top });
}));
api.get('/admin/enquiries', h(async (req, res) => {
  const w = [], p = [];
  if (ok(req.query.status)) { w.push('e.status=?'); p.push(req.query.status); }
  if (ok(req.query.kind)) { w.push('e.kind=?'); p.push(req.query.kind); }
  if (ok(req.query.q)) { const s = `%${req.query.q}%`; w.push('(e.name LIKE ? OR e.phone LIKE ? OR e.ref LIKE ? OR l.title LIKE ?)'); p.push(s, s, s, s); }
  const rows = await all(`SELECT e.*, l.ref listing_ref, l.title listing_title, l.posted_by listing_posted_by FROM enquiries e LEFT JOIN listings l ON l.id=e.listing_id ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY e.created_at DESC LIMIT 300`, ...p);
  res.json(rows.map((e) => ({ ...e, details: e.details ? JSON.parse(e.details) : null })));
}));
api.put('/admin/enquiries/:id', h(async (req, res) => {
  const b = req.body || {};
  const patch = { updated_at: now() };
  if (['New', 'Contacted', 'Viewing Scheduled', 'Negotiation', 'Closed', 'Not Interested'].includes(b.status)) patch.status = b.status;
  if (b.notes !== undefined) patch.notes = String(b.notes).slice(0, 2000);
  await update('enquiries', Number(req.params.id), patch);
  res.json(await get('SELECT * FROM enquiries WHERE id=?', Number(req.params.id)));
}));
api.delete('/admin/enquiries/:id', h(async (req, res) => { await run('DELETE FROM enquiries WHERE id=?', Number(req.params.id)); res.json({ ok: true }); }));

api.get('/admin/listings', h(async (req, res) => {
  res.json((await all("SELECT l.*, (SELECT COUNT(*) FROM enquiries e WHERE e.listing_id=l.id) enquiries FROM listings l ORDER BY (l.status='Pending') DESC, l.created_at DESC")).map((r) => parse(r, true)));
}));
const FIELDS = ['title', 'tagline', 'project', 'listing_type', 'category', 'town', 'locality', 'price', 'deposit', 'bedrooms', 'bathrooms', 'balconies', 'built_area', 'carpet_area', 'land_area', 'land_unit',
  'furnishing', 'facing', 'year_built', 'parking', 'floor_no', 'total_floors', 'possession', 'possession_date', 'transaction_type', 'distance_note', 'description', 'highlights', 'amenities', 'images',
  'posted_by', 'poster_name', 'poster_phone', 'poster_email', 'verified', 'status', 'featured'];
const NUM = ['price', 'deposit', 'bedrooms', 'bathrooms', 'balconies', 'built_area', 'carpet_area', 'land_area', 'year_built', 'parking', 'floor_no', 'total_floors', 'featured', 'verified'];
function cleanListing(b) {
  const o = {};
  for (const k of FIELDS) if (b[k] !== undefined) o[k] = NUM.includes(k) ? num(b[k]) : b[k] === '' ? null : b[k];
  if (o.highlights !== undefined) o.highlights = JSON.stringify(Array.isArray(o.highlights) ? o.highlights : String(o.highlights || '').split('\n').map((x) => x.trim()).filter(Boolean));
  if (o.amenities !== undefined) o.amenities = JSON.stringify((Array.isArray(o.amenities) ? o.amenities : []).filter((a) => AMENITIES.includes(a)));
  if (o.images !== undefined) o.images = JSON.stringify(Array.isArray(o.images) ? o.images : []);
  if (o.listing_type && !TYPES.includes(o.listing_type)) throw Object.assign(new Error('Invalid listing type'), { status: 400 });
  if (o.category && !CATEGORIES.includes(o.category)) throw Object.assign(new Error('Invalid property type'), { status: 400 });
  if (o.status && !STATUSES.includes(o.status)) throw Object.assign(new Error('Invalid status'), { status: 400 });
  if (o.posted_by && !POSTERS.includes(o.posted_by)) throw Object.assign(new Error('Invalid "posted by"'), { status: 400 });
  if (o.town && TOWNS[o.town]) [o.lat, o.lng] = TOWNS[o.town];
  return o;
}
api.post('/admin/listings', h(async (req, res) => {
  const o = cleanListing(req.body || {});
  if (!o.listing_type || !o.category || !o.town || !(o.price > 0)) return res.status(400).json({ error: 'Type, property type, town and price are required' });
  const ref = await nextListingRef();
  const id = await insert('listings', { status: 'Available', featured: 0, verified: 1, posted_by: 'Agent', poster_name: 'JESA Estates', possession: 'Ready to Move', images: '[]', highlights: '[]', amenities: '[]', ...o, ref, views: 0, created_at: now(), updated_at: now() });
  res.status(201).json(parse(await get('SELECT * FROM listings WHERE id=?', id), true));
}));
api.put('/admin/listings/:id', h(async (req, res) => {
  await update('listings', Number(req.params.id), { ...cleanListing(req.body || {}), updated_at: now() });
  res.json(parse(await get('SELECT * FROM listings WHERE id=?', Number(req.params.id)), true));
}));
api.delete('/admin/listings/:id', h(async (req, res) => {
  await run('UPDATE enquiries SET listing_id=NULL WHERE listing_id=?', Number(req.params.id));
  await run('DELETE FROM listings WHERE id=?', Number(req.params.id));
  res.json({ ok: true });
}));

api.post('/admin/upload', imgUpload.single('file'), uploadDone);
api.get('/admin/content', h(async (req, res) => res.json(await content())));
api.put('/admin/content', h(async (req, res) => {
  const allowed = Object.keys(DEFAULT_CONTENT);
  const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
  await setSetting('content', { ...(await content()), ...patch });
  res.json(await content());
}));
api.post('/admin/reset-demo', h(async (req, res) => { await seed(); res.json({ ok: true }); }));

app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
export const errorHandler = (err, req, res, next) => { console.error(err.message); res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' }); };
if (ON_VERCEL) app.use(errorHandler);

export default app;
