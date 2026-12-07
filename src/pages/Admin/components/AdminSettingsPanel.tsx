// ============================================================================
// SPORTXTREME EVENTS — Master Admin: Settings, Announcements & Rule Books
// ============================================================================

import React, { useState } from 'react';
import { Settings, Megaphone, BookOpen, RefreshCw, Trash2 } from 'lucide-react';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../../data/sports';
import { isLiveMode } from '../../../config/app-mode';
import { SupabaseDataService } from '../../../services/supabaseData.service';

interface AdminSettingsPanelProps {
  onNotify: (msg: string) => void;
}

export const AdminSettingsPanel: React.FC<AdminSettingsPanelProps> = ({ onNotify }) => {
  const settings = useChampionshipStore((s) => s.championshipSettings);
  const announcements = useChampionshipStore((s) => s.announcements);
  const ruleBooks = useChampionshipStore((s) => s.ruleBooks);
  const updateChampionshipSettings = useChampionshipStore(
    (s) => s.updateChampionshipSettings
  );
  const addAnnouncement = useChampionshipStore((s) => s.addAnnouncement);
  const deleteAnnouncement = useChampionshipStore((s) => s.deleteAnnouncement);
  const addRuleBook = useChampionshipStore((s) => s.addRuleBook);
  const resetAllData = useChampionshipStore((s) => s.resetAllData);

  const [name, setName] = useState(settings.name);
  const [displayDates, setDisplayDates] = useState(settings.displayDates);
  const [registrationUrl, setRegistrationUrl] = useState(settings.registrationUrl);
  const [tagline, setTagline] = useState(settings.tagline);

  // Announcement Form
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annPriority, setAnnPriority] = useState<'normal' | 'high' | 'urgent'>('normal');

  // Rulebook Form
  const [rbTitle, setRbTitle] = useState('');
  const [rbSportId, setRbSportId] = useState('badminton');
  const [rbUrl, setRbUrl] = useState('');

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLiveMode()) {
      try {
        await SupabaseDataService.updateChampionshipSettingsLive({
          name,
          displayDates,
          registrationUrl,
          tagline,
        });
        onNotify('Updated championship branding & portal settings in PostgreSQL.');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to save settings in PostgreSQL.');
      }
      return;
    }

    updateChampionshipSettings({
      name,
      displayDates,
      registrationUrl,
      tagline,
    });
    onNotify('Updated championship branding & portal settings.');
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;
    if (isLiveMode()) {
      try {
        await SupabaseDataService.upsertAnnouncementLive({
          title: annTitle,
          content: annContent,
          badgeText: 'Official Update',
          isUrgent: annPriority === 'urgent',
        });
        onNotify(`Published announcement "${annTitle}" to PostgreSQL.`);
        setAnnTitle('');
        setAnnContent('');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to publish announcement in PostgreSQL.');
      }
      return;
    }
    addAnnouncement({
      title: annTitle,
      content: annContent,
      priority: annPriority,
      category: 'Important Notice',
      date: new Date().toISOString().slice(0, 10),
      badge: 'Official Update',
    });
    onNotify(`Published announcement: ${annTitle}`);
    setAnnTitle('');
    setAnnContent('');
  };

  const handleAddRuleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rbTitle.trim() || !rbUrl.trim()) return;
    const sportName = DEMO_SPORTS.find((s) => s.id === rbSportId)?.name || 'General Championship';
    if (isLiveMode()) {
      if (!rbSportId) {
        onNotify('Select a sport for this Rule Book in Live Mode (required by schema).');
        return;
      }
      try {
        await SupabaseDataService.upsertRuleBookLive({
          sportId: rbSportId,
          title: rbTitle,
          documentUrl: rbUrl,
          version: '2026–27 Official',
          fileSizeText: '1.5 MB',
        });
        onNotify(`Added rule book "${rbTitle}" to PostgreSQL.`);
        setRbTitle('');
        setRbUrl('');
      } catch (err: any) {
        onNotify(err?.message || 'Failed to save rule book in PostgreSQL.');
      }
      return;
    }
    addRuleBook({
      title: rbTitle,
      sportId: rbSportId || undefined,
      sportName,
      category: sportName,
      version: '2026–27 Official',
      lastUpdated: new Date().toLocaleDateString(),
      fileSize: '1.5 MB',
      pdfUrl: rbUrl,
      description: `Published official regulations for ${sportName}.`,
      keyHighlights: ['Verified by SPORTXTREME Technical Committee'],
    });
    onNotify(`Added rule book: ${rbTitle}`);
    setRbTitle('');
    setRbUrl('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-condensed font-black uppercase text-white">
          Championship Configuration, Rule Books &amp; Broadcast Notices
        </h2>
        <p className="text-xs text-[#A1A1AA]">
          Configure championship title, official dates, registration link, announcements, and downloadable technical handbooks.
        </p>
      </div>

      {/* Mode Banner */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-mono uppercase text-[#FF0000] font-bold">
            Active Environment: {isLiveMode() ? 'LIVE SUPABASE BACKEND' : 'CLIENT DEMO WORKSPACE'}
          </span>
          <p className="text-[#A1A1AA] mt-0.5">
            {isLiveMode()
              ? 'Connected to PostgreSQL + RLS + Supabase Realtime.'
              : 'Running interactive in-browser persistence (set VITE_APP_MODE=live with Supabase keys for production DB).'}
          </p>
        </div>
        {!isLiveMode() && (
          <button
            type="button"
            onClick={() => {
              resetAllData();
              onNotify('Demo state reset to initial championship configuration.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-xs font-bold uppercase text-white"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#FF0000]" />
            Reset Demo Data
          </button>
        )}
      </div>

      {/* Championship Branding Form */}
      <form onSubmit={handleSaveSettings} className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4 text-xs">
        <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
          <Settings className="w-4 h-4 text-[#FF0000]" />
          <span>Championship Title, Dates &amp; Registration Link</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-mono text-[#A1A1AA] mb-1">Championship Title</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block font-mono text-[#A1A1AA] mb-1">Championship Dates</label>
            <input
              type="text"
              required
              value={displayDates}
              onChange={(e) => setDisplayDates(e.target.value)}
              className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block font-mono text-[#A1A1AA] mb-1">External Registration URL</label>
            <input
              type="text"
              placeholder="Pending Official Release"
              value={registrationUrl}
              onChange={(e) => setRegistrationUrl(e.target.value)}
              className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block font-mono text-[#A1A1AA] mb-1">Brand Tagline</label>
            <input
              type="text"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase tracking-wider"
        >
          Save Championship Settings
        </button>
      </form>

      {/* Announcements & Rule Books */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <Megaphone className="w-4 h-4 text-[#FF0000]" />
            <span>Announcements ({announcements.length})</span>
          </div>

          <form onSubmit={handleAddAnnouncement} className="space-y-2.5">
            <input
              type="text"
              placeholder="Announcement Title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
            <textarea
              rows={2}
              placeholder="Notice message for teams, athletes, and spectators..."
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
            <div className="flex gap-2">
              <select
                value={annPriority}
                onChange={(e) => setAnnPriority(e.target.value as 'normal' | 'high' | 'urgent')}
                className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              >
                <option value="normal">Normal Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent Notice</option>
              </select>
              <button
                type="submit"
                className="flex-1 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase"
              >
                Publish Notice
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-2.5 bg-[#080808] border border-[#222222] flex items-start justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-white">{a.title}</div>
                  <div className="text-[11px] text-[#71717A]">{a.date} • {a.priority.toUpperCase()}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (isLiveMode()) {
                      try {
                        await SupabaseDataService.deleteAnnouncementLive(a.id);
                        onNotify('Removed announcement from PostgreSQL.');
                      } catch (err: any) {
                        onNotify(err?.message || 'Failed to remove announcement from PostgreSQL.');
                      }
                      return;
                    }
                    deleteAnnouncement(a.id);
                  }}
                  className="text-[#71717A] hover:text-red-400 p-1"
                  aria-label="Delete announcement"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <BookOpen className="w-4 h-4 text-[#FF0000]" />
            <span>Rule Book Library ({ruleBooks.length})</span>
          </div>

          <form onSubmit={handleAddRuleBook} className="space-y-2.5">
            <input
              type="text"
              placeholder="Rule Book Document Title"
              value={rbTitle}
              onChange={(e) => setRbTitle(e.target.value)}
              className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
            <div className="flex gap-2">
              <select
                value={rbSportId}
                onChange={(e) => setRbSportId(e.target.value)}
                className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              >
                <option value="">General Championship</option>
                {DEMO_SPORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="/documents/rulebook.pdf"
                value={rbUrl}
                onChange={(e) => setRbUrl(e.target.value)}
                className="flex-1 bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 bg-[#1D1D1D] hover:bg-[#2A2A2A] border border-[#383838] text-white font-black uppercase"
            >
              Add Rule Book Entry
            </button>
          </form>

          <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
            {ruleBooks.map((rb) => (
              <div key={rb.id} className="p-2.5 bg-[#080808] border border-[#222222]">
                <div className="font-bold text-white">{rb.title}</div>
                <div className="text-[11px] text-[#71717A] font-mono">
                  {rb.sportName} • {rb.version}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
