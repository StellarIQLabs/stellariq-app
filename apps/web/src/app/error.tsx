'use client';

import { useEffect } from 'react';
import { Button } from '@stellariq/ui';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4 px-5 py-24">
      <h1 className="text-4xl font-extrabold">Something went wrong</h1>
      <p className="text-sm text-muted">
        Campaign data failed to load. Check your connection and try again.
      </p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
