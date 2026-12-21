import Link from 'next/link';
import { CampaignList } from '@/components/give/CampaignList';
import { HomeApiStatusProvider } from '@/components/give/HomeApiStatus';
import { GiveStats } from '@/components/give/GiveStats';
import { HowItWorks } from '@/components/give/HowItWorks';
import { LatestReceipt } from '@/components/give/LatestReceipt';
import { RecentDonations } from '@/components/give/RecentDonations';

export const metadata = { title: 'Campaigns' };

// StellarIQ Give home: live campaigns read from the donations contract, with
// totals and the latest on-chain receipts.
export default function GivePage() {
  return (
    <main>
      <HomeApiStatusProvider>
        <section className="relative overflow-hidden border-b border-border">
          <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-16 md:py-24 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="eyebrow">Charity donations on Stellar</p>
              <h1 className="mt-5 text-5xl font-extrabold sm:text-6xl lg:text-7xl">
                Transparent giving on Stellar
              </h1>
              <p className="mt-5 font-display text-2xl font-semibold text-muted">
                Every gift leaves a{' '}
                <span className="bg-gradient-to-t from-highlight/60 from-35% to-transparent to-35% text-text">
                  receipt
                </span>
                .
              </p>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                Your donation goes straight from your wallet to the charity&apos;s wallet in one
                transaction. No middleman holds the money, and anyone can check where it went.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="#campaigns"
                  className="inline-flex h-12 items-center rounded-full bg-ink px-7 text-sm font-semibold text-white shadow-glow transition-colors hover:bg-accent"
                >
                  Browse campaigns
                </Link>
                <Link
                  href="#how-it-works"
                  className="inline-flex h-12 items-center rounded-full border border-border bg-surface px-7 text-sm font-semibold transition-colors hover:border-text"
                >
                  How it works
                </Link>
              </div>
              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                {['Non-custodial', 'Open source', 'Every receipt on-chain'].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M3.5 8.5l3 3 6-7"
                        fill="none"
                        stroke="#0e7c66"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <LatestReceipt />
          </div>
        </section>

        <div className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-5 pt-12">
          <GiveStats />

          <section id="campaigns" className="scroll-mt-24">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Campaigns</p>
                <h2 className="mt-3 text-4xl font-extrabold">Open campaigns</h2>
              </div>
              <p className="max-w-sm text-sm text-muted">
                Totals and donor counts are read live from the donations contract, not from a
                database.
              </p>
            </div>
            <CampaignList />
          </section>

          <section id="donations" className="scroll-mt-24">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Ledger</p>
                <h2 className="mt-3 text-4xl font-extrabold">Latest donations</h2>
              </div>
              <p className="max-w-sm text-sm text-muted">
                Each line is a receipt stored on Stellar. Open one to see the donor, amount and
                ledger.
              </p>
            </div>
            <RecentDonations />
          </section>

          <HowItWorks />
        </div>
      </HomeApiStatusProvider>
    </main>
  );
}
