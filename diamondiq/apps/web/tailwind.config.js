/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Contrast on white: secondary 9.6:1, muted 5.5:1 — both clear WCAG AA
        // for body text. The previous muted (#8A929A) sat at ~3:1 and failed.
        ink: {
          DEFAULT: '#0C1013',
          secondary: '#3F464D',
          muted: '#626A72',
        },
        // Canvas carries a green tint so white cards read as objects sitting on
        // a surface, not as holes in an off-white page.
        canvas: {
          DEFAULT: '#E7EDE6',
          card: '#FFFFFF',
          raised: '#D8E2D7',
        },
        border: {
          DEFAULT: '#C9D4C7',
          strong: '#A3B3A1',
        },
        accent: {
          DEFAULT: '#005C3A',
          dark: '#00452C',
          light: '#D6EDE2',
          // Bright rung of the green ramp, for accent bars and chart strokes.
          bright: '#12A06A',
        },
        hot: {
          DEFAULT: '#0B6B45',
          bg: '#E8F5EF',
          text: '#0B6B45',
        },
        warm: {
          DEFAULT: '#B7791F',
          bg: '#FEF9E7',
          // Darker than DEFAULT: the amber reads at only 3.4:1 on its own tint.
          text: '#875A0C',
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
        card: '0 1px 2px rgba(6, 30, 20, 0.06), 0 6px 20px rgba(6, 30, 20, 0.07)',
        'card-hover': '0 8px 30px rgba(6, 30, 20, 0.14)',
        dropdown: '0 12px 36px rgba(6, 30, 20, 0.18)',
      },
      maxWidth: {
        '8xl': '1280px',
      },
      gridTemplateColumns: {
        15: 'repeat(15, minmax(0, 1fr))',
      },
    },
  },
  plugins: [],
};
