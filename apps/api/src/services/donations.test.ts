import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  nativeToScVal,
  scValToNative,
  type rpc,
  type Transaction,
  type xdr,
} from '@stellar/stellar-sdk';
import { SorobanDonationsReader, TESTNET_PASSPHRASE, type SharedCache } from './donations.js';

/** In-memory stand-in for Redis that can be told to fail. */
class FakeRedis implements SharedCache {
  readonly store = new Map<string, { value: string; ttlMs: number }>();
  failing = false;

  async get(key: string): Promise<string | null> {
    if (this.failing) throw new Error('redis down');
    return this.store.get(key)?.value ?? null;
  }

  async set(key: string, value: string, ttlMs: number): Promise<void> {
    if (this.failing) throw new Error('redis down');
    this.store.set(key, { value, ttlMs });
  }
}

const CONTRACT = 'CBCHKIDRFJ4KO2DGJEP75NJPYN65YVD6QOVVHC5IU7PRTHGHW75OF2KX';

function makeReader(shared: SharedCache) {
  const reader = new SorobanDonationsReader(CONTRACT, 'https://soroban-testnet.stellar.org', undefined, 10_000, shared);
  let rpcCalls = 0;
  // Stub the RPC read so no network call is made.
  (reader as unknown as { read: () => Promise<number> }).read = async () => {
    rpcCalls += 1;
    return 7;
  };
  const count = () =>
    (reader as unknown as { campaignCount: () => Promise<number> }).campaignCount();
  return { count, rpcCalls: () => rpcCalls };
}

describe('donations reader shared cache', () => {
  it('serves a hit from Redis without calling RPC', async () => {
    const redis = new FakeRedis();
    const key = `${CONTRACT}:count`;
    redis.store.set(key, { value: JSON.stringify(42), ttlMs: 10_000 });
    const { count, rpcCalls } = makeReader(redis);
    assert.equal(await count(), 42);
    assert.equal(rpcCalls(), 0);
  });

  it('on a miss calls RPC and writes the value to Redis with the TTL', async () => {
    const redis = new FakeRedis();
    const { count, rpcCalls } = makeReader(redis);
    assert.equal(await count(), 7);
    assert.equal(rpcCalls(), 1);
    assert.deepEqual(redis.store.get(`${CONTRACT}:count`), { value: '7', ttlMs: 10_000 });
  });

  it('falls back to RPC and memory when Redis fails', async () => {
    const redis = new FakeRedis();
    redis.failing = true;
    const { count, rpcCalls } = makeReader(redis);
    assert.equal(await count(), 7);
    assert.equal(await count(), 7);
    assert.equal(rpcCalls(), 1, 'second read is served from the in-memory cache');
  });
});

const CONTRACT_ID = 'CBCHKIDRFJ4KO2DGJEP75NJPYN65YVD6QOVVHC5IU7PRTHGHW75OF2KX';
const RPC_URL = 'https://rpc.example.test';
const G = 'GBM6MLCWZJ3ZFNVUKNOIL5Q2TNWDERK6QA4AHQPYLVS27D4MBRQE7BJJ';
const TOKEN = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
const FAR_FUTURE = 4_102_444_800n;

/** What the fake RPC answers for one simulated call. */
type Reply = { value: unknown } | { error: string } | null;
type Handler = (method: string, args: xdr.ScVal[]) => Reply;

/** Reads the contract method name and arguments out of a built transaction. */
function decode(tx: Transaction): { method: string; args: xdr.ScVal[] } {
  const op = tx.operations[0] as unknown as { func: xdr.HostFunction };
  const call = op.func.invokeContract();
  return { method: call.functionName().toString(), args: call.args() };
}

/**
 * Stands in for rpc.Server. It never opens a connection: each simulated
 * contract call is answered by the handler, and the calls are recorded.
 */
class FakeRpcServer {
  readonly calls: string[] = [];

  constructor(private readonly handler: Handler) {}

  async simulateTransaction(tx: Transaction): Promise<rpc.Api.SimulateTransactionResponse> {
    const { method, args } = decode(tx);
    this.calls.push(method);
    const reply = this.handler(method, args);
    if (reply === null) {
      return {} as unknown as rpc.Api.SimulateTransactionResponse;
    }
    if ('error' in reply) {
      return { error: reply.error } as unknown as rpc.Api.SimulateTransactionResponse;
    }
    return {
      result: { retval: nativeToScVal(reply.value), auth: [] },
    } as unknown as rpc.Api.SimulateTransactionResponse;
  }
}

function rawCampaign(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Campaign ${id}`,
    description: 'Boreholes',
    creator: G,
    beneficiary: G,
    token: TOKEN,
    goal: 5_000_000_000n,
    raised: 1_250_000_000n,
    deadline: FAR_FUTURE,
    created_at: 1_700_000_000n,
    donor_count: 3,
    donation_count: 4,
    open: true,
    ...overrides,
  };
}

function rawReceipt(id: number, campaignId: number, amount: bigint) {
  return {
    id: BigInt(id),
    campaign_id: campaignId,
    donor: G,
    amount,
    memo: `receipt ${id}`,
    timestamp: 1_700_000_000n,
    ledger: 10 + id,
  };
}

function reader(handler: Handler): { reader: SorobanDonationsReader; server: FakeRpcServer } {
  const server = new FakeRpcServer(handler);
  const instance = new SorobanDonationsReader(
    CONTRACT_ID,
    RPC_URL,
    TESTNET_PASSPHRASE,
    10_000,
    null,
    server as unknown as rpc.Server,
  );
  return { reader: instance, server };
}

/** A contract that holds the given campaigns and receipts. */
function contractWith(campaigns: ReturnType<typeof rawCampaign>[], receipts: ReturnType<typeof rawReceipt>[]): Handler {
  return (method, args) => {
    switch (method) {
      case 'campaign_count':
        return { value: campaigns.length };
      case 'receipt_count':
        return { value: BigInt(receipts.length) };
      case 'get_campaign': {
        const id = scNumber(args[0] as xdr.ScVal);
        const found = campaigns.find((c) => c.id === id);
        return found ? { value: found } : { error: 'HostError: Error(Contract, #1)' };
      }
      case 'get_receipt': {
        const id = scNumber(args[0] as xdr.ScVal);
        const found = receipts.find((r) => Number(r.id) === id);
        return found ? { value: found } : { error: 'HostError: Error(Contract, #2)' };
      }
      default:
        return { error: `unexpected method ${method}` };
    }
  };
}

/** Decodes an ScVal argument to a JS number. */
function scNumber(value: xdr.ScVal): number {
  return Number(scValToNative(value));
}

describe('SorobanDonationsReader', () => {
  it('reads one campaign and maps it to the API model', async () => {
    const { reader: r, server } = reader(contractWith([rawCampaign(1)], []));
    const campaign = await r.getCampaign(1);
    assert.ok(campaign);
    assert.equal(campaign.id, 1);
    assert.equal(campaign.title, 'Campaign 1');
    assert.equal(campaign.goal, '500');
    assert.equal(campaign.raised, '125');
    assert.equal(campaign.progressPct, 25);
    assert.equal(campaign.status, 'active');
    assert.deepEqual(server.calls, ['get_campaign']);
  });

  it('returns null for an unknown campaign contract error', async () => {
    const { reader: r } = reader(contractWith([], []));
    assert.equal(await r.getCampaign(9), null);
  });

  it('caches a campaign read for the TTL instead of calling RPC again', async () => {
    const { reader: r, server } = reader(contractWith([rawCampaign(1)], []));
    await r.getCampaign(1);
    await r.getCampaign(1);
    assert.equal(server.calls.length, 1);
  });

  it('lists campaigns newest first using campaign_count', async () => {
    const { reader: r, server } = reader(
      contractWith([rawCampaign(1), rawCampaign(2, { open: false })], []),
    );
    const list = await r.listCampaigns();
    assert.deepEqual(
      list.map((c) => c.id),
      [2, 1],
    );
    assert.equal(list[0]?.status, 'closed');
    assert.equal(server.calls[0], 'campaign_count');
  });

  it('returns an empty list when the contract has no campaigns', async () => {
    const { reader: r } = reader(contractWith([], []));
    assert.deepEqual(await r.listCampaigns(), []);
  });

  it('reads one receipt and maps it to the API model', async () => {
    const { reader: r } = reader(contractWith([], [rawReceipt(1, 1, 1_250_000_000n)]));
    const receipt = await r.getReceipt(1);
    assert.ok(receipt);
    assert.equal(receipt.id, 1);
    assert.equal(receipt.campaignId, 1);
    assert.equal(receipt.amount, '125');
    assert.equal(receipt.memo, 'receipt 1');
    assert.equal(receipt.timestamp, new Date(1_700_000_000_000).toISOString());
    assert.equal(receipt.ledger, 11);
  });

  it('returns null for an unknown receipt', async () => {
    const { reader: r } = reader(contractWith([], []));
    assert.equal(await r.getReceipt(7), null);
  });

  it('returns recent receipts newest first, filtered by campaign', async () => {
    const receipts = [
      rawReceipt(1, 1, 100_000_000n),
      rawReceipt(2, 2, 200_000_000n),
      rawReceipt(3, 1, 300_000_000n),
    ];
    const { reader: r } = reader(contractWith([], receipts));
    const all = await r.recentReceipts(10);
    assert.deepEqual(
      all.map((x) => x.id),
      [3, 2, 1],
    );
    const forCampaign = await r.recentReceipts(10, 1);
    assert.deepEqual(
      forCampaign.map((x) => x.id),
      [3, 1],
    );
    const limited = await r.recentReceipts(1);
    assert.deepEqual(
      limited.map((x) => x.id),
      [3],
    );
  });

  it('returns no receipts when the contract has none', async () => {
    const { reader: r } = reader(contractWith([], []));
    assert.deepEqual(await r.recentReceipts(5), []);
  });

  it('totals stats across campaigns', async () => {
    const campaigns = [
      rawCampaign(1),
      rawCampaign(2, {
        goal: 1_000_000_000n,
        raised: 750_000_000n,
        donor_count: 2,
        donation_count: 2,
        open: false,
      }),
    ];
    const { reader: r } = reader(contractWith(campaigns, []));
    assert.deepEqual(await r.stats(), {
      campaigns: 2,
      activeCampaigns: 1,
      donations: 6,
      donors: 5,
      totalRaised: '200',
    });
  });

  it('reports zero stats for an empty contract', async () => {
    const { reader: r } = reader(contractWith([], []));
    assert.deepEqual(await r.stats(), {
      campaigns: 0,
      activeCampaigns: 0,
      donations: 0,
      donors: 0,
      totalRaised: '0',
    });
  });

  it('returns null when the simulation has no result', async () => {
    const { reader: r } = reader(() => null);
    assert.equal(await r.getCampaign(1), null);
  });

  it('throws on a simulation error that is not a contract error', async () => {
    const { reader: r } = reader(() => ({ error: 'network timeout' }));
    await assert.rejects(() => r.getCampaign(1), /Soroban simulation failed for get_campaign/);
  });

  it('propagates RPC failures from the count call', async () => {
    const { reader: r } = reader(() => ({ error: 'rpc unavailable' }));
    await assert.rejects(() => r.listCampaigns(), /Soroban simulation failed for campaign_count/);
  });
});
