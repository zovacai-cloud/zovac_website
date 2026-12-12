const pages = [
  { name: 'Workflow automation', detail: 'Move daily, repeatable work forward without asking your team to do every step by hand.', href: '/workflow-automation/' },
  { name: 'Custom software & web development', detail: 'One purposeful tool for the work your team needs to complete, from start to finish.', href: '/software-web-development/' },
  { name: 'Website development', detail: 'Create a clear, trustworthy website that helps the right visitors become enquiries.', href: '/website-development/' },
  { name: 'ZOVAC Media Production', detail: 'Social videos, campaign creative, and brand stories. Coming soon.', href: '/media-production/' },
];

export default function ServicePages() {
  return <section id="services" aria-labelledby="service-pages-title" className="service-pages relative isolate overflow-hidden bg-black border-y border-white/10 px-6 lg:px-10 py-24 md:py-32 scroll-mt-20">
    <div aria-hidden="true" className="service-glow service-glow-red" />
    <div aria-hidden="true" className="service-glow service-glow-violet" />
    <div className="max-w-6xl mx-auto relative z-10">
      <p className="font-body text-[#E53935] text-xs uppercase tracking-[0.15em] mb-4">Explore our services</p>
      <h2 id="service-pages-title" className="font-display text-white text-4xl md:text-5xl tracking-[-0.04em] mb-10">Find the right way forward.</h2>
      <div className="grid md:grid-cols-2 gap-5 md:gap-7">
        {pages.map((page, i) => <a key={page.href} href={page.href} className="service-tile group relative flex min-h-[300px] md:min-h-[380px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/20 p-8 md:p-10 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#E53935]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E53935]">
          <span className="font-display text-[#E53935]/70 text-6xl md:text-7xl font-semibold tracking-[-0.07em]">0{i + 1}</span>
          <div>
            <h3 className="font-display text-white text-3xl md:text-4xl tracking-[-0.04em] leading-[1.1] mb-5">{page.name} <span aria-hidden="true" className="inline-block text-[#E53935] group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform">↗</span></h3>
            <p className="font-body text-white/60 text-sm md:text-base leading-relaxed max-w-md">{page.detail}</p>
          </div>
        </a>)}
      </div>
    </div>
  </section>;
}
