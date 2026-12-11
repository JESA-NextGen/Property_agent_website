import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon, { AMENITY_ICON } from '../components/Icon.jsx';
import { TileCard, Rail, Heart, Badges } from '../components/PropertyCard.jsx';
import ContactModal, { ContactForm } from '../components/EnquiryForm.jsx';
import { useFetch, TYPE, money, per, rate, sqft, land, headline, isLand, isHome, floorText, ago } from '../lib.js';

function Lightbox({ images, start, onClose }) {
  const [i, setI] = useState(start);
  const go = (d) => setI((x) => (x + d + images.length) % images.length);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, []); // eslint-disable-line
  return (
    <div className="lightbox" onClick={onClose}>
      <img src={images[i]} alt="" onClick={(e) => e.stopPropagation()} />
      <button className="lb-btn" style={{ left: 24 }} onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous"><Icon name="left" size={24} /></button>
      <button className="lb-btn" style={{ right: 24 }} onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next"><Icon name="right" size={24} /></button>
      <button className="lb-close" onClick={onClose} aria-label="Close"><Icon name="close" size={28} /></button>
      <div className="lb-count">{i + 1} / {images.length}</div>
    </div>
  );
}

const mapSrc = (lat, lng, z = 0.02) => `https://www.openstreetmap.org/export/embed.html?bbox=${lng - z},${lat - z * 0.6},${lng + z},${lat + z * 0.6}&layer=mapnik&marker=${lat},${lng}`;

export default function Property() {
  const { ref } = useParams();
  const { data: l, error } = useFetch(`/listings/${ref}`);
  const [lb, setLb] = useState(null);
  const [modal, setModal] = useState(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (l) document.title = `${headline(l)} · ${money(l.price, l.listing_type)} · JESA Estates`; }, [l]);

  if (error) return (
    <div className="wrap" style={{ padding: '80px 0 120px' }}>
      <div className="empty"><Icon name="info" size={34} /><h3>This property is no longer listed</h3><p className="muted">It may have been sold, rented or withdrawn by the owner.</p><Link to="/buy" className="btn btn-primary btn-sm">Browse properties</Link></div>
    </div>
  );
  if (!l) return <div className="wrap" style={{ paddingTop: 30 }}><div className="skel" style={{ height: 110 }} /><div className="skel" style={{ height: 440, marginTop: 20 }} /></div>;

  const imgs = l.images.length ? l.images : ['/images/villa-1.jpg'];
  const t = TYPE[l.listing_type];
  const who = l.posted_by === 'Owner' ? 'Owner' : l.posted_by === 'Builder' ? 'Builder' : 'Agent';
  const closed = l.status === 'Sold' || l.status === 'Rented';
  const listPath = l.listing_type === 'Rent' ? '/rent' : l.listing_type === 'Lease' ? '/lease' : isLand(l) ? '/plots' : '/buy';

  const key = [
    isHome(l) && l.bedrooms && ['bed', `${l.bedrooms} BHK`, `${l.bedrooms} Bedrooms`],
    l.category === 'Hotel / Resort' && l.bedrooms && ['bed', l.bedrooms, 'Guest rooms'],
    l.bathrooms && ['bath', l.bathrooms, `Bathroom${l.bathrooms > 1 ? 's' : ''}`],
    l.balconies ? ['layers', l.balconies, `Balcon${l.balconies > 1 ? 'ies' : 'y'}`] : null,
    l.built_area && ['area', sqft(l.built_area), 'Built-up area'],
    land(l) && ['land', land(l), isLand(l) ? 'Plot area' : 'Land area'],
    l.furnishing && ['sofa', l.furnishing, 'Furnishing'],
    l.facing && ['compass', l.facing, 'Facing'],
    !isLand(l) && ['key', l.possession === 'Under Construction' ? `By ${l.possession_date || 'soon'}` : 'Ready to Move', 'Possession'],
  ].filter(Boolean).slice(0, 8);

  const details = [
    ['Price', `${money(l.price, l.listing_type)}${per(l.listing_type)}`],
    l.listing_type === 'Sale' && rate(l) && ['Price per unit', rate(l)],
    l.deposit && l.listing_type !== 'Sale' && ['Security deposit', money(l.deposit, 'Sale')],
    l.carpet_area && ['Carpet area', sqft(l.carpet_area)],
    l.built_area && ['Built-up area', sqft(l.built_area)],
    land(l) && [isLand(l) ? 'Plot area' : 'Land area', land(l)],
    floorText(l) && isHome(l) && ['Floor', floorText(l)],
    l.total_floors && !isHome(l) && !isLand(l) && ['Total floors', l.total_floors],
    l.transaction_type && ['Transaction type', l.transaction_type],
    !isLand(l) && ['Status', l.possession === 'Under Construction' ? `Under construction · possession ${l.possession_date || 'soon'}` : 'Ready to move'],
    l.year_built && ['Age of property', new Date().getFullYear() - l.year_built <= 1 ? 'New construction' : `${new Date().getFullYear() - l.year_built} years (built ${l.year_built})`],
    l.furnishing && ['Furnishing', l.furnishing],
    l.facing && ['Facing', l.facing],
    l.parking ? ['Car parking', `${l.parking} covered`] : null,
    l.project && ['Project', l.project],
    ['Address', `${l.locality ? l.locality + ', ' : ''}${l.town}, Kanyakumari District`],
    l.distance_note && ['Landmark', l.distance_note],
    ['Property ID', l.ref],
    ['Posted', `${ago(l.created_at)} by ${who}`],
  ].filter(Boolean);

  const mySqft = l.listing_type === 'Sale' && l.built_area && !isLand(l) ? Math.round(l.price / l.built_area) : null;
  const diff = mySqft && l.area?.avg_sqft ? Math.round(((mySqft - l.area.avg_sqft) / l.area.avg_sqft) * 100) : null;
  const share = async () => {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title: headline(l), url }); else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } } catch { /* cancelled */ }
  };

  return (
    <div className="pdp">
      <div className="wrap">
        <nav className="crumbs"><Link to="/">Home</Link><Icon name="right" size={13} /><Link to={listPath}>{t.nav}</Link><Icon name="right" size={13} /><Link to={`${listPath}?town=${encodeURIComponent(l.town)}`}>{l.town}</Link>{l.locality && <><Icon name="right" size={13} /><Link to={`${listPath}?town=${encodeURIComponent(l.town)}&locality=${encodeURIComponent(l.locality)}`}>{l.locality}</Link></>}<Icon name="right" size={13} /><span>{l.ref}</span></nav>

        <div className="pdp-summary">
          <div className="pdp-price">
            <b>{money(l.price, l.listing_type)}<small>{per(l.listing_type)}</small></b>
            {rate(l) && <span>{rate(l)}</span>}
          </div>
          <div className="pdp-title">
            <h1>{headline(l)}</h1>
            <p>{l.project ? <><b>{l.project}</b> by {l.poster_name} · </> : l.title ? <>{l.title} · </> : null}<Icon name="pin" size={14} /> {l.locality ? `${l.locality}, ` : ''}{l.town}</p>
            <div className="lcard-badges static"><Badges l={l} /></div>
          </div>
          <div className="pdp-actions">
            <button className="btn btn-primary" disabled={closed} onClick={() => setModal('Contact Owner')}>Contact {who}</button>
            <button className="btn btn-outline" disabled={closed} onClick={() => setModal('Get Phone')}>Get Phone No.</button>
            <div className="row" style={{ gap: 8 }}><Heart id={l.id} className="inline" /><button className="icon-btn bordered" onClick={share} title="Share"><Icon name={copied ? 'check' : 'share'} size={18} /></button></div>
          </div>
        </div>

        <div className={`gallery n${Math.min(imgs.length, 3)}`}>
          {imgs.slice(0, 3).map((src, i) => (
            <button key={src + i} onClick={() => setLb(i)} className={i === 0 ? 'g-main' : ''}>
              <img src={src} alt={`${headline(l)} photo ${i + 1}`} />
              {i === Math.min(imgs.length, 3) - 1 && <span className="g-count"><Icon name="camera" size={15} />{imgs.length} Photos</span>}
            </button>
          ))}
        </div>

        <div className="pdp-grid">
          <div className="pdp-main">
            <div className="card key-facts">
              {key.map(([i, v, k]) => <div key={k}><Icon name={i} size={24} /><b>{v}</b><span>{k}</span></div>)}
            </div>

            <div className="card">
              <h2 className="card-h">More details</h2>
              <dl className="details">{details.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>

            <div className="card">
              <h2 className="card-h">About this property</h2>
              {String(l.description || '').split('\n').filter(Boolean).map((p, i) => <p key={i} className="desc">{p}</p>)}
              {l.highlights?.length > 0 && <ul className="hl">{l.highlights.map((h) => <li key={h}><Icon name="check-circle" size={17} />{h}</li>)}</ul>}
            </div>

            {l.amenities?.length > 0 && (
              <div className="card">
                <h2 className="card-h">Amenities</h2>
                <div className="amen">{l.amenities.map((a) => <div key={a}><Icon name={AMENITY_ICON[a] || 'check'} size={22} /><span>{a}</span></div>)}</div>
              </div>
            )}

            {(mySqft || l.area?.avg_rent) && (
              <div className="card">
                <h2 className="card-h">Price insights · {l.town}</h2>
                <div className="insights">
                  {mySqft && <div><span>This property</span><b>₹{mySqft.toLocaleString('en-IN')}/sqft</b></div>}
                  {l.area?.avg_sqft && <div><span>Average in {l.town}</span><b>₹{l.area.avg_sqft.toLocaleString('en-IN')}/sqft</b></div>}
                  {l.area?.avg_rent && <div><span>Avg. home rent in {l.town}</span><b>₹{l.area.avg_rent.toLocaleString('en-IN')}/month</b></div>}
                  <div><span>Live listings in {l.town}</span><b>{l.area?.count}</b></div>
                </div>
                {diff !== null && (Math.abs(diff) < 2
                  ? <p className="insight-note good"><Icon name="trend" size={16} />This property is priced <b>in line with</b> the average for {l.town} on JESA Estates.</p>
                  : <p className={`insight-note ${diff < 0 ? 'good' : ''}`}><Icon name="trend" size={16} />This property is priced <b>{Math.abs(diff)}% {diff < 0 ? 'below' : 'above'}</b> the average for {l.town} on JESA Estates.</p>)}
              </div>
            )}

            <div className="card">
              <h2 className="card-h">Location</h2>
              <p className="muted" style={{ marginBottom: 14 }}><Icon name="pin" size={14} /> {l.locality ? `${l.locality}, ` : ''}{l.town}, Kanyakumari District{l.distance_note ? ` · ${l.distance_note}` : ''}</p>
              {l.lat && <iframe className="map" title="Location map" src={mapSrc(l.lat, l.lng)} />}
              {l.localities?.length > 1 && <div className="loc-chips"><span>Other localities in {l.town}:</span>{l.localities.filter((x) => x.locality && x.locality !== l.locality).map((x) => <Link key={x.locality} to={`/properties?town=${encodeURIComponent(l.town)}&locality=${encodeURIComponent(x.locality)}`}>{x.locality} ({x.count})</Link>)}</div>}
            </div>

            <div className="card tips">
              <h2 className="card-h"><Icon name="shield" size={20} /> Safety tips before you pay</h2>
              <ul><li>Always visit the property before making any payment.</li><li>Check the patta, EC and approvals. JESA can help verify documents.</li><li>Never pay a token amount through unknown links or to unverified people.</li></ul>
            </div>
          </div>

          <aside className="pdp-aside">
            <div className="card contact-card">
              <div className="poster">
                <span className={`avatar lg ${l.posted_by.toLowerCase()}`}>{(l.poster_name || 'J')[0]}</span>
                <div><span className="muted">Contact {who}</span><b>{l.posted_by === 'Agent' ? 'JESA Estates' : l.poster_name}</b>{l.verified ? <em><Icon name="verified" size={14} />Verified listing</em> : <em className="grey">Not yet verified</em>}</div>
              </div>
              {closed ? <p className="muted">This property is {l.status.toLowerCase()}. <Link to={listPath} className="link">See similar properties</Link></p> : <ContactForm key={l.id} l={l} kind="Contact Owner" compact />}
            </div>
            <div className="card activity"><span><Icon name="eye" size={16} />{l.views} views</span><span><Icon name="users" size={16} />{l.enquiries} enquiries</span><span><Icon name="clock" size={16} />{ago(l.created_at)}</span></div>
          </aside>
        </div>

        {l.similar?.length > 0 && (
          <section className="sec" style={{ paddingBottom: 40 }}>
            <div className="sec-head"><div><h2>Similar properties</h2><p>In and around {l.town}</p></div><Link to={`${listPath}?town=${encodeURIComponent(l.town)}`} className="see-all">See all<Icon name="arrow" size={16} /></Link></div>
            <Rail>{l.similar.map((s) => <TileCard key={s.id} l={s} />)}</Rail>
          </section>
        )}
      </div>

      {!closed && (
        <div className="m-bar">
          <button className="btn btn-outline" onClick={() => setModal('Get Phone')}>Get Phone No.</button>
          <button className="btn btn-primary" onClick={() => setModal('Contact Owner')}>Contact {who}</button>
        </div>
      )}
      {lb !== null && <Lightbox images={imgs} start={lb} onClose={() => setLb(null)} />}
      {modal && <ContactModal l={l} kind={modal} onClose={() => setModal(null)} />}
    </div>
  );
}
