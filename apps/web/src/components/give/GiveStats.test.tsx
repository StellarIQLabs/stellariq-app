import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GiveStats } from './GiveStats';

const mocks = vi.hoisted(() => ({ fetchDonationStats: vi.fn() }));

vi.mock('@/lib/donations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/donations')>();
  return { ...actual, fetchDonationStats: mocks.fetchDonationStats };
});

describe('GiveStats', () => {
  beforeEach(() => mocks.fetchDonationStats.mockReset());

  it('shows loading skeletons before rendering fetched values', async () => {
    let resolveStats!: (stats: {
      campaigns: number;
      activeCampaigns: number;
      donations: number;
      donors: number;
      totalRaised: string;
    }) => void;
    mocks.fetchDonationStats.mockReturnValue(
      new Promise((resolve) => {
        resolveStats = resolve;
      }),
    );

    render(<GiveStats />);
    expect(mocks.fetchDonationStats).toHaveBeenCalledOnce();
    expect(screen.getAllByLabelText('Loading')).toHaveLength(4);

    await act(async () =>
      resolveStats({
        campaigns: 9,
        activeCampaigns: 4,
        donations: 28,
        donors: 17,
        totalRaised: '1234.5',
      }),
    );

    expect(screen.getByText('1,234.5 XLM')).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
    expect(screen.getByText('17')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
  });

  it('shows an unavailable error when the request fails', async () => {
    mocks.fetchDonationStats.mockRejectedValue(new Error('API unavailable'));

    render(<GiveStats />);

    expect(await screen.findAllByText('unavailable')).toHaveLength(4);
    expect(screen.queryByLabelText('Loading')).not.toBeInTheDocument();
  });
});
