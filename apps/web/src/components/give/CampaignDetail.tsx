'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Badge, Link as UiLink, Skeleton } from '@stellariq/ui';
import {
  daysLeft,
  explorerUrl,
  fetchCampaign,
  fetchCampaignDonations,
  formatAmount,
  tokenSymbol,
  type Campaign,
  type Receipt,
} from '@/lib/donations';
import { getWebEnv } from '@/lib/env';
import { truncateKey } from '@/lib/wallet';
import { DonateForm } from './DonateForm';
import { DonationFeed } from './DonationFeed';
import { ShareButton } from './ShareButton';
import { ProgressBar } from '@stellariq/ui';

const STATUS_TONE = { active: 'positive', ended: 'warning', closed: 'neutral' } as const;

export function CampaignDetail({ id }: { id: number }) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [c, r] = await Promise.all([
          fetchCampaign(id, signal),
          fetchCampaignDonations(id, 15, signal),
        ]);
        setCampaign(c);
        setReceipts(r);
      } catch (err: unknown) {
        if (!signal?.aborted) setError(err instanceof Error ? err.message : 'Failed to load.');
      }
    },
    [id],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  if (error) {
    return (
      <div className="py-10 text-center">
        <p role="alert" className="text-negative">
          {error}
        </p>
        <Link href="/#campaigns" className="mt-3 inline-block text-sm text-accent hover:underline">
          Back to campaigns
        </Link>
      </div>
    );
  }
  if (!campaign) {
    return (
      <div className="space-y-6" aria-busy="true">
        <span role="status" className="sr-only">
          Loading campaign from Stellar…
        </span>
        <Skeleton height={36} width="60%" />
        <Skeleton height={16} width="90%" />
        <Skeleton height={220} radius={12} />
      </div>
    );
  }

  const symbol = tokenSymbol(campaign.token);
  const title = campaign.title.replace(/^Demo:\s*/, '');
  const isDemo = title !== campaign.title;
  const contractId = getWebEnv().donationsContractId;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="flex min-w-0 flex-col gap-8">
        <header className="flex flex-col gap-4">
          <Link href="/#campaigns" className="text-sm font-medium text-muted hover:text-text">
            ← All campaigns
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-muted">
              Campaign {String(campaign.id).padStart(2, '0')}
              {isDemo ? ' · Demo' : ''}
            </span>
            <Badge tone={STATUS_TONE[campaign.status]}>{campaign.status}</Badge>
          </div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted">{campaign.description}</p>
          <ShareButton path={`/campaigns/${campaign.id}`} title={title} />
        </header>

        <section className="rounded-xl border border-border bg-surface p-6 shadow-card">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p>
              <span className="font-display text-4xl font-extrabold tracking-tight">
                {formatAmount(campaign.raised, symbol)}
              </span>
              <span className="ml-2 text-muted">
                raised of {formatAmount(campaign.goal, symbol)}
              </span>
            </p>
            <p className="font-mono text-sm font-semibold text-accent">
              {campaign.progressPct.toFixed(1)}%
            </p>
          </div>
          <div className="mt-4">
            <ProgressBar pct={campaign.progressPct} size="lg" />
          </div>
          <dl className="mt-6 grid grid-cols-3 divide-x divide-border text-center">
            {(
              [
                ['Donors', campaign.donorCount],
                ['Donations', campaign.donationCount],
                ['Days left', campaign.status === 'active' ? daysLeft(campaign.deadline) : 0],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse px-2">
                <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted">{k}</dt>
                <dd className="font-display text-2xl font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-lg font-bold">Check it on-chain</h2>
          <p className="mt-1 text-sm text-muted">
            Nothing here is taken on trust. Each link opens the public record on Stellar Expert.
          </p>
          <dl className="mt-5 divide-y divide-border text-sm">
            <Row
              label="Charity wallet"
              value={campaign.beneficiary}
              href={explorerUrl('account', campaign.beneficiary)}
            />
            <Row
              label="Donations contract"
              value={contractId}
              href={explorerUrl('contract', contractId)}
            />
            <Row
              label="Accepted token"
              value={campaign.token}
              text={symbol}
              href={explorerUrl('contract', campaign.token)}
            />
          </dl>
        </section>

        <div>
          <h2 className="mb-4 text-2xl font-extrabold">Donations to this campaign</h2>
          <DonationFeed receipts={receipts} />
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <DonateForm campaign={campaign} onDonated={() => void load()} />
      </aside>
    </div>
  );
}

function Row({
  label,
  value,
  href,
  text,
}: {
  label: string;
  value: string;
  href: string;
  text?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3">
      <dt className="text-muted">{label}</dt>
      <dd>
        <UiLink
          href={href}
          className="font-mono font-medium text-accent hover:underline"
          title={value}
        >
          {text ?? truncateKey(value)}
        </UiLink>
      </dd>
    </div>
  );
}
