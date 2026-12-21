'use client';

import { useState } from 'react';
import { Button } from '@stellariq/ui';
import { canonicalShareUrl, shareLink, type ShareOutcome } from '@/lib/share';

const MESSAGES: Record<ShareOutcome, string> = {
  shared: 'Shared.',
  copied: 'Link copied.',
  cancelled: '',
  failed: 'Could not share. Copy the address from the browser bar.',
};

/** Shares a page by its canonical URL (no query string). */
export function ShareButton({ path, title }: { path: string; title: string }) {
  const [message, setMessage] = useState('');

  async function share() {
    const url = canonicalShareUrl(path, window.location.origin);
    setMessage(MESSAGES[await shareLink(url, title)]);
  }

  return (
    <div className="flex items-center gap-3">
      <Button variant="ghost" size="sm" onClick={() => void share()}>
        Share
      </Button>
      <span role="status" className="text-sm text-muted">
        {message}
      </span>
    </div>
  );
}
