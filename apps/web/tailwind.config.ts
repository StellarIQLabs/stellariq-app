import type { Config } from 'tailwindcss';
import { stellariqPreset } from '@stellariq/ui';

const config: Config = {
  // Include the UI package source so classes used only there are generated.
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  presets: [stellariqPreset as Config],
};

export default config;
