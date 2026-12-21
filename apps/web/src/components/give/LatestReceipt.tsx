'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { fetchCampaign, fetchRecentDonations, type Receipt } from '@/lib/donations';
import { ReceiptCard } from './ReceiptCard';
import { useHomeApiSection } from './HomeApiStatus';

/** The most recent on-chain donation, shown as a receipt in the hero. */
export function LatestReceipt() {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [title, setTitle] = useState<string | undefined>(undefined);
  const [empty, setEmpty] = useState(false);
  const [failed, setFailed] = useState(false);
  const { attempt, report } = useHomeApiSection('latest');

  useEffect(() => {
    const ctrl = new AbortController();
    setFailed(false);
    fetchRecentDonations(1, ctrl.signal)
      .then(async ([latest]) => {
        if (ctrl.signal.aborted) return;
        if (!latest) {
          setEmpty(true);
          return;
        }
        setReceipt(latest);
        const campaign = await fetchCampaign(latest.campaignId, ctrl.signal);
        setTitle(campaign.title.replace(/^Demo:\s*/, ''));
        report(false);
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        setFailed(true);
        report(true);
      });
    return () => ctrl.abort();
  }, [attempt, report]);

  if (failed) return null;
  if (empty) {
    return (
      <div className="rounded-sm border border-dashed border-border px-6 py-14 text-center">
        <p className="font-display text-lg font-semibold text-text">No donations yet</p>
        <p className="mt-1 text-sm text-muted">The first receipt appears here once someone gives.</p>
        <Link
          href="/campaigns"
          className="mt-5 inline-flex font-semibold text-accent underline underline-offset-4 hover:text-text"
        >
          Browse campaigns to donate
        </Link>
      </div>
    );
  }
  if (!receipt) {
    return <div className="h-[420px] animate-pulse rounded-sm bg-surface/70" aria-hidden="true" />;
  }
  return (
    <div className="relative">
      <p className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-positive opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-positive" />
        </span>
        Latest donation, live from the contract
      </p>
      <ReceiptCard receipt={receipt} campaignTitle={title} className="rotate-[1.5deg]" />
    </div>
  );
}
