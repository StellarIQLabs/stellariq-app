import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SorobanDonationsReader, type SharedCache } from './donations.js';

/** In-memory stand-in for Redis that can be told to fail. */
class FakeRedis implements SharedCache {
  readonly store = new Map<string, { value: string; ttlMs: number }>();
  failing = false;

  async get(key: string): Promise<string | null> {
    if (this.failing) throw new Error('redis down');
    return this.store.get(key)?.value ?? null;
  }

  async set(key: string, value: string, ttlMs: number): Promise<void> {
    if (this.failing) throw new Error('redis down');
    this.store.set(key, { value, ttlMs });
  }
}

const CONTRACT = 'CBCHKIDRFJ4KO2DGJEP75NJPYN65YVD6QOVVHC5IU7PRTHGHW75OF2KX';

function makeReader(shared: SharedCache) {
  const reader = new SorobanDonationsReader(CONTRACT, 'https://soroban-testnet.stellar.org', undefined, 10_000, shared);
  let rpcCalls = 0;
  // Stub the RPC read so no network call is made.
  (reader as unknown as { read: () => Promise<number> }).read = async () => {
    rpcCalls += 1;
    return 7;
  };
  const count = () =>
    (reader as unknown as { campaignCount: () => Promise<number> }).campaignCount();
  return { count, rpcCalls: () => rpcCalls };
}

describe('donations reader shared cache', () => {
  it('serves a hit from Redis without calling RPC', async () => {
    const redis = new FakeRedis();
    const key = `${CONTRACT}:count`;
    redis.store.set(key, { value: JSON.stringify(42), ttlMs: 10_000 });
    const { count, rpcCalls } = makeReader(redis);
    assert.equal(await count(), 42);
    assert.equal(rpcCalls(), 0);
  });

  it('on a miss calls RPC and writes the value to Redis with the TTL', async () => {
    const redis = new FakeRedis();
    const { count, rpcCalls } = makeReader(redis);
    assert.equal(await count(), 7);
    assert.equal(rpcCalls(), 1);
    assert.deepEqual(redis.store.get(`${CONTRACT}:count`), { value: '7', ttlMs: 10_000 });
  });

  it('falls back to RPC and memory when Redis fails', async () => {
    const redis = new FakeRedis();
    redis.failing = true;
    const { count, rpcCalls } = makeReader(redis);
    assert.equal(await count(), 7);
    assert.equal(await count(), 7);
    assert.equal(rpcCalls(), 1, 'second read is served from the in-memory cache');
  });
});
