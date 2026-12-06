// ============================================================================
// SPORTXTREME EVENTS — Official Championship Configuration (Centralized)
// ============================================================================

import { Championship } from '../types';

export const CHAMPIONSHIP_CONFIG: Championship = {
  id: 'nmsc-2026-27',
  // Easily configurable championship title
  name: 'NAVI MUMBAI SPORTS CHAMPIONSHIP 2026–27',
  edition: 'Official Championship Edition',
  year: '2026–27',
  tagline: 'THE PLAN BEHIND THE PLAY',
  organizer: {
    name: 'Airoli Sports Association',
    shortName: 'ASA',
    logo: '',
    description: 'Sanctioning council governing rules, technical juries and accredited host facilities across Navi Mumbai.',
    role: 'Sanctioning & Organizing Body',
  },
  management: {
    name: 'SPORTXTREME EVENTS',
    shortName: 'SPORTXTREME',
    logo: '/logos/sportxtreme-events.jpg',
    description: 'THE PLAN BEHIND THE PLAY. Turnkey sports event management, digital tournament scoring infrastructure, and broadcast operations.',
    role: 'Event Management & Broadcast Operations',
    email: 'championship@sportxtreme.in',
    phone: '+91 22 2779 8800',
  },
  dates: {
    startDate: '2026-12-11',
    endDate: '2027-01-10',
    displayString: 'December 11, 2026 – January 10, 2027',
    status: 'Active',
  },
  registrationUrl: 'https://registration.sportxtremeevents.com/navimumbai-2026',
  totalSports: 14,
  totalEventCategories: 113,
  registrationFee: 300,
  maxCategoriesPerSport: 3,
  tournamentFormat: 'Knockout',
};

export const OFFICIAL_PARTNERS = [
  { name: 'Navi Mumbai Municipal Corporation Sports Cell', type: 'Civic Support Partner' },
  { name: 'Maharashtra Olympic Association Observers', type: 'Technical Sanction' },
  { name: 'Apollo Hospitals Navi Mumbai', type: 'Official Medical & Trauma Care Partner' },
];
