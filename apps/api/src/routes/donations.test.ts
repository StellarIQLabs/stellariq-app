import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../app.js';
import type { ApiEnv } from '../env.js';
import {
  decimalToStroops,
  mapCampaign,
  setDonationsReader,
  stroopsToDecimal,
  type Campaign,
  type DonationsReader,
  type Receipt,
} from '../services/donations.js';

const ENV: ApiEnv = {
  host: '127.0.0.1',
  port: 4000,
  logLevel: 'silent',
  apiKeySalt: 'test-salt',
  adminToken: null,
  seedDevKeys: false,
  redisUrl: null,
  keyStorePath: null,
};

const G = 'GBM6MLCWZJ3ZFNVUKNOIL5Q2TNWDERK6QA4AHQPYLVS27D4MBRQE7BJJ';

const campaign = mapCampaign(
  {
    id: 1,
    title: 'Clean water',
    description: 'Boreholes',
    creator: G,
    beneficiary: G,
    token: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
    goal: 5_000_000_000n,
    raised: 1_250_000_000n,
    deadline: 4_102_444_800n,
    created_at: 1_700_000_000n,
    donor_count: 3,
    donation_count: 4,
    open: true,
  },
  0,
);

const receipt: Receipt = {
  id: 1,
  campaignId: 1,
  donor: G,
  amount: '125',
  memo: 'hi',
  timestamp: new Date(0).toISOString(),
  ledger: 10,
};

class FakeReader implements DonationsReader {
  readonly contractId = 'CFAKE';
  constructor(private readonly fail = false) {}
  private guard(): void {
    if (this.fail) throw new Error('rpc down');
  }
  async listCampaigns(): Promise<Campaign[]> {
    this.guard();
    return [campaign];
  }
  async getCampaign(id: number): Promise<Campaign | null> {
    this.guard();
    return id === 1 ? campaign : null;
  }
  async getReceipt(id: number): Promise<Receipt | null> {
    this.guard();
    return id === 1 ? receipt : null;
  }
  async recentReceipts(): Promise<Receipt[]> {
    this.guard();
    return [receipt];
  }
  async stats() {
    this.guard();
    return { campaigns: 1, activeCampaigns: 1, donations: 4, donors: 3, totalRaised: '125' };
  }
}

describe('donation routes', () => {
  afterEach(() => setDonationsReader(null));

  it('maps contract amounts and progress', () => {
    assert.equal(campaign.goal, '500');
    assert.equal(campaign.raised, '125');
    assert.equal(campaign.progressPct, 25);
    assert.equal(campaign.status, 'active');
    assert.equal(stroopsToDecimal(15_000_001n), '1.5000001');
    assert.equal(decimalToStroops('1.5'), 15_000_000n);
  });

  it('lists, fetches and 404s campaigns', async () => {
    setDonationsReader(new FakeReader());
    const app = await buildApp({ env: ENV });
    const list = await app.inject({ method: 'GET', url: '/v1/campaigns' });
    assert.equal(list.statusCode, 200);
    assert.equal((list.json() as { total: number }).total, 1);
    assert.equal((await app.inject({ method: 'GET', url: '/v1/campaigns/1' })).statusCode, 200);
    assert.equal((await app.inject({ method: 'GET', url: '/v1/campaigns/9' })).statusCode, 404);
    assert.equal((await app.inject({ method: 'GET', url: '/v1/campaigns/abc' })).statusCode, 400);
    await app.close();
  });

  it('serves receipts, recent donations and stats', async () => {
    setDonationsReader(new FakeReader());
    const app = await buildApp({ env: ENV });
    assert.equal((await app.inject({ method: 'GET', url: '/v1/receipts/1' })).statusCode, 200);
    assert.equal((await app.inject({ method: 'GET', url: '/v1/receipts/2' })).statusCode, 404);
    const recent = await app.inject({ method: 'GET', url: '/v1/campaigns/1/donations?limit=5' });
    assert.equal(recent.statusCode, 200);
    const stats = await app.inject({ method: 'GET', url: '/v1/donations/stats' });
    assert.equal((stats.json() as { donors: number }).donors, 3);
    await app.close();
  });

  it('returns 503 when the network is unreachable', async () => {
    setDonationsReader(new FakeReader(true));
    const app = await buildApp({ env: ENV });
    assert.equal((await app.inject({ method: 'GET', url: '/v1/campaigns' })).statusCode, 503);
    await app.close();
  });
});

type RawCampaign = Parameters<typeof mapCampaign>[0];

function rawCampaign(id: number, overrides: Partial<RawCampaign> = {}): RawCampaign {
  return {
    id,
    title: `Campaign ${id}`,
    description: '',
    creator: G,
    beneficiary: G,
    token: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
    goal: 5_000_000_000n,
    raised: 0n,
    deadline: 4_102_444_800n,
    created_at: 1_700_000_000n,
    donor_count: 0,
    donation_count: 0,
    open: true,
    ...overrides,
  };
}

class ListReader implements DonationsReader {
  readonly contractId = 'CFAKE';
  constructor(private readonly campaigns: Campaign[]) {}
  async listCampaigns(): Promise<Campaign[]> {
    return this.campaigns;
  }
  async getCampaign(id: number): Promise<Campaign | null> {
    return this.campaigns.find((c) => c.id === id) ?? null;
  }
  async getReceipt(): Promise<Receipt | null> {
    return null;
  }
  async recentReceipts(): Promise<Receipt[]> {
    return [];
  }
  async stats() {
    return {
      campaigns: this.campaigns.length,
      activeCampaigns: 0,
      donations: 0,
      donors: 0,
      totalRaised: '0',
    };
  }
}

async function getList(reader: DonationsReader, url: string) {
  setDonationsReader(reader);
  const app = await buildApp({ env: ENV });
  const res = await app.inject({ method: 'GET', url });
  await app.close();
  return res;
}

describe('campaign pagination', () => {
  afterEach(() => setDonationsReader(null));

  // Ids 1..25 in the order the reader returns them. Campaign 25 is closed.
  const campaigns: Campaign[] = Array.from({ length: 25 }, (_, i) =>
    mapCampaign(rawCampaign(i + 1, { open: i + 1 !== 25 }), 0),
  );

  it('defaults to page 1 with 20 items', async () => {
    const res = await getList(new ListReader(campaigns), '/v1/campaigns');
    assert.equal(res.statusCode, 200);
    const body = res.json() as { data: Campaign[]; page: number; limit: number; total: number };
    assert.equal(body.data.length, 20);
    assert.equal(body.data[0]?.id, 1);
    assert.equal(body.page, 1);
    assert.equal(body.limit, 20);
    assert.equal(body.total, 25);
  });

  it('returns the requested page, including a short last page', async () => {
    const res = await getList(new ListReader(campaigns), '/v1/campaigns?page=2&limit=20');
    const body = res.json() as { data: Campaign[]; page: number; total: number };
    assert.equal(body.data.length, 5);
    assert.equal(body.data[0]?.id, 21);
    assert.equal(body.page, 2);
    assert.equal(body.total, 25);
  });

  it('returns an empty page past the end', async () => {
    const res = await getList(new ListReader(campaigns), '/v1/campaigns?page=9&limit=10');
    const body = res.json() as { data: Campaign[]; total: number };
    assert.deepEqual(body.data, []);
    assert.equal(body.total, 25);
  });

  it('accepts a limit of 100', async () => {
    const res = await getList(new ListReader(campaigns), '/v1/campaigns?limit=100');
    const body = res.json() as { data: Campaign[]; limit: number };
    assert.equal(res.statusCode, 200);
    assert.equal(body.data.length, 25);
    assert.equal(body.limit, 100);
  });

  it('counts total after the status filter and before paging', async () => {
    const res = await getList(new ListReader(campaigns), '/v1/campaigns?status=closed&limit=1');
    const body = res.json() as { data: Campaign[]; total: number };
    assert.equal(body.total, 1);
    assert.equal(body.data[0]?.id, 25);
  });

  it('rejects invalid page and limit values with 400', async () => {
    for (const query of [
      'page=0',
      'page=-1',
      'page=abc',
      'page=1.5',
      'limit=0',
      'limit=101',
      'limit=abc',
      'limit=',
    ]) {
      const res = await getList(new ListReader(campaigns), `/v1/campaigns?${query}`);
      assert.equal(res.statusCode, 400, query);
    }
  });
});
