import React from 'react';
import { X, ExternalLink, Calendar, CheckCircle2, ShieldAlert } from 'lucide-react';
import { CHAMPIONSHIP_CONFIG } from '../../config/championship';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0A0A0A] border border-[#292929] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#292929] px-6 py-4 bg-[#141414]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-[#FB0102]/15 text-primary border border-[#FB0102]/30">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-condensed font-black uppercase tracking-wider text-white">
                Championship Registration Desk
              </h3>
              <p className="text-xs text-text-secondary font-mono">
                {CHAMPIONSHIP_CONFIG.registrationUrl ? 'Official External Registration Portal' : 'Registration Desk — Pre-Launch Status'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-text-muted hover:text-white p-1 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-xl bg-[#141414] border border-[#292929] text-xs text-text-secondary space-y-2 font-condensed uppercase tracking-wider">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Target Event:</span>
              <span className="text-primary font-black">14 Championship Sports</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Tournament Window:</span>
              <span className="text-secondary font-mono">{CHAMPIONSHIP_CONFIG.dates.displayString}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Managed By:</span>
              <span className="text-secondary">SPORTXTREME EVENTS</span>
            </div>
          </div>

          <div className="space-y-2 text-xs text-text-secondary">
            <h4 className="font-condensed font-black text-white uppercase tracking-widest text-xs">
              Registration Guidelines:
            </h4>
            <ul className="space-y-1.5 text-text-secondary">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Participants must be registered members of an affiliated club or sports guild.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Age category proof (Birth Certificate or Aadhaar) mandatory for U-14 & U-17 events.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Entry fee payment receipt must be uploaded on the dedicated registration portal.</span>
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-[#141414] border border-[#292929] text-xs text-text-secondary flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white block mb-0.5">External Registration URL:</span>
              {CHAMPIONSHIP_CONFIG.registrationUrl ? (
                <code className="text-[11px] text-primary font-mono break-all">
                  {CHAMPIONSHIP_CONFIG.registrationUrl}
                </code>
              ) : (
                <span className="text-[11px] text-[#A1A1AA]">
                  To Be Announced — Official registration link will be published once confirmed by organizers.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[#292929] px-6 py-4 bg-[#141414] flex items-center justify-between">
          <button
            onClick={onClose}
            className="text-xs font-condensed font-bold uppercase tracking-wider text-text-secondary hover:text-white transition-colors"
          >
            Close
          </button>

          {CHAMPIONSHIP_CONFIG.registrationUrl ? (
            <a
              href={CHAMPIONSHIP_CONFIG.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-condensed font-black uppercase tracking-widest text-white bg-primary hover:bg-primary-hover px-5 py-2.5 rounded transition-colors shadow-red-subtle clip-angular"
            >
              <span>Proceed to Registration Portal</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-2 text-xs font-condensed font-black uppercase tracking-widest text-[#A1A1AA] bg-[#1D1D1D] border border-[#333333] px-5 py-2.5 rounded cursor-not-allowed"
            >
              <span>Registration Link TBA</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
