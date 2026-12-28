import { useEffect } from 'react';
import Lenis from '@studio-freight/lenis';
import Header from './sections/Header';
import Hero from './sections/Hero';
import NewService from './sections/NewService';
import ServicePages, { Budget } from './sections/ServicePages';
import Process, { Questions } from './sections/Process';
import CaseStudies from './sections/CaseStudies';
import Founder from './sections/Founder';
import Contact from './sections/Contact';
import Footer from './sections/Footer';
import CustomCursor from './sections/CustomCursor';

export default function App() {
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  return (
    <div className="relative bg-black min-h-screen">
      <CustomCursor />
      <Header />
      <main>
        <Hero />
        <NewService />
        <ServicePages />
        <CaseStudies />
        <Budget />
        <Process />
        <Founder />
        <Questions />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
