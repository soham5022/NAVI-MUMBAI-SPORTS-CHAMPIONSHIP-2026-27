// ============================================================================
// SPORTXTREME EVENTS — Score Correction Modal
// ============================================================================

import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ScoreCorrectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string, notes?: string) => void;
  currentSummary?: string;
}

export const ScoreCorrectionModal: React.FC<ScoreCorrectionModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  currentSummary,
}) => {
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || reason.trim().length < 5) {
      setError('A valid correction reason of at least 5 characters is required.');
      return;
    }
    setError('');
    onSubmit(reason.trim(), notes.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in font-sans">
      <div className="relative w-full max-w-md bg-[#101010] border border-[#292929] rounded-xl p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#292929]">
          <div className="flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-bold text-white text-base">Authorized Score Correction</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#71717A] hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current State Info */}
        {currentSummary && (
          <div className="p-3 bg-[#171717] rounded border border-[#292929] text-xs font-mono text-[#A1A1AA]">
            <span>Current Recorded State: </span>
            <strong className="text-white">{currentSummary}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-[#A1A1AA] tracking-wider block">
              Official Correction Reason *
            </label>
            <input
              type="text"
              placeholder="e.g. Umpire overturned line call on point 14"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 bg-[#1C1C1C] border border-[#292929] focus:border-amber-400 rounded-lg text-sm text-white focus:outline-none font-sans"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase text-[#A1A1AA] tracking-wider block">
              Supplementary Technical Notes (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Provide context for tournament committee and audit log..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-[#1C1C1C] border border-[#292929] focus:border-amber-400 rounded-lg text-sm text-white focus:outline-none font-sans"
            />
          </div>

          {error && <p className="text-xs text-red-400 font-mono">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#292929]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#1C1C1C] hover:bg-[#262626] text-[#A1A1AA] rounded-lg text-xs font-mono uppercase"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-lg text-xs font-mono uppercase tracking-wider"
            >
              Submit Official Correction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
