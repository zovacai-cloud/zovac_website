import BrandText from '../components/BrandText';
const steps = [
  ['Show us one real example', 'Walk us through a recent order, a missed lead or a report that took too long. We’ll map the steps and identify where work gets stuck.'],
  ['Agree on the first release', 'You get a one-page summary of the problem, our proposed solution and what can wait. We agree on cost, timing and how to judge success before building.'],
  ['Build and test together', 'We build the agreed features and test them with your team. For an approval workflow, that includes checking what happens when a request is incomplete or rejected.'],
  ['Launch and review', 'Compare the result with your starting point, such as hours spent preparing a report or the number of enquiries answered. Use that evidence to decide whether another feature is worth adding.'],
]

export default function Process() {
  return <section id="process" className="guide"><div className="frame split">
    <div className="track"><small>Our process</small><h2>How we work together<span>.</span></h2>
      <img src="/images/server-room.jpg" alt="" loading="lazy"/>
    </div>
    <ol>{steps.map(([title, copy],i)=><li key={title}>
      <small>0{i+1} / 04</small><h3>{title}</h3><p>{copy}</p>
    </li>)}</ol>
  </div></section>
}

const questions = [
  ['What does ZOVAC do?', 'ZOVAC builds websites, automates repeated tasks and creates software for use inside a business. Examples include sending follow-up reminders, tracking customer orders and putting reports in one place. Video production is planned and is not available yet.'],
  ['What can ZOVAC automate for a small business?', 'ZOVAC can help automate repeated tasks such as follow-up reminders, request routing, regular reports and moving records between tools. The first step is checking your current process, the available tool connections and which decisions need a person’s approval.'],
  ['Is ZOVAC a good fit for my business?', 'If you can point to recurring work that wastes time, a gap in your existing software or a website that confuses buyers, we can help you explore a fix. If a simple change to an existing tool solves it, start there.'],
  ['Can I work with ZOVAC on a low budget?', 'Yes. ZOVAC accepts small-budget projects. We can begin with one automated task, one useful software feature or a simple website. Share your budget and main problem so we can agree on a first version. More features can be added when the first version works and demand grows.'],
  ['Do I need automation or custom software?', 'Choose automation when your tools work well but people keep copying information between them. Consider custom software when the team needs a shared place to see records, make decisions or track work.'],
  ['Can I keep my current tools?', 'ZOVAC can often keep your current tools and connect them. We’ll check whether those tools allow the connections or data exports your project needs before recommending a change.'],
  ['How much will it cost and how long will it take?', 'The estimate depends on the features, integrations, content and testing involved. Send a sample workflow or your website address, your budget range and any deadline so we can scope the first release.'],
  ['What if I don’t know what to ask for?', 'Select “Not Sure” in the enquiry form. Describe the last time the problem happened, who was involved and what you wanted to happen instead.'],
  ['Can I book video production now?', 'Media production is coming soon. Choose it on the form to request a launch update.'],
]

export function Questions() {
  return <section id="faq" className="guide paper"><div className="frame split">
    <div><small>Frequently asked questions</small><h2>Before you get in touch<span>.</span></h2><a className="pill" href="#contact">Ask a question ↗</a></div>
    <div>{questions.map(([q,a],i)=><details key={q} open={i===0}><summary><span><BrandText text={q} /></span></summary><p><BrandText text={a} /></p></details>)}</div>
    <script type="application/ld+json">{JSON.stringify({
      '@context':'https://schema.org', '@type':'FAQPage',
      mainEntity:questions.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))
    })}</script>
  </div></section>
}
