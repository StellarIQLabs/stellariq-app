import { describe, expect, it } from 'vitest';
import {
  MAX_MEMO_BYTES,
  daysLeft,
  formatAmount,
  memoBytes,
  timeAgo,
  toStroops,
  tokenSymbol,
} from './donations';

describe('donation helpers', () => {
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
    expect(formatAmount('1500.5')).toBe('1,500.5 XLM');
    expect(tokenSymbol('CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC')).toBe('XLM');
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
