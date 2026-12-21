/** The page address to share: origin and path only, no query string or fragment. */
export function canonicalShareUrl(path: string, origin: string): string {
  const url = new URL(path, origin);
  return `${url.origin}${url.pathname}`;
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Uses the Web Share API when the browser has it, otherwise copies the URL. */
export async function shareLink(url: string, title: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // Any other failure falls through to copying the link.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
