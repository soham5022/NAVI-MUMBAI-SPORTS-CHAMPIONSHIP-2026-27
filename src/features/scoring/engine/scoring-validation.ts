// ============================================================================
// SPORTXTREME EVENTS — Scoring Validation Schemas (Zod)
// ============================================================================

import { z } from 'zod';

export const ScoringActionSchema = z.object({
  type: z.string().min(1, 'Action type is required'),
  participantId: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.string().optional(),
  actorId: z.string().optional(),
});

export const StartMatchPayloadSchema = z.object({
  matchId: z.string().min(3, 'Invalid match ID'),
  idempotencyKey: z.string().min(8, 'Idempotency key required'),
});

export const ScoreCorrectionPayloadSchema = z.object({
  matchId: z.string().min(3, 'Invalid match ID'),
  reason: z.string().min(5, 'Correction reason must be at least 5 characters'),
  newScoreState: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().min(8, 'Idempotency key required'),
});

export const CompleteMatchPayloadSchema = z.object({
  matchId: z.string().min(3, 'Invalid match ID'),
  winnerId: z.string().optional(),
  resultType: z.enum(['normal', 'tiebreak', 'draw', 'walkover', 'forfeit', 'abandoned']),
  finalScore: z.string().min(1, 'Final score text required'),
  rankings: z.array(z.record(z.string(), z.unknown())).optional(),
  idempotencyKey: z.string().min(8, 'Idempotency key required'),
});
