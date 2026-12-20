'use client';

import { useEffect, useState } from 'react';
import { Button, EmptyState, Spinner } from '@stellariq/ui';
import { fetchCampaigns, type Campaign } from '@/lib/donations';
import { CampaignCard } from './CampaignCard';

export function CampaignList() {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchCampaigns(ctrl.signal)
      .then(setCampaigns)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load.');
      });
    return () => ctrl.abort();
  }, [attempt]);

  const retry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-4 rounded-lg border border-negative/30 bg-negative/5 px-5 py-6 text-center text-sm text-negative"
      >
        <p>{error} The API may be waking up.</p>
        <Button type="button" variant="secondary" size="sm" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  }
  if (!campaigns) {
    return <Spinner label="Loading campaigns from Stellar…" />;
  }
  if (campaigns.length === 0) {
    return <EmptyState title="No campaigns yet" hint="Campaigns created on-chain appear here." />;
  }
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {campaigns.map((c) => (
        <CampaignCard key={c.id} campaign={c} />
      ))}
    </div>
  );
}
