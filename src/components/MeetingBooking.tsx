import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, RefreshCw, Video } from 'lucide-react';
import { dayKey, freeWeeks, meetingApi, publicMeetingContext } from '../lib/meeting-calendar';
import type { MeetingContext, MeetingView } from '../lib/meeting-calendar';
import './meeting-booking.css';

const WEEKS = 5; // weeks shown at once
type Receipt = { message: string };
export default function MeetingBooking({ context = publicMeetingContext }: { context?: MeetingContext }) {
  const [view, setView] = useState<MeetingView | null>(null);
  const [page, setPage] = useState(0);
  const [day, setDay] = useState('');
  const [slot, setSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [form, setForm] = useState({ name: '', email: '', company: '', example: '', website: '' });
  const requestId = useRef('');
  const mounted = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await meetingApi<MeetingView>('view', context);
      if (!mounted.current) return;
      setView(data);
      const preferred = data.booking?.requested && data.slots.includes(data.booking.requested) ? data.booking.requested : '';
      const initial = preferred || data.slots[0];
      const chosenDay = initial ? dayKey(initial, data.zone) : '';
      setPage(Math.max(0, Math.floor(freeWeeks(data.slots.map(iso => dayKey(iso, data.zone))).findIndex(week => week.includes(chosenDay)) / WEEKS)));
      setDay(chosenDay); setSlot(preferred);
      if (data.booking) { const b = data.booking; setForm({ name:b.name, email:b.email, company:b.company, example:b.example, website:'' }); }
    } catch (err) { if (mounted.current) setError(err instanceof Error ? err.message : 'The calendar is temporarily unavailable. Please email us to arrange a time.'); }
    finally { if (mounted.current) setLoading(false); }
  }, [context]);
  useEffect(() => { mounted.current = true; void load(); return () => { mounted.current = false; }; }, [load]);

  const zone = view?.zone || 'Asia/Kolkata';
  const booking = view?.booking;
  const availableDays = new Set(view?.slots.map(iso => dayKey(iso, zone)) || []);
  const times = view?.slots.filter(iso => dayKey(iso, zone) === day) || [];
  const weeks = freeWeeks([...availableDays]);
  const shown = weeks.slice(page * WEEKS, page * WEEKS + WEEKS);
  const monthName = (date: string, style: 'long' | 'short') => new Intl.DateTimeFormat('en-GB', { month:style, timeZone:'UTC' }).format(new Date(date + 'T12:00:00Z'));
  const dates = shown.flat().filter(date => availableDays.has(date));
  const rangeLabel = dates.length ? [...new Set([dates[0], dates[dates.length - 1]].map(date => monthName(date, 'long') + ' ' + date.slice(0, 4)))].join(' to ') : 'Free dates';
  const timeLabel = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone:zone, hour:'numeric', minute:'2-digit', hour12:true }).format(new Date(iso));
  const fullLabel = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone:zone, weekday:'long', day:'numeric', month:'long', hour:'numeric', minute:'2-digit', hour12:true }).format(new Date(iso));
  const pending = booking?.status === 'pending' && !context.admin;
  const disabled = loading || sending;
  const showForm = !!slot && !pending && !context.admin;
  const hourOf = (iso: string) => Number(new Intl.DateTimeFormat('en-GB', { timeZone:zone, hour:'2-digit', hourCycle:'h23' }).format(new Date(iso)));
  const parts: [string, string[]][] = [['Morning', times.filter(iso => hourOf(iso) < 12)], ['Afternoon', times.filter(iso => hourOf(iso) >= 12 && hourOf(iso) < 17)], ['Evening', times.filter(iso => hourOf(iso) >= 17)]];
  const localLabel = (iso: string) => {
    const options = { weekday:'short', hour:'numeric', minute:'2-digit', hour12:true } as const, date = new Date(iso);
    const here = new Intl.DateTimeFormat('en-GB', options).format(date);
    return here === new Intl.DateTimeFormat('en-GB', { ...options, timeZone:zone }).format(date) ? '' : here;
  };
  function turn(by: number) { setPage(current => current + by); setDay(''); setSlot(''); }
  function pickDay(date: string) {
    setDay(date); setSlot('');
    // On a phone the times are below the calendar, so bring them into view.
    if (window.matchMedia('(max-width: 800px)').matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior:'smooth', block:'nearest' }));
  }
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
  if (receipt && !context.admin) return <div className="meeting-booking mb-receipt" role="status"><div className="mb-success-icon"><Check size={26} /></div><h3>Request sent</h3><p>{receipt}</p><a href="mailto:zovac.ai@gmail.com">Have a question? Email us <ArrowUpRight size={16} /></a></div>;

  return <div className="meeting-booking" aria-busy={disabled}>
    <div className="mb-heading"><h4>{context.admin ? 'Review the request' : booking ? 'Choose a new time' : 'Pick a date and time'}</h4><div className="mb-meta"><span><Clock3 size={17} />20 minutes</span><span><Video size={17} />Google Meet</span></div></div>
    {booking && <div className="mb-booking-summary"><span className="mb-eyebrow">{booking.status === 'confirmed' ? 'Confirmed meeting' : booking.status === 'pending' ? 'Awaiting approval' : booking.status === 'suggested' ? 'Suggested time' : 'Meeting details'}</span>
      <p>{booking.requested ? fullLabel(booking.requested) : booking.confirmed ? fullLabel(booking.confirmed) : booking.name}</p>
      {booking.confirmed && <div>Current meeting: {fullLabel(booking.confirmed)} · {zone}{booking.meet && <a href={booking.meet} target="_blank" rel="noopener noreferrer">Join Google Meet ↗</a>}</div>}
      {pending && <p>Your request is with us. We’ll email you once it’s reviewed.</p>}
    </div>}
    {error && <div className="mb-notice" role="alert"><p>{error}</p><a href="mailto:zovac.ai@gmail.com">Arrange a time by email ↗</a></div>}
    {receipt && <p className="mb-notice" role="status">{receipt}</p>}
    <div className="mb-layout">
      <div className="mb-calendar">
        <div className="mb-calendar-heading"><h5>{loading ? 'Dates' : rangeLabel}</h5>{weeks.length > WEEKS && <div>
          <button type="button" className="mb-month-button" aria-label="Earlier dates" disabled={disabled || page === 0} onClick={() => turn(-1)}><ChevronLeft size={18} /></button>
          <button type="button" className="mb-month-button" aria-label="Later dates" disabled={disabled || (page + 1) * WEEKS >= weeks.length} onClick={() => turn(1)}><ChevronRight size={18} /></button>
        </div>}</div>
        <div className="mb-weekdays" aria-hidden="true">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(label => <span key={label}>{label}</span>)}</div>
        <div className="mb-days" role="group" aria-label={`Available dates, ${rangeLabel}`}>
          {loading ? Array.from({ length:35 }, (_, i) => <span key={i} className="mb-wait" />) : shown.flat().map((date, i) => <button key={date} type="button" disabled={disabled || !availableDays.has(date) || pending} aria-pressed={day === date} aria-label={`${new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))}${availableDays.has(date) ? ', available' : ', unavailable'}`} onClick={() => pickDay(date)}>{Number(date.slice(-2))}{(i === 0 || date.endsWith('-01')) && <small>{monthName(date, 'short')}</small>}</button>)}
        </div>
        <div className="mb-calendar-footer"><span>Times are in {zone === 'Asia/Kolkata' ? 'India time (IST)' : zone.replace('_',' ')}</span><button className="mb-refresh" type="button" disabled={disabled} onClick={() => void load()} aria-label="Refresh available times"><RefreshCw size={15} />Refresh</button></div>
      </div>
      <div className="mb-selection" ref={panel}>
        {showForm ? <form className="mb-form" onSubmit={submit}>
          <div className="mb-chosen"><div><strong>{fullLabel(slot)}</strong>{localLabel(slot) && <span>{localLabel(slot)} in your time zone</span>}</div><button type="button" disabled={disabled} onClick={() => setSlot('')}><ChevronLeft size={16} />Change time</button></div>
          <fieldset disabled={disabled}><div className="mb-fields">
            <label>Your name<input name="name" autoComplete="name" required maxLength={120} value={form.name} onChange={update} readOnly={!!booking} /></label>
            <label>Email<input name="email" autoComplete="email" type="email" required maxLength={254} value={form.email} onChange={update} readOnly={!!booking} /></label>
            <label className="mb-wide">Company <span>(optional)</span><input name="company" autoComplete="organization" maxLength={160} value={form.company} onChange={update} readOnly={!!booking} /></label>
            <label className="mb-wide">What would you like to discuss? <span>(optional)</span><textarea name="example" rows={2} maxLength={2000} value={form.example} onChange={update} readOnly={!!booking} /></label>
          </div><label className="mb-trap" aria-hidden="true">Website<input name="website" value={form.website} onChange={update} tabIndex={-1} autoComplete="off" /></label>
          <button type="submit" className="mb-primary">{sending ? 'Sending…' : booking?.confirmed ? 'Request a reschedule' : 'Request this time'}<ArrowUpRight size={18} /></button>
          <p className="mb-help">We review your request and send the Google Meet link by email.</p></fieldset>
        </form> : <>
          <h5>{loading ? 'Checking the calendar…' : day ? new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z')) : 'Choose a date'}</h5>
          {loading ? <p className="mb-help" role="status">Finding available times.</p> : times.length ? parts.map(([label, list]) => list.length > 0 && <div key={label} className="mb-part"><span>{label}</span><div className="mb-times" role="group" aria-label={`${label} times`}>{list.map(iso => <button key={iso} type="button" disabled={disabled || pending} aria-pressed={slot === iso} onClick={() => setSlot(iso)}>{timeLabel(iso)}</button>)}</div></div>) : <div className="mb-empty"><CalendarDays size={28} /><p>{error ? 'Please refresh the calendar or email us.' : day ? 'No times are left on this date. Try another one.' : 'Highlighted dates have free times.'}</p></div>}
        </>}
      </div>
    </div>
    {context.admin ? <div className="mb-admin"><p>Approve the requested time, suggest the time selected above, or decline the request.</p><div><button className="mb-primary" type="button" disabled={disabled || booking?.status !== 'pending'} onClick={() => void review('approve')}>Approve request <Check size={16} /></button><button className="mb-secondary" type="button" disabled={disabled || !slot} onClick={() => void review('suggest')}>Suggest selected time</button><button className="mb-secondary" type="button" disabled={disabled || !booking || !['pending','suggested','expired'].includes(booking.status)} onClick={() => void review('decline')}>Decline request</button></div></div> : null}
  </div>;
}
