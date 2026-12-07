// ============================================================================
// SPORTXTREME EVENTS — Master Admin: Players, Doubles/Teams & CSV Import
// ============================================================================

import React, { useState } from 'react';
import { Upload, UserPlus, Users, CheckCircle2, AlertTriangle, Edit3 } from 'lucide-react';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { DEMO_CLUBS } from '../../../data/clubs';
import { DEMO_SPORTS } from '../../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../../data/events';
import { RegistrationService } from '../../../services/registration/registration.service';
import { RegistrationImportResult } from '../../../services/registration/registration.types';
import { isLiveMode } from '../../../config/app-mode';
import { SupabaseDataService } from '../../../services/supabaseData.service';

interface AdminPlayersPanelProps {
  onNotify: (msg: string) => void;
}

const SAMPLE_CSV = `registrationRef,fullName,clubNameOrCode,sportNameOrCode,eventCategory,gender,partnerName
REG-2026-801,Siddharth Kulkarni,ASA,Badminton,Men's Singles Open,Male,
REG-2026-802,Meera Joshi,NMSA,Table Tennis,Women's Singles Open,Female,
REG-2026-803,Kabir Desai,Nerul Gymkhana,Badminton,Men's Doubles Open,Male,Pranav Shinde
REG-2026-804,Devika Nair,NMMG,Lawn Tennis,Women's Singles Open,Female,`;

export const AdminPlayersPanel: React.FC<AdminPlayersPanelProps> = ({ onNotify }) => {
  const players = useChampionshipStore((s) => s.players);
  const teams = useChampionshipStore((s) => s.teams);
  const addPlayer = useChampionshipStore((s) => s.addPlayer);
  const updatePlayer = useChampionshipStore((s) => s.updatePlayer);
  const createTeamOrPair = useChampionshipStore((s) => s.createTeamOrPair);
  const importValidatedRegistrations = useChampionshipStore(
    (s) => s.importValidatedRegistrations
  );

  // Add Athlete Form
  const [fullName, setFullName] = useState('');
  const [clubId, setClubId] = useState('asa');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [sportId, setSportId] = useState('badminton');
  const [categoryId, setCategoryId] = useState('cat-badm-01');

  // Edit Athlete State
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editClubId, setEditClubId] = useState('asa');
  const [editDisplayName, setEditDisplayName] = useState('');

  // Doubles / Team Creator Form
  const [pairName, setPairName] = useState('');
  const [pairClubId, setPairClubId] = useState('asa');
  const [pairSportId, setPairSportId] = useState('badminton');
  const [pairCategoryId, setPairCategoryId] = useState('cat-badm-02');
  const [pairMember1, setPairMember1] = useState('');
  const [pairMember2, setPairMember2] = useState('');

  // CSV Import State
  const [csvInput, setCsvInput] = useState('');
  const [csvHeaderErrors, setCsvHeaderErrors] = useState<string[]>([]);
  const [importPreview, setImportPreview] = useState<RegistrationImportResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const sportCategories = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sportId);
  const pairCategories = DEMO_EVENT_CATEGORIES.filter(
    (c) => c.sportId === pairSportId && c.type !== 'individual'
  );

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const cat = DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId);

    if (isLiveMode()) {
      try {
        await SupabaseDataService.upsertPlayerLive({
          fullName,
          clubId,
          gender,
          ageCategory: cat?.ageGroup || 'Open',
          sportId,
          categoryId,
        });
        onNotify(`Registered athlete ${fullName} into PostgreSQL (${cat?.name || categoryId}).`);
        setFullName('');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to register player in PostgreSQL.');
      }
      return;
    }

    addPlayer({
      fullName,
      displayName: fullName,
      clubId,
      gender,
      ageCategory: cat?.ageGroup || 'Open',
      registeredSportIds: [sportId],
      registeredCategoryIds: [categoryId],
    });
    onNotify(`Registered athlete ${fullName} into ${cat?.name || categoryId}.`);
    setFullName('');
  };

  const handleCreatePair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairName.trim() || !pairMember1) return;
    const members = [pairMember1, ...(pairMember2 ? [pairMember2] : [])];
    const resolvedCategoryId =
      pairCategoryId || DEMO_EVENT_CATEGORIES.find((c) => c.sportId === pairSportId)?.id || '';
    if (isLiveMode()) {
      try {
        await SupabaseDataService.createTeamLive({
          name: pairName,
          clubId: pairClubId,
          categoryId: resolvedCategoryId,
          memberPlayerIds: members,
          captainPlayerId: pairMember1,
        });
        onNotify(`Created doubles pair / squad "${pairName}" in PostgreSQL.`);
        setPairName('');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to create team/pair in PostgreSQL.');
      }
      return;
    }
    createTeamOrPair({
      name: pairName,
      clubId: pairClubId,
      sportId: pairSportId,
      categoryId: resolvedCategoryId,
      memberPlayerIds: members,
      captainPlayerId: pairMember1,
    });
    onNotify(`Created doubles pair / squad: ${pairName}.`);
    setPairName('');
  };

  const handleValidateCsv = (rawCsv: string) => {
    setCsvInput(rawCsv);
    const parsed = RegistrationService.parseCsv(rawCsv);
    setCsvHeaderErrors(parsed.headerErrors);
    if (parsed.rows.length > 0 && parsed.headerErrors.length === 0) {
      const batch = RegistrationService.processRegistrationBatch(parsed.rows, {
        strictCategoryMatch: true,
      });
      setImportPreview(batch);
    } else {
      setImportPreview(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleValidateCsv(text);
  };

  const handleCommitCsvImport = async () => {
    if (!importPreview || importPreview.successfulRecords.length === 0) return;
    if (isLiveMode()) {
      try {
        const outcome = await SupabaseDataService.importRegistrationsLive(importPreview.successfulRecords);
        onNotify(
          `Imported ${importPreview.successfulRecords.length} rows into PostgreSQL (${outcome.playersAdded} new players, ${outcome.teamsCreated} pairs/teams).`
        );
        setImportPreview(null);
        setCsvInput('');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to import CSV rows into PostgreSQL.');
      }
      return;
    }
    const outcome = importValidatedRegistrations(importPreview.successfulRecords);
    onNotify(
      `Imported ${importPreview.successfulRecords.length} rows (${outcome.playersAdded} new players, ${outcome.teamsCreated} pairs/teams).`
    );
    setImportPreview(null);
    setCsvInput('');
  };

  const filteredPlayers = players.filter(
    (p) =>
      !searchQuery ||
      p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.clubId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-condensed font-black uppercase text-white">
          Player Management, Doubles Pairs &amp; CSV Registration Importer
        </h2>
        <p className="text-xs text-[#A1A1AA]">
          Register athletes manually, upload CSV entries matched strictly against the 113 official categories, and assemble doubles pairs/teams.
        </p>
      </div>

      {/* Row 1: Manual Add Athlete + Doubles/Team Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAddPlayer} className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <UserPlus className="w-4 h-4 text-[#FF0000]" />
            <span>Add Single Athlete</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              type="text"
              required
              placeholder="Player Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="sm:col-span-2 bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
            <select
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              {DEMO_CLUBS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={sportId}
              onChange={(e) => {
                setSportId(e.target.value);
                const firstCat = DEMO_EVENT_CATEGORIES.find((c) => c.sportId === e.target.value);
                setCategoryId(firstCat?.id || '');
              }}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              {DEMO_SPORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              {sportCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
          >
            Add Athlete to Championship Roster
          </button>
        </form>

        <form onSubmit={handleCreatePair} className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <Users className="w-4 h-4 text-[#FF0000]" />
            <span>Create Doubles Pair / Club Team ({teams.length})</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              type="text"
              required
              placeholder="Pair or Team Name (e.g. Tendulkar / Shinde)"
              value={pairName}
              onChange={(e) => setPairName(e.target.value)}
              className="sm:col-span-2 bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
            <select
              value={pairClubId}
              onChange={(e) => setPairClubId(e.target.value)}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              {DEMO_CLUBS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={pairSportId}
              onChange={(e) => {
                setPairSportId(e.target.value);
                const firstPairCat = DEMO_EVENT_CATEGORIES.find(
                  (c) => c.sportId === e.target.value && c.type !== 'individual'
                );
                setPairCategoryId(
                  firstPairCat?.id ||
                    DEMO_EVENT_CATEGORIES.find((c) => c.sportId === e.target.value)?.id ||
                    ''
                );
              }}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              {DEMO_SPORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={pairCategoryId}
              onChange={(e) => setPairCategoryId(e.target.value)}
              className="sm:col-span-2 bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              {(pairCategories.length > 0
                ? pairCategories
                : DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === pairSportId)
              ).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              required
              value={pairMember1}
              onChange={(e) => setPairMember1(e.target.value)}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              <option value="">Select Player 1 / Captain</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.clubId.toUpperCase()})
                </option>
              ))}
            </select>
            <select
              value={pairMember2}
              onChange={(e) => setPairMember2(e.target.value)}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              <option value="">Optional Partner</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.clubId.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-[#1D1D1D] hover:bg-[#2A2A2A] border border-[#383838] text-white text-xs font-black uppercase tracking-wider"
          >
            Save Doubles Pair / Team
          </button>
        </form>
      </div>

      {/* Row 2: CSV Registration Importer (Matches Against 113 Categories) */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black uppercase text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#FF0000]" />
              CSV Registration Importer (113-Category Strict Validation)
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Columns: <code className="text-[#E2E2E2]">registrationRef, fullName, clubNameOrCode, sportNameOrCode, eventCategory, gender, partnerName</code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleValidateCsv(SAMPLE_CSV)}
              className="px-3 py-1.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-xs font-bold text-[#E2E2E2]"
            >
              Load Sample CSV
            </button>
            <label className="px-3 py-1.5 bg-[#FF0000] hover:bg-red-700 text-xs font-black uppercase text-white cursor-pointer">
              Upload CSV File
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        <textarea
          rows={4}
          value={csvInput}
          onChange={(e) => handleValidateCsv(e.target.value)}
          placeholder="Paste CSV rows here or click 'Upload CSV File'..."
          className="w-full bg-[#080808] border border-[#2F2F2F] p-3 text-xs font-mono text-white"
        />

        {csvHeaderErrors.length > 0 && (
          <div className="p-3 bg-red-950/60 border border-red-700 text-red-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#FF0000]" />
            <span>{csvHeaderErrors.join(' | ')}</span>
          </div>
        )}

        {importPreview && (
          <div className="bg-[#080808] border border-[#292929] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-3 font-mono">
                <span className="text-green-400">
                  Matched &amp; Valid: <strong>{importPreview.successfulRecords.length}</strong>
                </span>
                <span className="text-amber-400">
                  Duplicates Skipped: <strong>{importPreview.duplicates.length}</strong>
                </span>
                <span className="text-red-400">
                  Validation Errors: <strong>{importPreview.validationErrors.length}</strong>
                </span>
              </div>
              {importPreview.successfulRecords.length > 0 && (
                <button
                  type="button"
                  onClick={handleCommitCsvImport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-700 hover:bg-green-600 text-white font-black uppercase"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm &amp; Import {importPreview.successfulRecords.length} Athletes
                </button>
              )}
            </div>

            {importPreview.validationErrors.length > 0 && (
              <div className="space-y-1 text-red-300 font-mono">
                {importPreview.validationErrors.map((err, i) => (
                  <div key={i}>
                    Row {err.row}: {err.reason} ({err.raw.fullName || err.raw.registrationRef})
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Row 3: Registered Athletes Directory Table */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-black uppercase text-white">
            Registered Athletes Roster ({players.length})
          </h3>
          <input
            type="text"
            placeholder="Filter athletes or club..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-[#080808] border border-[#303030] px-3 py-1.5 text-xs text-white"
          />
        </div>

        <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#242424] text-[#71717A] font-mono uppercase">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Club Affiliation</th>
                <th className="py-2 pr-3">Categories</th>
                <th className="py-2 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D1D1D]">
              {filteredPlayers.slice(0, 60).map((player) => {
                const clubName = DEMO_CLUBS.find((c) => c.id === player.clubId)?.name || player.clubId;
                const isEditing = editingPlayerId === player.id;

                return (
                  <tr key={player.id} className="hover:bg-[#151515]">
                    <td className="py-2 pr-3 font-bold text-white">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDisplayName}
                          onChange={(e) => setEditDisplayName(e.target.value)}
                          className="bg-[#080808] border border-[#FF0000] px-2 py-1 text-white"
                        />
                      ) : (
                        player.fullName
                      )}
                    </td>
                    <td className="py-2 pr-3 text-[#A1A1AA]">
                      {isEditing ? (
                        <select
                          value={editClubId}
                          onChange={(e) => setEditClubId(e.target.value)}
                          className="bg-[#080808] border border-[#303030] px-2 py-1 text-white"
                        >
                          {DEMO_CLUBS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        clubName
                      )}
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-[#71717A]">
                      {player.registeredCategoryIds
                        .map((cid) => DEMO_EVENT_CATEGORIES.find((c) => c.id === cid)?.name || cid)
                        .join(', ')}
                    </td>
                    <td className="py-2 text-right">
                      {isEditing ? (
                        <button
                          type="button"
                          onClick={async () => {
                            if (isLiveMode()) {
                              try {
                                await SupabaseDataService.updatePlayerLive(player.id, {
                                  displayName: editDisplayName,
                                  clubId: editClubId,
                                });
                                setEditingPlayerId(null);
                                onNotify(`Updated ${editDisplayName} in PostgreSQL.`);
                              } catch (err: any) {
                                onNotify(err?.message || 'Failed to update athlete in PostgreSQL.');
                              }
                              return;
                            }
                            updatePlayer(player.id, {
                              fullName: editDisplayName,
                              displayName: editDisplayName,
                              clubId: editClubId,
                            });
                            setEditingPlayerId(null);
                            onNotify(`Updated ${editDisplayName}.`);
                          }}
                          className="px-2.5 py-1 bg-green-700 text-white text-[11px] font-bold"
                        >
                          Save
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlayerId(player.id);
                            setEditDisplayName(player.fullName);
                            setEditClubId(player.clubId);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1B1B1B] border border-[#303030] text-[11px] text-[#E2E2E2]"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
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
