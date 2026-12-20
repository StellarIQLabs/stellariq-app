'use client';

import { useEffect, useState } from 'react';
import { EmptyState, Spinner } from '@stellariq/ui';
import { fetchCampaigns, type Campaign } from '@/lib/donations';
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

export function CampaignList() {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<{ status: StatusFilter; query: string }>(readFilters);
  const { attempt, report } = useHomeApiSection('campaigns');

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    fetchCampaigns(ctrl.signal)
      .then((list) => {
        setCampaigns(list);
        report(false);
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Failed to load.');
        report(true);
      });
    return () => ctrl.abort();
  }, [attempt, report]);

  useEffect(() => {
    writeFilters(filters.status, filters.query);
  }, [filters]);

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
        <input
          type="search"
          aria-label="Search campaigns by title"
          placeholder="Search by title"
          value={filters.query}
          onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
          className="h-10 w-full rounded-lg border border-border bg-background px-4 text-sm focus:border-accent sm:w-64"
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No matching campaigns"
          hint="Try another search or status filter."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((c) => (
            <CampaignCard key={c.id} campaign={c} />
          ))}
        </div>
      )}
    </div>
  );
}
