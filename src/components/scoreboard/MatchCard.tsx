import React from 'react';
import { Link } from 'react-router-dom';
import { Match } from '../../types';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { LiveBadge } from './LiveBadge';
import { SportScoreDisplay } from './SportScoreDisplay';
import { MapPin, Clock, ArrowRight, Award } from 'lucide-react';

interface MatchCardProps {
  match: Match;
  className?: string;
}

export const MatchCard: React.FC<MatchCardProps> = ({ match, className = '' }) => {
  const sport = DEMO_SPORTS.find((s) => s.id === match.sportId);
  const venue = DEMO_VENUES.find((v) => v.id === match.venueId);
  const category = DEMO_EVENT_CATEGORIES.find((c) => c.id === match.categoryId);

  const club1 = DEMO_CLUBS.find((c) => c.id === match.participant1.clubId);
  const club2 = DEMO_CLUBS.find((c) => c.id === match.participant2.clubId);

  const isLive = match.status === 'live';
  const isCompleted =
    match.status === 'completed' || match.status === 'walkover' || match.status === 'withdrawal';

  const p1IsWinner = isCompleted && match.winnerId === match.participant1.id;
  const p2IsWinner = isCompleted && match.winnerId === match.participant2.id;

  return (
    <div
      className={`group relative flex flex-col justify-between bg-[#141414] border transition-all duration-200 ${
        isLive
          ? 'border-primary/60 shadow-[0_0_20px_-3px_rgba(255,0,0,0.2)]'
          : 'border-[#292929] hover:border-[#3D3D3D]'
      } ${className}`}
    >
      {/* Top accent bar for live matches */}
      {isLive && (
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-primary" />
      )}

      {/* Card Header: Sport, Category, Round & Status */}
      <div className="flex items-center justify-between border-b border-[#242424] px-4 py-2.5 bg-[#0D0D0D] gap-2">
        <div className="flex items-center gap-1.5 overflow-hidden min-w-0">
          <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-bold uppercase bg-[#1C1C1C] text-[#E2E2E2] border border-[#292929] flex-shrink-0">
            {sport?.name || match.sportId}
          </span>
          <span className="text-xs text-[#A1A1AA] truncate font-sans">
            {category?.name ? `${category.name} • ` : ''}
            <span className="text-[#E2E2E2] font-mono text-[11px]">{match.round}</span>
          </span>
        </div>

        <div>
          {isLive ? (
            <LiveBadge size="sm" />
          ) : isCompleted ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success bg-success/10 px-2 py-0.5 border border-success/30">
              <Award className="w-3 h-3" /> FINAL
            </span>
          ) : (
            <span className="text-xs font-mono text-[#A1A1AA] flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#71717A]" />
              {new Date(match.scheduledTime).toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          )}
        </div>
      </div>

      {/* Main Scoreboard Area */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-12 gap-2 items-center">
          {/* Participant 1 */}
          <div className="col-span-4 flex flex-col items-center text-center">
            <div className="relative mb-2">
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 overflow-hidden border-2 p-0.5 transition-transform group-hover:scale-105 ${
                  p1IsWinner
                    ? 'border-success'
                    : 'border-[#292929] bg-[#0A0A0A]'
                }`}
              >
                {match.participant1.avatar ? (
                  <img
                    src={match.participant1.avatar}
                    alt={match.participant1.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs">
                    {match.participant1.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            </div>

            <div className="w-full">
              <div className="flex items-center justify-center gap-1">
                <span
                  className={`font-sans font-bold text-xs sm:text-sm truncate block max-w-full ${
                    p1IsWinner ? 'text-success' : 'text-white'
                  }`}
                  title={match.participant1.name}
                >
                  {match.participant1.name}
                </span>
                {p1IsWinner && <Award className="w-3.5 h-3.5 text-success flex-shrink-0" />}
              </div>
              <span className="text-[11px] text-[#A1A1AA] truncate block mt-0.5 font-sans" title={club1?.name}>
                {club1?.name || match.participant1.clubId}
              </span>
            </div>
          </div>

          {/* Central Score Display */}
          <div className="col-span-4 flex flex-col items-center justify-center px-1">
            <SportScoreDisplay match={match} />
          </div>

          {/* Participant 2 */}
          <div className="col-span-4 flex flex-col items-center text-center">
            <div className="relative mb-2">
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 overflow-hidden border-2 p-0.5 transition-transform group-hover:scale-105 ${
                  p2IsWinner
                    ? 'border-success'
                    : 'border-[#292929] bg-[#0A0A0A]'
                }`}
              >
                {match.participant2.avatar ? (
                  <img
                    src={match.participant2.avatar}
                    alt={match.participant2.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs">
                    {match.participant2.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            </div>

            <div className="w-full">
              <div className="flex items-center justify-center gap-1">
                <span
                  className={`font-sans font-bold text-xs sm:text-sm truncate block max-w-full ${
                    p2IsWinner ? 'text-success' : 'text-white'
                  }`}
                  title={match.participant2.name}
                >
                  {match.participant2.name}
                </span>
                {p2IsWinner && <Award className="w-3.5 h-3.5 text-success flex-shrink-0" />}
              </div>
              <span className="text-[11px] text-[#A1A1AA] truncate block mt-0.5 font-sans" title={club2?.name}>
                {club2?.name || match.participant2.clubId}
              </span>
            </div>
          </div>
        </div>

        {/* Summary text */}
        {match.score.summaryText && isLive && (
          <div className="mt-3 text-center text-xs text-[#A1A1AA] font-mono bg-[#0D0D0D] py-1 px-2.5 border border-[#242424]">
            {match.score.summaryText}
          </div>
        )}
      </div>

      {/* Card Footer: Venue & Action Button */}
      <div className="border-t border-[#242424] px-4 py-2.5 bg-[#0D0D0D] flex items-center justify-between text-xs text-[#A1A1AA]">
        <div className="flex items-center gap-1.5 truncate max-w-[65%]" title={venue?.name}>
          <MapPin className="w-3.5 h-3.5 text-[#71717A] flex-shrink-0" />
          <span className="truncate text-[11px] font-sans">{venue?.name || 'Navi Mumbai'}</span>
        </div>

        <Link
          to={`/matches/${match.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-primary transition-colors"
        >
          <span>View Match</span>
          <ArrowRight className="w-3.5 h-3.5 text-primary" />
        </Link>
      </div>
    </div>
  );
};
