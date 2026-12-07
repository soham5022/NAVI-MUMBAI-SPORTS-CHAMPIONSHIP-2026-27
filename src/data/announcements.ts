import { Announcement } from '../types';

export const DEMO_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: 'CHAMPIONSHIP PORTAL — 14 Sports & 120 Official Categories Configured',
    date: 'Portal Notice',
    category: 'Important Notice',
    priority: 'urgent',
    content: 'Official competition structure across 14 disciplines and 120 knockout/timed categories is published for athlete and club review. Confirmed tournament dates will be announced shortly.',
    badge: 'Portal Active',
  },
  {
    id: 'ann-2',
    title: 'Registration Schedule & Venue Fixtures — To Be Announced',
    date: 'Pending Dates',
    category: 'Registration',
    priority: 'high',
    content: 'Official registration links, cutoff dates, and matchday reporting windows will be published here once confirmed by the organizing desk.',
    badge: 'Schedule TBA',
  },
  {
    id: 'ann-3',
    title: 'Sample Technical Rulebooks Available for Reference',
    date: 'Reference Guide',
    category: 'Schedule',
    priority: 'normal',
    content: 'Draft rulebook previews for all 14 sports can be inspected in the Rule Books section prior to final tournament circular release.',
    badge: 'Draft Rules',
  },
  {
    id: 'ann-4',
    title: 'Real-Time Scoreboard Architecture by SPORTXTREME EVENTS',
    date: 'Live Broadcast',
    category: 'Media',
    priority: 'normal',
    content: 'Public spectators can follow live scores, category fixtures, verified winners, and interactive knockout brackets without registration.',
    badge: 'Live Platform',
  },
];
