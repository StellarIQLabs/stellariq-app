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
    const res = await app.inject({ method: 'GET', url: '/v1/campaigns' });
    assert.equal(res.statusCode, 503);
    assert.equal(res.headers['retry-after'], '5');
    await app.close();
  });

  it('filters campaigns by a case-insensitive search query', async () => {
    setDonationsReader(new FakeReader());
    const app = await buildApp({ env: ENV });
    const hit = await app.inject({ method: 'GET', url: '/v1/campaigns?q=WATER' });
    assert.equal((hit.json() as { total: number }).total, 1);
    const description = await app.inject({ method: 'GET', url: '/v1/campaigns?q=borehole' });
    assert.equal((description.json() as { total: number }).total, 1);
    const miss = await app.inject({ method: 'GET', url: '/v1/campaigns?q=zzz' });
    assert.equal((miss.json() as { total: number }).total, 0);
    const empty = await app.inject({ method: 'GET', url: '/v1/campaigns?q=' });
    assert.equal(empty.statusCode, 200);
    assert.equal((empty.json() as { total: number }).total, 1);
    const tooLong = await app.inject({ method: 'GET', url: `/v1/campaigns?q=${'a'.repeat(201)}` });
    assert.equal(tooLong.statusCode, 400);
    await app.close();
  });

  it('serves receipts for a donor address and validates the address', async () => {
    setDonationsReader(new FakeReader());
    const app = await buildApp({ env: ENV });
    const ok = await app.inject({ method: 'GET', url: `/v1/donors/${G}/donations?limit=5` });
    assert.equal(ok.statusCode, 200);
    assert.equal((ok.json() as { total: number }).total, 1);
    assert.equal((await app.inject({ method: 'GET', url: '/v1/donors/not-an-address/donations' })).statusCode, 400);
    assert.equal((await app.inject({ method: 'GET', url: `/v1/donors/${G}/donations?limit=51` })).statusCode, 400);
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

  // Ids 25..1, newest first, as the contract lists them. Campaign 25 is closed.
  const campaigns: Campaign[] = Array.from({ length: 25 }, (_, i) =>
    mapCampaign(rawCampaign(25 - i, { open: 25 - i !== 25 }), 0),
  );

  it('defaults to page 1 with 20 items', async () => {
    const res = await getList(new ListReader(campaigns), '/v1/campaigns');
    assert.equal(res.statusCode, 200);
    const body = res.json() as { data: Campaign[]; page: number; limit: number; total: number };
    assert.equal(body.data.length, 20);
    assert.equal(body.data[0]?.id, 25);
    assert.equal(body.page, 1);
    assert.equal(body.limit, 20);
    assert.equal(body.total, 25);
  });

  it('returns the requested page, including a short last page', async () => {
    const res = await getList(new ListReader(campaigns), '/v1/campaigns?page=2&limit=20');
    const body = res.json() as { data: Campaign[]; page: number; total: number };
    assert.equal(body.data.length, 5);
    assert.equal(body.data[0]?.id, 5);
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

describe('campaign sorting', () => {
  afterEach(() => setDonationsReader(null));

  const sortable: Campaign[] = [
    mapCampaign(rawCampaign(1, { raised: 1_000_000_000n, deadline: 4_000_000_000n }), 0),
    mapCampaign(rawCampaign(2, { raised: 3_000_000_000n, deadline: 4_300_000_000n }), 0),
    mapCampaign(rawCampaign(3, { raised: 2_000_000_000n, deadline: 4_100_000_000n }), 0),
    mapCampaign(
      rawCampaign(4, { raised: 3_000_000_000n, goal: 6_000_000_000n, deadline: 4_200_000_000n }),
      0,
    ),
  ];

  const idsFor = async (query: string): Promise<number[]> => {
    const res = await getList(new ListReader(sortable), `/v1/campaigns${query}`);
    assert.equal(res.statusCode, 200, query);
    return (res.json() as { data: Campaign[] }).data.map((c) => c.id);
  };

  it('defaults to newest first', async () => {
    assert.deepEqual(await idsFor(''), [4, 3, 2, 1]);
    assert.deepEqual(await idsFor('?sort=newest'), [4, 3, 2, 1]);
  });

  it('sorts by raised, largest first, with ties going to newest', async () => {
    assert.deepEqual(await idsFor('?sort=raised'), [4, 2, 3, 1]);
  });

  it('sorts by progress, highest percentage first', async () => {
    // Progress: 2 is 60%, 4 is 50%, 3 is 40%, 1 is 20%.
    assert.deepEqual(await idsFor('?sort=progress'), [2, 4, 3, 1]);
  });

  it('sorts by deadline, soonest first', async () => {
    assert.deepEqual(await idsFor('?sort=deadline'), [1, 3, 4, 2]);
  });

  it('applies sort before paging', async () => {
    assert.deepEqual(await idsFor('?sort=deadline&limit=2&page=2'), [4, 2]);
  });

  it('rejects an unknown sort with 400', async () => {
    const res = await getList(new ListReader(sortable), '/v1/campaigns?sort=oldest');
    assert.equal(res.statusCode, 400);
  });
});

class GiftReader extends ListReader {
  constructor(private readonly receipts: Receipt[]) {
    super([campaign]);
  }
  override async recentReceipts(limit: number, campaignId?: number): Promise<Receipt[]> {
    return this.receipts
      .filter((r) => campaignId === undefined || r.campaignId === campaignId)
      .slice(0, limit);
  }
}

const gift = (amount: string, campaignId = 1): Receipt => ({ ...receipt, amount, campaignId });

async function getStats(reader: DonationsReader, id: string) {
  setDonationsReader(reader);
  const app = await buildApp({ env: ENV });
  const res = await app.inject({ method: 'GET', url: `/v1/campaigns/${id}/stats` });
  await app.close();
  return res;
}

describe('campaign gift stats', () => {
  afterEach(() => setDonationsReader(null));

  it('returns empty figures when a campaign has no receipts', async () => {
    const res = await getStats(new GiftReader([]), '1');
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), {
      campaignId: 1,
      scope: 'latest_receipts',
      receiptWindow: 100,
      donationCount: 0,
      total: '0',
      average: null,
      largest: null,
    });
  });

  it('summarises a single donation', async () => {
    const res = await getStats(new GiftReader([receipt]), '1');
    const body = res.json() as Record<string, unknown>;
    assert.equal(body['donationCount'], 1);
    assert.equal(body['total'], '125');
    assert.equal(body['average'], '125');
    assert.equal(body['largest'], '125');
    assert.equal(body['scope'], 'latest_receipts');
  });

  it('summarises several donations for one campaign only', async () => {
    const reader = new GiftReader([gift('1'), gift('100', 2), gift('2.5'), gift('0.5')]);
    const body = (await getStats(reader, '1')).json() as Record<string, unknown>;
    assert.equal(body['donationCount'], 3);
    assert.equal(body['total'], '4');
    assert.equal(body['average'], '1.3333333');
    assert.equal(body['largest'], '2.5');
  });

  it('404s for an unknown campaign and 400s for a bad id', async () => {
    assert.equal((await getStats(new GiftReader([]), '9')).statusCode, 404);
    assert.equal((await getStats(new GiftReader([]), 'abc')).statusCode, 400);
  });
});
