import { ImageResponse } from 'next/og';
import { getWebEnv } from '@/lib/env';
import type { Campaign } from '@/lib/donations';
import { LogoMark } from '@/components/layout/Logo';

export const runtime = 'edge';
export const alt = 'StellarIQ Give campaign progress';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: { id: string } }) {
  const apiBaseUrl = getWebEnv().apiBaseUrl.replace(/\/$/, '');
  const response = await fetch(`${apiBaseUrl}/v1/campaigns/${params.id}`, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Unable to load campaign image data: API returned ${response.status}.`);
  }
  const campaign = (await response.json()) as Campaign;
  const title = campaign.title.replace(/^Demo:\s*/, '');

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: '64px 72px',
          color: '#0b1620',
          background: 'linear-gradient(135deg, #f8f6ef 0%, #e8f4ef 100%)',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <LogoMark className="h-14 w-14" />
          <span style={{ fontSize: 30, fontWeight: 700 }}>StellarIQ Give</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div
            style={{
              display: 'flex',
              color: '#087f68',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: 'uppercase',
            }}
          >
            Campaign
          </div>
          <div style={{ display: 'flex', fontSize: 62, fontWeight: 800, lineHeight: 1.1 }}>
            {title}
          </div>
          <div style={{ display: 'flex', color: '#5a6872', fontSize: 25 }}>
            {campaign.description}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24 }}>
            <span>{campaign.raised} raised</span>
            <span>{Number(campaign.progressPct).toFixed(1)}% funded</span>
            <span>Goal {campaign.goal}</span>
          </div>
          <div
            style={{
              display: 'flex',
              width: '100%',
              height: 16,
              overflow: 'hidden',
              borderRadius: 999,
              background: '#cdd9d4',
            }}
          >
            <div
              style={{
                display: 'flex',
                width: `${Math.min(100, Math.max(0, campaign.progressPct))}%`,
                height: '100%',
                borderRadius: 999,
                background: '#087f68',
              }}
            />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
