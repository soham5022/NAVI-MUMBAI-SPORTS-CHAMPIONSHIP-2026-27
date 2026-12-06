// ============================================================================
// SPORTXTREME EVENTS — Reusable Knockout Tournament Bracket Engine
// Supports R64 -> R32 -> R16 -> Quarterfinal -> Semifinal -> Final -> Champion
// Handles BYEs, Random / Seeded / Manual Draws, Walkovers, Withdrawals,
// Duplicate Advancement Prevention & Downstream Result Correction Guards
// ============================================================================

import { MatchResultType } from '../../types';

export type BracketRoundName =
  | 'Round of 64'
  | 'Round of 32'
  | 'Round of 16'
  | 'Quarterfinal'
  | 'Semifinal'
  | 'Final';

export type DrawMode = 'seeded' | 'random' | 'manual';

export type BracketNodeStatus =
  | 'waiting'
  | 'scheduled'
  | 'live'
  | 'paused'
  | 'completed'
  | 'bye'
  | 'walkover'
  | 'withdrawal'
  | 'review_required';

export interface BracketParticipant {
  id: string;
  name: string;
  shortName?: string;
  clubId: string;
  clubName: string;
  seed?: number;
  isTeam: boolean;
  participantType?: 'singles' | 'doubles' | 'team' | 'relay';
  isBye?: boolean;
}

export interface BracketNode {
  id: string;
  matchId?: string;
  matchNumber: string;
  sportId: string;
  categoryId: string;
  round: BracketRoundName;
  roundIndex: number; // 0 = earliest round generated in bracket
  slotNumber: number; // 1-indexed inside round
  participant1: BracketParticipant | null;
  participant2: BracketParticipant | null;
  p1Score?: string;
  p2Score?: string;
  scoreSummary?: string;
  status: BracketNodeStatus;
  resultType?: MatchResultType;
  winnerId?: string;
  loserId?: string;
  nextNodeId: string | null;
  nextSlotPosition: 'p1' | 'p2' | null;
  previousNodeIds: [string, string] | null;
  requiresTieBreakApproval?: boolean;
  requiresAdminReview?: boolean;
  adminReviewReason?: string;
  isDemo: boolean;
}

export interface BracketRoundGroup {
  roundIndex: number;
  roundName: BracketRoundName;
  nodes: BracketNode[];
}

export interface KnockoutBracket {
  id: string;
  sportId: string;
  categoryId: string;
  format: 'knockout';
  drawMode: DrawMode;
  bracketSize: number; // 2, 4, 8, 16, 32, 64
  participantCount: number;
  byeCount: number;
  participants: BracketParticipant[];
  rounds: BracketRoundGroup[];
  champion?: {
    participantId: string;
    name: string;
    clubId: string;
    clubName: string;
    confirmedAt: string;
  };
  lastUpdated: string;
  isDemo: boolean;
}

export interface GenerateBracketInput {
  sportId: string;
  categoryId: string;
  sportCode?: string;
  participants: BracketParticipant[];
  drawMode?: DrawMode;
  rng?: () => number;
  isDemo?: boolean;
}

export interface ProgressionResult {
  bracket: KnockoutBracket;
  changedNodeIds: string[];
  requiresAdminReview: boolean;
  affectedDownstreamIds: string[];
  message: string;
}

const BYE_PARTICIPANT = (slotNum: number): BracketParticipant => ({
  id: `BYE-${slotNum}`,
  name: 'BYE',
  shortName: 'BYE',
  clubId: 'bye',
  clubName: 'Automatic Advancement',
  isTeam: false,
  isBye: true,
});

export function nextPowerOfTwo(count: number): number {
  if (count <= 2) return 2;
  let size = 2;
  while (size < count && size < 64) {
    size *= 2;
  }
  return size;
}

export function getRoundNamesForBracketSize(bracketSize: number): BracketRoundName[] {
  const allRounds: BracketRoundName[] = [
    'Round of 64',
    'Round of 32',
    'Round of 16',
    'Quarterfinal',
    'Semifinal',
    'Final',
  ];
  const roundCount = Math.max(1, Math.round(Math.log2(bracketSize)));
  return allRounds.slice(allRounds.length - roundCount);
}

/**
 * Generates textbook seeded bracket pairing indices (1-based) so Seed 1 & 2
 * are placed on opposite halves and Round 1 BYEs favor top seeds symmetrically.
 * Example (8): [1, 8, 4, 5, 2, 7, 3, 6] => Matches: (1v8), (4v5), (2v7), (3v6)
 */
export function generateSeedPairingPositions(bracketSize: number): number[] {
  let seeds = [1, 2];
  while (seeds.length < bracketSize) {
    const nextMax = seeds.length * 2 + 1;
    const expanded: number[] = [];
    for (let i = 0; i < seeds.length; i += 2) {
      const top = seeds[i];
      const bottom = seeds[i + 1];
      expanded.push(top, nextMax - top);
      expanded.push(nextMax - bottom, bottom);
    }
    seeds = expanded;
  }
  return seeds;
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createBracketId(sportId: string, categoryId: string): string {
  return `brk-${sportId}-${categoryId}`;
}

export function generateKnockoutBracket(input: GenerateBracketInput): KnockoutBracket {
  const {
    sportId,
    categoryId,
    sportCode = sportId.toUpperCase().slice(0, 4),
    participants,
    drawMode = 'seeded',
    rng = Math.random,
    isDemo = true,
  } = input;

  if (participants.length < 2) {
    throw new Error('Knockout bracket requires at least 2 participants in this event category.');
  }

  const trimmedParticipants = participants.slice(0, 64);
  const bracketSize = nextPowerOfTwo(trimmedParticipants.length);
  const byeCount = bracketSize - trimmedParticipants.length;
  const roundNames = getRoundNamesForBracketSize(bracketSize);

  // Order entrants according to draw mode
  let orderedPool: BracketParticipant[];
  if (drawMode === 'random') {
    orderedPool = shuffleWithRng(trimmedParticipants, rng);
  } else if (drawMode === 'seeded') {
    orderedPool = [...trimmedParticipants].sort((a, b) => (a.seed ?? 999) - (b.seed ?? 999));
  } else {
    orderedPool = [...trimmedParticipants];
  }

  // Place participants into canonical pairing slots so BYEs spread across opposite halves
  // and top positions receive BYEs first without ever causing BYE vs BYE.
  const pairingPositions = generateSeedPairingPositions(bracketSize);
  const firstRoundSlots: BracketParticipant[] = new Array(bracketSize);

  for (let i = 0; i < bracketSize; i++) {
    const seedPos = pairingPositions[i]; // 1..bracketSize
    if (seedPos <= orderedPool.length) {
      firstRoundSlots[i] = orderedPool[seedPos - 1];
    } else {
      firstRoundSlots[i] = BYE_PARTICIPANT(seedPos);
    }
  }

  const bracketId = createBracketId(sportId, categoryId);
  const rounds: BracketRoundGroup[] = [];
  let matchCounter = 1;

  for (let rIdx = 0; rIdx < roundNames.length; rIdx++) {
    const roundName = roundNames[rIdx];
    const matchCount = bracketSize / Math.pow(2, rIdx + 1);
    const nodes: BracketNode[] = [];

    for (let sIdx = 0; sIdx < matchCount; sIdx++) {
      const nodeId = `bn-${categoryId}-r${rIdx}-m${sIdx + 1}`;
      const nextNodeId =
        rIdx < roundNames.length - 1 ? `bn-${categoryId}-r${rIdx + 1}-m${Math.floor(sIdx / 2) + 1}` : null;
      const nextSlotPosition: 'p1' | 'p2' | null =
        nextNodeId !== null ? (sIdx % 2 === 0 ? 'p1' : 'p2') : null;
      const previousNodeIds: [string, string] | null =
        rIdx > 0
          ? [`bn-${categoryId}-r${rIdx - 1}-m${sIdx * 2 + 1}`, `bn-${categoryId}-r${rIdx - 1}-m${sIdx * 2 + 2}`]
          : null;

      const p1 = rIdx === 0 ? firstRoundSlots[sIdx * 2] : null;
      const p2 = rIdx === 0 ? firstRoundSlots[sIdx * 2 + 1] : null;

      const isPlayableRoundOne = rIdx === 0 && p1 && p2 && !p1.isBye && !p2.isBye;
      const matchNumStr = `M-${sportCode}-${categoryId.split('-').pop()?.toUpperCase() || 'KO'}-${String(matchCounter).padStart(2, '0')}`;
      matchCounter++;

      nodes.push({
        id: nodeId,
        matchId: `mat-ko-${categoryId}-r${rIdx}-m${sIdx + 1}`,
        matchNumber: matchNumStr,
        sportId,
        categoryId,
        round: roundName,
        roundIndex: rIdx,
        slotNumber: sIdx + 1,
        participant1: p1,
        participant2: p2,
        status: rIdx === 0 ? (isPlayableRoundOne ? 'scheduled' : 'bye') : 'waiting',
        nextNodeId,
        nextSlotPosition,
        previousNodeIds,
        isDemo,
      });
    }

    rounds.push({
      roundIndex: rIdx,
      roundName,
      nodes,
    });
  }

  let bracket: KnockoutBracket = {
    id: bracketId,
    sportId,
    categoryId,
    format: 'knockout',
    drawMode,
    bracketSize,
    participantCount: trimmedParticipants.length,
    byeCount,
    participants: orderedPool,
    rounds,
    lastUpdated: new Date().toISOString(),
    isDemo,
  };

  // Resolve all Round 1 BYEs and propagate winners automatically
  bracket = resolveInitialByes(bracket);
  return bracket;
}

export function findBracketNode(bracket: KnockoutBracket, nodeIdOrMatchId: string): BracketNode | undefined {
  for (const r of bracket.rounds) {
    const found = r.nodes.find((n) => n.id === nodeIdOrMatchId || n.matchId === nodeIdOrMatchId);
    if (found) return found;
  }
  return undefined;
}

function cloneBracket(bracket: KnockoutBracket): KnockoutBracket {
  return JSON.parse(JSON.stringify(bracket));
}

function setNodeWinnerSlot(
  targetNode: BracketNode,
  slot: 'p1' | 'p2',
  winnerParticipant: BracketParticipant
) {
  if (slot === 'p1') {
    targetNode.participant1 = winnerParticipant;
  } else {
    targetNode.participant2 = winnerParticipant;
  }
  if (
    targetNode.participant1 &&
    targetNode.participant2 &&
    !targetNode.participant1.isBye &&
    !targetNode.participant2.isBye &&
    targetNode.status === 'waiting'
  ) {
    targetNode.status = 'scheduled';
  }
}

/**
 * Ensures a winner is never duplicated across sibling nodes in the target round
 * and only populates its designated feeder slot (`p1` or `p2`).
 */
function placeWinnerInNextRoundSafely(
  bracket: KnockoutBracket,
  sourceNode: BracketNode,
  winner: BracketParticipant,
  changedIds: Set<string>
) {
  if (!sourceNode.nextNodeId || !sourceNode.nextSlotPosition) {
    // Source node was Championship Final -> Crown Champion
    bracket.champion = {
      participantId: winner.id,
      name: winner.name,
      clubId: winner.clubId,
      clubName: winner.clubName,
      confirmedAt: new Date().toISOString(),
    };
    return;
  }

  const nextRoundGroup = bracket.rounds[sourceNode.roundIndex + 1];
  if (!nextRoundGroup) return;

  // Duplicate prevention sweep: remove this winner from any OTHER node in the next round
  for (const sibling of nextRoundGroup.nodes) {
    if (sibling.id !== sourceNode.nextNodeId) {
      if (sibling.participant1?.id === winner.id) sibling.participant1 = null;
      if (sibling.participant2?.id === winner.id) sibling.participant2 = null;
    }
  }

  const nextNode = nextRoundGroup.nodes.find((n) => n.id === sourceNode.nextNodeId);
  if (!nextNode) return;

  // Prevent accidentally putting same participant in BOTH slots of the next node
  const oppositeSlot = sourceNode.nextSlotPosition === 'p1' ? 'p2' : 'p1';
  const oppositeParticipant = oppositeSlot === 'p1' ? nextNode.participant1 : nextNode.participant2;
  if (oppositeParticipant?.id === winner.id) {
    if (oppositeSlot === 'p1') nextNode.participant1 = null;
    else nextNode.participant2 = null;
  }

  setNodeWinnerSlot(nextNode, sourceNode.nextSlotPosition, winner);
  changedIds.add(nextNode.id);
}

export function resolveInitialByes(inputBracket: KnockoutBracket): KnockoutBracket {
  const bracket = cloneBracket(inputBracket);
  const changedIds = new Set<string>();
  const r0 = bracket.rounds[0];
  if (!r0) return bracket;

  for (const node of r0.nodes) {
    const p1Bye = node.participant1?.isBye;
    const p2Bye = node.participant2?.isBye;

    if (p1Bye && !p2Bye && node.participant2) {
      node.status = 'bye';
      node.resultType = 'bye';
      node.winnerId = node.participant2.id;
      node.loserId = node.participant1?.id;
      node.scoreSummary = 'BYE — Advanced';
      node.p1Score = 'BYE';
      node.p2Score = 'ADV';
      changedIds.add(node.id);
      placeWinnerInNextRoundSafely(bracket, node, node.participant2, changedIds);
    } else if (p2Bye && !p1Bye && node.participant1) {
      node.status = 'bye';
      node.resultType = 'bye';
      node.winnerId = node.participant1.id;
      node.loserId = node.participant2?.id;
      node.scoreSummary = 'BYE — Advanced';
      node.p1Score = 'ADV';
      node.p2Score = 'BYE';
      changedIds.add(node.id);
      placeWinnerInNextRoundSafely(bracket, node, node.participant1, changedIds);
    }
  }

  bracket.lastUpdated = new Date().toISOString();
  return bracket;
}

export function advanceBracketMatch(
  inputBracket: KnockoutBracket,
  params: {
    nodeIdOrMatchId: string;
    winnerId?: string;
    resultType?: MatchResultType;
    p1Score?: string;
    p2Score?: string;
    scoreSummary: string;
    requiresTieBreakApproval?: boolean;
  }
): ProgressionResult {
  const bracket = cloneBracket(inputBracket);
  const node = findBracketNode(bracket, params.nodeIdOrMatchId);

  if (!node) {
    return {
      bracket: inputBracket,
      changedNodeIds: [],
      requiresAdminReview: false,
      affectedDownstreamIds: [],
      message: 'Bracket match slot not found.',
    };
  }

  // Chess / Football Knockout Draw Rule: Draws must never auto-advance a participant
  if (params.resultType === 'draw' && !params.winnerId) {
    node.status = 'completed';
    node.resultType = 'draw';
    node.requiresTieBreakApproval = true;
    node.p1Score = params.p1Score ?? '½';
    node.p2Score = params.p2Score ?? '½';
    node.scoreSummary = params.scoreSummary || 'Draw — Organizer-approved tie-break required to advance';
    bracket.lastUpdated = new Date().toISOString();

    return {
      bracket,
      changedNodeIds: [node.id],
      requiresAdminReview: true,
      affectedDownstreamIds: node.nextNodeId ? [node.nextNodeId] : [],
      message: 'Knockout match drawn. Organizer-approved tie-break winner is required before next-round advancement.',
    };
  }

  if (!params.winnerId) {
    return {
      bracket: inputBracket,
      changedNodeIds: [],
      requiresAdminReview: false,
      affectedDownstreamIds: [],
      message: 'A confirmed winnerId is required to advance in knockout play.',
    };
  }

  const p1Match = node.participant1?.id === params.winnerId;
  const p2Match = node.participant2?.id === params.winnerId;
  if (!p1Match && !p2Match) {
    return {
      bracket: inputBracket,
      changedNodeIds: [],
      requiresAdminReview: false,
      affectedDownstreamIds: [],
      message: `Winner ${params.winnerId} is not a participant in ${node.matchNumber}.`,
    };
  }

  const winnerParticipant = p1Match ? node.participant1! : node.participant2!;
  const loserParticipant = p1Match ? node.participant2 : node.participant1;

  // Idempotent guard: if already completed with the SAME winner and scoreSummary, avoid duplicate progression
  if (
    (node.status === 'completed' || node.status === 'walkover' || node.status === 'withdrawal') &&
    node.winnerId === winnerParticipant.id &&
    node.scoreSummary === params.scoreSummary
  ) {
    const nextNode = node.nextNodeId ? findBracketNode(bracket, node.nextNodeId) : undefined;
    const alreadyPlaced =
      !nextNode ||
      (node.nextSlotPosition === 'p1'
        ? nextNode.participant1?.id === winnerParticipant.id
        : nextNode.participant2?.id === winnerParticipant.id);
    if (alreadyPlaced) {
      return {
        bracket: inputBracket,
        changedNodeIds: [],
        requiresAdminReview: false,
        affectedDownstreamIds: [],
        message: 'Winner already advanced (duplicate advancement prevented).',
      };
    }
  }

  const rType: MatchResultType = params.resultType || 'normal';
  node.winnerId = winnerParticipant.id;
  node.loserId = loserParticipant?.id;
  node.resultType = rType;
  node.requiresTieBreakApproval = false;
  node.requiresAdminReview = false;
  node.status = rType === 'walkover' ? 'walkover' : rType === 'withdrawal' ? 'withdrawal' : 'completed';
  node.p1Score = params.p1Score ?? (p1Match ? 'W' : rType === 'walkover' ? 'W/O' : 'L');
  node.p2Score = params.p2Score ?? (p2Match ? 'W' : rType === 'walkover' ? 'W/O' : 'L');
  node.scoreSummary = params.scoreSummary;

  const changedIds = new Set<string>([node.id]);
  placeWinnerInNextRoundSafely(bracket, node, winnerParticipant, changedIds);
  bracket.lastUpdated = new Date().toISOString();

  return {
    bracket,
    changedNodeIds: Array.from(changedIds),
    requiresAdminReview: false,
    affectedDownstreamIds: [],
    message: node.nextNodeId
      ? `${winnerParticipant.name} advanced to next round.`
      : `${winnerParticipant.name} crowned Category Champion!`,
  };
}

/**
 * Inspects downstream matches starting from `startNode.nextNodeId`.
 * Returns any downstream node IDs that have already started (`live`/`paused`) or concluded (`completed`/`walkover`/`withdrawal`).
 */
export function findPlayedDownstreamNodes(
  bracket: KnockoutBracket,
  startNode: BracketNode
): BracketNode[] {
  const played: BracketNode[] = [];
  let currentNextId = startNode.nextNodeId;
  while (currentNextId) {
    const downstream = findBracketNode(bracket, currentNextId);
    if (!downstream) break;
    if (
      downstream.status === 'live' ||
      downstream.status === 'paused' ||
      downstream.status === 'completed' ||
      downstream.status === 'walkover' ||
      downstream.status === 'withdrawal'
    ) {
      played.push(downstream);
    }
    currentNextId = downstream.nextNodeId;
  }
  return played;
}

/**
 * Result Correction with Downstream Integrity Protection:
 * - Same winner / score-only fix: updates scores without disturbing downstream brackets.
 * - Winner changed & downstream not yet played: safely swaps participant in next round.
 * - Winner changed & downstream ALREADY played: blocks silent corruption and requires `adminApproved: true`.
 */
export function correctBracketMatchResult(
  inputBracket: KnockoutBracket,
  params: {
    nodeIdOrMatchId: string;
    newWinnerId: string;
    newP1Score?: string;
    newP2Score?: string;
    newScoreSummary: string;
    reason: string;
    adminApproved?: boolean;
  }
): ProgressionResult {
  const bracket = cloneBracket(inputBracket);
  const node = findBracketNode(bracket, params.nodeIdOrMatchId);

  if (!node) {
    return {
      bracket: inputBracket,
      changedNodeIds: [],
      requiresAdminReview: false,
      affectedDownstreamIds: [],
      message: 'Bracket match slot not found.',
    };
  }

  const isSameWinner = node.winnerId === params.newWinnerId;
  if (isSameWinner) {
    node.p1Score = params.newP1Score ?? node.p1Score;
    node.p2Score = params.newP2Score ?? node.p2Score;
    node.scoreSummary = params.newScoreSummary;
    bracket.lastUpdated = new Date().toISOString();
    return {
      bracket,
      changedNodeIds: [node.id],
      requiresAdminReview: false,
      affectedDownstreamIds: [],
      message: `Score corrected for ${node.matchNumber}; winner unchanged.`,
    };
  }

  const playedDownstream = findPlayedDownstreamNodes(bracket, node);
  if (playedDownstream.length > 0 && !params.adminApproved) {
    node.requiresAdminReview = true;
    node.adminReviewReason = params.reason;
    return {
      bracket,
      changedNodeIds: [node.id],
      requiresAdminReview: true,
      affectedDownstreamIds: playedDownstream.map((d) => d.id),
      message: `Administrative review required: correcting ${node.matchNumber} affects ${playedDownstream.length} downstream match(es) that already have activity.`,
    };
  }

  // Validate new winner is one of the competitors in this slot
  const newWinnerParticipant =
    node.participant1?.id === params.newWinnerId
      ? node.participant1
      : node.participant2?.id === params.newWinnerId
      ? node.participant2
      : null;

  if (!newWinnerParticipant) {
    return {
      bracket: inputBracket,
      changedNodeIds: [],
      requiresAdminReview: false,
      affectedDownstreamIds: [],
      message: 'Corrected winner does not belong to this match.',
    };
  }

  const oldWinnerId = node.winnerId;
  const changedIds = new Set<string>([node.id]);

  // Apply correction on source node
  node.winnerId = newWinnerParticipant.id;
  node.loserId =
    node.participant1?.id === newWinnerParticipant.id
      ? node.participant2?.id
      : node.participant1?.id;
  node.resultType = params.adminApproved ? 'admin_override' : node.resultType || 'normal';
  node.status = 'completed';
  node.requiresAdminReview = false;
  node.adminReviewReason = undefined;
  node.p1Score = params.newP1Score ?? node.p1Score;
  node.p2Score = params.newP2Score ?? node.p2Score;
  node.scoreSummary = `${params.newScoreSummary} (Corrected: ${params.reason})`;

  // Reset invalidated downstream chain if admin approved recalculation
  let cursorNextId = node.nextNodeId;
  let cursorSlot = node.nextSlotPosition;
  let isFirstStep = true;

  while (cursorNextId) {
    const down = findBracketNode(bracket, cursorNextId);
    if (!down) break;

    changedIds.add(down.id);

    if (isFirstStep && cursorSlot) {
      if (cursorSlot === 'p1') down.participant1 = newWinnerParticipant;
      else down.participant2 = newWinnerParticipant;
      isFirstStep = false;
    } else if (cursorSlot && oldWinnerId) {
      // Remove stale old winner from deeper rounds
      if (down.participant1?.id === oldWinnerId) down.participant1 = null;
      if (down.participant2?.id === oldWinnerId) down.participant2 = null;
    }

    // If downstream had already started/completed involving the invalidated winner, reset it safely
    if (
      down.status === 'completed' ||
      down.status === 'live' ||
      down.status === 'paused' ||
      down.status === 'walkover' ||
      down.status === 'withdrawal'
    ) {
      down.winnerId = undefined;
      down.loserId = undefined;
      down.p1Score = undefined;
      down.p2Score = undefined;
      down.resultType = undefined;
      down.scoreSummary = 'Reset due to upstream result correction';
      down.status =
        down.participant1 && down.participant2 && !down.participant1.isBye && !down.participant2.isBye
          ? 'scheduled'
          : 'waiting';
    }

    cursorSlot = down.nextSlotPosition;
    cursorNextId = down.nextNodeId;
  }

  // Clear or update Champion appropriately
  if (!node.nextNodeId) {
    bracket.champion = {
      participantId: newWinnerParticipant.id,
      name: newWinnerParticipant.name,
      clubId: newWinnerParticipant.clubId,
      clubName: newWinnerParticipant.clubName,
      confirmedAt: new Date().toISOString(),
    };
  } else {
    bracket.champion = undefined;
  }

  bracket.lastUpdated = new Date().toISOString();

  return {
    bracket,
    changedNodeIds: Array.from(changedIds),
    requiresAdminReview: false,
    affectedDownstreamIds: playedDownstream.map((d) => d.id),
    message: `Result corrected and bracket safely recalculated (${changedIds.size} node(s) updated).`,
  };
}

// ============================================================================
// Multi-Participant Qualification Engine (Swimming & CrossFit)
// Must NOT automatically eliminate participants before qualification rules are configured
// ============================================================================

export interface PerformanceCompetitorEntry {
  participantId: string;
  participantName: string;
  clubId: string;
  rank?: number;
  finishTimeMillis?: number;
  status: string;
  qualificationStatus?: 'pending' | 'qualified' | 'eliminated' | 'reserve';
}

export interface PerformanceQualificationRule {
  qualifyTopN: number;
  qualifyingTimeMillis?: number;
  qualificationConfigured: boolean;
}

export function evaluatePerformanceQualification<T extends PerformanceCompetitorEntry>(
  entries: T[],
  rule: PerformanceQualificationRule
): T[] {
  return entries.map((entry) => {
    if (!rule.qualificationConfigured) {
      return {
        ...entry,
        qualificationStatus: 'pending',
      };
    }

    if (entry.status === 'dns' || entry.status === 'dnf' || entry.status === 'dq') {
      return {
        ...entry,
        qualificationStatus: 'eliminated',
      };
    }

    if (entry.status !== 'finished' || typeof entry.rank !== 'number') {
      return {
        ...entry,
        qualificationStatus: 'pending',
      };
    }

    const meetsRank = entry.rank <= rule.qualifyTopN;
    const meetsTime =
      typeof rule.qualifyingTimeMillis === 'number' && typeof entry.finishTimeMillis === 'number'
        ? entry.finishTimeMillis <= rule.qualifyingTimeMillis
        : false;

    return {
      ...entry,
      qualificationStatus: meetsRank || meetsTime ? 'qualified' : 'eliminated',
    };
  });
}
