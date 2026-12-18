'use client';

import { useCallback, useRef } from 'react';
import { preloadWalletKit } from '@/lib/wallet';

/**
 * Event handlers for a Connect wallet button that start loading the wallet
 * kit the first time the pointer enters it or it receives focus. Spread them
 * on the button: `<Button {...preload}>`.
 */
export function usePreloadWalletKit(): { onPointerEnter: () => void; onFocus: () => void } {
  const started = useRef(false);
  const preload = useCallback(() => {
    if (started.current) return;
    started.current = true;
    preloadWalletKit();
  }, []);
  return { onPointerEnter: preload, onFocus: preload };
}
