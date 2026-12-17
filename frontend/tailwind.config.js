/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    screens: {
      xs: '480px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        cond: ['"IBM Plex Sans Condensed"', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // The page's tokens: each is a light-dark() pair in index.css, so a
        // class like text-muted follows the scheme. No /alpha on these.
        paper:   'var(--paper)',
        surface: 'var(--surface)',
        ink:     'var(--ink)',
        muted:   'var(--muted)',
        rule:    'var(--rule)',
        accent:  'var(--accent)',
        live:    'var(--live)',
        maple:   'var(--maple)',
        // 450 is the dimmest grey that still passes 4.5:1 on zinc-950/900/800
        zinc: { 450: '#8e8e98', 950: '#09090b' },
        wsu: {
          50:  '#ffe4e9',
          100: '#ffbcc7',
          200: '#ff8fa2',
          300: '#ff5f7a',
          400: '#ff3358',
          500: '#DC1230',
          600: '#B00D26',
          700: '#85091d',
          800: '#5c0614',
          900: '#33030b',
        },
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'gradient': 'gradient 8s ease infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        gradient: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
    },
  },
  plugins: [],
}
