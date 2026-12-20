import { colors, fontFamily, radii, shadows } from './tokens.js';

/**
 * Tailwind preset sharing StellarIQ tokens with every app.
 * Consumed via `presets: [stellariqPreset]` in app tailwind configs.
 */
export const stellariqPreset = {
  theme: {
    extend: {
      colors: {
        background: 'var(--siq-background, #f3f5f3)',
        surface: 'var(--siq-surface, #ffffff)',
        'surface-raised': 'var(--siq-surface-raised, #e9eeeb)',
        border: 'var(--siq-border, #d8dfdb)',
        text: 'var(--siq-text, #0f1b24)',
        muted: 'var(--siq-text-muted, #5a6872)',
        accent: 'var(--siq-accent, #0e7c66)',
        'accent-soft': colors.accentSoft,
        cyan: colors.cyan,
        positive: 'var(--siq-positive, #12a37c)',
        negative: 'var(--siq-negative, #c2412d)',
        warning: 'var(--siq-warning, #b7791f)',
        highlight: 'var(--siq-highlight, #f2b441)',
        ink: colors.ink,
      },
      fontFamily: {
        display: [...fontFamily.display],
        sans: [...fontFamily.sans],
        mono: [...fontFamily.mono],
      },
      borderRadius: {
        sm: radii.sm,
        md: radii.md,
        lg: radii.lg,
        xl: radii.xl,
        '2xl': '28px',
      },
      boxShadow: {
        card: shadows.card,
        glow: shadows.glow,
      },
    },
  },
};
