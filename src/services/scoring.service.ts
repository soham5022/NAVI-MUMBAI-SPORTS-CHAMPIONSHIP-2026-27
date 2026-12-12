// ============================================================================
// SPORTXTREME EVENTS — Server-Guarded Scoring & Match Operations Service
// Never silently falls back to Demo Mode when Live Mode fails.
// ============================================================================

import { requireSupabaseClient } from '../lib/supabase';
import { isLiveMode } from '../config/app-mode';
import { ScoringEngine } from '../features/scoring/engine/scoring-engine';
import { useChampionshipStore } from '../store/useChampionshipStore';
import { AuthService, isChampionshipAdmin } from './auth.service';
import { SupabaseDataService } from './supabaseData.service';
import { MatchResultType } from '../types';

export interface ScoreExecutionResult {
  success: boolean;
  scoreState: any;
  scoreVersion?: number;
  idempotent?: boolean;
  error?: string;
}

const FINALIZED_STATUSES = new Set(['completed', 'walkover', 'withdrawal', 'cancelled']);

export class ScoringService {
  private static async handleLiveRpcError(matchId: string, err: any): Promise<never> {
    const rawMsg = String(err?.message || err || 'Live RPC failed');
    if (/CONCURRENCY_CONFLICT|VERSION_CONFLICT|INVALID_STATE/i.test(rawMsg)) {
      await SupabaseDataService.refreshMatchById(matchId).catch(() => {});
      throw new Error(
        'VERSION_CONFLICT: Another device updated this match just before your action. Authoritative live scores were refreshed — please review and retry.'
      );
    }
    throw err instanceof Error ? err : new Error(rawMsg);
  }

  private static getAuditActorLabel(officialName?: string, role?: string): string {
    const base = officialName || 'Authorized Scorer';
    if (role === 'super_admin' || role === 'admin') {
      return `${base} [${AuthService.getDeviceSessionId()}]`;
    }
    return base;
  }

  public static generateIdempotencyKey(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `idem_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private static assertMatchAuthorization(matchId: string) {
    const official = AuthService.getCurrentOfficial();
    const store = useChampionshipStore.getState();
    const match = store.matches.find((m) => m.id === matchId);
    if (!match) {
      throw new Error('NOT_FOUND: Match not found');
    }

    if (!AuthService.isAuthorizedForMatch(official, match)) {
      throw new Error(
        `UNAUTHORIZED: ${official ? official.name : 'Current user'} is not assigned to officiate ${match.matchNumber} (${match.sportId}).`
      );
    }

    return { official: official!, store, match };
  }

  public static async startMatch(matchId: string): Promise<ScoreExecutionResult> {
    const idempotencyKey = this.generateIdempotencyKey();
    const deviceSessionId = AuthService.getDeviceSessionId();
    const { official, store, match } = this.assertMatchAuthorization(matchId);

    if (FINALIZED_STATUSES.has(match.status)) {
      throw new Error('FINALIZED_LOCK: Finalized matches cannot be restarted.');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { data, error } = await supabase.rpc('rpc_start_match', {
        p_match_id: matchId,
        p_idempotency_key: idempotencyKey,
        p_device_session_id: deviceSessionId,
      });
      if (error) await this.handleLiveRpcError(matchId, error);
      await SupabaseDataService.refreshMatchById(matchId);
      return { success: true, scoreState: data.score_state, scoreVersion: data.score_version };
    }

    store.updateMatchStatus(matchId, 'live');
    store.appendAuditLog({
      actor: this.getAuditActorLabel(official.name, official.role),
      actorId: official.id,
      action: 'start_match',
      entityType: 'match',
      entityId: matchId,
      summary: `Started match ${match.matchNumber} (device ${deviceSessionId}).`,
    });
    return { success: true, scoreState: match.scoreState };
  }

  public static async pauseMatch(
    matchId: string,
    reason: string = 'Official Timeout'
  ): Promise<ScoreExecutionResult> {
    const idempotencyKey = this.generateIdempotencyKey();
    const { store, match } = this.assertMatchAuthorization(matchId);

    if (FINALIZED_STATUSES.has(match.status)) {
      throw new Error('FINALIZED_LOCK: Finalized matches cannot be paused.');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error } = await supabase.rpc('rpc_pause_match', {
        p_match_id: matchId,
        p_reason: reason,
        p_idempotency_key: idempotencyKey,
      });
      if (error) await this.handleLiveRpcError(matchId, error);
      await SupabaseDataService.refreshMatchById(matchId);
      return { success: true, scoreState: match.scoreState };
    }

    store.updateMatchStatus(matchId, 'paused');
    return { success: true, scoreState: {} };
  }

  public static async resumeMatch(matchId: string): Promise<ScoreExecutionResult> {
    const idempotencyKey = this.generateIdempotencyKey();
    const { store, match } = this.assertMatchAuthorization(matchId);

    if (FINALIZED_STATUSES.has(match.status)) {
      throw new Error('FINALIZED_LOCK: Finalized matches cannot be resumed.');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error } = await supabase.rpc('rpc_resume_match', {
        p_match_id: matchId,
        p_idempotency_key: idempotencyKey,
      });
      if (error) await this.handleLiveRpcError(matchId, error);
      await SupabaseDataService.refreshMatchById(matchId);
      return { success: true, scoreState: match.scoreState };
    }

    store.updateMatchStatus(matchId, 'live');
    return { success: true, scoreState: {} };
  }

  public static async applyScoringAction(
    matchId: string,
    actionType: string,
    participantId?: string,
    payload?: any,
    expectedVersion?: number,
    explicitIdempotencyKey?: string
  ): Promise<ScoreExecutionResult> {
    const idempotencyKey = explicitIdempotencyKey || this.generateIdempotencyKey();
    const deviceSessionId = AuthService.getDeviceSessionId();
    const { official, store, match } = this.assertMatchAuthorization(matchId);
    const effectiveVersion = expectedVersion ?? match.scoreVersion ?? 1;

    if (store.hasProcessedActionKey(idempotencyKey)) {
      return {
        success: true,
        idempotent: true,
        scoreState: match.scoreState,
        scoreVersion: match.scoreVersion || effectiveVersion,
      };
    }

    if (FINALIZED_STATUSES.has(match.status)) {
      throw new Error(
        `FINALIZED_LOCK: Match ${match.matchNumber} is finalized (${match.status}). Normal scoring edits are locked.`
      );
    }

    const baseState =
      match.scoreState && typeof match.scoreState.version === 'number'
        ? match.scoreState
        : ScoringEngine.getInitialState(match.sportId, {
            p1Id: match.participant1.id,
            p2Id: match.participant2.id,
          });

    const { nextState, validation } = ScoringEngine.processAction(
      match.sportId,
      baseState,
      {
        type: actionType,
        participantId,
        payload,
        actorId: official.name || 'Authorized Scorer',
      }
    );

    if (!validation.isValid) {
      throw new Error(validation.errorMessage || 'Invalid scoring action');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const versionCheck = match.scoreVersion || effectiveVersion;

      const { data, error } = await supabase.rpc('rpc_apply_scoring_action', {
        p_match_id: matchId,
        p_action_type: actionType,
        p_new_score_state: nextState,
        p_expected_version: versionCheck,
        p_participant_id: participantId || null,
        p_idempotency_key: idempotencyKey,
        p_period: (nextState as any)?.currentPeriod || null,
        p_device_session_id: deviceSessionId,
      });
      if (error) await this.handleLiveRpcError(matchId, error);
      store.markActionKeyProcessed(idempotencyKey);

      if (nextState.isComplete && nextState.winnerParticipantId) {
        const completeKey = `${idempotencyKey}_complete`;
        const { error: compErr } = await supabase.rpc('rpc_complete_match', {
          p_match_id: matchId,
          p_winner_id: nextState.winnerParticipantId,
          p_result_type: (nextState.resultStatus as any) || 'normal',
          p_final_score: nextState.lastActionSummary || 'Match Completed',
          p_rankings: [],
          p_idempotency_key: completeKey,
          p_device_session_id: deviceSessionId,
        });
        if (compErr) await this.handleLiveRpcError(matchId, compErr);
        await SupabaseDataService.bootstrapLiveChampionship();
      } else if (nextState.isComplete && nextState.resultStatus === 'draw' && !nextState.winnerParticipantId) {
        const { error: tbErr } = await supabase.rpc('rpc_record_draw_tiebreak', {
          p_match_id: matchId,
          p_summary: nextState.lastActionSummary || 'Draw recorded — Organizer tie-break required',
          p_idempotency_key: `${idempotencyKey}_draw`,
        });
        if (tbErr) await this.handleLiveRpcError(matchId, tbErr);
        await SupabaseDataService.refreshMatchById(matchId);
      } else {
        await SupabaseDataService.refreshMatchById(matchId);
      }

      return { success: true, scoreState: data.score_state, scoreVersion: data.score_version };
    }

    if (
      typeof expectedVersion === 'number' &&
      typeof match.scoreVersion === 'number' &&
      match.scoreVersion !== expectedVersion
    ) {
      throw new Error(
        `VERSION_CONFLICT: Another device updated ${match.matchNumber} (server v${match.scoreVersion}, your view v${expectedVersion}). Scores are up to date — review and retry.`
      );
    }

    store.markActionKeyProcessed(idempotencyKey);
    store.updateScore(
      matchId,
      nextState,
      nextState.lastActionSummary || 'Score updated',
      this.getAuditActorLabel(official.name, official.role)
    );

    if (nextState.isComplete && nextState.winnerParticipantId) {
      store.completeMatch(
        matchId,
        nextState.winnerParticipantId,
        nextState.lastActionSummary || 'Match Completed',
        (nextState.resultStatus as any) || 'normal'
      );
    } else if (nextState.isComplete && nextState.resultStatus === 'draw' && !nextState.winnerParticipantId) {
      store.recordDrawAwaitingTieBreak(
        matchId,
        nextState.lastActionSummary || 'Draw recorded — Organizer tie-break required'
      );
    }

    return {
      success: true,
      scoreState: nextState,
      scoreVersion: effectiveVersion + 1,
    };
  }

  public static async undoLastAction(
    matchId: string,
    reason: string = 'Score reversed by official'
  ): Promise<ScoreExecutionResult> {
    const idempotencyKey = this.generateIdempotencyKey();
    const { store, match } = this.assertMatchAuthorization(matchId);

    if (FINALIZED_STATUSES.has(match.status)) {
      throw new Error('FINALIZED_LOCK: Undo is disabled once a final result is confirmed.');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { data, error } = await supabase.rpc('rpc_undo_last_action', {
        p_match_id: matchId,
        p_reason: reason,
        p_idempotency_key: idempotencyKey,
      });
      if (error) await this.handleLiveRpcError(matchId, error);
      await SupabaseDataService.refreshMatchById(matchId);
      return { success: true, scoreState: data.score_state, scoreVersion: data.score_version };
    }

    if (match.scoreHistory.length === 0) {
      throw new Error('No previous scoring action to undo');
    }

    store.undoScoreUpdate(matchId);
    const updatedMatch = useChampionshipStore.getState().matches.find((m) => m.id === matchId);
    return { success: true, scoreState: updatedMatch?.scoreState || {} };
  }

  public static async correctScore(
    matchId: string,
    newScoreState: any,
    reason: string
  ): Promise<ScoreExecutionResult> {
    if (!reason || reason.trim().length < 5) {
      throw new Error('VALIDATION_FAILED: A valid reason of at least 5 characters is mandatory.');
    }

    const idempotencyKey = this.generateIdempotencyKey();
    const { official, store, match } = this.assertMatchAuthorization(matchId);

    if (FINALIZED_STATUSES.has(match.status) && !isChampionshipAdmin(official)) {
      throw new Error(
        'FINALIZED_LOCK: Match is finalized. Only Admin / Owner can modify a confirmed result.'
      );
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { data, error } = await supabase.rpc('rpc_correct_score', {
        p_match_id: matchId,
        p_new_score_state: newScoreState,
        p_reason: reason,
        p_idempotency_key: idempotencyKey,
      });
      if (error) await this.handleLiveRpcError(matchId, error);
      await SupabaseDataService.refreshMatchById(matchId);
      return { success: true, scoreState: data.score_state, scoreVersion: data.score_version };
    }

    store.updateScore(
      matchId,
      newScoreState,
      `Correction: ${reason}`,
      `${this.getAuditActorLabel(official.name, official.role)} (Audited)`
    );
    store.appendAuditLog({
      actor: this.getAuditActorLabel(official.name, official.role),
      actorId: official.id,
      action: 'score_corrected',
      entityType: 'match',
      entityId: matchId,
      summary: `Audited score correction on ${match.matchNumber}: ${reason}`,
    });
    return { success: true, scoreState: newScoreState };
  }

  public static async completeMatch(
    matchId: string,
    winnerId: string,
    resultSummary: string,
    resultType: MatchResultType = 'normal'
  ): Promise<ScoreExecutionResult> {
    const idempotencyKey = this.generateIdempotencyKey();
    const deviceSessionId = AuthService.getDeviceSessionId();
    const { official, store, match } = this.assertMatchAuthorization(matchId);

    if (FINALIZED_STATUSES.has(match.status) && !match.requiresTieBreakApproval) {
      throw new Error('FINALIZED_LOCK: Result has already been confirmed and locked.');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error } = await supabase.rpc('rpc_complete_match', {
        p_match_id: matchId,
        p_winner_id: winnerId,
        p_result_type: resultType,
        p_final_score: resultSummary,
        p_rankings: [],
        p_idempotency_key: idempotencyKey,
        p_device_session_id: deviceSessionId,
      });
      if (error) await this.handleLiveRpcError(matchId, error);
      await SupabaseDataService.bootstrapLiveChampionship();
      return { success: true, scoreState: match.scoreState };
    }

    store.completeMatch(matchId, winnerId, resultSummary, resultType);
    store.appendAuditLog({
      actor: this.getAuditActorLabel(official.name, official.role),
      actorId: official.id,
      action: 'complete_match',
      entityType: 'result',
      entityId: matchId,
      summary: `Confirmed final result for ${match.matchNumber}: ${resultSummary} (device ${deviceSessionId})`,
    });
    return { success: true, scoreState: {} };
  }
}
