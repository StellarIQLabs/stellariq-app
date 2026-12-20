import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { LatestReceipt } from './LatestReceipt';

const mocks = vi.hoisted(() => ({
  fetchRecentDonations: vi.fn(),
  fetchCampaign: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/lib/donations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/donations')>();
  return {
    ...actual,
    fetchRecentDonations: mocks.fetchRecentDonations,
    fetchCampaign: mocks.fetchCampaign,
  };
});

describe('LatestReceipt', () => {
  beforeEach(() => {
    mocks.fetchRecentDonations.mockReset();
    mocks.fetchCampaign.mockReset();
  });

  it('shows the pulsing placeholder while the donation is loading', () => {
    mocks.fetchRecentDonations.mockReturnValue(new Promise(() => undefined));

    const { container } = render(<LatestReceipt />);

    expect(container.querySelector('.animate-pulse')).not.toBeNull();
  });

  it('shows an empty state with a link to donate when there are no donations', async () => {
    mocks.fetchRecentDonations.mockResolvedValue([]);

    const { container } = render(<LatestReceipt />);

    expect(await screen.findByText('No donations yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse campaigns to donate' })).toHaveAttribute(
      'href',
      '/campaigns',
    );
    expect(container.querySelector('.animate-pulse')).toBeNull();
  });
});
