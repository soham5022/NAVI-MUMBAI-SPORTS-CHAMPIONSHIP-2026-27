// ============================================================================
// SPORTXTREME EVENTS — Master Admin: Sports & 113 Event Categories Panel
// ============================================================================

import React, { useState } from 'react';
import { Sliders, CheckCircle2, Ban, Search } from 'lucide-react';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../../data/events';
import { isLiveMode } from '../../../config/app-mode';
import { SupabaseDataService } from '../../../services/supabaseData.service';

interface AdminSportsPanelProps {
  onNotify: (msg: string) => void;
}

export const AdminSportsPanel: React.FC<AdminSportsPanelProps> = ({ onNotify }) => {
  const disabledSportIds = useChampionshipStore((s) => s.disabledSportIds);
  const disabledCategoryIds = useChampionshipStore((s) => s.disabledCategoryIds);
  const toggleSportEnabled = useChampionshipStore((s) => s.toggleSportEnabled);
  const toggleCategoryEnabled = useChampionshipStore((s) => s.toggleCategoryEnabled);
  const getCategoryRuleConfig = useChampionshipStore((s) => s.getCategoryRuleConfig);
  const updateCategoryRuleConfig = useChampionshipStore((s) => s.updateCategoryRuleConfig);

  const [selectedSport, setSelectedSport] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  const filteredCategories = DEMO_EVENT_CATEGORIES.filter((cat) => {
    const sportOk = selectedSport === 'all' || cat.sportId === selectedSport;
    const textOk = !searchQuery || cat.name.toLowerCase().includes(searchQuery.toLowerCase());
    return sportOk && textOk;
  });

  const editingCat = editingCatId
    ? DEMO_EVENT_CATEGORIES.find((c) => c.id === editingCatId)
    : null;
  const editingCfg = editingCat
    ? getCategoryRuleConfig(editingCat.sportId, editingCat.id)
    : null;

  const persistRuleChange = async (
    sportId: string,
    categoryId: string,
    updates: Record<string, unknown>,
    successMsg: string
  ) => {
    updateCategoryRuleConfig(sportId, categoryId, updates as any);
    if (isLiveMode()) {
      try {
        const merged = {
          ...getCategoryRuleConfig(sportId, categoryId),
          ...updates,
        };
        await SupabaseDataService.updateEventRulesLive(categoryId, merged as Record<string, unknown>);
        onNotify(`${successMsg} (Saved to PostgreSQL)`);
      } catch (err: any) {
        onNotify(err?.message || 'Failed to persist category scoring rules in PostgreSQL.');
      }
      return;
    }
    onNotify(successMsg);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-condensed font-black uppercase text-white">
          {DEMO_SPORTS.length} Sports &amp; {DEMO_EVENT_CATEGORIES.length} Official Categories Governance
        </h2>
        <p className="text-xs text-[#A1A1AA]">
          Enable or disable championship disciplines/categories and tune approved scoring rules independently per event category.
        </p>
      </div>

      {/* 14 Sports Activation Strip */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-4 space-y-3">
        <div className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
          Active Sports Status (14 Configured Disciplines)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {DEMO_SPORTS.map((sport) => {
            const isDisabled = disabledSportIds.includes(sport.id);
            const catCount = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sport.id).length;
            return (
              <div
                key={sport.id}
                className={`p-3 border flex items-center justify-between gap-2 ${
                  isDisabled
                    ? 'bg-[#120A0A] border-red-900/40 opacity-70'
                    : 'bg-[#080808] border-[#252525]'
                }`}
              >
                <div>
                  <div className="text-sm font-bold text-white">{sport.name}</div>
                  <div className="text-[11px] font-mono text-[#71717A]">
                    {catCount} Categories • {sport.scoringType}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (isLiveMode()) {
                      try {
                        await SupabaseDataService.toggleSportOrEventLive('sport', sport.id, isDisabled);
                        onNotify(`${sport.name} ${isDisabled ? 'enabled' : 'disabled'} in PostgreSQL.`);
                      } catch (err: any) {
                        onNotify(err?.message || 'Failed to update sport status.');
                      }
                      return;
                    }
                    toggleSportEnabled(sport.id);
                    onNotify(`${sport.name} ${isDisabled ? 'enabled' : 'disabled'}.`);
                  }}
                  className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase border flex items-center gap-1 ${
                    isDisabled
                      ? 'bg-red-950/60 border-red-700 text-red-300'
                      : 'bg-green-950/50 border-green-700 text-green-300'
                  }`}
                >
                  {isDisabled ? <Ban className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                  {isDisabled ? 'Disabled' : 'Enabled'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inline Scoring Rule Editor */}
      {editingCat && editingCfg && (
        <div className="bg-[#121212] border border-[#FF0000]/50 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#242424] pb-3">
            <div>
              <span className="text-[11px] font-mono uppercase text-[#FF0000]">
                APPROVED SCORING CONFIGURATION • {editingCat.sportId.toUpperCase()}
              </span>
              <h3 className="text-lg font-black text-white">{editingCat.name}</h3>
            </div>
            <button
              type="button"
              onClick={() => setEditingCatId(null)}
              className="px-3 py-1 bg-[#1D1D1D] text-xs font-bold text-[#E2E2E2]"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {typeof editingCfg.targetPoints === 'number' && (
              <div>
                <label className="block text-[#A1A1AA] font-mono mb-1">Points Per Set / Game</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={editingCfg.targetPoints}
                  onChange={(e) => {
                    void persistRuleChange(
                      editingCat.sportId,
                      editingCat.id,
                      { targetPoints: Number(e.target.value) || 21 },
                      `Updated points rule for ${editingCat.name}.`
                    );
                  }}
                  className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
                />
              </div>
            )}

            {typeof editingCfg.bestOfSets === 'number' && (
              <div>
                <label className="block text-[#A1A1AA] font-mono mb-1">Best Of Sets / Games</label>
                <select
                  value={editingCfg.bestOfSets}
                  onChange={(e) => {
                    void persistRuleChange(
                      editingCat.sportId,
                      editingCat.id,
                      { bestOfSets: Number(e.target.value) },
                      `Updated sets format for ${editingCat.name}.`
                    );
                  }}
                  className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
                >
                  <option value={1}>1 Set / Match</option>
                  <option value={3}>Best of 3</option>
                  <option value={5}>Best of 5</option>
                  <option value={7}>Best of 7</option>
                </select>
              </div>
            )}

            {typeof editingCfg.winByTwo === 'boolean' && (
              <div>
                <label className="block text-[#A1A1AA] font-mono mb-1">Deuce (Win by 2)</label>
                <button
                  type="button"
                  onClick={() => {
                    void persistRuleChange(
                      editingCat.sportId,
                      editingCat.id,
                      { winByTwo: !editingCfg.winByTwo },
                      `Updated deuce rule for ${editingCat.name}.`
                    );
                  }}
                  className={`w-full py-2 px-3 font-bold border ${
                    editingCfg.winByTwo
                      ? 'bg-green-950/60 border-green-700 text-green-300'
                      : 'bg-[#080808] border-[#303030] text-[#A1A1AA]'
                  }`}
                >
                  {editingCfg.winByTwo ? 'Enabled (Win by 2)' : 'Disabled (Sudden Death)'}
                </button>
              </div>
            )}

            {typeof editingCfg.maxOvers === 'number' && (
              <div>
                <label className="block text-[#A1A1AA] font-mono mb-1">Cricket Overs</label>
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={editingCfg.maxOvers}
                  onChange={(e) => {
                    void persistRuleChange(
                      editingCat.sportId,
                      editingCat.id,
                      { maxOvers: Number(e.target.value) || 6 },
                      `Updated overs for ${editingCat.name}.`
                    );
                  }}
                  className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
                />
              </div>
            )}

            {typeof editingCfg.maxBoards === 'number' && (
              <div>
                <label className="block text-[#A1A1AA] font-mono mb-1">Carrom Max Boards</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={editingCfg.maxBoards}
                  onChange={(e) => {
                    void persistRuleChange(
                      editingCat.sportId,
                      editingCat.id,
                      { maxBoards: Number(e.target.value) || 8 },
                      `Updated max boards for ${editingCat.name}.`
                    );
                  }}
                  className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
                />
              </div>
            )}

            {typeof editingCfg.halfDurationMinutes === 'number' && (
              <div>
                <label className="block text-[#A1A1AA] font-mono mb-1">Half Duration (Min)</label>
                <input
                  type="number"
                  min={5}
                  max={45}
                  value={editingCfg.halfDurationMinutes}
                  onChange={(e) => {
                    void persistRuleChange(
                      editingCat.sportId,
                      editingCat.id,
                      { halfDurationMinutes: Number(e.target.value) || 20 },
                      `Updated half duration for ${editingCat.name}.`
                    );
                  }}
                  className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 113 Categories Filter & Table */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search across all 113 categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#080808] border border-[#2F2F2F] text-xs text-white"
            />
          </div>
          <select
            value={selectedSport}
            onChange={(e) => setSelectedSport(e.target.value)}
            className="bg-[#080808] border border-[#2F2F2F] px-3 py-2 text-xs text-white"
          >
            <option value="all">All 14 Sports (113 Categories)</option>
            {DEMO_SPORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#242424] text-[#71717A] font-mono uppercase">
                <th className="py-2.5 pr-3">Category</th>
                <th className="py-2.5 pr-3">Sport</th>
                <th className="py-2.5 pr-3">Type</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D1D1D]">
              {filteredCategories.map((cat) => {
                const sportName = DEMO_SPORTS.find((s) => s.id === cat.sportId)?.name || cat.sportId;
                const catDisabled =
                  disabledCategoryIds.includes(cat.id) || disabledSportIds.includes(cat.sportId);
                return (
                  <tr key={cat.id} className="hover:bg-[#151515]">
                    <td className="py-2.5 pr-3 font-bold text-white">{cat.name}</td>
                    <td className="py-2.5 pr-3 text-[#A1A1AA]">{sportName}</td>
                    <td className="py-2.5 pr-3 uppercase font-mono text-[11px] text-[#E2E2E2]">
                      {cat.type} • {cat.ageGroup}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono uppercase ${
                          catDisabled
                            ? 'bg-red-950/60 text-red-300 border border-red-800'
                            : 'bg-green-950/50 text-green-300 border border-green-800'
                        }`}
                      >
                        {catDisabled ? 'Disabled' : 'Active'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setEditingCatId(cat.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#303030] text-[11px] text-white"
                      >
                        <Sliders className="w-3 h-3 text-[#FF0000]" />
                        Rules
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (isLiveMode()) {
                            try {
                              await SupabaseDataService.toggleSportOrEventLive(
                                'event',
                                cat.id,
                                disabledCategoryIds.includes(cat.id)
                              );
                              onNotify(`Updated ${cat.name} status in PostgreSQL.`);
                            } catch (err: any) {
                              onNotify(err?.message || 'Failed to update category status.');
                            }
                            return;
                          }
                          toggleCategoryEnabled(cat.id);
                          onNotify(`Toggled visibility for ${cat.name}.`);
                        }}
                        className="px-2.5 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#303030] text-[11px] text-[#E2E2E2]"
                      >
                        {disabledCategoryIds.includes(cat.id) ? 'Enable' : 'Disable'}
                      </button>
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
