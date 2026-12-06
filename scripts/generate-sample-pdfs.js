import fs from 'fs';
import path from 'path';

const outDir = path.resolve('public', 'documents');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

function createPdfBuffer(title, subtitle, sport, sections) {
  let contentStream = `
BT
/F1 20 Tf
50 740 Td
(${title.replace(/[()]/g, '')}) Tj
ET

BT
/F2 12 Tf
50 715 Td
(${subtitle.replace(/[()]/g, '')}) Tj
ET

BT
/F1 10 Tf
50 690 Td
(ORGANIZED BY: AIROLI SPORTS ASSOCIATION | MANAGED BY: SPORTS XTREME EVENTS) Tj
ET

BT
/F1 9 Tf
50 675 Td
(STATUS: PROTOTYPE DEMONSTRATION DOCUMENT - OFFICIAL RULES WILL BE SUPPLIED BEFORE EVENT) Tj
ET

% Horizontal divider line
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

  // Footer watermark
  contentStream += `
BT
/F1 8 Tf
0.6 0.6 0.6 rg
50 40 Td
(Navi Mumbai Inter Club Sports Championship 2026-27 | Sports Xtreme Platform Preview | Document ID: SX-DOC-${Date.now().toString().slice(-6)}) Tj
ET
`;

  const streamLength = Buffer.byteLength(contentStream, 'utf-8');

  // Build PDF objects with byte offsets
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
    title: 'GENERAL CHAMPIONSHIP HANDBOOK & CODE OF CONDUCT',
    subtitle: 'Navi Mumbai Inter Club Sports Championship 2026-27',
    sport: 'All Sports',
    sections: [
      {
        heading: '1. Championship Scope & Governance',
        lines: [
          '- Matches are played between registered individual participants or registered teams.',
          '- Clubs represent the sporting affiliation of registered participants, not match entities.',
          '- Participants from the same club may compete against one another in knockouts/draws.',
          '- The tournament follows international federation guidelines adapted for local conditions.'
        ]
      },
      {
        heading: '2. Eligibility & Club Affiliation',
        lines: [
          '- Every player must be validly registered with their respective affiliated sports club.',
          '- Photo ID verification is conducted prior to match reporting at the official desk.',
          '- Strict age group verification applies for Under-14 and Under-17 categories.'
        ]
      },
      {
        heading: '3. Official Reporting & Walkovers',
        lines: [
          '- Participants must report at the designated venue 30 minutes prior to scheduled match time.',
          '- A 15-minute grace period will be allowed before a walkover is awarded by the chief referee.'
        ]
      }
    ]
  },
  {
    fileName: 'badminton-technical-rules.pdf',
    title: 'BADMINTON TECHNICAL REGULATIONS & DRAW RULES',
    subtitle: 'Men Singles, Women Singles, Doubles & Mixed Doubles Categories',
    sport: 'Badminton',
    sections: [
      {
        heading: '1. Scoring System & Sets',
        lines: [
          '- Best of 3 games of 21 points each using the Badminton World Federation (BWF) rally point system.',
          '- At 20-all, the side which gains a 2-point lead first wins that game up to a maximum of 30 points.',
          '- Interval of 60 seconds when the leading score reaches 11 points in each game.'
        ]
      },
      {
        heading: '2. Equipment & Shuttlecocks',
        lines: [
          '- Official tournament approved Yonex AS-30 feathered shuttlecocks will be provided.',
          '- Players must wear non-marking court shoes inside the indoor hall.'
        ]
      },
      {
        heading: '3. Umpiring & Demo Score Reporting',
        lines: [
          '- Assigned court umpire maintains official score sheet and inputs live point tally into SX Live app.'
        ]
      }
    ]
  },
  {
    fileName: 'cricket-tournament-regulations.pdf',
    title: 'T20 CRICKET TOURNAMENT PLAYING CONDITIONS',
    subtitle: 'Open Category Inter-Club Championship Format',
    sport: 'Cricket',
    sections: [
      {
        heading: '1. Match Duration & Over Limits',
        lines: [
          '- Matches will be played under 20 Overs-per-side white leather ball regulations.',
          '- Maximum of 4 overs per bowler. Powerplay covers overs 1 through 6 with fielding restrictions.',
          '- In case of rain or lighting stoppage, minimum 5 overs per side constitutes a completed match.'
        ]
      },
      {
        heading: '2. Squad & Team Composition',
        lines: [
          '- 15-member declared squad with 11 on field and up to 1 concussion / impact substitute.',
          '- Standard ICC playing conditions apply with local venue ground rules for boundaries.'
        ]
      }
    ]
  },
  {
    fileName: 'football-disciplinary-code.pdf',
    title: 'FOOTBALL 7v7 & 11v11 COMPETITION RULES',
    subtitle: 'Championship League and Knockout Directives',
    sport: 'Football',
    sections: [
      {
        heading: '1. Match Timing & Extra Time',
        lines: [
          '- Group stage matches: 35 minutes each half with a 10-minute interval.',
          '- Knockout stage: Direct penalty shootout (5 kicks each) if level at end of normal regulation time.'
        ]
      },
      {
        heading: '2. Substitutions & Disciplinary Protocols',
        lines: [
          '- Up to 5 substitutions permitted in 3 stoppage windows.',
          '- Two yellow cards in consecutive group matches incur an automatic one-match suspension.'
        ]
      }
    ]
  },
  {
    fileName: 'athletics-event-guidelines.pdf',
    title: 'TRACK & FIELD TECHNICAL RULES & SCHEDULING',
    subtitle: '100m, 200m, 400m, Long Jump & Shot Put Categories',
    sport: 'Athletics',
    sections: [
      {
        heading: '1. Timing and Electronic Start System',
        lines: [
          '- Fully automatic timing (FAT) with photo-finish capture for all track sprint heats and finals.',
          '- False start rule: Any participant responsible for a false start shall be immediately disqualified.'
        ]
      },
      {
        heading: '2. Field Events (Long Jump & Throws)',
        lines: [
          '- Each competitor receives 3 preliminary attempts; top 8 qualifiers receive 3 additional attempts.',
          '- Longest valid jump or throw among all attempts determines the final championship podium.'
        ]
      }
    ]
  },
  {
    fileName: 'swimming-safety-protocol.pdf',
    title: 'AQUATIC CENTRE TECHNICAL GUIDELINES & SAFETY',
    subtitle: '50m Freestyle, Backstroke, Butterfly, Breaststroke & Relay',
    sport: 'Swimming',
    sections: [
      {
        heading: '1. Stroke Rules & Starting Signals',
        lines: [
          '- FINA/World Aquatics rules govern turn techniques, stroke legality and finish touch pads.',
          '- One-start rule applies to all individual heats. False start results in disqualification.'
        ]
      },
      {
        heading: '2. Lifeguard & Medical Readiness',
        lines: [
          '- Certified life-safety squad stationed at deep and shallow ends during warmups and competitive heats.',
          '- Swimmers must clear the competition pool immediately upon completing their heat.'
        ]
      }
    ]
  }
];

for (const d of docs) {
  const filePath = path.join(outDir, d.fileName);
  const buffer = createPdfBuffer(d.title, d.subtitle, d.sport, d.sections);
  fs.writeFileSync(filePath, buffer);
  console.log(`Generated sample PDF: ${d.fileName} (${buffer.length} bytes)`);
}

