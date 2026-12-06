// ============================================================================
// SPORTXTREME EVENTS — Configurable Sport & Category Rule System (DEMO CONFIG)
// All scoring limits, best-of formats, tie-breaks, durations & qualification
// criteria are parameterized and runtime-configurable per event category.
// ============================================================================

export type SportTieBreakMode =
  | 'win_by_two'
  | 'tiebreak_7'
  | 'super_over'
  | 'penalties'
  | 'extra_time_then_penalties'
  | 'organizer_playoff'
  | 'decider_board';

export interface CategoryRuleConfig {
  sportId: string;
  categoryId?: string;
  isDemoConfig: true;
  configLabel: string;
  notes: string;

  // Racquet & Board parameters
  targetPoints?: number;
  maxPoints?: number;
  winByTwo?: boolean;
  bestOfSets?: number;
  maxBoards?: number;
  bestOfFrames?: number;
  cueScoringFormat?: 'frames' | 'time_points';
  frameDurationMinutes?: number;

  // Tennis parameters
  gamesPerSet?: number;
  tiebreakAt?: number;
  tiebreakTarget?: number;
  useMatchTiebreakDecider?: boolean;
  noAdScoring?: boolean;

  // Pickleball parameters
  pickleballFormat?: 'singles' | 'doubles';

  // Cricket parameters (separate configs across Leather, Tennis, Ladies Turf)
  maxOvers?: number;
  maxWickets?: number;
  cricketTieBreakMode?: 'super_over' | 'bowl_out' | 'organizer_decision';

  // Football parameters
  halfDurationMinutes?: number;
  footballTieBreakProcedure?: 'penalties' | 'extra_time_then_penalties' | 'golden_goal';

  // Chess parameters
  chessTimeControl?: string;
  chessTieBreakMethod?: string;

  // Multi-participant performance events (Swimming / CrossFit)
  isPerformanceEvent?: boolean;
  qualifyTopN?: number;
  qualifyingTimeMillis?: number;
  qualificationConfigured?: boolean;
  qualificationAutoEliminate?: boolean;
  wodType?: 'for_time' | 'amrap' | 'max_effort';
  timeCapMinutes?: number;
}

const DEFAULT_SPORT_RULE_CONFIGS: Record<string, CategoryRuleConfig> = {
  badminton: {
    sportId: 'badminton',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Badminton Rally Scoring',
    notes: 'Demo defaults: Best of 3 sets to 21 pts (win by 2, cap 30). Adjustable per category.',
    targetPoints: 21,
    maxPoints: 30,
    winByTwo: true,
    bestOfSets: 3,
  },
  'table-tennis': {
    sportId: 'table-tennis',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Table Tennis Best-of-5',
    notes: 'Demo defaults: Best of 5 games to 11 pts (win by 2, uncapped). Adjustable per category.',
    targetPoints: 11,
    maxPoints: 0,
    winByTwo: true,
    bestOfSets: 5,
  },
  squash: {
    sportId: 'squash',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Squash PAR 11',
    notes: 'Demo defaults: Best of 5 games to 11 pts (win by 2). Adjustable to Best of 3 for Masters.',
    targetPoints: 11,
    maxPoints: 0,
    winByTwo: true,
    bestOfSets: 5,
  },
  'lawn-tennis': {
    sportId: 'lawn-tennis',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Lawn Tennis Sets & Tie-Break',
    notes: 'Demo defaults: Best of 3 sets to 6 games, 7-pt tiebreak at 6-6, configurable match tiebreak.',
    bestOfSets: 3,
    gamesPerSet: 6,
    tiebreakAt: 6,
    tiebreakTarget: 7,
    useMatchTiebreakDecider: false,
    noAdScoring: false,
  },
  pickleball: {
    sportId: 'pickleball',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Pickleball 11-Pt Rally/Sideout',
    notes: 'Demo defaults: Best of 3 games to 11 pts (win by 2), supports singles & doubles service order.',
    targetPoints: 11,
    winByTwo: true,
    bestOfSets: 3,
    pickleballFormat: 'singles',
  },
  'leather-cricket': {
    sportId: 'leather-cricket',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Leather Cricket (10 Overs)',
    notes: 'Shared Cricket engine configured independently for Leather Cricket (10 overs/side, Super Over tie-break).',
    maxOvers: 10,
    maxWickets: 10,
    cricketTieBreakMode: 'super_over',
  },
  'tennis-cricket': {
    sportId: 'tennis-cricket',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Tennis Cricket (6 Overs)',
    notes: 'Shared Cricket engine configured independently for Tennis Cricket (6 overs/side, Super Over/Bowl-out).',
    maxOvers: 6,
    maxWickets: 10,
    cricketTieBreakMode: 'super_over',
  },
  'ladies-turf-cricket': {
    sportId: 'ladies-turf-cricket',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Ladies Turf Cricket (8 Overs)',
    notes: 'Shared Cricket engine configured independently for Ladies Turf Cricket (8 overs/side, Super Over).',
    maxOvers: 8,
    maxWickets: 10,
    cricketTieBreakMode: 'super_over',
  },
  football: {
    sportId: 'football',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • 7-a-Side Knockout Football',
    notes: 'Demo defaults: 2 × 10 min halves; Knockout ties proceed directly to configurable Penalty Shootout / Extra Time.',
    halfDurationMinutes: 10,
    footballTieBreakProcedure: 'penalties',
  },
  chess: {
    sportId: 'chess',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • FIDE Rapid Knockout',
    notes: 'Knockout draws (1/2-1/2) NEVER auto-advance; organizer-approved Armageddon / Blitz tie-break required.',
    chessTimeControl: '15+10 Rapid',
    chessTieBreakMethod: 'Blitz Playoff / Armageddon (Organizer Approved)',
  },
  carrom: {
    sportId: 'carrom',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Inter-Club Carrom Boards',
    notes: 'Demo defaults: First to 25 points or max 8 boards. Decider board required if tied in knockout.',
    targetPoints: 25,
    maxBoards: 8,
  },
  'billiards-snooker': {
    sportId: 'billiards-snooker',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Billiards / Snooker Frames',
    notes: 'Demo defaults: Best of 3 frames (or configurable time-points format).',
    bestOfFrames: 3,
    cueScoringFormat: 'frames',
    frameDurationMinutes: 30,
  },
  swimming: {
    sportId: 'swimming',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Multi-Lane Aquatics Qualification',
    notes: 'Multi-lane timed event; competitors are NOT auto-eliminated until organizer configures and confirms qualification rules.',
    isPerformanceEvent: true,
    qualifyTopN: 4,
    qualificationConfigured: false,
    qualificationAutoEliminate: false,
  },
  crossfit: {
    sportId: 'crossfit',
    isDemoConfig: true,
    configLabel: 'DEMO CONFIG • Multi-Athlete WOD Performance Ranking',
    notes: 'Multi-competitor workout leaderboard; organizer must confirm qualification cutline before advancing top athletes.',
    isPerformanceEvent: true,
    qualifyTopN: 4,
    wodType: 'for_time',
    timeCapMinutes: 15,
    qualificationConfigured: false,
    qualificationAutoEliminate: false,
  },
};

export function getDefaultCategoryRuleConfig(
  sportId: string,
  categoryId?: string,
  categoryName?: string,
  categoryType?: string
): CategoryRuleConfig {
  const base =
    DEFAULT_SPORT_RULE_CONFIGS[sportId] ||
    DEFAULT_SPORT_RULE_CONFIGS.badminton;

  const cloned: CategoryRuleConfig = {
    ...base,
    sportId,
    categoryId,
  };

  // Automatic category-sensible demo overrides without touching unrelated categories
  if (sportId === 'squash' && categoryName?.includes('55+')) {
    cloned.bestOfSets = 3;
    cloned.configLabel = 'DEMO CONFIG • Squash Masters 55+ (Best of 3)';
  }
  if (sportId === 'pickleball' && (categoryType === 'doubles' || categoryName?.toLowerCase().includes('doubles'))) {
    cloned.pickleballFormat = 'doubles';
    cloned.configLabel = 'DEMO CONFIG • Pickleball Doubles';
  }
  if (sportId === 'crossfit' && categoryName?.toLowerCase().includes('scaled')) {
    cloned.wodType = 'amrap';
    cloned.timeCapMinutes = 12;
  }

  return cloned;
}
