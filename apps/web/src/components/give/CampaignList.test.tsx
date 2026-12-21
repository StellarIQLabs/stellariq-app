import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Campaign } from '@/lib/donations';
import { CampaignList, sortCampaigns } from './CampaignList';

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

const withStatus = (id: number, title: string, status: Campaign['status']): Campaign => ({
  ...campaign(id),
  title,
  status,
});

describe('CampaignList', () => {
  beforeEach(() => {
    fetchCampaigns.mockReset();
    window.history.replaceState(null, '', '/');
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

  it('filters by status and keeps the choice in the URL', async () => {
    fetchCampaigns.mockResolvedValue([
      withStatus(1, 'Well repair', 'active'),
      withStatus(2, 'School books', 'ended'),
      withStatus(3, 'Clinic roof', 'closed'),
    ]);

    render(<CampaignList />);
    expect(await screen.findByRole('link', { name: /Well repair/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ended' }));

    expect(screen.getByRole('link', { name: /School books/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Well repair/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Clinic roof/i })).not.toBeInTheDocument();
    expect(window.location.search).toBe('?status=ended');
    expect(screen.getByRole('button', { name: 'Ended' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('filters by title search, ignoring case', async () => {
    fetchCampaigns.mockResolvedValue([
      withStatus(1, 'Well repair', 'active'),
      withStatus(2, 'School books', 'active'),
    ]);

    render(<CampaignList />);
    expect(await screen.findByRole('link', { name: /Well repair/i })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search campaigns by title' }), {
      target: { value: 'SCHOOL' },
    });

    expect(screen.getByRole('link', { name: /School books/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Well repair/i })).not.toBeInTheDocument();
    expect(window.location.search).toBe('?q=SCHOOL');
  });

  it('shows an empty result state when nothing matches', async () => {
    fetchCampaigns.mockResolvedValue([withStatus(1, 'Well repair', 'active')]);

    render(<CampaignList />);
    expect(await screen.findByRole('link', { name: /Well repair/i })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search campaigns by title' }), {
      target: { value: 'nothing like this' },
    });

    expect(screen.getByText('No matching campaigns')).toBeInTheDocument();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('applies the status filter from the URL on load', async () => {
    window.history.replaceState(null, '', '/?status=closed');
    fetchCampaigns.mockResolvedValue([
      withStatus(1, 'Well repair', 'active'),
      withStatus(3, 'Clinic roof', 'closed'),
    ]);

    render(<CampaignList />);

    expect(await screen.findByRole('link', { name: /Clinic roof/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Well repair/i })).not.toBeInTheDocument();
  });
});

describe('sortCampaigns', () => {
  const base = campaign(0);
  const items: Campaign[] = [
    { ...base, id: 1, createdAt: '2026-01-01T00:00:00.000Z', raised: '100', progressPct: 10, deadline: '2027-03-01T00:00:00.000Z' },
    { ...base, id: 2, createdAt: '2026-06-01T00:00:00.000Z', raised: '900', progressPct: 90, deadline: '2027-01-01T00:00:00.000Z' },
    { ...base, id: 3, createdAt: '2026-03-01T00:00:00.000Z', raised: '500', progressPct: 50, deadline: '2027-02-01T00:00:00.000Z' },
  ];
  const ids = (list: Campaign[]) => list.map((c) => c.id);

  it('sorts newest first', () => {
    expect(ids(sortCampaigns(items, 'newest'))).toEqual([2, 3, 1]);
  });

  it('sorts by most raised', () => {
    expect(ids(sortCampaigns(items, 'most-raised'))).toEqual([2, 3, 1]);
  });

  it('sorts by closest to goal', () => {
    expect(ids(sortCampaigns(items, 'closest-to-goal'))).toEqual([2, 3, 1]);
  });

  it('sorts by ending soonest', () => {
    expect(ids(sortCampaigns(items, 'ending-soon'))).toEqual([2, 3, 1]);
  });

  it('breaks ties by id, newest first, and does not mutate the input', () => {
    const tied = [campaign(4), campaign(7), campaign(5)];
    expect(ids(sortCampaigns(tied, 'most-raised'))).toEqual([7, 5, 4]);
    expect(ids(tied)).toEqual([4, 7, 5]);
  });
});
