import BrandText from '../components/BrandText';
import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import './guide.css'

const services = [
  ['Workflow automation', 'We keep chasing updates.', 'Send requests to the right person, send reminders and ask your team to review unusual cases.', 'workflow-automation', 'service-automation', '#66efce'],
  ['Custom software', 'Our work is scattered across tools.', 'Bring client records, approvals and reports together in a web app built around your team.', 'software-web-development', 'geometry-2', '#b6a2ff'],
  ['Website development', 'Visitors leave without asking for a quote.', 'Show buyers what you do, answer their questions and give them a direct way to enquire.', 'website-development', 'service-ai', '#ffad70'],
  ['Media production · Coming soon', 'Our product is hard to explain.', 'Explore our plans for short demos, founder stories and campaign videos.', 'media-production', 'geometry-3', '#ff8eb7'],
]

const examples = [
  ['Follow-ups', 'Send a reminder when a customer request goes unanswered.', 'If requests still slip through, assign an owner and escalate overdue requests to a manager.'],
  ['Internal tool', 'Give everyone one shared view of open orders and their status.', 'When more teams join, add approvals for each team and connect inventory records.'],
  ['Website', 'Launch one page with your offer, a work sample and an enquiry form.', 'Use the questions buyers send in to plan service pages. Add booking when scheduling becomes a bottleneck.'],
]

export default function ServicePages() {
  const [choice, choose] = useState(0)
  return <div className="guide">
    <section className="paper"><div className="frame">
      <small><BrandText text="What is ZOVAC?" /></small>
      <h2><BrandText text="ZOVAC builds websites, automates daily tasks and makes software for your team" /><span>.</span></h2>
      <nav aria-label="Project guide">
        <a href="#services">Find a service ↓</a><a href="#budget">Starting small ↓</a><a href="#faq">Common questions ↓</a>
      </nav>
    </div></section>
    <section id="services" className="frame">
      <small>Services</small><h2>What’s getting in your way?</h2>
      <div className="offers">{services.map(([name, problem, answer, path, image, color]) =>
        <a key={path} href={'/'+path+'/'} style={{color}}>
          <img src={'/images/'+image+'.jpg'} loading="lazy" alt=""/>
          <strong>{name}<ArrowUpRight aria-hidden /></strong>
          <h3>{problem}</h3><p>{answer}</p>
        </a>)}</div>
    </section>
    <section className="mint" id="budget"><div className="frame split">
      <div><small>Budget & scope</small><h2>Can I start with a small budget?</h2>
        <p>Yes. Tell us what you can spend and what you need to change first. We’ll agree on a useful first version and leave extra features for when demand justifies them.</p>
        <a className="pill" href="#contact">Discuss your budget ↗</a>
      </div>
      <div className="preview">
        <small>Explore a sample project</small>
        <div className="choices">{examples.map(([title], i) =>
          <button key={title} aria-pressed={choice===i} onClick={()=>choose(i)}>{title}</button>)}</div>
        <div aria-live="polite"><div className="phases" key={choice}>
          <strong>01 &nbsp; Start here</strong><p>{examples[choice][1]}</p>
          <strong>02 &nbsp; Add later</strong><p>{examples[choice][2]}</p>
        </div></div>
      </div>
    </div></section>
  </div>
}
