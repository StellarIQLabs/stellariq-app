import { describe, expect, it } from 'vitest';
import { stellariqPreset } from './preset.js';

describe('stellariqPreset CSS variables (#90)', () => {
  it('maps every theme color to a --siq-* CSS variable', () => {
    const themeColors = stellariqPreset.theme.extend.colors;
    for (const [key, value] of Object.entries(themeColors)) {
      expect(value, `color ${key}`).toMatch(/^var\(--siq-/);
    }
  });
});
