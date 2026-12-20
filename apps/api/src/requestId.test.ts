import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from './app.js';
import type { ApiEnv } from './env.js';

const env: ApiEnv = {
  host: '127.0.0.1',
  port: 0,
  logLevel: 'silent',
  apiKeySalt: 'test-salt',
  adminToken: null,
  seedDevKeys: false,
  redisUrl: null,
  keyStorePath: null,
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('x-request-id', () => {
  it('generates an id when the caller sends none', async () => {
    const app = await buildApp({ env });
    try {
      const res = await app.inject({ method: 'GET', url: '/health' });
      assert.match(String(res.headers['x-request-id']), UUID);
    } finally {
      await app.close();
    }
  });

  it('reuses a valid incoming id', async () => {
    const app = await buildApp({ env });
    try {
      const res = await app.inject({
        method: 'GET',
        url: '/health',
        headers: { 'x-request-id': 'abc-123.test_1' },
      });
      assert.equal(res.headers['x-request-id'], 'abc-123.test_1');
    } finally {
      await app.close();
    }
  });

  it('replaces an invalid incoming id', async () => {
    const app = await buildApp({ env });
    try {
      const res = await app.inject({
        method: 'GET',
        url: '/health',
        headers: { 'x-request-id': 'has spaces and <script>' },
      });
      assert.match(String(res.headers['x-request-id']), UUID);
    } finally {
      await app.close();
    }
  });

  it('sets the header on error responses', async () => {
    const app = await buildApp({ env });
    try {
      const res = await app.inject({ method: 'GET', url: '/no-such-route' });
      assert.equal(res.statusCode, 404);
      assert.match(String(res.headers['x-request-id']), UUID);
    } finally {
      await app.close();
    }
  });
});
