'use client';

import Link from 'next/link';
import { Button, EmptyState, Skeleton } from '@stellariq/ui';
import { formatAmount, timeAgo, type Receipt } from '@/lib/donations';
import { truncateKey } from '@/lib/wallet';

/** Ledger-shaped placeholder rows, so the table keeps its shape while data loads. */
function LedgerSkeleton() {
  return (
    <>
      <ol className="divide-y divide-border" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <li
            key={i}
            className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-6 py-4 sm:grid-cols-[88px_1fr_auto_96px]"
          >
            <Skeleton width={56} height={12} />
            <span className="flex min-w-0 flex-col gap-2">
              <Skeleton width={140} height={14} />
              <Skeleton width="55%" height={12} />
            </span>
            <Skeleton width={72} height={18} className="justify-self-end" />
            <Skeleton width={56} height={12} className="hidden justify-self-end sm:block" />
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        Loading donations…
      </p>
    </>
  );
}

/** Donations as a ledger: receipt number, donor and message, amount, time. */
export function DonationFeed({
  title,
  receipts,
  error,
  onRetry,
}: {
  title?: string;
  receipts: Receipt[] | null;
  error?: string | null;
  onRetry?: () => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
      {title && (
        <header className="border-b border-border px-6 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
        </header>
      )}
      {error ? (
        <div className="flex flex-col items-center gap-4 px-6 py-8 text-center">
          <p className="text-sm text-negative">{error}</p>
          {onRetry && (
            <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      ) : !receipts ? (
        <LedgerSkeleton />
      ) : receipts.length === 0 ? (
        <div className="p-6">
          <EmptyState title="No donations yet" hint="Be the first to give." />
        </div>
      ) : (
        <ol className="divide-y divide-border">
          {receipts.map((r) => (
            <li key={r.id}>
              <Link
                href={`/receipts/${r.id}`}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-6 py-4 transition-colors hover:bg-background sm:grid-cols-[88px_1fr_auto_96px]"
              >
                <span className="font-mono text-xs font-semibold text-muted">
                  #{String(r.id).padStart(6, '0')}
                </span>
                <span className="min-w-0">
                  <span className="block font-mono text-sm" title={r.donor}>
                    {truncateKey(r.donor)}
                  </span>
                  {r.memo && <span className="block truncate text-sm text-muted">“{r.memo}”</span>}
                </span>
                <span className="text-right font-display text-lg font-bold">
                  {formatAmount(r.amount)}
                </span>
                <span className="hidden text-right text-xs text-muted sm:block">
                  {timeAgo(r.timestamp)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
