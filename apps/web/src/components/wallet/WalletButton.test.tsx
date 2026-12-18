import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { WalletButton } from './WalletButton';

const preloadWalletKit = vi.hoisted(() => vi.fn());

vi.mock('@/lib/wallet', () => ({ preloadWalletKit }));
vi.mock('@/hooks/useWallet', () => ({
  truncateKey: (key: string) => key,
  useWallet: () => ({
    publicKey: null,
    connecting: false,
    error: null,
    available: true,
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
}));

describe('WalletButton', () => {
  beforeEach(() => {
    preloadWalletKit.mockClear();
  });

  it('starts loading the wallet kit once on hover or focus', () => {
    render(<WalletButton />);
    const button = screen.getByRole('button', { name: 'Connect wallet' });

    fireEvent.pointerEnter(button);
    fireEvent.focus(button);
    fireEvent.pointerEnter(button);
    expect(preloadWalletKit).toHaveBeenCalledTimes(1);
  });

  it('does not load the wallet kit while rendering on the server', () => {
    const html = renderToString(<WalletButton />);
    expect(html).toContain('Connect wallet');
    expect(preloadWalletKit).not.toHaveBeenCalled();
  });
});
