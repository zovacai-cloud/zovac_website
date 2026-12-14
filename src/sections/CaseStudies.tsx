import BrandText from '../components/BrandText';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Clock, Users, TrendingUp } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const caseStudies = [
  {
    title: 'FSSAI Compliance Manager',
    industry: 'Food & Compliance',
    problem: 'A food compliance team spent days checking hundreds of products by hand.',
    solution: 'ZOVAC built a dedicated FSSAI Compliance Manager that automated the entire product auditing workflow.',
    result: 'The team now completes the audit in a couple of hours, leaving more time for expansion planning.',
    stats: [
      { icon: Clock, label: 'Time Saved', value: 'Days to Hours' },
      { icon: Users, label: 'Focus Shift', value: 'Expansion Strategy' },
    ],
    image: '/images/case-study-fssai.jpg',
  },
  {
    title: 'Fewer wasted collection trips. More returning customers.',
    industry: 'Order fulfilment & customer communication',
    problem: 'Customers were arriving to collect unfinished orders and leaving empty-handed. Frequent complaints put the team under pressure. The underlying problem was that customers discovered delays only after making the trip.',
    solution: 'ZOVAC built a live order tracker that flagged likely delays and informed customers before collection. A prioritised work queue helped the team weigh deadlines, repeat customers and high-value orders, and flag jobs that could no longer meet their promised deadline.',
    result: 'The team spent less time chasing updates and managing complaints, with less internal stress. Clear priorities helped them deliver the most urgent work first, while early updates gave customers time to adjust their plans. The business reported more than 80% fewer complaints and a 25% increase in repeat customers.',
    stats: [
      { icon: TrendingUp, label: 'Repeat customers · business reported', value: '+25%' },
      { icon: Users, label: 'Complaints · business reported', value: '↓ more than 80%' },
    ],
    image: '/images/case-study-unified.jpg',
  },
];

export default function CaseStudies() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card, i) => {
        if (!card) return;
        gsap.from(card, {
          y: 100,
          opacity: 0,
          duration: 1,
          delay: i * 0.2,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="case-studies" ref={sectionRef} className="relative bg-black py-24 md:py-32 lg:py-40 px-6 lg:px-10">
      <div className="max-w-7xl mx-auto">
        <div className="mb-16 md:mb-24">
          <span className="font-body text-xs uppercase tracking-[0.15em] text-[#E53935] mb-4 block">
            Case studies
          </span>
          <h2 className="font-display font-medium text-white text-4xl md:text-5xl lg:text-6xl tracking-[-0.03em] leading-tight max-w-3xl">
            What changed for two teams
          </h2>
        </div>

        <div className="space-y-16 md:space-y-24">
          {caseStudies.map((study, i) => (
            <div
              key={study.title}
              ref={(el) => { if (el) cardsRef.current[i] = el; }}
              className={`grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center ${
                i % 2 === 1 ? 'lg:flex-row-reverse' : ''
              }`}
            >
              <div className={`${i % 2 === 1 ? 'lg:order-2' : ''}`}>
                <div className="relative overflow-hidden group">
                  <img
                    src={study.image}
                    alt={study.title}
                    className="w-full aspect-video object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <span className="absolute top-4 left-4 font-body text-[10px] uppercase tracking-[0.15em] bg-[#E53935] text-white px-3 py-1.5">
                    {study.industry}
                  </span>
                </div>
              </div>

              <div className={`${i % 2 === 1 ? 'lg:order-1' : ''}`}>
                <h3 className="font-display font-medium text-white text-2xl md:text-3xl lg:text-4xl mb-6 tracking-[-0.02em]">
                  {study.title}
                </h3>

                <div className="space-y-4 mb-8">
                  <div>
                    <span className="font-body text-xs uppercase tracking-[0.1em] text-[#E53935] mb-2 block">The Challenge</span>
                    <p className="font-body text-white/70 text-sm md:text-base leading-relaxed">
                      {study.problem}
                    </p>
                  </div>
                  <div>
                    <span className="font-body text-xs uppercase tracking-[0.1em] text-[#E53935] mb-2 block">The Solution</span>
                    <p className="font-body text-white/70 text-sm md:text-base leading-relaxed">
                      <BrandText text={study.solution} />
                    </p>
                  </div>
                  <div>
                    <span className="font-body text-xs uppercase tracking-[0.1em] text-[#E53935] mb-2 block">The Result</span>
                    <p className="font-body text-white/90 text-sm md:text-base leading-relaxed">
                      {study.result}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-6">
                  {study.stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div key={stat.label} className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full border border-[#E53935]/40 flex items-center justify-center">
                          <Icon className="w-4 h-4 text-[#E53935]" />
                        </div>
                        <div>
                          <span className="font-display font-medium text-white text-sm block">{stat.value}</span>
                          <span className="font-body text-white/50 text-xs">{stat.label}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
