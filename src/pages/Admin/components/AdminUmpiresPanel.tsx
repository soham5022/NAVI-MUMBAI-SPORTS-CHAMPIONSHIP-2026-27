import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Mail,
  Phone,
  Plus,
  Search,
  Shield,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { isLiveMode } from '../../../config/app-mode';
import { DEMO_EVENT_CATEGORIES } from '../../../data/events';
import { DEMO_SPORTS } from '../../../data/sports';
import { AuthService, isDeveloperOwner, OfficialUser } from '../../../services/auth.service';
import { SupabaseDataService } from '../../../services/supabaseData.service';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { OfficialRole } from '../../../types/database.types';
import { formatChampionshipDateTime } from '../../../utils/championshipDateTime';
import {
  classifyMatchBucket,
  validateStrongOfficialPassword,
} from '../../../utils/officialEligibility';

interface AdminUmpiresPanelProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  headUmpireMode?: boolean;
  scopedSportIds?: string[];
}

interface OneTimeCredentialsSummary {
  name: string;
  email: string;
  roleLabel: string;
  sportsLabel: string;
  temporaryPassword: string | null;
  manualPasswordUsed?: boolean;
  recoveryNote: string | null;
}

type OfficialsSubTab = 'head_umpires' | 'umpires' | 'teams';

const UMPIRE_OPERATIONAL_ROLES: OfficialRole[] = ['umpire', 'referee', 'scorer', 'timekeeper'];

const getRoleLabel = (role: OfficialRole): string => {
  switch (role) {
    case 'super_admin':
      return 'MASTER ADMIN';
    case 'admin':
      return 'SPORTXTREME ADMIN';
    case 'chief_referee':
      return 'HEAD UMPIRE';
    case 'umpire':
      return 'UMPIRE';
    case 'referee':
      return 'REFEREE';
    case 'scorer':
      return 'SCORER';
    case 'timekeeper':
      return 'TIMEKEEPER';
    default:
      return String(role).toUpperCase();
  }
};

export const AdminUmpiresPanel: React.FC<AdminUmpiresPanelProps> = ({
  onNotify,
  headUmpireMode = false,
  scopedSportIds,
}) => {
  const {
    officials,
    matches,
    headUmpireTeamAssignments,
    createOfficial,
    updateOfficialDetails,
    changeOfficialRole,
    assignUmpireToHeadUmpire,
    toggleOfficialActive,
  } = useChampionshipStore();

  const currentUser = AuthService.getCurrentOfficial();
  const actorName = currentUser?.name || 'Master Admin';
  const actorRole: OfficialRole = currentUser?.role || 'super_admin';
  const canGrantAdminRole = isDeveloperOwner(currentUser) || actorRole === 'super_admin';

  // Active tab + 4 filters
  const [activeTab, setActiveTab] = useState<OfficialsSubTab>('head_umpires');
  const [sportFilter, setSportFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Expandable drawers for Head Umpire teams and Umpire match lists
  const [expandedHeadTeamIds, setExpandedHeadTeamIds] = useState<Record<string, boolean>>({});
  const [expandedUmpireMatchIds, setExpandedUmpireMatchIds] = useState<Record<string, boolean>>({});
  const [teamLinkSportByHead, setTeamLinkSportByHead] = useState<Record<string, string>>({});
  const [teamLinkUmpireByHead, setTeamLinkUmpireByHead] = useState<Record<string, string>>({});

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOfficial, setEditingOfficial] = useState<OfficialUser | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRole, setFormRole] = useState<OfficialRole>('umpire');
  const [formSports, setFormSports] = useState<string[]>(['badminton']);
  const [formCategories, setFormCategories] = useState<string[]>([]);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formFederation, setFormFederation] = useState('SPORTXTREME Certified Official');
  const [formHeadBySport, setFormHeadBySport] = useState<Record<string, string>>({});
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordMode, setPasswordMode] = useState<'auto' | 'manual'>('auto');
  const [formManualPassword, setFormManualPassword] = useState('');
  const [formConfirmPassword, setFormConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [oneTimeCredentials, setOneTimeCredentials] = useState<OneTimeCredentialsSummary | null>(
    null
  );

  const allowedSportsForModal = useMemo(
    () =>
      headUmpireMode && scopedSportIds
        ? DEMO_SPORTS.filter((s) => scopedSportIds.includes(s.id))
        : DEMO_SPORTS,
    [headUmpireMode, scopedSportIds]
  );

  const generateDemoTemporaryPassword = (): string => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#';
    const buf = new Uint32Array(12);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(buf);
      return Array.from(buf, (n) => chars[n % chars.length]).join('');
    }
    return `SxTmp${Date.now().toString().slice(-6)}!`;
  };

  const sportMap = useMemo(() => {
    const map = new Map<string, string>();
    DEMO_SPORTS.forEach((s) => map.set(s.id, s.name));
    return map;
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<string, { name: string; sportId: string }>();
    DEMO_EVENT_CATEGORIES.forEach((c) => map.set(c.id, { name: c.name, sportId: c.sportId }));
    return map;
  }, []);

  // Build normalized head-umpire <-> umpire supervision map per official & sport
  const activeTeamLinks = useMemo(() => {
    const dedup = new Map<string, { headUmpireUserId: string; umpireUserId: string; sportId: string }>();
    headUmpireTeamAssignments
      .filter((l) => l.isActive)
      .forEach((l) => {
        dedup.set(`${l.umpireUserId}::${l.sportId}`, {
          headUmpireUserId: l.headUmpireUserId,
          umpireUserId: l.umpireUserId,
          sportId: l.sportId,
        });
      });
    officials.forEach((off) => {
      if (!off.reportingHeadUmpireBySport) return;
      Object.entries(off.reportingHeadUmpireBySport).forEach(([sportId, headId]) => {
        if (headId && !dedup.has(`${off.id}::${sportId}`)) {
          dedup.set(`${off.id}::${sportId}`, {
            headUmpireUserId: headId,
            umpireUserId: off.id,
            sportId,
          });
        }
      });
    });
    return Array.from(dedup.values());
  }, [headUmpireTeamAssignments, officials]);

  const headUmpires = useMemo(
    () => officials.filter((o) => o.role === 'chief_referee'),
    [officials]
  );

  const umpireAccounts = useMemo(
    () => officials.filter((o) => UMPIRE_OPERATIONAL_ROLES.includes(o.role)),
    [officials]
  );

  const adminAccounts = useMemo(
    () => officials.filter((o) => o.role === 'super_admin' || o.role === 'admin'),
    [officials]
  );

  const matchesByOfficial = useMemo(() => {
    const map = new Map<
      string,
      {
        all: typeof matches;
        upcoming: typeof matches;
        live: typeof matches;
        completed: typeof matches;
      }
    >();
    matches.forEach((m) => {
      if (!m.assignedOfficialId) return;
      const entry = map.get(m.assignedOfficialId) || {
        all: [],
        upcoming: [],
        live: [],
        completed: [],
      };
      entry.all.push(m);
      const bucket = classifyMatchBucket(m.status);
      if (bucket === 'live') entry.live.push(m);
      else if (bucket === 'completed') entry.completed.push(m);
      else entry.upcoming.push(m);
      map.set(m.assignedOfficialId, entry);
    });
    return map;
  }, [matches]);

  const matchesOfficialFilters = (o: OfficialUser): boolean => {
    if (sportFilter !== 'all' && !(o.assignedSportIds || []).includes(sportFilter)) {
      return false;
    }
    if (roleFilter !== 'all' && o.role !== roleFilter) {
      return false;
    }
    if (statusFilter === 'active' && o.isActive === false) return false;
    if (statusFilter === 'inactive' && o.isActive !== false) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const sportNames = (o.assignedSportIds || [])
        .map((sid) => sportMap.get(sid) || sid)
        .join(' ')
        .toLowerCase();
      const matchesText =
        o.name.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        (o.phoneNumber || '').toLowerCase().includes(q) ||
        sportNames.includes(q);
      if (!matchesText) return false;
    }
    return true;
  };

  const filteredHeadUmpires = useMemo(
    () => headUmpires.filter(matchesOfficialFilters),
    [headUmpires, sportFilter, roleFilter, statusFilter, searchQuery]
  );

  const filteredUmpires = useMemo(
    () => umpireAccounts.filter(matchesOfficialFilters),
    [umpireAccounts, sportFilter, roleFilter, statusFilter, searchQuery]
  );

  const filteredAdmins = useMemo(
    () => adminAccounts.filter(matchesOfficialFilters),
    [adminAccounts, sportFilter, roleFilter, statusFilter, searchQuery]
  );

  const sportTeamDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEMO_SPORTS.filter((sport) => {
      if (sportFilter !== 'all' && sport.id !== sportFilter) return false;
      const sportHeads = headUmpires.filter(
        (h) => (h.assignedSportIds || []).includes(sport.id) && matchesStatusAndRole(h)
      );
      const sportUmpires = umpireAccounts.filter(
        (u) => (u.assignedSportIds || []).includes(sport.id) && matchesStatusAndRole(u)
      );
      if (!q) return true;
      return (
        sport.name.toLowerCase().includes(q) ||
        sportHeads.some((h) => h.name.toLowerCase().includes(q) || h.email.toLowerCase().includes(q)) ||
        sportUmpires.some((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      );
    }).map((sport) => {
      const sportHeads = headUmpires.filter(
        (h) => (h.assignedSportIds || []).includes(sport.id) && matchesStatusAndRole(h)
      );
      const sportUmpires = umpireAccounts.filter(
        (u) => (u.assignedSportIds || []).includes(sport.id) && matchesStatusAndRole(u)
      );
      const sportMatches = matches.filter((m) => m.sportId === sport.id);
      const unassignedMatches = sportMatches.filter(
        (m) => !m.assignedOfficialId && classifyMatchBucket(m.status) !== 'completed'
      );
      const liveMatches = sportMatches.filter((m) => classifyMatchBucket(m.status) === 'live');
      return {
        sport,
        heads: sportHeads,
        umpires: sportUmpires,
        unassignedCount: unassignedMatches.length,
        liveCount: liveMatches.length,
        totalMatches: sportMatches.length,
      };
    });

    function matchesStatusAndRole(o: OfficialUser): boolean {
      if (roleFilter !== 'all' && o.role !== roleFilter) return false;
      if (statusFilter === 'active' && o.isActive === false) return false;
      if (statusFilter === 'inactive' && o.isActive !== false) return false;
      return true;
    }
  }, [sportFilter, roleFilter, statusFilter, searchQuery, headUmpires, umpireAccounts, matches]);

  const openAddModal = (
    defaultRole: OfficialRole = headUmpireMode
      ? 'umpire'
      : activeTab === 'head_umpires'
      ? 'chief_referee'
      : 'umpire'
  ) => {
    setEditingOfficial(null);
    setOneTimeCredentials(null);
    setPasswordMode('auto');
    setFormManualPassword('');
    setFormConfirmPassword('');
    setShowPassword(false);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormRole(headUmpireMode ? 'umpire' : defaultRole);
    const initialSports =
      headUmpireMode && scopedSportIds
        ? scopedSportIds.slice(0, 1)
        : sportFilter !== 'all'
        ? [sportFilter]
        : ['badminton'];
    setFormSports(initialSports);
    setFormCategories([]);
    setFormIsActive(true);
    setFormFederation('SPORTXTREME Certified Official');
    setFormHeadBySport({});
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (official: OfficialUser) => {
    setEditingOfficial(official);
    setFormName(official.name);
    setFormEmail(official.email);
    setFormPhone(official.phoneNumber || '');
    setFormRole(official.role);
    setFormSports([...(official.assignedSportIds || [])]);
    setFormCategories([...(official.assignedCategoryIds || [])]);
    setFormIsActive(official.isActive !== false);
    setFormFederation(official.federation || 'SPORTXTREME Certified Official');

    const mapForOfficial: Record<string, string> = {};
    activeTeamLinks
      .filter((l) => l.umpireUserId === official.id)
      .forEach((l) => {
        mapForOfficial[l.sportId] = l.headUmpireUserId;
      });
    setFormHeadBySport(mapForOfficial);
    setModalError(null);
    setIsModalOpen(true);
  };

  const toggleFormSport = (sportId: string) => {
    setFormSports((prev) => {
      const next = prev.includes(sportId) ? prev.filter((s) => s !== sportId) : [...prev, sportId];
      // Clean up categories and reporting links belonging to deselected sport
      setFormCategories((cats) =>
        cats.filter((cid) => {
          const catInfo = categoryMap.get(cid);
          return catInfo ? next.includes(catInfo.sportId) : true;
        })
      );
      setFormHeadBySport((heads) => {
        const cleaned = { ...heads };
        if (!next.includes(sportId)) delete cleaned[sportId];
        return cleaned;
      });
      return next;
    });
  };

  const toggleFormCategory = (categoryId: string) => {
    setFormCategories((prev) =>
      prev.includes(categoryId) ? prev.filter((c) => c !== categoryId) : [...prev, categoryId]
    );
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const cleanName = formName.trim();
    const cleanEmail = formEmail.trim().toLowerCase();
    const cleanPhone = formPhone.trim();

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
      setModalError('Full Name and a valid Email Address are required.');
      return;
    }

    if (formRole !== 'super_admin' && formRole !== 'admin' && formSports.length === 0) {
      setModalError('Assign at least one sport for Head Umpires and Umpires.');
      return;
    }

    if (headUmpireMode) {
      if (formRole !== 'umpire') {
        setModalError('Head Umpires may only create regular Umpire accounts.');
        return;
      }
      if (scopedSportIds && formSports.some((sid) => !scopedSportIds.includes(sid))) {
        setModalError('Head Umpires can only assign umpires within their authorized sports.');
        return;
      }
    }

    if (formRole === 'super_admin' && !canGrantAdminRole && (!editingOfficial || editingOfficial.role !== 'super_admin')) {
      setModalError('Forbidden: SPORTXTREME Admin cannot promote accounts to super_admin.');
      return;
    }

    // Check duplicate email against other profiles locally first
    const emailConflict = officials.find(
      (o) =>
        o.email.toLowerCase() === cleanEmail &&
        (!editingOfficial || o.id !== editingOfficial.id)
    );
    if (emailConflict) {
      setModalError(`Duplicate account prevented: ${cleanEmail} is already assigned to ${emailConflict.name}.`);
      return;
    }

    if (!editingOfficial && passwordMode === 'manual') {
      const pwValidationError = validateStrongOfficialPassword(
        formManualPassword,
        formConfirmPassword
      );
      if (pwValidationError) {
        setModalError(pwValidationError);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const sportsLabel =
        formSports.map((sid) => sportMap.get(sid) || sid).join(', ') || 'Unassigned';
      if (isLiveMode()) {
        if (editingOfficial && !headUmpireMode) {
          if (formRole !== editingOfficial.role && editingOfficial.role !== 'super_admin') {
            await SupabaseDataService.changeOfficialRoleLive(editingOfficial.id, formRole);
          }
          await SupabaseDataService.provisionOfficialLive({
            profileId: editingOfficial.id,
            name: cleanName,
            email: cleanEmail,
            phoneNumber: cleanPhone || undefined,
            role: formRole,
            federation: formFederation,
            assignedSportIds: formSports,
            assignedCategoryIds: formCategories,
            isActive: formIsActive,
            headUmpireBySport: formHeadBySport,
          });
          if (UMPIRE_OPERATIONAL_ROLES.includes(formRole)) {
            for (const sportId of formSports) {
              const selectedHeadId = formHeadBySport[sportId] || '';
              const existingLink = activeTeamLinks.find(
                (l) => l.umpireUserId === editingOfficial.id && l.sportId === sportId
              );
              if (existingLink && !selectedHeadId) {
                await SupabaseDataService.assignUmpireToHeadUmpireLive(
                  null,
                  editingOfficial.id,
                  sportId,
                  false
                );
              }
            }
          }
          onNotify(`Updated ${cleanName} in PostgreSQL.`, 'success');
          setIsModalOpen(false);
        } else if (editingOfficial && headUmpireMode) {
          await SupabaseDataService.inviteOrProvisionOfficialViaEdge({
            displayName: cleanName,
            email: cleanEmail,
            phoneNumber: cleanPhone || undefined,
            role: 'umpire',
            federation: formFederation,
            assignedSportIds: formSports,
            assignedCategoryIds: formCategories,
            isActive: formIsActive,
          });
          onNotify(`Updated Umpire ${cleanName} within authorized sports.`, 'success');
          setIsModalOpen(false);
        } else {
          const result = await SupabaseDataService.inviteOrProvisionOfficialViaEdge({
            displayName: cleanName,
            email: cleanEmail,
            phoneNumber: cleanPhone || undefined,
            role: formRole,
            federation: formFederation,
            assignedSportIds: formSports,
            assignedCategoryIds: formCategories,
            isActive: formIsActive,
            headUmpireBySport: formHeadBySport,
            ...(passwordMode === 'manual' ? { manualPassword: formManualPassword } : {}),
          });
          const usedManual = passwordMode === 'manual';
          onNotify(
            result.created
              ? `Created login for ${cleanName} (${getRoleLabel(formRole)}).`
              : `Synced/linked existing Auth account for ${cleanName} (${getRoleLabel(formRole)}).`,
            'success'
          );
          setOneTimeCredentials({
            name: cleanName,
            email: cleanEmail,
            roleLabel: getRoleLabel(formRole),
            sportsLabel,
            temporaryPassword: usedManual ? null : result.temporaryPassword,
            manualPasswordUsed: result.created && usedManual,
            recoveryNote: result.recoveryNote,
          });
        }
      } else {
        if (editingOfficial) {
          if (formRole !== editingOfficial.role) {
            changeOfficialRole(editingOfficial.id, formRole, actorName, actorRole);
          }
          updateOfficialDetails(
            editingOfficial.id,
            {
              name: cleanName,
              email: cleanEmail,
              phoneNumber: cleanPhone || undefined,
              federation: formFederation,
              assignedSportIds: formSports,
              assignedCategoryIds: formCategories,
              isActive: formIsActive,
            },
            actorName
          );
          if (UMPIRE_OPERATIONAL_ROLES.includes(formRole)) {
            formSports.forEach((sportId) => {
              const targetHead = formHeadBySport[sportId] || null;
              assignUmpireToHeadUmpire(editingOfficial.id, sportId, targetHead, actorName);
            });
          }
          onNotify(`Updated ${cleanName} in Official Directory.`, 'success');
          setIsModalOpen(false);
        } else {
          const demoHeadMap =
            headUmpireMode && currentUser
              ? Object.fromEntries(formSports.map((sid) => [sid, currentUser.id]))
              : formHeadBySport;
          createOfficial(
            {
              name: cleanName,
              email: cleanEmail,
              phoneNumber: cleanPhone || undefined,
              role: formRole,
              federation: formFederation,
              assignedSportIds: formSports,
              assignedCategoryIds: formCategories,
              isActive: formIsActive,
              headUmpireBySport: demoHeadMap,
            },
            actorName
          );
          const usedManual = passwordMode === 'manual';
          const demoTempPass = usedManual ? null : generateDemoTemporaryPassword();
          onNotify(`Created login for ${cleanName} (${getRoleLabel(formRole)}).`, 'success');
          setOneTimeCredentials({
            name: cleanName,
            email: cleanEmail,
            roleLabel: getRoleLabel(formRole),
            sportsLabel,
            temporaryPassword: demoTempPass,
            manualPasswordUsed: usedManual,
            recoveryNote: null,
          });
        }
      }
    } catch (err: any) {
      setModalError(err?.message || 'Failed to save official account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleSport = async (official: OfficialUser, sportId: string) => {
    const currentSports = official.assignedSportIds || [];
    const nextSports = currentSports.includes(sportId)
      ? currentSports.filter((s) => s !== sportId)
      : [...currentSports, sportId];

    if (isLiveMode()) {
      try {
        await SupabaseDataService.provisionOfficialLive({
          profileId: official.id,
          name: official.name,
          email: official.email,
          phoneNumber: official.phoneNumber,
          role: official.role,
          federation: official.federation,
          assignedSportIds: nextSports,
          assignedCategoryIds: official.assignedCategoryIds || [],
          isActive: official.isActive !== false,
        });
        onNotify(`Updated ${official.name} sport assignment.`, 'success');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to update sport assignment.', 'error');
      }
    } else {
      updateOfficialDetails(official.id, { assignedSportIds: nextSports }, actorName);
      onNotify(`Updated ${official.name} sport eligibility.`, 'success');
    }
  };

  const handleToggleActive = async (official: OfficialUser) => {
    if (official.role === 'super_admin') {
      onNotify('Master Admin account cannot be deactivated.', 'error');
      return;
    }
    if (isLiveMode()) {
      try {
        await SupabaseDataService.toggleOfficialActiveLive(official.id);
        onNotify(`Updated active status for ${official.name}.`, 'success');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to toggle active status.', 'error');
      }
    } else {
      toggleOfficialActive(official.id, actorName);
      onNotify(`Toggled active status for ${official.name}.`, 'success');
    }
  };

  const handleRoleChange = async (official: OfficialUser, newRole: OfficialRole) => {
    if (newRole === official.role) return;
    try {
      if (isLiveMode()) {
        await SupabaseDataService.changeOfficialRoleLive(official.id, newRole);
      } else {
        changeOfficialRole(official.id, newRole, actorName, actorRole);
      }
      onNotify(`Updated role of ${official.name} to ${getRoleLabel(newRole)}.`, 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Failed to update role.', 'error');
    }
  };

  const handleAssignHeadUmpire = async (
    umpireId: string,
    sportId: string,
    headUmpireId: string | null
  ) => {
    try {
      if (isLiveMode()) {
        await SupabaseDataService.assignUmpireToHeadUmpireLive(
          headUmpireId,
          umpireId,
          sportId,
          Boolean(headUmpireId)
        );
      } else {
        assignUmpireToHeadUmpire(umpireId, sportId, headUmpireId, actorName);
      }
      onNotify(
        headUmpireId
          ? `Assigned umpire to Head Umpire for ${sportMap.get(sportId) || sportId}.`
          : `Cleared reporting Head Umpire for ${sportMap.get(sportId) || sportId}.`,
        'success'
      );
    } catch (err: any) {
      onNotify(err?.message || 'Failed to update Head Umpire assignment.', 'error');
    }
  };

  const availableFormCategories = useMemo(
    () => DEMO_EVENT_CATEGORIES.filter((c) => formSports.includes(c.sportId)),
    [formSports]
  );

  const activeLiveCount = matches.filter((m) => classifyMatchBucket(m.status) === 'live').length;

  return (
    <div className="space-y-6">
      {headUmpireMode ? (
        <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-condensed font-black uppercase tracking-wider text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#FF0000]" /> MATCH-DAY UMPIRE PROVISIONING
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Create and manage regular Umpire accounts within your authorized sports ({allowedSportsForModal.map((s) => s.name).join(', ') || 'No sports assigned'}).
              </p>
            </div>
            <button
              type="button"
              disabled={allowedSportsForModal.length === 0}
              onClick={() => openAddModal('umpire')}
              className="px-5 py-3 bg-[#FF0000] hover:bg-red-700 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-condensed font-black uppercase tracking-wider text-sm flex items-center gap-2 shrink-0"
            >
              <Plus className="w-4 h-4" /> + ADD UMPIRE / CREATE LOGIN
            </button>
          </div>

          {umpireAccounts.some(
            (u) =>
              u.role === 'umpire' &&
              (!scopedSportIds || (u.assignedSportIds || []).some((sid) => scopedSportIds.includes(sid)))
          ) && (
            <div className="pt-3 border-t border-[#222] flex flex-wrap gap-2">
              {umpireAccounts
                .filter(
                  (u) =>
                    u.role === 'umpire' &&
                    (!scopedSportIds ||
                      (u.assignedSportIds || []).some((sid) => scopedSportIds.includes(sid)))
                )
                .map((u) => (
                  <div
                    key={u.id}
                    className="px-3 py-1.5 bg-[#080808] border border-[#292929] flex items-center gap-2 text-xs"
                  >
                    <span className="font-bold text-white">{u.name}</span>
                    <span
                      className={`px-1.5 py-0.5 text-[9px] font-black uppercase border ${
                        u.isActive !== false
                          ? 'bg-green-950/60 text-green-300 border-green-700'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {u.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(u)}
                      className="text-[10px] font-bold uppercase text-zinc-300 hover:text-white underline"
                    >
                      Manage
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      ) : (
      <>
      {/* Header + CTA */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-condensed font-black uppercase tracking-wider text-white flex items-center gap-2">
              <Shield className="w-6 h-6 text-[#FF0000]" /> OFFICIALS MANAGEMENT
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Manage Head Umpires, Match Umpires / Referees, sport-wise supervision teams, and role authorization.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="px-3 py-1.5 bg-[#080808] border border-[#292929]">
                <div className="text-lg font-condensed font-black text-[#FF0000]">
                  {headUmpires.filter((h) => h.isActive !== false).length}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Head Umpires
                </div>
              </div>
              <div className="px-3 py-1.5 bg-[#080808] border border-[#292929]">
                <div className="text-lg font-condensed font-black text-white">
                  {umpireAccounts.filter((u) => u.isActive !== false).length}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Active Umpires
                </div>
              </div>
              <div className="px-3 py-1.5 bg-[#080808] border border-[#292929]">
                <div className="text-lg font-condensed font-black text-green-400">
                  {activeTeamLinks.length}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Team Links
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="px-5 py-3 bg-[#FF0000] hover:bg-red-700 text-white font-condensed font-black uppercase tracking-wider text-sm flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" /> + ADD OFFICIAL
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-[#222]">
          <button
            type="button"
            onClick={() => setActiveTab('head_umpires')}
            className={`px-4 py-2 text-xs font-condensed font-black uppercase tracking-wider border transition-colors flex items-center gap-2 ${
              activeTab === 'head_umpires'
                ? 'bg-[#FF0000] border-[#FF0000] text-white'
                : 'bg-[#080808] border-[#292929] text-zinc-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" /> HEAD UMPIRES ({headUmpires.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('umpires')}
            className={`px-4 py-2 text-xs font-condensed font-black uppercase tracking-wider border transition-colors flex items-center gap-2 ${
              activeTab === 'umpires'
                ? 'bg-[#FF0000] border-[#FF0000] text-white'
                : 'bg-[#080808] border-[#292929] text-zinc-400 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" /> UMPIRES / REFEREES ({umpireAccounts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('teams')}
            className={`px-4 py-2 text-xs font-condensed font-black uppercase tracking-wider border transition-colors flex items-center gap-2 ${
              activeTab === 'teams'
                ? 'bg-[#FF0000] border-[#FF0000] text-white'
                : 'bg-[#080808] border-[#292929] text-zinc-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" /> SPORTS → OFFICIATING TEAMS ({DEMO_SPORTS.length})
          </button>
        </div>

        {/* Shared 4-way Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-4">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Name Search (official, email, sport)..."
              aria-label="Name Search"
              className="w-full pl-9 pr-3 py-2 bg-[#080808] border border-[#292929] text-xs text-white focus:border-[#FF0000] outline-none"
            />
          </div>
          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            aria-label="Filter by Sport"
            className="px-3 py-2 bg-[#080808] border border-[#292929] text-xs text-white focus:border-[#FF0000] outline-none"
          >
            <option value="all">All 14 Sports</option>
            {DEMO_SPORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by Role"
            className="px-3 py-2 bg-[#080808] border border-[#292929] text-xs text-white focus:border-[#FF0000] outline-none"
          >
            <option value="all">All Roles</option>
            <option value="chief_referee">Head Umpire</option>
            <option value="umpire">Umpire</option>
            <option value="referee">Referee</option>
            <option value="scorer">Scorer</option>
            <option value="timekeeper">Timekeeper</option>
            <option value="admin">SPORTXTREME Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            aria-label="Filter by Status"
            className="px-3 py-2 bg-[#080808] border border-[#292929] text-xs text-white focus:border-[#FF0000] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* TAB 1: HEAD UMPIRES */}
      {activeTab === 'head_umpires' && (
        <div className="space-y-4">
          {filteredHeadUmpires.length === 0 ? (
            <div className="bg-[#0F0F0F] border border-[#292929] p-8 text-center text-sm text-zinc-400">
              No Head Umpires match the current filters. Click <span className="text-white font-bold">+ ADD OFFICIAL</span> to add a Head Umpire.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredHeadUmpires.map((head) => {
                const supervisedLinks = activeTeamLinks.filter((l) => l.headUmpireUserId === head.id);
                const supervisedUmpireIds = Array.from(new Set(supervisedLinks.map((l) => l.umpireUserId)));
                const headMatches = matchesByOfficial.get(head.id)?.all || [];
                const supervisedSportMatches = matches.filter((m) =>
                  (head.assignedSportIds || []).includes(m.sportId)
                );
                const isExpanded = Boolean(expandedHeadTeamIds[head.id]);
                const defaultLinkSport =
                  teamLinkSportByHead[head.id] || head.assignedSportIds?.[0] || DEMO_SPORTS[0].id;
                const eligibleSubordinatesForSport = umpireAccounts.filter(
                  (u) =>
                    u.isActive !== false &&
                    (u.assignedSportIds || []).includes(defaultLinkSport)
                );
                const selectedSubId =
                  teamLinkUmpireByHead[head.id] || eligibleSubordinatesForSport[0]?.id || '';

                return (
                  <div key={head.id} className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-condensed font-black uppercase text-white">
                            {head.name}
                          </h3>
                          <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-[#FF0000]/20 text-[#FF0000] border border-[#FF0000]">
                            HEAD UMPIRE
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider border ${
                              head.isActive !== false
                                ? 'bg-green-950/60 text-green-300 border-green-700'
                                : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                            }`}
                          >
                            {head.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3 text-zinc-500" /> {head.email}
                          </span>
                          {head.phoneNumber && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-zinc-500" /> {head.phoneNumber}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(head)}
                          className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider bg-[#080808] border border-[#292929] text-zinc-200 hover:border-white flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(head)}
                          className={`px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider border ${
                            head.isActive !== false
                              ? 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-red-500'
                              : 'bg-green-950/60 text-green-300 border-green-700 hover:bg-green-900/60'
                          }`}
                        >
                          {head.isActive !== false ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 bg-[#080808] border border-[#222]">
                        <div className="text-[10px] font-bold uppercase text-zinc-500">Assigned Sports</div>
                        <div className="text-base font-condensed font-black text-white">
                          {(head.assignedSportIds || []).length}
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#080808] border border-[#222]">
                        <div className="text-[10px] font-bold uppercase text-zinc-500">Umpires Supervised</div>
                        <div className="text-base font-condensed font-black text-white">
                          {supervisedUmpireIds.length}
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#080808] border border-[#222]">
                        <div className="text-[10px] font-bold uppercase text-zinc-500">Assigned Matches</div>
                        <div className="text-base font-condensed font-black text-white">
                          {headMatches.length}{' '}
                          <span className="text-[10px] font-sans text-zinc-500 font-normal">
                            ({supervisedSportMatches.length} sport)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Sport Authorization Pills */}
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Authorized Sports Supervision (Click to toggle)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {DEMO_SPORTS.map((sport) => {
                          const assigned = (head.assignedSportIds || []).includes(sport.id);
                          return (
                            <button
                              key={sport.id}
                              type="button"
                              onClick={() => handleToggleSport(head, sport.id)}
                              className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                                assigned
                                  ? 'bg-[#FF0000]/20 border-[#FF0000] text-white'
                                  : 'bg-[#080808] border-[#222] text-zinc-500 hover:border-zinc-500'
                              }`}
                            >
                              {sport.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Team Supervision Drawer */}
                    <div className="pt-3 border-t border-[#222]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHeadTeamIds((prev) => ({ ...prev, [head.id]: !isExpanded }))
                        }
                        className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-[#FF0000]" />
                          Assigned Umpire Team ({supervisedLinks.length} sport-links)
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {isExpanded && (
                        <div className="mt-3 space-y-3 bg-[#080808] border border-[#222] p-3">
                          {supervisedLinks.length === 0 ? (
                            <p className="text-xs text-zinc-500">
                              No subordinate umpires linked yet for {head.name}.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {supervisedLinks.map((link) => {
                                const umpire = officials.find((o) => o.id === link.umpireUserId);
                                return (
                                  <div
                                    key={`${link.umpireUserId}-${link.sportId}`}
                                    className="flex items-center justify-between text-xs px-2.5 py-1.5 bg-[#0F0F0F] border border-[#292929]"
                                  >
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-white font-bold">
                                        {umpire?.name || link.umpireUserId}
                                      </span>
                                      <span className="px-1.5 py-0.5 text-[9px] font-black uppercase bg-zinc-800 border border-zinc-400/50 text-zinc-200">
                                        UMPIRE
                                      </span>
                                      <span className="text-zinc-400">
                                        · {sportMap.get(link.sportId) || link.sportId}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleAssignHeadUmpire(link.umpireUserId, link.sportId, null)}
                                      className="text-[10px] font-bold uppercase text-red-400 hover:text-red-300"
                                    >
                                      Unlink
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Quick Link Subordinate Umpire */}
                          {(head.assignedSportIds || []).length > 0 && (
                            <div className="pt-2 border-t border-[#222] space-y-2">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Link Subordinate Umpire to {head.name}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <select
                                  value={defaultLinkSport}
                                  onChange={(e) =>
                                    setTeamLinkSportByHead((prev) => ({
                                      ...prev,
                                      [head.id]: e.target.value,
                                    }))
                                  }
                                  className="px-2 py-1.5 bg-[#0F0F0F] border border-[#292929] text-xs text-white outline-none"
                                >
                                  {(head.assignedSportIds || []).map((sid) => (
                                    <option key={sid} value={sid}>
                                      {sportMap.get(sid) || sid}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={selectedSubId}
                                  onChange={(e) =>
                                    setTeamLinkUmpireByHead((prev) => ({
                                      ...prev,
                                      [head.id]: e.target.value,
                                    }))
                                  }
                                  className="px-2 py-1.5 bg-[#0F0F0F] border border-[#292929] text-xs text-white outline-none"
                                >
                                  {eligibleSubordinatesForSport.length === 0 ? (
                                    <option value="">No active umpire in sport</option>
                                  ) : (
                                    eligibleSubordinatesForSport.map((u) => (
                                      <option key={u.id} value={u.id}>
                                        {u.name}
                                      </option>
                                    ))
                                  )}
                                </select>
                                <button
                                  type="button"
                                  disabled={!selectedSubId}
                                  onClick={() =>
                                    handleAssignHeadUmpire(selectedSubId, defaultLinkSport, head.id)
                                  }
                                  className="px-3 py-1.5 bg-[#FF0000] hover:bg-red-700 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1"
                                >
                                  <Link2 className="w-3 h-3" /> Link
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UMPIRES / REFEREES */}
      {activeTab === 'umpires' && (
        <div className="space-y-4">
          {filteredUmpires.length === 0 ? (
            <div className="bg-[#0F0F0F] border border-[#292929] p-8 text-center text-sm text-zinc-400">
              No Umpires or Referees match the current filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredUmpires.map((off) => {
                const stats = matchesByOfficial.get(off.id) || {
                  all: [],
                  upcoming: [],
                  live: [],
                  completed: [],
                };
                const myLinks = activeTeamLinks.filter((l) => l.umpireUserId === off.id);
                const isExpanded = Boolean(expandedUmpireMatchIds[off.id]);

                return (
                  <div key={off.id} className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-condensed font-black uppercase text-white">
                            {off.name}
                          </h3>
                          <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-zinc-800 text-zinc-200 border border-zinc-400/60">
                            UMPIRE{off.role !== 'umpire' ? ` · ${getRoleLabel(off.role)}` : ''}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider border ${
                              off.isActive !== false
                                ? 'bg-green-950/60 text-green-300 border-green-700'
                                : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                            }`}
                          >
                            {off.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3 text-zinc-500" /> {off.email}
                          </span>
                          {off.phoneNumber && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-zinc-500" /> {off.phoneNumber}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(off)}
                          className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider bg-[#080808] border border-[#292929] text-zinc-200 hover:border-white flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(off)}
                          className={`px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider border ${
                            off.isActive !== false
                              ? 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-red-500'
                              : 'bg-green-950/60 text-green-300 border-green-700 hover:bg-green-900/60'
                          }`}
                        >
                          {off.isActive !== false ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>

                    {/* Upcoming / Live / Completed Match Counts */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 bg-[#080808] border border-[#222]">
                        <div className="text-[10px] font-bold uppercase text-zinc-500">Upcoming</div>
                        <div className="text-base font-condensed font-black text-white">
                          {stats.upcoming.length}
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#080808] border border-[#222]">
                        <div className="text-[10px] font-bold uppercase text-zinc-500">Live</div>
                        <div className="text-base font-condensed font-black text-[#FF0000]">
                          {stats.live.length}
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#080808] border border-[#222]">
                        <div className="text-[10px] font-bold uppercase text-zinc-500">Completed</div>
                        <div className="text-base font-condensed font-black text-green-400">
                          {stats.completed.length}
                        </div>
                      </div>
                    </div>

                    {/* Assigned Categories & Operational Role Switcher */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#080808] border border-[#222] p-3">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                          Assigned Categories
                        </div>
                        <div className="text-xs text-zinc-300">
                          {(off.assignedCategoryIds || []).length === 0 ? (
                            <span className="text-zinc-400">All categories in assigned sports</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {(off.assignedCategoryIds || []).slice(0, 4).map((cid) => (
                                <span
                                  key={cid}
                                  className="px-1.5 py-0.5 text-[10px] bg-[#0F0F0F] border border-[#292929] text-zinc-200"
                                >
                                  {categoryMap.get(cid)?.name || cid}
                                </span>
                              ))}
                              {(off.assignedCategoryIds || []).length > 4 && (
                                <span className="text-[10px] text-zinc-400">
                                  +{(off.assignedCategoryIds || []).length - 4} more
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                          Operational Role
                        </label>
                        <select
                          value={off.role}
                          onChange={(e) => handleRoleChange(off, e.target.value as OfficialRole)}
                          aria-label={`Change role for ${off.name}`}
                          className="w-full px-2.5 py-1.5 bg-[#0F0F0F] border border-[#292929] text-xs text-white focus:border-[#FF0000] outline-none"
                        >
                          <option value="umpire">Umpire</option>
                          <option value="chief_referee">Head Umpire (chief_referee)</option>
                          <option value="referee">Referee</option>
                          <option value="scorer">Scorer</option>
                          <option value="timekeeper">Timekeeper</option>
                          {canGrantAdminRole && <option value="admin">SPORTXTREME Admin</option>}
                        </select>
                      </div>
                    </div>

                    {/* Assigned Sports Pills */}
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Assigned Sports (Click to toggle)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {DEMO_SPORTS.map((sport) => {
                          const assigned = (off.assignedSportIds || []).includes(sport.id);
                          return (
                            <button
                              key={sport.id}
                              type="button"
                              onClick={() => handleToggleSport(off, sport.id)}
                              className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                                assigned
                                  ? 'bg-[#FF0000]/20 border-[#FF0000] text-white'
                                  : 'bg-[#080808] border-[#222] text-zinc-500 hover:border-zinc-500'
                              }`}
                            >
                              {sport.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Reporting Head Umpire per assigned sport */}
                    {(off.assignedSportIds || []).length > 0 && (
                      <div className="bg-[#080808] border border-[#222] p-3 space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Reporting Head Umpire(s) Per Sport
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(off.assignedSportIds || []).map((sid) => {
                            const eligibleHeads = headUmpires.filter(
                              (h) => h.isActive !== false && (h.assignedSportIds || []).includes(sid)
                            );
                            const currentLink = myLinks.find((l) => l.sportId === sid);
                            return (
                              <div key={sid} className="flex items-center justify-between gap-2 text-xs">
                                <span className="text-zinc-300 font-semibold truncate">
                                  {sportMap.get(sid) || sid}:
                                </span>
                                <select
                                  value={currentLink?.headUmpireUserId || ''}
                                  onChange={(e) =>
                                    handleAssignHeadUmpire(
                                      off.id,
                                      sid,
                                      e.target.value ? e.target.value : null
                                    )
                                  }
                                  className="max-w-[170px] px-2 py-1 bg-[#0F0F0F] border border-[#292929] text-[11px] text-white outline-none"
                                >
                                  <option value="">Unassigned</option>
                                  {eligibleHeads.map((h) => (
                                    <option key={h.id} value={h.id}>
                                      {h.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Assigned Matches Viewer Drawer */}
                    <div className="pt-3 border-t border-[#222]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedUmpireMatchIds((prev) => ({ ...prev, [off.id]: !isExpanded }))
                        }
                        className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Activity className="w-3.5 h-3.5 text-[#FF0000]" />
                          View Assignments ({stats.all.length} matches)
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {isExpanded && (
                        <div className="mt-3 space-y-1.5 bg-[#080808] border border-[#222] p-3 max-h-52 overflow-y-auto">
                          {stats.all.length === 0 ? (
                            <p className="text-xs text-zinc-500">No matches currently assigned.</p>
                          ) : (
                            stats.all.map((m) => {
                              const bucket = classifyMatchBucket(m.status);
                              return (
                                <div
                                  key={m.id}
                                  className="flex items-center justify-between text-xs px-2.5 py-1.5 bg-[#0F0F0F] border border-[#292929]"
                                >
                                  <div className="min-w-0">
                                    <div className="text-white font-semibold truncate">
                                      {m.participant1.name} vs {m.participant2.name}
                                    </div>
                                    <div className="text-[10px] text-zinc-400">
                                      {sportMap.get(m.sportId) || m.sportId} · {formatChampionshipDateTime(m.scheduledTime)}
                                    </div>
                                  </div>
                                  <span
                                    className={`px-1.5 py-0.5 text-[9px] font-black uppercase border ${
                                      bucket === 'live'
                                        ? 'bg-[#FF0000]/20 text-[#FF0000] border-[#FF0000]'
                                        : bucket === 'completed'
                                        ? 'bg-green-950/60 text-green-300 border-green-700'
                                        : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                                    }`}
                                  >
                                    {bucket}
                                  </span>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Championship Admins Reference Section */}
          {filteredAdmins.length > 0 && (
            <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-condensed font-black uppercase tracking-wider text-zinc-300">
                  Championship Administrators ({filteredAdmins.length})
                </h3>
                <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Protected System Roles
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredAdmins.map((adm) => (
                  <div
                    key={adm.id}
                    className="flex items-center justify-between p-3 bg-[#080808] border border-[#222]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{adm.name}</span>
                        <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-red-950/50 text-red-300 border border-red-800">
                          {getRoleLabel(adm.role)}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">{adm.email}</div>
                    </div>
                    {adm.role !== 'super_admin' && canGrantAdminRole && (
                      <button
                        type="button"
                        onClick={() => openEditModal(adm)}
                        className="px-2.5 py-1 text-[10px] font-bold uppercase bg-[#0F0F0F] border border-[#292929] text-zinc-300 hover:border-white"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SPORTS -> OFFICIATING TEAMS */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-[#0F0F0F] border border-[#292929] px-5 py-3">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              SPORTS → OFFICIATING TEAMS DIRECTORY
            </div>
            <div className="text-xs text-zinc-400">
              Showing {sportTeamDirectory.length} sports · Championship Live Matches: <span className="text-[#FF0000] font-bold">{activeLiveCount}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {sportTeamDirectory.map(({ sport, heads, umpires, unassignedCount, liveCount }) => (
              <div key={sport.id} className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#222]">
                  <div>
                    <h3 className="text-lg font-condensed font-black uppercase tracking-wider text-white">
                      {sport.name}
                    </h3>
                    <div className="text-[11px] text-zinc-500">
                      {sport.code} · {sport.eventCategoryIds.length} Categories
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 text-[10px] font-black uppercase bg-amber-950/50 border border-amber-700/70 text-amber-300">
                      UNASSIGNED MATCHES: {unassignedCount}
                    </span>
                    <span className="px-2.5 py-1 text-[10px] font-black uppercase bg-[#FF0000]/20 border border-[#FF0000] text-[#FF0000]">
                      LIVE MATCHES: {liveCount}
                    </span>
                  </div>
                </div>

                {/* HEAD UMPIRE(S) */}
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    HEAD UMPIRE(S) ({heads.length})
                  </div>
                  {heads.length === 0 ? (
                    <div className="text-xs text-zinc-500 italic">No Head Umpire assigned.</div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {heads.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#080808] border border-[#292929]"
                        >
                          <span className="text-xs font-bold text-white">{h.name}</span>
                          <span className="px-1.5 py-0.5 text-[9px] font-black uppercase bg-[#FF0000]/20 text-[#FF0000] border border-[#FF0000]">
                            HEAD UMPIRE
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[9px] font-black uppercase border ${
                              h.isActive !== false
                                ? 'bg-green-950/60 text-green-300 border-green-700'
                                : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                            }`}
                          >
                            {h.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* ASSIGNED UMPIRES */}
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    ASSIGNED UMPIRES ({umpires.length})
                  </div>
                  {umpires.length === 0 ? (
                    <div className="text-xs text-zinc-500 italic">No assigned umpires yet.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {umpires.map((u) => {
                        const supLink = activeTeamLinks.find(
                          (l) => l.umpireUserId === u.id && l.sportId === sport.id
                        );
                        const supervisorName = supLink
                          ? officials.find((o) => o.id === supLink.headUmpireUserId)?.name
                          : undefined;
                        return (
                          <div
                            key={u.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-[#080808] border border-[#222]"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-white">{u.name}</span>
                              <span className="px-1.5 py-0.5 text-[9px] font-black uppercase bg-zinc-800 text-zinc-200 border border-zinc-400/60">
                                UMPIRE
                              </span>
                              <span
                                className={`px-1.5 py-0.5 text-[9px] font-black uppercase border ${
                                  u.isActive !== false
                                    ? 'bg-green-950/60 text-green-300 border-green-700'
                                    : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                                }`}
                              >
                                {u.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            </div>
                            {supervisorName && (
                              <span className="text-[10px] text-zinc-400">
                                Reports to: <span className="text-zinc-200">{supervisorName}</span>
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      </>
      )}

      {/* ADD / EDIT OFFICIAL MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0F0F0F] border border-[#292929] w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#222] pb-4">
              <div>
                <h3 className="text-xl font-condensed font-black uppercase tracking-wider text-white">
                  {editingOfficial ? `EDIT OFFICIAL · ${editingOfficial.name}` : 'ADD NEW OFFICIAL LOGIN'}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {isLiveMode()
                    ? 'Automatic account provisioning — creates or links Supabase Auth logins securely on the server with role and sport permissions.'
                    : 'Demo Mode simulation — saves immediately into championship store with full authorization rules.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOneTimeCredentials(null);
                  setIsModalOpen(false);
                }}
                className="p-1.5 text-zinc-400 hover:text-white border border-transparent hover:border-[#292929]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="p-3 bg-red-950/60 border border-red-700 text-red-200 text-xs flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF0000]" />
                  <span>{modalError}</span>
                </div>
                {!editingOfficial && (
                  <button
                    type="submit"
                    onClick={(ev) => void handleModalSubmit(ev)}
                    disabled={isSubmitting}
                    className="px-2.5 py-1 bg-[#FF0000] hover:bg-red-700 disabled:bg-zinc-800 text-white text-[10px] font-black uppercase tracking-wider shrink-0"
                  >
                    Retry Provisioning
                  </button>
                )}
              </div>
            )}

            {oneTimeCredentials ? (
              <div className="bg-[#080808] border border-green-700/70 p-5 space-y-4">
                <div className="flex items-center gap-2 text-green-300 font-condensed font-black uppercase text-lg">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  {oneTimeCredentials.temporaryPassword || oneTimeCredentials.manualPasswordUsed
                    ? 'LOGIN CREATED SUCCESSFULLY'
                    : 'EXISTING OFFICIAL ACCOUNT LINKED'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#0F0F0F] border border-[#292929] p-4">
                  <div>
                    <div className="text-zinc-500 uppercase font-bold">Official Name</div>
                    <div className="text-white font-bold mt-0.5">{oneTimeCredentials.name}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 uppercase font-bold">Email Login</div>
                    <div className="text-white font-mono mt-0.5">{oneTimeCredentials.email}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 uppercase font-bold">Role</div>
                    <div className="text-white font-bold mt-0.5">{oneTimeCredentials.roleLabel}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 uppercase font-bold">Authorized Sports</div>
                    <div className="text-white mt-0.5">{oneTimeCredentials.sportsLabel}</div>
                  </div>
                </div>

                {oneTimeCredentials.temporaryPassword ? (
                  <div className="bg-amber-950/40 border border-amber-600/60 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Generated Temporary Password (Shown Once — Copy Now)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="px-2.5 py-1 bg-[#080808] border border-[#292929] text-zinc-200 text-[10px] font-bold uppercase flex items-center gap-1"
                        >
                          {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {showPassword ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const text = `SPORTXTREME Officials Login\nEmail: ${oneTimeCredentials.email}\nTemporary Password: ${oneTimeCredentials.temporaryPassword}\nNote: You will be required to set a new password on first login.`;
                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                              void navigator.clipboard.writeText(text);
                              onNotify('Copied login credentials to clipboard.', 'success');
                            }
                          }}
                          className="px-3 py-1 bg-[#FF0000] hover:bg-red-700 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> Copy Credentials
                        </button>
                      </div>
                    </div>
                    <div className="px-3 py-2 bg-[#080808] border border-[#292929] font-mono text-base font-bold text-white select-all">
                      {showPassword
                        ? oneTimeCredentials.temporaryPassword
                        : '•'.repeat(oneTimeCredentials.temporaryPassword.length)}
                    </div>
                    <p className="text-[11px] text-amber-200/90">
                      Share securely with the official. On first sign-in at the Officials Login page, they will be required to set a new personal password.
                    </p>
                  </div>
                ) : oneTimeCredentials.manualPasswordUsed ? (
                  <div className="p-3 bg-green-950/30 border border-green-700/60 text-xs text-green-200">
                    Manual password configured and active immediately on Officials Login (not stored in logs). The official will be prompted to update their password on first sign-in.
                  </div>
                ) : (
                  <div className="p-3 bg-[#0F0F0F] border border-[#292929] text-xs text-zinc-300">
                    {oneTimeCredentials.recoveryNote ||
                      'Existing Auth account recovered/linked without deleting user or overwriting its password. Official may sign in normally or reset via Password Recovery.'}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOneTimeCredentials(null);
                      setFormManualPassword('');
                      setFormConfirmPassword('');
                      setShowPassword(false);
                      setIsModalOpen(false);
                    }}
                    className="px-6 py-2 bg-[#FF0000] hover:bg-red-700 text-white font-condensed font-black uppercase tracking-wider text-sm"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
            <form onSubmit={handleModalSubmit} className="space-y-4">
              {isLiveMode() && !editingOfficial && (
                <div className="px-3.5 py-2.5 bg-[#080808] border border-[#222] text-xs text-zinc-400">
                  Accounts are provisioned automatically on the server: new emails receive a temporary password, and existing accounts are safely linked without overwriting passwords.
                </div>
              )}

              {/* Primary Identity Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Vikram Deshmukh"
                    className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="official@sportxtreme.in"
                    className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      Role *
                    </label>
                    <select
                      value={formRole}
                      disabled={headUmpireMode || editingOfficial?.role === 'super_admin'}
                      onChange={(e) => setFormRole(e.target.value as OfficialRole)}
                      className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none disabled:opacity-60"
                    >
                      {headUmpireMode ? (
                        <option value="umpire">Umpire</option>
                      ) : (
                        <>
                          <option value="chief_referee">Head Umpire</option>
                          <option value="umpire">Umpire</option>
                          <option value="referee">Referee</option>
                          <option value="scorer">Scorer</option>
                          <option value="timekeeper">Timekeeper</option>
                          {canGrantAdminRole && <option value="admin">SPORTXTREME Admin</option>}
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      Status
                    </label>
                    <select
                      value={formIsActive ? 'active' : 'inactive'}
                      disabled={editingOfficial?.role === 'super_admin'}
                      onChange={(e) => setFormIsActive(e.target.value === 'active')}
                      className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none disabled:opacity-60"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Federation / Certification
                </label>
                <input
                  type="text"
                  value={formFederation}
                  onChange={(e) => setFormFederation(e.target.value)}
                  className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-xs text-white focus:border-[#FF0000] outline-none"
                />
              </div>

              {!editingOfficial && (
                <div className="bg-[#080808] border border-[#222] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#FF0000]" /> Temporary Password
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPasswordMode('auto');
                          setFormManualPassword('');
                          setFormConfirmPassword('');
                        }}
                        className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                          passwordMode === 'auto'
                            ? 'bg-[#FF0000] border-[#FF0000] text-white'
                            : 'bg-[#0F0F0F] border-[#292929] text-zinc-400 hover:text-white'
                        }`}
                      >
                        Auto-Generate Password
                      </button>
                      <button
                        type="button"
                        onClick={() => setPasswordMode('manual')}
                        className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                          passwordMode === 'manual'
                            ? 'bg-[#FF0000] border-[#FF0000] text-white'
                            : 'bg-[#0F0F0F] border-[#292929] text-zinc-400 hover:text-white'
                        }`}
                      >
                        Set Password Manually
                      </button>
                    </div>
                  </div>

                  {passwordMode === 'auto' ? (
                    <p className="text-xs text-zinc-400">
                      A strong temporary password will be auto-generated securely on creation for new accounts (existing accounts keep their current password).
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-zinc-400">
                          Minimum 12 characters with uppercase, lowercase, and a number or symbol (used only for new accounts).
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="text-[10px] font-bold uppercase text-zinc-300 hover:text-white inline-flex items-center gap-1"
                        >
                          {showPassword ? (
                            <>
                              <EyeOff className="w-3 h-3" /> Hide
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" /> Show
                            </>
                          )}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                            Password *
                          </label>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={12}
                            value={formManualPassword}
                            onChange={(e) => setFormManualPassword(e.target.value)}
                            placeholder="Minimum 12 strong characters"
                            autoComplete="new-password"
                            className="w-full px-3 py-2 bg-[#0F0F0F] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                            Confirm Password *
                          </label>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={12}
                            value={formConfirmPassword}
                            onChange={(e) => setFormConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            autoComplete="new-password"
                            className="w-full px-3 py-2 bg-[#0F0F0F] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Multi-select Assigned Sports */}
              <div className="bg-[#080808] border border-[#222] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Assigned Sport(s) — Multi-Select ({formSports.length}/{allowedSportsForModal.length})
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormSports(allowedSportsForModal.map((s) => s.id))}
                      className="text-[10px] font-bold uppercase text-zinc-400 hover:text-white"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSports([]);
                        setFormCategories([]);
                        setFormHeadBySport({});
                      }}
                      className="text-[10px] font-bold uppercase text-zinc-500 hover:text-red-400"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allowedSportsForModal.map((sport) => {
                    const selected = formSports.includes(sport.id);
                    return (
                      <button
                        key={sport.id}
                        type="button"
                        onClick={() => toggleFormSport(sport.id)}
                        className={`px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider border transition-colors ${
                          selected
                            ? 'bg-[#FF0000] border-[#FF0000] text-white'
                            : 'bg-[#0F0F0F] border-[#292929] text-zinc-400 hover:border-zinc-500'
                        }`}
                      >
                        {sport.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Assigned Categories */}
              {availableFormCategories.length > 0 && (
                <div className="bg-[#080808] border border-[#222] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Assigned Categories (Optional — leave unchecked for all categories)
                    </label>
                    {formCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFormCategories([])}
                        className="text-[10px] font-bold uppercase text-zinc-500 hover:text-white"
                      >
                        Reset to All
                      </button>
                    )}
                  </div>
                  <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5 pr-1">
                    {availableFormCategories.map((cat) => {
                      const selected = formCategories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleFormCategory(cat.id)}
                          className={`px-2 py-1 text-[10px] font-semibold border transition-colors ${
                            selected
                              ? 'bg-red-950/60 border-[#FF0000] text-white'
                              : 'bg-[#0F0F0F] border-[#292929] text-zinc-400 hover:border-zinc-500'
                          }`}
                        >
                          {sportMap.get(cat.sportId)}: {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional Reporting Head Umpire per sport (when creating/editing an Umpire) */}
              {UMPIRE_OPERATIONAL_ROLES.includes(formRole) && formSports.length > 0 && (
                <div className="bg-[#080808] border border-[#222] p-3.5 space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Reporting Head Umpire(s) Per Sport (Optional)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {formSports.map((sid) => {
                      const eligibleHeads = headUmpires.filter(
                        (h) => h.isActive !== false && (h.assignedSportIds || []).includes(sid)
                      );
                      return (
                        <div key={sid} className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-zinc-300 font-semibold truncate">
                            {sportMap.get(sid) || sid}:
                          </span>
                          <select
                            value={formHeadBySport[sid] || ''}
                            onChange={(e) =>
                              setFormHeadBySport((prev) => ({
                                ...prev,
                                [sid]: e.target.value,
                              }))
                            }
                            className="max-w-[180px] px-2 py-1.5 bg-[#0F0F0F] border border-[#292929] text-xs text-white outline-none"
                          >
                            <option value="">None / Direct</option>
                            {eligibleHeads.map((h) => (
                              <option key={h.id} value={h.id}>
                                {h.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#222]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-[#080808] border border-[#292929] text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-[#FF0000] hover:bg-red-700 disabled:bg-zinc-800 text-white font-condensed font-black uppercase tracking-wider text-sm flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isSubmitting
                    ? 'Creating...'
                    : editingOfficial
                    ? 'Save Changes'
                    : 'CREATE LOGIN'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
