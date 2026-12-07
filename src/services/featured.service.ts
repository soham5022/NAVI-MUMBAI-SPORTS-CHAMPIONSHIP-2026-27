// ============================================================================
// SPORTXTREME EVENTS — Master Admin Featured Match Priority Service
// Strictly enforces Super Admin authorization & Supabase RPC sync in Live Mode
// Never silently falls back to Demo Mode if Supabase is unavailable.
// ============================================================================

import { isLiveMode } from '../config/app-mode';
import { requireSupabaseClient } from '../lib/supabase';
import { useChampionshipStore } from '../store/useChampionshipStore';
import { AuthService } from './auth.service';
import { SupabaseDataService } from './supabaseData.service';

export class FeaturedService {
  private static assertMasterAdmin() {
    const official = AuthService.getCurrentOfficial();
    if (!official || official.isActive === false || official.role !== 'super_admin') {
      throw new Error(
        'UNAUTHORIZED: Only an authenticated Master Admin can modify featured match showcase selection.'
      );
    }
    return official;
  }

  public static async featureMatch(matchId: string): Promise<{ ok: boolean; message: string }> {
    const admin = this.assertMasterAdmin();

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error } = await supabase.rpc('rpc_set_featured_match', {
        p_match_id: matchId,
        p_action: 'feature',
      });
      if (error) throw error;
      await SupabaseDataService.bootstrapLiveChampionship();
      return { ok: true, message: 'Match added to Featured Showcase in PostgreSQL.' };
    }

    return useChampionshipStore.getState().featureMatch(matchId, admin.name);
  }

  public static async removeFeaturedMatch(matchId: string): Promise<void> {
    const admin = this.assertMasterAdmin();

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error } = await supabase.rpc('rpc_set_featured_match', {
        p_match_id: matchId,
        p_action: 'remove',
      });
      if (error) throw error;
      await SupabaseDataService.bootstrapLiveChampionship();
      return;
    }

    useChampionshipStore.getState().removeFeaturedMatch(matchId, admin.name);
  }

  public static async setPrimaryFeaturedMatch(
    matchId: string
  ): Promise<{ ok: boolean; message: string }> {
    const admin = this.assertMasterAdmin();

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error } = await supabase.rpc('rpc_set_featured_match', {
        p_match_id: matchId,
        p_action: 'set_primary',
      });
      if (error) throw error;
      await SupabaseDataService.bootstrapLiveChampionship();
      return { ok: true, message: 'Primary Featured Match priority updated in PostgreSQL.' };
    }

    return useChampionshipStore.getState().setPrimaryFeaturedMatch(matchId, admin.name);
  }

  public static async moveFeaturedMatch(
    matchId: string,
    direction: 'up' | 'down'
  ): Promise<void> {
    const admin = this.assertMasterAdmin();

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error } = await supabase.rpc('rpc_set_featured_match', {
        p_match_id: matchId,
        p_action: direction === 'up' ? 'move_up' : 'move_down',
      });
      if (error) throw error;
      await SupabaseDataService.bootstrapLiveChampionship();
      return;
    }

    useChampionshipStore.getState().moveFeaturedMatch(matchId, direction, admin.name);
  }

  public static async setMaxFeaturedMatches(limit: number): Promise<void> {
    const admin = this.assertMasterAdmin();

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const championshipId = SupabaseDataService.getChampionshipId();
      const { error } = await supabase.rpc('rpc_set_featured_limit', {
        p_championship_id: championshipId,
        p_max_featured: limit,
      });
      if (error) throw error;
      await SupabaseDataService.bootstrapLiveChampionship();
      return;
    }

    useChampionshipStore.getState().setMaxFeaturedMatches(limit, admin.name);
  }
}
