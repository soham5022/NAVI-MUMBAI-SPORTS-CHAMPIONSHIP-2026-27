// ============================================================================
// SPORTXTREME EVENTS — Master Admin: FEATURED MATCH MANAGEMENT
// Priority 1 (Primary), Priority 2 & 3 (Secondary), Configurable Slot Limit
// ============================================================================

import React, { useMemo, useState } from 'react';
import {
  Star,
  ArrowUp,
  ArrowDown,
  Crown,
  X,
  Search,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { FeaturedService } from '../../../services/featured.service';
import { DEMO_SPORTS } from '../../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../../data/events';
import { DEMO_CLUBS } from '../../../data/clubs';

interface AdminFeaturedPanelProps {
  onNotify: (msg: string) => void;
}

export const AdminFeaturedPanel: React.FC<AdminFeaturedPanelProps> = ({ onNotify }) => {
  const matches = useChampionshipStore((s) => s.matches);
  const settings = useChampionshipStore((s) => s.championshipSettings);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const maxLimit = settings.maxFeaturedMatches || 3;

  const liveMatches = useMemo(
    () => matches.filter((m) => m.status === 'live'),
    [matches]
  );

  const featuredMatches = useMemo(
    () =>
      liveMatches
        .filter((m) => m.featuredRank != null || m.isFeatured)
        .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99))
        .slice(0, maxLimit),
    [liveMatches, maxLimit]
  );

  const featuredIds = new Set(featuredMatches.map((m) => m.id));

  const searchableLiveMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveMatches.filter((m) => {
      if (!q) return true;
      const sportName = (DEMO_SPORTS.find((s) => s.id === m.sportId)?.name || m.sportId).toLowerCase();
      const catName = (
        DEMO_EVENT_CATEGORIES.find((c) => c.id === m.categoryId)?.name || m.categoryId
      ).toLowerCase();
      return (
        m.matchNumber.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        sportName.includes(q) ||
        catName.includes(q) ||
        m.round.toLowerCase().includes(q) ||
        m.participant1.name.toLowerCase().includes(q) ||
        m.participant2.name.toLowerCase().includes(q)
      );
    });
  }, [liveMatches, searchQuery]);

  const runFeaturedAction = async (fn: () => Promise<any>) => {
    setErrorMsg(null);
    try {
      const res = await fn();
      if (res && res.ok === false && res.message) {
        setErrorMsg(res.message);
        return;
      }
      if (res && res.message) {
        onNotify(res.message);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to update featured match showcase.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF0000] font-bold">
            PUBLIC HOMEPAGE BROADCAST PRIORITY
          </span>
          <h2 className="text-xl font-condensed font-black uppercase text-white mt-0.5">
            FEATURED MATCH MANAGEMENT
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Select and order which active live matches headline the public Championship Hub (`/championship`) without altering scoring permissions or progression.
          </p>
        </div>

        {/* Configurable Max Featured Limit */}
        <div className="flex items-center gap-2 bg-[#0F0F0F] border border-[#292929] px-3 py-2 text-xs">
          <span className="font-mono text-[#A1A1AA]">Max Active Featured:</span>
          <select
            aria-label="Maximum featured matches"
            value={maxLimit}
            onChange={(e) => {
              const val = Number(e.target.value);
              void runFeaturedAction(async () => {
                await FeaturedService.setMaxFeaturedMatches(val);
                return { ok: true, message: `Max featured slots set to ${val}.` };
              });
            }}
            className="bg-[#080808] border border-[#333333] px-2 py-1 font-bold text-white"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-amber-950/70 border border-amber-600 text-amber-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Priority 1..N Active Featured Queue */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#222222] pb-3">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <Crown className="w-4 h-4 text-[#FF0000]" />
            <span>
              Active Featured Order ({featuredMatches.length} / {maxLimit} Slots Used)
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#71717A]">
            Priority 1 displays as largest scoreboard
          </span>
        </div>

        {featuredMatches.length === 0 ? (
          <div className="p-6 bg-[#080808] border border-[#222222] text-center text-xs text-[#A1A1AA]">
            No featured live matches selected. Spectators currently see only the standard Live Matches list. Use <strong>Feature Match</strong> or <strong>Set as Primary</strong> below to promote any ongoing match.
          </div>
        ) : (
          <div className="space-y-3">
            {featuredMatches.map((match, idx) => {
              const priority = idx + 1;
              const sportName =
                DEMO_SPORTS.find((s) => s.id === match.sportId)?.name || match.sportId;
              const catName =
                DEMO_EVENT_CATEGORIES.find((c) => c.id === match.categoryId)?.name ||
                match.categoryId;
              const p1Club =
                DEMO_CLUBS.find((c) => c.id === match.participant1.clubId)?.shortName ||
                match.participant1.clubId;
              const p2Club =
                DEMO_CLUBS.find((c) => c.id === match.participant2.clubId)?.shortName ||
                match.participant2.clubId;

              return (
                <div
                  key={match.id}
                  className={`p-4 border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    priority === 1
                      ? 'bg-[#150A0A] border-[#FF0000]/60'
                      : 'bg-[#080808] border-[#262626]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span
                        className={`px-2 py-0.5 font-black uppercase ${
                          priority === 1
                            ? 'bg-[#FF0000] text-white'
                            : 'bg-[#1D1D1D] text-[#E2E2E2] border border-[#333333]'
                        }`}
                      >
                        {priority === 1
                          ? 'Priority 1 • Primary Featured'
                          : `Priority ${priority} • Secondary`}
                      </span>
                      <span className="text-white font-bold">{match.matchNumber}</span>
                      <span className="text-[#FF0000] uppercase">{sportName}</span>
                      <span className="text-[#A1A1AA]">• {catName}</span>
                      <span className="text-[#71717A]">• {match.round}</span>
                    </div>

                    <div className="text-base font-black text-white">
                      {match.participant1.name} ({p1Club}) vs {match.participant2.name} ({p2Club})
                    </div>

                    <div className="text-xs font-mono text-[#E2E2E2]">
                      {match.score?.summaryText || 'LIVE'}
                    </div>
                  </div>

                  {/* Direct Priority Reorder & Remove Actions */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        void runFeaturedAction(async () => {
                          await FeaturedService.moveFeaturedMatch(match.id, 'up');
                          return { ok: true, message: `Moved ${match.matchNumber} up.` };
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-white disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      Move Up
                    </button>

                    <button
                      type="button"
                      disabled={idx === featuredMatches.length - 1}
                      onClick={() =>
                        void runFeaturedAction(async () => {
                          await FeaturedService.moveFeaturedMatch(match.id, 'down');
                          return { ok: true, message: `Moved ${match.matchNumber} down.` };
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-white disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      Move Down
                    </button>

                    {priority > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          void runFeaturedAction(() =>
                            FeaturedService.setPrimaryFeaturedMatch(match.id)
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FF0000] hover:bg-red-700 text-white font-bold uppercase"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Set as Primary
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        void runFeaturedAction(async () => {
                          await FeaturedService.removeFeaturedMatch(match.id);
                          return {
                            ok: true,
                            message: `Removed ${match.matchNumber} from Featured Live Matches.`,
                          };
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-950/60 hover:bg-red-900 border border-red-800 text-red-200 font-bold"
                    >
                      <X className="w-3.5 h-3.5" />
                      Remove from Featured
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Searchable Live Matches Table */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-black uppercase text-white">
            All Active Live Matches ({liveMatches.length})
          </h3>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search live matches by sport, ID, player..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#080808] border border-[#303030] text-xs text-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#242424] text-[#71717A] font-mono uppercase bg-[#0B0B0B]">
                <th className="py-2.5 px-3">Match ID</th>
                <th className="py-2.5 px-3">Sport &amp; Category</th>
                <th className="py-2.5 px-3">Round</th>
                <th className="py-2.5 px-3">Participants</th>
                <th className="py-2.5 px-3">Current Score</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Featured Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D1D1D]">
              {searchableLiveMatches.map((match) => {
                const isFeaturedNow = featuredIds.has(match.id);
                const sportName =
                  DEMO_SPORTS.find((s) => s.id === match.sportId)?.name || match.sportId;
                const catName =
                  DEMO_EVENT_CATEGORIES.find((c) => c.id === match.categoryId)?.name ||
                  match.categoryId;

                return (
                  <tr key={match.id} className="hover:bg-[#151515]">
                    <td className="py-3 px-3 font-mono font-bold text-white whitespace-nowrap">
                      {match.matchNumber}
                      <span className="block text-[10px] text-[#71717A]">{match.id}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[#FF0000] font-bold uppercase block">{sportName}</span>
                      <span className="text-[#A1A1AA]">{catName}</span>
                    </td>
                    <td className="py-3 px-3 text-[#E2E2E2] whitespace-nowrap">{match.round}</td>
                    <td className="py-3 px-3 font-bold text-white">
                      {match.participant1.name} vs {match.participant2.name}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#E2E2E2]">
                      {match.score?.summaryText || 'Live'}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 bg-[#FF0000] text-white text-[10px] font-mono font-bold uppercase">
                        {match.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap space-x-1.5">
                      {isFeaturedNow ? (
                        <>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-950/60 border border-amber-500 text-amber-300 font-mono text-[11px]">
                            <CheckCircle2 className="w-3 h-3" />
                            Priority {match.featuredRank}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void runFeaturedAction(async () => {
                                await FeaturedService.removeFeaturedMatch(match.id);
                                return { ok: true, message: `Removed ${match.matchNumber} from Featured.` };
                              })
                            }
                            className="px-2.5 py-1 bg-[#1B1B1B] border border-[#333333] text-[#E2E2E2]"
                          >
                            Remove
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void runFeaturedAction(() => FeaturedService.featureMatch(match.id))
                            }
                            className="px-3 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-white font-bold"
                          >
                            Feature Match
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void runFeaturedAction(() =>
                                FeaturedService.setPrimaryFeaturedMatch(match.id)
                              )
                            }
                            className="px-3 py-1 bg-[#FF0000] hover:bg-red-700 text-white font-bold uppercase"
                          >
                            Set as Primary
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
