import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, RefreshCw, Video } from 'lucide-react';
import { dayKey, meetingApi, monthDays, publicMeetingContext, shiftMonth } from '../lib/meeting-calendar';
import type { MeetingContext, MeetingView } from '../lib/meeting-calendar';
import './meeting-booking.css';

type Receipt = { message: string };
export default function MeetingBooking({ context = publicMeetingContext }: { context?: MeetingContext }) {
  const [view, setView] = useState<MeetingView | null>(null);
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');
  const [slot, setSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [form, setForm] = useState({ name: '', email: '', company: '', example: '', website: '' });
  const requestId = useRef('');
  const mounted = useRef(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await meetingApi<MeetingView>('view', context);
      if (!mounted.current) return;
      setView(data);
      const preferred = data.booking?.requested && data.slots.includes(data.booking.requested) ? data.booking.requested : '';
      const initial = preferred || data.slots[0];
      setMonth(initial ? dayKey(initial, data.zone).slice(0, 7) : dayKey(new Date().toISOString(), data.zone).slice(0, 7));
      setDay(initial ? dayKey(initial, data.zone) : ''); setSlot(preferred);
      if (data.booking) { const b = data.booking; setForm({ name:b.name, email:b.email, company:b.company, example:b.example, website:'' }); }
    } catch (err) { if (mounted.current) setError(err instanceof Error ? err.message : 'The calendar is temporarily unavailable. Please email us to arrange a time.'); }
    finally { if (mounted.current) setLoading(false); }
  }, [context]);
  useEffect(() => { mounted.current = true; void load(); return () => { mounted.current = false; }; }, [load]);

  const zone = view?.zone || 'Asia/Kolkata';
  const booking = view?.booking;
  const availableDays = new Set(view?.slots.map(iso => dayKey(iso, zone)) || []);
  const times = view?.slots.filter(iso => dayKey(iso, zone) === day) || [];
  const months = [...new Set([...availableDays].map(date => date.slice(0, 7)))];
  const currentMonth = month || new Date().toISOString().slice(0, 7);
  const monthLabel = new Intl.DateTimeFormat('en-GB', { month:'long', year:'numeric', timeZone:'UTC' }).format(new Date(currentMonth + '-01T12:00:00Z'));
  const timeLabel = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone:zone, hour:'numeric', minute:'2-digit', hour12:true }).format(new Date(iso));
  const fullLabel = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone:zone, weekday:'long', day:'numeric', month:'long', hour:'numeric', minute:'2-digit', hour12:true }).format(new Date(iso));
  const pending = booking?.status === 'pending' && !context.admin;
  const disabled = loading || sending;
  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(current => ({ ...current, [e.target.name]:e.target.value }));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (disabled || !slot || pending) return;
    if (!requestId.current) requestId.current = crypto.randomUUID();
    setSending(true); setError('');
    try {
      const result = await meetingApi<Receipt>('request', context, { input:{ ...form, slot, requestId:requestId.current, ...(booking ? { revision:booking.revision } : {}) } });
      setReceipt(result.message);
    } catch (err) { setError(err instanceof Error ? err.message : 'We couldn’t confirm your request. Please refresh before retrying.'); }
    finally { setSending(false); }
  }
  async function review(decision: string) {
    if (disabled || !booking) return;
    setSending(true); setError('');
    try {
      const result = await meetingApi<Receipt>('review', context, { decision, slot, revision:booking.revision });
      await load(); setReceipt(result.message);
    } catch (err) { setError(err instanceof Error ? err.message : 'We couldn’t update the meeting. Please refresh before retrying.'); }
    finally { setSending(false); }
  }
  if (receipt && !context.admin) return <div className="meeting-booking mb-receipt" role="status"><div className="mb-success-icon"><Check size={26} /></div><span className="mb-eyebrow">Request received</span><h3>We’ll be in touch.</h3><p>{receipt}</p><a href="mailto:zovac.ai@gmail.com">Have a question? Email us <ArrowUpRight size={16} /></a></div>;

  return <div className="meeting-booking" aria-busy={disabled}>
    <div className="mb-heading"><div><span className="mb-eyebrow">{context.admin ? 'Meeting management' : booking ? 'Your conversation' : 'A conversation about your business'}</span><h4>{context.admin ? 'Review the request.' : booking ? 'Choose a new time.' : 'Find a time that works.'}</h4></div><div className="mb-meta"><span><Clock3 size={15} />20 minutes</span><span><Video size={15} />Google Meet</span></div></div>
    {booking && <div className="mb-booking-summary"><span className="mb-eyebrow">{booking.status === 'confirmed' ? 'Confirmed meeting' : booking.status === 'pending' ? 'Awaiting approval' : booking.status === 'suggested' ? 'Suggested time' : 'Meeting details'}</span>
      <p>{booking.requested ? fullLabel(booking.requested) : booking.confirmed ? fullLabel(booking.confirmed) : booking.name}</p>
      {booking.confirmed && <div>Current meeting: {fullLabel(booking.confirmed)} · {zone}{booking.meet && <a href={booking.meet} target="_blank" rel="noopener noreferrer">Join Google Meet ↗</a>}</div>}
      {pending && <p>Your request is with us. We’ll email you once it’s reviewed.</p>}
    </div>}
    {error && <div className="mb-notice" role="alert"><p>{error}</p><a href="mailto:zovac.ai@gmail.com">Arrange a time by email ↗</a></div>}
    {receipt && <p className="mb-notice" role="status">{receipt}</p>}
    <div className="mb-layout">
      <div className="mb-calendar">
        <div className="mb-calendar-heading"><h5>{monthLabel}</h5><div>
          <button type="button" className="mb-month-button" aria-label="Previous month" disabled={disabled || !months.length || currentMonth <= months[0]} onClick={() => {setMonth(shiftMonth(currentMonth,-1));setDay('');setSlot('');}}><ChevronLeft size={18} /></button>
          <button type="button" className="mb-month-button" aria-label="Next month" disabled={disabled || !months.length || currentMonth >= months[months.length-1]} onClick={() => {setMonth(shiftMonth(currentMonth,1));setDay('');setSlot('');}}><ChevronRight size={18} /></button>
        </div></div>
        <div className="mb-weekdays" aria-hidden="true">{['M','T','W','T','F','S','S'].map((label,i) => <span key={i}>{label}</span>)}</div>
        <div className="mb-days" role="group" aria-label={`Available dates in ${monthLabel}`}>
          {monthDays(currentMonth).map((date,i) => date ? <button key={date} type="button" disabled={disabled || !availableDays.has(date) || pending} aria-pressed={day === date} aria-label={`${new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))}${availableDays.has(date) ? ', available' : ', unavailable'}`} onClick={() => {setDay(date);setSlot('');}}>{Number(date.slice(-2))}<i aria-hidden="true" /></button> : <span key={'empty-'+i} />)}
        </div>
        <div className="mb-calendar-footer"><span><i />Available dates</span><button className="mb-refresh" type="button" disabled={disabled} onClick={() => void load()} aria-label="Refresh available times"><RefreshCw size={14} />Refresh</button></div>
        <p className="mb-timezone">All times in {zone.replace('_',' ')}.</p>
      </div>
      <div className="mb-selection">
        <span className="mb-eyebrow">{slot ? 'Your selected time' : 'Available times'}</span>
        <h5>{loading ? 'Checking the calendar…' : day ? new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z')) : 'Select an available date'}</h5>
        {loading ? <p className="mb-help" role="status">Finding available times for your conversation.</p> : times.length ? <div className="mb-times" role="group" aria-label="Available meeting times">{times.map(iso => <button key={iso} type="button" disabled={disabled || pending} aria-pressed={slot === iso} onClick={() => setSlot(iso)}>{timeLabel(iso)}{slot === iso && <Check size={14} />}</button>)}</div> : <div className="mb-empty"><CalendarDays size={26} /><p>{error ? 'Please try refreshing the calendar or email us.' : 'No available times here. Try another date or email us.'}</p></div>}
        {slot && <p className="mb-selected-note"><Check size={15} />{timeLabel(slot)} · 20 minutes</p>}
        <p className="mb-help">Your time is confirmed by email after we review your request. A Meet link will be included.</p>
      </div>
    </div>
    {context.admin ? <div className="mb-admin"><p>Approve the requested time, suggest the time selected above, or decline the request.</p><div><button className="mb-primary" type="button" disabled={disabled || booking?.status !== 'pending'} onClick={() => void review('approve')}>Approve request <Check size={16} /></button><button className="mb-secondary" type="button" disabled={disabled || !slot} onClick={() => void review('suggest')}>Suggest selected time</button><button className="mb-secondary" type="button" disabled={disabled || !booking || !['pending','suggested','expired'].includes(booking.status)} onClick={() => void review('decline')}>Decline request</button></div></div> : slot && !pending && <form className="mb-form" onSubmit={submit}>
      <div className="mb-form-heading"><span className="mb-eyebrow">A few details</span><h5>{booking ? 'Your details, ready to go.' : 'Tell us a little about yourself.'}</h5></div>
      <fieldset disabled={disabled}><div className="mb-fields">
        <label>Your name<input name="name" autoComplete="name" required maxLength={120} value={form.name} onChange={update} readOnly={!!booking} /></label>
        <label>Email<input name="email" autoComplete="email" type="email" required maxLength={254} value={form.email} onChange={update} readOnly={!!booking} /></label>
        <label>Company <span>(optional)</span><input name="company" autoComplete="organization" maxLength={160} value={form.company} onChange={update} readOnly={!!booking} /></label>
        <label>What would you like to discuss? <span>(optional)</span><textarea name="example" rows={2} maxLength={2000} value={form.example} onChange={update} readOnly={!!booking} /></label>
      </div><label className="mb-trap" aria-hidden="true">Website<input name="website" value={form.website} onChange={update} tabIndex={-1} autoComplete="off" /></label>
      <div className="mb-form-footer"><p>We use your details to arrange this conversation and manage any changes.</p><button type="submit" className="mb-primary">{sending ? 'Sending…' : booking?.confirmed ? 'Request a reschedule' : 'Request this time'}<ArrowUpRight size={17} /></button></div></fieldset>
    </form>}
  </div>;
}
