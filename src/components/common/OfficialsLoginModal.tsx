import React from 'react';
import { X, Lock, ShieldCheck, KeyRound, Cpu, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface OfficialsLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OfficialsLoginModal: React.FC<OfficialsLoginModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0A0A0A] border border-[#292929] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#292929] px-6 py-4 bg-[#141414]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-[#FB0102]/15 text-primary border border-[#FB0102]/30">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-condensed font-black uppercase tracking-wider text-white">
                Officials & Match Control Portal
              </h3>
              <p className="text-xs text-text-secondary font-mono">
                Phase 3 Architecture & Security Specification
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

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-red-600/10 border border-red-500/30 text-xs text-text-secondary flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-condensed font-black uppercase tracking-wider text-white block mb-0.5">
                AUTHENTICATED TECHNICAL DESK ACCESS
              </span>
              Select your access portal below. Referees can score assigned court fixtures directly, and tournament administrators can manage championship settings, venues, and schedules.
            </div>
          </div>

          <div className="space-y-3">
            <Link
              to="/officials"
              onClick={onClose}
              className="group block p-3.5 rounded-xl bg-[#141414] hover:bg-[#1A1A1A] border border-[#292929] hover:border-red-500/50 transition-all"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-condensed font-bold uppercase tracking-wider text-white flex items-center gap-2 group-hover:text-red-400">
                  <KeyRound className="w-4 h-4 text-red-500" />
                  Assigned Referee Portal
                </span>
                <span className="text-[10px] font-mono font-bold text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-800/40">
                  COURT CONTROL
                </span>
              </div>
              <p className="text-xs text-text-secondary">
                View allotted court fixtures, access official rulebooks, declare walkovers, and launch touch scoring.
              </p>
            </Link>

            <Link
              to="/admin"
              onClick={onClose}
              className="group block p-3.5 rounded-xl bg-[#141414] hover:bg-[#1A1A1A] border border-[#292929] hover:border-red-500/50 transition-all"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-condensed font-bold uppercase tracking-wider text-white flex items-center gap-2 group-hover:text-red-400">
                  <Cpu className="w-4 h-4 text-white" />
                  Championship Master Admin
                </span>
                <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
                  SUPER ADMIN
                </span>
              </div>
              <p className="text-xs text-text-secondary">
                Master control suite: Match creation wizard, 14 sports, 113 categories, 4 clubs, audit log & tournament configuration.
              </p>
            </Link>
          </div>

          <div className="p-3.5 rounded-xl bg-[#141414] border border-[#292929] text-xs text-text-secondary flex items-center justify-between">
            <div>
              <span className="font-semibold text-white block mb-0.5">
                Direct Touch Scoring Console:
              </span>
              <span>Instantly score live matches point-by-point.</span>
            </div>
            <Link
              to="/officials/scoring"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase font-mono tracking-wider transition-colors"
            >
              Launch Console
            </Link>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-[#292929] px-6 py-4 bg-[#141414] flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="text-xs font-sans font-medium text-[#A1A1AA] hover:text-white transition-colors"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            <Link
              to="/demo-control"
              onClick={onClose}
              className="px-3 py-2 rounded text-xs font-mono text-[#A1A1AA] hover:text-white bg-[#1C1C1C] border border-[#292929] transition-colors"
            >
              Demo Controller
            </Link>
            <Link
              to="/officials/scoring"
              onClick={onClose}
              className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-white bg-primary hover:bg-[#E00000] px-4 py-2 rounded-lg transition-colors shadow-lg"
            >
              <span>Launch Scoring Console</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
