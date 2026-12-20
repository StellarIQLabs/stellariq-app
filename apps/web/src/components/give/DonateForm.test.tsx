import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Campaign } from '@/lib/donations';
import { DonateForm } from './DonateForm';

const wallet = vi.hoisted(() => ({
  publicKey: 'GAXBAZZXGUOYGKQMUZDNI6SQQMEKVZX323CMLSOCUKVSH36XXDOV3MLV' as string | null,
  preloadWalletKit: vi.fn(),
  buildDonateTransaction: vi.fn(),
  signTransaction: vi.fn(),
  submitDonation: vi.fn(),
}));

vi.mock('@/lib/donations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/donations')>();
  return {
    ...actual,
    buildDonateTransaction: wallet.buildDonateTransaction,
    submitDonation: wallet.submitDonation,
  };
});

vi.mock('@/hooks/useWallet', () => ({
  useWallet: () => ({
    publicKey: wallet.publicKey,
    connecting: false,
    error: null,
    available: true,
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
}));
vi.mock('@/lib/wallet', () => ({
  StellarWallet: vi.fn(() => ({ signTransaction: wallet.signTransaction })),
  preloadWalletKit: wallet.preloadWalletKit,
}));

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
  beforeEach(() => {
    wallet.publicKey = 'GAXBAZZXGUOYGKQMUZDNI6SQQMEKVZX323CMLSOCUKVSH36XXDOV3MLV';
    wallet.preloadWalletKit.mockClear();
    wallet.buildDonateTransaction.mockReset();
    wallet.signTransaction.mockReset();
    wallet.submitDonation.mockReset();
  });

  it('shows each donation phase, then confirms success', async () => {
    let finishBuild!: (value: { xdr: string; networkPassphrase: string }) => void;
    let finishSign!: (value: { signedXdr: string }) => void;
    let finishSubmit!: (value: { hash: string; receiptId: number | null }) => void;
    wallet.buildDonateTransaction.mockReturnValue(
      new Promise((resolve) => {
        finishBuild = resolve;
      }),
    );
    wallet.signTransaction.mockReturnValue(
      new Promise((resolve) => {
        finishSign = resolve;
      }),
    );
    wallet.submitDonation.mockReturnValue(
      new Promise((resolve) => {
        finishSubmit = resolve;
      }),
    );
    const onDonated = vi.fn();
    render(<DonateForm campaign={base} onDonated={onDonated} />);

    fireEvent.click(screen.getByRole('button', { name: 'Donate' }));
    expect(await screen.findByRole('button', { name: 'Preparing…' })).toBeDisabled();
    expect(wallet.buildDonateTransaction).toHaveBeenCalledWith({
      donor: wallet.publicKey,
      campaignId: base.id,
      amount: '25',
      memo: '',
    });

    await act(async () =>
      finishBuild({ xdr: 'unsigned-xdr', networkPassphrase: 'test-passphrase' }),
    );
    expect(screen.getByRole('button', { name: 'Confirm in your wallet…' })).toBeDisabled();
    expect(wallet.signTransaction).toHaveBeenCalledWith('unsigned-xdr', 'test-passphrase');

    await act(async () => finishSign({ signedXdr: 'signed-xdr' }));
    expect(screen.getByRole('button', { name: 'Sending to Stellar…' })).toBeDisabled();
    expect(wallet.submitDonation).toHaveBeenCalledWith('signed-xdr');

    await act(async () => finishSubmit({ hash: 'transaction-hash', receiptId: 42 }));
    expect(screen.getByRole('button', { name: 'Donate again' })).toBeEnabled();
    expect(screen.getByRole('status')).toHaveTextContent('Thank you! Your donation is on-chain.');
    expect(screen.getByRole('link', { name: 'View receipt #42' })).toHaveAttribute(
      'href',
      '/receipts/42',
    );
    expect(onDonated).toHaveBeenCalledWith({ hash: 'transaction-hash', receiptId: 42 });
  });

  it('shows a donation error and returns to the idle button label', async () => {
    wallet.buildDonateTransaction.mockRejectedValue(new Error('The campaign is closed.'));
    render(<DonateForm campaign={base} />);

    fireEvent.click(screen.getByRole('button', { name: 'Donate' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('The campaign is closed.');
    expect(screen.getByRole('button', { name: 'Donate' })).toBeEnabled();
    expect(wallet.signTransaction).not.toHaveBeenCalled();
    expect(wallet.submitDonation).not.toHaveBeenCalled();
  });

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

  it('starts loading the wallet kit once when the connect button is hovered or focused', () => {
    wallet.publicKey = null;
    render(<DonateForm campaign={base} />);
    const connect = screen.getByRole('button', { name: 'Connect a wallet to donate' });
    expect(wallet.preloadWalletKit).not.toHaveBeenCalled();

    fireEvent.pointerEnter(connect);
    fireEvent.focus(connect);
    fireEvent.pointerEnter(connect);
    expect(wallet.preloadWalletKit).toHaveBeenCalledTimes(1);
  });
});
