import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4 px-5 py-24">
      <p className="eyebrow">404</p>
      <h1 className="text-4xl font-extrabold">Not found</h1>
      <p className="text-sm text-muted">This campaign or receipt does not exist.</p>
      <Link
        className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white hover:bg-accent"
        href="/"
      >
        Back to campaigns
      </Link>
    </main>
  );
}
