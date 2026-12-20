import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Campaign, Receipt } from '@/lib/donations';
import { ReceiptView } from './ReceiptView';

const fetchReceipt = vi.hoisted(() => vi.fn());
const fetchCampaign = vi.hoisted(() => vi.fn());

vi.mock('@/lib/donations', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/donations')>();
  return { ...original, fetchReceipt, fetchCampaign };
});

const receipt: Receipt = {
  id: 7,
  campaignId: 2,
  donor: 'GAXBAZZXGUOYGKQMUZDNI6SQQMEKVZX323CMLSOCUKVSH36XXDOV3MLV',
  amount: '25',
  memo: 'For clean water',
  timestamp: '2026-10-08T19:24:32.000Z',
  ledger: 123456,
};

const campaign: Campaign = {
  id: 2,
  title: 'Demo: Clean water',
  description: 'Boreholes',
  creator: 'GCREATOR',
  beneficiary: 'GBENEFICIARY',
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

describe('ReceiptView', () => {
  beforeEach(() => {
    fetchReceipt.mockReset();
    fetchCampaign.mockReset();
  });

  it('loads a receipt and its campaign', async () => {
    fetchReceipt.mockResolvedValue(receipt);
    fetchCampaign.mockResolvedValue(campaign);

    render(<ReceiptView id={7} />);

    expect(await screen.findByRole('heading', { name: 'Thank you for giving' })).toBeInTheDocument();
    expect(screen.getAllByText('Clean water')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Clean water' })).toHaveAttribute(
      'href',
      '/campaigns/2',
    );
    expect(fetchReceipt).toHaveBeenCalledWith(7, expect.any(AbortSignal));
    expect(fetchCampaign).toHaveBeenCalledWith(2, expect.any(AbortSignal));
  });

  it('links the transaction when its hash is known', async () => {
    const hash = 'a'.repeat(64);
    fetchReceipt.mockResolvedValue({ ...receipt, txHash: hash });
    fetchCampaign.mockResolvedValue(campaign);

    render(<ReceiptView id={7} />);

    expect(await screen.findByRole('link', { name: hash })).toHaveAttribute(
      'href',
      `https://stellar.expert/explorer/testnet/tx/${hash}`,
    );
  });

  it('shows no transaction row when the hash is unknown', async () => {
    fetchReceipt.mockResolvedValue({ ...receipt, txHash: null });
    fetchCampaign.mockResolvedValue(campaign);

    render(<ReceiptView id={7} />);

    expect(await screen.findByRole('heading', { name: 'Thank you for giving' })).toBeInTheDocument();
    expect(screen.queryByText('Transaction')).not.toBeInTheDocument();
  });

  it('shows a receipt error', async () => {
    fetchReceipt.mockRejectedValue(new Error('Receipt unavailable'));

    render(<ReceiptView id={7} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Receipt #7: Receipt unavailable',
    );
    expect(fetchCampaign).not.toHaveBeenCalled();
  });

  it('shows an error when the campaign fails to load', async () => {
    fetchReceipt.mockResolvedValue(receipt);
    fetchCampaign.mockRejectedValue(new Error('Campaign unavailable'));

    render(<ReceiptView id={7} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Receipt #7: Campaign unavailable',
    );
  });
});
