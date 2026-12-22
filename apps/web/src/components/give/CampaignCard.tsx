import Link from 'next/link';
import { Badge } from '@stellariq/ui';
import { daysLeft, formatAmount, tokenSymbol, type Campaign } from '@/lib/donations';
import { ProgressBar } from '@stellariq/ui';

const STATUS_TONE = { active: 'positive', ended: 'warning', closed: 'neutral' } as const;

/** Soft cover colours, picked by campaign id so each card keeps its own. */
const COVERS = [
  'from-[#d7efe6] to-[#b9e2d3]',
  'from-[#fbecc8] to-[#f6d896]',
  'from-[#dbe8f6] to-[#bdd4ee]',
  'from-[#f6dfd8] to-[#efc3b6]',
];

/** One decimal below 10% so a small start does not read as nothing. */
function formatPct(pct: number): string {
  if (pct > 0 && pct < 10) return pct.toFixed(1);
  return String(Math.round(pct));
}

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const symbol = tokenSymbol(campaign.token);
  const cover = COVERS[(campaign.id - 1) % COVERS.length];
  const title = campaign.title.replace(/^Demo:\s*/, '');
  const isDemo = title !== campaign.title;
  return (
    <Link
      href={`/campaigns/${campaign.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card transition-all hover:-translate-y-0.5 hover:border-text/20 hover:shadow-glow [&:has(:focus-visible)]:outline [&:has(:focus-visible)]:outline-2 [&:has(:focus-visible)]:outline-offset-2 [&:has(:focus-visible)]:outline-accent @media(prefers-reduced-motion:reduce) {&:hover:-translate-y-0}"
    >
      <div className={`relative flex h-36 flex-col justify-between bg-gradient-to-br p-5 ${cover}`}>
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink/60">
            Campaign {String(campaign.id).padStart(2, '0')}
          </span>
          <Badge tone={STATUS_TONE[campaign.status]} className="bg-white/70">
            {campaign.status}
          </Badge>
        </div>
        <p className="font-display text-5xl font-extrabold tracking-tight text-ink/85">
          {formatPct(campaign.progressPct)}
          <span className="text-2xl">%</span>
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          {isDemo && (
            <p className="mb-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              Demo campaign
            </p>
          )}
          <h3 className="text-xl font-bold group-hover:text-accent">{title}</h3>
        </div>
        <p className="line-clamp-2 text-sm text-muted">{campaign.description}</p>
        <div className="mt-auto flex flex-col gap-2.5 pt-2">
          <ProgressBar pct={campaign.progressPct} />
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span>
              <span className="font-semibold">{formatAmount(campaign.raised, symbol)}</span>
              <span className="text-muted"> of {formatAmount(campaign.goal, symbol)}</span>
            </span>
          </div>
          <div className="flex justify-between text-xs text-muted">
            <span>
              {campaign.donorCount} {campaign.donorCount === 1 ? 'donor' : 'donors'}
            </span>
            <span>
              {campaign.status === 'active'
                ? `${daysLeft(campaign.deadline)} days left`
                : 'Not accepting donations'}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
