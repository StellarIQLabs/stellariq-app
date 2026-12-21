'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Button } from '@stellariq/ui';

interface HomeApiStatusValue {
  /** Increases on every retry so sections know to fetch again. */
  attempt: number;
  /** Records whether one section's latest request failed. */
  report: (section: string, failed: boolean) => void;
  retry: () => void;
}

const HomeApiStatusContext = createContext<HomeApiStatusValue | null>(null);

const NOOP_STATUS: HomeApiStatusValue = { attempt: 0, report: () => {}, retry: () => {} };

/**
 * Shows one banner at the top of the home page when any section's request
 * fails, with a retry that reloads every section.
 */
export function HomeApiStatusProvider({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const [failures, setFailures] = useState<Record<string, boolean>>({});

  const report = useCallback((section: string, failed: boolean) => {
    setFailures((prev) => (prev[section] === failed ? prev : { ...prev, [section]: failed }));
  }, []);

  const retry = useCallback(() => {
    setFailures({});
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo(() => ({ attempt, report, retry }), [attempt, report, retry]);
  const anyFailed = Object.values(failures).some(Boolean);

  return (
    <HomeApiStatusContext.Provider value={value}>
      {anyFailed && (
        <div
          role="alert"
          className="mx-auto mt-6 flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 rounded-lg border border-negative/30 bg-negative/5 px-5 py-4 text-sm text-negative"
        >
          <span>
            Some StellarIQ data could not be loaded. The API may be waking up.
          </span>
          <Button variant="ghost" size="sm" onClick={retry}>
            Retry
          </Button>
        </div>
      )}
      {children}
    </HomeApiStatusContext.Provider>
  );
}

/** Used by home-page sections. Outside the provider it does nothing. */
export function useHomeApiSection(section: string) {
  const status = useContext(HomeApiStatusContext) ?? NOOP_STATUS;
  const { report } = status;
  const reportSection = useCallback((failed: boolean) => report(section, failed), [report, section]);
  return { attempt: status.attempt, report: reportSection };
}
