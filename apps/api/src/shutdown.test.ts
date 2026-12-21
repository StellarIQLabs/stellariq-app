import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import type { ApiEnv } from './env.js';
import { closeWithTimeout } from './shutdown.js';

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

describe('graceful shutdown', () => {
  it('starts the app and closes it', async () => {
    const app = await buildApp({ env: ENV });
    await app.listen({ host: '127.0.0.1', port: 0 });
    assert.equal(app.server.listening, true);
    assert.equal(await closeWithTimeout(app, 5_000), 'closed');
    assert.equal(app.server.listening, false);
  });

  it('reports a timeout when closing does not finish in time', async () => {
    const hung = { close: () => new Promise<void>(() => {}) } as unknown as FastifyInstance;
    assert.equal(await closeWithTimeout(hung, 10), 'timed_out');
  });
});
