import { useEffect, useRef } from 'react';
import './new-service.css';

// A full screen before the service list. The papers are what people read today, the screen is what they could watch.
export default function NewService() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) element.play().catch(() => {}); else element.pause();
    }, { threshold: 0.2 });
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  return (
    <section id="product-demo-videos" className="new-service">
      <a href="/product-demo-videos/" aria-label="New service: product demo videos. Open the service page">
        <div className="ns-copy">
          <span className="ns-new">New service</span>
          <h2>Your product is easier to understand in a video.</h2>
          <p>We make short demo videos that show people what your software does.</p>
          <span className="ns-button">Watch the examples</span>
        </div>
        <div className="ns-stage" aria-hidden="true">
          <div className="ns-paper ns-paper-1"><b>User guide</b><i /><i /><i /><i /><i /></div>
          <div className="ns-paper ns-paper-2"><b>Feature list</b><i /><i /><i /><i /></div>
          <div className="ns-paper ns-paper-3"><b>45-minute demo call</b><i /><i /><i /></div>
          <div className="ns-screen">
            <video ref={video} src="/videos/demo-preview.mp4" poster="/images/demo-preview.jpg" muted loop playsInline preload="none" />
          </div>
        </div>
      </a>
    </section>
  );
}
