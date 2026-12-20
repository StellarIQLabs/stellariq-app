import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { Receipt } from '@/lib/donations';
import { ReceiptCard } from './ReceiptCard';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const sampleReceipt: Receipt = {
  id: 7,
  campaignId: 1,
  donor: 'GAXBAZZXGUOYGKQMUZDNI6SQQMEKVZX323CMLSOCUKVSH36XXDOV3MLV',
  amount: '50',
  memo: 'For clean water',
  timestamp: new Date().toISOString(),
  ledger: 123456,
  txHash: 'abc123',
};

describe('ReceiptCard', () => {
  it('renders zero-padded number, memo quote, On-chain stamp, and link by default', () => {
    render(<ReceiptCard receipt={sampleReceipt} campaignTitle="Clean water" />);

    expect(screen.getByText('No. 000007')).toBeInTheDocument();
    expect(screen.getByText('“For clean water”')).toBeInTheDocument();
    expect(screen.getByText('On-chain')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View receipt #7/i })).toHaveAttribute(
      'href',
      '/receipts/7',
    );
  });

  it('omits the receipt link when linked is false', () => {
    render(<ReceiptCard receipt={sampleReceipt} linked={false} />);
    expect(screen.queryByRole('link', { name: /View receipt #7/i })).not.toBeInTheDocument();
  });
});
