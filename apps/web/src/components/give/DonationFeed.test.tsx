import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { Receipt } from '@/lib/donations';
import { DonationFeed } from './DonationFeed';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const longMemo = 'A'.repeat(120);

const receipts: Receipt[] = [
  {
    id: 12,
    campaignId: 1,
    donor: 'GAXBAZZXGUOYGKQMUZDNI6SQQMEKVZX323CMLSOCUKVSH36XXDOV3MLV',
    amount: '25',
    memo: longMemo,
    timestamp: new Date().toISOString(),
    ledger: 99999,
    txHash: 'tx-12',
  },
];

describe('DonationFeed', () => {
  it('renders loading state when receipts is null', () => {
    render(<DonationFeed receipts={null} />);
    expect(screen.getByText(/Loading donations/i)).toBeInTheDocument();
  });

  it('renders error state when error is provided', () => {
    render(<DonationFeed receipts={null} error="Failed to load" />);
    expect(screen.getByText('Failed to load')).toBeInTheDocument();
  });

  it('renders empty state when receipts is empty', () => {
    render(<DonationFeed receipts={[]} />);
    expect(screen.getByText('No donations yet')).toBeInTheDocument();
  });

  it('renders populated state and truncates long memos', () => {
    render(<DonationFeed title="Recent" receipts={receipts} />);
    expect(screen.getByText('#000012')).toBeInTheDocument();
    const memoEl = screen.getByText(`“${longMemo}”`);
    expect(memoEl).toHaveClass('truncate');
  });
});
