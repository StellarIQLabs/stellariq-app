'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, EmptyState, Skeleton } from '@stellariq/ui';
import { fetchCampaigns, type Campaign } from '@/lib/donations';
import { useRefreshWhileVisible } from '@/hooks/useRefreshWhileVisible';
import { CampaignCard } from './CampaignCard';
import { useHomeApiSection } from './HomeApiStatus';

type StatusFilter = 'all' | Campaign['status'];

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'ended', label: 'Ended' },
  { value: 'closed', label: 'Closed' },
];

const STATUS_PARAM = 'status';
const QUERY_PARAM = 'q';

function readFilters(): { status: StatusFilter; query: string } {
  if (typeof window === 'undefined') return { status: 'all', query: '' };
  const params = new URLSearchParams(window.location.search);
  const status = STATUS_FILTERS.some((f) => f.value === params.get(STATUS_PARAM))
    ? (params.get(STATUS_PARAM) as StatusFilter)
    : 'all';
  return { status, query: params.get(QUERY_PARAM) ?? '' };
}

/** Keeps the selected filters in the URL query string, without a navigation. */
function writeFilters(status: StatusFilter, query: string) {
  const url = new URL(window.location.href);
  if (status === 'all') url.searchParams.delete(STATUS_PARAM);
  else url.searchParams.set(STATUS_PARAM, status);
  if (query.trim() === '') url.searchParams.delete(QUERY_PARAM);
  else url.searchParams.set(QUERY_PARAM, query);
  window.history.replaceState(window.history.state, '', url);
}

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
  const [filters, setFilters] = useState<{ status: StatusFilter; query: string }>(readFilters);
  const [retryCount, setRetryCount] = useState(0);
  const { attempt, report } = useHomeApiSection('campaigns');

  const load = useCallback(
    (signal: AbortSignal) => {
      void attempt;
      void retryCount;
      setError(null);
      fetchCampaigns(signal)
        .then((next) => {
          setCampaigns(next);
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

  useEffect(() => {
    writeFilters(filters.status, filters.query);
  }, [filters]);

  const retry = () => {
    setError(null);
    setRetryCount((n) => n + 1);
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

  const needle = filters.query.trim().toLowerCase();
  const visible = campaigns.filter(
    (c) =>
      (filters.status === 'all' || c.status === filters.status) &&
      c.title.replace(/^Demo:\s*/, '').toLowerCase().includes(needle),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter campaigns by status" className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filters.status === f.value}
              onClick={() => setFilters((prev) => ({ ...prev, status: f.value }))}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                filters.status === f.value
                  ? 'border-ink bg-ink text-white'
                  : 'border-border text-text hover:border-text'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="search"
            aria-label="Search campaigns by title"
            placeholder="Search by title"
            value={filters.query}
            onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
            className="h-10 w-full rounded-lg border border-border bg-background px-4 text-sm focus:border-accent sm:w-64"
          />
          <label className="flex items-center gap-2 text-sm text-muted">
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
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No matching campaigns"
          hint="Try another search or status filter."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sortCampaigns(visible, sort).map((c) => (
            <CampaignCard key={c.id} campaign={c} />
          ))}
        </div>
      )}
    </div>
  );
}
