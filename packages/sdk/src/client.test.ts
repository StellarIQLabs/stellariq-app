import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { StellarIQClient, StellarIQError, isStellarIQError } from './client.js';

function jsonResponse(payload: unknown, status = 200, retryAfter?: string): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(retryAfter ? { 'retry-after': retryAfter } : {}),
    json: async () => payload,
  } as Response;
}

describe('StellarIQClient donation methods', () => {
  it('fetches donation stats and recent donations', async () => {
    const responses = [
      jsonResponse({ totalAmount: '1500', totalCount: 3, uniqueDonors: 2 }),
      jsonResponse({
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
    ];
    let idx = 0;
    const fetchImpl = (async () => responses[idx++]!) as typeof fetch;

    const client = new StellarIQClient({
      baseUrl: 'https://example.test',
      fetchImpl,
    });

    const stats = await client.getDonationStats();
    assert.equal(stats.totalCount, 3);

    const recent = await client.listRecentDonations({ page: 1, limit: 10 });
    assert.equal(recent.data.length, 1);
    assert.equal(recent.data[0]?.id, 'don-1');
  });

  it('narrows StellarIQError with isStellarIQError', () => {
    const apiErr = new StellarIQError(404, 'Not Found', 'missing', false);
    assert.equal(isStellarIQError(apiErr), true);
    assert.equal(isStellarIQError(new Error('plain')), false);
    assert.equal(isStellarIQError(null), false);
  });

  it('fetches campaigns, donations, and receipts', async () => {
    const urls: string[] = [];
    const client = new StellarIQClient({
      baseUrl: 'http://api.test',
      maxRetries: 0,
      fetchImpl: (async (url: string) => {
        urls.push(url);
        return jsonResponse({ data: [], page: 1, limit: 10, total: 0 });
      }) as typeof fetch,
    });
    await client.listCampaigns({ page: 1, limit: 10 });
    await client.getCampaign(42);
    await client.listCampaignDonations(42, { limit: 5 });
    await client.getReceipt(7);
    assert.deepEqual(urls, [
      'http://api.test/v1/campaigns?page=1&limit=10',
      'http://api.test/v1/campaigns/42',
      'http://api.test/v1/campaigns/42/donations?limit=5',
      'http://api.test/v1/receipts/7',
    ]);
  });
});

const flushMicrotasks = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

describe('StellarIQClient Retry-After handling', () => {
  it('waits for the Retry-After delay before retrying a 503', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      let calls = 0;
      const client = new StellarIQClient({
        baseUrl: 'https://example.test',
        fetchImpl: (async () => {
          calls += 1;
          return calls === 1
            ? jsonResponse({ error: 'Service Unavailable', message: 'retry', statusCode: 503 }, 503, '5')
            : jsonResponse({ totalAmount: '0', totalCount: 0, uniqueDonors: 0 });
        }) as typeof fetch,
      });

      const pending = client.getDonationStats();
      await flushMicrotasks();
      assert.equal(calls, 1);

      mock.timers.tick(4_999);
      await flushMicrotasks();
      assert.equal(calls, 1);

      mock.timers.tick(1);
      await pending;
      assert.equal(calls, 2);
    } finally {
      mock.timers.reset();
    }
  });
});
