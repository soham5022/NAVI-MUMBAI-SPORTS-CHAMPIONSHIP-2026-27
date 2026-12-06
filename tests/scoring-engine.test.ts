// ============================================================================
// SPORTXTREME EVENTS — Scoring Engine & Validation Unit Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { ScoringEngine } from '../src/features/scoring/engine/scoring-engine';
import {
  StartMatchPayloadSchema,
  ScoreCorrectionPayloadSchema,
  CompleteMatchPayloadSchema,
} from '../src/features/scoring/engine/scoring-validation';

describe('ScoringEngine Orchestration', () => {
  it('initializes correct state for various sport types', () => {
    const badmState = ScoringEngine.getInitialState('badminton', { p1Id: 'p1', p2Id: 'p2' });
    expect(badmState.isComplete).toBe(false);

    const footballState = ScoringEngine.getInitialState('football', { p1Id: 'p1', p2Id: 'p2' });
    expect((footballState as any).p1Goals).toBe(0);

    const cricketState = ScoringEngine.getInitialState('cricket', { p1Id: 'p1', p2Id: 'p2' });
    expect((cricketState as any).innings1.legalDeliveries).toBe(0);
  });

  it('rejects scoring action on completed match', () => {
    let state = ScoringEngine.getInitialState('badminton', { p1Id: 'p1', p2Id: 'p2' });
    state.isComplete = true;

    const { validation } = ScoringEngine.processAction('badminton', state, {
      type: 'ADD_POINT',
      participantId: 'p1',
    });

    expect(validation.isValid).toBe(false);
    expect(validation.errorCode).toBe('MATCH_COMPLETED');
  });

  it('formats display strings accurately', () => {
    const state = ScoringEngine.getInitialState('football', { p1Id: 'p1', p2Id: 'p2' });
    const formatted = ScoringEngine.formatScore('football', state);
    expect(formatted).toContain('0 - 0');
  });
});

describe('Zod Validation Schemas', () => {
  it('validates start match payload with UUID', () => {
    const valid = StartMatchPayloadSchema.safeParse({
      matchId: 'c1000000-0000-0000-0000-000000000001',
      idempotencyKey: 'idem_12345678',
    });
    expect(valid.success).toBe(true);

    const invalid = StartMatchPayloadSchema.safeParse({
      matchId: 'not-a-uuid',
      idempotencyKey: 'short',
    });
    expect(invalid.success).toBe(false);
  });

  it('enforces mandatory non-empty reason for score corrections', () => {
    const invalidEmptyReason = ScoreCorrectionPayloadSchema.safeParse({
      matchId: 'c1000000-0000-0000-0000-000000000001',
      reason: 'abc', // less than 5 characters
      newScoreState: {},
      idempotencyKey: 'idem_12345678',
    });
    expect(invalidEmptyReason.success).toBe(false);

    const validCorrection = ScoreCorrectionPayloadSchema.safeParse({
      matchId: 'c1000000-0000-0000-0000-000000000001',
      reason: 'Overruled by chief court umpire',
      newScoreState: { points: 5 },
      idempotencyKey: 'idem_12345678',
    });
    expect(validCorrection.success).toBe(true);
  });

  it('validates complete match payload', () => {
    const valid = CompleteMatchPayloadSchema.safeParse({
      matchId: 'c1000000-0000-0000-0000-000000000001',
      resultType: 'normal',
      finalScore: '21-18, 21-19',
      idempotencyKey: 'idem_12345678',
    });
    expect(valid.success).toBe(true);
  });
});
