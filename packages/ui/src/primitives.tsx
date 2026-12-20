import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export interface StatProps {
  label: string;
  value: ReactNode;
  change?: number | undefined;
  loading?: boolean;
  error?: string | undefined;
  hint?: string;
}

export function Stat({ label, value, change, loading, error, hint }: StatProps) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">{label}</p>
      {loading ? (
        <Skeleton label="Loading" width={112} height={32} radius={6} className="mt-1" />
      ) : error ? (
        <p className="mt-1 text-sm text-negative">{error}</p>
      ) : (
        <p className="font-display text-2xl font-bold tabular-nums tracking-tight text-text sm:text-3xl">
          {value}
        </p>
      )}
      {change !== undefined && !loading && !error && (
        <p
          className={clsx(
            'font-mono text-xs font-medium tabular-nums',
            change >= 0 ? 'text-positive' : 'text-negative',
          )}
        >
          {change >= 0 ? '+' : ''}
          {change.toFixed(2)}%
        </p>
      )}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export interface BadgeProps {
  tone?: 'neutral' | 'positive' | 'negative' | 'warning' | 'accent';
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'bg-surface-raised text-muted',
  positive: 'bg-positive/15 text-accent',
  negative: 'bg-negative/10 text-negative',
  warning: 'bg-warning/15 text-warning',
  accent: 'bg-accent/10 text-accent',
};

const dotClasses: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'bg-muted',
  positive: 'bg-positive',
  negative: 'bg-negative',
  warning: 'bg-warning',
  accent: 'bg-accent',
};

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
        toneClasses[tone],
        className,
      )}
    >
      <span className={clsx('h-1.5 w-1.5 rounded-full', dotClasses[tone])} aria-hidden="true" />
      {children}
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border px-6 py-12 text-center">
      <p className="font-display text-lg font-semibold text-text">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-sm text-muted" role="status">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
      {label}
    </div>
  );
}

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
  /** Announced to screen readers when set; otherwise the skeleton is hidden from them. */
  label?: string;
}

export function Skeleton({
  width = '100%',
  height = 16,
  radius = 6,
  className,
  label,
}: SkeletonProps) {
  return (
    <div
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      className={clsx('animate-pulse bg-surface-raised', className)}
      style={{ width, height, borderRadius: radius }}
    />
  );
}
