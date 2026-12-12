// ============================================================================
// SPORTXTREME EVENTS — Category-Isolated Rosters & Seeded Knockout Brackets
// Integrates stateful KnockoutEngine with DEMO_MATCHES & Live Store Sync
// ============================================================================

import { Match } from '../types';
import { DEMO_PLAYERS } from './players';
import { DEMO_TEAMS } from './teams';
import { DEMO_CLUBS } from './clubs';
import { DEMO_SPORTS } from './sports';
import { DEMO_EVENT_CATEGORIES } from './events';
import { DEMO_VENUES } from './venues';
import { ScoringEngine } from '../features/scoring/engine/scoring-engine';
import { getDefaultCategoryRuleConfig, CategoryRuleConfig } from '../config/sport-rules';
import {
  BracketNode,
  BracketParticipant,
  BracketRoundName,
  KnockoutBracket,
  advanceBracketMatch,
  generateKnockoutBracket,
} from '../features/knockout/knockout-engine';

// Phase 1 lightweight compatibility view interfaces (kept for Hub / tests)
export interface BracketSlot {
  id: string;
  matchId?: string;
  round: BracketRoundName;
  slotNumber: number;
  p1Name: string;
  p1Club: string;
  p2Name: string;
  p2Club: string;
  p1Score?: string;
  p2Score?: string;
  winner?: 'p1' | 'p2';
  status: 'completed' | 'live' | 'upcoming' | 'bye' | 'walkover' | 'withdrawal';
  isDemo: boolean;
}

export interface CategoryBracket {
  sportId: string;
  categoryId: string;
  roundOf16: BracketSlot[];
  quarterfinals: BracketSlot[];
  semifinals: BracketSlot[];
  finalMatch: BracketSlot;
  champion?: {
    name: string;
    club: string;
    isConfirmed: boolean;
  };
}

export function getClubFullName(clubId: string): string {
  if (clubId === 'bye') return 'Automatic BYE';
  return DEMO_CLUBS.find((c) => c.id === clubId)?.name || clubId;
}

const MALE_FIRST_NAMES = ['Aarav', 'Vivaan', 'Aditya', 'Rohan', 'Kabir', 'Siddharth', 'Karan', 'Ishaan', 'Pranav', 'Nikhil', 'Harsh', 'Devansh'];
const FEMALE_FIRST_NAMES = ['Ananya', 'Priya', 'Diya', 'Nisha', 'Meera', 'Riya', 'Kavya', 'Shreya', 'Kasturi', 'Nandini', 'Tanvi', 'Sana'];
const LAST_NAMES = ['Kulkarni', 'Deshmukh', 'Patil', 'Joshi', 'Sharma', 'Rane', 'Sawant', 'Bhosale', 'Naik', 'More', 'Kadam', 'Gokhale'];

function hashCode(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates strictly category-isolated registered competitors for any of the 113 categories.
 * Never leaks participants across unrelated categories.
 */
export function getCategoryRoster(sportId: string, categoryId: string, desiredCount = 8): BracketParticipant[] {
  const category = DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId);
  const participants: BracketParticipant[] = [];
  const usedIds = new Set<string>();

  // 1. Registered Teams explicitly belonging to THIS exact category
  const matchingTeams = DEMO_TEAMS.filter((t) => t.categoryId === categoryId);
  for (const team of matchingTeams) {
    if (!usedIds.has(team.id)) {
      usedIds.add(team.id);
      participants.push({
        id: team.id,
        name: team.name,
        shortName: team.name,
        clubId: team.clubId,
        clubName: getClubFullName(team.clubId),
        seed: participants.length + 1,
        isTeam: true,
        participantType: category?.type === 'doubles' ? 'doubles' : category?.type === 'relay' ? 'relay' : 'team',
      });
    }
  }

  // 2. Registered Players explicitly enrolled in THIS exact category
  const matchingPlayers = DEMO_PLAYERS.filter((p) => p.registeredCategoryIds.includes(categoryId));
  if (category?.type === 'doubles' && participants.length < 4) {
    // Pair players cleanly within the same club if category is doubles and no explicit team entry yet
    for (let i = 0; i + 1 < matchingPlayers.length; i += 2) {
      const a = matchingPlayers[i];
      const b = matchingPlayers[i + 1];
      const pairId = `pair-${categoryId}-${a.id}-${b.id}`;
      if (!usedIds.has(pairId)) {
        usedIds.add(pairId);
        participants.push({
          id: pairId,
          name: `${a.fullName} / ${b.fullName}`,
          shortName: `${a.displayName} / ${b.displayName}`,
          clubId: a.clubId,
          clubName: getClubFullName(a.clubId),
          seed: participants.length + 1,
          isTeam: true,
          participantType: 'doubles',
        });
      }
    }
  } else {
    for (const p of matchingPlayers) {
      if (!usedIds.has(p.id)) {
        usedIds.add(p.id);
        participants.push({
          id: p.id,
          name: p.fullName,
          shortName: p.displayName,
          clubId: p.clubId,
          clubName: getClubFullName(p.clubId),
          seed: participants.length + 1,
          isTeam: false,
          participantType: 'singles',
        });
      }
    }
  }

  // 3. Fill remaining demo slots up to desiredCount using category-isolated deterministic IDs
  const seedHash = hashCode(categoryId);
  const clubs = DEMO_CLUBS;
  let seq = 1;

  while (participants.length < desiredCount) {
    const club = clubs[(seedHash + seq) % clubs.length];
    const isFemaleCat = category?.gender === 'Women';
    const isMixed = category?.gender === 'Mixed';

    if (category?.type === 'team' || category?.type === 'relay') {
      const squadSuffix = category.type === 'relay' ? '4×50m Relay Squad' : `${sportId === 'football' ? 'FC' : 'XI'} Squad ${Math.ceil(seq / 4) || 1}`;
      const id = `demo-${categoryId}-team-${seq}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        participants.push({
          id,
          name: `${club.shortName} ${squadSuffix} #${seq}`,
          shortName: `${club.shortName} #${seq}`,
          clubId: club.id,
          clubName: club.name,
          seed: participants.length + 1,
          isTeam: true,
          participantType: category.type === 'relay' ? 'relay' : 'team',
        });
      }
    } else if (category?.type === 'doubles') {
      const fPoolA = isFemaleCat ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
      const fPoolB = isFemaleCat || isMixed ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
      const firstA = fPoolA[(seedHash + seq * 3) % fPoolA.length];
      const lastA = LAST_NAMES[(seedHash + seq * 5) % LAST_NAMES.length];
      const firstB = fPoolB[(seedHash + seq * 7 + 1) % fPoolB.length];
      const lastB = LAST_NAMES[(seedHash + seq * 11 + 2) % LAST_NAMES.length];
      const id = `demo-${categoryId}-pair-${seq}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        participants.push({
          id,
          name: `${firstA} ${lastA} / ${firstB} ${lastB}`,
          shortName: `${firstA[0]}. ${lastA} / ${firstB[0]}. ${lastB}`,
          clubId: club.id,
          clubName: club.name,
          seed: participants.length + 1,
          isTeam: true,
          participantType: 'doubles',
        });
      }
    } else {
      const fPool = isFemaleCat ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
      const first = fPool[(seedHash + seq * 3) % fPool.length];
      const last = LAST_NAMES[(seedHash + seq * 7 + 3) % LAST_NAMES.length];
      const id = `demo-${categoryId}-ply-${seq}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        participants.push({
          id,
          name: `${first} ${last}`,
          shortName: `${first[0]}. ${last}`,
          clubId: club.id,
          clubName: club.name,
          seed: participants.length + 1,
          isTeam: false,
          participantType: 'singles',
        });
      }
    }
    seq++;
  }

  return participants;
}

export function getCompactScorePair(match: Match): { s1: string; s2: string } {
  const s = match.scoreState;
  if (!s) return { s1: '—', s2: '—' };

  if (Array.isArray(s.sets) && typeof s.currentSetIndex === 'number') {
    if (s.gamesWon) {
      return { s1: String(s.gamesWon.p1 ?? 0), s2: String(s.gamesWon.p2 ?? 0) };
    }
    const lastSet = s.sets[s.currentSetIndex] || s.sets[0];
    return { s1: String(lastSet?.p1 ?? 0), s2: String(lastSet?.p2 ?? 0) };
  }
  if (typeof s.p1Goals === 'number') {
    return { s1: String(s.p1Goals), s2: String(s.p2Goals ?? 0) };
  }
  if (s.currentFrameScore) {
    return { s1: String(s.framesWon?.p1 ?? 0), s2: String(s.framesWon?.p2 ?? 0) };
  }
  if (s.innings1) {
    const i1 = `${s.innings1.runs}/${s.innings1.wickets}`;
    const i2 = s.innings2 ? `${s.innings2.runs}/${s.innings2.wickets}` : 'Yet to bat';
    return { s1: i1, s2: i2 };
  }
  if (typeof s.p1TotalPoints === 'number') {
    return { s1: String(s.p1TotalPoints), s2: String(s.p2TotalPoints ?? 0) };
  }
  if (s.result && s.result !== '*') {
    return s.result === '1-0' ? { s1: '1', s2: '0' } : s.result === '0-1' ? { s1: '0', s2: '1' } : { s1: '½', s2: '½' };
  }
  return { s1: match.status === 'live' ? 'LIVE' : '—', s2: match.status === 'live' ? 'LIVE' : '—' };
}

/**
 * Creates a full store-ready `Match` from a Knockout `BracketNode`
 */
export function createMatchFromBracketNode(
  node: BracketNode,
  bracket: KnockoutBracket,
  ruleConfig?: CategoryRuleConfig,
  customVenueId?: string
): Match {
  const sport = DEMO_SPORTS.find((s) => s.id === node.sportId);
  const category = DEMO_EVENT_CATEGORIES.find((c) => c.id === node.categoryId);
  const cfg = ruleConfig || getDefaultCategoryRuleConfig(node.sportId, node.categoryId, category?.name, category?.type);

  const p1 = node.participant1 || {
    id: `tbd-${node.id}-p1`,
    name: 'TBD (Previous Winner)',
    shortName: 'TBD',
    clubId: 'asa',
    clubName: 'Pending Feeder Tie',
    isTeam: false,
  };
  const p2 = node.participant2 || {
    id: `tbd-${node.id}-p2`,
    name: 'TBD (Previous Winner)',
    shortName: 'TBD',
    clubId: 'nmsa',
    clubName: 'Pending Feeder Tie',
    isTeam: false,
  };

  const initialState = ScoringEngine.getInitialState(node.sportId, {
    ...cfg,
    p1Id: p1.id,
    p2Id: p2.id,
    whiteParticipantId: p1.id,
    blackParticipantId: p2.id,
    sportVariant: node.sportId,
    isKnockout: true,
    format: cfg.pickleballFormat,
  });

  const nextNode = node.nextNodeId
    ? bracket.rounds[node.roundIndex + 1]?.nodes.find((n) => n.id === node.nextNodeId)
    : undefined;

  const isPlayable =
    Boolean(node.participant1 && node.participant2 && !node.participant1.isBye && !node.participant2.isBye) &&
    node.status !== 'waiting';

  const statusMap: Record<string, Match['status']> = {
    completed: 'completed',
    live: 'live',
    paused: 'paused',
    bye: 'bye',
    walkover: 'walkover',
    withdrawal: 'withdrawal',
    scheduled: 'upcoming',
    waiting: 'upcoming',
  };

  return {
    id: node.matchId || `mat-ko-${node.id}`,
    matchNumber: node.matchNumber,
    sportId: node.sportId,
    categoryId: node.categoryId,
    round: node.round,
    venueId: customVenueId || sport?.venueIds[0] || DEMO_VENUES[0].id,
    courtCourtNumber: `Arena Court ${node.slotNumber}`,
    scheduledTime: new Date(Date.UTC(2026, 11, 12, 9 + node.roundIndex * 3, node.slotNumber * 15)).toISOString(),
    status: statusMap[node.status] || 'upcoming',
    isFeatured: false,
    isDemo: true,
    bracketNodeId: node.id,
    bracketSlotNumber: node.slotNumber,
    nextMatchId: nextNode?.matchId,
    nextMatchSlot: node.nextSlotPosition || undefined,
    resultType: node.resultType,
    winnerId: node.winnerId,
    assignedOfficialId: 'off-1',
    participant1: {
      id: p1.id,
      name: p1.name,
      shortName: p1.shortName || p1.name.split(' ')[0],
      clubId: p1.isBye ? 'asa' : p1.clubId,
      seed: p1.seed,
      isTeam: p1.isTeam,
    },
    participant2: {
      id: p2.id,
      name: p2.name,
      shortName: p2.shortName || p2.name.split(' ')[0],
      clubId: p2.isBye ? 'nmsa' : p2.clubId,
      seed: p2.seed,
      isTeam: p2.isTeam,
    },
    score: {
      type: sport?.type || 'racquet',
      summaryText: node.scoreSummary || (isPlayable ? `${node.round} Fixture Ready` : 'Awaiting Upstream Result'),
    },
    scoreState: initialState,
    scoreHistory: [],
    lastUpdated: 'Just now',
  };
}

/**
 * Generates real `Match` objects for non-BYE playable & downstream nodes inside a bracket
 */
export function materializeBracketMatches(
  bracket: KnockoutBracket,
  ruleConfig?: CategoryRuleConfig
): Match[] {
  const created: Match[] = [];
  for (const rGroup of bracket.rounds) {
    for (const node of rGroup.nodes) {
      if (node.status === 'bye') continue;
      created.push(createMatchFromBracketNode(node, bracket, ruleConfig));
    }
  }
  return created;
}

/**
 * Builds persistent initial demonstration KnockoutBrackets seeded across key categories
 * and synchronizes showcase Match links so `/championship`, `/brackets`, `/live-scores`,
 * and `/demo-control` all read from one consistent source of truth.
 */
export function buildInitialDemoBrackets(baseMatches: Match[]): {
  brackets: Record<string, KnockoutBracket>;
  mergedMatches: Match[];
} {
  const brackets: Record<string, KnockoutBracket> = {};
  const extraMatches: Match[] = [];
  const matchPatchMap: Record<string, Partial<Match>> = {};

  // Helper: sync a bracket node with an existing showcase Match in DEMO_MATCHES
  const linkNodeToExistingMatch = (node: BracketNode, match: Match) => {
    const { s1, s2 } = getCompactScorePair(match);
    node.matchId = match.id;
    node.matchNumber = match.matchNumber;
    if (match.participant1.id.startsWith('tbd-') === false) {
      node.participant1 = {
        id: match.participant1.id,
        name: match.participant1.name,
        shortName: match.participant1.shortName,
        clubId: match.participant1.clubId,
        clubName: getClubFullName(match.participant1.clubId),
        seed: match.participant1.seed,
        isTeam: match.participant1.isTeam,
      };
    }
    if (match.participant2.id.startsWith('tbd-') === false) {
      node.participant2 = {
        id: match.participant2.id,
        name: match.participant2.name,
        shortName: match.participant2.shortName,
        clubId: match.participant2.clubId,
        clubName: getClubFullName(match.participant2.clubId),
        seed: match.participant2.seed,
        isTeam: match.participant2.isTeam,
      };
    }
    node.status =
      match.status === 'live'
        ? 'live'
        : match.status === 'completed'
        ? 'completed'
        : 'scheduled';
    node.p1Score = match.status === 'upcoming' ? undefined : s1;
    node.p2Score = match.status === 'upcoming' ? undefined : s2;
    node.scoreSummary = match.score?.summaryText;
    node.winnerId = match.winnerId;
    matchPatchMap[match.id] = {
      bracketNodeId: node.id,
      bracketSlotNumber: node.slotNumber,
      nextMatchId: node.nextNodeId ? undefined : undefined,
    };
  };

  // 1. BADMINTON Men's Singles Open (cat-badm-01): 8-player bracket (QF -> SF -> Final)
  // Links mat-bdm-119 (Completed QF), mat-bdm-101 (Live SF1), mat-bdm-123 (Final awaiting SF1 winner)
  {
    const roster8 = getCategoryRoster('badminton', 'cat-badm-01', 8);
    // Ensure Aryan (ply-101), Rohan D (ply-102), Rohan S (ply-149), Neil (ply-132), Aditya (ply-150), Devansh (ply-108) align
    const ordered: BracketParticipant[] = [
      { id: 'ply-101', name: 'Aryan Tendulkar', shortName: 'A. Tendulkar', clubId: 'asa', clubName: getClubFullName('asa'), seed: 1, isTeam: false, participantType: 'singles' },
      { id: 'ply-149', name: 'Rohan Sharma', shortName: 'R. Sharma', clubId: 'nerul-gymkhana', clubName: getClubFullName('nerul-gymkhana'), seed: 2, isTeam: false, participantType: 'singles' },
      { id: 'ply-108', name: 'Devansh Roy', shortName: 'D. Roy', clubId: 'asa', clubName: getClubFullName('asa'), seed: 3, isTeam: false, participantType: 'singles' },
      { id: 'ply-102', name: 'Rohan Deshmukh', shortName: 'R. Deshmukh', clubId: 'nerul-gymkhana', clubName: getClubFullName('nerul-gymkhana'), seed: 4, isTeam: false, participantType: 'singles' },
      { id: 'ply-150', name: 'Aditya Patil', shortName: 'A. Patil', clubId: 'asa', clubName: getClubFullName('asa'), seed: 5, isTeam: false, participantType: 'singles' },
      roster8.find((p) => p.id !== 'ply-101' && p.id !== 'ply-149' && p.id !== 'ply-108' && p.id !== 'ply-102' && p.id !== 'ply-150') || {
        id: 'demo-cat-badm-01-ply-6', name: 'Sameer Sawant', shortName: 'S. Sawant', clubId: 'nmmg', clubName: getClubFullName('nmmg'), seed: 6, isTeam: false,
      },
      { id: 'ply-132', name: 'Neil Fernandes', shortName: 'N. Fernandes', clubId: 'nmsa', clubName: getClubFullName('nmsa'), seed: 7, isTeam: false, participantType: 'singles' },
      { id: 'demo-cat-badm-01-ply-8', name: 'Kunal More', shortName: 'K. More', clubId: 'nmmg', clubName: getClubFullName('nmmg'), seed: 8, isTeam: false, participantType: 'singles' },
    ];

    let brk = generateKnockoutBracket({
      sportId: 'badminton',
      categoryId: 'cat-badm-01',
      sportCode: 'BDM',
      participants: ordered,
      drawMode: 'seeded',
    });

    // Advance QF1 (Aryan beats Kunal), QF2 (Rohan D beats Aditya), QF3 (Devansh beats Sameer), QF4 (mat-bdm-119 Rohan S beats Neil)
    const qf1 = brk.rounds[0].nodes[0];
    const qf2 = brk.rounds[0].nodes[1];
    const qf3 = brk.rounds[0].nodes[2];
    const qf4 = brk.rounds[0].nodes[3];

    const mQf4 = baseMatches.find((m) => m.id === 'mat-bdm-119');
    if (mQf4) linkNodeToExistingMatch(qf4, mQf4);

    brk = advanceBracketMatch(brk, { nodeIdOrMatchId: qf1.id, winnerId: 'ply-101', p1Score: '2', p2Score: '0', scoreSummary: '21-12, 21-15' }).bracket;
    brk = advanceBracketMatch(brk, { nodeIdOrMatchId: qf2.id, winnerId: 'ply-102', p1Score: '2', p2Score: '1', scoreSummary: '21-18, 17-21, 21-16' }).bracket;
    brk = advanceBracketMatch(brk, { nodeIdOrMatchId: qf3.id, winnerId: 'ply-108', p1Score: '2', p2Score: '0', scoreSummary: '21-14, 21-17' }).bracket;
    brk = advanceBracketMatch(brk, { nodeIdOrMatchId: qf4.id, winnerId: 'ply-149', p1Score: '2', p2Score: '0', scoreSummary: '21-14, 21-19' }).bracket;

    // Link SF1 -> mat-bdm-101 (LIVE), Complete SF2 -> Rohan Sharma def. Devansh Roy, Link Final -> mat-bdm-123
    const sf1 = brk.rounds[1].nodes[0];
    const sf2 = brk.rounds[1].nodes[1];
    const fnl = brk.rounds[2].nodes[0];

    const mSf1 = baseMatches.find((m) => m.id === 'mat-bdm-101');
    const mFnl = baseMatches.find((m) => m.id === 'mat-bdm-123');
    if (mSf1) {
      linkNodeToExistingMatch(sf1, mSf1);
      matchPatchMap[mSf1.id] = {
        bracketNodeId: sf1.id,
        bracketSlotNumber: sf1.slotNumber,
        nextMatchId: fnl.matchId,
        nextMatchSlot: 'p1',
      };
    }

    brk = advanceBracketMatch(brk, {
      nodeIdOrMatchId: sf2.id,
      winnerId: 'ply-149',
      p1Score: '0',
      p2Score: '2',
      scoreSummary: 'Rohan Sharma won 2-0 (21-16, 21-18)',
    }).bracket;

    if (mFnl) {
      brk.rounds[2].nodes[0].matchId = mFnl.id;
      brk.rounds[2].nodes[0].matchNumber = mFnl.matchNumber;
      brk.rounds[2].nodes[0].status = 'waiting';
      brk.rounds[2].nodes[0].participant1 = {
        id: 'tbd-sf1-bdm01',
        name: 'Winner SF-1 (A. Tendulkar / R. Deshmukh)',
        shortName: 'Winner SF-1',
        clubId: 'asa',
        clubName: 'Pending Semifinal 1',
        isTeam: false,
      };
      matchPatchMap[mFnl.id] = {
        bracketNodeId: fnl.id,
        bracketSlotNumber: 1,
      };
    }

    // Also link mQf4 nextMatchId to mSf2 if created
    if (mQf4) {
      matchPatchMap[mQf4.id] = { bracketNodeId: qf4.id, bracketSlotNumber: 4, nextMatchId: sf2.matchId, nextMatchSlot: 'p2' };
    }

    brackets['cat-badm-01'] = brk;
  }

  // 2. BADMINTON Boys Singles U15 (cat-badm-14): 6 Players with 2 Round-1 BYEs!
  {
    const roster6 = getCategoryRoster('badminton', 'cat-badm-14', 6);
    const brkBye = generateKnockoutBracket({
      sportId: 'badminton',
      categoryId: 'cat-badm-14',
      sportCode: 'B15',
      participants: roster6,
      drawMode: 'seeded',
    });
    brackets['cat-badm-14'] = brkBye;
    extraMatches.push(...materializeBracketMatches(brkBye).filter((m) => m.status !== 'bye'));
  }

  // 3. LAWN TENNIS Girls Singles U19 (cat-ten-04): Complete 4-Player Bracket with CONFIRMED CHAMPION
  {
    const roster4 = getCategoryRoster('lawn-tennis', 'cat-ten-04', 4);
    let brkChamp = generateKnockoutBracket({
      sportId: 'lawn-tennis',
      categoryId: 'cat-ten-04',
      sportCode: 'G19',
      participants: roster4,
      drawMode: 'seeded',
    });
    const sf1 = brkChamp.rounds[0].nodes[0];
    const sf2 = brkChamp.rounds[0].nodes[1];
    const fnl = brkChamp.rounds[1].nodes[0];
    brkChamp = advanceBracketMatch(brkChamp, { nodeIdOrMatchId: sf1.id, winnerId: sf1.participant1!.id, p1Score: '2', p2Score: '0', scoreSummary: '6-3, 6-2' }).bracket;
    brkChamp = advanceBracketMatch(brkChamp, { nodeIdOrMatchId: sf2.id, winnerId: sf2.participant2!.id, p1Score: '1', p2Score: '2', scoreSummary: '6-4, 3-6, 7-5' }).bracket;
    brkChamp = advanceBracketMatch(brkChamp, { nodeIdOrMatchId: fnl.id, winnerId: sf1.participant1!.id, p1Score: '2', p2Score: '0', scoreSummary: 'Champion Won 6-4, 6-2' }).bracket;
    brackets['cat-ten-04'] = brkChamp;
    extraMatches.push(...materializeBracketMatches(brkChamp));
  }

  // 4. PICKLEBALL Men's Open Doubles (cat-pck-02): 4 Doubles Pairs Bracket
  {
    const pairs4 = getCategoryRoster('pickleball', 'cat-pck-02', 4);
    const brkDoubles = generateKnockoutBracket({
      sportId: 'pickleball',
      categoryId: 'cat-pck-02',
      sportCode: 'PKD',
      participants: pairs4,
      drawMode: 'seeded',
    });
    const mPb117 = baseMatches.find((m) => m.id === 'mat-pb-117');
    if (mPb117) {
      linkNodeToExistingMatch(brkDoubles.rounds[0].nodes[0], mPb117);
      matchPatchMap[mPb117.id] = {
        bracketNodeId: brkDoubles.rounds[0].nodes[0].id,
        nextMatchId: brkDoubles.rounds[1].nodes[0].matchId,
        nextMatchSlot: 'p1',
      };
    }
    brackets['cat-pck-02'] = brkDoubles;
    extraMatches.push(
      ...materializeBracketMatches(brkDoubles).filter((m) => !baseMatches.some((bm) => bm.id === m.id))
    );
  }

  // 5. Seed remaining showcase knockout categories linked cleanly to their primary DEMO_MATCHES
  const showcaseSeeds: Array<{ sportId: string; categoryId: string; count: number; linkMatchIds: string[] }> = [
    { sportId: 'table-tennis', categoryId: 'cat-tt-01', count: 8, linkMatchIds: ['mat-tt-120', 'mat-tt-102'] },
    { sportId: 'squash', categoryId: 'cat-sqh-01', count: 8, linkMatchIds: ['mat-sqsh-121', 'mat-sqsh-103'] },
    { sportId: 'lawn-tennis', categoryId: 'cat-ten-05', count: 4, linkMatchIds: ['mat-ten-107'] },
    { sportId: 'football', categoryId: 'cat-ftb-01', count: 4, linkMatchIds: ['mat-ftb-108', 'mat-ftb-125'] },
    { sportId: 'chess', categoryId: 'cat-chs-01', count: 4, linkMatchIds: ['mat-chs-111'] },
    { sportId: 'carrom', categoryId: 'cat-car-01', count: 4, linkMatchIds: ['mat-crm-112'] },
    { sportId: 'billiards-snooker', categoryId: 'cat-snk-01', count: 4, linkMatchIds: ['mat-cue-104'] },
    { sportId: 'leather-cricket', categoryId: 'cat-lcri-01', count: 4, linkMatchIds: ['mat-lcrk-110'] },
    { sportId: 'tennis-cricket', categoryId: 'cat-tcri-01', count: 4, linkMatchIds: ['mat-tcrk-114'] },
    { sportId: 'ladies-turf-cricket', categoryId: 'cat-wtcri-01', count: 4, linkMatchIds: ['mat-ltcrk-109'] },
  ];

  for (const seed of showcaseSeeds) {
    const roster = getCategoryRoster(seed.sportId, seed.categoryId, seed.count);
    let brk = generateKnockoutBracket({
      sportId: seed.sportId,
      categoryId: seed.categoryId,
      participants: roster,
      drawMode: 'seeded',
    });

    // Attach existing live / completed showcase matches onto first available round slots cleanly
    for (const mId of seed.linkMatchIds) {
      const m = baseMatches.find((bm) => bm.id === mId);
      if (!m) continue;
      const rIdx =
        m.round.toLowerCase().includes('final') && !m.round.toLowerCase().includes('semi') && !m.round.toLowerCase().includes('quarter')
          ? brk.rounds.length - 1
          : m.round.toLowerCase().includes('semi') && brk.rounds.length >= 2
          ? brk.rounds.length - 2
          : 0;
      const targetGroup = brk.rounds[rIdx];
      const slot = targetGroup?.nodes.find((n) => !baseMatches.some((bm) => bm.id === n.matchId));
      if (slot) {
        linkNodeToExistingMatch(slot, m);
        const nextNode = slot.nextNodeId ? brk.rounds[slot.roundIndex + 1]?.nodes.find((nx) => nx.id === slot.nextNodeId) : undefined;
        matchPatchMap[m.id] = {
          bracketNodeId: slot.id,
          bracketSlotNumber: slot.slotNumber,
          nextMatchId: nextNode?.matchId,
          nextMatchSlot: slot.nextSlotPosition || undefined,
        };
        if (m.status === 'completed' && m.winnerId) {
          brk = advanceBracketMatch(brk, {
            nodeIdOrMatchId: slot.id,
            winnerId: m.winnerId,
            p1Score: slot.p1Score,
            p2Score: slot.p2Score,
            scoreSummary: m.score?.summaryText || 'Completed',
          }).bracket;
        }
      }
    }

    brackets[seed.categoryId] = brk;
    const matList = materializeBracketMatches(brk);
    for (const gm of matList) {
      if (!baseMatches.some((bm) => bm.id === gm.id) && !extraMatches.some((em) => em.id === gm.id)) {
        extraMatches.push(gm);
      }
    }
  }

  const mergedMatches = [
    ...baseMatches.map((m) => (matchPatchMap[m.id] ? { ...m, ...matchPatchMap[m.id] } : m)),
    ...extraMatches,
  ].filter(
    (m) => m.status !== 'completed' && m.status !== 'upcoming' && m.status !== 'scheduled'
  );

  return { brackets, mergedMatches };
}

/**
 * Compatibility bridge converting a `KnockoutBracket` (or generating an on-demand
 * strictly category-isolated bracket) into `CategoryBracket` for ChampionshipHub preview.
 */
export function buildCategoryBracket(
  sportId: string,
  categoryId: string,
  allMatches: Match[],
  persistedBracket?: KnockoutBracket
): CategoryBracket {
  const sourceBracket =
    persistedBracket ||
    (() => {
      const catMatches = allMatches.filter((m) => m.sportId === sportId && m.categoryId === categoryId);
      const roster = getCategoryRoster(sportId, categoryId, catMatches.length > 4 ? 8 : 8);
      let b = generateKnockoutBracket({
        sportId,
        categoryId,
        participants: roster,
        drawMode: 'seeded',
      });
      // Inject category matches if any match already exists for this category
      catMatches.slice(0, 4).forEach((m, idx) => {
        const slot = b.rounds[0]?.nodes[idx];
        if (slot) {
          slot.matchId = m.id;
          slot.participant1 = {
            id: m.participant1.id,
            name: m.participant1.name,
            clubId: m.participant1.clubId,
            clubName: getClubFullName(m.participant1.clubId),
            isTeam: m.participant1.isTeam,
          };
          slot.participant2 = {
            id: m.participant2.id,
            name: m.participant2.name,
            clubId: m.participant2.clubId,
            clubName: getClubFullName(m.participant2.clubId),
            isTeam: m.participant2.isTeam,
          };
          if (m.status === 'completed' && m.winnerId) {
            const pair = getCompactScorePair(m);
            b = advanceBracketMatch(b, {
              nodeIdOrMatchId: slot.id,
              winnerId: m.winnerId,
              p1Score: pair.s1,
              p2Score: pair.s2,
              scoreSummary: m.score?.summaryText || 'Completed',
            }).bracket;
          } else if (m.status === 'live') {
            const pair = getCompactScorePair(m);
            slot.status = 'live';
            slot.p1Score = pair.s1;
            slot.p2Score = pair.s2;
          }
        }
      });
      return b;
    })();

  const toSlot = (n: BracketNode, fallbackRound: BracketRoundName): BracketSlot => ({
    id: n.id,
    matchId: n.matchId,
    round: n.round || fallbackRound,
    slotNumber: n.slotNumber,
    p1Name: n.participant1?.name || 'TBD',
    p1Club: n.participant1?.clubName || 'Awaiting Winner',
    p2Name: n.participant2?.name || 'TBD',
    p2Club: n.participant2?.clubName || 'Awaiting Winner',
    p1Score: n.p1Score,
    p2Score: n.p2Score,
    winner: n.winnerId && n.participant1?.id === n.winnerId ? 'p1' : n.winnerId && n.participant2?.id === n.winnerId ? 'p2' : undefined,
    status:
      n.status === 'live'
        ? 'live'
        : n.status === 'bye'
        ? 'bye'
        : n.status === 'walkover'
        ? 'walkover'
        : n.status === 'withdrawal'
        ? 'withdrawal'
        : n.status === 'completed'
        ? 'completed'
        : 'upcoming',
    isDemo: n.isDemo,
  });

  const findRound = (name: BracketRoundName) =>
    sourceBracket.rounds.find((r) => r.roundName === name)?.nodes.map((n) => toSlot(n, name)) || [];

  const roundOf16 = findRound('Round of 16');
  const quarterfinals = findRound('Quarterfinal');
  const semifinals = findRound('Semifinal');
  const finals = findRound('Final');

  return {
    sportId,
    categoryId,
    roundOf16,
    quarterfinals,
    semifinals,
    finalMatch: finals[0] || {
      id: `empty-fnl-${categoryId}`,
      round: 'Final',
      slotNumber: 1,
      p1Name: 'TBD',
      p1Club: 'Pending',
      p2Name: 'TBD',
      p2Club: 'Pending',
      status: 'upcoming',
      isDemo: true,
    },
    champion: sourceBracket.champion
      ? {
          name: sourceBracket.champion.name,
          club: sourceBracket.champion.clubName,
          isConfirmed: true,
        }
      : undefined,
  };
}
