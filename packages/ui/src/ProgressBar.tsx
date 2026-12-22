import { clsx } from 'clsx';

export interface ProgressBarProps {
  pct: number;
  label?: string;
  size?: 'md' | 'lg';
  raised?: number; // #36: for aria-valuetext
  goal?: number; // #36: for aria-valuetext
}

export function ProgressBar({ pct, label, size = 'md', raised, goal }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  const valueText =
    raised !== undefined && goal !== undefined
      ? `${raised.toLocaleString()} of ${goal.toLocaleString()} XLM, ${Math.round(clamped)} percent`
      : undefined; // #36: announce donation progress
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-valuetext={valueText}
      aria-label={label ?? 'Funding progress'}
      className={clsx(
        'w-full overflow-hidden rounded-full bg-surface-raised',
        size === 'lg' ? 'h-3' : 'h-2',
      )}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-accent to-positive transition-[width] duration-700"
        style={{ width: `${Math.max(clamped, 1.5)}%` }}
      />
    </div>
  );
}
