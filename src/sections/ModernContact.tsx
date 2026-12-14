import React, { useState } from 'react';
import { Mail, Phone, MapPin, Globe } from 'lucide-react';
import { profileData } from '../data/profile';
import { projectsData } from '../data/projects';
import { GithubIcon, LinkedinIcon, WhatsappIcon } from '../components/ui/Icons';
import { DemoHoverMenu } from '../components/project/DemoHoverMenu';
import { CopyButton } from '../components/ui/CopyButton';
import { AssemblySlot } from '../components/agent/AssemblySlot';
import { TypedText } from '../components/agent/TypedText';

export const ModernContact: React.FC = () => {
  const flagshipDemoLinks = projectsData.find((p) => p.id === 'submersible-micro-robot')?.demoLinks;
  const [contactMethod, setContactMethod] = useState<'email' | 'whatsapp'>('email');
  const [formData, setFormData] = useState({
    name: '',
    emailOrPhone: '',
    subject: 'Internship Opportunity / Engineering Inquiry',
    message: ''
  });

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mailtoUrl = `mailto:${profileData.email}?subject=${encodeURIComponent(formData.subject)}&body=${encodeURIComponent(
      `Name: ${formData.name}\nContact: ${formData.emailOrPhone}\n\nMessage:\n${formData.message}`
    )}`;
    window.location.href = mailtoUrl;
  };

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hello Venkatesh, I am contacting you regarding: ${formData.subject}\n\nName: ${formData.name}\nContact: ${formData.emailOrPhone}\n\nMessage:\n${formData.message}`;
    const whatsappUrl = `https://wa.me/918147134789?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <section id="contact" className="py-20 relative z-20 bg-transparent border-t border-neutral-800">
      <div className="absolute inset-0 tech-grid opacity-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        
        {/* Section Heading */}
        <AssemblySlot slotId="contact-heading" className="max-w-3xl mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-neutral-900/40 backdrop-blur-sm border border-neutral-700 text-white text-xs font-mono font-bold uppercase tracking-wider mb-3">
              <span>08 // Contact & Inquiries</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              <TypedText slotId="contact-heading" text="Contact Venkatesh C L" startMs={320} endMs={740} asBlock />
            </h2>
            <p className="mt-2 text-neutral-400 text-sm sm:text-base leading-relaxed">
              Choose your preferred channel below—reach out via Email or connect instantly on WhatsApp.
            </p>
          </div>
        </AssemblySlot>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Left Column: Direct Links & Channels */}
          <div className="lg:col-span-5 space-y-4 relative z-30">
            <AssemblySlot slotId="contact-channels-shell" label="CHANNELS">
              <div className="hud-panel hud-corner z-30 rounded-3xl p-7 space-y-4 border border-neutral-800">
                <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider pb-2 border-b border-neutral-800">
                  DIRECT CONTACT CHANNELS
                </h3>

                <div className="space-y-3">
                  {/* 1. Email */}
                  <AssemblySlot slotId="contact-email" label="EMAIL">
                    <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-neutral-900/28 hover:bg-neutral-800/45 border border-neutral-800 hover:border-white text-neutral-300 transition-all group">
                      <a
                        href={`mailto:${profileData.email}`}
                        className="flex items-center gap-3.5 min-w-0 flex-1 group-hover:text-white"
                        title="Send direct email"
                      >
                        <div className="w-10 h-10 rounded-xl bg-neutral-800/50 flex items-center justify-center text-white shrink-0">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase">Email Address</div>
                          <div className="text-xs sm:text-sm font-semibold truncate group-hover:text-white transition-colors">
                            <TypedText slotId="contact-email" text={profileData.email} />
                          </div>
                        </div>
                      </a>
                      <CopyButton value={profileData.email} label="email address" />
                    </div>
                  </AssemblySlot>

                  {/* 2. WhatsApp Direct */}
                  <AssemblySlot slotId="contact-whatsapp" label="WHATSAPP">
                    <a
                      href="https://wa.me/918147134789"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3.5 p-3 rounded-2xl bg-neutral-900/28 hover:bg-neutral-800/45 border border-neutral-800 hover:border-white text-neutral-300 hover:text-white transition-all group"
                      title="Chat directly on WhatsApp"
                    >
                      <div className="w-10 h-10 rounded-xl bg-neutral-800/50 flex items-center justify-center text-white shrink-0">
                        <WhatsappIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase">WhatsApp Direct</div>
                        <div className="text-xs sm:text-sm font-semibold group-hover:text-white transition-colors font-mono">
                          <TypedText slotId="contact-whatsapp" text="+91 8147134789" />
                        </div>
                      </div>
                    </a>
                  </AssemblySlot>

                  {/* 3. Phone */}
                  <AssemblySlot slotId="contact-phone" label="PHONE">
                    <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-neutral-900/28 hover:bg-neutral-800/45 border border-neutral-800 hover:border-white text-neutral-300 transition-all group">
                      <a
                        href={`tel:${profileData.phone}`}
                        className="flex items-center gap-3.5 min-w-0 flex-1 group-hover:text-white"
                        title="Direct phone call"
                      >
                        <div className="w-10 h-10 rounded-xl bg-neutral-800/50 flex items-center justify-center text-white shrink-0">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase">Phone Number</div>
                          <div className="text-xs sm:text-sm font-semibold group-hover:text-white transition-colors font-mono">
                            <TypedText slotId="contact-phone" text={profileData.phone} />
                          </div>
                        </div>
                      </a>
                      <CopyButton value={profileData.phone} label="phone number" />
                    </div>
                  </AssemblySlot>

                  {/* 4. Location */}
                  <AssemblySlot slotId="contact-location" label="LOCATION">
                    <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-neutral-900/28 border border-neutral-800 text-neutral-300">
                      <div className="w-10 h-10 rounded-xl bg-neutral-800/50 flex items-center justify-center text-white shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[10px] text-neutral-400 font-mono font-bold uppercase">Location</div>
                        <div className="text-xs sm:text-sm font-semibold text-white">
                          {profileData.location}
                        </div>
                      </div>
                    </div>
                  </AssemblySlot>
                </div>

                {/* Professional Links */}
                <AssemblySlot slotId="contact-links" label="PROFILES">
                  <div className="pt-3 border-t border-neutral-800 space-y-2 relative z-20">
                    <div className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider">
                      Professional Profiles &amp; Projects
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                      <a
                        href={profileData.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-neutral-900/32 border border-neutral-800 hover:border-white text-neutral-300 hover:text-white flex items-center gap-2 transition-all"
                      >
                        <LinkedinIcon className="w-4 h-4 text-white" />
                        <span>LinkedIn</span>
                      </a>
                      <a
                        href={profileData.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-neutral-900/32 border border-neutral-800 hover:border-white text-neutral-300 hover:text-white flex items-center gap-2 transition-all"
                      >
                        <GithubIcon className="w-4 h-4 text-white" />
                        <span>GitHub</span>
                      </a>
                      <a
                        href={profileData.portfolio}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-neutral-900/32 border border-neutral-800 hover:border-white text-neutral-300 hover:text-white flex items-center gap-2 transition-all col-span-2"
                      >
                        <Globe className="w-4 h-4 text-white" />
                        <span>Portfolio (vercel.app)</span>
                      </a>
                      {flagshipDemoLinks && (
                        <DemoHoverMenu
                          demoLinks={flagshipDemoLinks}
                          label="Project Demo (Vercel / Render)"
                          variant="card"
                          align="left"
                          direction="down"
                          icon={<Globe className="w-4 h-4 text-white" />}
                          className="col-span-2 w-full"
                        />
                      )}
                    </div>
                  </div>
                </AssemblySlot>
              </div>
            </AssemblySlot>
          </div>

          {/* Right Column: User Choice Form (Email vs WhatsApp) */}
          <AssemblySlot slotId="contact-form-card" label="MESSAGE COMPOSER" className="lg:col-span-7 relative z-10">
            <div className="hud-panel hud-corner rounded-3xl p-7 sm:p-8 border border-neutral-800">
              
              {/* Channel Selector Header */}
              <div className="pb-5 border-b border-neutral-800 mb-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-white tracking-tight">
                      <TypedText slotId="contact-form-card" text="Send a Message" asBlock />
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5 font-mono">
                      Choose how you would like to connect:
                    </p>
                  </div>

                  {/* Option Tabs: Email vs WhatsApp */}
                  <div className="inline-flex p-1 rounded-xl bg-neutral-900/35 border border-neutral-800 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => setContactMethod('email')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        contactMethod === 'email'
                          ? 'bg-white text-black shadow-sm'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Email</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setContactMethod('whatsapp')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        contactMethod === 'whatsapp'
                          ? 'bg-white text-black shadow-sm'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      <WhatsappIcon className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-neutral-400">
                  {contactMethod === 'email' ? (
                    <span>Delivering directly to <strong className="text-white">{profileData.email}</strong> via your email client.</span>
                  ) : (
                    <span>Starting a live chat on WhatsApp with <strong className="text-white">+91 8147134789</strong>.</span>
                  )}
                </div>
              </div>

              {/* Form handling both Email and WhatsApp */}
              <form onSubmit={contactMethod === 'email' ? handleEmailSubmit : handleWhatsAppSubmit} className="space-y-4 text-xs font-mono">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-neutral-300 font-semibold uppercase tracking-wider block">
                      Your Name / Organization *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Name / Company"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900/32 backdrop-blur-sm border border-neutral-800 text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-neutral-300 font-semibold uppercase tracking-wider block">
                      {contactMethod === 'email' ? 'Your Email Address *' : 'Your Contact / Phone *'}
                    </label>
                    <input
                      type={contactMethod === 'email' ? 'email' : 'text'}
                      required
                      placeholder={contactMethod === 'email' ? 'user@email.com' : '+91 / contact'}
                      value={formData.emailOrPhone}
                      onChange={(e) => setFormData({ ...formData, emailOrPhone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900/32 backdrop-blur-sm border border-neutral-800 text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-neutral-300 font-semibold uppercase tracking-wider block">
                    Subject / Topic *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900/32 backdrop-blur-sm border border-neutral-800 text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-neutral-300 font-semibold uppercase tracking-wider block">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder={
                      contactMethod === 'email'
                        ? "Your message, questions, or internship opportunity details..."
                        : "Type your message to send directly to Venkatesh on WhatsApp..."
                    }
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900/32 backdrop-blur-sm border border-neutral-800 text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors resize-none"
                  />
                </div>

                <div className="pt-2">
                  {contactMethod === 'email' ? (
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider text-black bg-white hover:bg-neutral-200 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Send via Email</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider text-black bg-white hover:bg-neutral-200 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    >
                      <WhatsappIcon className="w-4 h-4" />
                      <span>Open & Send via WhatsApp (+91 8147134789)</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          </AssemblySlot>

        </div>

      </div>
    </section>
  );
};
