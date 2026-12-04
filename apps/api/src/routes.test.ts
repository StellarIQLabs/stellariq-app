import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import type { ApiEnv } from './env.js';
import { setDonationsReader, type DonationsReader } from './services/donations.js';

const BASE_ENV: ApiEnv = {
  host: '127.0.0.1',
  port: 4000,
  logLevel: 'silent',
  apiKeySalt: 'test-salt',
  adminToken: null,
  seedDevKeys: false,
  redisUrl: null,
  keyStorePath: null,
};

/** Reader with no campaigns, or one that fails like an unreachable RPC. */
function fakeReader(fail = false): DonationsReader {
  const guard = (): void => {
    if (fail) throw new Error('rpc down');
  };
  return {
    contractId: 'CFAKE',
    listCampaigns: async () => (guard(), []),
    getCampaign: async () => (guard(), null),
    getReceipt: async () => (guard(), null),
    recentReceipts: async () => (guard(), []),
    stats: async () => (
      guard(),
      { campaigns: 0, activeCampaigns: 0, donations: 0, donors: 0, totalRaised: '0' }
    ),
  };
}

async function makeApp(env: ApiEnv = BASE_ENV): Promise<FastifyInstance> {
  return buildApp({ env });
}

describe('api routes', () => {
  beforeEach(() => setDonationsReader(fakeReader()));
  afterEach(() => setDonationsReader(null));

  it('serves health and readiness probes', async () => {
    const app = await makeApp();
    const health = await app.inject({ method: 'GET', url: '/health' });
    assert.equal(health.statusCode, 200);
    const ready = await app.inject({ method: 'GET', url: '/ready' });
    assert.equal(ready.statusCode, 200);
    assert.deepEqual((ready.json() as { checks: unknown }).checks, { contract: 'ok' });
    await app.close();
  });

  it('reports not ready when the contract cannot be read', async () => {
    setDonationsReader(fakeReader(true));
    const app = await makeApp();
    const ready = await app.inject({ method: 'GET', url: '/ready' });
    assert.equal(ready.statusCode, 503);
    await app.close();
  });

  it('documents only the donation API', async () => {
    const app = await makeApp();
    const doc = await app.inject({ method: 'GET', url: '/openapi.json' });
    assert.equal(doc.statusCode, 200);
    const paths = Object.keys((doc.json() as { paths: Record<string, unknown> }).paths).sort();
    assert.deepEqual(paths, [
      '/health',
      '/ready',
      '/v1/campaigns',
      '/v1/campaigns/{id}',
      '/v1/campaigns/{id}/donations',
      '/v1/donations',
      '/v1/donations/stats',
      '/v1/keys',
      '/v1/receipts/{id}',
    ]);
    assert.equal((await app.inject({ method: 'GET', url: '/docs' })).statusCode, 200);
    await app.close();
  });

  it('no longer serves the removed market endpoints', async () => {
    const app = await makeApp();
    for (const url of ['/v1/assets', '/v1/markets', '/v1/quote?from=XLM&to=USDC&amount=1']) {
      assert.equal((await app.inject({ method: 'GET', url })).statusCode, 404, url);
    }
    await app.close();
  });

  it('rejects invalid api keys and guards issuance', async () => {
    const app = await makeApp();
    const bogus = await app.inject({
      method: 'GET',
      url: '/v1/campaigns',
      headers: { 'x-api-key': 'siq_bogus' },
    });
    assert.equal(bogus.statusCode, 401);

    const issue = await app.inject({
      method: 'POST',
      url: '/v1/keys',
      payload: { name: 'bot', tier: 'pro' },
    });
    assert.equal(issue.statusCode, 403);
    await app.close();

    const admin = await makeApp({ ...BASE_ENV, adminToken: 'secret' });
    const issued = await admin.inject({
      method: 'POST',
      url: '/v1/keys',
      headers: { 'x-admin-token': 'secret' },
      payload: { name: 'bot', tier: 'pro' },
    });
    assert.equal(issued.statusCode, 201);
    const key = (issued.json() as { key: string }).key;
    const authed = await admin.inject({
      method: 'GET',
      url: '/v1/campaigns',
      headers: { 'x-api-key': key },
    });
    assert.equal(authed.statusCode, 200);
    assert.equal(authed.headers['x-ratelimit-limit'], '6000');
    await admin.close();
  });

  it('rate-limits anonymous callers with 429 and Retry-After', async () => {
    const app = await makeApp();
    let last = 0;
    let retryAfter: string | undefined;
    for (let i = 0; i < 62; i++) {
      const res = await app.inject({ method: 'GET', url: '/v1/campaigns' });
      last = res.statusCode;
      if (res.statusCode === 429) {
        retryAfter = res.headers['retry-after'] as string | undefined;
        const body = res.json() as { error: string };
        assert.equal(body.error, 'Too Many Requests');
      }
    }
    assert.equal(last, 429);
    assert.ok(retryAfter);
    await app.close();
  });
});
