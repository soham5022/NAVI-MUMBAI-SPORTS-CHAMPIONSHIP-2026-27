// ============================================================================
// SPORTXTREME EVENTS — Selective Real-Time Synchronization Service
// Connects all browsers/devices via Supabase Realtime in Live Mode without
// silently degrading to local Demo storage on failures.
// ============================================================================

import { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabase';
import { isLiveMode } from '../config/app-mode';
import { useChampionshipStore } from '../store/useChampionshipStore';
import { AuthService } from './auth.service';
import { SupabaseDataService } from './supabaseData.service';

export type RealtimeConnectionStatus = 'connected' | 'reconnecting' | 'offline' | 'saving' | 'error';

type StatusListener = (status: RealtimeConnectionStatus) => void;

export class RealtimeService {
  private static channel: RealtimeChannel | null = null;
  private static statusListeners: Set<StatusListener> = new Set();
  private static currentStatus: RealtimeConnectionStatus = 'connected';
  private static broadcastChannel: BroadcastChannel | null = null;
  private static lastSyncTimestamp: string = new Date().toISOString();
  private static initialized = false;
  private static subscriberCount = 0;

  public static addStatusListener(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.currentStatus);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public static getStatus(): RealtimeConnectionStatus {
    return this.currentStatus;
  }

  public static getLastSyncTimestamp(): string {
    return this.lastSyncTimestamp;
  }

  private static setStatus(status: RealtimeConnectionStatus): void {
    this.currentStatus = status;
    this.statusListeners.forEach((fn) => fn(status));
  }

  private static markSynced(): void {
    this.lastSyncTimestamp = new Date().toISOString();
  }

  private static onOnline = () => {
    this.handleNetworkChange(true);
  };

  private static onOffline = () => {
    this.handleNetworkChange(false);
  };

  /**
   * Initializes selective real-time subscriptions across Live PostgreSQL tables
   */
  public static init(): () => void {
    this.subscriberCount += 1;

    if (this.initialized) {
      return () => {
        this.subscriberCount = Math.max(0, this.subscriberCount - 1);
        if (this.subscriberCount === 0) {
          this.cleanup();
        }
      };
    }

    this.initialized = true;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.onOnline);
      window.addEventListener('offline', this.onOffline);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        this.setStatus('offline');
      }
    }

    if (isLiveMode()) {
      const supabase = getSupabaseClient();
      if (!supabase) {
        this.setStatus('error');
        return () => {
          this.subscriberCount = Math.max(0, this.subscriberCount - 1);
          if (this.subscriberCount === 0) this.cleanup();
        };
      }

      this.setStatus('reconnecting');

      this.channel = supabase
        .channel('public:sportxtreme_live_operations')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'match_scores' },
          (payload) => {
            const newRecord = payload.new as any;
            if (newRecord?.match_id) {
              useChampionshipStore
                .getState()
                .applyRealtimeMatchScore(
                  newRecord.match_id,
                  newRecord.score_state,
                  newRecord.score_version,
                  'Supabase Realtime'
                );
              this.markSynced();
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'matches' },
          (payload) => {
            const newMatch = payload.new as any;
            if (!newMatch?.id) return;

            if (payload.eventType === 'INSERT') {
              void SupabaseDataService.refreshMatchById(newMatch.id);
              this.markSynced();
              return;
            }

            const existingInStore = useChampionshipStore.getState().getMatch(newMatch.id);
            if (!existingInStore) {
              void SupabaseDataService.refreshMatchById(newMatch.id);
              this.markSynced();
              return;
            }

            useChampionshipStore.getState().applyRealtimeMatchRow({
              id: newMatch.id,
              status: newMatch.status,
              isFeatured: newMatch.is_featured,
              featuredRank: newMatch.featured_rank ?? null,
              featuredAt: newMatch.featured_at ?? null,
              featuredBy: newMatch.featured_by ?? null,
              scheduledTime: newMatch.scheduled_start || undefined,
              venueId: newMatch.venue_id || undefined,
              courtCourtNumber: newMatch.court_number || undefined,
              winnerId: newMatch.winner_participant_id || undefined,
              resultType: newMatch.result_type || undefined,
              cancellationReason: newMatch.cancellation_reason || undefined,
            });
            this.markSynced();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'match_participants' },
          (payload) => {
            const row = (payload.new || payload.old) as any;
            if (row?.match_id) {
              void SupabaseDataService.refreshMatchById(row.match_id);
              this.markSynced();
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'score_events' },
          (payload) => {
            const ev = payload.new as any;
            if (ev?.match_id) {
              void SupabaseDataService.refreshMatchById(ev.match_id);
              this.markSynced();
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'match_results' },
          (payload) => {
            const row = payload.new as any;
            if (row?.match_id) {
              void SupabaseDataService.refreshMatchById(row.match_id);
              this.markSynced();
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'knockout_brackets' },
          (payload) => {
            const bracketRow = payload.new as any;
            if (bracketRow?.event_id && bracketRow?.bracket_snapshot?.rounds) {
              const catCode = SupabaseDataService.resolveCategoryCode(bracketRow.event_id);
              useChampionshipStore
                .getState()
                .applyRealtimeBracketSnapshot(catCode, bracketRow.bracket_snapshot);
              this.markSynced();
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'match_assignments' },
          (payload) => {
            const row = (payload.new || payload.old) as any;
            if (row?.match_id) {
              void SupabaseDataService.refreshMatchById(row.match_id);
            }
            void AuthService.refreshLiveOfficialProfile();
            void SupabaseDataService.refreshOfficialsDirectory().catch(() => {});
            this.markSynced();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'umpire_sport_assignments' },
          () => {
            void AuthService.refreshLiveOfficialProfile();
            void SupabaseDataService.refreshOfficialsDirectory().catch(() => {});
            this.markSynced();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'umpire_category_assignments' },
          () => {
            void AuthService.refreshLiveOfficialProfile();
            void SupabaseDataService.refreshOfficialsDirectory().catch(() => {});
            this.markSynced();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'profiles' },
          () => {
            void AuthService.refreshLiveOfficialProfile();
            void SupabaseDataService.refreshOfficialsDirectory().catch(() => {});
            this.markSynced();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'head_umpire_team_assignments' },
          () => {
            void AuthService.refreshLiveOfficialProfile();
            void SupabaseDataService.refreshOfficialsDirectory().catch(() => {});
            this.markSynced();
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            this.markSynced();
            this.setStatus('connected');
          } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
            this.setStatus('error');
          } else if (status === 'TIMED_OUT') {
            this.setStatus('reconnecting');
          }
        });
    } else {
      // Explicit Demo Mode ONLY: Multi-tab BroadcastChannel listener
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this.broadcastChannel = new BroadcastChannel('sportxtreme_sync_channel');
          this.broadcastChannel.onmessage = (event) => {
            const data = event.data;
            if (data?.type === 'SCORE_UPDATE' && data.matchId) {
              useChampionshipStore
                .getState()
                .applyRealtimeMatchScore(
                  data.matchId,
                  data.scoreState,
                  data.scoreVersion,
                  data.actor || 'Cross-Tab Sync'
                );
              this.markSynced();
            } else if (data?.type === 'STATUS_UPDATE' && data.matchId) {
              useChampionshipStore.getState().applyRealtimeMatchRow({
                id: data.matchId,
                status: data.status,
              });
              this.markSynced();
            }
          };
        }
      } catch {
        // Ignore unavailable BroadcastChannel
      }
      this.markSynced();
      this.setStatus('connected');
    }

    return () => {
      this.subscriberCount = Math.max(0, this.subscriberCount - 1);
      if (this.subscriberCount === 0) {
        this.cleanup();
      }
    };
  }

  /**
   * Re-fetches authoritative full PostgreSQL snapshot after network recovery in Live Mode
   */
  public static async syncAuthoritativeSnapshot(): Promise<void> {
    if (!isLiveMode()) {
      this.markSynced();
      this.setStatus('connected');
      return;
    }

    this.setStatus('reconnecting');
    try {
      await SupabaseDataService.bootstrapLiveChampionship();
      this.markSynced();
      this.setStatus('connected');
    } catch {
      this.setStatus('error');
    }
  }

  private static handleNetworkChange(isOnline: boolean): void {
    if (!isOnline) {
      this.setStatus('offline');
    } else {
      this.setStatus('reconnecting');
      void this.syncAuthoritativeSnapshot();
    }
  }

  public static broadcastDemoEvent(payload: any): void {
    if (isLiveMode()) return;
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(payload);
      } catch {
        // ignore
      }
    }
  }

  public static cleanup(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.onOnline);
      window.removeEventListener('offline', this.onOffline);
    }
    if (this.channel) {
      const supabase = getSupabaseClient();
      if (supabase) {
        supabase.removeChannel(this.channel);
      }
      this.channel = null;
    }
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    this.initialized = false;
  }
}
