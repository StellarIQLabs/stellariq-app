import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../app.js';
import type { ApiEnv } from '../env.js';
import { MemoryRateStore, RATE_WINDOW_S, TIER_LIMITS } from './rateLimit.js';

const FREE_TIER_LIMIT = TIER_LIMITS.free;

function testEnv(): ApiEnv {
  return {
    host: '127.0.0.1',
    port: 4000,
    logLevel: 'silent',
    apiKeySalt: 'test-salt',
    adminToken: null,
    seedDevKeys: false,
    redisUrl: null,
    keyStorePath: null,
    trustProxy: false,
  };
}

/** Sends one anonymous request from the given socket address and returns its status. */
async function hitFrom(
  app: Awaited<ReturnType<typeof buildApp>>,
  remoteAddress: string,
  headers: Record<string, string> = {},
): Promise<number> {
  const res = await app.inject({ method: 'GET', url: '/openapi.json', remoteAddress, headers });
  return res.statusCode;
}

describe('rate limiting', () => {
  it('defines ascending budgets per tier', () => {
    assert.ok(TIER_LIMITS.free < TIER_LIMITS.developer);
    assert.ok(TIER_LIMITS.developer < TIER_LIMITS.pro);
    assert.ok(TIER_LIMITS.pro < TIER_LIMITS.enterprise);
    assert.equal(TIER_LIMITS.free, 60);
  });

  it('counts hits per bucket with a 60s ttl', async () => {
    const store = new MemoryRateStore();
    const first = await store.hit('ip:1:1');
    assert.deepEqual(first, { count: 1, ttl: RATE_WINDOW_S });
    const second = await store.hit('ip:1:1');
    assert.equal(second.count, 2);
    assert.ok(second.ttl <= RATE_WINDOW_S && second.ttl > 0);
    const other = await store.hit('ip:2:1');
    assert.equal(other.count, 1);
    await store.close();
  });

  it('gives two anonymous remote addresses independent budgets', async () => {
    const app = await buildApp({ env: testEnv() });
    try {
      for (let i = 0; i < FREE_TIER_LIMIT; i += 1) {
        assert.equal(await hitFrom(app, '198.51.100.1'), 200);
      }
      assert.equal(await hitFrom(app, '198.51.100.1'), 429, 'first address is over budget');
      assert.equal(await hitFrom(app, '198.51.100.2'), 200, 'second address has its own budget');
    } finally {
      await app.close();
    }
  });

  it('ignores x-forwarded-for when TRUST_PROXY is off', async () => {
    const app = await buildApp({ env: testEnv() });
    try {
      // Every request claims a new client in x-forwarded-for, but the socket
      // address is the same, so they all draw from one anonymous budget.
      for (let i = 0; i < FREE_TIER_LIMIT; i += 1) {
        const status = await hitFrom(app, '198.51.100.3', {
          'x-forwarded-for': `203.0.113.${i + 1}`,
        });
        assert.equal(status, 200);
      }
      assert.equal(
        await hitFrom(app, '198.51.100.3', { 'x-forwarded-for': '203.0.113.250' }),
        429,
        'a spoofed forwarded address does not get a fresh budget',
      );
    } finally {
      await app.close();
    }
  });
});
