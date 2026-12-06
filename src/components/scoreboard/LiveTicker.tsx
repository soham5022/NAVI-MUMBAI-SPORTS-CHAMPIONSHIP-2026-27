import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { LiveBadge } from './LiveBadge';
import { Play, Pause, ChevronRight } from 'lucide-react';

export const LiveTicker: React.FC = () => {
  const { matches } = useChampionshipStore();
  const liveMatches = matches.filter((m) => m.status === 'live');
  const [isPaused, setIsPaused] = useState(false);

  if (liveMatches.length === 0) return null;

  // Duplicate for seamless infinite loop scroll
  const displayItems = [...liveMatches, ...liveMatches];

  return (
    <aside
      aria-label="Live Championship Scores Ticker"
      className="relative z-30 bg-[#0A0A0A] border-y border-[#292929] overflow-hidden"
    >
      <div className="flex items-center">
        {/* Left Ticker Lead Tag */}
        <div className="flex-shrink-0 z-10 bg-[#FB0102] text-white px-4 py-2.5 flex items-center gap-2 font-condensed font-black text-xs uppercase tracking-widest shadow-lg">
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>LIVE MATCH CENTRE</span>
          <span className="bg-black/30 px-1.5 py-0.2 rounded text-[10px] font-mono">
            {liveMatches.length}
          </span>
        </div>

        {/* Ticker Track */}
        <div
          className="ticker-container flex-1 overflow-hidden relative py-2"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            className={`ticker-track flex items-center gap-6 whitespace-nowrap will-change-transform ${
              isPaused ? 'animate-none' : 'animate-ticker'
            }`}
            style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
          >
            {displayItems.map((match, idx) => {
              const p1Score =
                match.score.type === 'racquet'
                  ? match.score.currentGame?.p1 ?? 0
                  : match.score.type === 'goal'
                  ? match.score.p1Score ?? 0
                  : match.score.cricket
                  ? `${match.score.cricket.p1.runs}/${match.score.cricket.p1.wickets}`
                  : match.score.p1Score ?? 0;

              const p2Score =
                match.score.type === 'racquet'
                  ? match.score.currentGame?.p2 ?? 0
                  : match.score.type === 'goal'
                  ? match.score.p2Score ?? 0
                  : match.score.cricket && match.score.cricket.p2
                  ? `${match.score.cricket.p2.runs}/${match.score.cricket.p2.wickets}`
                  : match.score.p2Score ?? 0;

              return (
                <Link
                  key={`${match.id}-${idx}`}
                  to={`/matches/${match.id}`}
                  className="inline-flex items-center gap-3 px-3 py-1 rounded bg-[#141414] hover:bg-[#1C1C1C] border border-[#292929] hover:border-primary transition-all group flex-shrink-0"
                >
                  <span className="text-[10px] font-condensed font-black uppercase tracking-wider text-primary">
                    {match.sportId}
                  </span>

                  <span className="text-xs font-condensed font-bold uppercase text-white group-hover:text-primary transition-colors">
                    {match.participant1.shortName || match.participant1.name}
                  </span>

                  <span className="font-score font-bold text-xs bg-black px-1.5 py-0.5 rounded text-white border border-[#292929]">
                    {p1Score} - {p2Score}
                  </span>

                  <span className="text-xs font-condensed font-bold uppercase text-white group-hover:text-primary transition-colors">
                    {match.participant2.shortName || match.participant2.name}
                  </span>

                  {match.score.period && (
                    <span className="text-[10px] font-mono text-text-secondary">
                      ({match.score.period})
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right Pause/Play Control & Link */}
        <div className="flex-shrink-0 z-10 bg-[#0A0A0A] border-l border-[#292929] px-3 py-2 flex items-center gap-2">
          <button
            onClick={() => setIsPaused(!isPaused)}
            className="p-1 rounded text-text-secondary hover:text-white hover:bg-[#1C1C1C] transition-colors"
            title={isPaused ? 'Resume scrolling' : 'Pause scrolling'}
            aria-label={isPaused ? 'Resume live ticker' : 'Pause live ticker'}
          >
            {isPaused ? <Play className="w-3.5 h-3.5 text-primary" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <Link
            to="/live-scores"
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-condensed font-bold uppercase tracking-wider text-text-secondary hover:text-white transition-colors"
          >
            <span>All Matches</span>
            <ChevronRight className="w-3.5 h-3.5 text-primary" />
          </Link>
        </div>
      </div>
    </aside>
  );
};

