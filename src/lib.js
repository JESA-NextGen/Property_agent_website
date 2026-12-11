// API client, hooks and formatters
import { useCallback, useEffect, useState, createContext, useContext } from 'react';

export async function request(method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch('/api' + path, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { status: res.status });
  return data;
}
export const api = { get: (p) => request('GET', p), post: (p, b) => request('POST', p, b) };

export const qs = (o) => {
  const e = Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return e.length ? '?' + new URLSearchParams(e).toString() : '';
};

export function useFetch(path) {
  const [state, set] = useState({ data: null, error: null, loading: true });
  const load = useCallback(() => {
    if (!path) return;
    let alive = true;
    set((s) => ({ ...s, loading: true }));
    api.get(path).then((data) => alive && set({ data, error: null, loading: false })).catch((error) => alive && set({ data: null, error, loading: false }));
    return () => { alive = false; };
  }, [path]);
  useEffect(() => load(), [load]);
  return state;
}

// site-wide content (contact details, towns, counts)
export const SiteCtx = createContext(null);
export const useSite = () => useContext(SiteCtx) || {};

export const TYPE = {
  Sale: { label: 'For Sale', nav: 'Buy', path: '/buy', verb: 'Sale' },
  Rent: { label: 'For Rent', nav: 'Rent', path: '/rent', verb: 'Rent' },
  Lease: { label: 'For Lease', nav: 'Lease', path: '/lease', verb: 'Lease' },
};
export const GROUPS = {
  residential: { label: 'Residential', cats: ['Apartment', 'Independent House', 'Villa', 'Beach House', 'Heritage Home'] },
  land: { label: 'Plots & Land', cats: ['Plot', 'Farm Land'] },
  commercial: { label: 'Commercial', cats: ['Office Space', 'Shop / Showroom', 'Hotel / Resort'] },
};
export const CATEGORIES = Object.values(GROUPS).flatMap((g) => g.cats);
export const TOWNS = ['Nagercoil', 'Kanyakumari', 'Marthandam', 'Thuckalay', 'Colachel', 'Kuzhithurai', 'Kulasekaram', 'Suchindram', 'Eraniel', 'Aralvaimozhi', 'Thingalnagar', 'Rajakkamangalam', 'Muttom', 'Vattakottai', 'Kovalam', 'Manakudy', 'Pechiparai', 'Sanguthurai', 'Chothavilai'];
export const BUDGETS = {
  Sale: [['', 'Any budget'], ['0-2500000', 'Under ₹25 Lac'], ['2500000-5000000', '₹25 – 50 Lac'], ['5000000-10000000', '₹50 Lac – 1 Cr'], ['10000000-20000000', '₹1 – 2 Cr'], ['20000000-50000000', '₹2 – 5 Cr'], ['50000000-', 'Above ₹5 Cr']],
  Rent: [['', 'Any budget'], ['0-10000', 'Under ₹10,000'], ['10000-20000', '₹10,000 – 20,000'], ['20000-40000', '₹20,000 – 40,000'], ['40000-100000', '₹40,000 – 1 Lac'], ['100000-', 'Above ₹1 Lac']],
  Lease: [['', 'Any budget'], ['0-100000', 'Under ₹1 Lac'], ['100000-300000', '₹1 – 3 Lac'], ['300000-', 'Above ₹3 Lac']],
};
export const PRICE_STEPS = {
  Sale: [500000, 1000000, 2500000, 5000000, 7500000, 10000000, 15000000, 20000000, 30000000, 50000000, 100000000],
  Rent: [5000, 10000, 15000, 20000, 30000, 50000, 75000, 100000, 200000],
  Lease: [50000, 100000, 200000, 300000, 500000, 1000000],
};

const trim = (n, d) => n.toFixed(d).replace(/\.?0+$/, '');
export function money(price, type) {
  const p = Number(price) || 0;
  if (type === 'Sale' || p >= 1e7) return p >= 1e7 ? `₹${trim(p / 1e7, 2)} Cr` : p >= 1e5 ? `₹${trim(p / 1e5, 2)} Lac` : '₹' + Math.round(p).toLocaleString('en-IN');
  return '₹' + Math.round(p).toLocaleString('en-IN');
}
export const shortMoney = (p) => (p >= 1e7 ? `₹${trim(p / 1e7, 1)} Cr` : p >= 1e5 ? `₹${trim(p / 1e5, 1)} Lac` : p >= 1e3 ? `₹${trim(p / 1e3, 1)}K` : `₹${p}`);
export const per = (type) => (type === 'Sale' ? '' : '/month');
export const sqft = (n) => (n ? `${Number(n).toLocaleString('en-IN')} sqft` : null);
export const land = (l) => (l.land_area ? `${l.land_area} ${l.land_unit}` : null);
export const isLand = (l) => l.category === 'Plot' || l.category === 'Farm Land';
export const isHome = (l) => GROUPS.residential.cats.includes(l.category);
// "₹5,412 per sqft" / "₹6.2 Lac per cent"
export function rate(l) {
  if (l.listing_type !== 'Sale') return l.deposit ? `Deposit ${money(l.deposit, 'Sale')}` : null;
  if (l.built_area && !isLand(l)) return `₹${Math.round(l.price / l.built_area).toLocaleString('en-IN')} per sqft`;
  if (l.land_area) return `${shortMoney(l.price / l.land_area)} per ${l.land_unit === 'acres' ? 'acre' : 'cent'}`;
  return null;
}
// portal-style headline: "3 BHK Apartment for Sale in Vadasery, Nagercoil"
export function headline(l) {
  const kind = l.category === 'Apartment' ? 'Flat' : l.category;
  const bhk = isHome(l) && l.bedrooms ? `${l.bedrooms} BHK ` : isLand(l) && l.land_area ? `${l.land_area} ${l.land_unit === 'acres' ? 'Acre' : 'Cent'} ` : '';
  return `${bhk}${kind} for ${TYPE[l.listing_type]?.verb || 'Sale'} in ${l.locality ? l.locality + ', ' : ''}${l.town}`;
}
export const floorText = (l) => (l.floor_no === null || l.floor_no === undefined ? null : `${l.floor_no === 0 ? 'Ground' : l.floor_no} of ${l.total_floors || '–'} Floors`);
export const phoneHref = (p) => `tel:${String(p || '').replace(/[^\d+]/g, '')}`;
export const waHref = (n, text) => `https://wa.me/${String(n || '').replace(/\D/g, '')}?text=${encodeURIComponent(text || 'Hello JESA Estates, I would like to know more about your properties.')}`;
export const ago = (d) => { const s = (Date.now() - new Date(d)) / 1000; if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`; if (s < 86400) return `${Math.round(s / 3600)} hrs ago`; const days = Math.round(s / 86400); return days === 1 ? 'Yesterday' : days < 31 ? `${days} days ago` : new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
export const posterLabel = (l) => (l.posted_by === 'Owner' ? 'Owner' : l.posted_by === 'Builder' ? 'Builder' : 'Agent');

// shortlist (saved in the browser, like a portal "Saved" list)
const SKEY = 'jesa_shortlist';
const readShort = () => { try { return JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch { return []; } };
export function useShortlist() {
  const [ids, setIds] = useState(readShort);
  useEffect(() => { const f = () => setIds(readShort()); window.addEventListener('jesa-shortlist', f); window.addEventListener('storage', f); return () => { window.removeEventListener('jesa-shortlist', f); window.removeEventListener('storage', f); }; }, []);
  const toggle = useCallback((id) => { const cur = readShort(); const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur].slice(0, 60); localStorage.setItem(SKEY, JSON.stringify(next)); window.dispatchEvent(new Event('jesa-shortlist')); }, []);
  return { ids, has: (id) => ids.includes(id), toggle };
}
