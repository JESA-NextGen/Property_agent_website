import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import { SiteCtx, useFetch, phoneHref, waHref, useShortlist } from '../lib.js';

export function Logo({ light }) {
  return (
    <Link to="/" className={`logo ${light ? 'light' : ''}`} aria-label="JESA Estates home">
      <span className="logo-mark">J</span>
      <span className="logo-text"><b>JESA<em>Estates</em></b><small>Kanyakumari Property Portal</small></span>
    </Link>
  );
}

const TOP_TOWNS = ['Nagercoil', 'Kanyakumari', 'Marthandam', 'Thuckalay', 'Colachel', 'Kuzhithurai'];
const enc = encodeURIComponent;
const MENUS = {
  Buy: [
    ['Popular choices', [['Ready to move', '/buy?possession=Ready%20to%20Move'], ['Owner properties', '/buy?posted_by=Owner'], ['Verified properties', '/buy?verified=1'], ['New projects', '/projects'], ['Budget homes under ₹50 Lac', '/buy?group=residential&max=5000000']]],
    ['Property types', [['Flats / Apartments', '/buy?category=Apartment'], ['Independent houses', '/buy?category=Independent%20House'], ['Villas', '/buy?category=Villa'], ['Beach houses', '/buy?category=Beach%20House'], ['Plots & land', '/plots'], ['Farm land', '/buy?category=Farm%20Land']]],
    ['Buy in', TOP_TOWNS.map((t) => [`Property in ${t}`, `/buy?town=${enc(t)}`])],
  ],
  Rent: [
    ['Popular choices', [['Owner properties', '/rent?posted_by=Owner'], ['Furnished homes', '/rent?furnishing=Fully%20Furnished'], ['Verified rentals', '/rent?verified=1'], ['Under ₹15,000', '/rent?max=15000']]],
    ['Property types', [['Flats for rent', '/rent?category=Apartment'], ['Houses for rent', '/rent?category=Independent%20House'], ['Villas for rent', '/rent?category=Villa'], ['Shops for rent', '/rent?category=Shop%20%2F%20Showroom']]],
    ['Rent in', TOP_TOWNS.map((t) => [`Rentals in ${t}`, `/rent?town=${enc(t)}`])],
  ],
  Commercial: [
    ['Lease', [['Office space', '/lease?category=Office%20Space'], ['Shops & showrooms', '/lease?category=Shop%20%2F%20Showroom'], ['Hotels & resorts', '/lease?category=Hotel%20%2F%20Resort'], ['All commercial', '/commercial']]],
    ['Rent', [['Shops for rent', '/rent?category=Shop%20%2F%20Showroom'], ['Office for rent', '/rent?category=Office%20Space']]],
  ],
};

function NavMenu({ label, to, cols }) {
  return (
    <div className="nav-item">
      <NavLink to={to} className="nav-link">{label}<Icon name="down" size={14} /></NavLink>
      <div className="mega">
        {cols.map(([h, links]) => (
          <div key={h}><h6>{h}</h6>{links.map(([l, href]) => <Link key={l} to={href}>{l}</Link>)}</div>
        ))}
      </div>
    </div>
  );
}

export default function Layout() {
  const { data } = useFetch('/site');
  const loc = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const { ids } = useShortlist();
  const c = data?.content || {};

  useEffect(() => { const f = () => setScrolled(window.scrollY > 10); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => { setMenu(false); }, [loc.pathname, loc.search]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  const towns = data?.towns?.map((t) => t.town) || TOP_TOWNS;
  return (
    <SiteCtx.Provider value={data || {}}>
      <header className={`header ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap header-in">
          <Logo />
          <span className="city-pill hide-m"><Icon name="pin" size={14} />Kanyakumari District</span>
          <nav className="nav">
            <NavMenu label="Buy" to="/buy" cols={MENUS.Buy} />
            <NavMenu label="Rent" to="/rent" cols={MENUS.Rent} />
            <NavMenu label="Commercial" to="/commercial" cols={MENUS.Commercial} />
            <div className="nav-item"><NavLink to="/projects" className="nav-link">New Projects</NavLink></div>
            <div className="nav-item"><NavLink to="/plots" className="nav-link">Plots</NavLink></div>
            <div className="nav-item"><NavLink to="/about" className="nav-link">About</NavLink></div>
          </nav>
          <div className="header-cta">
            <Link to="/shortlist" className="icon-link" title="Shortlisted properties"><Icon name="heart" size={20} />{ids.length > 0 && <i>{ids.length}</i>}<span className="hide-m">Shortlist</span></Link>
            <Link to="/post-property" className="btn btn-post"><span className="hide-xs">Post Property </span><span className="show-xs">Post </span><b>FREE</b></Link>
            <button className="menu-btn" onClick={() => setMenu(true)} aria-label="Menu"><Icon name="menu" size={24} /></button>
          </div>
        </div>
      </header>

      <div className={`drawer ${menu ? 'open' : ''}`} onClick={() => setMenu(false)}>
        <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
          <div className="between" style={{ marginBottom: 18 }}><Logo /><button className="icon-btn" onClick={() => setMenu(false)}><Icon name="close" size={20} /></button></div>
          {[['/buy', 'Buy'], ['/rent', 'Rent'], ['/commercial', 'Commercial'], ['/projects', 'New Projects'], ['/plots', 'Plots & Land'], ['/shortlist', 'Shortlist'], ['/about', 'About Us'], ['/contact', 'Contact']].map(([to, l]) => <NavLink key={to} to={to}>{l}<Icon name="right" size={16} /></NavLink>)}
          <Link to="/post-property" className="btn btn-primary btn-block" style={{ marginTop: 20 }}>Post Property FREE</Link>
        </div>
      </div>

      <main><Outlet /></main>

      <footer className="footer">
        <div className="wrap">
          <div className="foot-links">
            <div><h6>Property for sale</h6>{towns.slice(0, 8).map((t) => <Link key={t} to={`/buy?town=${enc(t)}`}>Property for sale in {t}</Link>)}</div>
            <div><h6>Flats & houses for rent</h6>{towns.slice(0, 8).map((t) => <Link key={t} to={`/rent?town=${enc(t)}`}>Rental homes in {t}</Link>)}</div>
            <div><h6>Plots & land</h6>{towns.slice(0, 8).map((t) => <Link key={t} to={`/plots?town=${enc(t)}`}>Plots for sale in {t}</Link>)}</div>
            <div><h6>Popular searches</h6>
              {[['Flats for sale in Nagercoil', '/buy?category=Apartment&town=Nagercoil'], ['Independent houses in Nagercoil', '/buy?category=Independent%20House&town=Nagercoil'], ['Beach houses in Kanyakumari', '/buy?category=Beach%20House'], ['Villas for sale', '/buy?category=Villa'], ['Owner properties for rent', '/rent?posted_by=Owner'], ['Shops for rent', '/rent?category=Shop%20%2F%20Showroom'], ['Office space for lease', '/lease?category=Office%20Space'], ['New projects', '/projects']].map(([l, h]) => <Link key={l} to={h}>{l}</Link>)}
            </div>
          </div>
          <div className="foot-main">
            <div className="foot-brand">
              <Logo light />
              <p>{c.intro_text || 'Kanyakumari district’s own property portal for buying, renting and leasing homes, plots and commercial spaces.'}</p>
            </div>
            <div><h6>JESA Estates</h6><Link to="/about">About us</Link><Link to="/contact">Contact us</Link><Link to="/post-property">Post property FREE</Link><Link to="/shortlist">Shortlist</Link><Link to="/sell">Property valuation</Link></div>
            <div><h6>Contact</h6>
              {c.phone && <a href={phoneHref(c.phone)}><Icon name="phone" size={14} /> {c.phone}</a>}
              {c.whatsapp && <a href={waHref(c.whatsapp)} target="_blank" rel="noreferrer"><Icon name="wa" size={14} /> WhatsApp {c.whatsapp}</a>}
              {c.email && <a href={`mailto:${c.email}`}><Icon name="mail" size={14} /> {c.email}</a>}
              <span><Icon name="pin" size={14} /> {c.address}</span>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© {new Date().getFullYear()} {c.brand || 'JESA Estates'}. All rights reserved. Serving Kanyakumari district only.</span>
            <span>Information on this site is provided by owners, agents and builders. Please verify documents before any transaction.</span>
          </div>
        </div>
      </footer>
      {c.whatsapp && <a className="wa-float" href={waHref(c.whatsapp)} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Icon name="wa" size={26} /></a>}
    </SiteCtx.Provider>
  );
}
