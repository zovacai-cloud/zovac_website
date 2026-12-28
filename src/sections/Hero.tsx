import { useEffect, useRef } from 'react';

export default function Hero() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, []);

  return (
    <section id="hero" className="relative w-full min-h-screen overflow-hidden bg-black">
      {/* Video Background */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover opacity-60"
        src="/videos/hero-bg.mp4"
        muted
        loop
        playsInline
        autoPlay
      />

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/80" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 pt-28 pb-24">
        <p className="font-body text-white/70 text-xs md:text-sm text-center mb-6 max-w-2xl">For SMEs, startups and small teams inside larger organisations.</p>
        <h1 className="font-display font-medium text-white text-[clamp(2.6rem,6.4vw,6.5rem)] leading-[1.06] tracking-[-0.045em] text-center max-w-6xl">
          <a href="/workflow-automation/" className="inline-block bg-[#E53935] px-7 md:px-14 py-4 md:py-6 rounded-full mb-3 transition duration-300 hover:bg-[#c8322f] hover:scale-[1.02] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white">Automate daily work.</a><br />
          Solve internal challenges.
        </h1>
        <p className="font-body text-white/70 text-sm md:text-lg max-w-2xl text-center mt-7 leading-relaxed">
          We build tailored systems, AI agents and software that help your team get work done. We also build websites and make product demo videos.
        </p>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <span className="font-body text-[10px] uppercase tracking-[0.15em] text-white/40">Scroll</span>
        <div className="w-px h-12 bg-gradient-to-b from-[#E53935] to-transparent animate-pulse" />
      </div>
    </section>
  );
}
