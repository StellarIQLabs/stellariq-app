const STEPS = [
  {
    n: '01',
    title: 'Pick a campaign',
    body: 'Each campaign has a goal, a deadline and the charity wallet that receives donations. All of it is public on-chain.',
  },
  {
    n: '02',
    title: 'Give from your own wallet',
    body: 'Freighter, Albedo, xBull, Rabet, Hana or LOBSTR. You sign once, and the money moves straight to the charity in the same transaction.',
  },
  {
    n: '03',
    title: 'Keep your receipt',
    body: 'The contract stores a receipt and publishes an event. Anyone can check where the money went, forever.',
  },
];

/** Three steps plus the money path, drawn as a simple flow. */
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24">
      <p className="eyebrow">How it works</p>
      <h2 className="mt-3 max-w-2xl text-4xl font-extrabold">
        No middleman. The contract never holds your money.
      </h2>

      <div className="mt-10 grid gap-8 md:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className="flex flex-col gap-3 border-t-2 border-ink pt-5">
            <span className="font-mono text-sm font-semibold text-accent">{s.n}</span>
            <h3 className="text-xl font-bold">{s.title}</h3>
            <p className="text-sm leading-relaxed text-muted">{s.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-xl border border-border bg-surface p-6 shadow-card">
        <div className="flex flex-col items-stretch gap-3 font-mono text-sm md:flex-row md:items-center">
          <FlowBox label="Your wallet" detail="signs donate()" />
          <Arrow />
          <FlowBox label="Donations contract" detail="checks, records receipt" dark />
          <Arrow />
          <FlowBox label="Charity wallet" detail="receives the funds" />
        </div>
        <p className="mt-4 text-center text-xs text-muted">
          One transaction: if any step fails, nothing moves and no receipt is written.
        </p>
      </div>
    </section>
  );
}

function FlowBox({ label, detail, dark }: { label: string; detail: string; dark?: boolean }) {
  return (
    <div
      className={`flex-1 rounded-lg px-4 py-3 text-center ${
        dark ? 'bg-ink text-white' : 'border border-border bg-background'
      }`}
    >
      <p className="font-sans text-sm font-semibold">{label}</p>
      <p className={`text-xs ${dark ? 'text-white/60' : 'text-muted'}`}>{detail}</p>
    </div>
  );
}

function Arrow() {
  return (
    <span className="text-center text-muted" aria-hidden="true">
      <span className="hidden md:inline">→</span>
      <span className="md:hidden">↓</span>
    </span>
  );
}
