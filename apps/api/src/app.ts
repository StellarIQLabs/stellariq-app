import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import type { ApiEnv } from './env.js';
import { registerRoutes } from './routes/index.js';
import { registerWsGateway } from './ws/gateway.js';
import { registerAuth } from './auth/middleware.js';
import { createRateStore, registerRateLimit } from './auth/rateLimit.js';
import { MAX_BODY_BYTES, registerSecurity } from './security.js';
import { KeyStore } from './auth/keys.js';
import { FileKeyPersistence } from './auth/fileStore.js';
import { keyRoutes } from './routes/keys.js';
import { sendError } from './errors.js';

export interface BuildAppOptions {
  env: ApiEnv;
}

/** Accepts a caller's x-request-id only when it is short and made of safe characters. */
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

/** Fastify application factory. Tests swap the donations reader through setDonationsReader. */
export async function buildApp({ env }: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: env.logLevel },
    bodyLimit: MAX_BODY_BYTES,
    // Ignore Fastify's default 'request-id' header; use the validated x-request-id instead.
    requestIdHeader: false,
    genReqId: (req) => {
      const incoming = req.headers['x-request-id'];
      return typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming)
        ? incoming
        : randomUUID();
    },
    // Off by default: X-Forwarded-For is only trusted behind a proxy you control.
    trustProxy: env.trustProxy ?? false,
  });

  // CORS_ORIGINS restricts browser origins; unset keeps the reflect-all default (#60).
  await app.register(cors, { origin: env.corsOrigins ?? true });
  await registerSecurity(app);

  // Runs for every response, including errors and 404s, and the id is in the logs via request.id.
  app.addHook('onSend', async (request, reply) => {
    void reply.header('x-request-id', request.id);
  });

  app.setErrorHandler((err, _request, reply) => {
    app.log.error(err);
    const statusCode = typeof err.statusCode === 'number' ? err.statusCode : 500;
    sendError(
      reply,
      statusCode,
      statusCode === 500 ? 'Internal Server Error' : 'Request Error',
      'Unexpected server error.',
    );
  });

  app.setNotFoundHandler((_request, reply) => {
    sendError(reply, 404, 'Not Found', 'Unknown endpoint. See /docs for the API reference.');
  });

  await registerRoutes(app);
  await registerWsGateway(app);

  const persistence = env.keyStorePath ? new FileKeyPersistence(env.keyStorePath) : undefined;
  const keys = new KeyStore(env.apiKeySalt, persistence);
  await registerAuth(app, keys);
  const rateStore = await createRateStore(app, env.redisUrl);
  await registerRateLimit(app, rateStore);
  app.addHook('onClose', async () => {
    await rateStore.close();
  });
  await keyRoutes(app, keys, env);
  if (env.seedDevKeys) {
    for (const issued of keys.seedDevKeys()) {
      app.log.warn(
        { prefix: issued.record.prefix, tier: issued.record.tier },
        'seeded dev API key',
      );
    }
  }

  return app;
}
