import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { ListCard } from '../components/PropertyCard.jsx';
import { GeneralForm } from '../components/EnquiryForm.jsx';
import { api, request, useFetch, useSite, useShortlist, GROUPS, TOWNS, phoneHref, waHref, money } from '../lib.js';

// ------------------------------------------------------------------ Post Property (FREE)
const AMENITIES = ['Lift', 'Power Backup', 'Car Parking', 'Security', 'CCTV', 'Gated Community', 'Swimming Pool', 'Gym', 'Club House', 'Garden', 'Children Play Area', 'Rainwater Harvesting', 'Water Storage', 'Borewell', 'Solar Water Heater', 'Intercom', 'Vaastu Compliant', 'Sea View'];
const START = { posted_by: 'Owner', listing_type: 'Sale', category: 'Apartment', town: 'Nagercoil', locality: '', project: '', bedrooms: 2, bathrooms: 2, balconies: 1, built_area: '', carpet_area: '', land_area: '', land_unit: 'cents', floor_no: '', total_floors: '', furnishing: 'Semi-Furnished', facing: 'East', possession: 'Ready to Move', possession_date: '', transaction_type: 'Resale', year_built: '', parking: 1, price: '', deposit: '', amenities: [], title: '', description: '', images: [], name: '', phone: '', email: '', website: '' };

function Chips({ value, options, onChange }) {
  return <div className="chips">{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <button type="button" key={String(v)} className={`chip ${String(value) === String(v) ? 'on' : ''}`} onClick={() => onChange(v)}>{l}</button>; })}</div>;
}

export function PostProperty() {
  const site = useSite();
  const [step, setStep] = useState(1);
  const [v, setV] = useState(START);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(0);
  const [done, setDone] = useState(null);
  const file = useRef();
  useEffect(() => { document.title = 'Post Property FREE · JESA Estates'; }, []);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);
  const set = (k) => (x) => setV((s) => ({ ...s, [k]: x?.target ? x.target.value : x }));
  const land = GROUPS.land.cats.includes(v.category);
  const home = GROUPS.residential.cats.includes(v.category);
  const cats = v.listing_type === 'Sale' ? Object.values(GROUPS).flatMap((g) => g.cats) : [...GROUPS.residential.cats, ...GROUPS.commercial.cats];
  const localities = [...new Set((site.locations || []).filter((l) => l.town === v.town).map((l) => l.locality).filter(Boolean))];

  const upload = async (files) => {
    for (const f of [...files].slice(0, 12 - v.images.length)) {
      setUp((n) => n + 1);
      const fd = new FormData(); fd.append('file', f);
      try { const r = await request('POST', '/public-upload', fd); setV((s) => ({ ...s, images: [...s.images, r.url] })); } catch (e) { setErr(e.message); } finally { setUp((n) => n - 1); }
    }
  };
  const next = (e) => {
    e.preventDefault(); setErr('');
    if (step === 2) {
      if (!(Number(v.price) > 0)) return setErr(`Please enter the ${v.listing_type === 'Sale' ? 'expected price' : 'monthly rent'}`);
      if (land ? !(Number(v.land_area) > 0) : !(Number(v.built_area) > 0)) return setErr(land ? 'Please enter the plot area' : 'Please enter the built-up area');
    }
    setStep(step + 1);
  };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { setDone(await api.post('/post-property', v)); } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };
  const score = Math.min(100, 30 + (v.locality ? 10 : 0) + (v.images.length ? 25 : 0) + (v.description.length > 40 ? 15 : 0) + (v.amenities.length ? 10 : 0) + (v.price ? 10 : 0));

  if (done) return (
    <div className="wrap post-done">
      <div className="card">
        <div className="ok-icon big"><Icon name="check" size={36} /></div>
        <h1>Your property has been submitted!</h1>
        <p>Reference <b>{done.ref}</b>. Our team will review it and call you on <b>+91 {v.phone.replace(/^\+?91/, '')}</b>. It usually goes live within a few hours. We may visit to mark it <b>Verified</b>.</p>
        <div className="row" style={{ justifyContent: 'center', gap: 12, marginTop: 24 }}><Link to="/" className="btn btn-outline">Back to home</Link><button className="btn btn-primary" onClick={() => { setV(START); setStep(1); setDone(null); }}>Post another property</button></div>
      </div>
    </div>
  );

  return (
    <div className="post-page">
      <div className="wrap post-grid">
        <aside className="post-side">
          <h1>Sell or rent your property <span>for FREE</span></h1>
          <ul>
            <li><Icon name="users" size={20} />Reach buyers and tenants across Kanyakumari district</li>
            <li><Icon name="call" size={20} />Get enquiries directly on your phone</li>
            <li><Icon name="verified" size={20} />Free verification by the JESA team</li>
            <li><Icon name="rupee" size={20} />No listing charges, ever</li>
          </ul>
          <div className="score"><div className="between"><span>Listing quality</span><b>{score}%</b></div><div className="bar"><i style={{ width: `${score}%` }} /></div><small>Listings with photos and a description get up to 3× more enquiries.</small></div>
          <p className="muted" style={{ marginTop: 24 }}>Need help? Call <a href={phoneHref(site.content?.phone)} className="link">{site.content?.phone}</a></p>
        </aside>

        <div className="card post-form">
          <div className="steps">{['Basic details', 'Property details', 'Photos & contact'].map((s, i) => <div key={s} className={step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''}><i>{step > i + 1 ? <Icon name="check" size={14} stroke={3} /> : i + 1}</i><span>{s}</span></div>)}</div>

          {step === 1 && (
            <form onSubmit={next} className="form">
              <div className="field"><span>You are</span><Chips value={v.posted_by} options={['Owner', 'Agent', 'Builder']} onChange={set('posted_by')} /></div>
              <div className="field"><span>You want to</span><Chips value={v.listing_type} options={[['Sale', 'Sell'], ['Rent', 'Rent out'], ['Lease', 'Lease out']]} onChange={(x) => setV((s) => ({ ...s, listing_type: x, category: x === 'Lease' ? 'Office Space' : s.category === 'Plot' || s.category === 'Farm Land' ? 'Apartment' : s.category }))} /></div>
              <div className="field"><span>Property type</span>
                {Object.entries(GROUPS).map(([g, { label, cats: gc }]) => { const opts = gc.filter((c) => cats.includes(c)); return opts.length ? <div key={g} className="type-group"><small>{label}</small><Chips value={v.category} options={opts.map((c) => [c, c === 'Apartment' ? 'Flat / Apartment' : c])} onChange={set('category')} /></div> : null; })}
              </div>
              <div className="grid-2">
                <label className="field"><span>Town</span><select className="input" value={v.town} onChange={(e) => setV((s) => ({ ...s, town: e.target.value, locality: '' }))}>{TOWNS.map((t) => <option key={t}>{t}</option>)}</select></label>
                <label className="field"><span>Locality / area</span><input className="input" list="locs" value={v.locality} onChange={set('locality')} placeholder="e.g. Vadasery" /><datalist id="locs">{localities.map((l) => <option key={l} value={l} />)}</datalist></label>
              </div>
              {v.posted_by === 'Builder' && <label className="field"><span>Project name</span><input className="input" value={v.project} onChange={set('project')} placeholder="e.g. Cape Crest Residency" /></label>}
              <div className="form-foot"><span className="muted">Step 1 of 3</span><button className="btn btn-primary">Continue<Icon name="arrow" size={16} /></button></div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={next} className="form">
              {home && <div className="field"><span>Bedrooms</span><Chips value={v.bedrooms} options={[[1, '1 BHK'], [2, '2 BHK'], [3, '3 BHK'], [4, '4 BHK'], [5, '5+ BHK']]} onChange={set('bedrooms')} /></div>}
              {!land && <div className="grid-2">
                <div className="field"><span>Bathrooms</span><Chips value={v.bathrooms} options={[1, 2, 3, 4]} onChange={set('bathrooms')} /></div>
                {home && <div className="field"><span>Balconies</span><Chips value={v.balconies} options={[0, 1, 2, 3]} onChange={set('balconies')} /></div>}
              </div>}
              {!land ? (
                <div className="grid-3">
                  <label className="field"><span>Built-up area (sqft) *</span><input className="input" type="number" min="50" value={v.built_area} onChange={set('built_area')} /></label>
                  <label className="field"><span>Carpet area (sqft)</span><input className="input" type="number" value={v.carpet_area} onChange={set('carpet_area')} /></label>
                  <label className="field"><span>Land area (cents)</span><input className="input" type="number" step="0.5" value={v.land_area} onChange={set('land_area')} /></label>
                </div>
              ) : (
                <div className="grid-2">
                  <label className="field"><span>Plot area *</span><input className="input" type="number" step="0.01" min="0.1" value={v.land_area} onChange={set('land_area')} /></label>
                  <div className="field"><span>Unit</span><Chips value={v.land_unit} options={['cents', 'acres']} onChange={set('land_unit')} /></div>
                </div>
              )}
              {!land && <div className="grid-3">
                <label className="field"><span>Floor no. (0 = ground)</span><input className="input" type="number" min="0" value={v.floor_no} onChange={set('floor_no')} /></label>
                <label className="field"><span>Total floors</span><input className="input" type="number" min="1" value={v.total_floors} onChange={set('total_floors')} /></label>
                <label className="field"><span>Car parking</span><input className="input" type="number" min="0" value={v.parking} onChange={set('parking')} /></label>
              </div>}
              {!land && <div className="field"><span>Furnishing</span><Chips value={v.furnishing} options={home ? ['Fully Furnished', 'Semi-Furnished', 'Unfurnished'] : ['Fully Furnished', 'Warm Shell', 'Bare Shell']} onChange={set('furnishing')} /></div>}
              <div className="grid-2">
                <div className="field"><span>Facing</span><Chips value={v.facing} options={['East', 'North', 'West', 'South']} onChange={set('facing')} /></div>
                {!land && <div className="field"><span>Possession</span><Chips value={v.possession} options={['Ready to Move', 'Under Construction']} onChange={set('possession')} /></div>}
              </div>
              {v.possession === 'Under Construction' && !land && <label className="field"><span>Expected possession</span><input className="input" value={v.possession_date} onChange={set('possession_date')} placeholder="e.g. Dec 2027" /></label>}
              {v.listing_type === 'Sale' && <div className="field"><span>Transaction type</span><Chips value={v.transaction_type} options={['Resale', 'New Property']} onChange={set('transaction_type')} /></div>}
              <div className="grid-2">
                <label className="field"><span>{v.listing_type === 'Sale' ? 'Expected price (₹) *' : 'Monthly rent (₹) *'}</span><input className="input" type="number" min="1" value={v.price} onChange={set('price')} placeholder={v.listing_type === 'Sale' ? 'e.g. 6500000' : 'e.g. 15000'} />{Number(v.price) > 0 && <small className="hint">{money(v.price, v.listing_type === 'Sale' ? 'Sale' : 'Rent')}{v.listing_type !== 'Sale' && ' per month'}</small>}</label>
                {v.listing_type !== 'Sale' ? <label className="field"><span>Security deposit (₹)</span><input className="input" type="number" value={v.deposit} onChange={set('deposit')} /></label> : !land && <label className="field"><span>Year built</span><input className="input" type="number" min="1900" max="2030" value={v.year_built} onChange={set('year_built')} /></label>}
              </div>
              <div className="field"><span>Amenities</span><div className="chips">{AMENITIES.map((a) => <button type="button" key={a} className={`chip ${v.amenities.includes(a) ? 'on' : ''}`} onClick={() => setV((s) => ({ ...s, amenities: s.amenities.includes(a) ? s.amenities.filter((x) => x !== a) : [...s.amenities, a] }))}>{a}</button>)}</div></div>
              <label className="field"><span>Short title (optional)</span><input className="input" maxLength={90} value={v.title} onChange={set('title')} placeholder="e.g. Corner house near Vadasery bus stand" /></label>
              <label className="field"><span>Description</span><textarea className="input" rows={4} value={v.description} onChange={set('description')} placeholder="What makes your property special? Nearby schools, road width, water source, approvals…" /></label>
              {err && <div className="form-error">{err}</div>}
              <div className="form-foot"><button type="button" className="btn btn-outline" onClick={() => setStep(1)}>Back</button><button className="btn btn-primary">Continue<Icon name="arrow" size={16} /></button></div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={submit} className="form">
              <div className="field"><span>Photos ({v.images.length}/12). The first photo is the cover.</span>
                <div className="up-grid">
                  {v.images.map((src, i) => <div key={src} className="up-img"><img src={src} alt="" />{i === 0 && <em>Cover</em>}<button type="button" onClick={() => setV((s) => ({ ...s, images: s.images.filter((x) => x !== src) }))}><Icon name="close" size={14} /></button></div>)}
                  {v.images.length < 12 && <button type="button" className="up-add" onClick={() => file.current.click()}><Icon name="camera" size={24} />{up ? 'Uploading…' : 'Add photos'}<small>JPG, PNG or WebP · max 8 MB</small></button>}
                </div>
                <input ref={file} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
              </div>
              <div className="grid-2">
                <label className="field"><span>Your name *</span><input className="input" required value={v.name} onChange={set('name')} /></label>
                <label className="field"><span>Mobile number *</span><div className="phone-in"><em>+91</em><input className="input" required value={v.phone} onChange={set('phone')} inputMode="tel" /></div></label>
              </div>
              <label className="field"><span>Email (optional)</span><input className="input" type="email" value={v.email} onChange={set('email')} /></label>
              <input className="hp" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} aria-hidden="true" />
              <p className="fine"><Icon name="lock" size={12} /> Your number is shared only with people who enquire about your property.</p>
              {err && <div className="form-error">{err}</div>}
              <div className="form-foot"><button type="button" className="btn btn-outline" onClick={() => setStep(2)}>Back</button><button className="btn btn-primary" disabled={busy || up > 0}>{busy ? 'Submitting…' : 'Post Property'}</button></div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Shortlist
export function Shortlist() {
  const { ids } = useShortlist();
  const { data } = useFetch(`/listings?ids=${ids.join(',')}&limit=60&show=all`);
  useEffect(() => { document.title = 'Shortlisted properties · JESA Estates'; }, []);
  const rows = (data?.rows || []).filter((r) => ids.includes(r.id));
  return (
    <div className="wrap srp">
      <nav className="crumbs"><Link to="/">Home</Link><Icon name="right" size={13} /><span>Shortlist</span></nav>
      <div className="srp-head"><div><h1>Your shortlist</h1><p className="muted">{ids.length} saved {ids.length === 1 ? 'property' : 'properties'} · saved on this device</p></div></div>
      <div className="srp-list" style={{ maxWidth: 1000 }}>
        {rows.map((l) => <ListCard key={l.id} l={l} />)}
        {ids.length === 0 && <div className="empty"><Icon name="heart" size={34} /><h3>No shortlisted properties yet</h3><p className="muted">Tap the heart on any property to save it here.</p><Link to="/buy" className="btn btn-primary btn-sm">Browse properties</Link></div>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ About
export function About() {
  const site = useSite();
  const c = site.content || {};
  const st = site.stats || {};
  useEffect(() => { document.title = 'About JESA Estates · Kanyakumari Property Portal'; }, []);
  return (
    <>
      <section className="page-hero"><img src="/images/hero-sunrise.jpg" alt="" /><div className="wrap"><h1>About JESA Estates</h1><p>{c.intro_title}</p></div></section>
      <section className="sec">
        <div className="wrap about-grid">
          <div>
            <h2>Kanyakumari district’s own property portal</h2>
            <p className="lead">{c.intro_text}</p>
            <p className="lead">Owners, agents and builders list their properties with us for free. Buyers and tenants search by town, locality, budget and property type, then talk to the right person directly. Our local team verifies listings, helps with documents and stays with you until registration.</p>
          </div>
          <div className="about-stats">
            {[[st.available, 'Active listings'], [st.towns, 'Towns covered'], [st.verified, 'Verified listings'], [st.years, 'Years in Kanyakumari']].map(([v, l]) => <div key={l}><b>{v ?? '–'}</b><span>{l}</span></div>)}
          </div>
        </div>
      </section>
      <section className="sec tint">
        <div className="wrap">
          <div className="sec-head"><div><h2>How we help</h2></div></div>
          <div className="why">
            {[['search', 'Find', 'Search verified homes, plots and commercial spaces with detailed filters, photos and maps.'], ['user', 'Connect', 'Contact owners, builders or a JESA advisor directly by phone or WhatsApp.'], ['doc', 'Verify', 'We check patta, EC, approvals and title before you commit.'], ['key', 'Move in', 'Agreements, registration, home loans and handover, handled with you.']].map(([i, t, d]) => <div key={t}><span className="ex-icon"><Icon name={i} size={24} /></span><b>{t}</b><p>{d}</p></div>)}
          </div>
        </div>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ Contact
const mapSrc = (lat, lng, z = 0.012) => `https://www.openstreetmap.org/export/embed.html?bbox=${lng - z},${lat - z * 0.6},${lng + z},${lat + z * 0.6}&layer=mapnik&marker=${lat},${lng}`;
export function Contact() {
  const c = useSite().content || {};
  useEffect(() => { document.title = 'Contact JESA Estates · Nagercoil'; }, []);
  return (
    <div className="wrap srp">
      <nav className="crumbs"><Link to="/">Home</Link><Icon name="right" size={13} /><span>Contact us</span></nav>
      <div className="contact-grid">
        <div>
          <h1 className="page-h1">Contact us</h1>
          <p className="muted" style={{ marginBottom: 24 }}>Tell us what you are looking for, or visit our Nagercoil office.</p>
          <div className="contact-list">
            {[['phone', 'Call us', c.phone, phoneHref(c.phone)], ['wa', 'WhatsApp', c.whatsapp, waHref(c.whatsapp)], ['mail', 'Email', c.email, `mailto:${c.email}`], ['pin', 'Office', c.address], ['clock', 'Office hours', c.hours]].map(([i, l, v, h]) => v ? (
              <div key={l} className="card"><span className="ex-icon"><Icon name={i} size={20} /></span><div><span className="muted">{l}</span>{h ? <a href={h} target={i === 'wa' ? '_blank' : undefined} rel="noreferrer"><b>{v}</b></a> : <b>{v}</b>}</div></div>
            ) : null)}
          </div>
          <iframe className="map" style={{ marginTop: 18 }} title="Office location" src={mapSrc(8.1795, 77.4120)} />
        </div>
        <div className="card"><h2 className="card-h">Request a call back</h2><GeneralForm /></div>
      </div>
    </div>
  );
}
