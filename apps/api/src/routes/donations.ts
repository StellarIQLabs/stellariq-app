import { createHash } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { badRequest, notFound, sendError, zodMessage } from '../errors.js';
import {
  CAMPAIGN_SORTS,
  DEFAULT_SOROBAN_RPC_URL,
  GIFT_SUMMARY_WINDOW,
  TESTNET_PASSPHRASE,
  getDonationsReader,
  sortCampaigns,
  summarizeGifts,
} from '../services/donations.js';

const idParams = z.object({ id: z.coerce.number().int().positive() });
const MAX_PAGE_LIMIT = 100;
const DEFAULT_PAGE_LIMIT = 20;
const listQuery = z.object({
  status: z.enum(['active', 'closed', 'ended']).optional(),
  q: z.string().max(200).optional(),
  sort: z.enum(CAMPAIGN_SORTS).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});
const donorParams = z.object({
  address: z.string().regex(/^G[A-Z2-7]{55}$/, 'Expected a Stellar G address.'),
});
const recentQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

/** Weak ETag over the serialized body (#59). */
function etagOf(body: string): string {
  return `W/"${createHash('sha256').update(body).digest('base64url')}"`;
}

/** True when an If-None-Match header names this ETag, using weak comparison. */
function etagMatches(ifNoneMatch: string, etag: string): boolean {
  const target = etag.replace(/^W\//, '');
  return ifNoneMatch.split(',').some((part) => {
    const candidate = part.trim();
    return candidate === '*' || candidate.replace(/^W\//, '') === target;
  });
}

/** Sends a JSON payload with an ETag, answering 304 when the client already has it (#59). */
async function sendConditional(
  request: FastifyRequest,
  reply: FastifyReply,
  payload: unknown,
): Promise<void> {
  const body = JSON.stringify(payload);
  const etag = etagOf(body);
  reply.header('ETag', etag);
  const ifNoneMatch = request.headers['if-none-match'];
  if (typeof ifNoneMatch === 'string' && etagMatches(ifNoneMatch, etag)) {
    await reply.code(304).send();
    return;
  }
  reply.header('Content-Type', 'application/json; charset=utf-8');
  await reply.send(body);
}

/**
 * StellarIQ Give endpoints. Campaign and receipt data is read live from the
 * donations contract on Soroban, so the API never becomes a second source of
 * truth for where donations went.
 */
export async function donationRoutes(app: FastifyInstance): Promise<void> {
  const unavailable = (err: unknown, reply: Parameters<typeof sendError>[0]): void => {
    app.log.error(err, 'donations contract read failed');
    reply.header('Retry-After', '5');
    sendError(
      reply,
      503,
      'Service Unavailable',
      'Could not reach the Stellar network. Retry shortly.',
    );
  };

  app.get('/v1/contract', async (_request, reply) => {
    try {
      const reader = getDonationsReader();
      const campaigns = await reader.listCampaigns();
      // Tokens accepted by the contract are the distinct tokens its campaigns use.
      const acceptedTokens = [...new Set(campaigns.map((c) => c.token))];
      await reply.send({
        contractId: reader.contractId,
        networkPassphrase: process.env['STELLAR_NETWORK_PASSPHRASE'] || TESTNET_PASSPHRASE,
        rpcUrl: process.env['SOROBAN_RPC_URL'] || DEFAULT_SOROBAN_RPC_URL,
        acceptedTokens,
      });
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  app.get('/v1/campaigns', async (request, reply) => {
    const parsed = listQuery.safeParse(request.query);
    if (!parsed.success) {
      badRequest(reply, zodMessage(parsed.error));
      return;
    }
    try {
      const { status, q, sort, page, limit } = parsed.data;
      const reader = getDonationsReader();
      const all = await reader.listCampaigns();
      const byStatus = status ? all.filter((c) => c.status === status) : all;
      // Case-insensitive substring match on title and description. An empty q means no filter.
      const term = q?.trim().toLowerCase() ?? '';
      const matching = term
        ? byStatus.filter(
            (c) =>
              c.title.toLowerCase().includes(term) || c.description.toLowerCase().includes(term),
          )
        : byStatus;
      const sorted = sortCampaigns(matching, sort);
      const start = (page - 1) * limit;
      await reply.send({
        data: sorted.slice(start, start + limit),
        page,
        limit,
        total: matching.length,
        contractId: reader.contractId,
      });
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  app.get('/v1/campaigns/:id', async (request, reply) => {
    const parsed = idParams.safeParse(request.params);
    if (!parsed.success) {
      badRequest(reply, zodMessage(parsed.error));
      return;
    }
    try {
      const campaign = await getDonationsReader().getCampaign(parsed.data.id);
      if (!campaign) {
        notFound(reply, `Unknown campaign ${parsed.data.id}.`);
        return;
      }
      await reply.send(campaign);
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  app.get('/v1/campaigns/:id/stats', async (request, reply) => {
    const parsed = idParams.safeParse(request.params);
    if (!parsed.success) {
      badRequest(reply, zodMessage(parsed.error));
      return;
    }
    try {
      const reader = getDonationsReader();
      const campaign = await reader.getCampaign(parsed.data.id);
      if (!campaign) {
        notFound(reply, `Unknown campaign ${parsed.data.id}.`);
        return;
      }
      const receipts = await reader.recentReceipts(GIFT_SUMMARY_WINDOW, campaign.id);
      await reply.send({
        campaignId: campaign.id,
        ...summarizeGifts(receipts, GIFT_SUMMARY_WINDOW),
      });
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  app.get('/v1/campaigns/:id/donations', async (request, reply) => {
    const params = idParams.safeParse(request.params);
    const query = recentQuery.safeParse(request.query);
    if (!params.success || !query.success) {
      badRequest(reply, zodMessage((params.error ?? query.error) as z.ZodError));
      return;
    }
    try {
      const data = await getDonationsReader().recentReceipts(query.data.limit, params.data.id);
      await sendConditional(request, reply, { data, total: data.length });
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  /**
   * Receipts for one Stellar donor address, newest first. Reads are scanned from
   * the contract like the other lists, so only the most recent ~100 receipts are
   * searched until the indexer replaces the scan (stellariq-data #17).
   */
  app.get('/v1/donors/:address/donations', async (request, reply) => {
    const params = donorParams.safeParse(request.params);
    const query = recentQuery.safeParse(request.query);
    if (!params.success || !query.success) {
      badRequest(reply, zodMessage((params.error ?? query.error) as z.ZodError));
      return;
    }
    try {
      const data = await getDonationsReader().recentReceipts(
        query.data.limit,
        undefined,
        params.data.address,
      );
      await reply.send({ data, total: data.length });
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  app.get('/v1/donations', async (request, reply) => {
    const query = recentQuery.safeParse(request.query);
    if (!query.success) {
      badRequest(reply, zodMessage(query.error));
      return;
    }
    try {
      const data = await getDonationsReader().recentReceipts(query.data.limit);
      await sendConditional(request, reply, { data, total: data.length });
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  app.get('/v1/donations/stats', async (request, reply) => {
    try {
      await sendConditional(request, reply, await getDonationsReader().stats());
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });

  app.get('/v1/receipts/:id', async (request, reply) => {
    const parsed = idParams.safeParse(request.params);
    if (!parsed.success) {
      badRequest(reply, zodMessage(parsed.error));
      return;
    }
    try {
      const receipt = await getDonationsReader().getReceipt(parsed.data.id);
      if (!receipt) {
        notFound(reply, `Unknown receipt ${parsed.data.id}.`);
        return;
      }
      await sendConditional(request, reply, receipt);
    } catch (err: unknown) {
      unavailable(err, reply);
    }
  });
}
