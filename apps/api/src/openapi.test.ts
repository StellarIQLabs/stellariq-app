import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
