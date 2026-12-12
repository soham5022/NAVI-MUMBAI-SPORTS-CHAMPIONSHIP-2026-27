export type SportType =
  | 'racquet'
  | 'tennis'
  | 'pickleball'
  | 'goal'
  | 'cricket'
  | 'board'
  | 'aquatics'
  | 'cue_sports'
  | 'fitness_crossfit'
  | 'badminton'
  | 'table-tennis'
  | 'squash'
  | 'lawn-tennis'
  | 'football'
  | 'leather-cricket'
  | 'tennis-cricket'
  | 'ladies-turf-cricket'
  | 'chess'
  | 'carrom'
  | 'swimming'
  | 'billiards-snooker'
  | 'crossfit'
  | 'combat-kabaddi'
  | 'track-field';

export type MatchStatus =
  | 'upcoming'
  | 'scheduled'
  | 'live'
  | 'completed'
  | 'paused'
  | 'delayed'
  | 'bye'
  | 'walkover'
  | 'withdrawal'
  | 'cancelled'
  | 'postponed';

export type MatchResultType =
  | 'normal'
  | 'bye'
  | 'walkover'
  | 'withdrawal'
  | 'tiebreak'
  | 'draw'
  | 'admin_override';

export interface Championship {
  id: string;
  name: string;
  edition: string;
  year: string;
  tagline: string;
  organizer: {
    name: string;
    shortName: string;
    logo: string;
    description: string;
    role: string;
  };
  management: {
    name: string;
    shortName: string;
    logo: string;
    description: string;
    role: string;
    email: string;
    phone: string;
  };
  dates: {
    startDate: string;
    endDate: string;
    displayString: string;
    status: 'Upcoming' | 'Active' | 'Completed';
  };
  registrationUrl: string;
  totalSports: number;
  totalEventCategories: number;
  registrationFee: number;
  maxCategoriesPerSport: number;
  tournamentFormat?: string;
}

export interface Sport {
  id: string;
  name: string;
  code: string;
  iconName: string;
  type: SportType;
  scoringType?: string;
  heroImage: string;
  thumbnail: string;
  description: string;
  venueIds: string[];
  eventCategoryIds: string[];
  rulesSummary: string;
  officialRuleBookId?: string;
  activeLiveMatches?: number;
  hostClub?: string;
  datesText?: string;
}

export interface EventCategory {
  id: string;
  sportId: string;
  name: string; // e.g. "Men's Singles Open", "Medley Relay 4×50 mtrs (Men)"
  type: 'individual' | 'doubles' | 'team' | 'relay' | 'multi_participant';
  gender: 'Men' | 'Women' | 'Mixed' | 'Open';
  ageGroup: string; // 'Open' | 'U11' | 'U13' | 'U15' | 'U17' | 'U19' | '35+' | '45+' | '55+'
  competitionDivision?: 'RX' | 'Competitive' | 'Scaled';
  maxParticipants?: number;
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  code: string;
  logo: string;
  foundedYear: number;
  homeLocality: string;
  primaryColor: string;
  accentColor: string;
  description: string;
  registeredParticipantCount: number;
  sportsRepresented: string[];
}

export interface Player {
  id: string;
  fullName: string;
  displayName: string;
  avatar: string;
  clubId: string;
  gender: 'Male' | 'Female' | 'Other';
  ageCategory: string;
  registeredSportIds: string[];
  registeredCategoryIds: string[];
  stats: {
    matchesPlayed: number;
    matchesWon: number;
    medals: {
      gold: number;
      silver: number;
      bronze: number;
    };
  };
  bio?: string;
  isDemo?: boolean;
}

export interface Team {
  id: string;
  name: string;
  clubId: string;
  sportId: string;
  categoryId: string;
  captainPlayerId: string;
  memberPlayerIds: string[];
  logo?: string;
}

export interface MatchParticipant {
  id: string; // Player ID or Team ID
  name: string;
  shortName: string;
  clubId: string;
  avatar?: string;
  seed?: number;
  isTeam: boolean;
  scoreDisplay?: string;
}

export interface ScoreState {
  type: SportType;
  // Racquet sports (Badminton, TT, Lawn Tennis, Carrom)
  sets?: Array<{ p1: number; p2: number }>;
  currentSet?: number;
  currentGame?: { p1: number; p2: number };
  servingParticipantId?: string;

  // Team / Goal sports (Football, Basketball, Volleyball, Kabaddi, Kho Kho, Throwball)
  period?: string; // '1st Half', '2nd Half', 'Q1', 'Q2', 'Q3', 'Q4'
  gameClock?: string; // '34:12'
  p1Score?: number;
  p2Score?: number;
  extraStats?: {
    p1Fouls?: number;
    p2Fouls?: number;
    p1Bonus?: number;
    p2Bonus?: number;
    p1AllOut?: number;
    p2AllOut?: number;
  };

  // Cricket
  cricket?: {
    battingParticipantId: string;
    innings: number;
    p1: { runs: number; wickets: number; overs: string };
    p2?: { runs: number; wickets: number; overs: string };
    currentOver: string[];
    targetRuns?: number;
    statusText: string;
  };

  // Track & Field / Swimming
  heats?: Array<{
    participantId: string;
    rank: number;
    timeOrDistance: string;
    lane?: number;
    status?: string;
  }>;

  // Chess
  chess?: {
    moveCount: number;
    whiteParticipantId: string;
    blackParticipantId: string;
    turn: string; // participantId
    clockWhite: string;
    clockBlack: string;
    evaluation?: string;
  };

  summaryText?: string;
  [key: string]: any;
}

export interface ScoreUpdate {
  id: string;
  timestamp: string;
  actor: string; // e.g. "Court Umpire 1", "Chief Scorer", "Demo Controller"
  description: string;
  scoreSnapshot: ScoreState;
  scoreStateSnapshot?: any;
}

export interface Venue {
  id: string;
  name: string;
  locality: string;
  address: string;
  facilities: string[];
  courtPitchCount: number;
  mapCoordinates?: { lat: number; lng: number };
}

export interface Official {
  id: string;
  name: string;
  role: 'Chief Referee' | 'Court Umpire' | 'Line Judge' | 'Technical Scorer' | 'Timekeeper';
  certifiedFederation: string;
  assignedMatchCount: number;
}

export interface Match {
  id: string;
  matchNumber: string;
  sportId: string;
  categoryId: string;
  round: 'Group Stage' | 'Quarter-Final' | 'Semi-Final' | 'Bronze Medal Match' | 'Championship Final' | string;
  venueId: string;
  courtCourtNumber?: string;
  scheduledTime: string; // ISO String
  status: MatchStatus;
  participant1: MatchParticipant;
  participant2: MatchParticipant;
  score: ScoreState;
  scoreState?: any;
  scoreHistory: ScoreUpdate[];
  winnerId?: string;
  assignedOfficialId: string;
  scoringMode?: 'umpire' | 'admin_direct';
  lastUpdated: string;
  isFeatured?: boolean;
  featuredRank?: number | null;
  featuredAt?: string | null;
  featuredBy?: string | null;
  isDemo?: boolean;
  bracketNodeId?: string;
  bracketSlotNumber?: number;
  nextMatchId?: string;
  nextMatchSlot?: 'p1' | 'p2';
  resultType?: MatchResultType;
  requiresTieBreakApproval?: boolean;
  requiresAdminReview?: boolean;
  adminReviewReason?: string;
  cancellationReason?: string;
  scoreVersion?: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorId?: string;
  action: string;
  entityType: 'match' | 'player' | 'team' | 'official' | 'sport' | 'category' | 'settings' | 'result';
  entityId: string;
  summary: string;
}

export interface ChampionshipSettings {
  name: string;
  tagline: string;
  displayDates: string;
  startDate: string;
  endDate: string;
  registrationUrl: string;
  organizerName: string;
  managementName: string;
  maxCategoriesPerSport: number;
  tournamentFormat: string;
  maxFeaturedMatches: number;
}

export interface Announcement {
  id: string;
  title: string;
  date: string;
  category: 'Schedule' | 'Registration' | 'Venue' | 'Important Notice' | 'Media';
  priority: 'normal' | 'high' | 'urgent';
  content: string;
  badge?: string;
}

export interface RuleBook {
  id: string;
  title: string;
  sportId?: string; // empty if general
  sportName: string;
  category: string;
  version: string;
  lastUpdated: string;
  fileSize: string;
  pdfUrl: string;
  description: string;
  keyHighlights: string[];
}

export interface Standing {
  id: string;
  sportId: string;
  categoryId: string;
  rank: number;
  participantId: string;
  participantName: string;
  clubId: string;
  played: number;
  won: number;
  lost: number;
  points: number;
  netScoreRatio?: string;
  medal?: 'Gold' | 'Silver' | 'Bronze';
}

export interface ClubMedalSummary {
  clubId: string;
  gold: number;
  silver: number;
  bronze: number;
  totalMedals: number;
  totalPoints: number;
  rank: number;
}

export interface GalleryImage {
  id: string;
  title: string;
  sportId: string;
  category: string;
  imageUrl: string;
  photographer: string;
  caption: string;
  matchId?: string;
}

