import { afterEach, describe, expect, it, vi } from 'vitest';
import { canonicalShareUrl, shareLink } from './share';

describe('canonicalShareUrl', () => {
  it('drops the query string and fragment', () => {
    expect(canonicalShareUrl('/campaigns/3?status=active#donate', 'https://give.example')).toBe(
      'https://give.example/campaigns/3',
    );
  });
});

describe('shareLink', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'share');
  });

  it('uses the Web Share API when it is available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });

    await expect(shareLink('https://give.example/campaigns/3', 'Clean water')).resolves.toBe(
      'shared',
    );
    expect(share).toHaveBeenCalledWith({
      title: 'Clean water',
      url: 'https://give.example/campaigns/3',
    });
  });

  it('copies the link when the Web Share API is missing', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    await expect(shareLink('https://give.example/campaigns/3', 'Clean water')).resolves.toBe(
      'copied',
    );
    expect(writeText).toHaveBeenCalledWith('https://give.example/campaigns/3');
  });

  it('reports a cancelled share without copying', async () => {
    const abort = new DOMException('Cancelled', 'AbortError');
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(abort),
      configurable: true,
    });
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    await expect(shareLink('https://give.example/campaigns/3', 'Clean water')).resolves.toBe(
      'cancelled',
    );
    expect(writeText).not.toHaveBeenCalled();
  });
});
