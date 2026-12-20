'use client';

import { useCallback, useState } from 'react';
import { fetchRecentDonations, type Receipt } from '@/lib/donations';
import { useRefreshWhileVisible } from '@/hooks/useRefreshWhileVisible';
import { DonationFeed } from './DonationFeed';

export function RecentDonations() {
  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((signal: AbortSignal) => {
    fetchRecentDonations(8, signal)
      .then((next) => {
        setReceipts(next);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load.');
      });
  }, []);
  useRefreshWhileVisible(load);

  return <DonationFeed receipts={receipts} error={error} />;
}
