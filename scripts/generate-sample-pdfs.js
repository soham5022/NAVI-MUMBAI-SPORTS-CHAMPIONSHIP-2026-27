import fs from 'fs';
import path from 'path';

const outDir = path.resolve('public', 'documents');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

function createPdfBuffer(title, subtitle, sport, sections) {
  let contentStream = `
BT
/F1 18 Tf
50 740 Td
(${title.replace(/[()]/g, '')}) Tj
ET

BT
/F2 11 Tf
50 715 Td
(${subtitle.replace(/[()]/g, '')}) Tj
ET

BT
/F1 10 Tf
50 692 Td
(MANAGED BY: SPORTXTREME EVENTS - THE PLAN BEHIND THE PLAY) Tj
ET

BT
/F1 9 Tf
50 676 Td
(STATUS: SAMPLE FORMAT PREVIEW - OFFICIAL TOURNAMENT CIRCULARS PENDING CONFIRMATION) Tj
ET

0.8 0.8 0.8 RG
2 w
50 660 m 562 660 l S
`;

  let y = 630;
  for (const sec of sections) {
    contentStream += `
BT
/F1 13 Tf
0.1 0.2 0.4 rg
50 ${y} Td
(${sec.heading.replace(/[()]/g, '')}) Tj
ET
`;
    y -= 20;

    for (const line of sec.lines) {
      contentStream += `
BT
/F2 10 Tf
0.2 0.2 0.2 rg
60 ${y} Td
(${line.replace(/[()]/g, '')}) Tj
ET
`;
      y -= 16;
    }
    y -= 12;
  }

  contentStream += `
BT
/F1 8 Tf
0.6 0.6 0.6 rg
50 40 Td
(Navi Mumbai Sports Championship 2026-27 | ${sport} Sample Reference | SPORTXTREME EVENTS) Tj
ET
`;

  const streamLength = Buffer.byteLength(contentStream, 'utf-8');
  let pdf = `%PDF-1.4\n`;
  const offsets = [];

  function addObj(str) {
    offsets.push(pdf.length);
    pdf += str;
  }

  addObj(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  addObj(`2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`);
  addObj(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`);
  addObj(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`);
  addObj(`5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);
  addObj(`6 0 obj\n<< /Length ${streamLength} >>\nstream\n${contentStream}\nendstream\nendobj\n`);

  const xrefOffset = pdf.length;
  pdf += `xref\n0 7\n0000000000 65535 f \n`;
  for (let i = 0; i < 6; i++) {
    pdf += `${offsets[i].toString().padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf-8');
}

const docs = [
  {
    fileName: 'general-championship-handbook.pdf',
    title: 'GENERAL CHAMPIONSHIP RULES & CODE OF CONDUCT',
    subtitle: 'Navi Mumbai Sports Championship 2026-27 (Sample Reference)',
    sport: 'General Championship',
    sections: [
      {
        heading: '1. Championship Governance & Conduct',
        lines: [
          '- Matches are contested between eligible individual participants, pairs, or teams.',
          '- Participating clubs represent athlete affiliation on scoreboards and standings.',
          '- Assigned match officials decisions on the court or field are final and binding.',
        ],
      },
      {
        heading: '2. Reporting & Eligibility',
        lines: [
          '- Competitors report 15-30 minutes ahead of confirmed match calls.',
          '- Valid club endorsement and age-group verification apply to youth divisions.',
        ],
      },
    ],
  },
  {
    fileName: 'badminton-technical-rules.pdf',
    title: 'BADMINTON TECHNICAL REGULATIONS',
    subtitle: 'Sample Format Preview across 22 Knockout Categories',
    sport: 'Badminton',
    sections: [
      {
        heading: '1. Scoring Format',
        lines: [
          '- Standard 21-point rally point games with 2-point clear win margin up to 30 points.',
          '- Championship knockout bracket progression managed category-by-category.',
        ],
      },
    ],
  },
  {
    fileName: 'table-tennis-rules.pdf',
    title: 'TABLE TENNIS TECHNICAL REGULATIONS',
    subtitle: 'Sample Format Preview across 18 Categories',
    sport: 'Table Tennis',
    sections: [
      {
        heading: '1. Match & Scoring Format',
        lines: [
          '- Best of 5 games (11 points per game); Championship Final Best of 7 games.',
          '- Alternate 2 serves per side; 2-point lead required from 10-all deuce.',
        ],
      },
    ],
  },
  {
    fileName: 'squash-rules.pdf',
    title: 'SQUASH TECHNICAL REGULATIONS',
    subtitle: 'Sample Format Preview across 12 Categories',
    sport: 'Squash',
    sections: [
      {
        heading: '1. Match & Scoring Format',
        lines: [
          '- PAR 11 scoring: Best of 5 games (Best of 3 for 55+ Veterans divisions).',
          '- Contested across independent category knockout brackets.',
        ],
      },
    ],
  },
  {
    fileName: 'lawn-tennis-rules.pdf',
    title: 'LAWN TENNIS TECHNICAL REGULATIONS',
    subtitle: 'Sample Format Preview across 6 Categories',
    sport: 'Lawn Tennis',
    sections: [
      {
        heading: '1. Scoring & Tie-Break Conditions',
        lines: [
          '- Early rounds: 1 set to 6 games (tie-break at 6-6); Semis/Final: Best of 3 sets.',
          '- Standard tennis scoring 15-30-40-Deuce-Advantage.',
        ],
      },
    ],
  },
  {
    fileName: 'pickleball-rules.pdf',
    title: 'PICKLEBALL CHAMPIONSHIP REGULATIONS',
    subtitle: 'Sample Format Preview across 4 Open Categories',
    sport: 'Pickleball',
    sections: [
      {
        heading: '1. Scoring Format',
        lines: [
          '- Games played to 11 points win by 2; Semi-finals and Finals Best of 3 games.',
          '- Non-Volley Zone kitchen faults enforced per standard referee protocols.',
        ],
      },
    ],
  },
  {
    fileName: 'chess-rules.pdf',
    title: 'RAPID CHESS TOURNAMENT RULES',
    subtitle: 'Sample Format Preview across 4 Categories',
    sport: 'Chess',
    sections: [
      {
        heading: '1. Pairing & Timing',
        lines: [
          '- FIDE Rapid Chess timing (10+5 or 15+10) with arbiter supervision.',
          '- Independent Open & U15 categories maintained per division.',
        ],
      },
    ],
  },
  {
    fileName: 'carrom-rules.pdf',
    title: 'CARROM TOURNAMENT REGULATIONS',
    subtitle: 'Sample Format Preview across 5 Categories',
    sport: 'Carrom',
    sections: [
      {
        heading: '1. Board Format & Scoring',
        lines: [
          '- Best of 3 boards or points cap under Indian Carrom Federation guidelines.',
          '- Queen value 3 points subject to valid cover before final coin.',
        ],
      },
    ],
  },
  {
    fileName: 'snooker-rules.pdf',
    title: 'BILLIARDS & SNOOKER REGULATIONS',
    subtitle: 'Sample Format Preview across 2 Open Categories',
    sport: 'Billiards / Snooker',
    sections: [
      {
        heading: '1. Frame Play Format',
        lines: [
          '- Frame-based knockout competition with live highest break tracking.',
          '- Official marker & referee decisions final on fouls and respots.',
        ],
      },
    ],
  },
  {
    fileName: 'football-rules.pdf',
    title: 'FOOTBALL 7-A-SIDE TOURNAMENT RULES',
    subtitle: 'Sample Format Preview — Open Category',
    sport: 'Football',
    sections: [
      {
        heading: '1. Match Timing & Tiebreaks',
        lines: [
          '- Two regulation halves with rolling substitutions.',
          '- Direct penalty shootout decides tied knockout fixtures.',
        ],
      },
    ],
  },
  {
    fileName: 'swimming-rules.pdf',
    title: 'SWIMMING TECHNICAL DIRECTIVES',
    subtitle: 'Sample Format Preview across 24 Individual & Relay Events',
    sport: 'Swimming',
    sections: [
      {
        heading: '1. Time Trials & Relays',
        lines: [
          '- Touchpad & lane timekeeper timing across 50m Free, 4x50m Medley & Freestyle Relays.',
          '- FINA/World Aquatics start and turn disqualifications apply.',
        ],
      },
    ],
  },
  {
    fileName: 'crossfit-rules.pdf',
    title: 'CROSSFIT CHAMPIONSHIP WOD GUIDE',
    subtitle: 'Sample Format Preview across 12 RX, Competitive & Scaled Divisions',
    sport: 'CrossFit',
    sections: [
      {
        heading: '1. WOD Scoring & Gauntlet',
        lines: [
          '- Cumulative event points across AMRAP, Strength & Conditioning workouts.',
          '- Top qualifiers per division advance to Final Fitness Gauntlet.',
        ],
      },
    ],
  },
  {
    fileName: 'ladies-cricket-rules.pdf',
    title: 'LADIES TURF CRICKET PLAYING CONDITIONS',
    subtitle: 'Sample Format Preview — Women Open',
    sport: 'Ladies Turf Cricket',
    sections: [
      {
        heading: '1. Overs & Squad Conditions',
        lines: [
          '- Turf overs format with knockout elimination from Semi-Finals onward.',
          '- Standard umpiring rules for wide/no-ball and super over ties.',
        ],
      },
    ],
  },
  {
    fileName: 'tennis-ball-cricket-rules.pdf',
    title: 'TENNIS CRICKET (MEN) PLAYING CONDITIONS',
    subtitle: 'Sample Format Preview — Men Open',
    sport: 'Tennis Cricket',
    sections: [
      {
        heading: '1. Match & Super Over Rules',
        lines: [
          '- 6 overs per innings with designated Powerplay overs and bowling limits.',
          '- Knockout ties decided by hit-the-wicket or super over protocol.',
        ],
      },
    ],
  },
  {
    fileName: 'leather-ball-cricket-rules.pdf',
    title: 'LEATHER BALL CRICKET T10 REGULATIONS',
    subtitle: 'Sample Format Preview — Men Open',
    sport: 'Leather Cricket',
    sections: [
      {
        heading: '1. Match Conditions',
        lines: [
          '- T10 championship conditions with Powerplay fielding restrictions.',
          '- Super Over decider applied for tied knockout fixtures.',
        ],
      },
    ],
  },
];

for (const d of docs) {
  const filePath = path.join(outDir, d.fileName);
  const buffer = createPdfBuffer(d.title, d.subtitle, d.sport, d.sections);
  fs.writeFileSync(filePath, buffer);
  console.log(`Generated sample PDF: ${d.fileName} (${buffer.length} bytes)`);
}
