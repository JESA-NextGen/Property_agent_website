// Lead forms: "Contact Owner" / "Get Phone No." (with phone reveal) and a general enquiry form.
import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { api, headline, money, phoneHref, waHref } from '../lib.js';

const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);

function Revealed({ res, l }) {
  const c = res.contact;
  return (
    <div className="revealed">
      <div className="ok-icon"><Icon name="check" size={26} /></div>
      <h4>{c ? 'Here are the contact details' : 'Request sent!'}</h4>
      <p className="muted">Reference <b>{res.ref}</b>. {c?.role === 'Owner' ? 'The owner has also been told you are interested.' : 'Our property advisor will call you shortly.'}</p>
      {c && (
        <div className="reveal-card">
          <span className={`avatar ${String(c.role).toLowerCase()}`}>{c.name[0]}</span>
          <div><b>{c.name}</b><span>{c.role === 'Agent' ? 'JESA Estates' : c.role}</span></div>
          <a className="reveal-phone" href={phoneHref(c.phone)}><Icon name="call" size={16} />{c.phone}</a>
        </div>
      )}
      {c && (
        <div className="row" style={{ gap: 10, marginTop: 14 }}>
          <a className="btn btn-primary btn-sm" href={phoneHref(c.phone)}><Icon name="phone" size={15} />Call now</a>
          <a className="btn btn-wa btn-sm" target="_blank" rel="noreferrer" href={waHref(c.whatsapp || c.phone, `Hi, I saw your property on JESA Estates: ${l ? headline(l) : ''} (${l?.ref || ''}). Is it available?`)}><Icon name="wa" size={15} />WhatsApp</a>
        </div>
      )}
    </div>
  );
}

// kind: 'Contact Owner' | 'Get Phone' | 'Site Visit'
export function ContactForm({ l, kind: initialKind = 'Contact Owner', compact }) {
  const [kind, setKind] = useState(initialKind);
  const [v, setV] = useState({ name: '', phone: '', email: '', message: '', visit: initialKind === 'Site Visit', preferred_date: tomorrow(), preferred_time: '11:00', reason: 'Self use', website: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const phoneOnly = kind === 'Get Phone';
  const who = l?.posted_by === 'Owner' ? 'Owner' : l?.posted_by === 'Builder' ? 'Builder' : 'Agent';

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const k = v.visit && !phoneOnly ? 'Site Visit' : kind;
      setRes(await api.post('/enquiries', {
        kind: k, listing_id: l?.id, name: v.name, phone: v.phone, email: phoneOnly ? '' : v.email,
        message: [v.message, !phoneOnly && v.reason ? `Purpose: ${v.reason}` : ''].filter(Boolean).join('\n'),
        preferred_date: v.preferred_date, preferred_time: v.preferred_time, website: v.website,
      }));
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };
  if (res) return <Revealed res={res} l={l} />;
  return (
    <form className={`cform ${compact ? 'compact' : ''}`} onSubmit={submit}>
      {!compact && (
        <div className="seg">
          <button type="button" className={kind !== 'Get Phone' ? 'on' : ''} onClick={() => setKind('Contact Owner')}>Contact {who}</button>
          <button type="button" className={kind === 'Get Phone' ? 'on' : ''} onClick={() => setKind('Get Phone')}>Get Phone No.</button>
        </div>
      )}
      {!phoneOnly && (
        <div className="field"><span>You are</span>
          <div className="chips">{['Self use', 'Investment', 'Agent / Broker'].map((r) => <button type="button" key={r} className={`chip ${v.reason === r ? 'on' : ''}`} onClick={() => setV((x) => ({ ...x, reason: r }))}>{r}</button>)}</div>
        </div>
      )}
      <label className="field"><span>Your name</span><input className="input" required minLength={2} value={v.name} onChange={set('name')} placeholder="Full name" /></label>
      <label className="field"><span>Mobile number</span>
        <div className="phone-in"><em>+91</em><input className="input" required value={v.phone} onChange={set('phone')} placeholder="10-digit mobile number" inputMode="tel" /></div>
      </label>
      {!phoneOnly && <label className="field"><span>Email (optional)</span><input className="input" type="email" value={v.email} onChange={set('email')} placeholder="you@example.com" /></label>}
      {!phoneOnly && <label className="field"><span>Message</span><textarea className="input" rows={compact ? 2 : 3} value={v.message} onChange={set('message')} placeholder={`I am interested in this property. Please share more details.`} /></label>}
      {!phoneOnly && (
        <label className="check"><input type="checkbox" checked={v.visit} onChange={set('visit')} /> I am interested in a site visit</label>
      )}
      {!phoneOnly && v.visit && (
        <div className="grid-2">
          <label className="field"><span>Visit date</span><input className="input" type="date" min={new Date().toISOString().slice(0, 10)} value={v.preferred_date} onChange={set('preferred_date')} /></label>
          <label className="field"><span>Time</span><select className="input" value={v.preferred_time} onChange={set('preferred_time')}>{['09:30', '11:00', '13:00', '15:00', '17:00'].map((t) => <option key={t}>{t}</option>)}</select></label>
        </div>
      )}
      <input className="hp" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} aria-hidden="true" />
      {err && <div className="form-error">{err}</div>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Please wait…' : phoneOnly ? 'View phone number' : `Contact ${who}`}</button>
      <p className="fine"><Icon name="lock" size={12} /> By submitting you agree to be contacted by JESA Estates about this property.</p>
    </form>
  );
}

export default function ContactModal({ l, kind, onClose }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); document.body.style.overflow = 'hidden'; return () => { window.removeEventListener('keydown', f); document.body.style.overflow = ''; }; }, [onClose]);
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={onClose} aria-label="Close"><Icon name="close" size={20} /></button>
        <div className="modal-head">
          <img src={l.images[0] || '/images/villa-1.jpg'} alt="" />
          <div><b>{headline(l)}</b><span>{money(l.price, l.listing_type)}{l.listing_type !== 'Sale' ? '/month' : ''} · {l.ref}</span></div>
        </div>
        <ContactForm l={l} kind={kind} />
      </div>
    </div>
  );
}

// general enquiry (contact page, home page)
export function GeneralForm({ interests = ['Buying a property', 'Renting a property', 'Commercial space', 'Selling my property', 'Home loan help'], dark }) {
  const [v, setV] = useState({ name: '', phone: '', email: '', interest: interests[0], message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { setRes(await api.post('/enquiries', { kind: 'Callback', ...v })); } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };
  if (res) return <Revealed res={res} />;
  return (
    <form className={`cform ${dark ? 'dark' : ''}`} onSubmit={submit}>
      <div className="grid-2">
        <label className="field"><span>Your name</span><input className="input" required value={v.name} onChange={set('name')} placeholder="Full name" /></label>
        <label className="field"><span>Mobile number</span><input className="input" required value={v.phone} onChange={set('phone')} placeholder="10-digit mobile" inputMode="tel" /></label>
      </div>
      <div className="grid-2">
        <label className="field"><span>Email (optional)</span><input className="input" type="email" value={v.email} onChange={set('email')} placeholder="you@example.com" /></label>
        <label className="field"><span>I am looking for</span><select className="input" value={v.interest} onChange={set('interest')}>{interests.map((i) => <option key={i}>{i}</option>)}</select></label>
      </div>
      <label className="field"><span>Requirement</span><textarea className="input" rows={3} value={v.message} onChange={set('message')} placeholder="e.g. 3 BHK house in Nagercoil under ₹80 Lac" /></label>
      <input className="hp" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} aria-hidden="true" />
      {err && <div className="form-error">{err}</div>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sending…' : 'Request a call back'}</button>
    </form>
  );
}
