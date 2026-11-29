import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#3FD0E0',
        'on-primary': '#02070B',
        'primary-container': '#00363C',
        'on-primary-container': '#CCF9FF',
        'accent-teal': '#5EEAD4',
        'accent-skills': '#34D399',
        'accent-character': '#F87171',
        'accent-settings': '#CBD5E1',
        surface: '#02070B',
        'surface-container-low': '#050D14',
        'surface-container': '#0A1620',
        'surface-container-high': '#10202D',
        'on-surface': '#FFFFFF',
        'on-surface-variant': '#8A9BA8',
        outline: '#3FD0E0',
        'outline-variant': '#1E4D53',
        error: '#F87171',
        'on-error': '#02070B',
      },
      borderRadius: {
        none: '0px',
        xs: '2px',
        sm: '4px',
        DEFAULT: '4px',
        md: '8px',
        lg: '12px',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: '48px',
        'page-margin': '24px',
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'sans-serif'],
        headline: ['"Barlow Condensed"', 'sans-serif'],
        title: ['"Inter"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        label: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
