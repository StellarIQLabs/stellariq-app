import Link from 'next/link';
import { clsx } from 'clsx';
import { formatAmount, timeAgo, type Receipt } from '@/lib/donations';
import { truncateKey } from '@/lib/wallet';

/**
 * A donation rendered as a paper receipt: perforated edges, mono line items
 * and an "on-chain" stamp. Used in the hero and on the receipt page.
 */
export function ReceiptCard({
  receipt,
  campaignTitle,
  className,
  linked = true,
}: {
  receipt: Receipt;
  campaignTitle?: string | undefined;
  className?: string;
  linked?: boolean;
}) {
  const number = String(receipt.id).padStart(6, '0');
  return (
    <div className={clsx('receipt rounded-sm px-6 py-7 shadow-card', className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
            Donation receipt
          </p>
          <p className="mt-1 font-mono text-sm font-semibold">No. {number}</p>
        </div>
        <span className="-rotate-6 rounded-md border-2 border-highlight px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#9a6a0c]">
          On-chain
        </span>
      </div>

      <div className="rule-dashed my-5" />

      <dl className="flex flex-col gap-2.5 font-mono text-[13px]">
        {campaignTitle && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Campaign</dt>
            <dd className="truncate text-right">{campaignTitle}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Donor</dt>
          <dd title={receipt.donor}>{truncateKey(receipt.donor)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">When</dt>
          <dd>{timeAgo(receipt.timestamp)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Ledger</dt>
          <dd>{receipt.ledger.toLocaleString('en-US')}</dd>
        </div>
      </dl>

      {receipt.memo && (
        <p className="mt-4 rounded-md bg-background px-3 py-2 text-sm italic text-muted">
          “{receipt.memo}”
        </p>
      )}

      <div className="rule-dashed my-5" />

      <div className="flex items-end justify-between gap-4">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Total</span>
        <span className="font-display text-3xl font-bold tracking-tight">
          {formatAmount(receipt.amount)}
        </span>
      </div>
      <p className="mt-2 text-xs text-muted">Paid directly to the charity wallet.</p>

      {linked && (
        <Link
          href={`/receipts/${receipt.id}`}
          className="mt-5 inline-flex text-sm font-semibold text-accent hover:underline"
        >
          View receipt #{receipt.id} →
        </Link>
      )}
    </div>
  );
}
