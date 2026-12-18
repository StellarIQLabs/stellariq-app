import type { MetadataRoute } from 'next';
import { fetchCampaigns } from '@/lib/donations';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_WEB_URL || 'https://give.stellariq.com';

  const urls: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 1,
    },
  ];

  try {
    const campaigns = await fetchCampaigns();
    for (const campaign of campaigns) {
      urls.push({
        url: `${baseUrl}/campaigns/${campaign.id}`,
        lastModified: new Date(campaign.createdAt),
        changeFrequency: 'hourly',
        priority: 0.8,
      });
    }
  } catch {
    // Fall back to just the home page if the API is unavailable at build time
  }

  return urls;
}
