import fs from 'fs';
import path from 'path';

const logosDir = path.resolve('public', 'logos');
const clubLogosDir = path.resolve('public', 'logos', 'clubs');

if (!fs.existsSync(clubLogosDir)) {
  fs.mkdirSync(clubLogosDir, { recursive: true });
}

// 1. Championship Logo
const championshipLogo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 80" width="320" height="80">
  <defs>
    <linearGradient id="champGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="50%" stop-color="#D4AF37" />
      <stop offset="100%" stop-color="#93721C" />
    </linearGradient>
    <linearGradient id="shieldBlue" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#071426" />
    </linearGradient>
  </defs>
  <!-- Crest Icon -->
  <g transform="translate(10, 8)">
    <path d="M32 4 L58 14 V38 C58 52 46 62 32 66 C18 62 6 52 6 38 V14 Z" fill="url(#shieldBlue)" stroke="url(#champGold)" stroke-width="2.5"/>
    <polygon points="32,15 35,22 43,22 37,27 39,34 32,29 25,34 27,27 21,22 29,22" fill="url(#champGold)" />
    <path d="M22 42 Q32 48 42 42" stroke="#60A5FA" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <text x="32" y="58" font-family="'Montserrat', sans-serif" font-size="9" font-weight="900" fill="#F8FAFC" text-anchor="middle" letter-spacing="1">NM 26-27</text>
  </g>
  <!-- Text Brand -->
  <text x="82" y="28" font-family="'Cabinet Grotesk', 'Montserrat', sans-serif" font-size="11" font-weight="800" fill="#D4AF37" letter-spacing="2">NAVI MUMBAI INTER CLUB</text>
  <text x="82" y="50" font-family="'Cabinet Grotesk', 'Montserrat', sans-serif" font-size="19" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">SPORTS CHAMPIONSHIP</text>
  <text x="82" y="66" font-family="'Inter', sans-serif" font-size="10" font-weight="600" fill="#94A3B8" letter-spacing="2.5">2026–27 • 14 SPORTS</text>
</svg>`;

// 2. Airoli Sports Association Logo
const asaLogo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 60" width="240" height="60">
  <defs>
    <linearGradient id="asaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#1D4ED8" />
    </linearGradient>
  </defs>
  <circle cx="30" cy="30" r="24" fill="#0A182F" stroke="#3B82F6" stroke-width="2.5" />
  <circle cx="30" cy="30" r="18" fill="none" stroke="#D4AF37" stroke-width="1.5" stroke-dasharray="3,2" />
  <text x="30" y="36" font-family="'Montserrat', sans-serif" font-size="13" font-weight="900" fill="#FFFFFF" text-anchor="middle">ASA</text>
  <text x="64" y="26" font-family="'Montserrat', sans-serif" font-size="9" font-weight="800" fill="#60A5FA" letter-spacing="1.5">ORGANIZED BY</text>
  <text x="64" y="42" font-family="'Montserrat', sans-serif" font-size="13" font-weight="800" fill="#F8FAFC">AIROLI SPORTS</text>
  <text x="64" y="54" font-family="'Inter', sans-serif" font-size="10" font-weight="600" fill="#94A3B8">ASSOCIATION</text>
</svg>`;

// 3. Sports Xtreme Events Logo
const sportsXtremeLogo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 60" width="240" height="60">
  <defs>
    <linearGradient id="sxGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EF4444" />
      <stop offset="50%" stop-color="#F97316" />
      <stop offset="100%" stop-color="#EAB308" />
    </linearGradient>
  </defs>
  <g transform="translate(6, 8)">
    <rect x="2" y="2" width="40" height="40" rx="10" fill="#10233F" stroke="#D4AF37" stroke-width="2" />
    <path d="M12 12 L22 22 M22 12 L12 22" stroke="url(#sxGrad)" stroke-width="4.5" stroke-linecap="round" />
    <path d="M26 12 L33 22 L26 32" stroke="#38BDF8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  </g>
  <text x="58" y="24" font-family="'Montserrat', sans-serif" font-size="9" font-weight="800" fill="#F59E0B" letter-spacing="1.5">MANAGED BY</text>
  <text x="58" y="40" font-family="'Cabinet Grotesk', 'Montserrat', sans-serif" font-size="14" font-weight="900" fill="#FFFFFF" letter-spacing="0.5">SPORTS XTREME</text>
  <text x="58" y="53" font-family="'Inter', sans-serif" font-size="9" font-weight="700" fill="#94A3B8" letter-spacing="2">EVENTS & BROADCAST</text>
</svg>`;

// 8 Clubs
const clubs = [
  {
    id: 'vashi-warriors',
    name: 'Vashi Warriors Sports Club',
    short: 'VWC',
    bg: '#0E2A47',
    primary: '#2563EB',
    accent: '#60A5FA',
    symbol: '<path d="M25 15 L35 15 L30 35 Z M20 25 L40 25" stroke="#60A5FA" stroke-width="3" fill="#2563EB" />'
  },
  {
    id: 'nerul-knights',
    name: 'Nerul Knights Arena',
    short: 'NKA',
    bg: '#181E29',
    primary: '#E2E8F0',
    accent: '#D4AF37',
    symbol: '<path d="M22 38 Q22 24 28 18 Q34 16 34 22 Q38 24 36 29 L38 38 Z" fill="#E2E8F0" stroke="#D4AF37" stroke-width="2"/>'
  },
  {
    id: 'palm-beach',
    name: 'Palm Beach Aquatic & Athletic Club',
    short: 'PBA',
    bg: '#063941',
    primary: '#06B6D4',
    accent: '#34D399',
    symbol: '<path d="M16 34 Q24 22 32 34 T48 34" stroke="#06B6D4" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="32" cy="18" r="5" fill="#34D399"/>'
  },
  {
    id: 'belapur-blasters',
    name: 'Belapur Blasters Club',
    short: 'BBC',
    bg: '#3A1414',
    primary: '#EF4444',
    accent: '#F59E0B',
    symbol: '<polygon points="32,12 22,28 30,28 26,44 40,26 32,26" fill="#F59E0B" stroke="#EF4444" stroke-width="1.5"/>'
  },
  {
    id: 'seawoods-strikers',
    name: 'Seawoods Strikers Club',
    short: 'SSC',
    bg: '#25133E',
    primary: '#8B5CF6',
    accent: '#F472B6',
    symbol: '<circle cx="32" cy="28" r="14" fill="none" stroke="#8B5CF6" stroke-width="3"/><polygon points="26,28 32,18 38,28 32,24" fill="#F472B6"/>'
  },
  {
    id: 'kharghar-kings',
    name: 'Kharghar Kings Gymkhana',
    short: 'KKG',
    bg: '#2D1B06',
    primary: '#D4AF37',
    accent: '#FBBF24',
    symbol: '<path d="M18 36 L20 22 L26 28 L32 18 L38 28 L44 22 L46 36 Z" fill="#D4AF37" stroke="#FBBF24" stroke-width="1.5"/>'
  },
  {
    id: 'koparkhairane-titans',
    name: 'Koparkhairane Titans Sports Guild',
    short: 'KTG',
    bg: '#1C2630',
    primary: '#0EA5E9',
    accent: '#94A3B8',
    symbol: '<rect x="20" y="16" width="24" height="24" rx="4" fill="#0EA5E9" transform="rotate(45 32 28)"/><text x="32" y="32" font-family="Montserrat" font-size="11" font-weight="900" fill="#FFFFFF" text-anchor="middle">T</text>'
  },
  {
    id: 'airoli-aces',
    name: 'Airoli Aces Sports Club',
    short: 'AAC',
    bg: '#0F2648',
    primary: '#3B82F6',
    accent: '#F59E0B',
    symbol: '<path d="M32 14 L42 38 L32 32 L22 38 Z" fill="#3B82F6" stroke="#F59E0B" stroke-width="2"/>'
  }
];

fs.writeFileSync(path.join(logosDir, 'championship-logo.svg'), championshipLogo);
fs.writeFileSync(path.join(logosDir, 'airoli-sports-association.svg'), asaLogo);
fs.writeFileSync(path.join(logosDir, 'sports-xtreme-events.svg'), sportsXtremeLogo);

clubs.forEach(c => {
  const clubSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <radialGradient id="grad-${c.id}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${c.primary}" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="${c.bg}"/>
    </radialGradient>
  </defs>
  <!-- Outer Badge -->
  <circle cx="50" cy="50" r="46" fill="url(#grad-${c.id})" stroke="${c.accent}" stroke-width="3"/>
  <circle cx="50" cy="50" r="40" fill="none" stroke="${c.primary}" stroke-width="1.5" stroke-dasharray="4,2"/>
  <!-- Club Symbol -->
  <g transform="translate(18, 14) scale(1.1)">
    ${c.symbol}
  </g>
  <!-- Club Acronym Banner -->
  <rect x="22" y="70" width="56" height="18" rx="4" fill="#071426" stroke="${c.accent}" stroke-width="1.5"/>
  <text x="50" y="83" font-family="'Montserrat', sans-serif" font-size="11" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="1.5">${c.short}</text>
</svg>`;
  fs.writeFileSync(path.join(clubLogosDir, `${c.id}.svg`), clubSvg);
});

console.log('All SVGs created successfully!');

