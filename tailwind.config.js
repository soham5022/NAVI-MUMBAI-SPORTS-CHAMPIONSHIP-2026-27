/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#000000',
        surface: {
          DEFAULT: '#0A0A0A',
          elevated: '#1C1C1C',
        },
        card: '#141414',
        border: {
          DEFAULT: '#292929',
          light: '#3A3A3A',
        },
        primary: {
          DEFAULT: '#FB0102',
          hover: '#DC0000',
          dark: '#B00000',
        },
        secondary: '#E2E2E2',
        text: {
          primary: '#FAFAFA',
          secondary: '#A1A1AA',
          muted: '#71717A',
        },
        success: '#22C55E',
        warning: '#F59E0B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        condensed: ['"Barlow Condensed"', 'Oswald', 'sans-serif'],
        display: ['"Barlow Condensed"', 'Oswald', 'sans-serif'],
        score: ['Rajdhani', '"Barlow Condensed"', 'monospace'],
        mono: ['Rajdhani', 'monospace'],
      },
      boxShadow: {
        'red-glow': '0 0 25px -4px rgba(251, 1, 2, 0.45)',
        'red-subtle': '0 0 15px -2px rgba(251, 1, 2, 0.25)',
        'silver-glow': '0 0 20px -5px rgba(226, 226, 226, 0.2)',
        'card-elevated': '0 10px 30px -8px rgba(0, 0, 0, 0.8), 0 0 0 1px #292929',
        'broadcast': '0 4px 20px -2px rgba(0, 0, 0, 0.9), 0 0 0 1px #292929',
      },
      keyframes: {
        ticker: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        pulseFast: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.3' },
        },
        glowPulse: {
          '0%, 100%': { borderColor: 'rgba(251, 1, 2, 0.8)', boxShadow: '0 0 15px rgba(251, 1, 2, 0.5)' },
          '50%': { borderColor: 'rgba(251, 1, 2, 0.3)', boxShadow: '0 0 5px rgba(251, 1, 2, 0.2)' },
        }
      },
      animation: {
        'ticker': 'ticker 35s linear infinite',
        'pulse-fast': 'pulseFast 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glowPulse 2s infinite ease-in-out',
      }
    },
  },
  plugins: [],
}
