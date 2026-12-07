// ============================================================================
// SPORTXTREME EVENTS — Official Championship Configuration (Centralized)
// Preserves confirmed identity while avoiding unconfirmed dates/sponsors/links
// ============================================================================

import { Championship } from '../types';

export const CHAMPIONSHIP_CONFIG: Championship = {
  id: 'nmsc-2026-27',
  name: 'NAVI MUMBAI SPORTS CHAMPIONSHIP 2026–27',
  edition: 'Official Championship Edition',
  year: '2026–27',
  tagline: 'THE PLAN BEHIND THE PLAY',
  organizer: {
    name: 'Airoli Sports Association',
    shortName: 'ASA',
    logo: '',
    description: 'Participating regional host club and organizing partner in Navi Mumbai.',
    role: 'Host Club Partner',
  },
  management: {
    name: 'SPORTXTREME EVENTS',
    shortName: 'SPORTXTREME',
    logo: '/logos/sportxtreme-events.jpg',
    description: 'THE PLAN BEHIND THE PLAY. Turnkey sports event management, digital tournament scoring infrastructure, and broadcast operations.',
    role: 'Event Management & Broadcast Operations',
    email: '',
    phone: '',
  },
  dates: {
    startDate: '',
    endDate: '',
    displayString: 'Dates To Be Announced',
    status: 'Upcoming',
  },
  registrationUrl: '',
  totalSports: 14,
  totalEventCategories: 120,
  registrationFee: 0,
  maxCategoriesPerSport: 3,
  tournamentFormat: 'Knockout',
};

export const OFFICIAL_PARTNERS: Array<{ name: string; type: string }> = [];
