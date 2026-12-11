// Search results page: filter sidebar + detailed list cards (portal style). All filters live in the URL.
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { ListCard, ListSkeleton } from '../components/PropertyCard.jsx';
import { useFetch, qs, TYPE, GROUPS, PRICE_STEPS, shortMoney } from '../lib.js';

const PAGES = {
  buy: { type: 'Sale', title: 'Property for Sale', crumb: 'Buy' },
  rent: { type: 'Rent', title: 'Property for Rent', crumb: 'Rent' },
  lease: { type: 'Lease', title: 'Commercial Property for Lease', crumb: 'Lease', group: 'commercial' },
  commercial: { title: 'Commercial Property', crumb: 'Commercial', group: 'commercial' },
  plots: { type: 'Sale', title: 'Plots & Land for Sale', crumb: 'Plots', group: 'land' },
  projects: { type: 'Sale', title: 'New Projects', crumb: 'New Projects', posted_by: 'Builder' },
  all: { title: 'Properties', crumb: 'All properties' },
};
const MULTI = ['category', 'beds', 'posted_by', 'furnishing', 'locality'];
const SORTS = [['relevance', 'Relevance'], ['newest', 'Newest first'], ['price_asc', 'Price: Low to High'], ['price_desc', 'Price: High to Low'], ['sqft_asc', 'Price / sqft: Low to High']];

function Check({ on, label, count, onClick }) {
  return <button type="button" className={`fcheck ${on ? 'on' : ''}`} onClick={onClick}><i>{on && <Icon name="check" size={12} stroke={3} />}</i><span>{label}</span>{count !== undefined && <em>{count}</em>}</button>;
}
function Group({ title, children, open: initial = true }) {
  const [open, setOpen] = useState(initial);
  return <div className="fgroup"><button type="button" className="fgroup-h" onClick={() => setOpen(!open)}>{title}<Icon name={open ? 'up' : 'down'} size={16} /></button>{open && <div className="fgroup-b">{children}</div>}</div>;
}

export default function Listings({ page = 'all' }) {
  const conf = PAGES[page];
  const [sp, setSp] = useSearchParams();
  const [drawer, setDrawer] = useState(false);
  const p = Object.fromEntries(sp.entries());
  const type = conf.type || (TYPE[p.type] ? p.type : undefined);
  const group = conf.group || p.group;
  const query = { ...p, type, group, posted_by: p.posted_by || conf.posted_by, limit: 10 };
  const { data, loading } = useFetch('/listings' + qs(query));
  const f = data?.facets || {};

  const setParam = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v === undefined || v === null || v === '' ? next.delete(k) : next.set(k, v)));
    if (!('page' in patch)) next.delete('page');
    setSp(next);
  };
  const toggle = (k, v) => {
    const cur = (p[k] || '').split(',').filter(Boolean);
    const nxt = cur.includes(String(v)) ? cur.filter((x) => x !== String(v)) : [...cur, String(v)];
    setParam({ [k]: nxt.join(',') });
  };
  const has = (k, v) => (p[k] || '').split(',').includes(String(v));

  const place = p.locality && !p.locality.includes(',') ? `${p.locality}, ${p.town}` : p.town || 'Kanyakumari District';
  const catLabel = p.category && !p.category.includes(',') ? (p.category === 'Apartment' ? 'Flats' : p.category + (p.category.endsWith('s') ? '' : 's')) : null;
  const heading = catLabel ? `${catLabel} for ${type === 'Rent' ? 'Rent' : type === 'Lease' ? 'Lease' : 'Sale'}` : conf.title;
  useEffect(() => { document.title = `${heading} in ${place} · JESA Estates`; }, [heading, place]);

  const cats = group ? GROUPS[group].cats : type === 'Rent' ? [...GROUPS.residential.cats, ...GROUPS.commercial.cats] : Object.values(GROUPS).flatMap((g) => g.cats);
  const catCount = Object.fromEntries((f.categories || []).map((x) => [x.name, x.count]));
  const steps = PRICE_STEPS[type || 'Sale'];
  const applied = useMemo(() => {
    const a = [];
    MULTI.forEach((k) => (p[k] || '').split(',').filter(Boolean).forEach((v) => a.push([k, v, k === 'beds' ? `${v}${v === '4' ? '+' : ''} BHK` : v])));
    if (p.town) a.push(['town', p.town, p.town]);
    if (p.min || p.max) a.push(['price', '', `${p.min ? shortMoney(+p.min) : 'Min'} – ${p.max ? shortMoney(+p.max) : 'Max'}`]);
    if (p.possession) a.push(['possession', p.possession, p.possession]);
    if (p.verified) a.push(['verified', '1', 'Verified only']);
    if (p.q) a.push(['q', p.q, `“${p.q}”`]);
    if (p.min_area || p.max_area) a.push(['area', '', `${p.min_area || 0} – ${p.max_area || '∞'} sqft`]);
    return a;
  }, [sp]); // eslint-disable-line
  const removeChip = ([k, v]) => {
    if (k === 'price') return setParam({ min: '', max: '' });
    if (k === 'area') return setParam({ min_area: '', max_area: '' });
    if (k === 'town') return setParam({ town: '', locality: '' });
    if (MULTI.includes(k)) return toggle(k, v);
    setParam({ [k]: '' });
  };
  const clearAll = () => setSp(new URLSearchParams(p.type && !conf.type ? { type: p.type } : {}));
  const isHomes = !group || group === 'residential';

  const sidebar = (
    <aside className={`filters ${drawer ? 'open' : ''}`}>
      <div className="filters-head"><b>Filters</b>{applied.length > 0 && <button className="link-btn" onClick={clearAll}>Clear all</button>}<button className="icon-btn show-m" onClick={() => setDrawer(false)}><Icon name="close" size={20} /></button></div>
      {applied.length > 0 && <div className="applied">{applied.map((a) => <button key={a.join()} onClick={() => removeChip(a)}>{a[2]}<Icon name="close" size={12} /></button>)}</div>}

      {page === 'commercial' && (
        <Group title="Looking to">
          <div className="chips">{[['', 'All'], ['Lease', 'Lease'], ['Rent', 'Rent'], ['Sale', 'Buy']].map(([v, l]) => <button key={l} className={`chip ${(p.type || '') === v ? 'on' : ''}`} onClick={() => setParam({ type: v })}>{l}</button>)}</div>
        </Group>
      )}

      <Group title={`Budget${type === 'Sale' || !type ? '' : ' (per month)'}`}>
        <div className="grid-2">
          <select className="input" value={p.min || ''} onChange={(e) => setParam({ min: e.target.value })}><option value="">Min</option>{steps.map((s) => <option key={s} value={s}>{shortMoney(s)}</option>)}</select>
          <select className="input" value={p.max || ''} onChange={(e) => setParam({ max: e.target.value })}><option value="">Max</option>{steps.map((s) => <option key={s} value={s}>{shortMoney(s)}</option>)}</select>
        </div>
      </Group>

      <Group title="Type of property">
        {cats.map((c) => <Check key={c} on={has('category', c)} label={c === 'Apartment' ? 'Flat / Apartment' : c} count={catCount[c] || 0} onClick={() => toggle('category', c)} />)}
      </Group>

      {isHomes && (
        <Group title="No. of bedrooms">
          <div className="chips">{[1, 2, 3, 4].map((b) => <button key={b} className={`chip ${has('beds', b) ? 'on' : ''}`} onClick={() => toggle('beds', b)}><Icon name="plus" size={12} />{b}{b === 4 ? '+' : ''} BHK</button>)}</div>
        </Group>
      )}

      <Group title="Town">
        <select className="input" value={p.town || ''} onChange={(e) => setParam({ town: e.target.value, locality: '' })}>
          <option value="">All towns ({(f.towns || []).reduce((a, b) => a + b.count, 0)})</option>
          {(f.towns || []).map((t) => <option key={t.name} value={t.name}>{t.name} ({t.count})</option>)}
        </select>
        {p.town && (f.localities || []).length > 0 && <div style={{ marginTop: 10 }}>{f.localities.map((l) => <Check key={l.name} on={has('locality', l.name)} label={l.name} count={l.count} onClick={() => toggle('locality', l.name)} />)}</div>}
      </Group>

      {page !== 'projects' && (
        <Group title="Posted by">
          {['Owner', 'Agent', 'Builder'].map((x) => { const c = (f.posted_by || []).find((y) => y.name === x)?.count || 0; return <Check key={x} on={has('posted_by', x)} label={x === 'Agent' ? 'Agent (JESA Estates)' : x} count={c} onClick={() => toggle('posted_by', x)} />; })}
        </Group>
      )}

      {group !== 'land' && (
        <Group title="Construction status">
          <div className="chips">{['Ready to Move', 'Under Construction'].map((x) => <button key={x} className={`chip ${p.possession === x ? 'on' : ''}`} onClick={() => setParam({ possession: p.possession === x ? '' : x })}>{x}</button>)}</div>
        </Group>
      )}

      {group !== 'land' && (
        <Group title="Furnishing status" open={false}>
          {(f.furnishing || []).map((x) => <Check key={x.name} on={has('furnishing', x.name)} label={x.name} count={x.count} onClick={() => toggle('furnishing', x.name)} />)}
        </Group>
      )}

      {group !== 'land' && (
        <Group title="Area (sqft)" open={false}>
          <div className="grid-2">
            <input key={"a" + (p.min_area || "")} className="input" type="number" placeholder="Min" defaultValue={p.min_area || ''} onBlur={(e) => setParam({ min_area: e.target.value })} />
            <input key={"b" + (p.max_area || "")} className="input" type="number" placeholder="Max" defaultValue={p.max_area || ''} onBlur={(e) => setParam({ max_area: e.target.value })} />
          </div>
        </Group>
      )}

      <Group title="Verified">
        <Check on={p.verified === '1'} label="Verified properties only" onClick={() => setParam({ verified: p.verified === '1' ? '' : '1' })} />
      </Group>
      <button className="btn btn-primary btn-block show-m" onClick={() => setDrawer(false)}>Show {data?.total ?? ''} properties</button>
    </aside>
  );

  const pages = data?.pages || 1;
  const cur = data?.page || 1;
  const nums = [...new Set([1, cur - 1, cur, cur + 1, pages])].filter((x) => x >= 1 && x <= pages).sort((a, b) => a - b);

  return (
    <div className="srp wrap">
      <nav className="crumbs"><Link to="/">Home</Link><Icon name="right" size={13} /><Link to={`/${page === 'all' ? 'properties' : page}`}>{conf.crumb}</Link>{p.town && <><Icon name="right" size={13} /><span>{p.town}</span></>}</nav>
      <div className="srp-grid">
        {sidebar}
        <div className="srp-main">
          <div className="srp-head">
            <div>
              <h1>{heading} in {place}</h1>
              <p className="muted">{loading && !data ? 'Searching…' : `${data?.total || 0} results${data?.total ? ` · Showing ${(cur - 1) * 10 + 1}–${Math.min(cur * 10, data.total)}` : ''}`}</p>
            </div>
            <div className="srp-tools">
              <button className="btn btn-outline btn-sm show-m" onClick={() => setDrawer(true)}><Icon name="filter" size={15} />Filters{applied.length ? ` (${applied.length})` : ''}</button>
              <label className="sort">Sort by<select value={p.sort || 'relevance'} onChange={(e) => setParam({ sort: e.target.value })}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            </div>
          </div>
          {!conf.type && page !== 'commercial' && (
            <div className="type-tabs">{[['', 'All'], ['Sale', 'Buy'], ['Rent', 'Rent'], ['Lease', 'Lease']].map(([v, l]) => <button key={l} className={(p.type || '') === v ? 'on' : ''} onClick={() => setParam({ type: v })}>{l}</button>)}</div>
          )}
          <div className="srp-list">
            {loading && !data && [1, 2, 3].map((i) => <ListSkeleton key={i} />)}
            {data?.rows.map((l) => <ListCard key={l.id} l={l} />)}
            {data && data.rows.length === 0 && (
              <div className="empty">
                <Icon name="search" size={34} />
                <h3>No properties match these filters</h3>
                <p className="muted">Try removing a filter, or tell us what you need and we will find it for you.</p>
                <div className="row" style={{ justifyContent: 'center', gap: 10 }}><button className="btn btn-outline btn-sm" onClick={clearAll}>Clear filters</button><Link className="btn btn-primary btn-sm" to="/contact">Post a requirement</Link></div>
              </div>
            )}
          </div>
          {pages > 1 && (
            <div className="pager">
              <button disabled={cur <= 1} onClick={() => { setParam({ page: cur - 1 }); window.scrollTo(0, 0); }}><Icon name="left" size={16} />Prev</button>
              {nums.map((n, i) => <span key={n} className="row" style={{ gap: 6 }}>{i > 0 && n - nums[i - 1] > 1 && <em>…</em>}<button className={n === cur ? 'on' : ''} onClick={() => { setParam({ page: n }); window.scrollTo(0, 0); }}>{n}</button></span>)}
              <button disabled={cur >= pages} onClick={() => { setParam({ page: cur + 1 }); window.scrollTo(0, 0); }}>Next<Icon name="right" size={16} /></button>
            </div>
          )}
          <div className="srp-cta">
            <Icon name="headset" size={28} />
            <div><b>Didn’t find the right property?</b><span>Share your requirement and a JESA advisor will call you with options.</span></div>
            <Link to="/contact" className="btn btn-primary btn-sm">Get a call back</Link>
          </div>
        </div>
      </div>
      {drawer && <div className="filters-overlay" onClick={() => setDrawer(false)} />}
    </div>
  );
}
