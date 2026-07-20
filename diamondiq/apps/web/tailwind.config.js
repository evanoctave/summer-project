/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#101418',
          secondary: '#5F666D',
          muted: '#8A929A',
        },
        canvas: {
          DEFAULT: '#F7F8F5',
          card: '#FFFFFF',
          raised: '#F0F2ED',
        },
        border: {
          DEFAULT: '#E4E7E1',
          strong: '#CDD1CA',
        },
        accent: {
          DEFAULT: '#005C3A',
          dark: '#00452C',
          light: '#E8F5EF',
        },
        hot: {
          DEFAULT: '#0B6B45',
          bg: '#E8F5EF',
          text: '#0B6B45',
        },
        warm: {
          DEFAULT: '#B7791F',
          bg: '#FEF9E7',
          text: '#B7791F',
        },
        neutral: {
          stat: '#5F666D',
          bg: '#F4F4F4',
        },
        cold: {
          DEFAULT: '#B42318',
          bg: '#FEF2F2',
          text: '#B42318',
        },
        // Worst rung of the performance scale — a deeper red than `cold`,
        // so the whole Hot→Ice Cold ramp stays on one green→red axis.
        icecold: {
          DEFAULT: '#7F1D1D',
          bg: '#FEE4E2',
          text: '#7F1D1D',
        },
      },
      fontFamily: {
        sans: ['Barlow', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        display: ['"Barlow Condensed"', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '1.4', letterSpacing: '0.04em' }],
      },
      letterSpacing: {
        tighter: '-0.04em',
        tight: '-0.025em',
        snug: '-0.015em',
      },
      borderRadius: {
        '2xl': '20px',
        '3xl': '28px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(16, 20, 24, 0.06), 0 4px 16px rgba(16, 20, 24, 0.04)',
        'card-hover': '0 4px 24px rgba(16, 20, 24, 0.1)',
        dropdown: '0 8px 32px rgba(16, 20, 24, 0.12)',
      },
      maxWidth: {
        '8xl': '1280px',
      },
    },
  },
  plugins: [],
};
