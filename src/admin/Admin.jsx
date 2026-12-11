// Private admin: enquiries, listings and website content. Password protected (ADMIN_PASSWORD).
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { request, money, ago, headline, TOWNS, CATEGORIES } from '../lib.js';

const TOKEN = 'jesa_admin';
const CATS = CATEGORIES;
const AMENITIES = ['Lift', 'Power Backup', 'Car Parking', 'Security', 'CCTV', 'Gated Community', 'Swimming Pool', 'Gym', 'Club House', 'Garden', 'Children Play Area', 'Rainwater Harvesting', 'Water Storage', 'Borewell', 'Solar Water Heater', 'Intercom', 'Vaastu Compliant', 'Sea View'];
const L_STATUS = ['Pending', 'Available', 'Under Offer', 'Sold', 'Rented', 'Draft'];
const E_STATUS = ['New', 'Contacted', 'Viewing Scheduled', 'Negotiation', 'Closed', 'Not Interested'];
const KINDS = ['Contact Owner', 'Get Phone', 'Site Visit', 'Enquiry', 'Private Viewing', 'Callback', 'Contact', 'Sell'];
const TONE = { Pending: 'red', New: 'gold', Available: 'green', 'Under Offer': 'gold', Sold: 'dark', Rented: 'dark', Draft: 'grey', Contacted: 'blue', 'Viewing Scheduled': 'green', Negotiation: 'gold', Closed: 'dark', 'Not Interested': 'grey' };
const Pill = ({ s }) => <span className={`adm-pill ${TONE[s] || 'grey'}`}>{s}</span>;

function useAdmin() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN));
  const logout = useCallback(() => { localStorage.removeItem(TOKEN); setToken(null); }, []);
  const call = useCallback(async (method, path, body) => {
    try { return await request(method, '/admin' + path, body, token); }
    catch (e) { if (e.status === 401) logout(); throw e; }
  }, [token, logout]);
  return { token, setToken: (t) => { localStorage.setItem(TOKEN, t); setToken(t); }, logout, call };
}

function Login({ onToken }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { onToken((await request('POST', '/admin/login', { password: pw })).token); } catch (ex) { setErr(ex.message); } finally { setBusy(false); } };
  return (
    <div className="adm-login">
      <form className="panel" onSubmit={submit} style={{ width: 'min(420px, 92vw)', border: '1px solid var(--line)' }}>
        <div className="row" style={{ gap: 12, marginBottom: 26 }}><span className="logo-mark">J</span><div><b style={{ fontSize: 17 }}>JESA Estates</b><div className="muted" style={{ fontSize: 12.5 }}>Admin panel</div></div></div>
        <h3 style={{ fontSize: 24, marginBottom: 18 }}>Sign in</h3>
        <label className="field"><span>Password</span><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required /></label>
        {err && <div className="form-error" style={{ marginTop: 18 }}>{err}</div>}
        <button className="btn btn-primary btn-block" style={{ marginTop: 22 }} disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}<Icon name="arrow" size={16} /></button>
        <Link to="/" className="link-u" style={{ marginTop: 18 }}>← Back to website</Link>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------- overview
function Overview({ call, go }) {
  const [d, setD] = useState(null);
  const [recent, setRecent] = useState([]);
  useEffect(() => { call('GET', '/overview').then(setD).catch(() => {}); call('GET', '/enquiries').then((r) => setRecent(r.slice(0, 6))).catch(() => {}); }, [call]);
  if (!d) return <div className="skel" style={{ height: 300 }} />;
  const k = d.kpis;
  return (
    <>
      <div className="adm-kpis">
        {[['Waiting for approval', k.pending, 'clock', k.pending > 0 ? 'listings' : null], ['New enquiries', k.newEnquiries, 'inbox', 'enquiries'], ['Enquiries this week', k.thisWeek, 'calendar'], ['Live listings', k.available, 'home'], ['Owner listings', k.owners, 'user'], ['Total listing views', k.views.toLocaleString('en-IN'), 'eye']].map(([l, v, i, to]) => (
          <div key={l} className={`adm-kpi ${to === 'listings' ? 'alert' : ''}`} onClick={to ? () => go(to) : undefined} style={to ? { cursor: 'pointer' } : undefined}><Icon name={i} size={20} /><b>{v}</b><span>{l}</span></div>
        ))}
      </div>
      <div className="adm-grid">
        <div className="adm-card">
          <div className="between"><h3>Latest enquiries</h3><button className="link-u" onClick={() => go('enquiries')}>View all</button></div>
          {recent.map((e) => <div key={e.id} className="adm-li"><div><b>{e.name}</b><span>{e.kind}{e.listing_title ? ` · ${e.listing_title}` : ''}</span></div><div style={{ textAlign: 'right' }}><Pill s={e.status} /><span>{ago(e.created_at)}</span></div></div>)}
        </div>
        <div className="adm-card">
          <h3>Most popular listings</h3>
          {d.top.map((t) => <div key={t.id} className="adm-li"><div><b>{t.title}</b><span>{t.ref}</span></div><div style={{ textAlign: 'right' }}><b>{t.enquiries} enquiries</b><span>{t.views} views</span></div></div>)}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- enquiries
function Enquiries({ call }) {
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ status: '', kind: '', q: '' });
  const [open, setOpen] = useState(null);
  const load = useCallback(() => call('GET', '/enquiries?' + new URLSearchParams(Object.entries(f).filter(([, v]) => v))).then(setRows).catch(() => {}), [call, f]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const patch = async (id, body) => { await call('PUT', `/enquiries/${id}`, body); load(); };
  return (
    <div className="adm-card">
      <div className="adm-toolbar">
        <input className="input" placeholder="Search name, phone, reference…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">All statuses</option>{E_STATUS.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="">All types</option>{KINDS.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <table className="adm-table">
        <thead><tr><th>Received</th><th>Client</th><th>Type</th><th>Property / Interest</th><th>Status</th><th /></tr></thead>
        <tbody>
          {rows?.map((e) => (
            <Fragment key={e.id}>
              <tr onClick={() => setOpen(open === e.id ? null : e.id)} className={open === e.id ? 'open' : ''}>
                <td><b>{e.ref}</b><span>{new Date(e.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></td>
                <td><b>{e.name}</b><span><a href={`tel:${e.phone}`} onClick={(x) => x.stopPropagation()}>{e.phone}</a>{e.email ? ` · ${e.email}` : ''}</span></td>
                <td>{e.kind}{e.preferred_date && <span>{e.preferred_date} · {e.preferred_time}</span>}</td>
                <td>{e.listing_title ? <><b>{e.listing_title}</b><span>{e.listing_ref}</span></> : <span>{e.interest || (e.details ? `${e.details.category} in ${e.details.town}` : '–')}</span>}</td>
                <td onClick={(x) => x.stopPropagation()}><select className="adm-select" value={e.status} onChange={(x) => patch(e.id, { status: x.target.value })}>{E_STATUS.map((s) => <option key={s}>{s}</option>)}</select></td>
                <td><Icon name="down" size={16} style={{ transform: open === e.id ? 'rotate(180deg)' : '' }} /></td>
              </tr>
              {open === e.id && (
                <tr className="adm-expand"><td colSpan={6}>
                  <div className="adm-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div>
                      <span className="adm-label">Message</span><p>{e.message || '–'}</p>
                      {e.details && <><span className="adm-label" style={{ marginTop: 16 }}>Property to {e.details.listing_type === 'Sale' ? 'sell' : 'let out'}</span><p>{e.details.category} · {e.details.town} · {e.details.area || '–'} · Expected {e.details.expected_price || '–'}</p></>}
                      <div className="row" style={{ marginTop: 18 }}>
                        <a className="btn btn-sm btn-line" href={`tel:${e.phone}`}><Icon name="phone" size={14} />Call</a>
                        <a className="btn btn-sm btn-line" href={`https://wa.me/${e.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><Icon name="wa" size={14} />WhatsApp</a>
                        <button className="btn btn-sm" style={{ color: '#9f2d20' }} onClick={async () => { if (confirm('Delete this enquiry?')) { await call('DELETE', `/enquiries/${e.id}`); load(); } }}><Icon name="trash" size={14} />Delete</button>
                      </div>
                    </div>
                    <NotesBox e={e} onSave={(notes) => patch(e.id, { notes })} />
                  </div>
                </td></tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {rows && rows.length === 0 && <p className="muted center" style={{ padding: 40 }}>No enquiries match.</p>}
    </div>
  );
}
function NotesBox({ e, onSave }) {
  const [n, setN] = useState(e.notes || '');
  const [saved, setSaved] = useState(false);
  return <div><span className="adm-label">Internal notes</span><textarea className="input" rows={4} value={n} onChange={(x) => { setN(x.target.value); setSaved(false); }} placeholder="Follow-up notes, budget, preferences…" /><button className="btn btn-sm btn-primary" style={{ marginTop: 12 }} onClick={async () => { await onSave(n); setSaved(true); }}>{saved ? 'Saved' : 'Save notes'}</button></div>;
}

// ---------------------------------------------------------------- listings
const EMPTY = { title: '', tagline: '', project: '', listing_type: 'Sale', category: 'Apartment', town: 'Nagercoil', locality: '', price: '', deposit: '', bedrooms: '', bathrooms: '', balconies: '', built_area: '', carpet_area: '', land_area: '', land_unit: 'cents', furnishing: 'Semi-Furnished', facing: 'East', year_built: '', parking: '', floor_no: '', total_floors: '', possession: 'Ready to Move', possession_date: '', transaction_type: 'Resale', distance_note: '', description: '', highlights: '', amenities: [], images: [], posted_by: 'Agent', poster_name: 'JESA Estates', poster_phone: '', poster_email: '', verified: 1, status: 'Available', featured: 0 };
function ListingEditor({ initial, call, onClose, onSaved }) {
  const [v, setV] = useState(() => ({ ...EMPTY, ...initial, highlights: (initial?.highlights || []).join('\n'), amenities: initial?.amenities || [] }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const file = useRef();
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value }));
  const upload = async (files) => {
    for (const f of files) { const fd = new FormData(); fd.append('file', f); try { const r = await call('POST', '/upload', fd); setV((x) => ({ ...x, images: [...x.images, r.url] })); } catch (e) { setErr(e.message); } }
  };
  const save = async (e, extra = {}) => {
    e?.preventDefault(); setBusy(true); setErr('');
    try {
      const body = { ...v, ...extra };
      ['id', 'ref', 'views', 'enquiries', 'created_at', 'updated_at', 'lat', 'lng'].forEach((k) => delete body[k]);
      if (initial?.id) await call('PUT', `/listings/${initial.id}`, body); else await call('POST', '/listings', body);
      onSaved();
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };
  const F = (k, l, props = {}) => <label className="field"><span>{l}</span><input className="input" value={v[k] ?? ''} onChange={set(k)} {...props} /></label>;
  const S = (k, l, opts) => <label className="field"><span>{l}</span><select className="input" value={v[k] ?? ''} onChange={set(k)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>;
  return (
    <div className="adm-modal" onClick={onClose}>
      <form className="adm-sheet" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="between" style={{ marginBottom: 20 }}><h3>{initial?.id ? `Edit ${initial.ref}` : 'New listing'}</h3><button type="button" className="icon-btn" onClick={onClose}><Icon name="close" size={18} /></button></div>
        {initial?.status === 'Pending' && <div className="form-error" style={{ marginBottom: 16, background: 'var(--amber-soft)', color: 'var(--amber)' }}>Submitted through Post Property by {initial.poster_name} ({initial.poster_phone}). Check the details and photos, then approve it to make it live.</div>}
        <div className="form">
          <h4>Basics</h4>
          <div className="adm-3">{S('listing_type', 'Listing for', ['Sale', 'Rent', 'Lease'])}{S('category', 'Property type', CATS)}{S('status', 'Status', L_STATUS)}</div>
          <div className="adm-3">{S('town', 'Town', TOWNS)}{F('locality', 'Locality')}{F('price', v.listing_type === 'Sale' ? 'Price (₹)' : 'Monthly rent (₹)', { type: 'number', required: true, min: 1 })}</div>
          <div className="adm-3">{F('title', 'Short title')}{F('project', 'Project name (builders)')}{F('deposit', 'Deposit (₹, rent/lease)', { type: 'number' })}</div>
          <h4>Property details</h4>
          <div className="adm-4">{F('bedrooms', 'Bedrooms (BHK)', { type: 'number' })}{F('bathrooms', 'Bathrooms', { type: 'number' })}{F('balconies', 'Balconies', { type: 'number' })}{F('parking', 'Car parking', { type: 'number' })}</div>
          <div className="adm-4">{F('built_area', 'Built-up (sqft)', { type: 'number' })}{F('carpet_area', 'Carpet (sqft)', { type: 'number' })}{F('land_area', 'Land area', { type: 'number', step: '0.01' })}{S('land_unit', 'Land unit', ['cents', 'acres'])}</div>
          <div className="adm-4">{F('floor_no', 'Floor (0 = ground)', { type: 'number' })}{F('total_floors', 'Total floors', { type: 'number' })}{S('furnishing', 'Furnishing', ['Fully Furnished', 'Semi-Furnished', 'Unfurnished', 'Warm Shell', 'Bare Shell'])}{S('facing', 'Facing', ['East', 'North', 'North-East', 'West', 'South'])}</div>
          <div className="adm-4">{S('possession', 'Possession', ['Ready to Move', 'Under Construction'])}{F('possession_date', 'Possession by', { placeholder: 'e.g. Dec 2027' })}{S('transaction_type', 'Transaction', ['Resale', 'New Property'])}{F('year_built', 'Year built', { type: 'number' })}</div>
          {F('distance_note', 'Landmark', { placeholder: 'e.g. 500 m to Vadasery bus stand' })}
          <label className="field"><span>Description</span><textarea className="input" rows={5} value={v.description || ''} onChange={set('description')} /></label>
          <label className="field"><span>Highlights (one per line)</span><textarea className="input" rows={3} value={v.highlights} onChange={set('highlights')} /></label>
          <div className="field"><span>Amenities</span><div className="adm-amen">{AMENITIES.map((a) => <button type="button" key={a} className={`chip ${v.amenities.includes(a) ? 'on' : ''}`} onClick={() => setV((x) => ({ ...x, amenities: x.amenities.includes(a) ? x.amenities.filter((y) => y !== a) : [...x.amenities, a] }))}>{a}</button>)}</div></div>
          <div className="field"><span>Photos (the first photo is the cover)</span>
            <div className="adm-photos">
              {v.images.map((src, i) => (
                <div key={src + i} className="adm-photo"><img src={src} alt="" />
                  <div>{i > 0 && <button type="button" title="Make cover" onClick={() => setV((x) => ({ ...x, images: [src, ...x.images.filter((_, k) => k !== i)] }))}><Icon name="star" size={14} /></button>}<button type="button" title="Remove" onClick={() => setV((x) => ({ ...x, images: x.images.filter((_, k) => k !== i) }))}><Icon name="trash" size={14} /></button></div>
                </div>
              ))}
              <button type="button" className="adm-add" onClick={() => file.current.click()}><Icon name="upload" size={20} />Upload</button>
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload([...e.target.files])} />
            </div>
          </div>
          <h4>Posted by</h4>
          <div className="adm-4">{S('posted_by', 'Posted by', ['Agent', 'Owner', 'Builder'])}{F('poster_name', 'Name')}{F('poster_phone', 'Phone (shown after enquiry)')}{F('poster_email', 'Email')}</div>
          <div className="row" style={{ gap: 24, fontSize: 14, flexWrap: 'wrap' }}>
            <label className="check"><input type="checkbox" checked={!!v.verified} onChange={set('verified')} /> Verified by JESA</label>
            <label className="check"><input type="checkbox" checked={!!v.featured} onChange={set('featured')} /> Featured on home page</label>
          </div>
          {err && <div className="form-error">{err}</div>}
          <div className="row" style={{ justifyContent: 'flex-end', position: 'sticky', bottom: -30, background: '#fff', padding: '14px 0' }}>
            <button type="button" className="btn btn-sm btn-line" onClick={onClose}>Cancel</button>
            {initial?.status === 'Pending' && <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => save(null, { status: 'Available' })}>Save & approve</button>}
            <button className="btn btn-sm btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save listing'}</button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Listings({ call }) {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [st, setSt] = useState('');
  const [by, setBy] = useState('');
  const [edit, setEdit] = useState(null);
  const load = useCallback(() => call('GET', '/listings').then(setRows).catch(() => {}), [call]);
  useEffect(() => { load(); }, [load]);
  const patch = async (id, body) => { await call('PUT', `/listings/${id}`, body); load(); };
  const list = (rows || []).filter((l) => (!q || `${l.title} ${l.ref} ${l.town} ${l.locality} ${l.poster_name} ${l.project}`.toLowerCase().includes(q.toLowerCase())) && (!st || l.status === st) && (!by || l.posted_by === by));
  const pending = (rows || []).filter((l) => l.status === 'Pending').length;
  return (
    <div className="adm-card">
      <div className="adm-toolbar">
        <input className="input" placeholder="Search title, ref, locality, poster…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" style={{ maxWidth: 190 }} value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses ({rows?.length || 0})</option>{L_STATUS.map((s) => <option key={s} value={s}>{s}{s === 'Pending' ? ` (${pending})` : ''}</option>)}</select>
        <select className="input" style={{ maxWidth: 160 }} value={by} onChange={(e) => setBy(e.target.value)}><option value="">Posted by: all</option>{['Owner', 'Agent', 'Builder'].map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn btn-sm btn-primary" onClick={() => setEdit({})}><Icon name="plus" size={15} />Add listing</button>
      </div>
      <table className="adm-table">
        <thead><tr><th>Property</th><th>Type</th><th>Price</th><th>Posted by</th><th>Status</th><th>Featured</th><th>Activity</th><th /></tr></thead>
        <tbody>
          {list.map((l) => (
            <tr key={l.id} className={l.status === 'Pending' ? 'pending' : ''}>
              <td><div className="row" style={{ gap: 12 }}><img src={l.images[0] || '/images/villa-1.jpg'} alt="" className="adm-thumb" /><div><b>{headline(l)}</b><span>{l.ref} · {l.project || l.title || ''}</span></div></div></td>
              <td>{l.listing_type}<span>{l.category}</span></td>
              <td><b>{money(l.price, l.listing_type)}</b>{l.listing_type !== 'Sale' && <span>per month</span>}</td>
              <td>{l.posted_by}{l.verified ? <Icon name="verified" size={14} style={{ color: 'var(--green)', marginLeft: 4, verticalAlign: -2 }} /> : null}<span>{l.poster_name}</span></td>
              <td>{l.status === 'Pending'
                ? <button className="btn btn-sm btn-primary" onClick={() => patch(l.id, { status: 'Available' })}><Icon name="check" size={14} />Approve</button>
                : <select className="adm-select" value={l.status} onChange={(e) => patch(l.id, { status: e.target.value })}>{L_STATUS.map((s) => <option key={s}>{s}</option>)}</select>}</td>
              <td><button className={`adm-star ${l.featured ? 'on' : ''}`} onClick={() => patch(l.id, { featured: l.featured ? 0 : 1 })} title="Toggle featured"><Icon name="star" size={18} /></button></td>
              <td>{l.enquiries} enquiries<span>{l.views} views</span></td>
              <td><div className="row" style={{ gap: 4 }}>
                {l.status !== 'Pending' && l.status !== 'Draft' && <a className="icon-btn" href={`/property/${l.ref}`} target="_blank" rel="noreferrer" title="View"><Icon name="external" size={15} /></a>}
                <button className="icon-btn" onClick={() => setEdit(l)} title="Edit"><Icon name="edit" size={15} /></button>
                <button className="icon-btn" onClick={async () => { if (confirm(`Delete ${l.ref}?`)) { await call('DELETE', `/listings/${l.id}`); load(); } }} title="Delete"><Icon name="trash" size={15} /></button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows && list.length === 0 && <p className="muted center" style={{ padding: 40 }}>No listings match.</p>}
      {edit && <ListingEditor initial={edit.id ? edit : null} call={call} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------- content
function Content({ call }) {
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { call('GET', '/content').then(setV).catch(() => {}); }, [call]);
  if (!v) return <div className="skel" style={{ height: 300 }} />;
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const setT = (i, k) => (e) => setV((x) => ({ ...x, testimonials: x.testimonials.map((t, j) => (j === i ? { ...t, [k]: e.target.value } : t)) }));
  const F = (k, l, area) => <label className="field"><span>{l}</span>{area ? <textarea className="input" rows={3} value={v[k] || ''} onChange={set(k)} /> : <input className="input" value={v[k] || ''} onChange={set(k)} />}</label>;
  return (
    <form className="adm-card form" onSubmit={async (e) => { e.preventDefault(); setV(await call('PUT', '/content', v)); setMsg('Saved. Changes are live on the website.'); setTimeout(() => setMsg(''), 3000); }}>
      <h3>Home page</h3>
      {F('hero_eyebrow', 'Hero badge text')}{F('hero_title', 'Hero headline')}{F('hero_subtitle', 'Hero sub-headline', true)}
      {F('intro_title', 'About page subtitle')}{F('intro_text', 'About / footer text', true)}
      <h3 style={{ marginTop: 20 }}>Contact details</h3>
      <div className="adm-3">{F('phone', 'Phone')}{F('whatsapp', 'WhatsApp')}{F('email', 'Email')}</div>
      <div className="adm-3">{F('hours', 'Office hours')}{F('tagline', 'Top bar tagline')}{F('brand', 'Brand name')}</div>
      {F('address', 'Address')}
      <h3 style={{ marginTop: 20 }}>Testimonials</h3>
      {(v.testimonials || []).map((t, i) => (
        <div key={i} className="adm-3" style={{ gridTemplateColumns: '1fr 1fr 2fr' }}>
          <label className="field"><span>Name</span><input className="input" value={t.name} onChange={setT(i, 'name')} /></label>
          <label className="field"><span>Role</span><input className="input" value={t.role} onChange={setT(i, 'role')} /></label>
          <label className="field"><span>Quote</span><textarea className="input" rows={2} value={t.text} onChange={setT(i, 'text')} /></label>
        </div>
      ))}
      <div className="row"><button className="btn btn-primary btn-sm">Save changes</button>{msg && <span style={{ color: 'var(--green)', fontWeight: 700 }}>{msg}</span>}</div>
    </form>
  );
}

const TABS = [['overview', 'Overview', 'layout'], ['enquiries', 'Enquiries', 'inbox'], ['listings', 'Listings', 'home'], ['content', 'Website Content', 'text']];
export default function Admin() {
  const { token, setToken, logout, call } = useAdmin();
  const [tab, setTab] = useState('overview');
  useEffect(() => { document.title = 'Admin · JESA Estates'; }, []);
  if (!token) return <Login onToken={setToken} />;
  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="row" style={{ gap: 10, padding: '0 6px 26px' }}><span className="logo-mark">J</span><div><b style={{ fontSize: 15, color: '#fff' }}>JESA Estates</b><div style={{ fontSize: 11.5, opacity: .6 }}>Admin panel</div></div></div>
        {TABS.map(([k, l, i]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}><Icon name={i} size={18} />{l}</button>)}
        <div style={{ marginTop: 'auto' }}>
          <a href="/" target="_blank" rel="noreferrer"><Icon name="external" size={18} />View website</a>
          <button onClick={logout}><Icon name="logout" size={18} />Sign out</button>
        </div>
      </aside>
      <section className="adm-main">
        <h1 className="h2" style={{ marginBottom: 22 }}>{TABS.find((t) => t[0] === tab)[1]}</h1>
        {tab === 'overview' && <Overview call={call} go={setTab} />}
        {tab === 'enquiries' && <Enquiries call={call} />}
        {tab === 'listings' && <Listings call={call} />}
        {tab === 'content' && <Content call={call} />}
      </section>
    </div>
  );
}
