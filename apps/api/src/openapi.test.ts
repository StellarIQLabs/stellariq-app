import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from './app.js';
import type { ApiEnv } from './env.js';
import { buildOpenApiDocument } from './openapi.js';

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

type JsonObject = Record<string, unknown>;

/** Every `$ref` in the document must point at a component schema that exists. */
function collectRefs(node: unknown, refs: string[] = []): string[] {
  if (Array.isArray(node)) {
    for (const item of node) collectRefs(item, refs);
  } else if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as JsonObject)) {
      if (key === '$ref' && typeof value === 'string') refs.push(value);
      else collectRefs(value, refs);
    }
  }
  return refs;
}

describe('OpenAPI document', () => {
  it('is valid JSON with the expected top-level shape', () => {
    const doc = JSON.parse(JSON.stringify(buildOpenApiDocument())) as JsonObject;
    assert.match(String(doc['openapi']), /^3\.0\.\d+$/);
    assert.ok(doc['info'] && typeof doc['info'] === 'object');
    assert.ok(Object.keys(doc['paths'] as JsonObject).length > 0);
  });

  it('only references component schemas that exist', () => {
    const doc = buildOpenApiDocument();
    const schemas = (doc['components'] as { schemas: JsonObject }).schemas;
    for (const ref of collectRefs(doc)) {
      const prefix = '#/components/schemas/';
      assert.ok(ref.startsWith(prefix), `unexpected $ref ${ref}`);
      assert.ok(ref.slice(prefix.length) in schemas, `missing schema for ${ref}`);
    }
  });

  it('gives the campaign, receipt and stats schemas an example', () => {
    const schemas = (buildOpenApiDocument()['components'] as { schemas: JsonObject }).schemas;
    for (const name of ['Campaign', 'Receipt', 'DonationStats']) {
      const schema = schemas[name] as JsonObject;
      assert.ok(schema, `${name} schema exists`);
      assert.ok(
        schema['example'] && typeof schema['example'] === 'object',
        `${name} has an example`,
      );
    }
  });

  it('gives every error response an example whose statusCode matches its key', () => {
    const paths = buildOpenApiDocument()['paths'] as Record<string, Record<string, JsonObject>>;
    let checked = 0;
    for (const [path, methods] of Object.entries(paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        const responses = operation['responses'] as Record<string, JsonObject>;
        for (const [status, response] of Object.entries(responses)) {
          if (Number(status) < 400) continue;
          const content = response['content'] as Record<string, JsonObject> | undefined;
          const json = content?.['application/json'];
          assert.ok(json, `${method} ${path} ${status} has a JSON body`);
          const example = json['example'] as JsonObject;
          assert.equal(example['statusCode'], Number(status), `${method} ${path} ${status}`);
          checked += 1;
        }
      }
    }
    assert.ok(checked > 0);
  });

  it('is served by the API at /openapi.json', async () => {
    const app = await buildApp({ env: ENV });
    const res = await app.inject({ method: 'GET', url: '/openapi.json' });
    assert.equal(res.statusCode, 200);
    const doc = res.json() as JsonObject;
    assert.match(String(doc['openapi']), /^3\.0\.\d+$/);
    await app.close();
  });
});
