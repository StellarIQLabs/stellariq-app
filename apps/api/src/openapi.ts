import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { version }: { version: string } = require('../package.json') as { version: string };

function errorResponse(description: string, example: Record<string, unknown>) {
  return {
    description,
    content: {
      'application/json': { schema: { $ref: '#/components/schemas/Error' }, example },
    },
  };
}

function errorResponses() {
  return {
    '400': errorResponse('Invalid request', {
      error: 'Bad Request',
      message: 'id: Expected number, received nan',
      statusCode: 400,
    }),
    '404': errorResponse('Not found', {
      error: 'Not Found',
      message: 'Unknown campaign 99.',
      statusCode: 404,
    }),
    '429': errorResponse('Rate limited', {
      error: 'Too Many Requests',
      message: 'Rate limit exceeded for the free tier (60/min).',
      statusCode: 429,
    }),
  };
}

const EXAMPLE_ADDRESS = 'GBM6MLCWZJ3ZFNVUKNOIL5Q2TNWDERK6QA4AHQPYLVS27D4MBRQE7BJJ';
const EXAMPLE_TOKEN = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
const EXAMPLE_CONTRACT_ID = 'CBCHKIDRFJ4KO2DGJEP75NJPYN65YVD6QOVVHC5IU7PRTHGHW75OF2KX';

/** Example values shared by the schemas and responses below. */
const examples = {
  campaign: {
    id: 1,
    title: 'Clean water',
    description: 'Boreholes for rural villages',
    creator: EXAMPLE_ADDRESS,
    beneficiary: EXAMPLE_ADDRESS,
    token: EXAMPLE_TOKEN,
    goal: '500',
    raised: '125',
    progressPct: 25,
    deadline: '2099-12-31T00:00:00.000Z',
    createdAt: '2023-11-14T22:13:20.000Z',
    donorCount: 3,
    donationCount: 4,
    open: true,
    status: 'active',
  },
  receipt: {
    id: 1,
    campaignId: 1,
    donor: EXAMPLE_ADDRESS,
    amount: '125',
    memo: 'For the well fund',
    timestamp: '2023-11-14T22:13:20.000Z',
    ledger: 10,
  },
  stats: {
    campaigns: 1,
    activeCampaigns: 1,
    donations: 4,
    donors: 3,
    totalRaised: '125',
  },
} as const;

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
      '/v1/contract': {
        get: {
          tags: ['donations'],
          summary: 'Donations contract and network details',
          responses: {
            '200': {
              description: 'Contract id, network passphrase, RPC URL and accepted token ids',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      contractId: { type: 'string' },
                      networkPassphrase: { type: 'string' },
                      rpcUrl: { type: 'string' },
                      acceptedTokens: { type: 'array', items: { type: 'string' } },
                    },
                  },
                },
              },
            },
            ...errorResponses(),
          },
        },
      },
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
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: { type: 'array', items: { $ref: '#/components/schemas/Campaign' } },
                      page: { type: 'integer', example: 1 },
                      limit: { type: 'integer', example: 20 },
                      total: { type: 'integer', example: 1 },
                      contractId: { type: 'string', example: EXAMPLE_CONTRACT_ID },
                    },
                  },
                  example: {
                    data: [examples.campaign],
                    page: 1,
                    limit: 20,
                    total: 1,
                    contractId: EXAMPLE_CONTRACT_ID,
                  },
                },
              },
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
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Campaign' },
                  example: examples.campaign,
                },
              },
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
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: { type: 'array', items: { $ref: '#/components/schemas/Receipt' } },
                      total: { type: 'integer', example: 1 },
                    },
                  },
                  example: { data: [examples.receipt], total: 1 },
                },
              },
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
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: { type: 'array', items: { $ref: '#/components/schemas/Receipt' } },
                      total: { type: 'integer', example: 1 },
                    },
                  },
                  example: { data: [examples.receipt], total: 1 },
                },
              },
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
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DonationStats' },
                  example: examples.stats,
                },
              },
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
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Receipt' },
                  example: examples.receipt,
                },
              },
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
            '503': errorResponse('Stellar RPC unreachable', {
              error: 'Service Unavailable',
              message: 'Could not reach the Stellar network. Retry shortly.',
              statusCode: 503,
            }),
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
            '403': errorResponse('Issuance disabled', {
              error: 'Forbidden',
              message: 'Key issuance is disabled.',
              statusCode: 403,
            }),
          },
        },
      },
    },
    components: {
      securitySchemes: {
        apiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' },
      },
      schemas: {
        Campaign: {
          type: 'object',
          description: 'A donation campaign read from the donations contract',
          example: examples.campaign,
        },
        Receipt: {
          type: 'object',
          description: 'A donation receipt read from the donations contract',
          example: examples.receipt,
        },
        DonationStats: {
          type: 'object',
          description: 'Giving totals across all campaigns',
          example: examples.stats,
        },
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
