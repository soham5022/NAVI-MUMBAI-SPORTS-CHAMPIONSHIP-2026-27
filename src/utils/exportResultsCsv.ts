import { DEMO_CLUBS } from '../data/clubs';
import { DEMO_EVENT_CATEGORIES } from '../data/events';
import { DEMO_SPORTS } from '../data/sports';
import { Match } from '../types';

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Prefix spreadsheet formula triggers to avoid CSV injection while preserving plain text
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildCompletedResultsCsv(matches: Match[]): string {
  const headers = [
    'Match Number',
    'Sport',
    'Category',
    'Round',
    'Competitor 1',
    'Club 1',
    'Competitor 2',
    'Club 2',
    'Winner',
    'Result Type',
    'Score Summary',
    'Status',
    'Scheduled Time',
  ];

  const clubNameFor = (clubId?: string): string => {
    if (!clubId) return '';
    return DEMO_CLUBS.find((c) => c.id === clubId)?.name || clubId;
  };

  const rows = matches.map((m) => {
    const sportName = DEMO_SPORTS.find((s) => s.id === m.sportId)?.name || m.sportId;
    const categoryName = DEMO_EVENT_CATEGORIES.find((c) => c.id === m.categoryId)?.name || m.categoryId;
    const winnerName =
      m.winnerId === m.participant1.id
        ? m.participant1.name
        : m.winnerId === m.participant2.id
          ? m.participant2.name
          : m.winnerId || '';

    return [
      m.matchNumber || m.id,
      sportName,
      categoryName,
      m.round,
      m.participant1?.name || '',
      clubNameFor(m.participant1?.clubId),
      m.participant2?.name || '',
      clubNameFor(m.participant2?.clubId),
      winnerName,
      m.resultType || 'normal',
      m.score?.summaryText || m.scoreState?.lastActionSummary || '',
      m.status,
      m.scheduledTime || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
