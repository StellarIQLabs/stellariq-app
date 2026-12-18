import { beforeEach, describe, expect, it, vi } from 'vitest';

const kit = vi.hoisted(() => ({
  init: vi.fn(),
  authModal: vi.fn(),
}));

vi.mock('@creit.tech/stellar-wallets-kit/sdk', () => ({
  StellarWalletsKit: { init: kit.init, authModal: kit.authModal },
}));
vi.mock('@creit.tech/stellar-wallets-kit/types', () => ({
  Networks: { TESTNET: 'testnet' },
  SwkAppDarkTheme: {},
}));
vi.mock('@creit.tech/stellar-wallets-kit/modules/freighter', () => ({
  FreighterModule: class {},
}));
vi.mock('@creit.tech/stellar-wallets-kit/modules/albedo', () => ({ AlbedoModule: class {} }));
vi.mock('@creit.tech/stellar-wallets-kit/modules/xbull', () => ({ xBullModule: class {} }));
vi.mock('@creit.tech/stellar-wallets-kit/modules/rabet', () => ({ RabetModule: class {} }));
vi.mock('@creit.tech/stellar-wallets-kit/modules/hana', () => ({ HanaModule: class {} }));
vi.mock('@creit.tech/stellar-wallets-kit/modules/lobstr', () => ({ LobstrModule: class {} }));

describe('preloadWalletKit', () => {
  beforeEach(() => {
    vi.resetModules();
    kit.init.mockClear();
    kit.authModal.mockClear();
  });

  it('loads and sets up the kit once without opening the picker', async () => {
    const { preloadWalletKit } = await import('./wallet');
    preloadWalletKit();
    preloadWalletKit();
    await vi.waitFor(() => expect(kit.init).toHaveBeenCalledTimes(1));
    expect(kit.authModal).not.toHaveBeenCalled();
  });

  it('lets the connect click reuse the preloaded kit', async () => {
    kit.authModal.mockResolvedValue({ address: 'GABC' });
    const { preloadWalletKit, StellarWallet } = await import('./wallet');
    preloadWalletKit();
    await vi.waitFor(() => expect(kit.init).toHaveBeenCalledTimes(1));

    // The click path reads the chosen wallet's id after the picker closes.
    const sdk = await import('@creit.tech/stellar-wallets-kit/sdk');
    Object.assign(sdk.StellarWalletsKit, { selectedModule: { productId: 'freighter' } });
    await expect(new StellarWallet().getPublicKey()).resolves.toBe('GABC');
    expect(kit.init).toHaveBeenCalledTimes(1);
  });
});
