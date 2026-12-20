/** Pure donation helpers shared between the SDK and web app (#75). */

/** The contract's memo limit. Soroban counts String length in bytes, not characters. */
export const MAX_MEMO_BYTES = 280;

export function memoBytes(memo: string): number {
  return new TextEncoder().encode(memo).length;
}

/** Whole-unit decimal string to i128 stroops (7 decimals). */
export function toStroops(amount: string): bigint {
  const trimmed = amount.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(trimmed)) {
    throw new Error('Enter an amount like 10 or 2.5 (up to 7 decimals).');
  }
  const [whole = '0', frac = ''] = trimmed.split('.');
  return BigInt(whole) * 10_000_000n + BigInt(`${frac}0000000`.slice(0, 7));
}

export interface DonateInput {
  donor: string;
  campaignId: number;
  amount: string;
  memo: string;
}

export interface DonateArgs {
  donor: string;
  campaignId: number;
  amountStroops: bigint;
  memo: string;
}

/** Validates and builds pure `donate` arguments without wallet or network calls. */
export function buildDonateArgs(input: DonateInput): DonateArgs {
  if (memoBytes(input.memo) > MAX_MEMO_BYTES) {
    throw new Error(`The message is too long (${MAX_MEMO_BYTES} bytes at most).`);
  }
  return {
    donor: input.donor,
    campaignId: input.campaignId,
    amountStroops: toStroops(input.amount),
    memo: input.memo,
  };
}
