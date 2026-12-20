'use client';

import { useEffect, useState } from 'react';
import { EmptyState, Skeleton } from '@stellariq/ui';
import { fetchCampaigns, type Campaign } from '@/lib/donations';
import { CampaignCard } from './CampaignCard';

/** Placeholder with the same outer shell and rough internal rhythm as CampaignCard. */
function CampaignCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card"
    >
      <div className="h-36 animate-pulse bg-surface-raised" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <Skeleton height={20} width="70%" />
        <Skeleton height={14} />
        <Skeleton height={14} width="85%" />
        <div className="mt-auto flex flex-col gap-2.5 pt-2">
          <Skeleton height={8} radius={999} />
          <Skeleton height={12} width="50%" />
        </div>
      </div>
    </div>
  );
}

export function CampaignList() {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchCampaigns(ctrl.signal)
      .then(setCampaigns)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load.');
      });
    return () => ctrl.abort();
  }, []);

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-negative/30 bg-negative/5 px-5 py-6 text-center text-sm text-negative"
      >
        {error} The API may be waking up; refresh in a few seconds.
      </p>
    );
  }
  if (!campaigns) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <span role="status" className="sr-only">
          Loading campaigns from Stellar…
        </span>
        <CampaignCardSkeleton />
        <CampaignCardSkeleton />
        <CampaignCardSkeleton />
      </div>
    );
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
