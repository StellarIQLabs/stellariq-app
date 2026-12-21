import {
  Address,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
} from '@stellar/stellar-sdk';
import { getWebEnv } from './env';
import {
  MAX_MEMO_BYTES,
  buildDonateArgs,
  memoBytes,
  toStroops,
  type DonateInput,
} from '@stellariq/sdk';

export { MAX_MEMO_BYTES, buildDonateArgs, memoBytes, toStroops, type DonateInput };

export interface Campaign {
  id: number;
  title: string;
  description: string;
  creator: string;
  beneficiary: string;
  token: string;
  goal: string;
  raised: string;
  progressPct: number;
  deadline: string;
  createdAt: string;
  donorCount: number;
  donationCount: number;
  open: boolean;
  status: 'active' | 'closed' | 'ended';
}

export interface Receipt {
  id: number;
  campaignId: number;
  donor: string;
  amount: string;
  memo: string;
  timestamp: string;
  ledger: number;
  /** Transaction hash, when the API knows it. */
  txHash?: string | null;
}

export interface DonationStats {
  campaigns: number;
  activeCampaigns: number;
  donations: number;
  donors: number;
  totalRaised: string;
}

/** How long a successful GET response is reused before the API is asked again. */
export const CACHE_TTL_MS = 15_000;

interface CacheEntry {
  expiresAt: number;
  request: Promise<unknown>;
}

const responseCache = new Map<string, CacheEntry>();

/** Drops every cached read so the next call goes to the API. Called after a donation. */
export function invalidateDonationCache(): void {
  responseCache.clear();
}

/** Rejects with AbortError when the caller's signal fires; the shared request keeps running. */
function untilAborted<T>(request: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return request;
  if (signal.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    request.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

async function fetchJson<T>(path: string): Promise<T> {
  const base = getWebEnv().apiBaseUrl.replace(/\/$/, '');
  const res = await fetch(`${base}${path}`, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? 'Not found.'
        : `The StellarIQ API returned ${res.status}. Retry shortly.`,
    );
  }
  return (await res.json()) as T;
}

/**
 * Reads through a 15 second in-memory cache. Concurrent callers share one
 * request, and failed requests are not cached.
 */
function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const now = Date.now();
  const hit = responseCache.get(path);
  if (hit && hit.expiresAt > now) {
    return untilAborted(hit.request as Promise<T>, signal);
  }
  const request = fetchJson<T>(path);
  responseCache.set(path, { expiresAt: now + CACHE_TTL_MS, request });
  request.catch(() => {
    if (responseCache.get(path)?.request === request) responseCache.delete(path);
  });
  return untilAborted(request, signal);
}

export const fetchCampaigns = (signal?: AbortSignal) =>
  get<{ data: Campaign[] }>('/v1/campaigns', signal).then((r) => r.data);
export const fetchCampaign = (id: number, signal?: AbortSignal) =>
  get<Campaign>(`/v1/campaigns/${id}`, signal);
export const fetchCampaignDonations = (id: number, limit = 10, signal?: AbortSignal) =>
  get<{ data: Receipt[] }>(`/v1/campaigns/${id}/donations?limit=${limit}`, signal).then(
    (r) => r.data,
  );
export const fetchRecentDonations = (limit = 8, signal?: AbortSignal) =>
  get<{ data: Receipt[] }>(`/v1/donations?limit=${limit}`, signal).then((r) => r.data);
export const fetchDonationStats = (signal?: AbortSignal) =>
  get<DonationStats>('/v1/donations/stats', signal);
export const fetchReceipt = (id: number, signal?: AbortSignal) =>
  get<Receipt>(`/v1/receipts/${id}`, signal);

// toStroops moved to @stellariq/sdk

export function formatAmount(value: string, symbol = 'XLM', locale?: string): string {
  const n = Number(value);
  return `${n.toLocaleString(locale, { maximumFractionDigits: 2 })} ${symbol}`;
}

/**
 * Formats an ISO timestamp as a localised date-time string.
 * When `locale` is omitted the runtime uses the visitor's browser locale
 * (or the Node.js process locale in server components).
 */
export function formatDate(iso: string, locale?: string): string {
  return new Date(iso).toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const NATIVE_XLM_SAC = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';

export function tokenSymbol(token: string): string {
  return token === NATIVE_XLM_SAC ? 'XLM' : `${token.slice(0, 4)}...${token.slice(-4)}`;
}

export function explorerUrl(kind: 'tx' | 'contract' | 'account', id: string): string {
  const network = getWebEnv().stellarNetwork === 'mainnet' ? 'public' : 'testnet';
  return `https://stellar.expert/explorer/${network}/${kind}/${id}`;
}

export function daysLeft(deadlineIso: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(deadlineIso).getTime() - now) / 86_400_000));
}

export interface XlmBalance {
  /** Total XLM held by the account. */
  total: number;
  /** XLM above the minimum balance Stellar locks up, so what a donation can use. */
  spendable: number;
}

interface HorizonAccount {
  subentry_count: number;
  balances: { asset_type: string; balance: string }[];
}

/**
 * Reads a wallet's XLM balance from Horizon. Returns null when the account
 * cannot be read; callers show nothing in that case.
 */
export async function fetchXlmBalance(
  publicKey: string,
  signal?: AbortSignal,
): Promise<XlmBalance | null> {
  const base = getWebEnv().horizonUrl.replace(/\/$/, '');
  const res = await fetch(`${base}/accounts/${encodeURIComponent(publicKey)}`, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  if (!res.ok) return null;
  const account = (await res.json()) as HorizonAccount;
  const native = account.balances.find((b) => b.asset_type === 'native');
  if (!native) return null;
  const total = Number(native.balance);
  // Base reserve of 0.5 XLM for each of the 2 base entries, plus 0.5 XLM per subentry.
  const reserve = (2 + account.subentry_count) * 0.5;
  return { total, spendable: Math.max(0, total - reserve) };
}

/** Gives a new testnet account 10,000 XLM from Friendbot so anyone can try a donation. */
export async function fundWithFriendbot(publicKey: string): Promise<void> {
  const res = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok && res.status !== 400) {
    throw new Error('Friendbot is unavailable right now. Try again in a minute.');
  }
}

// MAX_MEMO_BYTES and memoBytes moved to @stellariq/sdk

/** "just now", "5 min ago", "3 h ago", "2 days ago", then a locale date. */
export function timeAgo(iso: string, now = Date.now(), locale?: string): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  const days = Math.floor(s / 86_400);
  if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return new Date(iso).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// DonateInput moved to @stellariq/sdk

/**
 * Builds and prepares (simulates, adds footprint and fees) an unsigned
 * `donate` transaction. The wallet signs it; StellarIQ never sees a secret.
 */
export async function buildDonateTransaction(
  input: DonateInput,
): Promise<{ xdr: string; networkPassphrase: string }> {
  if (memoBytes(input.memo) > MAX_MEMO_BYTES) {
    // Never cut the message: slicing could split a multi-byte character.
    throw new Error(`The message is too long (${MAX_MEMO_BYTES} bytes at most).`);
  }
  const env = getWebEnv();
  const server = new rpc.Server(env.sorobanRpcUrl);
  const { passphrase } = await server.getNetwork();
  let account;
  try {
    account = await server.getAccount(input.donor);
  } catch {
    throw new Error('This wallet has no testnet XLM yet. Use "Get test XLM" first.');
  }
  const op = new Contract(env.donationsContractId).call(
    'donate',
    Address.fromString(input.donor).toScVal(),
    nativeToScVal(input.campaignId, { type: 'u32' }),
    nativeToScVal(toStroops(input.amount), { type: 'i128' }),
    nativeToScVal(input.memo, { type: 'string' }),
  );
  const tx = new TransactionBuilder(account, { fee: '100000', networkPassphrase: passphrase })
    .addOperation(op)
    .setTimeout(300)
    .build();
  try {
    const prepared = await server.prepareTransaction(tx);
    return { xdr: prepared.toXDR(), networkPassphrase: passphrase };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/#9\b/.test(msg)) throw new Error('This campaign is closed.');
    if (/#10\b/.test(msg)) throw new Error('This campaign has ended.');
    if (/#13\b/.test(msg)) throw new Error('The beneficiary cannot donate to their own campaign.');
    if (/balance|insufficient/i.test(msg)) throw new Error('Not enough funds for this donation.');
    throw new Error('The network rejected this donation during simulation.');
  }
}

export interface DonateResult {
  hash: string;
  receiptId: number | null;
}

/** Submits a wallet-signed donation and waits for its receipt id. Cached reads are cleared either way. */
export async function submitDonation(signedXdr: string): Promise<DonateResult> {
  try {
    return await sendDonation(signedXdr);
  } finally {
    invalidateDonationCache();
  }
}

async function sendDonation(signedXdr: string): Promise<DonateResult> {
  const env = getWebEnv();
  const server = new rpc.Server(env.sorobanRpcUrl);
  const { passphrase } = await server.getNetwork();
  const sent = await server.sendTransaction(TransactionBuilder.fromXDR(signedXdr, passphrase));
  if (sent.status === 'ERROR') {
    throw new Error('The network rejected the transaction.');
  }
  for (let i = 0; i < 30; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const res = await server.getTransaction(sent.hash);
    if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      const id = res.returnValue ? Number(scValToNative(res.returnValue)) : null;
      return { hash: sent.hash, receiptId: id };
    }
    if (res.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error('The donation failed on-chain. No funds were moved.');
    }
  }
  return { hash: sent.hash, receiptId: null };
}
