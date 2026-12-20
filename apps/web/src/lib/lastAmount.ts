const KEY = 'stellariq.donation.lastAmount';
const DEFAULT_AMOUNT = '25';
const AMOUNT_PATTERN = /^\d+(\.\d{1,7})?$/;

/** Amounts are whole or decimal numbers with up to 7 places, as Stellar stores them. */
export function isValidAmount(value: string): boolean {
  return value.length <= 20 && AMOUNT_PATTERN.test(value) && Number(value) > 0;
}

/** Last amount the donor confirmed, or the default when storage is missing or holds junk (#51). */
export function readLastAmount(): string {
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored !== null && isValidAmount(stored)) return stored;
  } catch {
    // Storage can be blocked (private modes, disabled cookies); fall back to the default.
  }
  return DEFAULT_AMOUNT;
}

export function writeLastAmount(value: string): void {
  if (!isValidAmount(value)) return;
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // Remembering the amount is a convenience; a blocked store must not break donating.
  }
}
