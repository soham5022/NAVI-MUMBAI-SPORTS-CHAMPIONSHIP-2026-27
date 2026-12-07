// ============================================================================
// SPORTXTREME EVENTS — Official 113 Championship Event Categories
// ============================================================================

import { EventCategory } from '../types';

export const DEMO_EVENT_CATEGORIES: EventCategory[] = [
  // --------------------------------------------------------------------------
  // SPORT 01: BADMINTON (22 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-badm-01', sportId: 'badminton', name: "Men's Singles Open", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-badm-02', sportId: 'badminton', name: "Men's Doubles Open", type: 'doubles', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-badm-03', sportId: 'badminton', name: "Men's Singles 35+", type: 'individual', gender: 'Men', ageGroup: '35+' },
  { id: 'cat-badm-04', sportId: 'badminton', name: "Men's Doubles 35+", type: 'doubles', gender: 'Men', ageGroup: '35+' },
  { id: 'cat-badm-05', sportId: 'badminton', name: "Men's Singles 45+", type: 'individual', gender: 'Men', ageGroup: '45+' },
  { id: 'cat-badm-06', sportId: 'badminton', name: "Men's Doubles 45+", type: 'doubles', gender: 'Men', ageGroup: '45+' },
  { id: 'cat-badm-07', sportId: 'badminton', name: "Women's Singles Open", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-badm-08', sportId: 'badminton', name: "Women's Doubles Open", type: 'doubles', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-badm-09', sportId: 'badminton', name: "Women's Singles 35+", type: 'individual', gender: 'Women', ageGroup: '35+' },
  { id: 'cat-badm-10', sportId: 'badminton', name: "Women's Doubles 35+", type: 'doubles', gender: 'Women', ageGroup: '35+' },
  { id: 'cat-badm-11', sportId: 'badminton', name: "Mixed Doubles Open", type: 'doubles', gender: 'Mixed', ageGroup: 'Open' },
  { id: 'cat-badm-12', sportId: 'badminton', name: "Mixed Doubles 35+", type: 'doubles', gender: 'Mixed', ageGroup: '35+' },
  { id: 'cat-badm-13', sportId: 'badminton', name: "Boys Singles U11", type: 'individual', gender: 'Men', ageGroup: 'U11' },
  { id: 'cat-badm-14', sportId: 'badminton', name: "Boys Singles U15", type: 'individual', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-badm-15', sportId: 'badminton', name: "Boys Singles U19", type: 'individual', gender: 'Men', ageGroup: 'U19' },
  { id: 'cat-badm-16', sportId: 'badminton', name: "Girls Singles U11", type: 'individual', gender: 'Women', ageGroup: 'U11' },
  { id: 'cat-badm-17', sportId: 'badminton', name: "Girls Singles U15", type: 'individual', gender: 'Women', ageGroup: 'U15' },
  { id: 'cat-badm-18', sportId: 'badminton', name: "Girls Singles U19", type: 'individual', gender: 'Women', ageGroup: 'U19' },
  { id: 'cat-badm-19', sportId: 'badminton', name: "Boys Doubles U15", type: 'doubles', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-badm-20', sportId: 'badminton', name: "Boys Doubles U19", type: 'doubles', gender: 'Men', ageGroup: 'U19' },
  { id: 'cat-badm-21', sportId: 'badminton', name: "Girls Doubles U15", type: 'doubles', gender: 'Women', ageGroup: 'U15' },
  { id: 'cat-badm-22', sportId: 'badminton', name: "Girls Doubles U19", type: 'doubles', gender: 'Women', ageGroup: 'U19' },

  // --------------------------------------------------------------------------
  // SPORT 02: CHESS (4 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-chs-01', sportId: 'chess', name: "Men's Open", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-chs-02', sportId: 'chess', name: "Women's Open", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-chs-03', sportId: 'chess', name: "U15 Boys", type: 'individual', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-chs-04', sportId: 'chess', name: "U15 Girls", type: 'individual', gender: 'Women', ageGroup: 'U15' },

  // --------------------------------------------------------------------------
  // SPORT 03: TABLE TENNIS (18 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-tt-01', sportId: 'table-tennis', name: "Men's Singles Open", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-tt-02', sportId: 'table-tennis', name: "Men's Doubles Open", type: 'doubles', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-tt-03', sportId: 'table-tennis', name: "Men's Singles 35+", type: 'individual', gender: 'Men', ageGroup: '35+' },
  { id: 'cat-tt-04', sportId: 'table-tennis', name: "Men's Doubles 35+", type: 'doubles', gender: 'Men', ageGroup: '35+' },
  { id: 'cat-tt-05', sportId: 'table-tennis', name: "Men's Singles 45+", type: 'individual', gender: 'Men', ageGroup: '45+' },
  { id: 'cat-tt-06', sportId: 'table-tennis', name: "Men's Doubles 45+", type: 'doubles', gender: 'Men', ageGroup: '45+' },
  { id: 'cat-tt-07', sportId: 'table-tennis', name: "Women's Singles Open", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-tt-08', sportId: 'table-tennis', name: "Women's Doubles Open", type: 'doubles', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-tt-09', sportId: 'table-tennis', name: "Women's Singles 35+", type: 'individual', gender: 'Women', ageGroup: '35+' },
  { id: 'cat-tt-10', sportId: 'table-tennis', name: "Women's Doubles 35+", type: 'doubles', gender: 'Women', ageGroup: '35+' },
  { id: 'cat-tt-11', sportId: 'table-tennis', name: "Mixed Doubles Open", type: 'doubles', gender: 'Mixed', ageGroup: 'Open' },
  { id: 'cat-tt-12', sportId: 'table-tennis', name: "Mixed Doubles 35+", type: 'doubles', gender: 'Mixed', ageGroup: '35+' },
  { id: 'cat-tt-13', sportId: 'table-tennis', name: "Boys Singles U11", type: 'individual', gender: 'Men', ageGroup: 'U11' },
  { id: 'cat-tt-14', sportId: 'table-tennis', name: "Boys Singles U15", type: 'individual', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-tt-15', sportId: 'table-tennis', name: "Boys Singles U19", type: 'individual', gender: 'Men', ageGroup: 'U19' },
  { id: 'cat-tt-16', sportId: 'table-tennis', name: "Girls Singles U11", type: 'individual', gender: 'Women', ageGroup: 'U11' },
  { id: 'cat-tt-17', sportId: 'table-tennis', name: "Girls Singles U15", type: 'individual', gender: 'Women', ageGroup: 'U15' },
  { id: 'cat-tt-18', sportId: 'table-tennis', name: "Girls Singles U19", type: 'individual', gender: 'Women', ageGroup: 'U19' },

  // --------------------------------------------------------------------------
  // SPORT 04: CARROM (5 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-car-01', sportId: 'carrom', name: "Men's Singles Open", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-car-02', sportId: 'carrom', name: "Men's Doubles Open", type: 'doubles', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-car-03', sportId: 'carrom', name: "Women's Singles Open", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-car-04', sportId: 'carrom', name: "U15 Boys", type: 'individual', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-car-05', sportId: 'carrom', name: "U15 Girls", type: 'individual', gender: 'Women', ageGroup: 'U15' },

  // --------------------------------------------------------------------------
  // SPORT 05: SWIMMING (24 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-swm-01', sportId: 'swimming', name: "Boys U-11", type: 'individual', gender: 'Men', ageGroup: 'U11' },
  { id: 'cat-swm-02', sportId: 'swimming', name: "Boys U-13", type: 'individual', gender: 'Men', ageGroup: 'U13' },
  { id: 'cat-swm-03', sportId: 'swimming', name: "Boys U-15", type: 'individual', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-swm-04', sportId: 'swimming', name: "Boys U-17", type: 'individual', gender: 'Men', ageGroup: 'U17' },
  { id: 'cat-swm-05', sportId: 'swimming', name: "Boys U-19", type: 'individual', gender: 'Men', ageGroup: 'U19' },
  { id: 'cat-swm-06', sportId: 'swimming', name: "Girls U-11", type: 'individual', gender: 'Women', ageGroup: 'U11' },
  { id: 'cat-swm-07', sportId: 'swimming', name: "Girls U-13", type: 'individual', gender: 'Women', ageGroup: 'U13' },
  { id: 'cat-swm-08', sportId: 'swimming', name: "Girls U-15", type: 'individual', gender: 'Women', ageGroup: 'U15' },
  { id: 'cat-swm-09', sportId: 'swimming', name: "Girls U-17", type: 'individual', gender: 'Women', ageGroup: 'U17' },
  { id: 'cat-swm-10', sportId: 'swimming', name: "Girls U-19", type: 'individual', gender: 'Women', ageGroup: 'U19' },
  { id: 'cat-swm-11', sportId: 'swimming', name: "Men's Open", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-swm-12', sportId: 'swimming', name: "Men's 35+", type: 'individual', gender: 'Men', ageGroup: '35+' },
  { id: 'cat-swm-13', sportId: 'swimming', name: "Men's 45+", type: 'individual', gender: 'Men', ageGroup: '45+' },
  { id: 'cat-swm-14', sportId: 'swimming', name: "Women's Open", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-swm-15', sportId: 'swimming', name: "Women's 35+", type: 'individual', gender: 'Women', ageGroup: '35+' },
  { id: 'cat-swm-16', sportId: 'swimming', name: "Women's 45+", type: 'individual', gender: 'Women', ageGroup: '45+' },
  { id: 'cat-swm-17', sportId: 'swimming', name: "Medley Relay 4×50 mtrs (Boys)", type: 'relay', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-swm-18', sportId: 'swimming', name: "Medley Relay 4×50 mtrs (Girls)", type: 'relay', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-swm-19', sportId: 'swimming', name: "Medley Relay 4×50 mtrs (Men)", type: 'relay', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-swm-20', sportId: 'swimming', name: "Medley Relay 4×50 mtrs (Women)", type: 'relay', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-swm-21', sportId: 'swimming', name: "Freestyle Relay 4×50 mtrs (Boys)", type: 'relay', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-swm-22', sportId: 'swimming', name: "Freestyle Relay 4×50 mtrs (Girls)", type: 'relay', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-swm-23', sportId: 'swimming', name: "Freestyle Relay 4×50 mtrs (Men)", type: 'relay', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-swm-24', sportId: 'swimming', name: "Freestyle Relay 4×50 mtrs (Women)", type: 'relay', gender: 'Women', ageGroup: 'Open' },

  // --------------------------------------------------------------------------
  // SPORT 06: LEATHER CRICKET (1 Category)
  // --------------------------------------------------------------------------
  { id: 'cat-lcri-01', sportId: 'leather-cricket', name: "Men's – Open category", type: 'team', gender: 'Men', ageGroup: 'Open' },

  // --------------------------------------------------------------------------
  // SPORT 07: TENNIS CRICKET (1 Category)
  // --------------------------------------------------------------------------
  { id: 'cat-tcri-01', sportId: 'tennis-cricket', name: "Men's – Open category", type: 'team', gender: 'Men', ageGroup: 'Open' },

  // --------------------------------------------------------------------------
  // SPORT 08: FOOTBALL (1 Category)
  // --------------------------------------------------------------------------
  { id: 'cat-ftb-01', sportId: 'football', name: "Open", type: 'team', gender: 'Open', ageGroup: 'Open' },

  // --------------------------------------------------------------------------
  // SPORT 09: SQUASH (12 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-sqh-01', sportId: 'squash', name: "Men's Singles Open", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-sqh-02', sportId: 'squash', name: "Men's Singles 35+", type: 'individual', gender: 'Men', ageGroup: '35+' },
  { id: 'cat-sqh-03', sportId: 'squash', name: "Men's Singles 45+", type: 'individual', gender: 'Men', ageGroup: '45+' },
  { id: 'cat-sqh-04', sportId: 'squash', name: "Men's Singles 55+", type: 'individual', gender: 'Men', ageGroup: '55+' },
  { id: 'cat-sqh-05', sportId: 'squash', name: "Women's Singles Open", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-sqh-06', sportId: 'squash', name: "Women's Singles 35+", type: 'individual', gender: 'Women', ageGroup: '35+' },
  { id: 'cat-sqh-07', sportId: 'squash', name: "Boys Singles U11", type: 'individual', gender: 'Men', ageGroup: 'U11' },
  { id: 'cat-sqh-08', sportId: 'squash', name: "Boys Singles U15", type: 'individual', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-sqh-09', sportId: 'squash', name: "Boys Singles U19", type: 'individual', gender: 'Men', ageGroup: 'U19' },
  { id: 'cat-sqh-10', sportId: 'squash', name: "Girls Singles U11", type: 'individual', gender: 'Women', ageGroup: 'U11' },
  { id: 'cat-sqh-11', sportId: 'squash', name: "Girls Singles U15", type: 'individual', gender: 'Women', ageGroup: 'U15' },
  { id: 'cat-sqh-12', sportId: 'squash', name: "Girls Singles U19", type: 'individual', gender: 'Women', ageGroup: 'U19' },

  // --------------------------------------------------------------------------
  // SPORT 10: CROSSFIT (12 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-crf-01', sportId: 'crossfit', name: "Men's Open RX", type: 'multi_participant', gender: 'Men', ageGroup: 'Open', competitionDivision: 'RX' },
  { id: 'cat-crf-02', sportId: 'crossfit', name: "Men's Open Competitive", type: 'multi_participant', gender: 'Men', ageGroup: 'Open', competitionDivision: 'Competitive' },
  { id: 'cat-crf-03', sportId: 'crossfit', name: "Women's Open RX", type: 'multi_participant', gender: 'Women', ageGroup: 'Open', competitionDivision: 'RX' },
  { id: 'cat-crf-04', sportId: 'crossfit', name: "Women's Open Competitive", type: 'multi_participant', gender: 'Women', ageGroup: 'Open', competitionDivision: 'Competitive' },
  { id: 'cat-crf-05', sportId: 'crossfit', name: "Men's 35+ Scaled", type: 'multi_participant', gender: 'Men', ageGroup: '35+', competitionDivision: 'Scaled' },
  { id: 'cat-crf-06', sportId: 'crossfit', name: "Men's 35+ Competitive", type: 'multi_participant', gender: 'Men', ageGroup: '35+', competitionDivision: 'Competitive' },
  { id: 'cat-crf-07', sportId: 'crossfit', name: "Women's 35+ Scaled", type: 'multi_participant', gender: 'Women', ageGroup: '35+', competitionDivision: 'Scaled' },
  { id: 'cat-crf-08', sportId: 'crossfit', name: "Women's 35+ Competitive", type: 'multi_participant', gender: 'Women', ageGroup: '35+', competitionDivision: 'Competitive' },
  { id: 'cat-crf-09', sportId: 'crossfit', name: "Men's 45+ Scaled", type: 'multi_participant', gender: 'Men', ageGroup: '45+', competitionDivision: 'Scaled' },
  { id: 'cat-crf-10', sportId: 'crossfit', name: "Men's 45+ Competitive", type: 'multi_participant', gender: 'Men', ageGroup: '45+', competitionDivision: 'Competitive' },
  { id: 'cat-crf-11', sportId: 'crossfit', name: "Women's 45+ Scaled", type: 'multi_participant', gender: 'Women', ageGroup: '45+', competitionDivision: 'Scaled' },
  { id: 'cat-crf-12', sportId: 'crossfit', name: "Women's 45+ Competitive", type: 'multi_participant', gender: 'Women', ageGroup: '45+', competitionDivision: 'Competitive' },

  // --------------------------------------------------------------------------
  // SPORT 11: BILLIARDS / SNOOKER (2 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-snk-01', sportId: 'billiards-snooker', name: "Men's Singles Open", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-snk-02', sportId: 'billiards-snooker', name: "Women's Open", type: 'individual', gender: 'Women', ageGroup: 'Open' },

  // --------------------------------------------------------------------------
  // SPORT 12: LAWN TENNIS (13 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-ten-01', sportId: 'lawn-tennis', name: "Boys Singles U15", type: 'individual', gender: 'Men', ageGroup: 'U15' },
  { id: 'cat-ten-02', sportId: 'lawn-tennis', name: "Girls Singles U15", type: 'individual', gender: 'Women', ageGroup: 'U15' },
  { id: 'cat-ten-03', sportId: 'lawn-tennis', name: "Boys Singles U19", type: 'individual', gender: 'Men', ageGroup: 'U19' },
  { id: 'cat-ten-04', sportId: 'lawn-tennis', name: "Girls Singles U19", type: 'individual', gender: 'Women', ageGroup: 'U19' },
  { id: 'cat-ten-05', sportId: 'lawn-tennis', name: "Men's Open Singles", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-ten-06', sportId: 'lawn-tennis', name: "Women's Open Singles", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-ten-07', sportId: 'lawn-tennis', name: "Men's Singles 40+", type: 'individual', gender: 'Men', ageGroup: '40+' },
  { id: 'cat-ten-08', sportId: 'lawn-tennis', name: "Men's Singles 55+", type: 'individual', gender: 'Men', ageGroup: '55+' },
  { id: 'cat-ten-09', sportId: 'lawn-tennis', name: "Men's Open Doubles", type: 'doubles', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-ten-10', sportId: 'lawn-tennis', name: "Men's Doubles 90+", type: 'doubles', gender: 'Men', ageGroup: '90+' },
  { id: 'cat-ten-11', sportId: 'lawn-tennis', name: "Men's Doubles 100+", type: 'doubles', gender: 'Men', ageGroup: '100+' },
  { id: 'cat-ten-12', sportId: 'lawn-tennis', name: "Men's Doubles 110+", type: 'doubles', gender: 'Men', ageGroup: '110+' },
  { id: 'cat-ten-13', sportId: 'lawn-tennis', name: "Men's Doubles 120+", type: 'doubles', gender: 'Men', ageGroup: '120+' },

  // --------------------------------------------------------------------------
  // SPORT 13: PICKLEBALL (4 Categories)
  // --------------------------------------------------------------------------
  { id: 'cat-pck-01', sportId: 'pickleball', name: "Men's Open Singles", type: 'individual', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-pck-02', sportId: 'pickleball', name: "Men's Open Doubles", type: 'doubles', gender: 'Men', ageGroup: 'Open' },
  { id: 'cat-pck-03', sportId: 'pickleball', name: "Women's Open Singles", type: 'individual', gender: 'Women', ageGroup: 'Open' },
  { id: 'cat-pck-04', sportId: 'pickleball', name: "Women's Open Doubles", type: 'doubles', gender: 'Women', ageGroup: 'Open' },

  // --------------------------------------------------------------------------
  // SPORT 14: LADIES TURF CRICKET (1 Category)
  // --------------------------------------------------------------------------
  { id: 'cat-wtcri-01', sportId: 'ladies-turf-cricket', name: "Women's Open", type: 'team', gender: 'Women', ageGroup: 'Open' },
];
