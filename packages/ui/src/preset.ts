import { colors, fontFamily, radii, shadows } from './tokens.js';

/**
 * Tailwind preset sharing StellarIQ tokens with every app.
 * Consumed via `presets: [stellariqPreset]` in app tailwind configs.
 */
export const stellariqPreset = {
  theme: {
    extend: {
      colors: {
        background: `var(--siq-background, ${colors.background})`,
        surface: `var(--siq-surface, ${colors.surface})`,
        'surface-raised': `var(--siq-surface-raised, ${colors.surfaceRaised})`,
        border: `var(--siq-border, ${colors.border})`,
        text: `var(--siq-text, ${colors.text})`,
        muted: `var(--siq-text-muted, ${colors.textMuted})`,
        accent: `var(--siq-accent, ${colors.accent})`,
        'accent-soft': `var(--siq-accent-soft, ${colors.accentSoft})`,
        cyan: `var(--siq-cyan, ${colors.cyan})`,
        positive: `var(--siq-positive, ${colors.positive})`,
        negative: `var(--siq-negative, ${colors.negative})`,
        warning: `var(--siq-warning, ${colors.warning})`,
        highlight: `var(--siq-highlight, ${colors.highlight})`,
        ink: `var(--siq-ink, ${colors.ink})`,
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
