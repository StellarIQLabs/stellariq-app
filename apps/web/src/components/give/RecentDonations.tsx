'use client';

import { useCallback, useState } from 'react';
import { fetchRecentDonations, type Receipt } from '@/lib/donations';
import { useRefreshWhileVisible } from '@/hooks/useRefreshWhileVisible';
import { DonationFeed } from './DonationFeed';
import { useHomeApiSection } from './HomeApiStatus';

export function RecentDonations() {
  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const { attempt, report } = useHomeApiSection('donations');

  const load = useCallback(
    (signal: AbortSignal) => {
      void attempt;
      void retryCount;
      setError(null);
      fetchRecentDonations(8, signal)
        .then((next) => {
          setReceipts(next);
          report(false);
        })
        .catch((err: unknown) => {
          if (signal.aborted) return;
          setError(err instanceof Error ? err.message : 'Failed to load.');
          report(true);
        });
    },
    [attempt, retryCount, report],
  );
  useRefreshWhileVisible(load);

  const retry = () => {
    setError(null);
    setRetryCount((n) => n + 1);
  };

  return <DonationFeed receipts={receipts} error={error} onRetry={retry} />;
}
