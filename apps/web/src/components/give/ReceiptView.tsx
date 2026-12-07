'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Spinner } from '@stellariq/ui';
import {
  explorerUrl,
  fetchCampaign,
  fetchReceipt,
  formatAmount,
  type Campaign,
  type Receipt,
} from '@/lib/donations';
import { getWebEnv } from '@/lib/env';
import { ReceiptCard } from './ReceiptCard';

export function ReceiptView({ id }: { id: number }) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchReceipt(id, ctrl.signal)
      .then(async (r) => {
        setReceipt(r);
        setCampaign(await fetchCampaign(r.campaignId, ctrl.signal));
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load.');
      });
    return () => ctrl.abort();
  }, [id]);

  if (error) {
    return (
      <p role="alert" className="py-16 text-center text-negative">
        Receipt #{id}: {error}
      </p>
    );
  }
  if (!receipt) {
    return <Spinner label="Loading receipt…" />;
  }

  const title = campaign?.title.replace(/^Demo:\s*/, '');
  const contractId = getWebEnv().donationsContractId;
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,440px)_1fr]">
      <ReceiptCard receipt={receipt} campaignTitle={title} linked={false} />

      <div className="flex flex-col gap-6">
        <div>
          <p className="eyebrow">Donation receipt #{receipt.id}</p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Thank you for giving</h1>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">
            This receipt is stored in the StellarIQ Give contract. Anyone can read it, and it can
            never be edited.
          </p>
        </div>

        <dl className="divide-y divide-border rounded-xl border border-border bg-surface px-6 text-sm shadow-card">
          <Detail label="Campaign">
            <Link
              href={`/campaigns/${receipt.campaignId}`}
              className="font-medium text-accent hover:underline"
            >
              {title ?? `#${receipt.campaignId}`}
            </Link>
          </Detail>
          <Detail label="Amount">
            <span className="font-mono">{formatAmount(receipt.amount)}</span>
          </Detail>
          <Detail label="Donor">
            <a
              href={explorerUrl('account', receipt.donor)}
              target="_blank"
              rel="noreferrer"
              className="break-all font-mono text-accent hover:underline"
            >
              {receipt.donor}
            </a>
          </Detail>
          <Detail label="Date">{new Date(receipt.timestamp).toLocaleString()}</Detail>
          <Detail label="Ledger">
            <span className="font-mono">{receipt.ledger}</span>
          </Detail>
          <Detail label="Contract">
            <a
              href={explorerUrl('contract', contractId)}
              target="_blank"
              rel="noreferrer"
              className="break-all font-mono text-accent hover:underline"
            >
              {contractId}
            </a>
          </Detail>
        </dl>

        <Link
          href={`/campaigns/${receipt.campaignId}`}
          className="inline-flex h-12 w-fit items-center rounded-full bg-ink px-7 text-sm font-semibold text-white hover:bg-accent"
        >
          Back to the campaign
        </Link>
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 py-3.5">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
