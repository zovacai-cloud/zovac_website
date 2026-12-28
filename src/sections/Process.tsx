import { useEffect, useState } from 'react';
import MeetingBooking from '../components/MeetingBooking';
import BrandText from '../components/BrandText';
const steps = [
  ['Understand the problem', 'Walk us through a recent order, a missed lead or a report that took too long. We’ll map the steps and identify where work gets stuck.'],
  ['Agree on the first release', 'You get a one-page summary of the problem, our proposed solution and what can wait. We agree on cost, timing and how to judge success before building.'],
  ['Build and test together', 'We build the agreed features and test them with your team. For an approval workflow, that includes checking what happens when a request is incomplete or rejected.'],
  ['Launch and review', 'Compare the result with your starting point, such as hours spent preparing a report or the number of enquiries answered. Use that evidence to decide whether another feature is worth adding.'],
]

export default function Process() {
  const [bookingOpen, setBookingOpen] = useState(false);
  useEffect(() => {
    const openFromLink = () => {
      if (window.location.hash !== '#process-booking') return;
      setBookingOpen(true);
      requestAnimationFrame(() => document.getElementById('process-booking')?.scrollIntoView());
    };
    openFromLink();
    window.addEventListener('hashchange', openFromLink);
    return () => window.removeEventListener('hashchange', openFromLink);
  }, []);
  return <section id="process" className="guide"><div className="frame">
    <div className="split">
      <div className="track"><small>Our process</small><h2>How we work together<span>.</span></h2>
        <img src="/images/server-room.jpg" alt="" loading="lazy"/>
      </div>
      <ol>{steps.map(([title, copy])=><li key={title}>
        <h3>{title}</h3><p>{copy}</p>
      </li>)}</ol>
    </div>
    <div id="process-booking" className="process-booking scroll-mt-24">
      <div className="process-booking-intro"><div><small>Let’s talk</small><h3>What does your team need to solve?</h3><p>Book a 20-minute conversation to discuss it.</p></div>
        <button className="process-booking-button" type="button" aria-expanded={bookingOpen} aria-controls="process-calendar" onClick={() => setBookingOpen(!bookingOpen)}>{bookingOpen ? 'Close calendar −' : 'Book a conversation ↗'}</button>
      </div>
      {bookingOpen && <div id="process-calendar"><MeetingBooking /></div>}
    </div>
  </div></section>
}

const questions = [
  ['What does ZOVAC do?', 'ZOVAC builds tailored systems, automations, AI agents and software to solve internal business challenges. We also build websites for SMEs. Examples include sending follow-up reminders, tracking customer orders and putting reports in one place. We work with SMEs, startups and small internal teams in larger organisations, using automations, AI agents and tailored software.'],
  ['What can ZOVAC automate for a small business?', 'ZOVAC can help automate repeated tasks such as follow-up reminders, request routing, regular reports and moving records between tools. The first step is checking your current process, the available tool connections and which decisions need a person’s approval.'],
  ['Is ZOVAC a good fit for my business?', 'If you can point to recurring work that wastes time, a gap in your existing software or a website that confuses buyers, we can help you explore a fix. If a simple change to an existing tool solves it, start there.'],
  ['Can I work with ZOVAC on a low budget?', 'Yes. ZOVAC accepts small-budget projects. We can begin with one automated task, one useful software feature or a simple website. Share your budget and main problem so we can agree on a first version. More features can be added when the first version works and demand grows.'],
  ['Do I need automation or custom software?', 'Choose automation when your tools work well but people keep copying information between them. Consider custom software when the team needs a shared place to see records, make decisions or track work.'],
  ['Can I keep my current tools?', 'ZOVAC can often keep your current tools and connect them. We’ll check whether those tools allow the connections or data exports your project needs before recommending a change.'],
  ['How much will it cost and how long will it take?', 'The estimate depends on the features, integrations, content and testing involved. Send a sample workflow or your website address, your budget range and any deadline so we can scope the first release.'],
  ['How does a 20-minute call work?', 'Choose an available time and share your name, email, company and one example of the problem. Your request goes to ZOVAC for approval. After approval, you receive a confirmation email with a Google Meet link. You can request a different time from that email.'],
  ['What if I don’t know what to ask for?', 'Select “Not Sure” in the enquiry form. Describe the last time the problem happened, who was involved and what you wanted to happen instead.'],
]

export function Questions() {
  return <section id="faq" className="guide paper"><div className="frame split">
    <div className="faq-side"><h2>Common questions<span>.</span></h2>
      <div className="faq-ask"><h3>Still have a question?</h3><p>Tell us what you need. We’ll reply by email.</p>
        <a className="faq-button" href="#contact">Contact us</a><a className="underline" href="#process-booking">Or book a 20-minute call</a></div>
      <p><a className="underline" href="/guides/what-should-a-small-team-automate-first/">Read our guide: what should a small team automate first?</a></p></div>
    <div>{questions.map(([q,a],i)=><details key={q} open={i===0}><summary><span><BrandText text={q} /></span></summary><p><BrandText text={a} /></p></details>)}</div>
    <script type="application/ld+json">{JSON.stringify({
      '@context':'https://schema.org', '@type':'FAQPage',
      mainEntity:questions.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))
    })}</script>
  </div></section>
}
