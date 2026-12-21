'use client';

import { useCallback, useState } from 'react';
import { EmptyState, Spinner } from '@stellariq/ui';
import { fetchCampaigns, type Campaign } from '@/lib/donations';
import { useRefreshWhileVisible } from '@/hooks/useRefreshWhileVisible';
import { CampaignCard } from './CampaignCard';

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

export function CampaignList() {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<CampaignSort>('newest');

  const load = useCallback((signal: AbortSignal) => {
    fetchCampaigns(signal)
      .then((next) => {
        setCampaigns(next);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load.');
      });
  }, []);
  useRefreshWhileVisible(load);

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
    return <Spinner label="Loading campaigns from Stellar…" />;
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
