import { useState } from 'react';
import MeetingBooking from '../components/MeetingBooking';

export default function MeetingPage() {
  const [context] = useState(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    return { id:params.get('id') || '', token:params.get('token') || '', admin:params.get('admin') === '1' };
  });
  return <div className="meeting-page">
    <header className="meeting-page-header"><a href="/" className="nav-logo" aria-label="ZOVAC home">ZOVAC<span className="logo-dot" /></a><a href="/#process">Back to our process ↗</a></header>
    <main className="meeting-page-main">
      <h1>{context.admin ? 'Manage this conversation.' : context.id ? 'Let’s find a better time.' : 'Let’s talk about your business.'}</h1>
      <p>{context.admin ? 'Review the request, confirm the time or suggest an alternative.' : context.id ? 'Your details are already filled in. Choose an available time and we’ll review the change. Your current meeting stays in place until then.' : 'Choose a time for a 20-minute conversation about the challenges your team wants to solve.'}</p>
      <MeetingBooking context={context} />
      <footer className="meeting-page-footer"><span>Systems. Automation. Software.</span><a href="mailto:zovac.ai@gmail.com">zovac.ai@gmail.com ↗</a></footer>
    </main>
  </div>;
}

