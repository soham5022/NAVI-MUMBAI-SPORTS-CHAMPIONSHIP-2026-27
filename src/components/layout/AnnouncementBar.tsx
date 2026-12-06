import React, { useState, useEffect } from 'react';
import { DEMO_ANNOUNCEMENTS } from '../../data/announcements';
import { ChevronRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AnnouncementBar: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (DEMO_ANNOUNCEMENTS.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % DEMO_ANNOUNCEMENTS.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  if (!isVisible || DEMO_ANNOUNCEMENTS.length === 0) return null;

  const current = DEMO_ANNOUNCEMENTS[currentIndex];

  return (
    <aside
      aria-label="Championship Announcements"
      className="relative z-40 bg-[#101010] border-b border-[#292929] text-xs py-2 px-4 text-[#A1A1AA] transition-all"
    >
      <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 flex items-center justify-between gap-4">
        {/* Left Tag */}
        <div className="flex items-center gap-3 overflow-hidden flex-1">
          <span className="flex-shrink-0 inline-flex items-center gap-1.5 bg-primary/10 text-primary font-bold px-2 py-0.5 text-[11px] uppercase tracking-wide border border-primary/30">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
            {current.badge || 'BULLETIN'}
          </span>

          <p className="truncate text-xs text-[#A1A1AA] flex items-center gap-2">
            <span className="text-white font-medium">{current.title}</span>
            <span className="hidden md:inline text-[#71717A]">— {current.content}</span>
          </p>
        </div>

        {/* Action button & Close */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link
            to="/fixtures"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-primary transition-colors"
          >
            <span>View Schedule</span>
            <ChevronRight className="w-3.5 h-3.5 text-primary" />
          </Link>

          <button
            onClick={() => setIsVisible(false)}
            aria-label="Dismiss banner"
            className="text-[#71717A] hover:text-white p-0.5 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
