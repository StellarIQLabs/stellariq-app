import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWallet } from './useWallet';

const wallet = vi.hoisted(() => ({
  detect: vi.fn(),
  getPublicKey: vi.fn(),
  disconnect: vi.fn(),
}));

vi.mock('@/lib/wallet', () => ({
  StellarWallet: class {
    detect = wallet.detect;
    getPublicKey = wallet.getPublicKey;
    disconnect = wallet.disconnect;
  },
  truncateKey: (key: string) => key,
}));

const publicKey = 'GAXBAZZXGUOYGKQMUZDNI6SQQMEKVZX323CMLSOCUKVSH36XXDOV3MLV';

describe('useWallet', () => {
  beforeEach(() => {
    window.localStorage.clear();
    wallet.detect.mockReset().mockResolvedValue(true);
    wallet.getPublicKey.mockReset();
    wallet.disconnect.mockReset().mockResolvedValue(undefined);
  });

  it('connects and persists the public key', async () => {
    wallet.getPublicKey.mockResolvedValue(publicKey);
    const { result } = renderHook(() => useWallet());

    await act(async () => result.current.connect());

    expect(result.current.publicKey).toBe(publicKey);
    expect(result.current.error).toBeNull();
    expect(window.localStorage.getItem('siq-wallet')).toBe(publicKey);
  });

  it('does not show an error when the wallet modal is closed', async () => {
    wallet.getPublicKey.mockRejectedValue(new Error('User closed the modal'));
    const { result } = renderHook(() => useWallet());

    await act(async () => result.current.connect());

    expect(result.current.publicKey).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('shows a real wallet error', async () => {
    wallet.getPublicKey.mockRejectedValue(new Error('Wallet extension unavailable'));
    const { result } = renderHook(() => useWallet());

    await act(async () => result.current.connect());

    expect(result.current.error).toBe('Wallet extension unavailable');
  });

  it('disconnects and clears persisted state', async () => {
    window.localStorage.setItem('siq-wallet', publicKey);
    wallet.getPublicKey.mockResolvedValue(publicKey);
    const { result } = renderHook(() => useWallet());

    await waitFor(() => expect(result.current.publicKey).toBe(publicKey));
    act(() => result.current.disconnect());

    expect(result.current.publicKey).toBeNull();
    expect(result.current.error).toBeNull();
    expect(window.localStorage.getItem('siq-wallet')).toBeNull();
    expect(wallet.disconnect).toHaveBeenCalledTimes(1);
  });

  it('keeps two hook instances in sync', async () => {
    wallet.getPublicKey.mockResolvedValue(publicKey);
    const first = renderHook(() => useWallet());
    const second = renderHook(() => useWallet());

    await act(async () => first.result.current.connect());

    await waitFor(() => expect(second.result.current.publicKey).toBe(publicKey));
    act(() => first.result.current.disconnect());
    await waitFor(() => expect(second.result.current.publicKey).toBeNull());
  });
});
