import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Campaign } from '@/lib/donations';
import { CampaignDetail } from './CampaignDetail';

const fetchCampaign = vi.hoisted(() => vi.fn());
const fetchCampaignDonations = vi.hoisted(() => vi.fn());

vi.mock('@/lib/donations', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/donations')>();
  return { ...original, fetchCampaign, fetchCampaignDonations };
});

const campaign: Campaign = {
  id: 2,
  title: 'Demo: Clean water',
  description: 'Boreholes for a community',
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

describe('CampaignDetail', () => {
  beforeEach(() => {
    fetchCampaign.mockReset();
    fetchCampaignDonations.mockReset();
    fetchCampaignDonations.mockResolvedValue([]);
  });

  it('shows campaign details, progress and verification links', async () => {
    fetchCampaign.mockResolvedValue(campaign);

    render(<CampaignDetail id={2} />);

    expect(await screen.findByRole('heading', { name: 'Clean water' })).toBeInTheDocument();
    expect(screen.getByText('3.0%')).toBeInTheDocument();
    expect(screen.getByText('151 XLM')).toBeInTheDocument();
    expect(screen.getByText(/raised of 5,000 XLM/)).toBeInTheDocument();

    expect(screen.getByTitle('GBENEFICIARY')).toHaveAttribute(
      'href',
      'https://stellar.expert/explorer/testnet/account/GBENEFICIARY',
    );
    expect(
      screen.getByTitle('CBCHKIDRFJ4KO2DGJEP75NJPYN65YVD6QOVVHC5IU7PRTHGHW75OF2KX'),
    ).toHaveAttribute(
      'href',
      'https://stellar.expert/explorer/testnet/contract/CBCHKIDRFJ4KO2DGJEP75NJPYN65YVD6QOVVHC5IU7PRTHGHW75OF2KX',
    );
    expect(
      screen.getByTitle('CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'),
    ).toHaveAttribute(
      'href',
      'https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
    );
  });

  it('does not show a donate form for a closed campaign', async () => {
    fetchCampaign.mockResolvedValue({
      ...campaign,
      open: false,
      status: 'closed',
    });

    render(<CampaignDetail id={2} />);

    expect(
      await screen.findByText('This campaign is no longer accepting donations.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Donate' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Amount/)).not.toBeInTheDocument();
  });
});
