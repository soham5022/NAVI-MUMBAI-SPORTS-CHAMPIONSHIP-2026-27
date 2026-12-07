// ============================================================================
// SPORTXTREME EVENTS — Master Admin: Umpire Accounts & Sport Scoping Panel
// ============================================================================

import React, { useState } from 'react';
import { UserPlus, ShieldCheck, CheckCircle2, Ban } from 'lucide-react';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../../data/sports';
import { OfficialRole } from '../../../types/database.types';
import { isLiveMode } from '../../../config/app-mode';
import { SupabaseDataService } from '../../../services/supabaseData.service';

interface AdminUmpiresPanelProps {
  onNotify: (msg: string) => void;
}

export const AdminUmpiresPanel: React.FC<AdminUmpiresPanelProps> = ({ onNotify }) => {
  const officials = useChampionshipStore((s) => s.officials);
  const createOfficial = useChampionshipStore((s) => s.createOfficial);
  const updateOfficialAssignments = useChampionshipStore(
    (s) => s.updateOfficialAssignments
  );
  const toggleOfficialActive = useChampionshipStore((s) => s.toggleOfficialActive);

  const [authUuid, setAuthUuid] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<OfficialRole>('umpire');
  const [federation, setFederation] = useState('');
  const [selectedSports, setSelectedSports] = useState<string[]>(['badminton']);

  const toggleFormSport = (sportId: string) => {
    setSelectedSports((prev) =>
      prev.includes(sportId) ? prev.filter((id) => id !== sportId) : [...prev, sportId]
    );
  };

  const handleCreateOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    if (isLiveMode()) {
      if (!authUuid.trim()) {
        onNotify('Supabase Auth User UUID is required in Live Mode.');
        return;
      }
      try {
        await SupabaseDataService.provisionOfficialLive({
          profileId: authUuid.trim(),
          name,
          email,
          role,
          federation,
          assignedSportIds: selectedSports,
        });
        onNotify(`Provisioned official account ${name} in PostgreSQL.`);
        setAuthUuid('');
        setName('');
        setEmail('');
        setFederation('');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to provision official account.');
      }
      return;
    }

    createOfficial({
      name,
      email,
      role,
      federation,
      assignedSportIds: selectedSports,
    });
    onNotify(`Provisioned official account for ${name}.`);
    setName('');
    setEmail('');
    setFederation('');
  };

  const handleToggleExistingSport = async (officialId: string, sportId: string, current: string[]) => {
    const nextSports = current.includes(sportId)
      ? current.filter((id) => id !== sportId)
      : [...current, sportId];

    if (isLiveMode()) {
      const target = officials.find((o) => o.id === officialId);
      if (!target) return;
      try {
        await SupabaseDataService.provisionOfficialLive({
          profileId: target.id,
          name: target.name,
          email: target.email,
          role: target.role,
          federation: target.federation,
          assignedSportIds: nextSports,
          assignedCategoryIds: target.assignedCategoryIds,
        });
        onNotify('Updated official sport authorization in PostgreSQL.');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to update sport authorization.');
      }
      return;
    }

    updateOfficialAssignments(officialId, { assignedSportIds: nextSports });
    onNotify('Updated official sport authorization.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-condensed font-black uppercase text-white">
          Umpire &amp; Referee Governance
        </h2>
        <p className="text-xs text-[#A1A1AA]">
          Provision accredited officials, assign strict sport permissions, and activate or deactivate court access immediately.
        </p>
      </div>

      {/* Create Official Form */}
      <form onSubmit={handleCreateOfficial} className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <UserPlus className="w-4 h-4 text-[#FF0000]" />
            <span>Provision Accredited Official</span>
          </div>
          {isLiveMode() && (
            <span className="text-[11px] font-mono text-amber-300">
              In Live Supabase mode, create Auth login in Supabase Dashboard &rarr; Users first, then link role &amp; sports.
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
          />
          <input
            type="email"
            required
            placeholder="official@sportxtremeevents.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as OfficialRole)}
            className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
          >
            <option value="umpire">Umpire / Referee</option>
            <option value="chief_referee">Head Umpire / Chief Referee</option>
            <option value="admin">SPORTXTREME Admin</option>
            <option value="referee">Referee</option>
            <option value="scorer">Scorer</option>
            <option value="timekeeper">Timekeeper</option>
          </select>
          <input
            type="text"
            placeholder="Federation / Certification"
            value={federation}
            onChange={(e) => setFederation(e.target.value)}
            className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
          />
          {isLiveMode() && (
            <input
              type="text"
              required
              placeholder="Supabase Auth User UUID"
              value={authUuid}
              onChange={(e) => setAuthUuid(e.target.value)}
              className="sm:col-span-2 lg:col-span-4 bg-[#080808] border border-[#303030] px-3 py-2 text-white font-mono"
            />
          )}
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-mono uppercase text-[#A1A1AA]">
            Authorized Sports Scope:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_SPORTS.map((s) => {
              const checked = selectedSports.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleFormSport(s.id)}
                  className={`px-2.5 py-1 text-[11px] border ${
                    checked
                      ? 'bg-[#FF0000] border-[#FF0000] text-white font-bold'
                      : 'bg-[#080808] border-[#2C2C2C] text-[#A1A1AA]'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
        >
          Provision Official Account
        </button>
      </form>

      {/* Officials Directory Cards */}
      <div className="space-y-3">
        {officials.map((off) => {
          const isSuperAdmin = off.role === 'super_admin';
          const isActive = off.isActive !== false;
          const sports = off.assignedSportIds || [];

          return (
            <div
              key={off.id}
              className={`bg-[#0F0F0F] border p-5 space-y-3 ${
                isActive ? 'border-[#292929]' : 'border-red-900/50 opacity-75'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#FF0000]" />
                    <span className="text-base font-black text-white">{off.name}</span>
                    <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-[#1B1B1B] border border-[#303030] text-[#E2E2E2]">
                      {off.role.replace('_', ' ')}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono uppercase ${
                        isActive
                          ? 'bg-green-950/60 border border-green-700 text-green-300'
                          : 'bg-red-950/60 border border-red-700 text-red-300'
                      }`}
                    >
                      {isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-[#A1A1AA] mt-0.5">
                    {off.email} {off.federation ? `• ${off.federation}` : ''}
                  </div>
                </div>

                {!isSuperAdmin && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (isLiveMode()) {
                        try {
                          await SupabaseDataService.toggleOfficialActiveLive(off.id);
                          onNotify(`${off.name} active state updated in PostgreSQL.`);
                        } catch (err: any) {
                          onNotify(err?.message || 'Failed to toggle account status.');
                        }
                        return;
                      }
                      toggleOfficialActive(off.id);
                      onNotify(`${off.name} ${isActive ? 'deactivated' : 'activated'}.`);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase border ${
                      isActive
                        ? 'bg-red-950/50 hover:bg-red-900 border-red-700 text-red-200'
                        : 'bg-green-950/50 hover:bg-green-900 border-green-700 text-green-200'
                    }`}
                  >
                    {isActive ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {isActive ? 'Deactivate Account' : 'Activate Account'}
                  </button>
                )}
              </div>

              {!isSuperAdmin && (
                <div className="pt-3 border-t border-[#222222] space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#71717A]">
                    <span>PERMITTED SPORTS (CLICK TO GRANT / REVOKE):</span>
                    <span>Assigned Matches: {off.assignedMatchIds.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {DEMO_SPORTS.map((s) => {
                      const hasSport = sports.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleToggleExistingSport(off.id, s.id, sports)}
                          className={`px-2 py-0.5 text-[11px] border transition-colors ${
                            hasSport
                              ? 'bg-[#FF0000]/20 border-[#FF0000] text-white font-bold'
                              : 'bg-[#080808] border-[#252525] text-[#71717A] hover:text-white'
                          }`}
                        >
                          {s.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
