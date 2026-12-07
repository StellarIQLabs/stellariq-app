'use client';

import { useEffect, useState } from 'react';
import { fetchCampaign, fetchRecentDonations, type Receipt } from '@/lib/donations';
import { ReceiptCard } from './ReceiptCard';

/** The most recent on-chain donation, shown as a receipt in the hero. */
export function LatestReceipt() {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [title, setTitle] = useState<string | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchRecentDonations(1, ctrl.signal)
      .then(async ([latest]) => {
        if (!latest) return;
        setReceipt(latest);
        const campaign = await fetchCampaign(latest.campaignId, ctrl.signal);
        setTitle(campaign.title.replace(/^Demo:\s*/, ''));
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      });
    return () => ctrl.abort();
  }, []);

  if (failed) return null;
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
