'use client';

import { useCallback, useState } from 'react';
import { Button, EmptyState, Skeleton } from '@stellariq/ui';
import { fetchCampaigns, type Campaign } from '@/lib/donations';
import { useRefreshWhileVisible } from '@/hooks/useRefreshWhileVisible';
import { CampaignCard } from './CampaignCard';

<<<<<<< HEAD
export type CampaignSort = 'newest' | 'most-raised' | 'closest-to-goal' | 'ending-soon';

export const CAMPAIGN_SORTS: { value: CampaignSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'most-raised', label: 'Most raised' },
  { value: 'closest-to-goal', label: 'Closest to goal' },
  { value: 'ending-soon', label: 'Ending soon' },
];

const COMPARATORS: Record<CampaignSort, (a: Campaign, b: Campaign) => number> = {
  newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  'most-raised': (a, b) => Number(b.raised) - Number(a.raised),
  'closest-to-goal': (a, b) => b.progressPct - a.progressPct,
  'ending-soon': (a, b) => Date.parse(a.deadline) - Date.parse(b.deadline),
};

/**
 * Returns a new array sorted by the chosen option. Ties are broken by campaign
 * id, newest first, so the order is deterministic. The input is not mutated.
 */
export function sortCampaigns(campaigns: Campaign[], sort: CampaignSort): Campaign[] {
  const compare = COMPARATORS[sort];
  return [...campaigns].sort((a, b) => compare(a, b) || b.id - a.id);
}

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
  const [sort, setSort] = useState<CampaignSort>('newest');
  const [attempt, setAttempt] = useState(0);

  const load = useCallback((signal: AbortSignal) => {
    void attempt;
    fetchCampaigns(signal)
      .then((next) => {
        setCampaigns(next);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load.');
      });
  }, [attempt]);
  useRefreshWhileVisible(load);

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
    <div className="space-y-6">
      <label className="flex items-center gap-2 text-sm text-muted sm:justify-end">
        Sort by
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as CampaignSort)}
          className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
        >
          {CAMPAIGN_SORTS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {sortCampaigns(campaigns, sort).map((c) => (
          <CampaignCard key={c.id} campaign={c} />
        ))}
      </div>
    </div>
  );
}
