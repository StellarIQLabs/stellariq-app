/**
 * StellarIQ Give design tokens: the single source of truth for the web look.
 *
 * Light and calm: a cool sage-white ground, deep ink for text, a teal accent
 * for actions and progress, and marigold kept for receipt moments.
 */

export const colors = {
  background: '#f3f5f3',
  surface: '#ffffff',
  surfaceRaised: '#e9eeeb',
  border: '#d8dfdb',
  text: '#0f1b24',
  textMuted: '#4a5560', // #32: WCAG AA 4.5:1 contrast on both #f3f5f3 and #ffffff
  accent: '#0e7c66',
  accentSoft: 'rgba(14, 124, 102, 0.1)',
  cyan: '#2a8fa3',
  positive: '#12a37c',
  negative: '#c2412d',
  warning: '#b7791f',
  highlight: '#f2b441',
  ink: '#0b1620',
} as const;

export const darkColors = {
  background: '#0b1318',
  surface: '#121d24',
  surfaceRaised: '#192730',
  border: '#243540',
  text: '#edf3f0',
  textMuted: '#99a8b2',
  accent: '#18a88b',
  accentSoft: 'rgba(24, 168, 139, 0.16)',
  cyan: '#3cb3ca',
  positive: '#1bc495',
  negative: '#e05d47',
  warning: '#e09b32',
  highlight: '#f2b441',
  ink: '#060c10',
} as const;

export const radii = {
  sm: '6px',
  md: '10px',
  lg: '14px',
  xl: '20px',
  full: '9999px',
} as const;

/**
 * The web app self-hosts its fonts with next/font, which sets the
 * `--font-*` variables. Where they are not set, each falls back to the
 * family by name, then to system fonts.
 */
export const fontFamily = {
  display: [
    'var(--font-display, "Bricolage Grotesque")',
    'var(--font-sans, "Instrument Sans")',
    'system-ui',
    'sans-serif',
  ],
  sans: ['var(--font-sans, "Instrument Sans")', 'system-ui', '-apple-system', 'sans-serif'],
  mono: ['var(--font-mono, "JetBrains Mono")', 'ui-monospace', 'monospace'],
} as const;

export const shadows = {
  card: '0 1px 2px rgba(15, 27, 36, 0.04), 0 8px 24px -12px rgba(15, 27, 36, 0.12)',
  glow: '0 18px 40px -18px rgba(14, 124, 102, 0.45)',
} as const;

export type ColorToken = keyof typeof colors;
