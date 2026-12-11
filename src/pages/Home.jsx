import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon, { CATEGORY_ICON } from '../components/Icon.jsx';
import { TileCard, Rail, Heart } from '../components/PropertyCard.jsx';
import { GeneralForm } from '../components/EnquiryForm.jsx';
import { useSite, BUDGETS, GROUPS, money, qs } from '../lib.js';

const TABS = [
  ['buy', 'Buy', { type: 'Sale', path: '/buy' }],
  ['rent', 'Rent', { type: 'Rent', path: '/rent' }],
  ['commercial', 'Commercial', { type: 'Lease', path: '/commercial' }],
  ['plots', 'Plots / Land', { type: 'Sale', path: '/plots' }],
  ['projects', 'New Projects', { type: 'Sale', path: '/projects' }],
];
const TYPE_OPTS = {
  buy: [['', 'All residential'], ['Apartment', 'Flat / Apartment'], ['Independent House', 'Independent House'], ['Villa', 'Villa'], ['Beach House', 'Beach House'], ['Heritage Home', 'Heritage Home']],
  rent: [['', 'All residential'], ['Apartment', 'Flat / Apartment'], ['Independent House', 'Independent House'], ['Villa', 'Villa'], ['Shop / Showroom', 'Shop / Showroom']],
  commercial: [['', 'All commercial'], ['Office Space', 'Office Space'], ['Shop / Showroom', 'Shop / Showroom'], ['Hotel / Resort', 'Hotel / Resort']],
  plots: [['', 'Plots & land'], ['Plot', 'Residential Plot'], ['Farm Land', 'Farm Land']],
  projects: [['', 'All projects'], ['Apartment', 'Apartments'], ['Villa', 'Villas']],
};

function SearchBox({ locations = [] }) {
  const nav = useNavigate();
  const [tab, setTab] = useState('buy');
  const [q, setQ] = useState('');
  const [pick, setPick] = useState(null); // { town, locality }
  const [cat, setCat] = useState('');
  const [budget, setBudget] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef();
  const conf = TABS.find((t) => t[0] === tab)[2];

  useEffect(() => { const f = (e) => { if (!box.current?.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, []);
  const suggestions = useMemo(() => {
    const s = q.trim().toLowerCase();
    const towns = [...new Map(locations.map((l) => [l.town, { town: l.town, count: locations.filter((x) => x.town === l.town).reduce((a, b) => a + b.count, 0) }])).values()];
    const tw = towns.filter((t) => !s || t.town.toLowerCase().includes(s)).slice(0, s ? 4 : 6).map((t) => ({ ...t, label: t.town, sub: 'Town' }));
    const lc = s ? locations.filter((l) => l.locality && l.locality.toLowerCase().includes(s)).slice(0, 6).map((l) => ({ ...l, label: l.locality, sub: l.town })) : [];
    return [...tw, ...lc];
  }, [q, locations]);

  const go = (e) => {
    e?.preventDefault();
    const [min, max] = (budget || '-').split('-');
    const params = { category: cat || undefined, min: min || undefined, max: max || undefined };
    if (pick) { params.town = pick.town; if (pick.locality) params.locality = pick.locality; } else if (q.trim()) params.q = q.trim();
    nav(conf.path + qs(params));
  };
  const budgets = BUDGETS[tab === 'rent' ? 'Rent' : tab === 'commercial' ? 'Lease' : 'Sale'];
  return (
    <div className="search-card" ref={box}>
      <div className="search-tabs">
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setCat(''); setBudget(''); }}>{l}</button>)}
        <Link to="/post-property" className="tab-post">Post Property <b>FREE</b></Link>
      </div>
      <form className="search-row" onSubmit={go}>
        <label className="s-type"><select value={cat} onChange={(e) => setCat(e.target.value)}>{TYPE_OPTS[tab].map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select><Icon name="down" size={16} /></label>
        <div className="s-input">
          <Icon name="search" size={20} />
          <input value={pick ? `${pick.locality ? pick.locality + ', ' : ''}${pick.town}` : q} onFocus={() => setOpen(true)} onChange={(e) => { setPick(null); setQ(e.target.value); setOpen(true); }} placeholder='Enter locality or town, e.g. "Vadasery" or "Marthandam"' />
          {(q || pick) && <button type="button" className="s-clear" onClick={() => { setQ(''); setPick(null); }}><Icon name="close" size={16} /></button>}
          {open && suggestions.length > 0 && (
            <div className="suggest">
              {!q && <h6>Popular towns</h6>}
              {suggestions.map((s) => (
                <button type="button" key={s.label + s.sub} onClick={() => { setPick({ town: s.town, locality: s.sub === 'Town' ? null : s.locality }); setOpen(false); }}>
                  <Icon name="pin" size={15} /><span><b>{s.label}</b><small>{s.sub === 'Town' ? 'Town · Kanyakumari District' : `Locality in ${s.sub}`}</small></span><em>{s.count} properties</em>
                </button>
              ))}
            </div>
          )}
        </div>
        <label className="s-budget"><select value={budget} onChange={(e) => setBudget(e.target.value)}>{budgets.map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select><Icon name="down" size={16} /></label>
        <button className="btn btn-primary s-go"><Icon name="search" size={18} />Search</button>
      </form>
    </div>
  );
}

function Section({ title, sub, link, children, tone }) {
  return (
    <section className={`sec ${tone || ''}`}>
      <div className="wrap">
        <div className="sec-head">
          <div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
          {link && <Link to={link[0]} className="see-all">{link[1]}<Icon name="arrow" size={16} /></Link>}
        </div>
        {children}
      </div>
    </section>
  );
}

function ProjectCard({ l }) {
  return (
    <Link to={`/property/${l.ref}`} className="pcard">
      <div className="pcard-img"><img src={l.images[0]} alt={l.project} loading="lazy" /><Heart id={l.id} />{l.possession === 'Under Construction' ? <span className="badge uc">New Launch</span> : <span className="badge verified"><Icon name="verified" size={13} />Ready to move</span>}</div>
      <div className="pcard-body">
        <b>{l.project}</b>
        <span className="muted">by {l.poster_name}</span>
        <div className="pcard-loc"><Icon name="pin" size={13} />{l.locality}, {l.town}</div>
        <div className="pcard-row"><span>{l.bedrooms} BHK {l.category === 'Apartment' ? 'Flats' : l.category + 's'}</span><b>{money(l.price, 'Sale')}</b></div>
        <div className="pcard-foot">{l.possession === 'Under Construction' ? `Possession by ${l.possession_date}` : 'Ready to move'}</div>
      </div>
    </Link>
  );
}

export default function Home() {
  const site = useSite();
  const c = site.content || {};
  const st = site.stats || {};
  useEffect(() => { document.title = 'JESA Estates · Property in Kanyakumari: Buy, Rent, Lease, Plots'; }, []);
  const n = (t, g) => site.counts?.[t]?.[g] ?? 0;
  const explore = [
    ['Buying a home', 'home', '/buy?group=residential', n('Sale', 'residential'), 'Flats, houses & villas'],
    ['Renting a home', 'key', '/rent?group=residential', n('Rent', 'residential'), 'Family homes & flats'],
    ['Plots & land', 'land', '/plots', n('Sale', 'land'), 'Residential plots & farm land'],
    ['Commercial', 'office', '/commercial', n('Lease', 'commercial') + n('Rent', 'commercial') + n('Sale', 'commercial'), 'Offices, shops & hotels'],
    ['New projects', 'tower', '/projects', site.projects?.length || 0, 'From trusted builders'],
    ['Sell / rent out', 'tag', '/post-property', null, 'Post your property FREE'],
  ];
  const catCounts = useMemo(() => {
    const m = {};
    (site.categories || []).forEach((r) => { m[r.category] = (m[r.category] || 0) + r.count; });
    return m;
  }, [site.categories]);

  return (
    <>
      <section className="hero">
        <img className="hero-bg" src="/images/coast-aerial.jpg" alt="" />
        <div className="wrap hero-in">
          <span className="hero-kicker"><Icon name="verified" size={16} />{c.hero_eyebrow || 'Kanyakumari District’s own property portal'}</span>
          <h1>{c.hero_title || 'Find your perfect property in Kanyakumari'}</h1>
          <p className="hero-sub">{c.hero_subtitle}</p>
          <SearchBox locations={site.locations} />
          <div className="hero-pop">
            <span>Popular:</span>
            {[['Flats in Nagercoil', '/buy?category=Apartment&town=Nagercoil'], ['Houses for rent', '/rent?category=Independent%20House'], ['Plots in Kanyakumari', '/plots?town=Kanyakumari'], ['Owner properties', '/buy?posted_by=Owner'], ['Beach houses', '/buy?category=Beach%20House']].map(([l, h]) => <Link key={l} to={h}>{l}</Link>)}
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="trust-bar">
          {[['home', st.available, 'Active properties'], ['user', st.owners, 'Direct owner listings'], ['verified', st.verified, 'Verified by JESA'], ['pin', st.localities, `Localities in ${st.towns || 0} towns`], ['thumb', st.closed ? `${st.closed}+` : null, 'Happy customers']].map(([i, v, l]) => (
            <div key={l}><Icon name={i} size={22} /><b>{v ?? '–'}</b><span>{l}</span></div>
          ))}
        </div>
      </div>

      <Section title="Get started with exploring real estate options" sub="Everything in Kanyakumari district, in one place">
        <div className="explore">
          {explore.map(([t, i, h, count, sub]) => (
            <Link key={t} to={h} className="explore-card"><span className="ex-icon"><Icon name={i} size={26} /></span><b>{t}</b><span>{sub}</span>{count !== null && <em>{count} properties</em>}{count === null && <em className="free">FREE</em>}</Link>
          ))}
        </div>
      </Section>

      <Section title="Featured properties" sub="Hand-picked and verified by the JESA team" link={['/buy?verified=1', 'See all properties']} tone="tint">
        <Rail>{(site.featured || []).map((l) => <TileCard key={l.id} l={l} />)}</Rail>
      </Section>

      <Section title="Properties posted directly by owners" sub="Talk to the owner directly. No middlemen." link={['/buy?posted_by=Owner', 'See all owner properties']}>
        <Rail>{(site.owners || []).map((l) => <TileCard key={l.id} l={l} />)}</Rail>
      </Section>

      <Section title="New projects in Kanyakumari district" sub="Ready-to-move and upcoming projects from local builders" link={['/projects', 'View all projects']} tone="tint">
        <Rail>{(site.projects || []).map((l) => <ProjectCard key={l.id} l={l} />)}</Rail>
      </Section>

      <Section title="Explore by property type">
        <div className="types">
          {Object.entries(GROUPS).flatMap(([g, { cats }]) => cats.map((cat) => ({ g, cat }))).filter(({ cat }) => catCounts[cat]).map(({ g, cat }) => (
            <Link key={cat} to={`/${g === 'commercial' ? 'commercial' : g === 'land' ? 'plots' : 'buy'}?category=${encodeURIComponent(cat)}`} className="type-card">
              <Icon name={CATEGORY_ICON[cat]} size={24} /><b>{cat === 'Apartment' ? 'Flats / Apartments' : cat}</b><span>{catCounts[cat]} properties</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="Top towns in Kanyakumari district" sub="Average prices and live listings, updated as properties are added" tone="tint">
        <div className="towns">
          {(site.towns || []).slice(0, 8).map((t) => (
            <div key={t.town} className="town-card">
              <Link to={`/buy?town=${encodeURIComponent(t.town)}`} className="town-img"><img src={t.cover} alt={t.town} loading="lazy" /><b>{t.town}</b></Link>
              <div className="town-body">
                <div><span>Avg. price</span><b>{t.avg_sqft ? `₹${t.avg_sqft.toLocaleString('en-IN')}/sqft` : '–'}</b></div>
                <div><span>Listings</span><b>{t.count}</b></div>
              </div>
              <div className="town-links"><Link to={`/buy?town=${encodeURIComponent(t.town)}`}>Buy ({t.sale})</Link><Link to={`/rent?town=${encodeURIComponent(t.town)}`}>Rent ({t.rent})</Link></div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Fresh rentals" sub="Homes and shops listed for rent this month" link={['/rent', 'See all rentals']}>
        <Rail>{(site.rentals || []).map((l) => <TileCard key={l.id} l={l} />)}</Rail>
      </Section>

      <Section title="Buy by budget">
        <div className="budgets">
          {BUDGETS.Sale.slice(1).map(([v, l]) => { const [min, max] = v.split('-'); return <Link key={v} to={`/buy${qs({ min, max })}`}><Icon name="rupee" size={16} />{l}</Link>; })}
        </div>
      </Section>

      <section className="post-band">
        <div className="wrap post-band-in">
          <div>
            <span className="tag-free">FREE</span>
            <h2>Sell or rent out your property faster</h2>
            <ul>
              <li><Icon name="check-circle" size={18} />Reach serious buyers and tenants across Kanyakumari district</li>
              <li><Icon name="check-circle" size={18} />Get calls directly on your phone, at no cost</li>
              <li><Icon name="check-circle" size={18} />Free verification and photo tips from the JESA team</li>
            </ul>
            <Link to="/post-property" className="btn btn-white">Post Property FREE<Icon name="arrow" size={16} /></Link>
          </div>
          <img src="/images/modern-house.jpg" alt="" />
        </div>
      </section>

      <Section title="Why JESA Estates?">
        <div className="why">
          {[['verified', 'Verified listings', 'Our local team checks documents and visits properties before marking them verified.'], ['user', 'Talk to owners directly', 'Owner listings connect you straight to the owner. No hidden brokerage.'], ['pin', 'Only Kanyakumari', 'Every listing is in Kanyakumari district, from Nagercoil to Marthandam.'], ['doc', 'Legal & loan help', 'Patta, EC and title checks, plus home loan guidance from our partners.']].map(([i, t, d]) => (
            <div key={t}><span className="ex-icon"><Icon name={i} size={24} /></span><b>{t}</b><p>{d}</p></div>
          ))}
        </div>
      </Section>

      {(c.testimonials || []).length > 0 && (
        <Section title="What our customers say" tone="tint">
          <div className="reviews">
            {c.testimonials.map((t) => (
              <figure key={t.name}><div className="stars">{[1, 2, 3, 4, 5].map((s) => <Icon key={s} name="star" size={16} />)}</div><blockquote>“{t.text}”</blockquote><figcaption><span className="avatar">{t.name[0]}</span><div><b>{t.name}</b><span>{t.role}</span></div></figcaption></figure>
            ))}
          </div>
        </Section>
      )}

      <section className="sec">
        <div className="wrap callback">
          <div>
            <h2>Can’t find what you are looking for?</h2>
            <p>Tell us your requirement. A JESA property advisor will call you with matching properties, usually the same day.</p>
            <div className="callback-points">
              <span><Icon name="headset" size={18} />{c.phone}</span>
              <span><Icon name="clock" size={18} />{c.hours}</span>
            </div>
          </div>
          <GeneralForm />
        </div>
      </section>
    </>
  );
}

