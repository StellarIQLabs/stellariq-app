'use client';

import Link from 'next/link';
import { useState } from 'react';
import { getWebEnv } from '@/lib/env';
import { WalletButton } from '@/components/wallet/WalletButton';
import { LogoMark } from './Logo';

export const NAV_ITEMS = [
  { href: '/#campaigns', label: 'Campaigns' },
  { href: '/#donations', label: 'Donations' },
  { href: '/#how-it-works', label: 'How it works' },
];

export function SiteHeader() {
  const { stellarNetwork } = getWebEnv();
  const [open, setOpen] = useState(false);

  const handleEscape = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      (e.currentTarget as HTMLElement).closest('button')?.focus();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-5">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="StellarIQ Give home"
        >
          <LogoMark />
          <span className="whitespace-nowrap font-display text-lg font-bold tracking-tight">
            StellarIQ Give
          </span>
        </Link>
        <span className="hidden rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted sm:inline">
          {stellarNetwork}
        </span>

        <nav aria-label="Primary" className="ml-auto hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <WalletButton />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="rounded-full p-2 text-muted hover:bg-surface-raised hover:text-text md:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d={open ? 'M5 5l10 10M15 5L5 15' : 'M3 6h14M3 10h14M3 14h14'}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Primary"
          className="border-t border-border bg-background px-5 py-3 md:hidden"
          onKeyDown={handleEscape}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block py-2.5 text-base font-medium"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
