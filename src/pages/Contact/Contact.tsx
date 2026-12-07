import React, { useState } from 'react';
import { BRANDING } from '../../config/branding';
import { CHAMPIONSHIP_CONFIG } from '../../config/championship';
import { DEMO_VENUES } from '../../data/venues';
import {
  MapPin,
  Phone,
  Mail,
  Send,
  CheckCircle2,
  Building,
  Clock,
  Shield,
  HelpCircle,
} from 'lucide-react';

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'General Tournament Enquiry',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'General Tournament Enquiry',
        message: '',
      });
    }, 4000);
  };

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-[#292929] pb-8 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-4">
          <span className="w-1.5 h-1.5 bg-primary" />
          <Building className="w-3.5 h-3.5 text-primary" />
          <span className="text-[11px] font-condensed font-black tracking-widest text-[#E2E2E2] uppercase">
            CENTRAL TOURNAMENT DESK
          </span>
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-white font-condensed tracking-tight uppercase">
          Contact & Championship <span className="text-primary italic">Venues</span>
        </h1>
        <p className="text-xs md:text-sm text-[#A1A1AA] mt-2 font-sans">
          Reach out to tournament management, referee coordination, or locate accredited sports complexes across Navi Mumbai.
        </p>
      </div>

      {/* Contact Information & Enquiry Form Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Contact Cards (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 bg-[#141414] border border-[#292929] space-y-4">
            <h3 className="text-lg font-condensed font-bold text-white uppercase tracking-wide flex items-center gap-2 border-b border-[#222222] pb-3">
              <Building className="w-5 h-5 text-primary" />
              Tournament Secretariat
            </h3>

            <div className="space-y-4 text-xs font-sans text-[#A1A1AA]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block mb-0.5 font-condensed uppercase tracking-wider text-xs">Physical Secretariat:</strong>
                  <span>{BRANDING.contact.desk}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block mb-0.5 font-condensed uppercase tracking-wider text-xs">Control Desk Line:</strong>
                  {BRANDING.contact.phone ? (
                    <a href={`tel:${BRANDING.contact.phone}`} className="hover:text-primary transition-colors text-white font-mono">
                      {BRANDING.contact.phone}
                    </a>
                  ) : (
                    <span className="text-[#A1A1AA]">Official contact number — To Be Announced</span>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block mb-0.5 font-condensed uppercase tracking-wider text-xs">Championship Desk:</strong>
                  {BRANDING.contact.email ? (
                    <a href={`mailto:${BRANDING.contact.email}`} className="hover:text-primary transition-colors text-white">
                      {BRANDING.contact.email}
                    </a>
                  ) : (
                    <span className="text-[#A1A1AA]">Official desk email — To Be Announced</span>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Shield className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block mb-0.5 font-condensed uppercase tracking-wider text-xs">Chief Referee & Officials:</strong>
                  {BRANDING.contact.officialsEmail ? (
                    <a href={`mailto:${BRANDING.contact.officialsEmail}`} className="hover:text-primary transition-colors text-white">
                      {BRANDING.contact.officialsEmail}
                    </a>
                  ) : (
                    <span className="text-[#A1A1AA]">Pending official secretariat release</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 bg-[#141414] border border-[#292929] border-l-2 border-l-primary space-y-3 text-xs text-[#A1A1AA] font-sans">
            <h4 className="font-condensed font-bold text-white text-base uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Operating Hours During Championship
            </h4>
            <p className="leading-relaxed">
              Secretariat desks operate from <strong className="text-white font-mono">07:00 AM to 09:00 PM</strong> daily across all venue pavilions.
            </p>
            <p className="leading-relaxed">
              Athlete reporting closes strictly <strong className="text-primary font-mono">30 minutes</strong> prior to scheduled draw matches.
            </p>
          </div>
        </div>

        {/* Right Column: Enquiry Form (7 cols) */}
        <div className="lg:col-span-7">
          <div className="p-8 bg-[#141414] border border-[#292929] space-y-6">
            <div>
              <h3 className="text-2xl font-condensed font-black text-white uppercase tracking-tight">
                Send an Enquiry or <span className="text-primary italic">Schedule Query</span>
              </h3>
              <p className="text-xs text-[#A1A1AA] mt-1 font-sans">
                Have a question regarding club rosters, technical rulebooks, or spectator passes?
              </p>
            </div>

            {submitted ? (
              <div className="p-6 bg-[#0A0A0A] border border-amber-500/40 text-center space-y-2 animate-fadeIn">
                <CheckCircle2 className="w-10 h-10 text-amber-400 mx-auto" />
                <h4 className="text-base font-condensed font-bold uppercase text-white tracking-wide">
                  Preview Submission Recorded Locally (Pre-Launch Portal)
                </h4>
                <p className="text-xs text-[#A1A1AA] font-sans">
                  No backend mail relay is active during pre-launch preview. Official enquiries will route directly to the Championship Secretariat once organizer contact endpoints are published.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#E2E2E2] font-condensed font-bold uppercase tracking-wider mb-1.5">
                      Your Full Name:
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Ramesh Patel"
                      className="w-full bg-[#0A0A0A] border border-[#292929] px-3.5 py-2.5 text-white placeholder-[#71717A] focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[#E2E2E2] font-condensed font-bold uppercase tracking-wider mb-1.5">
                      Email Address:
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. ramesh@example.com"
                      className="w-full bg-[#0A0A0A] border border-[#292929] px-3.5 py-2.5 text-white placeholder-[#71717A] focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#E2E2E2] font-condensed font-bold uppercase tracking-wider mb-1.5">
                      Contact Phone:
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full bg-[#0A0A0A] border border-[#292929] px-3.5 py-2.5 text-white placeholder-[#71717A] focus:outline-none focus:border-primary transition-colors font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[#E2E2E2] font-condensed font-bold uppercase tracking-wider mb-1.5">
                      Subject:
                    </label>
                    <select
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="w-full bg-[#0A0A0A] border border-[#292929] px-3.5 py-2.5 text-white focus:outline-none focus:border-primary transition-colors"
                    >
                      <option>General Tournament Enquiry</option>
                      <option>Registration / Eligibility Query</option>
                      <option>Fixtures / Schedule Clarification</option>
                      <option>Press / Media Accreditation</option>
                      <option>Volunteer Application</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[#E2E2E2] font-condensed font-bold uppercase tracking-wider mb-1.5">
                    Your Message:
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Provide details about your query..."
                    className="w-full bg-[#0A0A0A] border border-[#292929] p-3 text-white placeholder-[#71717A] focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-primary hover:bg-primary-hover text-white font-condensed font-black uppercase tracking-wider transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Transmit Enquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Championship Venues Directory */}
      <div className="space-y-6 pt-6 border-t border-[#292929]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-3">
            <span className="w-1.5 h-1.5 bg-primary" />
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-condensed font-black tracking-widest text-[#E2E2E2] uppercase">
              COMPETITION INFRASTRUCTURE
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-white font-condensed uppercase tracking-tight">
            Championship Venues Directory
          </h2>
          <p className="text-xs md:text-sm text-[#A1A1AA] mt-1 font-sans">
            All 7 official competition hubs across Navi Mumbai equipped with certified medical support and spectator galleries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {DEMO_VENUES.map((venue) => (
            <div
              key={venue.id}
              className="p-5 bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-condensed font-black text-primary uppercase tracking-wider bg-primary/10 px-2 py-0.5 border border-primary/30">
                  {venue.locality}
                </span>
                <span className="text-[10px] text-[#A1A1AA] font-mono">
                  {venue.courtPitchCount} Courts/Pitches
                </span>
              </div>

              <h3 className="text-base font-condensed font-bold text-white uppercase tracking-wide leading-snug">
                {venue.name}
              </h3>
              <p className="text-xs text-[#A1A1AA] flex items-start gap-1.5 font-sans">
                <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                <span>{venue.address}</span>
              </p>

              <div className="pt-2 border-t border-[#222222] flex flex-wrap gap-1.5">
                {venue.facilities.map((fac, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 bg-[#0A0A0A] text-[#A1A1AA] text-[10px] border border-[#292929] font-sans"
                  >
                    {fac}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
