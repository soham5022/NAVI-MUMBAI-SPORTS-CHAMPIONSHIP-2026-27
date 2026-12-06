import React from 'react';
import { Match } from '../../types';
import { formatOvers } from '../../features/scoring/adapters/cricket-scoring';

interface SportScoreDisplayProps {
  match: Match;
  variant?: 'compact' | 'detailed';
}

export const SportScoreDisplay: React.FC<SportScoreDisplayProps> = ({
  match,
}) => {
  const { score, status, scoreState, sportId } = match;
  const sType = ((score?.type as string) || sportId || '').toLowerCase();

  if (status === 'upcoming' || (status as string) === 'scheduled') {
    return (
      <div className="text-center py-2 px-3 rounded bg-[#0A0A0A] border border-[#292929]">
        <span className="text-[10px] uppercase tracking-wider text-[#A1A1AA] font-mono font-bold">
          SCHEDULED
        </span>
        <div className="text-xs font-mono font-bold text-white mt-0.5">
          {new Date(match.scheduledTime).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    );
  }

  // 1. Racquet & Pickleball (Badminton, Table Tennis, Squash, Pickleball)
  if (
    sType === 'racquet' ||
    sType === 'pickleball' ||
    sportId === 'badminton' ||
    sportId === 'table-tennis' ||
    sportId === 'squash' ||
    sportId === 'pickleball'
  ) {
    const sets = scoreState?.sets || score.sets || [];
    const currentSetIdx = scoreState?.currentSetIndex ?? Math.max(0, (score.currentSet || 1) - 1);
    const activeSet = scoreState?.sets?.[currentSetIdx] || score.currentGame || { p1: 0, p2: 0 };
    const p1Pts = activeSet.p1 ?? 0;
    const p2Pts = activeSet.p2 ?? 0;
    const gamesWon = scoreState?.gamesWon;

    return (
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-3">
          <div
            className={`font-score text-3xl md:text-4xl font-bold px-2.5 py-0.5 rounded ${
              p1Pts > p2Pts
                ? 'text-white bg-[#FB0102]/20 border border-[#FB0102]/40'
                : 'text-secondary bg-[#1C1C1C]'
            }`}
          >
            {p1Pts}
          </div>
          <span className="text-text-muted font-bold text-sm">:</span>
          <div
            className={`font-score text-3xl md:text-4xl font-bold px-2.5 py-0.5 rounded ${
              p2Pts > p1Pts
                ? 'text-white bg-[#FB0102]/20 border border-[#FB0102]/40'
                : 'text-secondary bg-[#1C1C1C]'
            }`}
          >
            {p2Pts}
          </div>
        </div>

        {(sets.length > 0 || gamesWon) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1.5 text-[11px] font-mono text-text-secondary bg-[#0A0A0A] px-2 py-0.5 rounded border border-[#292929]">
            {sets.slice(0, currentSetIdx + 1).map((set: any, idx: number) => (
              <span
                key={idx}
                className={`px-1 border-r border-[#292929] last:border-0 ${
                  idx === currentSetIdx ? 'text-white font-bold' : ''
                }`}
              >
                {set.p1}-{set.p2}
              </span>
            ))}
            {status === 'live' && (
              <span className="text-primary font-bold text-[10px] pl-1 font-condensed">
                {sportId === 'pickleball' ? `GM ${currentSetIdx + 1}` : `SET ${currentSetIdx + 1}`}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // 2. Lawn Tennis (15 / 30 / 40 / AD)
  if (sType === 'tennis' || sportId === 'lawn-tennis') {
    const pts = scoreState?.currentPoints || score.currentPoints || { p1: '0', p2: '0' };
    const games = scoreState?.currentGames || score.currentGames || { p1: 0, p2: 0 };
    const sets = scoreState?.sets || score.sets || [];
    const tb = scoreState?.isTiebreak ? scoreState.tiebreakPoints : null;

    return (
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-2.5">
          <div className="font-score text-2xl md:text-3xl font-bold px-2.5 py-0.5 rounded bg-[#1C1C1C] text-white border border-[#292929]">
            {tb ? tb.p1 : pts.p1}
          </div>
          <span className="text-text-muted font-bold text-xs">:</span>
          <div className="font-score text-2xl md:text-3xl font-bold px-2.5 py-0.5 rounded bg-[#1C1C1C] text-white border border-[#292929]">
            {tb ? tb.p2 : pts.p2}
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-mono text-text-secondary bg-[#0A0A0A] px-2 py-0.5 rounded border border-[#292929]">
          {sets.map((s: any, idx: number) => (
            <span key={idx} className="px-1 border-r border-[#292929]">
              {s.p1}-{s.p2}
            </span>
          ))}
          <span className="text-primary font-bold">
            G: {games.p1}-{games.p2}
          </span>
        </div>
      </div>
    );
  }

  // 3. Cue Sports (Billiards & Snooker)
  if (sType === 'cue_sports' || sportId === 'billiards-snooker') {
    const frameScore = scoreState?.currentFrameScore || {
      p1: score.p1Score ?? 0,
      p2: score.p2Score ?? 0,
    };
    const framesWon = scoreState?.framesWon || { p1: 0, p2: 0 };
    const currentBreak = scoreState?.currentBreak ?? 0;

    return (
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-2.5">
          <span className="font-score text-3xl md:text-4xl font-bold text-white">
            {frameScore.p1}
          </span>
          <span className="text-text-muted font-bold text-sm">-</span>
          <span className="font-score text-3xl md:text-4xl font-bold text-white">
            {frameScore.p2}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1 text-[11px] font-mono text-text-secondary bg-[#0A0A0A] px-2.5 py-0.5 rounded border border-[#292929]">
          <span>Frames: {framesWon.p1}-{framesWon.p2}</span>
          {currentBreak > 0 && (
            <span className="text-primary font-bold">Break: {currentBreak}</span>
          )}
        </div>
      </div>
    );
  }

  // 4. Goal-Based Sports (Football 7-a-side)
  if (sType === 'goal' || sportId === 'football') {
    const p1Goals = scoreState?.p1Goals ?? score.p1Goals ?? score.p1Score ?? 0;
    const p2Goals = scoreState?.p2Goals ?? score.p2Goals ?? score.p2Score ?? 0;
    const period = scoreState?.currentPeriod || score.period || '1st Half';
    const secs = scoreState?.clockElapsedSeconds;
    const clockDisplay =
      typeof secs === 'number'
        ? `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`
        : score.gameClock;

    return (
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-3">
          <span
            className={`font-score text-3xl md:text-5xl font-bold ${
              p1Goals > p2Goals ? 'text-white' : 'text-secondary'
            }`}
          >
            {p1Goals}
          </span>
          <span className="text-text-muted font-bold text-base">-</span>
          <span
            className={`font-score text-3xl md:text-5xl font-bold ${
              p2Goals > p1Goals ? 'text-white' : 'text-secondary'
            }`}
          >
            {p2Goals}
          </span>
        </div>
        {(period || clockDisplay) && (
          <div className="flex items-center gap-1.5 mt-1 text-[11px] font-bold text-text-secondary bg-[#0A0A0A] px-2.5 py-0.5 rounded border border-[#292929] font-condensed uppercase tracking-wider">
            {period && <span>{period}</span>}
            {clockDisplay && (
              <span className="font-mono text-primary font-bold">
                {clockDisplay}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // 5. Cricket (Leather Cricket, Tennis Cricket, Ladies Turf Cricket)
  if (sType === 'cricket' || sportId.includes('cricket')) {
    if (scoreState?.innings1) {
      const innIdx = scoreState.currentInningsIndex || 1;
      const activeInn = innIdx === 2 && scoreState.innings2 ? scoreState.innings2 : scoreState.innings1;
      const overs = formatOvers(activeInn.legalDeliveries || 0);
      return (
        <div className="flex flex-col items-center text-center max-w-[210px]">
          <div className="font-score font-bold text-2xl md:text-3xl text-white">
            <span className={innIdx === 2 ? 'text-primary font-black' : ''}>
              {activeInn.runs}/{activeInn.wickets}
            </span>{' '}
            <span className="text-xs text-text-secondary">({overs} ov)</span>
          </div>
          <div className="text-[11px] text-text-secondary font-condensed uppercase tracking-wider font-bold line-clamp-1 mt-0.5">
            {scoreState.targetRuns
              ? `Target ${scoreState.targetRuns} • Inn ${innIdx}`
              : score.cricket?.statusText || `Innings ${innIdx}`}
          </div>
        </div>
      );
    }

    if (score.cricket) {
      const c = score.cricket;
      return (
        <div className="flex flex-col items-center text-center max-w-[210px]">
          <div className="font-score font-bold text-2xl md:text-3xl text-white">
            {c.p2 ? (
              <span>
                <span className="text-primary font-black">
                  {c.p2.runs}/{c.p2.wickets}
                </span>{' '}
                <span className="text-xs text-text-secondary">({c.p2.overs} ov)</span>
              </span>
            ) : (
              <span>
                {c.p1.runs}/{c.p1.wickets}{' '}
                <span className="text-xs text-text-secondary">({c.p1.overs} ov)</span>
              </span>
            )}
          </div>
          <div className="text-[11px] text-text-secondary font-condensed uppercase tracking-wider font-bold line-clamp-1 mt-0.5">
            {c.statusText}
          </div>
        </div>
      );
    }
  }

  // 6. Chess & Carrom (Board Sports)
  if (sportId === 'chess' || score.chess) {
    const moveCount = scoreState?.moveCount ?? score.chess?.moveCount ?? 0;
    const wClock = scoreState?.whiteClockTime || score.chess?.clockWhite || '15:00';
    const bClock = scoreState?.blackClockTime || score.chess?.clockBlack || '15:00';
    const result = scoreState?.result;

    return (
      <div className="flex flex-col items-center text-center">
        <div className="text-xs font-condensed font-bold uppercase tracking-wider text-secondary">
          {result && result !== '*' ? `RESULT ${result}` : `MOVE ${moveCount}`}
        </div>
        <div className="flex items-center gap-2 mt-1 text-xs font-mono">
          <span className="bg-white text-black px-1.5 py-0.5 rounded font-bold">
            W: {wClock}
          </span>
          <span className="bg-[#1C1C1C] text-white px-1.5 py-0.5 rounded border border-[#292929] font-bold">
            B: {bClock}
          </span>
        </div>
      </div>
    );
  }

  if (sportId === 'carrom') {
    const p1Total = scoreState?.p1TotalPoints ?? score.p1TotalPoints ?? score.p1Score ?? 0;
    const p2Total = scoreState?.p2TotalPoints ?? score.p2TotalPoints ?? score.p2Score ?? 0;
    const boardNum = scoreState?.currentBoardNumber ?? score.currentBoardNumber ?? 1;

    return (
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-3">
          <span className="font-score text-3xl md:text-4xl font-bold text-white">{p1Total}</span>
          <span className="text-text-muted font-bold text-sm">:</span>
          <span className="font-score text-3xl md:text-4xl font-bold text-white">{p2Total}</span>
        </div>
        <div className="text-[11px] font-mono text-primary font-bold mt-1 bg-[#0A0A0A] px-2 py-0.5 rounded border border-[#292929]">
          BOARD {boardNum} / {scoreState?.maxBoards || 8}
        </div>
      </div>
    );
  }

  // 7. Swimming & CrossFit (Performance & Timed Heats)
  if (sportId === 'swimming' || sportId === 'crossfit' || sType === 'aquatics' || sType === 'crossfit') {
    const results = scoreState?.results || [];
    const leader = results.find((r: any) => r.rank === 1) || results[0];
    const heatTop = score.heats?.[0];

    if (leader) {
      return (
        <div className="flex flex-col items-center text-center">
          <div className="text-xl md:text-2xl font-score font-bold text-primary">
            {leader.finishTimeDisplay ||
              leader.timeDisplay ||
              (leader.repsCompleted ? `${leader.repsCompleted} reps` : null) ||
              (leader.weightKg ? `${leader.weightKg} kg` : 'IN PLAY')}
          </div>
          <div className="text-[11px] text-text-secondary font-condensed uppercase tracking-wider mt-0.5">
            #1 {leader.participantName.split(' ')[0]}
            {leader.lane ? ` • Lane ${leader.lane}` : ''}
          </div>
        </div>
      );
    }

    if (heatTop) {
      return (
        <div className="flex flex-col items-center text-center">
          <div className="text-xl font-score font-bold text-secondary">
            {heatTop.timeOrDistance}
          </div>
          <div className="text-[11px] text-text-secondary font-condensed">
            Rank #{heatTop.rank} • Lane {heatTop.lane}
          </div>
        </div>
      );
    }
  }

  return (
    <div className="text-center font-mono text-xs text-secondary font-semibold">
      {score?.summaryText || 'Score in Progress'}
    </div>
  );
};
