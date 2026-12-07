import { Spinner } from '@stellariq/ui';

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-24">
      <Spinner label="Loading…" />
    </main>
  );
}
