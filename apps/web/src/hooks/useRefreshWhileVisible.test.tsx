import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REFRESH_INTERVAL_MS, useRefreshWhileVisible } from './useRefreshWhileVisible';

let visibility: DocumentVisibilityState = 'visible';

function setVisibility(next: DocumentVisibilityState) {
  visibility = next;
  document.dispatchEvent(new Event('visibilitychange'));
}

function Probe({ load }: { load: (signal: AbortSignal) => void }) {
  useRefreshWhileVisible(load);
  return null;
}

describe('useRefreshWhileVisible', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibility,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    delete (document as { visibilityState?: DocumentVisibilityState }).visibilityState;
  });

  it('refreshes every 30 seconds while the tab is visible', () => {
    const load = vi.fn();
    render(<Probe load={load} />);
    expect(load).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(REFRESH_INTERVAL_MS);
    });
    expect(load).toHaveBeenCalledTimes(2);

    act(() => {
      vi.advanceTimersByTime(REFRESH_INTERVAL_MS);
    });
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('stops while hidden and refreshes immediately when visible again', () => {
    const load = vi.fn();
    render(<Probe load={load} />);

    act(() => setVisibility('hidden'));
    act(() => {
      vi.advanceTimersByTime(REFRESH_INTERVAL_MS * 3);
    });
    expect(load).toHaveBeenCalledTimes(1);

    act(() => setVisibility('visible'));
    expect(load).toHaveBeenCalledTimes(2);

    act(() => {
      vi.advanceTimersByTime(REFRESH_INTERVAL_MS);
    });
    expect(load).toHaveBeenCalledTimes(3);
  });
});
