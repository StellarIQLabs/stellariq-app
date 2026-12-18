import type { Campaign } from './donations';

export function campaignStructuredData(campaign: Campaign) {
  return {
    '@context': 'https://schema.org',
    '@type': 'DonateAction',
    name: campaign.title.replace(/^Demo:\s*/, ''),
    description: campaign.description,
    goal: campaign.goal,
    goalCurrency: campaign.token,
  };
}
