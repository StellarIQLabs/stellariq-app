import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CampaignDetail } from '@/components/give/CampaignDetail';
import { fetchCampaign } from '@/lib/donations';
import { campaignStructuredData } from '@/lib/campaignStructuredData';

type CampaignPageProps = { params: { id: string } };

async function loadCampaign(id: number) {
  try {
    return await fetchCampaign(id);
  } catch (error: unknown) {
    console.error(`Unable to load campaign ${id} for page metadata`, error);
    return null;
  }
}

export async function generateMetadata({ params }: CampaignPageProps): Promise<Metadata> {
  const id = Number(params.id);
  const campaign = Number.isInteger(id) && id > 0 ? await loadCampaign(id) : null;
  const title = campaign?.title.replace(/^Demo:\s*/, '') ?? 'Campaign';
  const image = `/campaigns/${id}/opengraph-image`;

  return {
    title,
    ...(campaign ? { description: campaign.description } : {}),
    openGraph: {
      title,
      ...(campaign ? { description: campaign.description } : {}),
      images: [{ url: image, width: 1200, height: 630, alt: `${title} campaign progress` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      ...(campaign ? { description: campaign.description } : {}),
      images: [image],
    },
  };
}

export default async function CampaignPage({ params }: CampaignPageProps) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const campaign = await loadCampaign(id);

  return (
    <>
      {campaign && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(campaignStructuredData(campaign)).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <main className="mx-auto w-full max-w-6xl px-5 py-10">
        <CampaignDetail id={id} />
      </main>
    </>
  );
}
