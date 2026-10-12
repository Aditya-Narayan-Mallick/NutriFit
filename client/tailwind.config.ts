import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        app: {
          bg: 'var(--bg-app)',
          surface: 'var(--bg-surface)',
          'surface-elev': 'var(--bg-surface-elev)',
        },
        border: {
          subtle: 'var(--border-subtle)',
          active: 'var(--border-active)',
        },
        content: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          tertiary: 'var(--text-tertiary)',
        },
        // Athletic & Nutrition Semantic Accents
        energy: {
          DEFAULT: '#3B82F6', // Electric Cobalt (Calories / Primary)
          dark: '#1D4ED8',
          light: '#60A5FA',
        },
        protein: {
          DEFAULT: '#10B981', // Forest Emerald
          dark: '#047857',
          light: '#34D399',
        },
        carbs: {
          DEFAULT: '#F59E0B', // Solar Amber
          dark: '#B45309',
          light: '#FBBF24',
        },
        fats: {
          DEFAULT: '#8B5CF6', // Radiant Amethyst
          dark: '#6D28D9',
          light: '#A78BFA',
        },
        micro: {
          DEFAULT: '#06B6D4', // Arctic Cyan (Hydration & Micronutrients)
          dark: '#0E7490',
          light: '#22D3EE',
        },
        floorAlert: {
          DEFAULT: '#F43F5E', // Persimmon Rose (Safety Caloric Floor)
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        card: '0 4px 12px 0 rgba(0, 0, 0, 0.1)',
        elevated: '0 10px 25px -5px rgba(0, 0, 0, 0.25)',
      },
    },
  },
  plugins: [],
} satisfies Config;
