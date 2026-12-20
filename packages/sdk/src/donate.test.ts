import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_MEMO_BYTES, buildDonateArgs, memoBytes, toStroops } from './donate.js';

describe('donate helpers', () => {
  it('converts decimal XLM strings to stroops', () => {
    assert.equal(toStroops('10'), 100_000_000n);
    assert.equal(toStroops('2.5'), 25_000_000n);
  });

  it('rejects memos exceeding MAX_MEMO_BYTES', () => {
    const oversized = 'a'.repeat(MAX_MEMO_BYTES + 1);
    assert.equal(memoBytes(oversized), MAX_MEMO_BYTES + 1);
    assert.throws(() =>
      buildDonateArgs({ donor: 'GABC', campaignId: 1, amount: '5', memo: oversized }),
    );
  });
});
