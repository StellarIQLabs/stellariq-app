import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from './app.js';
import type { ApiEnv } from './env.js';
import { buildOpenApiDocument } from './openapi.js';

type Json = Record<string, unknown>;

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

/** Resolve a local JSON pointer such as '#/components/schemas/Error'. */
function resolvePointer(doc: Json, ref: string): void {
  assert.ok(ref.startsWith('#/'), `only local refs are supported: ${ref}`);
  let node: unknown = doc;
  for (const raw of ref.slice(2).split('/')) {
    const key = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    assert.ok(
      node !== null && typeof node === 'object' && key in node,
      `unresolved $ref: ${ref}`,
    );
    node = (node as Record<string, unknown>)[key];
  }
}

/** Every $ref string anywhere in the document. */
function collectRefs(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectRefs(item, out);
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (key === '$ref' && typeof child === 'string') out.push(child);
      else collectRefs(child, out);
    }
  }
  return out;
}

function operationsOf(item: Json): [string, Json][] {
  return Object.entries(item).filter(
    (entry): entry is [string, Json] =>
      HTTP_METHODS.includes(entry[0]) && entry[1] !== null && typeof entry[1] === 'object',
  );
}

describe('/openapi.json document structure', () => {
  const doc = buildOpenApiDocument();
  const paths = doc.paths as Record<string, Json>;

  it('declares an OpenAPI 3.0.x version', () => {
    assert.match(String(doc.openapi), /^3\.0\.\d+$/);
  });

  it('has info with a title and version, servers, and at least one path', () => {
    const info = doc.info as Json;
    assert.ok(typeof info.title === 'string' && info.title.length > 0);
    assert.ok(typeof info.version === 'string' && info.version.length > 0);
    assert.ok(Array.isArray(doc.servers) && doc.servers.length > 0);
    assert.ok(Object.keys(paths).length > 0);
  });

  it('gives every operation a non-empty responses object', () => {
    for (const [path, item] of Object.entries(paths)) {
      for (const [method, op] of operationsOf(item)) {
        const responses = op.responses as Json | undefined;
        assert.ok(
          responses && Object.keys(responses).length > 0,
          `${method.toUpperCase()} ${path} has no responses`,
        );
      }
    }
  });

  it('declares every {placeholder} in a path as a required path parameter', () => {
    for (const [path, item] of Object.entries(paths)) {
      const names = [...path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1] as string);
      for (const [method, op] of operationsOf(item)) {
        const params = (op.parameters ?? []) as Json[];
        for (const name of names) {
          const param = params.find((p) => p.name === name && p.in === 'path');
          assert.ok(param, `${method.toUpperCase()} ${path} is missing path parameter "${name}"`);
          assert.equal(param.required, true, `path parameter "${name}" on ${path} must be required`);
        }
      }
    }
  });

  it('resolves every $ref to a declared component', () => {
    const refs = collectRefs(doc);
    assert.ok(refs.length > 0, 'expected at least one $ref in the document');
    for (const ref of refs) resolvePointer(doc, ref);
  });

  it('only uses security schemes that are declared under components', () => {
    const schemes = ((doc.components as Json).securitySchemes ?? {}) as Record<string, unknown>;
    const requirements = [
      ...((doc.security ?? []) as Record<string, unknown>[]),
      ...Object.values(paths).flatMap((item) =>
        operationsOf(item).flatMap(([, op]) => (op.security ?? []) as Record<string, unknown>[]),
      ),
    ];
    for (const requirement of requirements) {
      for (const name of Object.keys(requirement)) {
        assert.ok(name in schemes, `security scheme "${name}" is not declared`);
      }
    }
  });
});

const ENV: ApiEnv = {
  host: '127.0.0.1',
  port: 4000,
  logLevel: 'silent',
  apiKeySalt: 'test-salt',
  adminToken: null,
  seedDevKeys: false,
  redisUrl: null,
  keyStorePath: null,
  corsOrigins: null,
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
