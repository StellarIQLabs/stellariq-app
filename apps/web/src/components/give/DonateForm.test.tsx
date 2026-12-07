import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Campaign } from '@/lib/donations';
import { DonateForm } from './DonateForm';

vi.mock('@/hooks/useWallet', () => ({
  useWallet: () => ({
    publicKey: 'GAXBAZZXGUOYGKQMUZDNI6SQQMEKVZX323CMLSOCUKVSH36XXDOV3MLV',
    connecting: false,
    error: null,
    available: true,
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
}));
vi.mock('@/lib/wallet', () => ({ StellarWallet: vi.fn() }));

const base: Campaign = {
  id: 1,
  title: 'Clean water',
  description: 'Boreholes',
  creator: 'GBM6MLCWZJ3ZFNVUKNOIL5Q2TNWDERK6QA4AHQPYLVS27D4MBRQE7BJJ',
  beneficiary: 'GCFVHY3ZNYQ45CSPRV6DBQ6WE4IGYL7BP2OYZAE4JNHCPYPJQBL2DBXO',
  token: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  goal: '5000',
  raised: '151',
  progressPct: 3,
  deadline: '2027-02-05T19:24:22.000Z',
  createdAt: '2026-10-08T19:24:32.000Z',
  donorCount: 2,
  donationCount: 2,
  open: true,
  status: 'active',
};

describe('DonateForm', () => {
  it('labels presets and the amount with the campaign token, not a hardcoded XLM', () => {
    const usdc = 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA';
    render(<DonateForm campaign={{ ...base, token: usdc }} />);
    expect(screen.getByText('Amount (CBIE...DAMA)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '25 CBIE...DAMA' })).toBeInTheDocument();
    expect(screen.queryByText(/25 XLM/)).not.toBeInTheDocument();
  });

  it('uses XLM for the native token', () => {
    render(<DonateForm campaign={base} />);
    expect(screen.getByText('Amount (XLM)')).toBeInTheDocument();
  });

  it('counts message bytes and blocks a message over the contract limit', () => {
    render(<DonateForm campaign={base} />);
    const input = screen.getByLabelText(/Message/);
    expect(screen.getByText(/280 bytes left/)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: '🌍'.repeat(70) } });
    expect(screen.getByText(/^0 bytes left/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Donate' })).toBeEnabled();

    fireEvent.change(input, { target: { value: `${'🌍'.repeat(70)}é` } });
    expect(screen.getByText(/2 bytes over/)).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Donate' })).toBeDisabled();
  });

  it('explains when a campaign no longer accepts donations', () => {
    render(<DonateForm campaign={{ ...base, status: 'closed', open: false }} />);
    expect(screen.getByText(/no longer accepting donations/)).toBeInTheDocument();
  });
});
