import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Campaign } from '@/lib/donations';
import { CampaignList } from './CampaignList';

const fetchCampaigns = vi.hoisted(() => vi.fn());

vi.mock('@/lib/donations', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/donations')>();
  return { ...original, fetchCampaigns };
});

const campaign = (id: number): Campaign => ({
  id,
  title: `Campaign ${id}`,
  description: `Description ${id}`,
  creator: 'GCREATOR',
  beneficiary: 'GBENEFICIARY',
  token: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  goal: '1000',
  raised: '250',
  progressPct: 25,
  deadline: '2027-02-05T19:24:22.000Z',
  createdAt: '2026-10-08T19:24:32.000Z',
  donorCount: 2,
  donationCount: 2,
  open: true,
  status: 'active',
});

describe('CampaignList', () => {
  beforeEach(() => {
    fetchCampaigns.mockReset();
  });

  it('shows loading while campaigns are being fetched', () => {
    fetchCampaigns.mockReturnValue(new Promise(() => undefined));

    render(<CampaignList />);

    expect(screen.getByText('Loading campaigns from Stellar…')).toBeInTheDocument();
  });

  it('shows an empty state when no campaigns exist', async () => {
    fetchCampaigns.mockResolvedValue([]);

    render(<CampaignList />);

    expect(await screen.findByText('No campaigns yet')).toBeInTheDocument();
  });

  it('shows an alert when the fetch fails', async () => {
    fetchCampaigns.mockRejectedValue(new Error('API unavailable'));

    render(<CampaignList />);

    expect(await screen.findByRole('alert')).toHaveTextContent('API unavailable');
  });

  it('renders three campaign cards', async () => {
    fetchCampaigns.mockResolvedValue([campaign(1), campaign(2), campaign(3)]);

    render(<CampaignList />);

    expect(await screen.findByRole('link', { name: /Campaign 1/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Campaign 2/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Campaign 3/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('retries the fetch when Try again is clicked', async () => {
    fetchCampaigns.mockRejectedValueOnce(new Error('API unavailable')).mockResolvedValueOnce([]);

    render(<CampaignList />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No campaigns yet')).toBeInTheDocument();
    expect(fetchCampaigns).toHaveBeenCalledTimes(2);
  });
});
