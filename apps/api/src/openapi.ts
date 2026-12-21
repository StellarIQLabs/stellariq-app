import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { version }: { version: string } = require('../package.json') as { version: string };

function errorResponses() {
  return {
    '400': {
      description: 'Invalid request',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    '404': {
      description: 'Not found',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    '429': {
      description: 'Rate limited',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
  };
}

/**
 * OpenAPI 3.0 document for every endpoint with example payloads.
 * Served as JSON at /openapi.json and rendered at /docs.
 */
export function buildOpenApiDocument(): Record<string, unknown> {
  return {
    openapi: '3.0.3',
    info: {
      title: 'StellarIQ Give API',
      version,
      description:
        'Transparent charity donations on Stellar: campaigns and receipts read live from the donations contract.',
    },
    servers: [
      { url: '/', description: 'This server' },
      { url: 'http://localhost:4000', description: 'Local development' },
    ],
    tags: [
      { name: 'system', description: 'Probes' },
      { name: 'donations', description: 'StellarIQ Give campaigns and receipts' },
      { name: 'keys' },
    ],
    paths: {
      '/v1/campaigns': {
        get: {
          tags: ['donations'],
          summary: 'List donation campaigns',
          parameters: [
            {
              name: 'status',
              in: 'query',
              schema: { type: 'string', enum: ['active', 'ended', 'closed'] },
            },
            {
              name: 'sort',
              in: 'query',
              description:
                'newest (default, highest id first), raised (largest first), progress (highest percentage first) or deadline (soonest first)',
              schema: {
                type: 'string',
                enum: ['newest', 'raised', 'progress', 'deadline'],
                default: 'newest',
              },
            },
            {
              name: 'page',
              in: 'query',
              schema: { type: 'integer', minimum: 1, default: 1 },
            },
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            },
          ],
          responses: {
            '200': {
              description:
                'One page of campaigns read from the donations contract: { data, page, limit, total, contractId }. total counts campaigns matching status before paging.',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            ...errorResponses(),
          },
        },
      },
      '/v1/campaigns/{id}': {
        get: {
          tags: ['donations'],
          summary: 'Get one campaign',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer', minimum: 1 },
              example: 1,
            },
          ],
          responses: {
            '200': {
              description: 'Campaign',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            ...errorResponses(),
          },
        },
      },
      '/v1/campaigns/{id}/stats': {
        get: {
          tags: ['donations'],
          summary: 'Gift summary for one campaign',
          description:
            'Donation count, total, average and largest gift, computed from the most recent receipts only (scope: latest_receipts).',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer', minimum: 1 },
              example: 1,
            },
          ],
          responses: {
            '200': {
              description: 'Gift summary covering the latest receipts',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            ...errorResponses(),
          },
        },
      },
      '/v1/campaigns/{id}/donations': {
        get: {
          tags: ['donations'],
          summary: 'Latest donations to a campaign',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer', minimum: 1 },
              example: 1,
            },
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
            },
          ],
          responses: {
            '200': {
              description: 'Donation receipts, newest first',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            ...errorResponses(),
          },
        },
      },
      '/v1/donations': {
        get: {
          tags: ['donations'],
          summary: 'Latest donations across all campaigns',
          parameters: [
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
            },
          ],
          responses: {
            '200': {
              description: 'Donation receipts, newest first',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            ...errorResponses(),
          },
        },
      },
      '/v1/donations/stats': {
        get: {
          tags: ['donations'],
          summary: 'Giving totals',
          parameters: [],
          responses: {
            '200': {
              description: 'Total raised, donations, donors and active campaigns',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            ...errorResponses(),
          },
        },
      },
      '/v1/receipts/{id}': {
        get: {
          tags: ['donations'],
          summary: 'Get a donation receipt',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer', minimum: 1 },
              example: 1,
            },
          ],
          responses: {
            '200': {
              description: 'Receipt',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            ...errorResponses(),
          },
        },
      },
      '/health': {
        get: {
          tags: ['system'],
          summary: 'Liveness probe',
          responses: {
            '200': {
              description: 'Alive',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', example: 'ok' },
                      version: { type: 'string', example: version },
                      uptime: { type: 'integer', example: 123 },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/ready': {
        get: {
          tags: ['system'],
          summary: 'Readiness probe (checks the donations contract is reachable)',
          responses: {
            '200': {
              description: 'Ready',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', example: 'ready' },
                      checks: {
                        type: 'object',
                        properties: {
                          contract: { type: 'string', example: 'ok' },
                        },
                      },
                    },
                  },
                },
              },
            },
            '503': {
              description: 'Stellar RPC unreachable',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
            },
          },
        },
      },
      '/v1/keys': {
        post: {
          tags: ['keys'],
          summary: 'Issue an API key (admin token required)',
          parameters: [
            { name: 'x-admin-token', in: 'header', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'tier'],
                  properties: {
                    name: { type: 'string', example: 'charity-dashboard' },
                    tier: { type: 'string', enum: ['free', 'developer', 'pro', 'enterprise'] },
                  },
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'Issued key (raw key shown once)',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      key: { type: 'string', example: 'siq_…' },
                      id: { type: 'string' },
                      prefix: { type: 'string' },
                      name: { type: 'string' },
                      tier: { type: 'string' },
                      createdAt: { type: 'string' },
                    },
                  },
                },
              },
            },
            '403': {
              description: 'Issuance disabled',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        apiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' },
      },
      schemas: {
        Error: {
          type: 'object',
          required: ['error', 'message', 'statusCode'],
          properties: {
            error: { type: 'string', example: 'Not Found' },
            message: { type: 'string', example: 'Unknown campaign 99.' },
            statusCode: { type: 'integer', example: 404 },
          },
        },
      },
    },
    security: [{ apiKey: [] }],
  };
}
