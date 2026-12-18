// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

const loads = vi.hoisted(() => vi.fn());

vi.mock('@creit.tech/stellar-wallets-kit/sdk', () => {
  loads();
  return { StellarWalletsKit: {} };
});

describe('preloadWalletKit on the server', () => {
  it('does nothing when there is no window', async () => {
    expect(typeof window).toBe('undefined');
    const { preloadWalletKit } = await import('./wallet');
    expect(() => preloadWalletKit()).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(loads).not.toHaveBeenCalled();
  });
});
