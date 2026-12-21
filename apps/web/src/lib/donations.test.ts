import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_MEMO_BYTES,
  daysLeft,
  formatAmount,
  formatDate,
  fundWithFriendbot,
  memoBytes,
  timeAgo,
  toStroops,
  tokenSymbol,
  CACHE_TTL_MS,
  fetchDonationStats,
  invalidateDonationCache,
} from './donations';

vi.mock('./env', () => ({ getWebEnv: () => ({ apiBaseUrl: 'http://api.test' }) }));

afterEach(() => vi.unstubAllGlobals());

describe('donation helpers', () => {
  it('accepts a successful Friendbot response', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fundWithFriendbot('GABC')).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith('https://friendbot.stellar.org/?addr=GABC');
  });

  it('treats Friendbot 400 as an already-funded account', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400 }));

    await expect(fundWithFriendbot('GABC')).resolves.toBeUndefined();
  });

  it('reports Friendbot server failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    await expect(fundWithFriendbot('GABC')).rejects.toThrow(
      'Friendbot is unavailable right now. Try again in a minute.',
    );
  });

  it('converts decimal amounts to stroops', () => {
    expect(toStroops('10')).toBe(100_000_000n);
    expect(toStroops('2.5')).toBe(25_000_000n);
    expect(toStroops('0.0000001')).toBe(1n);
  });

  it('rejects malformed amounts', () => {
    expect(() => toStroops('-1')).toThrow();
    expect(() => toStroops('1.12345678')).toThrow();
    expect(() => toStroops('abc')).toThrow();
  });

  it('formats amounts and token symbols', () => {
    expect(formatAmount('1500.5', 'XLM', 'en-US')).toBe('1,500.5 XLM');
    expect(tokenSymbol('CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC')).toBe('XLM');
  });

  it('formats amounts with de-DE and fr-FR locales', () => {
    // de-DE: period as thousands separator, comma as decimal separator
    expect(formatAmount('1500.5', 'XLM', 'de-DE')).toBe('1.500,5 XLM');
    // fr-FR: narrow no-break space as thousands separator, comma as decimal separator
    const frFormatted = formatAmount('1500.5', 'XLM', 'fr-FR');
    // Strip whitespace variants (space / narrow-no-break-space) for a stable assertion
    expect(frFormatted.replace(/\s/g, ' ').replace(/\u202f/g, ' ')).toBe('1 500,5 XLM');
  });

  it('formatDate formats an ISO timestamp for en-US, de-DE, and fr-FR', () => {
    const iso = '2026-03-15T14:30:00.000Z';
    const enDate = formatDate(iso, 'en-US');
    // en-US: "Mar 15, 2026, 02:30 PM" or similar – must contain the year and month abbreviation
    expect(enDate).toMatch(/2026/);
    expect(enDate).toMatch(/Mar/);
    expect(enDate).toMatch(/15/);

    const deDate = formatDate(iso, 'de-DE');
    // de-DE: "15. März 2026, 15:30" (UTC+1 offset varies; just check year and day are present)
    expect(deDate).toMatch(/2026/);
    expect(deDate).toMatch(/15/);

    const frDate = formatDate(iso, 'fr-FR');
    // fr-FR: "15 mars 2026, 14:30" – year and day present
    expect(frDate).toMatch(/2026/);
    expect(frDate).toMatch(/15/);
  });

  it('counts whole days left and never goes negative', () => {
    const now = Date.UTC(2026, 0, 1);
    expect(daysLeft(new Date(now + 36 * 3_600_000).toISOString(), now)).toBe(2);
    expect(daysLeft(new Date(now - 1000).toISOString(), now)).toBe(0);
  });

  it('measures memos in bytes like the contract does', () => {
    expect(memoBytes('hello')).toBe(5);
    expect(memoBytes('é')).toBe(2);
    expect(memoBytes('🌍')).toBe(4);
    const nearLimit = '🌍'.repeat(70);
    expect(nearLimit.length).toBe(140);
    expect(memoBytes(nearLimit)).toBe(MAX_MEMO_BYTES);
    expect(memoBytes(`${nearLimit}a`)).toBeGreaterThan(MAX_MEMO_BYTES);
  });

  it('describes how long ago a donation happened', () => {
    const now = Date.UTC(2026, 11, 7, 12);
    const ago = (ms: number) => new Date(now - ms).toISOString();
    expect(timeAgo(ago(20_000), now)).toBe('just now');
    expect(timeAgo(ago(5 * 60_000), now)).toBe('5 min ago');
    expect(timeAgo(ago(3 * 3_600_000), now)).toBe('3 h ago');
    expect(timeAgo(ago(86_400_000), now)).toBe('1 day ago');
    expect(timeAgo(ago(2 * 86_400_000), now)).toBe('2 days ago');
  });
});

describe('browser response cache', () => {
  const statsBody = { campaigns: 1, activeCampaigns: 1, donations: 2, donors: 1, totalRaised: '10' };

  beforeEach(() => {
    invalidateDonationCache();
  });

  afterEach(() => vi.useRealTimers());

  function mockStats() {
    const fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => statsBody,
    }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('serves repeat reads from memory until the TTL expires', async () => {
    vi.useFakeTimers();
    const fetchMock = mockStats();

    await fetchDonationStats();
    await fetchDonationStats();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(CACHE_TTL_MS - 1);
    await fetchDonationStats();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await fetchDonationStats();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shares one request between concurrent callers', async () => {
    const fetchMock = mockStats();

    const [first, second] = await Promise.all([fetchDonationStats(), fetchDonationStats()]);

    expect(first).toEqual(statsBody);
    expect(second).toEqual(statsBody);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('drops cached responses when the cache is invalidated', async () => {
    const fetchMock = mockStats();

    await fetchDonationStats();
    invalidateDonationCache();
    await fetchDonationStats();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not cache a failed request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => statsBody });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchDonationStats()).rejects.toThrow(
      'The StellarIQ API returned 500. Retry shortly.',
    );
    await expect(fetchDonationStats()).resolves.toEqual(statsBody);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
