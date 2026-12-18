import type { MetadataRoute } from 'next';
import { colors } from '@stellariq/ui';

/** Web app manifest, served at /manifest.webmanifest, so browsers can install the site. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'StellarIQ Give',
    short_name: 'StellarIQ',
    description:
      'Donate to charity campaigns on Stellar. Funds go straight to the charity and every donation leaves a public on-chain receipt.',
    start_url: '/',
    display: 'standalone',
    background_color: colors.background,
    theme_color: colors.background,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
