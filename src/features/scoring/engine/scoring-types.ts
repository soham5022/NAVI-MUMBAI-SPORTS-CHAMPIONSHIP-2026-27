// ============================================================================
// SPORTXTREME EVENTS — Dynamic Scoring Engine Types
// ============================================================================

export type ScoringFamily =
  | 'racquet'
  | 'tennis'
  | 'pickleball'
  | 'cricket'
  | 'goal'
  | 'team_points'
  | 'timed_event'
  | 'distance_event'
  | 'chess'
  | 'carrom'
  | 'cue_sports'
  | 'crossfit';

export interface BaseScoreState {
  version: number;
  isComplete: boolean;
  winnerParticipantId?: string;
  resultStatus?: 'normal' | 'tiebreak' | 'draw' | 'walkover' | 'withdrawal' | 'forfeit';
  lastActionSummary?: string;
}

export interface ScoreValidationResult {
  isValid: boolean;
  errorCode?: string;
  errorMessage?: string;
}

export interface ScoringAction<TPayload = unknown> {
  type: string;
  participantId?: string;
  payload?: TPayload;
  timestamp?: string;
  actorId?: string;
}

export interface ScoringAdapter<TState extends BaseScoreState = BaseScoreState, TActionPayload = unknown> {
  sportType: string;
  scoringFamily: ScoringFamily;
  getInitialState: (config?: Record<string, unknown>) => TState;
  validateAction: (currentState: TState, action: ScoringAction<TActionPayload>, config?: Record<string, unknown>) => ScoreValidationResult;
  applyAction: (currentState: TState, action: ScoringAction<TActionPayload>, config?: Record<string, unknown>) => TState;
  checkCompletion: (state: TState, config?: Record<string, unknown>) => { isComplete: boolean; winnerId?: string; finalSummary: string };
  formatScoreDisplay: (state: TState) => string;
}

// 1. Racquet Sports (Badminton & Table Tennis)
export interface RacquetSetScore {
  p1: number;
  p2: number;
  winnerId?: string;
}

export interface RacquetScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  targetPoints: number; // 21 for Badminton, 11 for TT
  maxPoints: number; // 30 for Badminton, 0 (no cap) for TT
  winByTwo: boolean;
  bestOfSets: number; // 3 or 5
  currentSetIndex: number; // 0, 1, 2...
  sets: RacquetSetScore[];
  gamesWon: { p1: number; p2: number };
  servingParticipantId?: string;
  isDeuce: boolean;
}

// 2. Lawn Tennis
export type TennisPoint = '0' | '15' | '30' | '40' | 'AD';

export interface TennisScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  currentPoints: { p1: TennisPoint; p2: TennisPoint };
  currentGames: { p1: number; p2: number };
  sets: Array<{ p1: number; p2: number }>;
  currentSetIndex: number;
  isTiebreak: boolean;
  tiebreakPoints: { p1: number; p2: number };
  servingParticipantId?: string;
  bestOfSets?: number;
  gamesPerSet?: number;
  tiebreakAt?: number;
  tiebreakTarget?: number;
  useMatchTiebreakDecider?: boolean;
  noAdScoring?: boolean;
}

// 3. Goal Sports (Football)
export interface GoalEvent {
  scorerName?: string;
  participantId: string;
  minute: number;
  period: string;
}

export interface GoalScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  p1Goals: number;
  p2Goals: number;
  halfTimeScore?: { p1: number; p2: number };
  currentPeriod: '1st Half' | 'Half Time' | '2nd Half' | 'Full Time' | 'Extra Time' | 'Penalties';
  clockElapsedSeconds: number;
  clockIsRunning: boolean;
  goals: GoalEvent[];
  halfDurationMinutes?: number;
  tieBreakProcedure?: 'penalties' | 'extra_time_then_penalties' | 'golden_goal';
  penaltiesScore?: { p1: number; p2: number };
  isKnockout?: boolean;
  requiresTieBreak?: boolean;
}

// 4. Cricket
export interface CricketInningsState {
  battingParticipantId: string;
  runs: number;
  wickets: number;
  legalDeliveries: number; // Stored strictly as integer!
  extras: { wides: number; noBalls: number; byes: number; legByes: number };
  currentOverBalls: string[]; // e.g. ['1', '4', 'W', '0', 'Wd', '6']
}

export interface CricketScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  maxOvers: number; // configurable e.g. 10 (Leather), 6 (Tennis), 8 (Ladies Turf)
  maxWickets?: number;
  sportVariant?: 'leather-cricket' | 'tennis-cricket' | 'ladies-turf-cricket';
  tieBreakMode?: 'super_over' | 'bowl_out' | 'organizer_decision';
  isKnockout?: boolean;
  requiresSuperOver?: boolean;
  superOver?: { p1Runs: number; p2Runs: number; completed: boolean };
  currentInningsIndex: 1 | 2;
  innings1: CricketInningsState;
  innings2?: CricketInningsState;
  targetRuns?: number;
  strikerName?: string;
  bowlerName?: string;
}

// 5. Team Points (Basketball, Volleyball, Kabaddi, Kho Kho, Throwball)
export interface TeamPointsScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  sport: 'basketball' | 'volleyball' | 'kabaddi' | 'kho_kho' | 'throwball';
  p1Points: number;
  p2Points: number;
  currentPeriod: string; // 'Q1', 'Set 1', '1st Half', etc.
  sets?: Array<{ p1: number; p2: number }>;
  kabaddiStats?: {
    p1Bonus: number;
    p2Bonus: number;
    p1AllOut: number;
    p2AllOut: number;
  };
}

// 6. Timed Events (Athletics Track & Swimming)
export interface TimedParticipantResult {
  participantId: string;
  participantName: string;
  clubId: string;
  lane: number;
  finishTimeMillis?: number; // In milliseconds for exact precision
  finishTimeDisplay?: string; // "10.42s" or "01:04.22"
  rank?: number;
  status: 'pending' | 'finished' | 'dns' | 'dnf' | 'dq';
  qualificationStatus?: 'pending' | 'qualified' | 'eliminated' | 'reserve';
}

export interface TimedEventScoreState extends BaseScoreState {
  eventId: string;
  heatNumber: number;
  results: TimedParticipantResult[];
  qualificationRule?: {
    qualifyTopN: number;
    qualifyingTimeMillis?: number;
    qualificationConfigured: boolean;
  };
}

// 7. Distance Events (Athletics Field: Long Jump, Shot Put)
export interface DistanceAttempt {
  attemptNumber: number;
  distanceMeters: number;
  isFoul: boolean;
}

export interface DistanceParticipantResult {
  participantId: string;
  participantName: string;
  clubId: string;
  attempts: DistanceAttempt[];
  bestMarkMeters: number;
  rank?: number;
}

export interface DistanceEventScoreState extends BaseScoreState {
  eventId: string;
  results: DistanceParticipantResult[];
}

// 8. Chess
export interface ChessScoreState extends BaseScoreState {
  whiteParticipantId: string;
  blackParticipantId: string;
  moveCount: number;
  currentTurn: 'white' | 'black';
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  whiteClockTime?: string;
  blackClockTime?: string;
  timeControl?: string;
  isKnockout?: boolean;
  requiresTieBreakApproval?: boolean;
  tieBreakMethod?: string;
  tieBreakApprovedByOrganizer?: boolean;
}

// 9. Carrom
export interface CarromBoardScore {
  boardNumber: number;
  p1Points: number;
  p2Points: number;
  queenWonBy?: string;
}

export interface CarromScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  boards: CarromBoardScore[];
  currentBoardNumber: number;
  targetPoints: number; // standard 25
  maxBoards: number; // standard 8
  p1TotalPoints: number;
  p2TotalPoints: number;
  requiresTieBreakApproval?: boolean;
  tieBreakMethod?: string;
}

// 10. Pickleball
export interface PickleballScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  targetPoints: number; // 11
  winByTwo: boolean;
  bestOfSets: number; // 3
  currentSetIndex: number;
  sets: RacquetSetScore[];
  gamesWon: { p1: number; p2: number };
  servingParticipantId?: string;
  serverNumber: 1 | 2;
  isSecondServer: boolean;
  format?: 'singles' | 'doubles';
}

// 11. Cue Sports (Billiards & Snooker)
export interface CueSportsScoreState extends BaseScoreState {
  p1Id: string;
  p2Id: string;
  bestOfFrames: number; // 3 or 5
  currentFrameIndex: number;
  currentFrameScore: { p1: number; p2: number };
  currentBreak: number;
  activeParticipantId: string;
  framesWon: { p1: number; p2: number };
  frameHistory: Array<{ p1: number; p2: number; winnerId: string }>;
  highestBreak?: { participantId: string; points: number };
  scoringFormat?: 'frames' | 'time_points';
  frameDurationMinutes?: number;
}

// 12. CrossFit
export interface CrossFitAthleteResult {
  participantId: string;
  participantName: string;
  clubId: string;
  scoreType: 'time' | 'reps' | 'weight';
  timeSeconds?: number;
  timeDisplay?: string;
  repsCompleted?: number;
  weightKg?: number;
  pointsAwarded?: number;
  rank?: number;
  status: 'pending' | 'finished' | 'dnf' | 'dq';
  qualificationStatus?: 'pending' | 'qualified' | 'eliminated' | 'reserve';
}

export interface CrossFitScoreState extends BaseScoreState {
  eventId: string;
  wodName: string;
  wodType: 'for_time' | 'amrap' | 'max_effort';
  timeCapMinutes: number;
  results: CrossFitAthleteResult[];
  qualificationRule?: {
    qualifyTopN: number;
    qualificationConfigured: boolean;
  };
}

