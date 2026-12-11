import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import ContactModal from './EnquiryForm.jsx';
import { money, per, rate, headline, sqft, land, isLand, isHome, floorText, ago, useShortlist } from '../lib.js';

export function Heart({ id, className = '' }) {
  const { has, toggle } = useShortlist();
  const on = has(id);
  return (
    <button type="button" className={`heart ${on ? 'on' : ''} ${className}`} title={on ? 'Remove from shortlist' : 'Shortlist'} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id); }}>
      <Icon name="heart" size={18} />
    </button>
  );
}

export function Badges({ l }) {
  return (
    <>
      {l.verified ? <span className="badge verified"><Icon name="verified" size={13} />Verified</span> : null}
      {l.posted_by === 'Owner' && <span className="badge owner">Owner</span>}
      {l.possession === 'Under Construction' && <span className="badge uc">New Launch</span>}
      {l.status === 'Under Offer' && <span className="badge offer">Under Offer</span>}
      {(l.status === 'Sold' || l.status === 'Rented') && <span className="badge closed">{l.status}</span>}
    </>
  );
}

// key facts grid in search results (like portals: area / status / floor / furnishing…)
function facts(l) {
  const f = [];
  if (isLand(l)) {
    f.push(['Plot area', land(l)]);
    if (l.price && l.land_area && l.listing_type === 'Sale') f.push(['Price per ' + (l.land_unit === 'acres' ? 'acre' : 'cent'), rate(l)?.split(' per')[0]]);
    f.push(['Facing', l.facing]);
    f.push(['Transaction', l.transaction_type || 'Resale']);
  } else {
    f.push([l.carpet_area ? 'Carpet area' : 'Built-up area', sqft(l.carpet_area || l.built_area)]);
    f.push(['Status', l.possession === 'Under Construction' ? `Poss. by ${l.possession_date || 'soon'}` : 'Ready to Move']);
    if (isHome(l) && l.floor_no !== null && l.floor_no !== undefined) f.push(['Floor', floorText(l)]);
    else if (l.listing_type !== 'Sale' && l.deposit) f.push(['Deposit', money(l.deposit, 'Sale')]);
    f.push(['Furnishing', l.furnishing]);
    if (l.listing_type === 'Sale') f.push(['Transaction', l.transaction_type]);
    else f.push(['Facing', l.facing]);
    if (l.bathrooms) f.push(['Bathroom', l.bathrooms]);
  }
  return f.filter(([, v]) => v !== null && v !== undefined && v !== '').slice(0, 6);
}

export function ListCard({ l }) {
  const [modal, setModal] = useState(null);
  const href = `/property/${l.ref}`;
  const closed = l.status === 'Sold' || l.status === 'Rented';
  return (
    <article className="lcard">
      <Link to={href} className="lcard-img">
        <img src={l.images[0] || '/images/villa-1.jpg'} alt={headline(l)} loading="lazy" />
        <div className="lcard-badges"><Badges l={l} /></div>
        <span className="photo-count"><Icon name="camera" size={13} />{l.images.length}</span>
        <Heart id={l.id} />
      </Link>
      <div className="lcard-body">
        <div className="lcard-head">
          <div>
            <Link to={href} className="lcard-title">{headline(l)}</Link>
            {(l.project || l.title) && <div className="lcard-sub">{l.project ? <><b>{l.project}</b> by {l.poster_name}</> : l.title}</div>}
          </div>
        </div>
        <div className="lcard-facts">
          {facts(l).map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
        </div>
        <p className="lcard-desc">{String(l.description || '').split('\n')[0]}</p>
        {l.amenities?.length > 0 && <div className="lcard-tags">{l.amenities.slice(0, 4).map((a) => <span key={a}>{a}</span>)}{l.amenities.length > 4 && <span>+{l.amenities.length - 4} more</span>}</div>}
      </div>
      <div className="lcard-side">
        <div>
          <div className="lcard-price">{money(l.price, l.listing_type)}<small>{per(l.listing_type)}</small></div>
          {rate(l) && <div className="lcard-rate">{rate(l)}</div>}
        </div>
        <div className="lcard-actions">
          <button className="btn btn-primary btn-sm" disabled={closed} onClick={() => setModal('Contact Owner')}>Contact {l.posted_by === 'Owner' ? 'Owner' : l.posted_by === 'Builder' ? 'Builder' : 'Agent'}</button>
          <button className="btn btn-outline btn-sm" disabled={closed} onClick={() => setModal('Get Phone')}>Get Phone No.</button>
        </div>
        <div className="lcard-poster">
          <span className={`avatar ${l.posted_by.toLowerCase()}`}>{(l.poster_name || 'J')[0]}</span>
          <div><b>{l.posted_by === 'Agent' ? 'JESA Estates' : l.poster_name}</b><span>{l.posted_by} · {ago(l.created_at)}</span></div>
        </div>
      </div>
      {modal && <ContactModal l={l} kind={modal} onClose={() => setModal(null)} />}
    </article>
  );
}

export function TileCard({ l }) {
  return (
    <Link to={`/property/${l.ref}`} className="tcard">
      <div className="tcard-img">
        <img src={l.images[0] || '/images/villa-1.jpg'} alt={headline(l)} loading="lazy" />
        <div className="lcard-badges"><Badges l={l} /></div>
        <Heart id={l.id} />
      </div>
      <div className="tcard-body">
        <div className="tcard-price">{money(l.price, l.listing_type)}<small>{per(l.listing_type)}</small></div>
        <div className="tcard-title">{isHome(l) && l.bedrooms ? `${l.bedrooms} BHK ` : ''}{l.category === 'Apartment' ? 'Flat' : l.category}</div>
        <div className="tcard-loc"><Icon name="pin" size={13} />{l.locality ? `${l.locality}, ` : ''}{l.town}</div>
        <div className="tcard-meta">
          <span>{isLand(l) ? land(l) : sqft(l.built_area)}</span>
          <span>{l.possession === 'Under Construction' ? 'Under Construction' : 'Ready to Move'}</span>
        </div>
      </div>
    </Link>
  );
}

// horizontal scroller with arrows
export function Rail({ children }) {
  const ref = useRef();
  const go = (d) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className="rail">
      <button className="rail-btn left" onClick={() => go(-1)} aria-label="Previous"><Icon name="left" size={20} /></button>
      <div className="rail-track" ref={ref}>{children}</div>
      <button className="rail-btn right" onClick={() => go(1)} aria-label="Next"><Icon name="right" size={20} /></button>
    </div>
  );
}

export function ListSkeleton() {
  return <div className="lcard skel-card"><div className="skel" style={{ height: 220 }} /><div style={{ padding: 18 }}><div className="skel" style={{ height: 18, width: '70%' }} /><div className="skel" style={{ height: 70, marginTop: 16 }} /></div><div /></div>;
}
