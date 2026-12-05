import { createRequire } from 'node:module';
import type { FastifyInstance } from 'fastify';
import { getDonationsReader } from '../services/donations.js';
import { sendError } from '../errors.js';

const require = createRequire(import.meta.url);
const { version }: { version: string } = require('../../package.json') as { version: string };
const startedAt = Date.now();

/**
 * Liveness and readiness probes for infra monitors.
 * `/ready` fails closed (503) when the donations contract cannot be read.
 */
export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async (_request, reply) => {
    await reply.send({
      status: 'ok',
      version,
      uptime: Math.floor((Date.now() - startedAt) / 1000),
    });
  });

  app.get('/ready', async (_request, reply) => {
    try {
      // Any successful read (even "no such campaign") proves RPC and the
      // contract are reachable.
      await getDonationsReader().getCampaign(1);
      await reply.send({ status: 'ready', version, checks: { contract: 'ok' } });
    } catch (err: unknown) {
      app.log.error(err, 'readiness probe failed');
      sendError(reply, 503, 'Service Unavailable', 'The donations contract is unreachable.');
    }
  });
}
