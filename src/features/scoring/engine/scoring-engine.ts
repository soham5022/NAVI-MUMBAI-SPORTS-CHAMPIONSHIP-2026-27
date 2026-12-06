// ============================================================================
// SPORTXTREME EVENTS — Central Dynamic Scoring Engine
// ============================================================================

import { getScoringAdapter } from './scoring-registry';
import { BaseScoreState, ScoringAction, ScoreValidationResult } from './scoring-types';

export class ScoringEngine {
  /**
   * Initializes score state based on sport type and configuration snapshot
   */
  public static getInitialState(sportId: string, config: Record<string, unknown> = {}): BaseScoreState {
    const adapter = getScoringAdapter(sportId);
    return adapter.getInitialState(config);
  }

  /**
   * Validates and applies an action to the current score state
   */
  public static processAction<TState extends BaseScoreState = BaseScoreState>(
    sportId: string,
    currentState: TState,
    action: ScoringAction,
    config: Record<string, unknown> = {}
  ): { nextState: TState; validation: ScoreValidationResult } {
    const adapter = getScoringAdapter(sportId);

    const validation = adapter.validateAction(currentState, action, config);
    if (!validation.isValid) {
      return { nextState: currentState, validation };
    }

    const nextState = adapter.applyAction(currentState, action, config);
    return { nextState, validation: { isValid: true } };
  }

  /**
   * Formats a score state into a human-readable sports broadcast string
   */
  public static formatScore(sportId: string, state: BaseScoreState): string {
    const adapter = getScoringAdapter(sportId);
    return adapter.formatScoreDisplay(state);
  }

  /**
   * Checks whether the current state triggers match completion and winner determination
   */
  public static evaluateCompletion(
    sportId: string,
    state: BaseScoreState,
    config: Record<string, unknown> = {}
  ): { isComplete: boolean; winnerId?: string; finalSummary: string } {
    const adapter = getScoringAdapter(sportId);
    return adapter.checkCompletion(state, config);
  }
}
