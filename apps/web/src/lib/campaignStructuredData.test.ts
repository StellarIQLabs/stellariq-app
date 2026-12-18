import { describe, expect, it } from 'vitest';
import { campaignStructuredData } from './campaignStructuredData';
import type { Campaign } from './donations';

const campaign: Campaign = {
  id: 1,
  title: 'Clean water',
  description: 'Build a community well.',
  creator: 'GCREATOR',
  beneficiary: 'GBENEFICIARY',
  token: 'XLM',
  goal: '500',
  raised: '125',
  progressPct: 25,
  deadline: '2027-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  donorCount: 3,
  donationCount: 4,
  open: true,
  status: 'active',
};

describe('campaign structured data', () => {
  it('includes the schema, campaign name, description, and goal', () => {
    expect(campaignStructuredData(campaign)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'DonateAction',
      name: 'Clean water',
      description: 'Build a community well.',
      goal: '500',
      goalCurrency: 'XLM',
    });
  });
});
