/** Typed SDK error carrying the API envelope and retry advice. */
export class StellarIQError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(status: number, code: string, message: string, retryable: boolean) {
    super(message);
    this.name = 'StellarIQError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export interface ClientOptions {
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
}

export interface PageOptions {
  page?: number;
  limit?: number;
}

export interface Paged<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface DonationStats {
  totalAmount: string;
  totalCount: number;
  uniqueDonors: number;
}

export interface RecentDonation {
  id: string;
  campaignId: string;
  donor: string;
  amount: string;
  createdAt: string;
}

const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_RETRIES = 2;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Calculates exponential backoff with full jitter to avoid thundering herd issues. */
export function backoffWithJitter(attempt: number, baseMs = 250, maxMs = 5000): number {
  const temp = Math.min(maxMs, baseMs * 2 ** attempt);
  return Math.floor(Math.random() * temp);
}

function retryAfterMs(header: string | null, attempt: number): number {
  const seconds = header ? Number(header) : Number.NaN;
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }
  return backoffWithJitter(attempt);
}

/**
 * Typed REST client for the StellarIQ Give API: requests get timeouts,
 * retries on 429/5xx that honour `Retry-After`, and typed errors. Campaign
 * and donation methods are tracked in issue #9.
 */
export class StellarIQClient {
  private readonly baseUrl: string;
  private readonly apiKey: string | undefined;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: ClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.apiKey = options.apiKey;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = options.maxRetries ?? DEFAULT_RETRIES;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async request<T>(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
    let attempt = 0;
    for (;;) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      let res: Response;
      try {
        res = await this.fetchImpl(url.toString(), {
          headers: {
            accept: 'application/json',
            ...(this.apiKey ? { 'x-api-key': this.apiKey } : {}),
          },
          signal: controller.signal,
        });
      } catch (err: unknown) {
        clearTimeout(timer);
        if (attempt >= this.maxRetries) {
          throw new StellarIQError(0, 'Network Error', `Request failed: ${messageOf(err)}`, false);
        }
        await sleep(250 * 2 ** attempt);
        attempt += 1;
        continue;
      } finally {
        clearTimeout(timer);
      }
      if (res.ok) {
        return (await res.json()) as T;
      }
      const retryable = res.status === 429 || res.status >= 500;
      if (retryable && attempt < this.maxRetries) {
        await sleep(retryAfterMs(res.headers.get('retry-after'), attempt));
        attempt += 1;
        continue;
      }
      const envelope = await res.json().catch(() => null);
      const code = typeof envelope?.error === 'string' ? envelope.error : 'Request Error';
      const message =
        typeof envelope?.message === 'string' ? envelope.message : `Request failed: ${res.status}`;
      throw new StellarIQError(res.status, code, message, retryable);
    }
  }

  health(): Promise<{ status: string; version: string; uptime: number }> {
    return this.request('/health');
  }

  ready(): Promise<{ status: string; version: string; checks: { contract: string } }> {
    return this.request('/ready');
  }

  getDonationStats(): Promise<DonationStats> {
    return this.request('/v1/donations/stats');
  }

  listRecentDonations(options?: PageOptions): Promise<Paged<RecentDonation>> {
    return this.request('/v1/donations/recent', {
      page: options?.page,
      limit: options?.limit,
    });
  }
}

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
