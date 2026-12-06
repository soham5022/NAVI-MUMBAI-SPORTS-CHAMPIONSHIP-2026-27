// ============================================================================
// SPORTXTREME EVENTS — Official Championship Venues (From Official Rulebook)
// ============================================================================

import { Venue } from '../types';

export const DEMO_VENUES: Venue[] = [
  {
    id: 'venue-asa-airoli',
    name: 'Airoli Sports Association (ASA)',
    locality: 'Airoli, Sector 8',
    address: 'Plot 4, Sector 8, Airoli, Navi Mumbai 400708',
    facilities: ['Badminton Courts (Centre Court)', 'Squash Glass Courts', 'Snooker & Billiards Room', 'CrossFit Arena', 'Table Tennis Arena'],
    courtPitchCount: 12,
  },
  {
    id: 'venue-nmsa-vashi',
    name: 'Navi Mumbai Sports Association (NMSA)',
    locality: 'Vashi, Sector 1A',
    address: 'Near Vashi Railway Station, Sector 1A, Vashi, Navi Mumbai 400703',
    facilities: ['Lawn Tennis Hard Courts', 'Pickleball Courts', 'Football Turf Arena (7-a-side)', 'Cricket Turf Arena'],
    courtPitchCount: 8,
  },
  {
    id: 'venue-merchant-sanpada',
    name: "Navi Mumbai Merchant's Gymkhana (NMMG)",
    locality: 'Sanpada, Sector 14',
    address: 'Plot 12, Sector 14, Sanpada, Navi Mumbai 400705',
    facilities: ['Air-Conditioned Chess Hall (FIDE Setup)', 'Carrom Championship Arena', 'Player Lounge'],
    courtPitchCount: 16,
  },
  {
    id: 'venue-nerul-gymkhana',
    name: 'Nerul Gymkhana',
    locality: 'Nerul, Sector 28',
    address: 'Plot 3, Sector 28, Nerul West, Navi Mumbai 400706',
    facilities: ['Olympic Standard 50m Swimming Pool (8 Lanes)', 'Electronic Touchpad System', 'Spectator Gallery'],
    courtPitchCount: 8,
  },
  {
    id: 'venue-cricket-tba',
    name: 'Championship Cricket Ground (TBA)',
    locality: 'Navi Mumbai',
    address: 'Designated Championship Ground (To be announced by Organizing Committee)',
    facilities: ['Standard Turf Pitch', 'Outfield Pavilion', 'Sightscreens & Scoreboard'],
    courtPitchCount: 2,
  },
];
