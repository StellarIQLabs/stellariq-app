'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@stellariq/ui';
import { AppShell } from '@/components/layout/AppShell';
import { displayFont, monoFont, sansFont } from './fonts';
import './globals.css';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}>
      <body className="min-h-screen bg-background font-sans text-text antialiased">
        <AppShell>
          <main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4 px-5 py-24">
            <h1 className="text-4xl font-extrabold">Something went wrong</h1>
            <p className="text-sm text-muted">
              The page could not be loaded. Please try again or return to the homepage.
            </p>
            <div className="flex items-center gap-4">
              <Button onClick={reset}>Try again</Button>
              <Link href="/" className="text-sm font-medium text-accent hover:underline">
                Go home
              </Link>
            </div>
          </main>
        </AppShell>
      </body>
    </html>
  );
}
