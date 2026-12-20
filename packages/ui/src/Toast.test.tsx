import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ToastProvider, useToast } from './Toast.js';

function DemoButton() {
  const { showToast } = useToast();
  return (
    <button type="button" onClick={() => showToast('Donation sent')}>
      Notify
    </button>
  );
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders toast in aria-live="polite" region and auto-dismisses', () => {
    const { container } = render(
      <ToastProvider defaultDurationMs={2000}>
        <DemoButton />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText('Notify'));
    const liveRegion = container.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeTruthy();
    expect(screen.getByText('Donation sent')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.queryByText('Donation sent')).toBeNull();
  });
});
