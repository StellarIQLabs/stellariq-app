import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { colors } from '@stellariq/ui';
import { AppShell } from '@/components/layout/AppShell';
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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body className="min-h-screen bg-background font-sans text-text antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
