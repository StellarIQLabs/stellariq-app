import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import type { ApiEnv } from './env.js';

const FREE_TIER_LIMIT = 60;

function env(trustProxy: boolean): ApiEnv {
  return {
    host: '127.0.0.1',
    port: 4000,
    logLevel: 'silent',
    apiKeySalt: 'test-salt',
    adminToken: null,
    seedDevKeys: false,
    redisUrl: null,
    keyStorePath: null,
    trustProxy,
  };
}

/** Sends `count` anonymous requests that claim the given client address. */
async function burst(app: FastifyInstance, forwardedFor: string, count: number): Promise<number[]> {
  const statuses: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const res = await app.inject({
      method: 'GET',
      url: '/openapi.json',
      headers: { 'x-forwarded-for': forwardedFor },
    });
    statuses.push(res.statusCode);
  }
  return statuses;
}

describe('TRUST_PROXY and the anonymous rate limit', () => {
  it('gives each forwarded client its own budget when trustProxy is on', async () => {
    const app = await buildApp({ env: env(true) });
    const first = await burst(app, '203.0.113.10', FREE_TIER_LIMIT + 1);
    assert.equal(first[first.length - 1], 429, 'first client exhausts its budget');

    const second = await burst(app, '203.0.113.20', 1);
    assert.equal(second[0], 200, 'second client still has its own budget');
    await app.close();
  });

  it('shares one budget between forwarded clients when trustProxy is off', async () => {
    const app = await buildApp({ env: env(false) });
    const first = await burst(app, '203.0.113.10', FREE_TIER_LIMIT);
    assert.ok(first.every((status) => status === 200), 'first client is within budget');

    const second = await burst(app, '203.0.113.20', 1);
    assert.equal(second[0], 429, 'second client shares the exhausted budget');
    await app.close();
  });
});
