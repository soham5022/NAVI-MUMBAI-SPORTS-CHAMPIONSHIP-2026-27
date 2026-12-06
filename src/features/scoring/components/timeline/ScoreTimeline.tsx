// ============================================================================
// SPORTXTREME EVENTS — Public Score Timeline Component
// ============================================================================

import React from 'react';
import { Clock } from 'lucide-react';

export interface PublicTimelineItem {
  id: string;
  timestamp: string;
  eventType: string;
  description: string;
  participantName?: string;
  isUndo?: boolean;
}

interface ScoreTimelineProps {
  items: PublicTimelineItem[];
}

export const ScoreTimeline: React.FC<ScoreTimelineProps> = ({ items }) => {
  if (!items || items.length === 0) {
    return (
      <div className="p-6 text-center text-xs font-mono text-[#71717A] bg-[#101010] border border-[#292929] rounded-lg">
        No score events recorded yet for this match.
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4 font-sans">
      <div className="flex items-center justify-between pb-3 border-b border-[#292929]">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          <h4 className="font-bold text-white text-sm uppercase tracking-wider font-mono">
            Match Timeline
          </h4>
        </div>
        <span className="text-[11px] font-mono text-[#71717A]">
          {items.length} Action{items.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-[#292929]">
        {items.map((item, idx) => (
          <div key={item.id || idx} className="relative flex items-start gap-4 pl-8 group">
            {/* Timeline bullet */}
            <span
              className={`absolute left-2.5 top-1.5 -translate-x-1/2 w-2.5 h-2.5 rounded-full border-2 ${
                item.isUndo
                  ? 'bg-amber-400 border-amber-500'
                  : 'bg-primary border-black group-hover:scale-125 transition-transform'
              }`}
            />

            <div className="flex-1 bg-[#141414] border border-[#292929] rounded-lg p-3 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#A1A1AA]">{item.timestamp}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider ${
                    item.isUndo
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-white/10 text-white'
                  }`}
                >
                  {item.eventType.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-white leading-relaxed">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
