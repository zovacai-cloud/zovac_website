import BrandText from '../components/BrandText';
import WhatsAppLink from './WhatsAppLink';
import { useState, useEffect, useRef } from 'react';
import { Mail, MapPin, Send, CheckCircle } from 'lucide-react';

const GOOGLE_SCRIPT_URL = import.meta.env.VITE_CONTACT_SCRIPT_URL?.trim();
const isContactConfigured = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(GOOGLE_SCRIPT_URL ?? '');

const servicesList = [
  'Workflow automation',
  'Custom software & web development',
  'Website development',
  'Product demo videos',
  'Not Sure — Need Consultation',
];

// An older deployment of apps-script/Code.gs refuses the new name before saving anything.
// The form then sends the older name once, so no enquiry is lost before the script is deployed again.
const olderName = (service: string) => service === 'Product demo videos' ? 'ZOVAC Media Production (coming soon)' : service;

const serviceFromPage: Record<string, string> = {
  'workflow-automation': servicesList[0],
  'software-web-development': servicesList[1],
  'website-development': servicesList[2],
  'product-demo-videos': servicesList[3],
  'media-production': servicesList[3],
};

export default function Contact() {
  const submissionId = useRef('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    message: '',
  });
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  useEffect(() => {
    const service = new URLSearchParams(window.location.search).get('service');
    const selected = service && serviceFromPage[service];
    if (selected) setSelectedServices([selected]);
    if (window.location.hash === '#contact') {
      requestAnimationFrame(() => document.getElementById('contact')?.scrollIntoView());
    }
  }, []);

  const toggleService = (service: string) => {
    submissionId.current = "";
    setSelectedServices((current) => current.includes(service)
      ? current.filter((item) => item !== service)
      : [...current, service]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    submissionId.current = "";
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || !isContactConfigured) return;

    setSubmitError('');
    if (!submissionId.current) submissionId.current = crypto.randomUUID();
    const submission = {
      submissionId: submissionId.current,
      page: window.location.pathname,
      referrer: document.referrer ? new URL(document.referrer).hostname : '',
      name: formData.name.trim(),
      email: formData.email.trim(),
      company: formData.company.trim(),
      services: selectedServices,
      service: selectedServices.join(', '),
      message: formData.message.trim(),
    };
    if (!submission.name) {
      setSubmitError('Please enter your name.');
      return;
    }

    setIsLoading(true);
    try {
      const send = async (data: typeof submission) => {
      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        // A plain-text body lets the browser send this cross-origin POST without preflight.
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(data),
        credentials: 'omit',
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error('Unexpected Apps Script response');
      return response.json();
      };
      let result = await send(submission);
      const older = selectedServices.map(olderName);
      if (result?.code === 'invalid' && older.join() !== selectedServices.join()) {
        result = await send({ ...submission, services: older, service: older.join(', ') });
      }
      if (result?.ok === true) {
        setSubmitted(true);
      } else if (result?.code === 'test_entry') {
        setSubmitError('This entry was identified as a test and was not saved.');
      } else if (result?.code === 'save_failed') {
        console.error('ZOVAC contact endpoint returned save_failed');
        setSubmitError('We couldn’t save your enquiry. Please contact us by email or WhatsApp.');
      } else if (result?.code === 'send_failed') {
        console.error('ZOVAC contact endpoint returned send_failed');
        setSubmitError('We couldn’t deliver your enquiry. Please contact us by email or WhatsApp.');
      } else if (result?.code === 'invalid') {
        setSubmitError('Please check that your name and email address are entered correctly.');
      } else {
        throw new Error('Apps Script did not confirm the send');
      }
    } catch {
      setSubmitError('We couldn’t confirm that your message was sent. Please try again or email us directly.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="contact-scene relative py-20 md:py-32 lg:py-40 px-6 lg:px-10 overflow-hidden">
      {/* Animated fluid background orbs */}
      <div className="contact-backdrop absolute inset-0" />
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div
          className="absolute -top-[30%] -left-[20%] w-[70%] h-[70%] rounded-full opacity-20"
          style={{
            background: 'radial-gradient(circle, #E53935 0%, transparent 70%)',
            filter: 'blur(120px)',
          }}
        />
        <div
          className="absolute -bottom-[30%] -right-[20%] w-[60%] h-[60%] rounded-full opacity-15"
          style={{
            background: 'radial-gradient(circle, #7A65F2 0%, transparent 70%)',
            filter: 'blur(100px)',
          }}
        />
        <div
          className="absolute top-[40%] left-[50%] w-[40%] h-[40%] rounded-full opacity-10"
          style={{
            background: 'radial-gradient(circle, #E53935 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24">
          {/* Left Column */}
          <div className={`order-2 lg:order-1 ${submitted ? 'hidden lg:block' : ''}`}>
            <h2 className="font-display font-medium text-white text-4xl md:text-5xl lg:text-6xl tracking-[-0.03em] leading-tight mb-6">
              What would you like to fix first?
            </h2>
            <p className="font-body text-white/60 text-base md:text-lg leading-relaxed mb-10 max-w-md">
              Tell us what’s getting in the way, even if you’re unsure what to build. A small project is welcome.
            </p>

            <div className="space-y-6">
              <p className="text-white/75 text-sm">We use the details you submit to reply to your enquiry and keep a record in our contact sheet.</p>
              <WhatsAppLink services={selectedServices} />
              <div className="flex items-center gap-4">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: 'rgba(229, 57, 53, 0.2)', border: '1px solid rgba(229, 57, 53, 0.3)' }}
                >
                  <Mail className="w-5 h-5 text-[#E53935]" />
                </div>
                <div>
                  <span className="font-body text-white/40 text-xs uppercase tracking-[0.1em] block">Email</span>
                  <a href="mailto:zovac.ai@gmail.com" className="font-body text-white/80 text-sm hover:text-[#E53935] transition-colors">
                    zovac.ai@gmail.com
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: 'rgba(229, 57, 53, 0.2)', border: '1px solid rgba(229, 57, 53, 0.3)' }}
                >
                  <MapPin className="w-5 h-5 text-[#E53935]" />
                </div>
                <div>
                  <span className="font-body text-white/40 text-xs uppercase tracking-[0.1em] block">Global Presence</span>
                  <span className="font-body text-white/80 text-sm">USA · Dubai · UK · Europe · Australia · India</span>
                </div>
              </div>
            </div>

            {/* What we don't do - glassmorphism card */}
            <div
              className="mt-12 p-6 rounded-2xl"
              style={{
                background: 'rgba(255,255,255,0.03)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <h4 className="font-display font-medium text-white text-lg mb-3">What we don't do</h4>
              <ul className="space-y-2 font-body text-white/50 text-sm">
                <li>• We don't handle legal aspects</li>
                <li>• We don't pay for tech resources (hosting, database management)</li>
                <li>• We don't build software for resale — only for internal company use</li>
                <li>• Maintenance is included only when opted into the deal</li>
              </ul>
            </div>
          </div>

          {/* Right Column - Form */}
          <div id="contact" className="order-1 lg:order-2 scroll-mt-24 self-start">
            {!submitted && <>
              <h2 className="lg:hidden font-display font-medium text-white text-4xl tracking-[-0.03em] leading-tight mb-4">Tell us about your project.</h2>
              <p className="lg:hidden font-body text-white/60 text-base leading-relaxed mb-8">Choose the services you need and tell us what you want to accomplish.</p>
            </>}
            {submitted ? (
              <div role="status" className="flex min-h-[280px] flex-col items-center justify-center py-12 text-center">
                <CheckCircle className="w-16 h-16 text-[#E53935] mb-4" />
                <h3 className="font-display font-medium text-white text-2xl mb-2">Message Sent!</h3>
                <p className="font-body text-white/60 text-sm">We'll get back to you within 24 hours.</p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-6"
              >
                <div>
                  <label className="font-body text-white/40 text-xs uppercase tracking-[0.1em] block mb-2" htmlFor="contact-name">Name</label>
                  <input
                    type="text"
                    id="contact-name"
                    name="name"
                    required
                    maxLength={120}
                    disabled={isLoading}
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-white/15 text-white font-body text-base py-3 px-3 focus:outline-none focus:border-[#E53935] focus:bg-white/[0.02] focus:shadow-[0_8px_32px_-4px_rgba(229,57,53,0.12)] transition-all duration-300 placeholder:text-white/20 rounded-t-lg hover:bg-white/[0.01]"
                    placeholder="Your full name"
                  />
                </div>

                <div>
                  <label className="font-body text-white/40 text-xs uppercase tracking-[0.1em] block mb-2" htmlFor="contact-email">Email</label>
                  <input
                    type="email"
                    id="contact-email"
                    name="email"
                    required
                    maxLength={254}
                    disabled={isLoading}
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-white/15 text-white font-body text-base py-3 px-3 focus:outline-none focus:border-[#E53935] focus:bg-white/[0.02] focus:shadow-[0_8px_32px_-4px_rgba(229,57,53,0.12)] transition-all duration-300 placeholder:text-white/20 rounded-t-lg hover:bg-white/[0.01]"
                    placeholder="you@company.com"
                  />
                </div>

                <div>
                  <label className="font-body text-white/40 text-xs uppercase tracking-[0.1em] block mb-2" htmlFor="contact-company">Company</label>
                  <input
                    type="text"
                    id="contact-company"
                    name="company"
                    maxLength={160}
                    disabled={isLoading}
                    value={formData.company}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-white/15 text-white font-body text-base py-3 px-3 focus:outline-none focus:border-[#E53935] focus:bg-white/[0.02] focus:shadow-[0_8px_32px_-4px_rgba(229,57,53,0.12)] transition-all duration-300 placeholder:text-white/20 rounded-t-lg hover:bg-white/[0.01]"
                    placeholder="Your company name"
                  />
                </div>

                <fieldset disabled={isLoading} className="border-0 p-0 m-0">
                  <legend className="font-body text-white/40 text-xs uppercase tracking-[0.1em] mb-2">Services of interest <span className="normal-case tracking-normal">(choose any)</span></legend>
                  <div className="grid gap-2">
                    {servicesList.map((service) => (
                      <label key={service} className={`flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-colors ${selectedServices.includes(service) ? 'border-[#E53935] bg-[#E53935]/10 text-white' : 'border-white/15 text-white/65 hover:border-white/35'}`}>
                        <input type="checkbox" name="services" value={service} checked={selectedServices.includes(service)} onChange={() => toggleService(service)} className="accent-[#E53935] w-4 h-4 shrink-0" />
                        <span className="font-body text-sm"><BrandText text={service} /></span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label className="font-body text-white/40 text-xs uppercase tracking-[0.1em] block mb-2" htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    maxLength={5000}
                    disabled={isLoading}
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-white/15 text-white font-body text-base py-3 px-3 focus:outline-none focus:border-[#E53935] focus:bg-white/[0.02] focus:shadow-[0_8px_32px_-4px_rgba(229,57,53,0.12)] transition-all duration-300 resize-none placeholder:text-white/20 rounded-t-lg hover:bg-white/[0.01]"
                    placeholder="What happens today? What would you like to change? Include a budget or deadline if you have one."
                  />
                </div>

                {submitError && <p role="alert" className="font-body text-sm text-red-300">{submitError} <a className="underline" href={`mailto:zovac.ai@gmail.com?subject=${encodeURIComponent('ZOVAC project enquiry')}&body=${encodeURIComponent(`Name: ${formData.name}\nEmail: ${formData.email}\nCompany: ${formData.company}\nServices: ${selectedServices.join(', ')}\n\n${formData.message}`)}`}>Send by email instead</a>.</p>}
                {!isContactConfigured && (
                  <p className="font-body text-sm text-white/70">
                    The contact form is currently unavailable. Please <a className="underline" href="mailto:zovac.ai@gmail.com">email us directly</a>.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isLoading || !isContactConfigured}
                  className="group flex items-center gap-3 font-body text-sm font-medium uppercase tracking-[0.1em] px-8 py-4 transition-all duration-300 disabled:opacity-60"
                  style={{
                    background: 'rgba(229, 57, 53, 0.9)',
                    color: '#fff',
                    border: '1px solid rgba(229, 57, 53, 0.5)',
                    boxShadow: '0 4px 24px rgba(229, 57, 53, 0.2)',
                  }}
                >
                  <span>{isLoading ? 'Sending...' : 'Send Message'}</span>
                  <Send className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
