'use client';

import { useEffect, useState } from 'react';
import { fetchRecentDonations, type Receipt } from '@/lib/donations';
import { DonationFeed } from './DonationFeed';
import { useHomeApiSection } from './HomeApiStatus';

export function RecentDonations() {
  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { attempt, report } = useHomeApiSection('donations');

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    fetchRecentDonations(8, ctrl.signal)
      .then((list) => {
        setReceipts(list);
        report(false);
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Failed to load.');
        report(true);
      });
    return () => ctrl.abort();
  }, [attempt, report]);

  return <DonationFeed receipts={receipts} error={error} />;
}
