import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ArrowLeft, Radio } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 text-center animate-fadeIn">
      <div className="max-w-md space-y-6">
        <div className="w-20 h-20 bg-[#141414] border border-[#292929] flex items-center justify-center mx-auto text-primary shadow-2xl">
          <Trophy className="w-10 h-10" />
        </div>

        <div className="inline-block">
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 border border-primary/30">
            Error 404 • Page Off Court
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-black text-white font-condensed uppercase tracking-tight">
          Match or Document <span className="text-primary italic">Not Found</span>
        </h1>

        <p className="text-xs md:text-sm text-[#A1A1AA] leading-relaxed font-sans">
          The requested championship route, draw record, or athlete profile does not exist or may have been rescheduled.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] hover:bg-[#1C1C1C] text-white text-xs font-condensed font-bold uppercase tracking-wider border border-[#292929] hover:border-primary transition-all"
          >
            <ArrowLeft className="w-4 h-4 text-primary" />
            <span>Return to Homepage</span>
          </Link>

          <Link
            to="/live-scores"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-condensed font-black uppercase tracking-wider transition-all"
          >
            <Radio className="w-4 h-4 animate-pulse" />
            <span>Live Score Centre</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
