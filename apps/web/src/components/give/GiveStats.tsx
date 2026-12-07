'use client';

import { useEffect, useState } from 'react';
import { Stat } from '@stellariq/ui';
import { fetchDonationStats, formatAmount, type DonationStats } from '@/lib/donations';

export function GiveStats() {
  const [stats, setStats] = useState<DonationStats | null>(null);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchDonationStats(ctrl.signal)
      .then(setStats)
      .catch(() => {
        if (!ctrl.signal.aborted) setError('unavailable');
      });
    return () => ctrl.abort();
  }, []);

  const loading = !stats && !error;
  const items: [string, string][] = [
    ['Raised on-chain', stats ? formatAmount(stats.totalRaised) : '-'],
    ['Donations', stats ? String(stats.donations) : '-'],
    ['Unique donors', stats ? String(stats.donors) : '-'],
    ['Active campaigns', stats ? String(stats.activeCampaigns) : '-'],
  ];
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 rounded-xl border border-border bg-surface px-6 py-7 shadow-card lg:grid-cols-4 lg:divide-x lg:divide-border">
      {items.map(([label, value]) => (
        <div key={label} className="lg:px-6 lg:first:pl-0">
          <Stat label={label} value={value} loading={loading} error={error} />
        </div>
      ))}
    </div>
  );
}
