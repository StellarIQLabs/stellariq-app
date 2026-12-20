import { describe, expect, it, vi } from 'vitest';
import { StellarIQClient } from './client.js';

describe('StellarIQClient donation methods', () => {
  it('fetches donation stats and recent donations', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ totalAmount: '1500', totalCount: 3, uniqueDonors: 2 }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              {
                id: 'don-1',
                campaignId: 'camp-1',
                donor: 'GDONOR',
                amount: '500',
                createdAt: '2026-12-01T00:00:00Z',
              },
            ],
            page: 1,
            limit: 10,
            total: 1,
          }),
          { status: 200 },
        ),
      );

    const client = new StellarIQClient({
      baseUrl: 'https://example.test',
      fetchImpl,
    });

    const stats = await client.getDonationStats();
    expect(stats.totalCount).toBe(3);

    const recent = await client.listRecentDonations({ page: 1, limit: 10 });
    expect(recent.data).toHaveLength(1);
    expect(recent.data[0]?.id).toBe('don-1');
  });
});
