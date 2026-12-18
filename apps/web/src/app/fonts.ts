import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';

/**
 * Fonts are downloaded at build time and served from this app, so no request
 * goes to Google and rendering never waits on a third-party stylesheet. All
 * three are variable fonts (one file covers every weight) and use
 * font-display: swap. Each sets a CSS variable that the Tailwind font
 * families in @stellariq/ui read.
 */
export const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--font-display',
});

export const sansFont = Instrument_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

export const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
  // Only used for amounts and keys; not worth a preload on every page.
  preload: false,
});
