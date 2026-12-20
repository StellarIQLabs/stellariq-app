import { describe, expect, it, vi } from 'vitest';
import { useEffect } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { HomeApiStatusProvider, useHomeApiSection } from './HomeApiStatus';

/** Fails on the first attempt only, so a retry makes it succeed. */
function Section({ failFirstAttempt, onFetch }: { failFirstAttempt: boolean; onFetch: () => void }) {
  const { attempt, report } = useHomeApiSection('stats');
  useEffect(() => {
    onFetch();
    report(failFirstAttempt && attempt === 0);
  }, [attempt, failFirstAttempt, onFetch, report]);
  return <p>section {attempt}</p>;
}

describe('HomeApiStatusProvider', () => {
  it('shows no banner when every section succeeds', async () => {
    render(
      <HomeApiStatusProvider>
        <Section failFirstAttempt={false} onFetch={() => undefined} />
      </HomeApiStatusProvider>,
    );

    expect(await screen.findByText('section 0')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows one banner when a section fails, and retry reloads every section', async () => {
    const onFetch = vi.fn();
    render(
      <HomeApiStatusProvider>
        <Section failFirstAttempt onFetch={onFetch} />
      </HomeApiStatusProvider>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Some StellarIQ data could not be loaded',
    );
    expect(onFetch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('section 1')).toBeInTheDocument();
    expect(onFetch).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
