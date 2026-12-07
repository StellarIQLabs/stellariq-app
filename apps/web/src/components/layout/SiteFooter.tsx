import Link from 'next/link';
import { getWebEnv } from '@/lib/env';
import { explorerUrl } from '@/lib/donations';
import { LogoMark } from './Logo';

const REPOS = [
  { label: 'Contract', href: 'https://github.com/StellarIQLabs/stellariq-contract' },
  { label: 'Web app and API', href: 'https://github.com/StellarIQLabs/stellariq-app' },
  { label: 'Indexer', href: 'https://github.com/StellarIQLabs/stellariq-data' },
];

export function SiteFooter() {
  const contractId = getWebEnv().donationsContractId;
  return (
    <footer className="mt-24 bg-ink text-white/80">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <LogoMark inverted />
            <span className="font-display text-lg font-bold text-white">StellarIQ Give</span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-white/60">
            Every gift goes straight to the charity&apos;s wallet and leaves a receipt anyone can
            check. Running on Stellar testnet: the contract has not been externally audited, so
            never use real funds.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">Give</p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            <li>
              <Link href="/#campaigns" className="hover:text-white">
                Campaigns
              </Link>
            </li>
            <li>
              <Link href="/#donations" className="hover:text-white">
                Latest donations
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="hover:text-white">
                How it works
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
            Open source
          </p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            {REPOS.map((r) => (
              <li key={r.href}>
                <a href={r.href} target="_blank" rel="noreferrer" className="hover:text-white">
                  {r.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={explorerUrl('contract', contractId)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white"
              >
                Contract on Stellar Expert
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto w-full max-w-6xl px-5 py-5 font-mono text-xs text-white/40">
          Testnet demo. Never share your secret key.
        </p>
      </div>
    </footer>
  );
}
