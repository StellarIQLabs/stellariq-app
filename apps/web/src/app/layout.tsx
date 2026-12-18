import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { colors } from '@stellariq/ui';
import { AppShell } from '@/components/layout/AppShell';
import { displayFont, monoFont, sansFont } from './fonts';
import './globals.css';

export const metadata = {
  title: {
    default: 'StellarIQ Give - Transparent charity donations on Stellar',
    template: '%s · StellarIQ Give',
  },
  description:
    'Donate to charity campaigns on Stellar. Funds go straight to the charity and every donation leaves a public on-chain receipt.',
};

export const viewport: Viewport = {
  themeColor: colors.background,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}>
      <body className="min-h-screen bg-background font-sans text-text antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
