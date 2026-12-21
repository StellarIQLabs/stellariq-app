import type { FastifyInstance } from 'fastify';

/** Longest a shutdown may take before the process gives up and exits. */
export const SHUTDOWN_TIMEOUT_MS = 10_000;

export type CloseResult = 'closed' | 'timed_out';

/**
 * Closes the app. Fastify runs its onClose hooks here, which includes the
 * rate-limit Redis client. Resolves 'timed_out' if closing takes longer than
 * `timeoutMs`.
 */
export async function closeWithTimeout(
  app: FastifyInstance,
  timeoutMs: number = SHUTDOWN_TIMEOUT_MS,
): Promise<CloseResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<CloseResult>((resolve) => {
    timer = setTimeout(() => resolve('timed_out'), timeoutMs);
  });
  const closed = app.close().then((): CloseResult => 'closed');
  try {
    return await Promise.race([closed, timedOut]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Closes the app on SIGTERM (sent by Render on deploy) or SIGINT, then exits.
 * Exit code is 0 after a clean close and 1 on timeout or failure. Repeat
 * signals received while shutting down are ignored.
 */
export function registerShutdownSignals(
  app: FastifyInstance,
  options: { timeoutMs?: number; exit?: (code: number) => void } = {},
): void {
  const timeoutMs = options.timeoutMs ?? SHUTDOWN_TIMEOUT_MS;
  const exit = options.exit ?? ((code: number) => process.exit(code));
  let shuttingDown = false;

  const onSignal = (signal: NodeJS.Signals): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    app.log.info({ signal }, 'shutdown signal received, closing');
    closeWithTimeout(app, timeoutMs).then(
      (result) => {
        if (result === 'timed_out') {
          app.log.error({ timeoutMs }, 'shutdown timed out');
          exit(1);
          return;
        }
        app.log.info('shutdown complete');
        exit(0);
      },
      (err: unknown) => {
        app.log.error(err, 'shutdown failed');
        exit(1);
      },
    );
  };

  process.on('SIGTERM', onSignal);
  process.on('SIGINT', onSignal);
}
