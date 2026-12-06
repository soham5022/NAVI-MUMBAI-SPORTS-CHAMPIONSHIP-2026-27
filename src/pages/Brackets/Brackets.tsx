// ============================================================================
// SPORTXTREME EVENTS — Full Interactive Knockout Brackets (/brackets)
// Supports R64->R32->R16->QF->SF->Final->Champion, BYEs, Seeded/Random Draws,
// and Performance Qualification Trees for Swimming & CrossFit
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CHAMPIONSHIP_CONFIG } from '../../config/championship';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { getCategoryRoster } from '../../data/brackets';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DrawMode, generateKnockoutBracket } from '../../features/knockout/knockout-engine';
import { KnockoutBracketViewer } from '../../features/knockout/components/KnockoutBracketViewer';
import { UniversalScoreboard } from '../../features/scoring/components/scoreboard/UniversalScoreboard';
import {
  ArrowRight,
  GitBranch,
  Layers,
  Shuffle,
  Sliders,
  Trophy,
  Info,
} from 'lucide-react';

export const Brackets: React.FC = () => {
  const { matches, brackets, generateCategoryBracket, getCategoryRuleConfig } = useChampionshipStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [demoDrawCount, setDemoDrawCount] = useState<number>(8);
  const [demoDrawMode, setDemoDrawMode] = useState<DrawMode>('seeded');

  const paramSport = searchParams.get('sport') || DEMO_SPORTS[0]?.id || 'badminton';
  const activeSport = DEMO_SPORTS.find((s) => s.id === paramSport) || DEMO_SPORTS[0];

  const categoriesForSport = useMemo(
    () => DEMO_EVENT_CATEGORIES.filter((c) => activeSport.eventCategoryIds.includes(c.id)),
    [activeSport]
  );

  const paramCategory = searchParams.get('category');
  const activeCategory =
    categoriesForSport.find((c) => c.id === paramCategory) ||
    categoriesForSport[0] ||
    DEMO_EVENT_CATEGORIES[0];

  const selectSport = (sportId: string) => {
    const sportObj = DEMO_SPORTS.find((s) => s.id === sportId);
    const firstCat = sportObj?.eventCategoryIds[0] || '';
    setSearchParams({ sport: sportId, category: firstCat });
  };

  const selectCategory = (categoryId: string) => {
    setSearchParams({ sport: activeSport.id, category: categoryId });
  };

  const isPerformanceSport =
    activeSport.id === 'swimming' || activeSport.id === 'crossfit';

  const ruleConfig = getCategoryRuleConfig(activeSport.id, activeCategory.id);

  // Active bracket from store OR dynamically previewed category-isolated draw
  const activeBracket = useMemo(() => {
    if (brackets[activeCategory.id]) {
      return brackets[activeCategory.id];
    }
    const roster = getCategoryRoster(activeSport.id, activeCategory.id, 8);
    return generateKnockoutBracket({
      sportId: activeSport.id,
      categoryId: activeCategory.id,
      sportCode: activeSport.code,
      participants: roster,
      drawMode: 'seeded',
      isDemo: true,
    });
  }, [brackets, activeSport.id, activeSport.code, activeCategory.id]);

  const categoryMatches = useMemo(
    () => matches.filter((m) => m.sportId === activeSport.id && m.categoryId === activeCategory.id),
    [matches, activeSport.id, activeCategory.id]
  );

  const handleGenerateDraw = () => {
    generateCategoryBracket({
      sportId: activeSport.id,
      categoryId: activeCategory.id,
      participantCount: demoDrawCount,
      drawMode: demoDrawMode,
    });
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-[#0D0D0D] border border-[#292929] p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#FF0000]" />
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-widest">
              <span className="inline-flex items-center gap-1.5 text-[#FF0000] font-bold">
                <GitBranch className="w-3.5 h-3.5" />
                CATEGORY KNOCKOUT ENGINE
              </span>
              <span className="text-[#292929]">•</span>
              <span className="text-[#E2E2E2]">
                Managed by <strong className="text-white">SPORTXTREME EVENTS</strong>
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-condensed font-black uppercase tracking-tight text-white">
              Knockout Brackets
            </h1>

            <p className="text-sm text-[#A1A1AA] max-w-3xl">
              Independent category draws for {CHAMPIONSHIP_CONFIG.name} across all {DEMO_SPORTS.length} official sports and {DEMO_EVENT_CATEGORIES.length} event categories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={`/sports/${activeSport.id}/${activeCategory.id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#171717] hover:bg-[#222] border border-[#292929] text-xs font-condensed font-bold uppercase tracking-wider text-white transition-colors"
            >
              <span>Category Hub</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#FF0000]" />
            </Link>
            <Link
              to="/demo-control"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FF0000] hover:bg-[#DC0000] text-white text-xs font-condensed font-black uppercase tracking-wider transition-colors"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Demo Scoring Controller</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Sport Pill Tabs */}
      <div className="space-y-3">
        <div className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center gap-2">
          <Trophy className="w-3.5 h-3.5 text-[#FF0000]" />
          <span>Select Sport ({DEMO_SPORTS.length})</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_SPORTS.map((s) => (
            <button
              key={s.id}
              onClick={() => selectSport(s.id)}
              className={`px-3.5 py-2 text-xs font-condensed font-bold uppercase tracking-wider border transition-colors ${
                s.id === activeSport.id
                  ? 'bg-[#FF0000] border-[#FF0000] text-white'
                  : 'bg-[#171717] border-[#292929] text-[#A1A1AA] hover:text-white'
              }`}
            >
              {s.name} ({s.eventCategoryIds.length})
            </button>
          ))}
        </div>
      </div>

      {/* Category Selector & Configurable Demo Rule Snapshot */}
      <div className="bg-[#141414] border border-[#292929] p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
        <div className="lg:col-span-5 space-y-1.5">
          <label className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#E2E2E2]" />
            <span>
              Event Category ({categoriesForSport.length} in {activeSport.name})
            </span>
          </label>
          <select
            value={activeCategory.id}
            onChange={(e) => selectCategory(e.target.value)}
            className="w-full px-4 py-2.5 bg-[#080808] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#FF0000]"
          >
            {categoriesForSport.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({cat.gender} • {cat.ageGroup})
              </option>
            ))}
          </select>
        </div>

        {/* Interactive Demo Draw Regenerator (Testing Seeded / Random / BYE Counts) */}
        {!isPerformanceSport && (
          <div className="lg:col-span-7 flex flex-wrap items-end gap-3 bg-[#0D0D0D] border border-[#242424] p-3.5">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-[#A1A1AA] block">
                DEMO Entrants (BYEs auto-placed)
              </span>
              <select
                value={demoDrawCount}
                onChange={(e) => setDemoDrawCount(Number(e.target.value))}
                className="px-3 py-2 bg-[#171717] border border-[#292929] text-xs text-white"
              >
                <option value={4}>4 Entrants (SF → Final)</option>
                <option value={5}>5 Entrants (3 BYEs in QF)</option>
                <option value={6}>6 Entrants (2 BYEs in QF)</option>
                <option value={8}>8 Entrants (QF → SF → Final)</option>
                <option value={12}>12 Entrants (R16 w/ 4 BYEs)</option>
                <option value={16}>16 Entrants (R16 → Final)</option>
                <option value={24}>24 Entrants (R32 w/ 8 BYEs)</option>
              </select>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-[#A1A1AA] block">Draw Method</span>
              <select
                value={demoDrawMode}
                onChange={(e) => setDemoDrawMode(e.target.value as DrawMode)}
                className="px-3 py-2 bg-[#171717] border border-[#292929] text-xs text-white"
              >
                <option value="seeded">Seeded Draw</option>
                <option value="random">Random Draw</option>
                <option value="manual">Manual Slot Order</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleGenerateDraw}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#171717] hover:bg-[#FF0000] border border-[#FF0000]/60 text-white text-xs font-condensed font-bold uppercase tracking-wider transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Generate Category Draw (DEMO)</span>
            </button>
          </div>
        )}
      </div>

      {/* Category Demo Rule Configuration Notice */}
      <div className="px-4 py-3 bg-[#101010] border border-[#292929] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#A1A1AA]">
          <Info className="w-4 h-4 text-[#FF0000] flex-shrink-0" />
          <span>
            <strong className="text-[#E2E2E2]">{ruleConfig.configLabel}:</strong> {ruleConfig.notes}
          </span>
        </div>
        {!brackets[activeCategory.id] && !isPerformanceSport && (
          <span className="font-mono text-[11px] text-amber-400">
            Showing dynamic category preview • Click &ldquo;Generate Category Draw&rdquo; to lock matches into Demo Store
          </span>
        )}
      </div>

      {/* Performance Qualification View for Swimming & CrossFit OR Knockout Tree */}
      {isPerformanceSport ? (
        <div className="space-y-6">
          <div className="bg-[#0D0D0D] border border-[#292929] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242424] pb-4">
              <div>
                <span className="text-xs font-mono uppercase text-[#FF0000] font-bold">
                  MULTI-PARTICIPANT QUALIFICATION FORMAT
                </span>
                <h2 className="text-2xl font-condensed font-black uppercase text-white mt-0.5">
                  {activeCategory.name} — Heats &amp; Qualification Rankings
                </h2>
              </div>
              <span className="text-xs font-mono text-[#A1A1AA]">
                Managed by <strong className="text-white">SPORTXTREME EVENTS</strong>
              </span>
            </div>

            <p className="text-xs text-[#A1A1AA]">
              Performance events do not use 2-player head-to-head brackets. Competitors advance cleanly based on organizer-configured qualification rules ({ruleConfig.qualificationConfigured ? `Confirmed: Top ${ruleConfig.qualifyTopN} Advance` : 'Pending Qualification Confirmation — No Auto-Elimination'}).
            </p>

            {categoryMatches.length > 0 ? (
              <div className="space-y-6">
                {categoryMatches.map((m) => (
                  <div key={m.id} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-[#E2E2E2]">
                      <span>{m.matchNumber} • {m.round}</span>
                      <Link to={`/matches/${m.id}`} className="text-[#FF0000] hover:underline font-bold">
                        Inspect Live Event →
                      </Link>
                    </div>
                    {m.scoreState && (
                      <UniversalScoreboard
                        sportId={m.sportId}
                        scoringType={activeSport.scoringType}
                        scoreState={m.scoreState}
                        eventName={activeCategory.name}
                      />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 bg-[#141414] border border-[#292929] text-sm text-[#A1A1AA]">
                Registered roster prepared ({activeCategory.name}). Create or launch a heat from the{' '}
                <Link to="/demo-control" className="text-[#FF0000] underline">
                  Demo Scoring Controller
                </Link>{' '}
                to log lane times or WOD scores and confirm qualifiers.
              </div>
            )}
          </div>
        </div>
      ) : (
        <KnockoutBracketViewer bracket={activeBracket} />
      )}
    </div>
  );
};
