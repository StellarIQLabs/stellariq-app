import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Campaign } from '@/lib/donations';
import { CampaignCard } from './CampaignCard';

const base: Campaign = {
  id: 1,
  title: 'Demo: Clean water',
  description: 'Boreholes',
  creator: 'GBM6MLCWZJ3ZFNVUKNOIL5Q2TNWDERK6QA4AHQPYLVS27D4MBRQE7BJJ',
  beneficiary: 'GCFVHY3ZNYQ45CSPRV6DBQ6WE4IGYL7BP2OYZAE4JNHCPYPJQBL2DBXO',
  token: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  goal: '5000',
  raised: '250',
  progressPct: 5.25,
  deadline: '2027-02-05T19:24:22.000Z',
  createdAt: '2026-10-08T19:24:32.000Z',
  donorCount: 1,
  donationCount: 1,
  open: true,
  status: 'active',
};

describe('CampaignCard (#96)', () => {
  it('strips Demo: prefix, shows Demo campaign label, and formats percentage below 10% with one decimal', () => {
    render(<CampaignCard campaign={base} />);
    expect(screen.getByText('Demo campaign')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Clean water' })).toBeInTheDocument();
    expect(screen.getByText(/5\.3/)).toBeInTheDocument();
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText(/days left/)).toBeInTheDocument();
  });

  it('renders ended and closed status badges with Not accepting donations text', () => {
    const { rerender } = render(<CampaignCard campaign={{ ...base, status: 'ended', progressPct: 42.4 }} />);
    expect(screen.getByText('ended')).toBeInTheDocument();
    expect(screen.getByText('Not accepting donations')).toBeInTheDocument();

    rerender(<CampaignCard campaign={{ ...base, status: 'closed', progressPct: 100 }} />);
    expect(screen.getByText('closed')).toBeInTheDocument();
    expect(screen.getByText('Not accepting donations')).toBeInTheDocument();
  });
});
