// ============================================================================
// SPORTXTREME EVENTS — Scoring Adapter Registry
// ============================================================================

import { ScoringAdapter } from './scoring-types';
import { badmintonAdapter, tableTennisAdapter, squashAdapter } from '../adapters/racquet-scoring';
import { tennisAdapter } from '../adapters/tennis-scoring';
import { pickleballAdapter } from '../adapters/pickleball-scoring';
import { cricketAdapter } from '../adapters/cricket-scoring';
import { goalAdapter } from '../adapters/goal-scoring';
import { cueSportsAdapter } from '../adapters/cue-sports-scoring';
import { crossfitAdapter } from '../adapters/crossfit-scoring';
import {
  basketballAdapter,
  volleyballAdapter,
  kabaddiAdapter,
  khoKhoAdapter,
  throwballAdapter,
} from '../adapters/team-points-scoring';
import { athleticsTrackAdapter, swimmingAdapter } from '../adapters/timed-event-scoring';
import { distanceEventAdapter } from '../adapters/distance-event-scoring';
import { chessAdapter } from '../adapters/chess-scoring';
import { carromAdapter } from '../adapters/carrom-scoring';

const registry: Record<string, ScoringAdapter<any>> = {
  // Racquet Sports
  badminton: badmintonAdapter,
  'table-tennis': tableTennisAdapter,
  squash: squashAdapter,
  'lawn-tennis': tennisAdapter,
  tennis: tennisAdapter,
  pickleball: pickleballAdapter,

  // Cue Sports
  'billiards-snooker': cueSportsAdapter,
  snooker: cueSportsAdapter,
  billiards: cueSportsAdapter,

  // Fitness / Crossfit
  crossfit: crossfitAdapter,

  // Cricket Varieties
  cricket: cricketAdapter,
  'leather-cricket': cricketAdapter,
  'tennis-cricket': cricketAdapter,
  'ladies-turf-cricket': cricketAdapter,

  // Goal
  football: goalAdapter,

  // Team Points (Provisional / Exhibition)
  basketball: basketballAdapter,
  volleyball: volleyballAdapter,
  kabaddi: kabaddiAdapter,
  'kho-kho': khoKhoAdapter,
  throwball: throwballAdapter,

  // Timed Events
  swimming: swimmingAdapter,
  athletics: athleticsTrackAdapter,
  'athletics-track': athleticsTrackAdapter,

  // Field Events
  'athletics-field': distanceEventAdapter,

  // Board
  chess: chessAdapter,
  carrom: carromAdapter,
};

export const getScoringAdapter = (sportKey: string): ScoringAdapter<any> => {
  const normalized = sportKey.toLowerCase().trim();
  const adapter = registry[normalized];
  if (adapter) return adapter;

  // Keyword heuristic fallback
  if (normalized.includes('badminton')) return badmintonAdapter;
  if (normalized.includes('squash')) return squashAdapter;
  if (normalized.includes('pickleball')) return pickleballAdapter;
  if (normalized.includes('snooker') || normalized.includes('billiard')) return cueSportsAdapter;
  if (normalized.includes('crossfit') || normalized.includes('wod')) return crossfitAdapter;
  if (normalized.includes('table') || normalized.includes('tt')) return tableTennisAdapter;
  if (normalized.includes('tennis')) return tennisAdapter;
  if (normalized.includes('cricket')) return cricketAdapter;
  if (normalized.includes('football') || normalized.includes('soccer')) return goalAdapter;
  if (normalized.includes('swim')) return swimmingAdapter;
  if (normalized.includes('chess')) return chessAdapter;
  if (normalized.includes('carrom')) return carromAdapter;
  if (normalized.includes('track') || normalized.includes('athletics')) return athleticsTrackAdapter;

  // Default fallback to team points adapter
  return basketballAdapter;
};
