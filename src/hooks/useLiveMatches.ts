// ============================================================================
// SPORTXTREME EVENTS — useLiveMatches Hook
// ============================================================================

import { useEffect, useMemo, useState } from 'react';
import { useChampionshipStore } from '../store/useChampionshipStore';
import { RealtimeService } from '../services/realtime.service';
import { Match } from '../types';

export interface UseLiveMatchesOptions {
  sportId?: string;
  venueId?: string;
  searchQuery?: string;
  status?: 'all' | 'live' | 'upcoming' | 'completed';
}

export const useLiveMatches = (options: UseLiveMatchesOptions = {}) => {
  const matches = useChampionshipStore((state) => state.matches);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());

  useEffect(() => {
    const cleanup = RealtimeService.init();
    return () => cleanup();
  }, []);

  useEffect(() => {
    setLastSyncTime(new Date());
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (options.sportId && options.sportId !== 'all' && m.sportId !== options.sportId) {
        return false;
      }
      if (options.venueId && options.venueId !== 'all' && m.venueId !== options.venueId) {
        return false;
      }
      if (options.status && options.status !== 'all') {
        if (options.status === 'live' && m.status !== 'live' && m.status !== 'paused') return false;
        if (options.status === 'upcoming' && m.status !== 'upcoming') return false;
        if (options.status === 'completed' && m.status !== 'completed') return false;
      }
      if (options.searchQuery && options.searchQuery.trim()) {
        const query = options.searchQuery.toLowerCase();
        const p1Match = m.participant1.name.toLowerCase().includes(query);
        const p2Match = m.participant2.name.toLowerCase().includes(query);
        const codeMatch = (m.matchNumber || '').toLowerCase().includes(query);
        const catMatch = m.categoryId.toLowerCase().includes(query);
        if (!p1Match && !p2Match && !codeMatch && !catMatch) return false;
      }
      return true;
    });
  }, [matches, options.sportId, options.venueId, options.status, options.searchQuery]);

  const liveMatches = useMemo(() => matches.filter((m) => m.status === 'live' || m.status === 'paused'), [matches]);
  const upcomingMatches = useMemo(() => matches.filter((m) => m.status === 'upcoming'), [matches]);
  const completedMatches = useMemo(() => matches.filter((m) => m.status === 'completed'), [matches]);

  return {
    allMatches: matches,
    filteredMatches,
    liveMatches,
    upcomingMatches,
    completedMatches,
    liveCount: liveMatches.length,
    lastSyncTime,
  };
};
